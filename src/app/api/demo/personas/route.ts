import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { personas } from "@/lib/db/schema/personas";
import { contacts } from "@/lib/db/schema/contacts";
import { contactPersonas } from "@/lib/db/schema/contact-personas";
import { events } from "@/lib/db/schema/events";
import { eq } from "drizzle-orm";

const DEMO_USER_ID = "test-user-seed-001";

// GET /api/demo/personas
export async function GET() {
  const data = await db.select().from(personas).where(eq(personas.userId, DEMO_USER_ID));
  return NextResponse.json(data);
}
