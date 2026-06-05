import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { NextRequest, NextResponse } from "next/server";
import { getContactsByUser } from "@/lib/db/queries/contacts";
import { getPersonasByUser } from "@/lib/db/queries/personas";
import { getAllContactsWithPersonas } from "@/lib/db/queries/contact-personas";

// POST /api/ai/sprout
// 基于现有数据"发芽"：分析共同点，建议新的关系建立方向
export async function POST(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;
  const { id: userId } = result.user;

  const body = await request.json();
  const { contactId, mode = "general" } = body;

  // 拉取上下文数据
  const [personas, contacts, bindings] = await Promise.all([
    getPersonasByUser(userId),
    getContactsByUser(userId),
    getAllContactsWithPersonas(userId),
  ]);

  // 聚合当前关系人的绑定分身
  const targetContact = contacts.find((c) => c.id === Number(contactId));
  const boundPersonaIds = bindings
    .filter((b) => b.cp.contactId === Number(contactId))
    .map((b) => b.cp.personaId);
  const boundPersonas = personas.filter((p) => boundPersonaIds.includes(p.id));

  // 其他联系人的共同点分析
  const otherContacts = contacts.filter((c) => c.id !== Number(contactId)).slice(0, 20);

  const contextSummary = `


Linked personas: ${boundPersonas.map(p => `${p.alias || p.name} (${p.type})`).join(", ") || "none"}
Other contacts: ${otherContacts.map(c => `${c.name}/${c.relation}/${c.context ?? ""}`).join("; ").slice(0, 500)}
`.trim();

  const prompt = mode === "conflict"
    ? `You are a privacy protection assistant. Analyze the following relationship network data and identify potential information contradictions or logical conflicts. Data:\n\n${contextSummary}\n\nFind: 1) Information contradictions that could arise if the same person knows multiple personas; 2) Inconsistency risks within the same scenario; 3) Suggested mitigation measures. Be concise and direct, under 200 words.`
    : `You are a relationship analysis assistant. Based on the following relationship network data, analyze common patterns and suggest how to build new valuable relationships. Data:\n\n${contextSummary}\n\nAnalyze: 1) Common themes or patterns in existing relationships; 2) What type of new relationship is most worth building; 3) Which persona would be best to use as an entry point. Provide 2-3 specific actionable suggestions, each under 50 words.`;

  try {
    const response = await ai.chat({ messages: [{ role: "user", content: prompt }],
      model: "deepseek.v3.1",
    });
    const text = response.choices[0]?.message?.content ?? "";
    return NextResponse.json({ result: text, mode });
  } catch {
    return NextResponse.json({ error: "AI analysis temporarily unavailable" }, { status: 500 });
  }
}
