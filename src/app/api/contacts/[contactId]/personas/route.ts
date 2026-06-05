import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { contactPersonas } from "@/lib/db/schema/contact-personas";
import { personas } from "@/lib/db/schema/personas";
import { eq, and } from "drizzle-orm";

// GET /api/contacts/[contactId]/personas — list all personas bound to this contact
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ contactId: string }> }
) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;
  const { contactId } = await params;

  const rows = await db
    .select({ persona: personas })
    .from(contactPersonas)
    .innerJoin(personas, eq(contactPersonas.personaId, personas.id))
    .where(
      and(
        eq(contactPersonas.contactId, Number(contactId)),
        eq(personas.userId, userId)
      )
    );

  return NextResponse.json(rows.map((r) => r.persona));
}
