import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { characters } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

// POST /api/cases/[id]/characters
export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const { name, codeName, faction, isPlayer, publicInfo, secrets, personality, objective, relationships } = body;
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const [row] = await db.insert(characters).values({
    caseId: Number(caseId), userId, name, codeName, faction,
    isPlayer: isPlayer ? "yes" : "no",
    publicInfo, secrets, personality, objective,
    relationships: JSON.stringify(relationships ?? []),
  }).returning();
  return NextResponse.json(row, { status: 201 });
}

// PATCH /api/cases/[id]/characters/[charId]
// DELETE handled in /characters/[charId]/route.ts
