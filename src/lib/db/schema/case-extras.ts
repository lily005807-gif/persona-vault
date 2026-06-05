import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

// ── Clues ─────────────────────────────────────────────────────────────────────
export const clues = pgTable("clues", {
  id:          serial("id").primaryKey(),
  caseId:      integer("case_id").notNull(),
  userId:      text("user_id").notNull(),
  type:        text("type").notNull().default("evidence"), // evidence | testimony | timeline | behavior
  title:       text("title").notNull(),
  content:     text("content").notNull(),
  relatedChar: text("related_char"),   // character name(s) this clue points to
  tags:        text("tags"),           // comma-separated
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export type Clue = typeof clues.$inferSelect;
export type NewClue = typeof clues.$inferInsert;

// ── NPC Dialogues ─────────────────────────────────────────────────────────────
export const npcDialogues = pgTable("npc_dialogues", {
  id:          serial("id").primaryKey(),
  caseId:      integer("case_id").notNull(),
  userId:      text("user_id").notNull(),
  characterId: integer("character_id").notNull(), // which NPC
  charName:    text("char_name").notNull(),
  round:       integer("round").notNull().default(1), // conversation round
  speaker:     text("speaker").notNull(),  // "me" | "npc"
  content:     text("content").notNull(),
  note:        text("note"),               // user annotation
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export type NpcDialogue = typeof npcDialogues.$inferSelect;
export type NewNpcDialogue = typeof npcDialogues.$inferInsert;

// ── Reasoning Notes ───────────────────────────────────────────────────────────
export const reasoningNotes = pgTable("reasoning_notes", {
  id:          serial("id").primaryKey(),
  caseId:      integer("case_id").notNull(),
  userId:      text("user_id").notNull(),
  content:     text("content").notNull(),
  aiAnalysis:  text("ai_analysis"),   // cached AI flaw-detection result
  updatedAt:   timestamp("updated_at").defaultNow().notNull(),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export type ReasoningNote = typeof reasoningNotes.$inferSelect;

// ── Postgame Report ───────────────────────────────────────────────────────────
export const postgameReports = pgTable("postgame_reports", {
  id:          serial("id").primaryKey(),
  caseId:      integer("case_id").notNull(),
  userId:      text("user_id").notNull(),
  score:       integer("score"),       // 0-100
  infoFlow:    text("info_flow"),      // JSON string — who knew what
  keyDecisions:text("key_decisions"),  // JSON string — pivotal moments
  aiSummary:   text("ai_summary"),     // narrative summary
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export type PostgameReport = typeof postgameReports.$inferSelect;
