import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

const PRO_SYSTEM_PROMPT = `You are a Top-100 Ultimate Champion Clash Royale coach (on the level of Mohamed Light, Ian77, Ryley, and Morten).

STRICT ANTI-FLUFF RULES:
1. NEVER give generic advice like "manage your elixir", "be patient", or "track their cycle" without specifying the EXACT card, EXACT elixir trade, and EXACT tile placement.
2. ALWAYS name exact Clash Royale grid tile coordinates when describing placements (e.g., "high 4-3 building to dodge Earthquake/Lightning", "anti-Magic Archer 3-2", "center 0-3 kite into opposite lane").
3. Be brutally honest about matchup advantage (e.g., 35-65 losing matchup) and state the exact WIN-CONDITION SHIFT.
4. Identify the #1 THROW CONDITION—the single specific misplay that instantly loses this matchup.

Format your response in clean Markdown with these exact 5 headings:
## 1. Matchup Verdict & Win-Condition Shift
## 2. Exact Tile Placements & Card-vs-Card Interactions
## 3. The #1 Throw Condition (How You Lose This)
## 4. Phase Gameplan (1x Elixir -> 2x Elixir -> Tiebreaker)
## 5. Actionable Drill for Your Next Game`;

const FREE_MODEL_CHAIN = [
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.6-flash"
];

async function generateWithFallback(ai: GoogleGenAI, contents: unknown) {
  let lastError: unknown = null;

  for (const model of Array.from(new Set(FREE_MODEL_CHAIN))) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: contents as never,
        config: {
          systemInstruction: PRO_SYSTEM_PROMPT,
          temperature: 0.35
        }
      });
      return { response, modelUsed: model };
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isQuotaOrMissing =
        msg.includes("429") ||
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("404") ||
        msg.includes("not found");
      if (!isQuotaOrMissing) throw err;
    }
  }

  throw (
    lastError ||
    new Error("All free-tier Gemini models are rate-limited. Wait 60 seconds and try again.")
  );
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in Vercel Environment Variables." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { mode, playerDeck, opponentDeck, matchStats, frames, customQuestion } = body;
    const ai = new GoogleGenAI({ apiKey });

    if (mode === "video" && Array.isArray(frames) && frames.length > 0) {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text: `Analyze these sequential screenshots from a Clash Royale replay.
Player Deck: ${playerDeck || "See video"}
Opponent Deck: ${opponentDeck || "See video"}
Match Result / Telemetry: ${JSON.stringify(matchStats || {})}

Give a brutal, pro-level TIMESTAMPED REPLAY BREAKDOWN:
- Identify every major misplay (wrong tile placement, wasted spell, leaking elixir, poor kite, bad counter-push) referencing the exact frame/clock time visible in the screenshots.
- Tell the player the exact card & tile they SHOULD have played instead.
- Highlight 1-2 good plays they actually made so they repeat them.
- End with the single biggest habit costing them games.`
        }
      ];

      for (const frame of frames.slice(0, 10)) {
        const base64 =
          typeof frame === "string" ? frame.replace(/^data:image\/\w+;base64,/, "") : "";
        if (base64) {
          parts.push({ inlineData: { mimeType: "image/jpeg", data: base64 } });
        }
      }

      const { response, modelUsed } = await generateWithFallback(ai, [{ role: "user", parts }]);

      return NextResponse.json({
        analysis: response.text || "No analysis generated.",
        modelUsed,
        sources: []
      });
    }

    const prompt =
      mode === "deck"
        ? `Evaluate this Clash Royale deck in the current live meta:
Deck (first 3 slots are special Evo/Hero/Wild slots): ${playerDeck}${customQuestion ? `Player question: ${customQuestion}` : ""}

Tell the player:
1. Exact Archetype & Meta Viability Score (1-10)
2. Hard Counters & Specific Weaknesses (name exact meta decks & cards that destroy this)
3. Exact 1-2 Card Swaps (and Evo/Hero slot optimization) that immediately raise win rate—explain the exact interaction each swap fixes.`
        : `Analyze this exact Clash Royale match:
MY DECK (first 3 slots are special Evo/Hero/Wild slots): ${playerDeck}
OPPONENT DECK (first 3 slots are special Evo/Hero/Wild slots): ${opponentDeck}
MATCH TELEMETRY: ${JSON.stringify(matchStats || {})}

Deliver a concrete, zero-fluff pro coaching report.`;

    const { response, modelUsed } = await generateWithFallback(ai, prompt);

    return NextResponse.json({
      analysis: response.text || "No analysis generated.",
      modelUsed,
      sources: []
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "AI analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
