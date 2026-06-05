import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { cases, characters, caseEvents } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

// GET /api/cases — list all cases for user
export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const rows = await db.select().from(cases).where(eq(cases.userId, userId)).orderBy(cases.createdAt);
  return NextResponse.json(rows);
}

// POST /api/cases — create a new case
export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const body = await req.json();
  const { title, description, setting } = body;
  if (!title) return NextResponse.json({ error: "title required" }, { status: 400 });
  const [row] = await db.insert(cases).values({ userId, title, description, setting }).returning();
  return NextResponse.json(row, { status: 201 });
}
