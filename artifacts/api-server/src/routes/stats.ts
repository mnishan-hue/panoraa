import { Router } from "express";
import { db, usersTable, subscriptionsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";

const router = Router();

let cachedStats: { users: number; activeSubs: number; cachedAt: number } | null = null;
const CACHE_TTL_MS = 60_000;

router.get("/stats", async (req, res) => {
  try {
    const now = Date.now();
    if (cachedStats && now - cachedStats.cachedAt < CACHE_TTL_MS) {
      res.json({ users: cachedStats.users, activeSubs: cachedStats.activeSubs });
      return;
    }

    const [usersResult, subsResult] = await Promise.all([
      db.select({ count: count() }).from(usersTable),
      db.select({ count: count() }).from(subscriptionsTable).where(
        and(eq(subscriptionsTable.isActive, true), eq(subscriptionsTable.status, "active"))
      ),
    ]);

    const users = usersResult[0]?.count ?? 0;
    const activeSubs = subsResult[0]?.count ?? 0;

    cachedStats = { users, activeSubs, cachedAt: now };
    res.json({ users, activeSubs });
  } catch (err) {
    req.log.error(err, "GET /api/stats failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
