import { NextResponse, NextRequest } from "next/server";
import { db } from "@/lib/db/client";
import { characters } from "@/lib/db/schema";

const DEMO_USER = "test-user-seed-001";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { name, codeName, faction, isPlayer, publicInfo, secrets, personality, objective, relationships } = body;
  const [row] = await db.insert(characters).values({
    caseId: Number(id), userId: DEMO_USER, name, codeName, faction,
    isPlayer: isPlayer ? "yes" : "no",
    publicInfo, secrets, personality, objective,
    relationships: JSON.stringify(relationships ?? []),
  }).returning();
  return NextResponse.json(row, { status: 201 });
}
