import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { postgameReports } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const rows = await db.select().from(postgameReports)
    .where(and(eq(postgameReports.caseId, Number(caseId)), eq(postgameReports.userId, userId)));
  return NextResponse.json(rows[0] ?? null);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const [row] = await db.insert(postgameReports).values({
    caseId: Number(caseId), userId,
    score: body.score ?? null,
    infoFlow: body.infoFlow ?? null,
    keyDecisions: body.keyDecisions ?? null,
    aiSummary: body.aiSummary ?? null,
  }).returning();
  return NextResponse.json(row, { status: 201 });
}
