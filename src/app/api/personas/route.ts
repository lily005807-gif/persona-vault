import { requireAuth } from "@/lib/auth";
import { getPersonasByUser, createPersona } from "@/lib/db/queries/personas";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const data = await getPersonasByUser(userId);
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const body = await request.json();
  const persona = await createPersona(userId, {
    name: body.name,
    type: body.type ?? "daily",
    alias: body.alias ?? null,
    occupation: body.occupation ?? null,
    city: body.city ?? null,
    age: body.age ?? null,
    faction: body.faction ?? null,
    personality: body.personality ?? null,
    backstory: body.backstory ?? null,
    customFields: body.customFields ?? "[]",
    badge: body.badge ?? null,
    color: body.color ?? "#0066FF",
  });
  return NextResponse.json(persona, { status: 201 });
}
