import { pgTable, uuid, text, integer, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const projectionSessionsTable = pgTable("projection_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  endedAt: timestamp("ended_at"),
  durationSeconds: integer("duration_seconds"),
  lat: real("lat"),
  lon: real("lon"),
  radiusMiles: integer("radius_miles"),
  acCount: integer("ac_count"),
  settingsSnapshot: jsonb("settings_snapshot").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProjectionSessionSchema = createInsertSchema(projectionSessionsTable).omit({ id: true, createdAt: true });
export const selectProjectionSessionSchema = createSelectSchema(projectionSessionsTable);
export type InsertProjectionSession = z.infer<typeof insertProjectionSessionSchema>;
export type ProjectionSession = typeof projectionSessionsTable.$inferSelect;
