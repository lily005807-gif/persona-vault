import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

// Log of information exchanged between characters during the session
export const caseEvents = pgTable("case_events", {
  id:          serial("id").primaryKey(),
  caseId:      integer("case_id").notNull(),
  userId:      text("user_id").notNull(),
  type:        text("type").notNull(), // "interrogation" | "info_reveal" | "note" | "deduction"
  fromCharId:  integer("from_char_id"), // who initiated
  toCharId:    integer("to_char_id"),   // who received (null = broadcast)
  content:     text("content").notNull(),
  aiAnalysis:  text("ai_analysis"),     // AI comment on this event
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export type CaseEvent = typeof caseEvents.$inferSelect;
export type NewCaseEvent = typeof caseEvents.$inferInsert;
