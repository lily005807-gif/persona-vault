import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

// A case = one LARP/murder-mystery session
export const cases = pgTable("cases", {
  id:          serial("id").primaryKey(),
  userId:      text("user_id").notNull(),
  title:       text("title").notNull(),                // e.g. "The Venice Affair"
  description: text("description"),                    // brief plot summary
  setting:     text("setting"),                        // time/place of the story
  status:      text("status").notNull().default("active"), // active | solved | archived
  myCharacterId: integer("my_character_id"),           // FK to characters.id — which character the user plays
  createdAt:   timestamp("created_at").defaultNow().notNull(),
  updatedAt:   timestamp("updated_at").defaultNow().notNull(),
});

export type Case = typeof cases.$inferSelect;
export type NewCase = typeof cases.$inferInsert;
