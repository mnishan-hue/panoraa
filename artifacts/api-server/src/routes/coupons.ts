import { Router } from "express";
import { db, couponsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAdmin } from "../middlewares/requireAdmin";

const router = Router();

// POST /api/coupons/validate — public: validate a coupon code
router.post("/coupons/validate", async (req, res) => {
  const { code, plan } = req.body as { code: string; plan: string };
  if (!code || !plan) { res.status(400).json({ valid: false, error: "code and plan required" }); return; }

  try {
    const rows = await db
      .select()
      .from(couponsTable)
      .where(and(eq(couponsTable.code, code.toUpperCase()), eq(couponsTable.isActive, true)))
      .limit(1);

    if (!rows.length) { res.json({ valid: false, error: "Invalid coupon code" }); return; }

    const coupon = rows[0];
    const now = new Date();
    const plans = coupon.applicablePlans as string[];

    if (coupon.validFrom && coupon.validFrom > now) { res.json({ valid: false, error: "Coupon not yet active" }); return; }
    if (coupon.validUntil && coupon.validUntil < now) { res.json({ valid: false, error: "Coupon has expired" }); return; }
    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) { res.json({ valid: false, error: "Coupon usage limit reached" }); return; }
    if (!plans.includes(plan)) { res.json({ valid: false, error: "Coupon not valid for this plan" }); return; }

    res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      description: coupon.description,
    });
  } catch (err) {
    req.log.error(err, "POST /api/coupons/validate failed");
    res.status(500).json({ valid: false, error: "Server error" });
  }
});

// --- Admin-only coupon management ---

// GET /api/admin/coupons
router.get("/admin/coupons", requireAdmin, async (req, res) => {
  try {
    const coupons = await db.select().from(couponsTable).orderBy(couponsTable.createdAt);
    res.json(coupons);
  } catch (err) {
    req.log.error(err, "GET /api/admin/coupons failed");
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/admin/coupons
router.post("/admin/coupons", requireAdmin, async (req, res) => {
  const { code, discountType, discountValue, maxUses, validFrom, validUntil, applicablePlans, description } =
    req.body as {
      code: string; discountType: "percent" | "flat"; discountValue: number;
      maxUses?: number; validFrom?: string; validUntil?: string;
      applicablePlans?: string[]; description?: string;
    };

  try {
    const [coupon] = await db.insert(couponsTable).values({
      code: code.toUpperCase(),
      discountType,
      discountValue,
      maxUses: maxUses ?? null,
      validFrom: validFrom ? new Date(validFrom) : null,
      validUntil: validUntil ? new Date(validUntil) : null,
      applicablePlans: applicablePlans ?? ["monthly", "yearly"],
      description: description ?? null,
      isActive: true,
    }).returning();
    res.status(201).json(coupon);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Server error";
    res.status(400).json({ error: msg });
  }
});

// PATCH /api/admin/coupons/:id/toggle
router.patch("/admin/coupons/:id/toggle", requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const rows = await db.select().from(couponsTable).where(eq(couponsTable.id, id)).limit(1);
    if (!rows.length) { res.status(404).json({ error: "Coupon not found" }); return; }
    const [updated] = await db.update(couponsTable)
      .set({ isActive: !rows[0].isActive, updatedAt: new Date() })
      .where(eq(couponsTable.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    req.log.error(err, "PATCH /api/admin/coupons/:id/toggle failed");
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/admin/coupons/:id
router.delete("/admin/coupons/:id", requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    await db.delete(couponsTable).where(eq(couponsTable.id, id));
    res.json({ deleted: true });
  } catch (err) {
    req.log.error(err, "DELETE /api/admin/coupons/:id failed");
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
