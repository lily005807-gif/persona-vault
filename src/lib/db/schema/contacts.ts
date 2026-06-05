import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { InferSelectModel } from "drizzle-orm";

// contacts 是全局关系人，属于用户，不再直接挂在某个 persona 下
export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  relation: text("relation").default("stranger"),
  context: text("context"),
  avatar: text("avatar"),
  phone: text("phone"),
  email: text("email"),
  company: text("company"),
  city: text("city"),
  birthday: text("birthday"),
  tags: text("tags"),
  privateNotes: text("private_notes"),
  wechat: text("wechat"),
  instagram: text("instagram"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Contact = InferSelectModel<typeof contacts>;
