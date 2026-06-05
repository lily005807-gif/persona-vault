import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { events } from "@/lib/db/schema/events";
import { contacts } from "@/lib/db/schema/contacts";
import { eq, and } from "drizzle-orm";

const DEMO_USER_ID = "test-user-seed-001";

export async function GET(_req: Request, { params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  // 验证关系人属于 demo 用户
  const [contact] = await db.select().from(contacts).where(
    and(eq(contacts.id, Number(contactId)), eq(contacts.userId, DEMO_USER_ID))
  );
  if (!contact) return NextResponse.json({ error: "not found" }, { status: 404 });
  const data = await db.select().from(events)
    .where(and(eq(events.contactId, Number(contactId)), eq(events.userId, DEMO_USER_ID)))
    .orderBy(events.createdAt);
  return NextResponse.json(data);
}

export async function POST(req: Request, { params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  const body = await req.json();
  const [created] = await db.insert(events).values({
    userId: DEMO_USER_ID,
    contactId: Number(contactId),
    type: body.type ?? "note",
    content: body.content,
    personaId: body.personaId ?? null,
    aiHint: body.aiHint ?? null,
    eventDate: body.eventDate ?? null,
    itemName: body.itemName ?? null,
    itemDirection: body.itemDirection ?? null,
  }).returning();
  return NextResponse.json(created, { status: 201 });
}
