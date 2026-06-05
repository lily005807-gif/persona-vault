import { requireAuth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { getPersonasByUser } from "@/lib/db/queries/personas";
import { getContactsByUser } from "@/lib/db/queries/contacts";
import { getAllContactsWithPersonas } from "@/lib/db/queries/contact-personas";

// GET /api/graph — 返回关系图谱的节点和边数据
export async function GET(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;

  const [personas, contacts, bindings] = await Promise.all([
    getPersonasByUser(userId),
    getContactsByUser(userId),
    getAllContactsWithPersonas(userId),
  ]);

  // 构建图谱节点
  const nodes = [
    // 分身节点
    ...personas.map((p) => ({
      id: `persona-${p.id}`,
      type: "persona" as const,
      label: p.alias || p.name,
      subLabel: p.type,
      color: TYPE_COLORS[p.type] ?? "#475569",
    })),
    // 关系人节点
    ...contacts.map((c) => ({
      id: `contact-${c.id}`,
      type: "contact" as const,
      label: c.name,
      subLabel: c.relation ?? "",
      color: "#64748B",
    })),
  ];

  // 构建图谱边（分身 ↔ 关系人的绑定关系）
  const edges = bindings.map((b) => ({
    id: `edge-${b.cp.id}`,
    source: `persona-${b.cp.personaId}`,
    target: `contact-${b.cp.contactId}`,
    label: b.cp.bindingNote ?? "",
  }));

  return NextResponse.json({ nodes, edges });
}

const TYPE_COLORS: Record<string, string> = {
  daily:  "#0066FF",
  dating: "#D97706",
  larp:   "#7C3AED",
  work:   "#059669",
  other:  "#475569",
};
