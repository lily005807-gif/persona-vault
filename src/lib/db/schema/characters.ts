import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

// A character inside a case — could be the user's own role or an NPC
export const characters = pgTable("characters", {
  id:          serial("id").primaryKey(),
  caseId:      integer("case_id").notNull(),
  userId:      text("user_id").notNull(),
  name:        text("name").notNull(),
  codeName:    text("code_name"),
  faction:     text("faction"),                // e.g. "Detective", "Culprit", "Civilian"
  isPlayer:    text("is_player").default("no"), // "yes" = the user plays this character
  // Public info — everyone can know
  publicInfo:  text("public_info"),
  // Private secrets — only this character knows
  secrets:     text("secrets"),
  // Personality / behavioural tendency under questioning
  personality: text("personality"),
  // Goal in this session
  objective:   text("objective"),
  // JSON array: [{ targetId, relationType, note }]
  relationships: text("relationships").default("[]"),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export type Character = typeof characters.$inferSelect;
export type NewCharacter = typeof characters.$inferInsert;
