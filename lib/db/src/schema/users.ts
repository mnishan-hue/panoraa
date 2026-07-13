import { pgTable, uuid, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  clerkId: text("clerk_id").notNull().unique(),
  email: text("email").notNull(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  userType: text("user_type"), // aviation_enthusiast | aspiring_pilot | licensed_pilot | explorer | other
  useCase: text("use_case"), // legacy — preserved for existing rows
  trackingBase: text("tracking_base"), // legacy — preserved for existing rows
  hasProjector: text("has_projector"), // legacy — preserved for existing rows
  excitement: text("excitement"), // live_flights | aircraft_types | overhead | routes
  lookupFrequency: text("lookup_frequency"), // always | often | sometimes | rarely | never
  showFirst: text("show_first"), // live_aircraft | routes | details | airline | airports | everything
  wantToKnow: text("want_to_know"), // destination | origin | aircraft_type | airline | altitude | everything
  totalProjectionMinutes: integer("total_projection_minutes").notNull().default(0),
  onboardingCompleted: text("onboarding_completed").notNull().default("false"),
  lastSeenAt: timestamp("last_seen_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export const selectUserSchema = createSelectSchema(usersTable);
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
