import { NextResponse, NextRequest } from "next/server";
import { db } from "@/lib/db/client";
import { cases, characters, caseEvents } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

const DEMO_USER = "test-user-seed-001";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [cas] = await db.select().from(cases).where(and(eq(cases.id, Number(id)), eq(cases.userId, DEMO_USER)));
  if (!cas) return NextResponse.json({ error: "not found" }, { status: 404 });
  const chars = await db.select().from(characters).where(and(eq(characters.caseId, Number(id)), eq(characters.userId, DEMO_USER)));
  const events = await db.select().from(caseEvents).where(and(eq(caseEvents.caseId, Number(id)), eq(caseEvents.userId, DEMO_USER)));
  return NextResponse.json({ ...cas, characters: chars, events });
}
