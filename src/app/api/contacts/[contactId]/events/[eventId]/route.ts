import { requireAuth } from "@/lib/auth";
import { deleteEvent } from "@/lib/db/queries/events";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ contactId: string; eventId: string }> }) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { eventId } = await params;
  const ok = await deleteEvent(Number(eventId), userId);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
