import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { db } from "@/lib/db/client";
import { cases, characters } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const DEMO_USER = "test-user-seed-001";

export async function GET() {
  const rows = await db.select().from(cases).where(eq(cases.userId, DEMO_USER));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, description, setting } = body;
  const [row] = await db.insert(cases).values({ userId: DEMO_USER, title, description, setting }).returning();
  return NextResponse.json(row, { status: 201 });
}
