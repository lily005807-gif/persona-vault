import { pgTable, serial, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import type { InferSelectModel } from "drizzle-orm";
import { contacts } from "./contacts";

export const eventTypeEnum = pgEnum("event_type", [
  "note",        // 说辞备忘
  "anniversary", // 纪念日
  "item",        // 物品交换
  "incident",    // 事件记录
]);

// 统一的往来事件时间线，取代原来的 notes 表
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  contactId: serial("contact_id")
    .notNull()
    .references(() => contacts.id, { onDelete: "cascade" }),
  type: eventTypeEnum("type").notNull().default("note"),
  content: text("content").notNull(),
  // 关联的分身 id（用哪个分身说的这句话）
  personaId: text("persona_id"),
  // AI 生成的后续追问预判
  aiHint: text("ai_hint"),
  // 纪念日 / 事件日期
  eventDate: text("event_date"),
  // 物品交换：物品名称
  itemName: text("item_name"),
  // 物品交换：方向 given / received
  itemDirection: text("item_direction"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Event = InferSelectModel<typeof events>;
