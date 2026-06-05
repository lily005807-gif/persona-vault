import { desc, eq } from "drizzle-orm";
import { db } from "../client";
import { notes, type Note } from "../schema/notes";

export async function getNotesByContact(contactId: number, userId: string): Promise<Note[]> {
  return db
    .select()
    .from(notes)
    .where(eq(notes.contactId, contactId))
    .orderBy(desc(notes.createdAt));
}

export async function getNoteById(id: number, userId: string): Promise<Note | undefined> {
  const rows = await db.select().from(notes).where(eq(notes.id, id)).limit(1);
  const row = rows[0];
  if (!row || row.userId !== userId) return undefined;
  return row;
}

export async function createNote(
  userId: string,
  data: Omit<Note, "id" | "userId" | "createdAt" | "updatedAt">
): Promise<Note> {
  const rows = await db
    .insert(notes)
    .values({ ...data, userId })
    .returning();
  return rows[0];
}

export async function updateNote(
  id: number,
  userId: string,
  data: Partial<Omit<Note, "id" | "userId" | "createdAt">>
): Promise<Note | undefined> {
  const existing = await getNoteById(id, userId);
  if (!existing) return undefined;
  const rows = await db
    .update(notes)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(notes.id, id))
    .returning();
  return rows[0];
}

export async function deleteNote(id: number, userId: string): Promise<boolean> {
  const existing = await getNoteById(id, userId);
  if (!existing) return false;
  const rows = await db.delete(notes).where(eq(notes.id, id)).returning({ id: notes.id });
  return rows.length > 0;
}
