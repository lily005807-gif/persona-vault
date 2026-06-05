import { desc, eq } from "drizzle-orm";
import { db } from "../client";
import { personas, type Persona } from "../schema/personas";

export async function getPersonasByUser(userId: string): Promise<Persona[]> {
  return db
    .select()
    .from(personas)
    .where(eq(personas.userId, userId))
    .orderBy(desc(personas.updatedAt));
}

export async function getPersonaById(id: number, userId: string): Promise<Persona | undefined> {
  const rows = await db
    .select()
    .from(personas)
    .where(eq(personas.id, id))
    .limit(1);
  const row = rows[0];
  if (!row || row.userId !== userId) return undefined;
  return row;
}

export async function createPersona(
  userId: string,
  data: Omit<Persona, "id" | "userId" | "createdAt" | "updatedAt">
): Promise<Persona> {
  const rows = await db
    .insert(personas)
    .values({ ...data, userId })
    .returning();
  return rows[0];
}

export async function updatePersona(
  id: number,
  userId: string,
  data: Partial<Omit<Persona, "id" | "userId" | "createdAt">>
): Promise<Persona | undefined> {
  const rows = await db
    .update(personas)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(personas.id, id))
    .returning();
  const row = rows[0];
  if (!row || row.userId !== userId) return undefined;
  return row;
}

export async function deletePersona(id: number, userId: string): Promise<boolean> {
  const existing = await getPersonaById(id, userId);
  if (!existing) return false;
  const rows = await db
    .delete(personas)
    .where(eq(personas.id, id))
    .returning({ id: personas.id });
  return rows.length > 0;
}
