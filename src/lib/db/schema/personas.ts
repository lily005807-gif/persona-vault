import { pgTable, serial, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import type { InferSelectModel } from "drizzle-orm";

export const personaTypeEnum = pgEnum("persona_type", [
  "daily",
  "larp",
  "work",
  "dating",
  "other",
]);

export const personas = pgTable("personas", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  type: personaTypeEnum("type").notNull().default("daily"),
  alias: text("alias"),
  occupation: text("occupation"),
  city: text("city"),
  age: text("age"),
  // LARP fields
  faction: text("faction"),
  personality: text("personality"),
  backstory: text("backstory"),
  // Custom key-value fields stored as JSON string
  customFields: text("custom_fields").default("[]"),
  // Secret badge label e.g. "机密档案", "深夜手帐"
  badge: text("badge"),
  color: text("color").default("#0066FF"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Persona = InferSelectModel<typeof personas>;
