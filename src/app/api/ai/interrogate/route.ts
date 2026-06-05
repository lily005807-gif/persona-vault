import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { db } from "@/lib/db/client";
import { characters, cases } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

ai.configure({ privateKey: process.env.EAZO_PRIVATE_KEY! });

// POST /api/ai/interrogate
// Body: { caseId, interrogatorCharId, playerCharId, message, history, lang }
// AI plays the interrogator character and responds to the player's message
export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;

  const { caseId, interrogatorCharId, playerCharId, message, history = [], lang = "en" } = await req.json();

  // Load characters
  const [interrogator, player, cas] = await Promise.all([
    db.select().from(characters).where(and(eq(characters.id, interrogatorCharId), eq(characters.userId, userId))).then(r => r[0]),
    db.select().from(characters).where(and(eq(characters.id, playerCharId), eq(characters.userId, userId))).then(r => r[0]),
    db.select().from(cases).where(and(eq(cases.id, caseId), eq(cases.userId, userId))).then(r => r[0]),
  ]);

  if (!interrogator || !player || !cas) {
    return NextResponse.json({ error: "Characters or case not found" }, { status: 404 });
  }

  const langNote = lang === "zh" ? "请用中文回答。" : "Respond in English.";

  const systemPrompt = `You are roleplaying as ${interrogator.name}${interrogator.codeName ? ` (${interrogator.codeName})` : ""} in a murder mystery / LARP session.

Case: "${cas.title}"
Setting: ${cas.setting ?? "unknown"}

Your character profile:
- Faction: ${interrogator.faction ?? "unknown"}
- Public info: ${interrogator.publicInfo ?? "none"}
- Your secrets (do NOT reveal directly): ${interrogator.secrets ?? "none"}
- Personality under questioning: ${interrogator.personality ?? "assertive, suspicious"}
- Your objective: ${interrogator.objective ?? "find the truth"}

The person you are interrogating is: ${player.name}${player.codeName ? ` (${player.codeName})` : ""}
Their public info: ${player.publicInfo ?? "unknown"}

Rules:
1. Stay in character at all times. Never break the fourth wall.
2. You are suspicious of ${player.name}. Press them on inconsistencies.
3. Reveal your own secrets only if dramatically forced to — and even then, grudgingly.
4. Ask sharp follow-up questions. Keep the pressure on.
5. Keep each response under 120 words.
${langNote}`;

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...history.map((h: { role: string; content: string }) => ({
      role: h.role as "user" | "assistant",
      content: h.content,
    })),
    { role: "user" as const, content: message },
  ];

  try {
    const response = await ai.chat({ model: "deepseek.v3.1", messages });
    const reply = response.choices[0]?.message?.content ?? "";
    return NextResponse.json({ reply, interrogatorName: interrogator.name });
  } catch {
    return NextResponse.json({ error: "AI unavailable" }, { status: 500 });
  }
}
