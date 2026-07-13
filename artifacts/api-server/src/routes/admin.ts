import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, adminUsersTable, usersTable, subscriptionsTable, paymentsTable } from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import { requireAdmin, signAdminToken } from "../middlewares/requireAdmin";

const router = Router();

// POST /api/admin/login
router.post("/admin/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) { res.status(400).json({ error: "email and password required" }); return; }

  try {
    const rows = await db.select().from(adminUsersTable).where(eq(adminUsersTable.email, email)).limit(1);
    if (!rows.length) { res.status(401).json({ error: "Invalid credentials" }); return; }

    const admin = rows[0];
    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) { res.status(401).json({ error: "Invalid credentials" }); return; }

    await db.update(adminUsersTable)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(adminUsersTable.id, admin.id));

    const token = signAdminToken({ adminId: admin.id, email: admin.email, role: admin.role });
    res.json({ token, admin: { id: admin.id, email: admin.email, role: admin.role } });
  } catch (err) {
    req.log.error(err, "POST /api/admin/login failed");
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/admin/stats — dashboard KPIs
router.get("/admin/stats", requireAdmin, async (req, res) => {
  try {
    const [totalUsers] = await db.select({ count: count() }).from(usersTable);
    const [totalSubs] = await db.select({ count: count() }).from(subscriptionsTable)
      .where(eq(subscriptionsTable.isActive, true));
    const [monthlySubs] = await db.select({ count: count() }).from(subscriptionsTable)
      .where(sql`plan = 'monthly' AND is_active = true`);
    const [yearlySubs] = await db.select({ count: count() }).from(subscriptionsTable)
      .where(sql`plan = 'yearly' AND is_active = true`);
    const [trialSubs] = await db.select({ count: count() }).from(subscriptionsTable)
      .where(sql`plan = 'trial' AND is_active = true`);
    const [paidPayments] = await db.select({
      total: sql<number>`COALESCE(SUM(amount_paise), 0)`,
      count: count(),
    }).from(paymentsTable).where(eq(paymentsTable.status, "paid"));

    res.json({
      totalUsers: totalUsers.count,
      activeSubscriptions: totalSubs.count,
      monthlySubscribers: monthlySubs.count,
      yearlySubscribers: yearlySubs.count,
      trialUsers: trialSubs.count,
      totalRevenuePaise: paidPayments.total,
      totalTransactions: paidPayments.count,
    });
  } catch (err) {
    req.log.error(err, "GET /api/admin/stats failed");
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/admin/users — list all users
router.get("/admin/users", requireAdmin, async (req, res) => {
  try {
    const users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt)).limit(100);
    res.json(users);
  } catch (err) {
    req.log.error(err, "GET /api/admin/users failed");
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/admin/users/:id/subscriptions
router.get("/admin/users/:id/subscriptions", requireAdmin, async (req, res) => {
  try {
    const subs = await db.select().from(subscriptionsTable)
      .where(eq(subscriptionsTable.userId, req.params.id))
      .orderBy(desc(subscriptionsTable.createdAt));
    res.json(subs);
  } catch (err) {
    req.log.error(err, "GET /api/admin/users/:id/subscriptions failed");
    res.status(500).json({ error: "Server error" });
  }
});

// PATCH /api/admin/subscriptions/:id — manually extend or cancel
router.patch("/admin/subscriptions/:id", requireAdmin, async (req, res) => {
  const { status, currentPeriodEnd } = req.body as { status?: string; currentPeriodEnd?: string };
  try {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (status) updates.status = status;
    if (status === "cancelled" || status === "expired") updates.isActive = false;
    if (status === "active") updates.isActive = true;
    if (currentPeriodEnd) updates.currentPeriodEnd = new Date(currentPeriodEnd);

    const [updated] = await db.update(subscriptionsTable)
      .set(updates as Parameters<typeof db.update>[0])
      .where(eq(subscriptionsTable.id, req.params.id))
      .returning();
    res.json(updated);
  } catch (err) {
    req.log.error(err, "PATCH /api/admin/subscriptions/:id failed");
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/admin/payments — payment history
router.get("/admin/payments", requireAdmin, async (req, res) => {
  try {
    const payments = await db.select().from(paymentsTable)
      .orderBy(desc(paymentsTable.createdAt))
      .limit(200);
    res.json(payments);
  } catch (err) {
    req.log.error(err, "GET /api/admin/payments failed");
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/admin/seed — seed first admin (only works if no admins exist)
router.post("/admin/seed", async (req, res) => {
  try {
    const existing = await db.select({ count: count() }).from(adminUsersTable);
    if (existing[0].count > 0) {
      res.status(409).json({ error: "Admin already seeded" });
      return;
    }

    const passwordHash = await bcrypt.hash("panoraa2025", 12);
    const [admin] = await db.insert(adminUsersTable).values({
      email: "admin@panoraa",
      passwordHash,
      role: "superadmin",
    }).returning();

    res.status(201).json({ id: admin.id, email: admin.email, role: admin.role });
  } catch (err) {
    req.log.error(err, "POST /api/admin/seed failed");
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
