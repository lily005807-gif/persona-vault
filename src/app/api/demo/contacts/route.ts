import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { contacts } from "@/lib/db/schema/contacts";
import { eq } from "drizzle-orm";

const DEMO_USER_ID = "test-user-seed-001";

export async function GET() {
  const data = await db.select().from(contacts).where(eq(contacts.userId, DEMO_USER_ID));
  return NextResponse.json(data);
}
