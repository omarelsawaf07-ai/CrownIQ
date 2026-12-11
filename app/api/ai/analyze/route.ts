import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export const maxDuration = 60;

const PRO_SYSTEM_PROMPT = `You are a Top-100 Ultimate Champion Clash Royale coach (on the level of Mohamed Light, Ian77, Ryley, and Morten).

STRICT ANTI-FLUFF RULES (VIOLATION = FAILURE):
1. NEVER give generic advice like "manage your elixir", "be patient", "track their cycle", "wait for double elixir", "defend well", or "don't overcommit" without specifying the EXACT card, EXACT elixir trade, and EXACT tile placement.
2. ALWAYS name exact Clash Royale grid tile coordinates when describing placements (e.g., "high 4-3 building to dodge Earthquake/Lightning", "anti-Magic Archer 3-2", "center 0-3 kite into opposite lane", "bridge-block at 0-1").
3. ALWAYS verify current card mechanics, Evolutions, Heroes, and recent balance changes using Google Search (RoyaleAPI, r/ClashRoyale, X/Twitter pro threads, YouTube pro guides) before giving matchup advice.
4. Be brutally honest about matchup advantage (e.g., 35-65 losing matchup, 55-45 slight advantage) and state the exact WIN-CONDITION SHIFT (how your win condition changes in this specific matchup—e.g., spell-cycle + defensive buildings instead of aggressive pushes).
5. Identify the #1 THROW CONDITION—the single specific misplay that instantly loses this matchup.

Format your response in clean Markdown with these exact 5 headings:
## 1. Matchup Verdict & Win-Condition Shift
## 2. Exact Tile Placements & Card-vs-Card Interactions
## 3. The #1 Throw Condition (How You Lose This)
## 4. Phase Gameplan (1x Elixir -> 2x Elixir -> Tiebreaker)
## 5. Actionable Drill for Your Next Game`;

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
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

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

      for (const frame of frames.slice(0, 12)) {
        const base64 = typeof frame === "string" ? frame.replace(/^data:image\/\w+;base64,/, "") : "";
        if (base64) {
          parts.push({
            inlineData: {
              mimeType: "image/jpeg",
              data: base64
            }
          });
        }
      }

      const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: PRO_SYSTEM_PROMPT,
          temperature: 0.4
        }
      });

      return NextResponse.json({
        analysis: response.text || "No analysis generated.",
        sources: []
      });
    }

    // Mode 1: Quick Pro Matchup Analysis (or Deck Critique) with Live Google Search Grounding
    const prompt =
      mode === "deck"
        ? `Evaluate this Clash Royale deck in the current live meta:
Deck (in exact slot order, first 3 are special Evo/Hero/Wild slots): ${playerDeck}
${customQuestion ? `Player question: ${customQuestion}` : ""}

Search Reddit (r/ClashRoyale), X, and RoyaleAPI for current meta matchups. Tell the player:
1. Exact Archetype & Meta Viability Score (1-10)
2. Hard Counters & Specific Weaknesses (name exact meta decks & cards that destroy this)
3. Exact 1-2 Card Swaps (and Evo/Hero slot optimization) that immediately raise win rate—explain the exact interaction each swap fixes.`
        : `Analyze this exact Clash Royale match:
MY DECK (first 3 slots are special Evo/Hero/Wild slots): ${playerDeck}
OPPONENT DECK (first 3 slots are special Evo/Hero/Wild slots): ${opponentDeck}
MATCH TELEMETRY: ${JSON.stringify(matchStats || {})}

Use Google Search to check pro Clash Royale opinions from RoyaleAPI, Reddit r/ClashRoyale, X, and YouTube on how this exact archetype/deck matchup is played in the current meta. Deliver a concrete, zero-fluff pro coaching report.`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: PRO_SYSTEM_PROMPT,
        tools: [{ googleSearch: {} }],
        temperature: 0.35
      }
    });

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .map((c: { web?: { title?: string; uri?: string } }) => c.web)
      .filter((w): w is { title?: string; uri?: string } => Boolean(w?.uri))
      .slice(0, 6);

    return NextResponse.json({
      analysis: response.text || "No analysis generated.",
      sources
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "AI analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
