import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { NextRequest, NextResponse } from "next/server";

ai.configure({ privateKey: process.env.EAZO_PRIVATE_KEY! });

export async function POST(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;

  const body = await request.json();
  const { notes = [], personaInfo = "", lang = "en" } = body;

  if (!notes.length) {
    return NextResponse.json({ hint: "" });
  }

  const notesSummary = (notes as string[]).slice(0, 5).join("\n- ");
  const langInstruction = lang === "zh"
    ? "请用中文回答。"
    : "Please respond in English.";

  const prompt = `You are a conversation prediction assistant. The user is using this virtual persona: ${personaInfo}

Records of what the user said to a certain contact:
- ${notesSummary}

Based on the above, predict 1-2 follow-up questions the contact might ask next time they meet. Give short hints (each under 50 words).
Return only the hints, separated by newlines, no numbering, no extra explanation.
${langInstruction}`;

  try {
    const completion = await ai.chat({
      model: "deepseek.v3.1",
      messages: [{ role: "user", content: prompt }],
    });
    const hint = completion.choices[0]?.message?.content?.trim() ?? "";
    return NextResponse.json({ hint });
  } catch (err) {
    console.error("AI hint error", err);
    return NextResponse.json({ hint: "" });
  }
}
