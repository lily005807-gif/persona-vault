import { desc, eq, and } from "drizzle-orm";
import { db } from "../client";
import { contacts, type Contact } from "../schema/contacts";

export async function getContactsByUser(userId: string): Promise<Contact[]> {
  return db.select().from(contacts).where(eq(contacts.userId, userId)).orderBy(desc(contacts.updatedAt));
}

export async function getContactById(id: number, userId: string): Promise<Contact | undefined> {
  const rows = await db.select().from(contacts).where(and(eq(contacts.id, id), eq(contacts.userId, userId))).limit(1);
  return rows[0];
}

export async function createContact(
  userId: string,
  data: Omit<Contact, "id" | "userId" | "createdAt" | "updatedAt">
): Promise<Contact> {
  const rows = await db.insert(contacts).values({ ...data, userId }).returning();
  return rows[0];
}

export async function updateContact(
  id: number,
  userId: string,
  data: Partial<Omit<Contact, "id" | "userId" | "createdAt">>
): Promise<Contact | undefined> {
  const rows = await db.update(contacts).set({ ...data, updatedAt: new Date() }).where(and(eq(contacts.id, id), eq(contacts.userId, userId))).returning();
  return rows[0];
}

export async function deleteContact(id: number, userId: string): Promise<boolean> {
  const rows = await db.delete(contacts).where(and(eq(contacts.id, id), eq(contacts.userId, userId))).returning({ id: contacts.id });
  return rows.length > 0;
}
