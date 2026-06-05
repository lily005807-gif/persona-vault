import { requireAuth } from "@/lib/auth";
import { getNotesByContact, createNote } from "@/lib/db/queries/notes";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { contactId } = await params;
  const data = await getNotesByContact(Number(contactId), userId);
  return NextResponse.json(data);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { contactId } = await params;
  const body = await request.json();
  const note = await createNote(userId, {
    contactId: Number(contactId),
    content: body.content,
    aiHint: body.aiHint ?? null,
  });
  return NextResponse.json(note, { status: 201 });
}
