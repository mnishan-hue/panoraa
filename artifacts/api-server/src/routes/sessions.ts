import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db, usersTable, projectionSessionsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

// POST /api/sessions/start — log start of a projection session
router.post("/sessions/start", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { lat, lon, radiusMiles, acCount, settings } =
    req.body as { lat?: number; lon?: number; radiusMiles?: number; acCount?: number; settings?: Record<string, unknown> };

  try {
    const userRows = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (!userRows.length) { res.status(404).json({ error: "User not found" }); return; }

    const [session] = await db.insert(projectionSessionsTable).values({
      userId: userRows[0].id,
      lat: lat ?? null,
      lon: lon ?? null,
      radiusMiles: radiusMiles ?? null,
      acCount: acCount ?? null,
      settingsSnapshot: settings ?? null,
    }).returning();

    res.status(201).json({ sessionId: session.id });
  } catch (err) {
    req.log.error(err, "POST /api/sessions/start failed");
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/sessions/:id/end — log end + update total minutes
router.post("/sessions/:id/end", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { id } = req.params;

  try {
    const sessionRows = await db
      .select()
      .from(projectionSessionsTable)
      .where(eq(projectionSessionsTable.id, id))
      .limit(1);

    if (!sessionRows.length) { res.status(404).json({ error: "Session not found" }); return; }

    const session = sessionRows[0];
    const endedAt = new Date();
    const durationSeconds = Math.floor((endedAt.getTime() - session.startedAt.getTime()) / 1000);

    await db.update(projectionSessionsTable)
      .set({ endedAt, durationSeconds })
      .where(eq(projectionSessionsTable.id, id));

    // Update user's total projection minutes
    await db.update(usersTable)
      .set({
        totalProjectionMinutes: sql`${usersTable.totalProjectionMinutes} + ${Math.floor(durationSeconds / 60)}`,
        lastSeenAt: endedAt,
        updatedAt: endedAt,
      })
      .where(eq(usersTable.id, session.userId));

    res.json({ sessionId: id, durationSeconds });
  } catch (err) {
    req.log.error(err, "POST /api/sessions/:id/end failed");
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/sessions — get recent sessions for current user
router.get("/sessions", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const userRows = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (!userRows.length) { res.json([]); return; }

    const sessions = await db
      .select()
      .from(projectionSessionsTable)
      .where(eq(projectionSessionsTable.userId, userRows[0].id))
      .orderBy(desc(projectionSessionsTable.startedAt))
      .limit(20);

    res.json(sessions);
  } catch (err) {
    req.log.error(err, "GET /api/sessions failed");
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
