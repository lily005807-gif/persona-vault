import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { characters } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ caseId: string; charId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { charId } = await params;
  const body = await req.json();
  const [row] = await db.update(characters).set(body)
    .where(and(eq(characters.id, Number(charId)), eq(characters.userId, userId))).returning();
  return NextResponse.json(row);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ caseId: string; charId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { charId } = await params;
  await db.delete(characters).where(and(eq(characters.id, Number(charId)), eq(characters.userId, userId)));
  return NextResponse.json({ ok: true });
}
