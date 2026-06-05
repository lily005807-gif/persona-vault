import { desc, eq, and } from "drizzle-orm";
import { db } from "../client";
import { contactPersonas, type ContactPersona } from "../schema/contact-personas";
import { contacts } from "../schema/contacts";

export async function getContactPersonasByPersona(personaId: number, userId: string) {
  return db
    .select({ cp: contactPersonas, contact: contacts })
    .from(contactPersonas)
    .innerJoin(contacts, eq(contactPersonas.contactId, contacts.id))
    .where(and(eq(contactPersonas.personaId, personaId), eq(contactPersonas.userId, userId)))
    .orderBy(desc(contactPersonas.createdAt));
}

export async function getContactPersonasByContact(contactId: number, userId: string) {
  return db
    .select()
    .from(contactPersonas)
    .where(and(eq(contactPersonas.contactId, contactId), eq(contactPersonas.userId, userId)));
}

export async function getAllContactsWithPersonas(userId: string) {
  return db
    .select({ cp: contactPersonas, contact: contacts })
    .from(contactPersonas)
    .innerJoin(contacts, eq(contactPersonas.contactId, contacts.id))
    .where(eq(contactPersonas.userId, userId));
}

export async function createContactPersona(
  userId: string,
  data: Omit<ContactPersona, "id" | "userId" | "createdAt">
): Promise<ContactPersona> {
  const rows = await db.insert(contactPersonas).values({ ...data, userId }).returning();
  return rows[0];
}

export async function deleteContactPersona(id: number, userId: string): Promise<boolean> {
  const rows = await db.delete(contactPersonas).where(and(eq(contactPersonas.id, id), eq(contactPersonas.userId, userId))).returning({ id: contactPersonas.id });
  return rows.length > 0;
}
