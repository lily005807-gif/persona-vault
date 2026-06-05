import { requireAuth } from "@/lib/auth";
import { ai } from "@eazo/sdk";
import { NextRequest, NextResponse } from "next/server";

ai.configure({ privateKey: process.env.EAZO_PRIVATE_KEY! });

export async function POST(request: NextRequest) {
  const result = requireAuth(request);
  if (!result.ok) return result.response;

  const body = await request.json();
  const { type = "daily", prompt = "" } = body;

  const isLarp = type === "larp";

  const systemPrompt = isLarp
    ? `You are a LARP character generator. Based on the user's scenario, generate a complete character profile in JSON format.
Fields: name (character name), alias (code name), occupation (role), city (location/scene), age, faction, personality (under 100 words), backstory (under 200 words), badge (one of "Classified"/"Top Secret"/"Restricted").
Return JSON only, no other text.`
    : `You are a virtual identity generator helping users protect their privacy. Based on the user's scenario, generate a believable fake personal profile in JSON format.
Fields: name (virtual name), alias (nickname), occupation, city, age (string), personality (under 50 words), backstory (under 100 words).
Make it realistic. Return JSON only, no other text.`;

  try {
    const completion = await ai.chat({
      model: "deepseek.v3.1",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt || (isLarp ? "Generate a mysterious LARP character" : "Generate a virtual identity for everyday social scenarios") },
      ],
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const cleaned = raw.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    let parsed: Record<string, string> = {};
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = { name: "Generation failed", backstory: raw };
    }

    return NextResponse.json({ persona: parsed });
  } catch (err) {
    console.error("AI generate error", err);
    return NextResponse.json({ error: "AI generation failed, please retry" }, { status: 500 });
  }
}
