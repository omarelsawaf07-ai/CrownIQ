import { NextResponse } from "next/server";
import { crFetch, encodeTag, avgElixir, CRBattle, CRCard } from "@/lib/clash";

interface RankingPlayer {
  tag: string;
  name: string;
  rank: number;
}

function parseBattleTimeMs(battleTime?: string): number {
  if (!battleTime || battleTime.length < 15) return Date.now();
  // Format: 20261211T183045.000Z
  const iso = `${battleTime.slice(0, 4)}-${battleTime.slice(4, 6)}-${battleTime.slice(6, 8)}T${battleTime.slice(9, 11)}:${battleTime.slice(11, 13)}:${battleTime.slice(13, 15)}Z`;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

export async function GET() {
  try {
    const rankings = await crFetch<{ items: RankingPlayer[] }>(
      "/locations/global/pathoflegend/players?limit=25",
      300
    ).catch(() => crFetch<{ items: RankingPlayer[] }>("/locations/global/rankings/players?limit=25", 300));

    const topPlayers = (rankings.items || []).slice(0, 12);
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    interface DeckBucket {
      key: string;
      cards: CRCard[];
      wins1d: number;
      games1d: number;
      wins3d: number;
      games3d: number;
      wins7d: number;
      games7d: number;
      samplePlayers: Set<string>;
      sampleMatchups: Array<{
        playerName: string;
        result: "W" | "L";
        oppCards: string[];
        battleTime: string;
      }>;
    }

    const buckets = new Map<string, DeckBucket>();
    let totalMatchesScanned = 0;

    const logs = await Promise.all(
      topPlayers.map((p) =>
        crFetch<CRBattle[]>(`/players/${encodeTag(p.tag)}/battlelog`, 180).catch(() => [])
      )
    );

    for (let i = 0; i < topPlayers.length; i++) {
      const p = topPlayers[i];
      const playerBattles = Array.isArray(logs[i]) ? logs[i] : [];

      for (const b of playerBattles) {
        const me = b.team?.[0];
        const opp = b.opponent?.[0];
        if (!me?.cards || me.cards.length < 8) continue;

        const ageMs = now - parseBattleTimeMs(b.battleTime);
        if (ageMs > 7 * dayMs) continue;

        totalMatchesScanned += 1;
        const won = me.crowns > (opp?.crowns ?? 0);
        const sortedCards = [...me.cards].sort((a, bCard) => a.id - bCard.id);
        const key = sortedCards.map((c) => `${c.id}:${c.evolutionLevel || 0}`).join("|");

        if (!buckets.has(key)) {
          buckets.set(key, {
            key,
            cards: me.cards.slice(0, 8),
            wins1d: 0,
            games1d: 0,
            wins3d: 0,
            games3d: 0,
            wins7d: 0,
            games7d: 0,
            samplePlayers: new Set<string>(),
            sampleMatchups: []
          });
        }

        const entry = buckets.get(key)!;
        entry.games7d += 1;
        if (won) entry.wins7d += 1;

        if (ageMs <= 3 * dayMs) {
          entry.games3d += 1;
          if (won) entry.wins3d += 1;
        }
        if (ageMs <= 1 * dayMs) {
          entry.games1d += 1;
          if (won) entry.wins1d += 1;
        }

        entry.samplePlayers.add(me.name || p.name);
        if (entry.sampleMatchups.length < 4 && opp?.cards) {
          entry.sampleMatchups.push({
            playerName: me.name || p.name,
            result: won ? "W" : "L",
            oppCards: opp.cards.slice(0, 8).map((oc) => oc.name),
            battleTime: b.battleTime
          });
        }
      }
    }

    const decks = Array.from(buckets.values())
      .map((d) => {
        const wr7d = d.games7d ? Math.round((d.wins7d / d.games7d) * 100) : 0;
        const wr3d = d.games3d ? Math.round((d.wins3d / d.games3d) * 100) : 0;
        const wr1d = d.games1d ? Math.round((d.wins1d / d.games1d) * 100) : 0;
        const usageShare7d = totalMatchesScanned
          ? Number(((d.games7d / totalMatchesScanned) * 100).toFixed(1))
          : 0;
        const usageShare3d = totalMatchesScanned
          ? Number(((d.games3d / totalMatchesScanned) * 100).toFixed(1))
          : 0;
        const usageShare1d = totalMatchesScanned
          ? Number(((d.games1d / totalMatchesScanned) * 100).toFixed(1))
          : 0;

        // Composite meta score: weights 7d win rate, 7d usage share, and sample confidence
        const rawScore = wr7d * 0.55 + Math.min(35, usageShare7d * 2.2) + Math.min(10, d.games7d * 1.5);
        const metaScore = Math.max(1, Math.min(99, Math.round(rawScore)));

        return {
          key: d.key,
          cards: d.cards,
          games: d.games7d,
          wins: d.wins7d,
          losses: d.games7d - d.wins7d,
          winRate: wr7d,
          usageShare7d,
          metaScore,
          windows: {
            "1d": { games: d.games1d, wins: d.wins1d, winRate: wr1d, usageShare: usageShare1d },
            "3d": { games: d.games3d, wins: d.wins3d, winRate: wr3d, usageShare: usageShare3d },
            "7d": { games: d.games7d, wins: d.wins7d, winRate: wr7d, usageShare: usageShare7d }
          },
          avgElixir: avgElixir(d.cards),
          samplePlayers: Array.from(d.samplePlayers),
          sampleMatchups: d.sampleMatchups
        };
      })
      .sort((a, b) => b.metaScore - a.metaScore || b.games - a.games);

    return NextResponse.json({
      decks,
      totalMatchesScanned,
      sourceNote: "Computed from live top-player battle logs (1d/3d/7d windows)"
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to compute live meta";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
