import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { clues } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const rows = await db.select().from(clues)
    .where(and(eq(clues.caseId, Number(caseId)), eq(clues.userId, userId)))
    .orderBy(clues.createdAt);
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const [row] = await db.insert(clues).values({
    caseId: Number(caseId), userId,
    type: body.type ?? "evidence",
    title: body.title, content: body.content,
    relatedChar: body.relatedChar ?? null,
    tags: body.tags ?? null,
  }).returning();
  return NextResponse.json(row, { status: 201 });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const { id } = await req.json();
  await db.delete(clues).where(and(eq(clues.id, Number(id)), eq(clues.userId, userId)));
  return NextResponse.json({ ok: true });
}
