import { requireAuth } from "@/lib/auth";
import { getContactPersonasByPersona, createContactPersona } from "@/lib/db/queries/contact-personas";
import { NextRequest, NextResponse } from "next/server";

// GET /api/personas/[id]/contacts — 某个分身下的所有绑定关系人
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { id } = await params;
  const data = await getContactPersonasByPersona(Number(id), userId);
  return NextResponse.json(data.map((r) => ({ ...r.contact, bindingNote: r.cp.bindingNote, cpId: r.cp.id })));
}

// POST /api/personas/[id]/contacts — 给分身绑定一个已有关系人
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { id } = await params;
  const body = await request.json();
  const cp = await createContactPersona(userId, {
    contactId: Number(body.contactId),
    personaId: Number(id),
    bindingNote: body.bindingNote ?? null,
  });
  return NextResponse.json(cp, { status: 201 });
}
