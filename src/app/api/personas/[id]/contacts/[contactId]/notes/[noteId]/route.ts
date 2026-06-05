import { requireAuth } from "@/lib/auth";
import { deleteNote } from "@/lib/db/queries/notes";
import { NextRequest, NextResponse } from "next/server";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; contactId: string; noteId: string }> }
) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { noteId } = await params;
  const ok = await deleteNote(Number(noteId), userId);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
