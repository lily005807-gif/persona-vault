import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { reasoningNotes } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const rows = await db.select().from(reasoningNotes)
    .where(and(eq(reasoningNotes.caseId, Number(caseId)), eq(reasoningNotes.userId, userId)));
  return NextResponse.json(rows[0] ?? null);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const existing = await db.select().from(reasoningNotes)
    .where(and(eq(reasoningNotes.caseId, Number(caseId)), eq(reasoningNotes.userId, userId)));
  if (existing.length > 0) {
    const [row] = await db.update(reasoningNotes)
      .set({ content: body.content, aiAnalysis: body.aiAnalysis ?? existing[0].aiAnalysis, updatedAt: new Date() })
      .where(eq(reasoningNotes.id, existing[0].id)).returning();
    return NextResponse.json(row);
  }
  const [row] = await db.insert(reasoningNotes).values({
    caseId: Number(caseId), userId, content: body.content,
  }).returning();
  return NextResponse.json(row, { status: 201 });
}
