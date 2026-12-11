import { NextResponse } from "next/server";
import { crFetch, encodeTag, CRBattle, CRCard } from "@/lib/clash";

interface RankingPlayer {
  tag: string;
  name: string;
  rank: number;
  eloRating?: number;
  trophies?: number;
}

interface AggregatedDeck {
  key: string;
  cards: CRCard[];
  wins: number;
  losses: number;
  games: number;
  winRate: number;
  avgElixir: string;
  samplePlayers: string[];
}

export async function GET() {
  try {
    // Pull top global Path of Legend / Ladder players
    let topPlayers: RankingPlayer[] = [];
    try {
      const pol = await crFetch<{ items: RankingPlayer[] }>(
        "/locations/global/pathoflegend/players?limit=30",
        1800
      );
      topPlayers = pol.items || [];
    } catch {
      const ladder = await crFetch<{ items: RankingPlayer[] }>(
        "/locations/global/rankings/players?limit=30",
        1800
      );
      topPlayers = ladder.items || [];
    }

    // Fetch battle logs in parallel for top 24 players to build a live, real deck database
    const sample = topPlayers.slice(0, 24);
    const battleLists = await Promise.allSettled(
      sample.map((p) => crFetch<CRBattle[]>(`/players/${encodeTag(p.tag)}/battlelog`, 1800))
    );

    const deckMap = new Map<string, AggregatedDeck>();
    let totalMatchesScanned = 0;

    for (const result of battleLists) {
      if (result.status !== "fulfilled" || !Array.isArray(result.value)) continue;

      for (const battle of result.value) {
        if (!battle.team?.[0]?.cards || !battle.opponent?.[0]?.cards) continue;
        if (battle.team[0].cards.length !== 8 || battle.opponent[0].cards.length !== 8) continue;
        totalMatchesScanned++;

        const sides = [
          { player: battle.team[0], opp: battle.opponent[0] },
          { player: battle.opponent[0], opp: battle.team[0] }
        ];

        for (const { player, opp } of sides) {
          if (player.crowns === opp.crowns) continue;
          const won = player.crowns > opp.crowns;
          const deckKey = player.cards
            .map((c, idx) => `${c.id}:${idx < 3 ? c.evolutionLevel || 0 : 0}`)
            .sort()
            .join("|");

          const existing = deckMap.get(deckKey);
          if (existing) {
            existing.games += 1;
            if (won) existing.wins += 1;
            else existing.losses += 1;
            existing.winRate = Math.round((existing.wins / existing.games) * 1000) / 10;
            if (existing.samplePlayers.length < 3 && !existing.samplePlayers.includes(player.name)) {
              existing.samplePlayers.push(player.name);
            }
          } else {
            const costs = player.cards
              .map((c) => c.elixirCost)
              .filter((n): n is number => typeof n === "number");
            const avg = costs.length
              ? (costs.reduce((a, b) => a + b, 0) / costs.length).toFixed(1)
              : "—";

            deckMap.set(deckKey, {
              key: deckKey,
              cards: player.cards,
              wins: won ? 1 : 0,
              losses: won ? 0 : 1,
              games: 1,
              winRate: won ? 100 : 0,
              avgElixir: avg,
              samplePlayers: [player.name]
            });
          }
        }
      }
    }

    const decks = Array.from(deckMap.values()).sort((a, b) => {
      if (b.games !== a.games) return b.games - a.games;
      return b.winRate - a.winRate;
    });

    return NextResponse.json({
      source: "Live Top-Ladder Battle Logs (Supercell API)",
      totalMatchesScanned,
      uniqueDecksCount: decks.length,
      decks
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to aggregate live meta decks";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
