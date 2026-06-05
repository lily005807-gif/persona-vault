import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getPersonasByUser } from "@/lib/db/queries/personas";
import { getAllContactsWithPersonas } from "@/lib/db/queries/contact-personas";
import { getContactsByUser } from "@/lib/db/queries/contacts";

// POST /api/ai/conflict-check
// 跨分身冲突预判：检测同一个关系人绑定多个分身时的信息矛盾
export async function POST(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;

  const body = await request.json();
  const { contactId } = body;

  const [personas, contacts, bindings] = await Promise.all([
    getPersonasByUser(userId),
    getContactsByUser(userId),
    getAllContactsWithPersonas(userId),
  ]);

  const targetContact = contacts.find((c) => c.id === Number(contactId));
  if (!targetContact) return NextResponse.json({ conflicts: [] });

  // 找出该关系人绑定的所有分身
  const boundPersonaIds = bindings
    .filter((b) => b.cp.contactId === Number(contactId))
    .map((b) => b.cp.personaId);
  const boundPersonas = personas.filter((p) => boundPersonaIds.includes(p.id));

  if (boundPersonas.length < 2) {
    return NextResponse.json({ conflicts: [], note: "This contact is only linked to one persona, no conflict risk." });
  }

  const personaDescriptions = boundPersonas.map((p) =>
    `Persona "${p.alias || p.name}" (${p.type}): occupation=${p.occupation ?? "N/A"}, city=${p.city ?? "N/A"}, age=${p.age ?? "N/A"}`
  ).join("\n");

  const prompt = `You are a privacy logic analyst. The following are multiple persona profiles known by the same real contact "${targetContact.name}":

${personaDescriptions}

Identify potential logical conflicts (e.g. different occupations, cities, ages stated to the same person). Return a JSON object: { "conflicts": ["conflict description 1", "conflict description 2"] }. If no conflicts, return { "conflicts": [] }. Return JSON only.`;

  try {
    const response = await ai.chat({ messages: [{ role: "user", content: prompt }],
      model: "deepseek.v3.1",
    });
    const text = response.choices[0]?.message?.content ?? "{}";
    // 尝试解析 JSON
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      return NextResponse.json(parsed);
    }
    return NextResponse.json({ conflicts: [text] });
  } catch {
    return NextResponse.json({ conflicts: [] });
  }
}
