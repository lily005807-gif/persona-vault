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
  const { reasoning } = await req.json();

  const [allClues, allChars] = await Promise.all([
    db.select().from(clues).where(and(eq(clues.caseId, Number(caseId)), eq(clues.userId, userId))),
    db.select().from(characters).where(eq(characters.caseId, Number(caseId))),
  ]);

  const clueContext = allClues.length > 0
    ? allClues.map(c => `- [${c.type}] ${c.title}: ${c.content}`).join("\n")
    : "No clues recorded.";

  const charContext = allChars.map(c => `- ${c.name} (${c.faction})`).join("\n");

  const prompt = `You are a logic expert reviewing someone's deduction in a murder mystery game.

CHARACTERS IN THE CASE:
${charContext}

KNOWN CLUES:
${clueContext}

PLAYER'S REASONING:
${reasoning}

Analyze the reasoning and identify:
1. LOGICAL FLAWS: jumps in logic, unsupported assumptions, circular reasoning
2. MISSING EVIDENCE: claims made without supporting clues
3. STRONG POINTS: parts of the reasoning that are well-supported
4. SUGGESTIONS: what the player should investigate next

Format:
⚠️ LOGICAL FLAWS: [list flaws]
📎 MISSING EVIDENCE: [what needs evidence]
✅ STRONG POINTS: [what's well-argued]
🎯 NEXT STEPS: [suggested investigations]

Be constructive and specific. Respond in the same language as the reasoning text.`;

  try {
    const response = await ai.chat({ messages: [{ role: "user", content: prompt }], model: "deepseek.v3.1" });
    const text = response.choices[0]?.message?.content ?? "";
    return NextResponse.json({ analysis: text });
  } catch {
    return NextResponse.json({ error: "AI analysis unavailable" }, { status: 500 });
  }
}
