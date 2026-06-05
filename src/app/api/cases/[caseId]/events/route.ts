import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { caseEvents } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const { type, fromCharId, toCharId, content, aiAnalysis } = body;
  const [row] = await db.insert(caseEvents).values({
    caseId: Number(caseId), userId, type: type ?? "note",
    fromCharId, toCharId, content, aiAnalysis,
  }).returning();
  return NextResponse.json(row, { status: 201 });
}
