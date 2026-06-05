import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { contacts } from "@/lib/db/schema/contacts";
import { contactPersonas } from "@/lib/db/schema/contact-personas";
import { eq, and } from "drizzle-orm";

const DEMO_USER_ID = "test-user-seed-001";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // 找到该分身下绑定的关系人
  const bindings = await db.select({ cp: contactPersonas, c: contacts })
    .from(contactPersonas)
    .innerJoin(contacts, eq(contacts.id, contactPersonas.contactId))
    .where(and(eq(contactPersonas.personaId, Number(id)), eq(contactPersonas.userId, DEMO_USER_ID)));
  return NextResponse.json(bindings.map(b => ({ ...b.c, bindingNote: b.cp.bindingNote })));
}
