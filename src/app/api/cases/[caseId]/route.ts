import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { cases, characters, caseEvents } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

// GET /api/cases/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const [cas] = await db.select().from(cases).where(and(eq(cases.id, Number(caseId)), eq(cases.userId, userId)));
  if (!cas) return NextResponse.json({ error: "not found" }, { status: 404 });
  const chars = await db.select().from(characters).where(and(eq(characters.caseId, Number(caseId)), eq(characters.userId, userId)));
  const events = await db.select().from(caseEvents).where(and(eq(caseEvents.caseId, Number(caseId)), eq(caseEvents.userId, userId))).limit(50);
  return NextResponse.json({ ...cas, characters: chars, events });
}

// PATCH /api/cases/[id]
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const [row] = await db.update(cases).set({ ...body, updatedAt: new Date() })
    .where(and(eq(cases.id, Number(caseId)), eq(cases.userId, userId))).returning();
  return NextResponse.json(row);
}

// DELETE /api/cases/[id]
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  await db.delete(caseEvents).where(and(eq(caseEvents.caseId, Number(caseId)), eq(caseEvents.userId, userId)));
  await db.delete(characters).where(and(eq(characters.caseId, Number(caseId)), eq(characters.userId, userId)));
  await db.delete(cases).where(and(eq(cases.id, Number(caseId)), eq(cases.userId, userId)));
  return NextResponse.json({ ok: true });
}
