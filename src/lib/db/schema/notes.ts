import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { InferSelectModel } from "drizzle-orm";
import { contacts } from "./contacts";

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  contactId: serial("contact_id")
    .notNull()
    .references(() => contacts.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  // AI-generated hint about possible follow-up questions
  aiHint: text("ai_hint"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Note = InferSelectModel<typeof notes>;
