import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { db } from "@/lib/db/client";
import { characters, cases, caseEvents } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

ai.configure({ privateKey: process.env.EAZO_PRIVATE_KEY! });

// POST /api/ai/case-deduce
// Analyse the full case: motives, info leaks, deduction chain, likely culprit
export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;

  const { caseId, mode = "motives", lang = "en" } = await req.json();
  // mode: "motives" | "info_flow" | "deduce" | "who_dunnit"

  const [cas, chars, events] = await Promise.all([
    db.select().from(cases).where(and(eq(cases.id, caseId), eq(cases.userId, userId))).then(r => r[0]),
    db.select().from(characters).where(and(eq(characters.caseId, caseId), eq(characters.userId, userId))),
    db.select().from(caseEvents).where(and(eq(caseEvents.caseId, caseId), eq(caseEvents.userId, userId))).limit(30),
  ]);

  if (!cas) return NextResponse.json({ error: "Case not found" }, { status: 404 });

  const langNote = lang === "zh" ? "请用中文输出。" : "Output in English.";

  const charSummary = chars.map(c =>
    `- ${c.name}${c.codeName ? ` [${c.codeName}]` : ""}: faction=${c.faction ?? "?"}, public="${c.publicInfo ?? ""}", secrets="${c.secrets ?? "hidden"}", objective="${c.objective ?? "?"}"`
  ).join("\n");

  const eventSummary = events.slice(0, 20).map(e =>
    `  [${e.type}] from=${e.fromCharId ?? "?"} to=${e.toCharId ?? "all"}: ${e.content}`
  ).join("\n");

  const prompts: Record<string, string> = {
    motives: `Analyse each character's motive. For each, give: possible motive, what they're hiding, their risk level (High/Med/Low). Be concise, one paragraph per character. ${langNote}`,
    info_flow: `Trace information flow between characters based on the events log. Which secrets have likely been leaked? Which character knows the most? Output as a bullet list. ${langNote}`,
    deduce: `Based on all available evidence, build a deduction chain: clues → intermediate conclusions → final hypothesis. Format as numbered steps. ${langNote}`,
    who_dunnit: `Make a definitive deduction:  most likely the culprit (or primary suspect)? Give confidence % and 3 key reasons. Then give the second suspect with 2 reasons. ${langNote}`,
  };

  const prompt = `Case: "${cas.title}" | Setting: ${cas.setting ?? "unknown"}

Characters:
${charSummary}

Events log:
${eventSummary || "(no events recorded yet)"}

Task: ${prompts[mode] ?? prompts.motives}`;

  try {
    const response = await ai.chat({
      model: "deepseek.v3.1",
      messages: [{ role: "user", content: prompt }],
    });
    const analysis = response.choices[0]?.message?.content ?? "";
    return NextResponse.json({ analysis, mode, caseTitle: cas.title });
  } catch {
    return NextResponse.json({ error: "AI analysis unavailable" }, { status: 500 });
  }
}
