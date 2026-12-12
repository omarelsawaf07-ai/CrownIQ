"use client";
import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Trophy,
  Swords,
  Layers,
  Flame,
  Crown,
  Sparkles,
  Loader2,
  AlertCircle,
  BarChart3
} from "lucide-react";
import { CRPlayer, CRBattle, CRCard, avgElixir, shortestCycleCost } from "@/lib/clash";
import { detectArchetype } from "@/lib/cr-engine";
import DeckGrid from "@/components/DeckGrid";
import CoachDrawer from "@/components/CoachDrawer";

interface MetaDeck {
  key: string;
  cards: CRCard[];
  wins: number;
  losses: number;
  games: number;
  winRate: number;
  avgElixir: string;
  samplePlayers: string[];
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"player" | "meta" | "decklab">("player");
  const [tagInput, setTagInput] = useState("");
  const [loadingPlayer, setLoadingPlayer] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [player, setPlayer] = useState<CRPlayer | null>(null);
  const [battles, setBattles] = useState<CRBattle[]>([]);
  const [selectedBattle, setSelectedBattle] = useState<CRBattle | null>(null);

  const [metaDecks, setMetaDecks] = useState<MetaDeck[]>([]);
  const [metaScanned, setMetaScanned] = useState(0);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [metaFilter, setMetaFilter] = useState("");

  const [allCards, setAllCards] = useState<CRCard[]>([]);
  const [labDeck, setLabDeck] = useState<CRCard[]>([]);
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [cardSearch, setCardSearch] = useState("");
  const [deckReport, setDeckReport] = useState<string | null>(null);
  const [deckModelUsed, setDeckModelUsed] = useState<string | null>(null);
  const [loadingDeckAi, setLoadingDeckAi] = useState(false);

  const cardCatalog = useMemo(() => {
    const map: Record<number, CRCard> = {};
    for (const c of allCards) map[c.id] = c;
    return map;
  }, [allCards]);

  useEffect(() => {
    fetch("/api/cr/cards")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.items) && d.items.length > 0) {
          setAllCards(d.items);
          setLabDeck(d.items.slice(0, 8));
        }
      })
      .catch(() => {});
  }, []);

  const searchPlayer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!tagInput.trim()) return;
    setLoadingPlayer(true);
    setPlayerError(null);
    setActiveTab("player");
    try {
      const clean = tagInput.trim().replace(/^#/, "");
      const res = await fetch(`/api/cr/player/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load player");
      setPlayer(data.player);
      setBattles(data.battles || []);
    } catch (err: unknown) {
      setPlayerError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setLoadingPlayer(false);
    }
  };

  const loadLiveMeta = async () => {
    setLoadingMeta(true);
    setMetaError(null);
    try {
      const res = await fetch("/api/cr/meta");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load live meta");
      setMetaDecks(data.decks || []);
      setMetaScanned(data.totalMatchesScanned || 0);
    } catch (err: unknown) {
      setMetaError(err instanceof Error ? err.message : "Meta fetch failed");
    } finally {
      setLoadingMeta(false);
    }
  };

  useEffect(() => {
    if ((activeTab === "meta" || activeTab === "decklab") && metaDecks.length === 0 && !loadingMeta) {
      loadLiveMeta();
    }
  }, [activeTab]);

  const labMetaMatch = useMemo(() => {
    if (labDeck.length < 8 || metaDecks.length === 0) return null;
    const ids = new Set(labDeck.map((c) => c.id));
    return metaDecks.find((m) => m.cards.every((c) => ids.has(c.id))) || null;
  }, [labDeck, metaDecks]);

  const evoCount = labDeck.slice(0, 3).filter((c) => c.evolutionLevel === 1).length;
  const heroCount = labDeck.slice(0, 3).filter((c) => c.evolutionLevel && c.evolutionLevel >= 2).length;
  const totalElixirCost = labDeck.reduce((sum, c) => sum + (typeof c.elixirCost === "number" ? c.elixirCost : 0), 0);
  const detectedLabArchetype = detectArchetype(labDeck);

  const analyzeLabDeck = async () => {
    if (labDeck.length < 8) return;
    setLoadingDeckAi(true);
    setDeckReport(null);
    setDeckModelUsed(null);
    try {
      const deckStr = labDeck
        .map((c, idx) => `${c.name}${idx < 3 && c.evolutionLevel === 1 ? " [EVO]" : idx < 3 && c.evolutionLevel && c.evolutionLevel >= 2 ? " [HERO]" : ""}`)
        .join(", ");
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "deck", playerDeck: deckStr })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Deck analysis failed");
      setDeckReport(data.analysis);
      setDeckModelUsed(data.modelUsed || null);
    } catch (err: unknown) {
      setDeckReport(err instanceof Error ? `Error: ${err.message}` : "Error analyzing deck");
    } finally {
      setLoadingDeckAi(false);
    }
  };

  const filteredMeta = metaDecks.filter((d) =>
    !metaFilter.trim()
      ? true
      : d.cards.some((c) => c.name.toLowerCase().includes(metaFilter.toLowerCase()))
  );

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#232d42] bg-[#0b0e14]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 font-black text-white">
              <Crown className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Crown<span className="text-blue-400">IQ</span>
            </span>
          </div>

          <form onSubmit={searchPlayer} className="flex flex-1 max-w-md items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Enter Player Tag (e.g. #2PP0LYQ)"
                className="w-full rounded-lg border border-[#232d42] bg-[#121721] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loadingPlayer}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {loadingPlayer ? "..." : "Lookup"}
            </button>
          </form>

          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
            DEV TEST MODE • Unlimited
          </span>
        </div>

        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {[
            { id: "player", label: "Player & Battles", icon: Swords },
            { id: "meta", label: "Live Meta Decks", icon: Flame },
            { id: "decklab", label: "Deck Lab & Stats", icon: Layers }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === t.id
                    ? "bg-[#182030] text-blue-400 border border-[#232d42]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {activeTab === "player" && (
          <div className="space-y-6">
            {playerError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{playerError}</span>
              </div>
            )}

            {!player && !loadingPlayer && (
              <div className="rounded-2xl border border-[#232d42] bg-[#121721] p-8 text-center">
                <Trophy className="mx-auto mb-3 h-10 w-10 text-blue-400" />
                <h1 className="text-2xl font-extrabold text-white">
                  Live Clash Royale Account & Pro AI Coaching
                </h1>
                <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">
                  Enter any Clash Royale player tag above to pull real live battle logs directly
                  from Supercell&apos;s API, inspect every Evolution & Hero, and get pro-level
                  matchup or video replay coaching.
                </p>
              </div>
            )}

            {player && (
              <>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="md:col-span-2 rounded-xl border border-[#232d42] bg-[#121721] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h1 className="text-2xl font-extrabold text-white">{player.name}</h1>
                        <p className="text-xs text-slate-400">
                          {player.tag} • {player.clan?.name || "No Clan"}
                        </p>
                      </div>
                      <div className="rounded-lg bg-amber-500/15 px-3 py-1.5 text-sm font-bold text-amber-400">
                        🏆 {player.trophies.toLocaleString()} Trophies
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-lg bg-[#182030] p-3">
                        <div className="text-xs text-slate-400">Best Trophies</div>
                        <div className="text-base font-bold text-white">
                          {player.bestTrophies.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#182030] p-3">
                        <div className="text-xs text-slate-400">Wins / Losses</div>
                        <div className="text-base font-bold text-white">
                          {player.wins.toLocaleString()} / {player.losses.toLocaleString()}
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#182030] p-3">
                        <div className="text-xs text-slate-400">3-Crown Wins</div>
                        <div className="text-base font-bold text-white">
                          {player.threeCrownWins.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#232d42] bg-[#121721] p-4">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-400">
                      <span>CURRENT DECK</span>
                      <span>Avg {avgElixir(player.currentDeck)} Elixir</span>
                    </div>
                    <DeckGrid cards={player.currentDeck} cardCatalog={cardCatalog} compact />
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-base font-bold text-white">Recent Battles ({battles.length})</h2>
                  {battles.map((b, i) => {
                    const me = b.team[0];
                    const opp = b.opponent[0];
                    if (!me || !opp) return null;
                    const won = me.crowns > opp.crowns;
                    const lost = me.crowns < opp.crowns;

                    return (
                      <div
                        key={`${b.battleTime}-${i}`}
                        className={`rounded-xl border border-[#232d42] bg-[#121721] p-4 border-l-4 ${
                          won ? "border-l-emerald-500" : lost ? "border-l-rose-500" : "border-l-slate-500"
                        }`}
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`rounded px-2 py-0.5 text-xs font-bold ${
                                won
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : lost
                                  ? "bg-rose-500/20 text-rose-400"
                                  : "bg-slate-600/30 text-slate-300"
                              }`}
                            >
                              {won ? "VICTORY" : lost ? "DEFEAT" : "DRAW"} {me.crowns}–{opp.crowns}
                            </span>
                            <span className="text-xs text-slate-400">
                              {b.gameMode?.name || b.type}
                              {typeof me.elixirLeaked === "number"
                                ? ` • Leaked ${me.elixirLeaked.toFixed(1)} Elixir`
                                : ""}
                            </span>
                          </div>

                          <button
                            onClick={() => setSelectedBattle(b)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                          >
                            <Sparkles className="h-3.5 w-3.5" /> AI Coach Report
                          </button>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <div className="mb-2 text-xs font-semibold text-slate-200">{me.name} (You)</div>
                            <DeckGrid cards={me.cards} cardCatalog={cardCatalog} compact />
                          </div>
                          <div>
                            <div className="mb-2 text-xs font-semibold text-slate-200">{opp.name} (Opponent)</div>
                            <DeckGrid cards={opp.cards} cardCatalog={cardCatalog} compact />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "meta" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-white">Live Top-Ladder Meta Decks</h1>
                <p className="text-xs text-slate-400">
                  Aggregated live from {metaScanned} real top-ladder battles ({metaDecks.length} unique decks)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={metaFilter}
                  onChange={(e) => setMetaFilter(e.target.value)}
                  placeholder="Filter by card name..."
                  className="rounded-lg border border-[#232d42] bg-[#121721] px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  onClick={loadLiveMeta}
                  disabled={loadingMeta}
                  className="rounded-lg bg-[#182030] border border-[#232d42] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-blue-500"
                >
                  {loadingMeta ? "Scanning..." : "Refresh Live"}
                </button>
              </div>
            </div>

            {metaError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
                {metaError}
              </div>
            )}

            {loadingMeta && (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-400" />
                Scanning real top-ladder battle logs...
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {filteredMeta.map((deck) => (
                <div key={deck.key} className="rounded-xl border border-[#232d42] bg-[#121721] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-400">
                      {deck.winRate}% WR ({deck.wins}W–{deck.losses}L)
                    </span>
                    <span className="text-slate-400">
                      {deck.avgElixir} Avg Elixir • {deck.games} games
                    </span>
                  </div>
                  <DeckGrid cards={deck.cards} cardCatalog={cardCatalog} compact />
                  <div className="flex flex-col gap-2.5 border-t border-[#232d42] pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-400">Used by:</span>
                      {deck.samplePlayers.map((name) => (
                        <span
                          key={name}
                          className="rounded-md bg-[#182030] border border-[#2a3650] px-2 py-0.5 text-xs font-semibold text-slate-100"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                    <button
                      onClick={() => {
                        setLabDeck(deck.cards);
                        setActiveTab("decklab");
                      }}
                      className="self-start rounded-lg bg-blue-600/15 px-3 py-1.5 text-xs font-semibold text-blue-400 hover:bg-blue-600/25"
                    >
                      Open in Deck Lab →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "decklab" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-white">Deck Lab & Live Stats</h1>
                <p className="text-xs text-slate-400">
                  Archetype: <span className="font-semibold text-blue-400">{detectedLabArchetype}</span> • {allCards.length} official cards synced
                </p>
              </div>
              <button
                onClick={analyzeLabDeck}
                disabled={loadingDeckAi || labDeck.length < 8}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {loadingDeckAi ? "Analyzing..." : "Get Pro AI Deck Fix"}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3"
