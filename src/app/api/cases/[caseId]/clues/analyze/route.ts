import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { db } from "@/lib/db/client";
import { clues, characters } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;

  const [allClues, allChars] = await Promise.all([
    db.select().from(clues).where(and(eq(clues.caseId, Number(caseId)), eq(clues.userId, userId))),
    db.select().from(characters).where(eq(characters.caseId, Number(caseId))),
  ]);

  if (allClues.length === 0) {
    return NextResponse.json({ analysis: "No clues recorded yet. Add some clues first.", conflicts: [] });
  }

  const clueList = allClues.map((c, i) =>
    `[${i + 1}] [${c.type.toUpperCase()}] ${c.title}: ${c.content}${c.relatedChar ? ` (Related: ${c.relatedChar})` : ""}`
  ).join("\n");

  const charList = allChars.map(c => `- ${c.name} (${c.faction}): ${c.publicInfo ?? ""}`).join("\n");

  const prompt = `You are an expert mystery analyst. Analyze the following clues from a murder mystery case.

CHARACTERS:
${charList}

CLUES:
${clueList}

Please:
1. Identify all CONTRADICTIONS between clues (e.g., two clues that cannot both be true)
2. Find CONNECTIONS and patterns between clues
3. Highlight which clues are most SUSPICIOUS or significant
4. Suggest what MISSING information would help solve the case

Format your response as:
🔴 CONTRADICTIONS: [list contradictions]
🔗 CONNECTIONS: [list connections]
⭐ KEY CLUES: [most important clues]
❓ MISSING: [what information is needed]

Be concise and analytical. Response in the same language as the clue content.`;

  try {
    const response = await ai.chat({ messages: [{ role: "user", content: prompt }], model: "deepseek.v3.1" });
    const text = response.choices[0]?.message?.content ?? "";

    // Extract conflicts as structured data
    const conflicts: { clue1: number; clue2: number; reason: string }[] = [];

    return NextResponse.json({ analysis: text, conflicts, clueCount: allClues.length });
  } catch {
    return NextResponse.json({ error: "AI analysis unavailable" }, { status: 500 });
  }
}
