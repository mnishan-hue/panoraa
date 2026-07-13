import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

// GET /api/users/me — get or create user profile (JIT provisioning)
router.get("/users/me", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const existing = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (existing.length > 0) {
      res.json(existing[0]);
      return;
    }
    // Not found — caller must POST /api/users/provision
    res.status(404).json({ error: "User not found" });
  } catch (err) {
    req.log.error(err, "GET /api/users/me failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/users/provision — create user on first sign-in
router.post("/users/provision", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { email, name, avatarUrl } = req.body as { email?: string; name?: string; avatarUrl?: string };

  try {
    const existing = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
    if (existing.length > 0) {
      res.json(existing[0]);
      return;
    }

    const [user] = await db.insert(usersTable).values({
      clerkId,
      email: email ?? "",
      name: name ?? null,
      avatarUrl: avatarUrl ?? null,
      onboardingCompleted: "false",
    }).returning();

    res.status(201).json(user);
  } catch (err) {
    req.log.error(err, "POST /api/users/provision failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/users/onboarding — save onboarding answers
router.patch("/users/onboarding", requireAuth, async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { userType, useCase, trackingBase, hasProjector, excitement, lookupFrequency, showFirst, wantToKnow } = req.body as {
    userType?: string; useCase?: string; trackingBase?: string; hasProjector?: string;
    excitement?: string; lookupFrequency?: string; showFirst?: string; wantToKnow?: string;
  };

  try {
    const [updated] = await db
      .update(usersTable)
      .set({ userType, useCase, trackingBase, hasProjector, excitement, lookupFrequency, showFirst, wantToKnow, onboardingCompleted: "true", updatedAt: new Date() })
      .where(eq(usersTable.clerkId, clerkId))
      .returning();

    if (!updated) { res.status(404).json({ error: "User not found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error(err, "PATCH /api/users/onboarding failed");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
