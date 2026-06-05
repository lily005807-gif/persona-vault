import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { personas } from "@/lib/db/schema/personas";
import { contacts } from "@/lib/db/schema/contacts";
import { contactPersonas } from "@/lib/db/schema/contact-personas";
import { eq } from "drizzle-orm";

const DEMO_USER_ID = "test-user-seed-001";
const TYPE_LABELS: Record<string, string> = {
  daily: "Daily", dating: "Dating", larp: "LARP", work: "Work", other: "Other",
};
const TYPE_COLORS: Record<string, string> = {
  daily: "#0066FF", dating: "#D97706", larp: "#7C3AED", work: "#059669", other: "#475569",
};

export async function GET() {
  const [ps, cs, bindings] = await Promise.all([
    db.select().from(personas).where(eq(personas.userId, DEMO_USER_ID)),
    db.select().from(contacts).where(eq(contacts.userId, DEMO_USER_ID)),
    db.select({ cp: contactPersonas })
      .from(contactPersonas)
      .where(eq(contactPersonas.userId, DEMO_USER_ID)),
  ]);

  const nodes = [
    ...ps.map((p) => ({ id: `persona-${p.id}`, type: "persona", label: p.alias || p.name, subLabel: TYPE_LABELS[p.type] ?? p.type, color: TYPE_COLORS[p.type] ?? "#475569" })),
    ...cs.map((c) => ({ id: `contact-${c.id}`, type: "contact", label: c.name, subLabel: c.relation ?? "", color: "#64748B" })),
  ];
  const edges = bindings.map((b) => ({
    id: `edge-${b.cp.id}`,
    source: `persona-${b.cp.personaId}`,
    target: `contact-${b.cp.contactId}`,
    label: b.cp.bindingNote ?? "",
  }));

  return NextResponse.json({ nodes, edges });
}
