import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db, usersTable, subscriptionsTable, paymentsTable, couponsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import Razorpay from "razorpay";
import crypto from "crypto";
import { requireAuth } from "../middlewares/requireAuth";
import { sendTrialStartedEmail, sendSubscriptionConfirmEmail } from "../lib/mailer";

const router = Router();

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

const PLANS = {
  monthly: { amountPaise: 24900, label: "Monthly Plan" },
  yearly: { amountPaise: 200000, label: "Yearly Plan" },
} as const;

// GET /api/subscriptions/status — get current subscription status
router.get("/subscriptions/status", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const userRows = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (!userRows.length) { res.json({ plan: "none", status: "none", minutesUsed: 0 }); return; }

    const user = userRows[0];
    const subs = await db
      .select()
      .from(subscriptionsTable)
      .where(and(eq(subscriptionsTable.userId, user.id), eq(subscriptionsTable.isActive, true)))
      .orderBy(desc(subscriptionsTable.createdAt))
      .limit(1);

    if (!subs.length) {
      res.json({ plan: "none", status: "none", minutesUsed: user.totalProjectionMinutes });
      return;
    }

    const sub = subs[0];
    const now = new Date();

    // Check if trial expired by time
    if (sub.plan === "trial" && sub.trialEndsAt && sub.trialEndsAt < now) {
      await db.update(subscriptionsTable)
        .set({ status: "expired", isActive: false, updatedAt: new Date() })
        .where(eq(subscriptionsTable.id, sub.id));
      res.json({ plan: "trial", status: "expired", minutesUsed: user.totalProjectionMinutes });
      return;
    }

    // Check if paid plan period ended
    if (sub.plan !== "trial" && sub.currentPeriodEnd && sub.currentPeriodEnd < now) {
      await db.update(subscriptionsTable)
        .set({ status: "expired", isActive: false, updatedAt: new Date() })
        .where(eq(subscriptionsTable.id, sub.id));
      res.json({ plan: sub.plan, status: "expired", minutesUsed: user.totalProjectionMinutes });
      return;
    }

    res.json({
      plan: sub.plan,
      status: sub.status,
      currentPeriodEnd: sub.currentPeriodEnd,
      trialEndsAt: sub.trialEndsAt,
      minutesUsed: user.totalProjectionMinutes,
      subscriptionId: sub.id,
    });
  } catch (err) {
    req.log.error(err, "GET /api/subscriptions/status failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/subscriptions/trial — activate free 1-hour trial
router.post("/subscriptions/trial", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const userRows = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (!userRows.length) { res.status(404).json({ error: "User not found" }); return; }

    const user = userRows[0];

    // Check if already had trial
    const existing = await db
      .select()
      .from(subscriptionsTable)
      .where(and(eq(subscriptionsTable.userId, user.id), eq(subscriptionsTable.plan, "trial")))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: "Trial already used" });
      return;
    }

    const trialEndsAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

    const [sub] = await db.insert(subscriptionsTable).values({
      userId: user.id,
      plan: "trial",
      status: "active",
      isActive: true,
      trialEndsAt,
      currentPeriodStart: new Date(),
      currentPeriodEnd: trialEndsAt,
    }).returning();

    // Send trial confirmation email (non-blocking)
    if (user.email) {
      sendTrialStartedEmail(user.email, user.name ?? "there").catch(() => {});
    }

    res.status(201).json({ subscription: sub });
  } catch (err) {
    req.log.error(err, "POST /api/subscriptions/trial failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/subscriptions/create-order — create Razorpay order for paid plans
router.post("/subscriptions/create-order", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { plan, couponCode } = req.body as { plan: "monthly" | "yearly"; couponCode?: string };
  if (!PLANS[plan]) { res.status(400).json({ error: "Invalid plan" }); return; }

  try {
    const userRows = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (!userRows.length) { res.status(404).json({ error: "User not found" }); return; }
    const user = userRows[0];

    let amountPaise = PLANS[plan].amountPaise;
    let discountPaise = 0;
    let appliedCoupon: typeof couponsTable.$inferSelect | null = null;

    // Validate coupon if provided
    if (couponCode) {
      const couponRows = await db
        .select()
        .from(couponsTable)
        .where(and(eq(couponsTable.code, couponCode.toUpperCase()), eq(couponsTable.isActive, true)))
        .limit(1);

      if (couponRows.length > 0) {
        const coupon = couponRows[0];
        const now = new Date();
        const plans = coupon.applicablePlans as string[];
        const isValid =
          (!coupon.validFrom || coupon.validFrom <= now) &&
          (!coupon.validUntil || coupon.validUntil >= now) &&
          (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
          plans.includes(plan);

        if (isValid) {
          appliedCoupon = coupon;
          if (coupon.discountType === "percent") {
            discountPaise = Math.floor((amountPaise * coupon.discountValue) / 100);
          } else {
            discountPaise = Math.min(coupon.discountValue, amountPaise);
          }
          amountPaise = Math.max(0, amountPaise - discountPaise) as typeof amountPaise;
        }
      }
    }

    const razorpay = getRazorpay();
    if (!razorpay) {
      res.status(503).json({ error: "Payment service not configured" });
      return;
    }

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      notes: { userId: user.id, plan, couponCode: couponCode ?? "" },
    });

    // Record pending payment
    await db.insert(paymentsTable).values({
      userId: user.id,
      razorpayOrderId: order.id,
      amountPaise,
      plan,
      couponCode: appliedCoupon?.code ?? null,
      discountPaise,
      status: "pending",
    });

    res.json({
      orderId: order.id,
      amount: amountPaise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
      plan,
      discount: discountPaise,
      originalAmount: PLANS[plan].amountPaise,
      couponApplied: appliedCoupon?.code ?? null,
    });
  } catch (err) {
    req.log.error(err, "POST /api/subscriptions/create-order failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/subscriptions/verify-payment — verify and activate after Razorpay checkout
router.post("/subscriptions/verify-payment", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { razorpay_payment_id, razorpay_order_id, razorpay_signature, plan, couponCode } =
    req.body as {
      razorpay_payment_id: string;
      razorpay_order_id: string;
      razorpay_signature: string;
      plan: "monthly" | "yearly";
      couponCode?: string;
    };

  try {
    // Verify signature
    const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSig = crypto.createHmac("sha256", secret).update(body).digest();
    const actualSig = Buffer.from(razorpay_signature, "hex");

    if (actualSig.length !== expectedSig.length || !crypto.timingSafeEqual(actualSig, expectedSig)) {
      res.status(400).json({ error: "Invalid payment signature" });
      return;
    }

    const userRows = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (!userRows.length) { res.status(404).json({ error: "User not found" }); return; }
    const user = userRows[0];

    const now = new Date();
    const periodEnd = plan === "monthly"
      ? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      : new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    // Deactivate old subscriptions
    await db.update(subscriptionsTable)
      .set({ isActive: false, status: "cancelled", updatedAt: new Date() })
      .where(and(eq(subscriptionsTable.userId, user.id), eq(subscriptionsTable.isActive, true)));

    // Create new active subscription
    const [sub] = await db.insert(subscriptionsTable).values({
      userId: user.id,
      plan,
      status: "active",
      isActive: true,
      razorpayOrderId: razorpay_order_id,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      couponCode: couponCode ?? null,
    }).returning();

    // Update payment record
    await db.update(paymentsTable)
      .set({
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        status: "paid",
        subscriptionId: sub.id,
        updatedAt: new Date(),
      })
      .where(eq(paymentsTable.razorpayOrderId, razorpay_order_id));

    // Increment coupon usage
    if (couponCode) {
      await db.update(couponsTable)
        .set({ usedCount: couponsTable.usedCount })
        .where(eq(couponsTable.code, couponCode.toUpperCase()));
    }

    // Send subscription confirmation email (non-blocking)
    if (user.email) {
      sendSubscriptionConfirmEmail(user.email, user.name ?? "there", plan).catch(() => {});
    }

    res.json({ success: true, subscription: sub });
  } catch (err) {
    req.log.error(err, "POST /api/subscriptions/verify-payment failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/subscriptions/webhook — Razorpay webhook handler
router.post("/subscriptions/webhook", async (req, res) => {
  const sig = req.headers["x-razorpay-signature"] as string;
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

  try {
    const rawBody = JSON.stringify(req.body);
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    if (!sig || !secret || expected !== sig) {
      res.status(400).json({ error: "Invalid webhook signature" });
      return;
    }

    const event = req.body as { event: string; payload?: { payment?: { entity?: { order_id?: string; status?: string } } } };
    req.log.info({ event: event.event }, "Razorpay webhook received");

    // Handle subscription.halted — mark subscription as past_due
    if (event.event === "subscription.halted") {
      const orderId = event.payload?.payment?.entity?.order_id;
      if (orderId) {
        await db.update(subscriptionsTable)
          .set({ status: "past_due", updatedAt: new Date() })
          .where(eq(subscriptionsTable.razorpayOrderId, orderId));
      }
    }

    res.json({ received: true });
  } catch (err) {
    req.log.error(err, "Webhook handler failed");
    res.status(500).json({ error: "Webhook processing failed" });
  }
});

export default router;
