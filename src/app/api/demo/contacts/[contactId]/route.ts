import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { contacts } from "@/lib/db/schema/contacts";
import { eq, and } from "drizzle-orm";

const DEMO_USER_ID = "test-user-seed-001";

export async function GET(_req: Request, { params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  const [contact] = await db.select().from(contacts).where(
    and(eq(contacts.id, Number(contactId)), eq(contacts.userId, DEMO_USER_ID))
  );
  if (!contact) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(contact);
}
