import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { buildMatchupFacts, detectArchetype } from "@/lib/cr-engine";

export const maxDuration = 60;

const PRO_SYSTEM_PROMPT = `You are a Top-100 Ultimate Champion Clash Royale coach.
You MUST obey the VERIFIED_FACTS and STRICT_FORBIDDEN_CLAIMS provided in the prompt.
NEVER invent a spell kill or building interaction that contradicts STRICT_FORBIDDEN_CLAIMS or VERIFIED_FACTS.
Speak like an experienced pro coach—direct, specific, and grounded in exact card interactions and grid tiles.

Format your response in clean Markdown with these exact 5 headings:
## 1. Matchup Verdict & Archetype Dynamic
## 2. Verified Card & Spell Interactions + Tile Placements
## 3. The #1 Throw Condition
## 4. 1x vs 2x Elixir Gameplan
## 5. Next-Game Focus`;

const FREE_MODEL_CHAIN = [
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.6-flash"
];

function parseCardsFromDeckString(deckStr: string) {
  if (!deckStr) return [];
  return deckStr
    .split(",")
    .map((part) => part.replace(/\[(EVO|HERO)\]/gi, "").trim())
    .filter(Boolean)
    .map((name) => ({ name }));
}

async function generateWithFallback(ai: GoogleGenAI, contents: unknown) {
  let lastError: unknown = null;

  for (const model of Array.from(new Set(FREE_MODEL_CHAIN))) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: contents as never,
        config: {
          systemInstruction: PRO_SYSTEM_PROMPT,
          temperature: 0.25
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

    const myParsed = parseCardsFromDeckString(playerDeck || "");
    const oppParsed = parseCardsFromDeckString(opponentDeck || "");
    const facts = buildMatchupFacts(myParsed, oppParsed);

    if (mode === "video" && Array.isArray(frames) && frames.length > 0) {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text: `Analyze these sequential screenshots from a Clash Royale replay.
MY_ARCHETYPE: ${facts.myArchetype} | OPP_ARCHETYPE: ${facts.oppArchetype}
Player Deck: ${playerDeck || "See video"}
Opponent Deck: ${opponentDeck || "See video"}
Match Result / Telemetry: ${JSON.stringify(matchStats || {})}
VERIFIED_FACTS: ${JSON.stringify(facts.verifiedInteractions)}
STRICT_FORBIDDEN_CLAIMS: ${JSON.stringify(facts.strictForbiddenClaims)}

Give a direct, pro-level TIMESTAMPED REPLAY BREAKDOWN obeying STRICT_FORBIDDEN_CLAIMS.`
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
        facts
      });
    }

    const prompt =
      mode === "deck"
        ? `Evaluate this Clash Royale deck in the current live meta:
DETECTED_ARCHETYPE: ${detectArchetype(myParsed)}
DECK: ${playerDeck}
${customQuestion ? `Player question: ${customQuestion}` : ""}
VERIFIED_CARD_FACTS: ${JSON.stringify(facts.verifiedInteractions)}
STRICT_FORBIDDEN_CLAIMS: ${JSON.stringify(facts.strictForbiddenClaims)}

Give a sharp, accurate pro deck evaluation:
1. Archetype & Meta Viability Score (1-10)
2. Real Matchup Vulnerabilities (based on missing roles/win-cons/counters)
3. Exact 1-2 Card Swaps & why each swap fixes a real interaction.`
        : `Analyze this exact Clash Royale match:
MY_ARCHETYPE: ${facts.myArchetype} (WinCons: ${facts.myWinCons.join(", ") || "None detected"}, Buildings: ${facts.myBuildings.join(", ") || "None"})
OPP_ARCHETYPE: ${facts.oppArchetype} (WinCons: ${facts.oppWinCons.join(", ") || "None detected"}, Buildings: ${facts.oppBuildings.join(", ") || "None"})
MY_DECK: ${playerDeck}
OPP_DECK: ${opponentDeck}
MATCH_TELEMETRY: ${JSON.stringify(matchStats || {})}
VERIFIED_FACTS: ${JSON.stringify(facts.verifiedInteractions)}
STRICT_FORBIDDEN_CLAIMS: ${JSON.stringify(facts.strictForbiddenClaims)}

Deliver a concrete pro coaching report using ONLY verified interactions.`;

    const { response, modelUsed } = await generateWithFallback(ai, prompt);

    return NextResponse.json({
      analysis: response.text || "No analysis generated.",
      modelUsed,
      facts
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "AI analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
