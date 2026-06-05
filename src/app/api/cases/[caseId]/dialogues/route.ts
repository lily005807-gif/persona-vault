import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { npcDialogues } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const rows = await db.select().from(npcDialogues)
    .where(and(eq(npcDialogues.caseId, Number(caseId)), eq(npcDialogues.userId, userId)))
    .orderBy(npcDialogues.createdAt);
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const [row] = await db.insert(npcDialogues).values({
    caseId: Number(caseId), userId,
    characterId: body.characterId,
    charName: body.charName,
    round: body.round ?? 1,
    speaker: body.speaker,
    content: body.content,
    note: body.note ?? null,
  }).returning();
  return NextResponse.json(row, { status: 201 });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { id } = await req.json();
  await db.delete(npcDialogues).where(eq(npcDialogues.id, Number(id)));
  return NextResponse.json({ ok: true });
}
