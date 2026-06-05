import { requireAuth } from "@/lib/auth";
import { getEventsByContact, createEvent } from "@/lib/db/queries/events";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ contactId: string }> }) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { contactId } = await params;
  const data = await getEventsByContact(Number(contactId), userId);
  return NextResponse.json(data);
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ contactId: string }> }) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { contactId } = await params;
  const body = await request.json();
  const event = await createEvent(userId, {
    contactId: Number(contactId),
    type: body.type ?? "note",
    content: body.content,
    personaId: body.personaId ?? null,
    aiHint: body.aiHint ?? null,
    eventDate: body.eventDate ?? null,
    itemName: body.itemName ?? null,
    itemDirection: body.itemDirection ?? null,
  });
  return NextResponse.json(event, { status: 201 });
}
