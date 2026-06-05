import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { db } from "@/lib/db/client";
import { clues, characters, npcDialogues, reasoningNotes } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";

export async function POST(req: NextRequest, { params }: { params: Promise<{ caseId: string }> }) {
  const auth = requireAuth(req);
  if (!auth.ok) return auth.response;
  const { id: userId } = auth.user;
  const { caseId } = await params;
  const body = await req.json();
  const { caseName = "Unknown Case", mySuspect = "" } = body;

  const [allClues, allChars, allDialogues, reasoningRows] = await Promise.all([
    db.select().from(clues).where(and(eq(clues.caseId, Number(caseId)), eq(clues.userId, userId))),
    db.select().from(characters).where(eq(characters.caseId, Number(caseId))),
    db.select().from(npcDialogues).where(and(eq(npcDialogues.caseId, Number(caseId)), eq(npcDialogues.userId, userId))),
    db.select().from(reasoningNotes).where(and(eq(reasoningNotes.caseId, Number(caseId)), eq(reasoningNotes.userId, userId))),
  ]);

  const clueCount = allClues.length;
  const dialogueCount = allDialogues.length;
  const hasReasoning = reasoningRows.length > 0 && reasoningRows[0].content.length > 20;

  const charList = allChars.map(c =>
    `- ${c.name} (${c.faction})${c.secrets ? `, secret: ${c.secrets}` : ""}`
  ).join("\n");

  const clueList = allClues.slice(0, 15).map(c => `- [${c.type}] ${c.title}: ${c.content}`).join("\n") || "None recorded.";
  const reasoning = reasoningRows[0]?.content ?? "No reasoning recorded.";

  const prompt = `You are generating a post-game debrief report for a murder mystery game.

CASE: ${caseName}
PLAYER'S FINAL SUSPECT: ${mySuspect || "Not specified"}

CHARACTERS & THEIR SECRETS:
${charList}

CLUES COLLECTED (${clueCount} total):
${clueList}

PLAYER'S REASONING:
${reasoning}

ENGAGEMENT: ${dialogueCount} NPC dialogue exchanges recorded.

Generate a comprehensive post-game report with:
1. CASE SUMMARY: Brief 2-sentence recap of the case
2. SCORE (0-100): Based on clues collected (${clueCount}), dialogues engaged (${dialogueCount}), reasoning quality
3. KEY MOMENTS: The 3 most important clues or decisions in this case
4. INFORMATION FLOW: Which character's secrets were closest to being exposed, and how
5. PERFORMANCE REVIEW: What the player did well, and what they missed
6. THE TRUTH: Reveal the actual culprit with their motive (based on who has the strongest motive from the character secrets)

Format with clear sections and emojis. Be engaging and narrative. Respond in the same language as the case content.`;

  try {
    const response = await ai.chat({ messages: [{ role: "user", content: prompt }], model: "deepseek.v3.1" });
    const aiSummary = response.choices[0]?.message?.content ?? "";

    // Estimate score
    let score = 40;
    if (clueCount >= 3) score += 15;
    if (clueCount >= 6) score += 10;
    if (dialogueCount >= 5) score += 15;
    if (dialogueCount >= 10) score += 10;
    if (hasReasoning) score += 10;
    score = Math.min(score, 100);

    return NextResponse.json({ aiSummary, score, clueCount, dialogueCount });
  } catch {
    return NextResponse.json({ error: "AI report generation failed" }, { status: 500 });
  }
}
