import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { InferSelectModel } from "drizzle-orm";
import { contacts } from "./contacts";
import { personas } from "./personas";

// 关系人 × 分身 的绑定关系
// 同一个关系人可以绑定多个分身（对不同分身展示不同形象）
export const contactPersonas = pgTable("contact_personas", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  contactId: serial("contact_id")
    .notNull()
    .references(() => contacts.id, { onDelete: "cascade" }),
  personaId: serial("persona_id")
    .notNull()
    .references(() => personas.id, { onDelete: "cascade" }),
  // 对这个人用了这个分身时的备注说明
  bindingNote: text("binding_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ContactPersona = InferSelectModel<typeof contactPersonas>;
