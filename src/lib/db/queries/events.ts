import { desc, eq, and } from "drizzle-orm";
import { db } from "../client";
import { events, type Event } from "../schema/events";

export async function getEventsByContact(contactId: number, userId: string): Promise<Event[]> {
  return db.select().from(events).where(and(eq(events.contactId, contactId), eq(events.userId, userId))).orderBy(desc(events.createdAt));
}

export async function createEvent(
  userId: string,
  data: Omit<Event, "id" | "userId" | "createdAt" | "updatedAt">
): Promise<Event> {
  const rows = await db.insert(events).values({ ...data, userId }).returning();
  return rows[0];
}

export async function updateEvent(
  id: number,
  userId: string,
  data: Partial<Omit<Event, "id" | "userId" | "createdAt">>
): Promise<Event | undefined> {
  const rows = await db.update(events).set({ ...data, updatedAt: new Date() }).where(and(eq(events.id, id), eq(events.userId, userId))).returning();
  return rows[0];
}

export async function deleteEvent(id: number, userId: string): Promise<boolean> {
  const rows = await db.delete(events).where(and(eq(events.id, id), eq(events.userId, userId))).returning({ id: events.id });
  return rows.length > 0;
}
