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
  BarChart3,
  RotateCcw,
  Shield,
  Zap,
  MapPin
} from "lucide-react";
import { CRPlayer, CRBattle, CRCard, avgElixir, shortestCycleCost } from "@/lib/clash";
import { detectArchetype } from "@/lib/cr-engine";
import DeckGrid from "@/components/DeckGrid";
import CoachDrawer from "@/components/CoachDrawer";
import PlacementBoard from "@/components/PlacementBoard";

interface MetaWindowStats {
  games: number;
  wins: number;
  winRate: number;
  usageShare: number;
}

interface MetaSampleMatchup {
  playerName: string;
  result: "W" | "L";
  oppCards: string[];
  battleTime: string;
}

interface MetaDeck {
  key: string;
  cards: CRCard[];
  wins: number;
  losses: number;
  games: number;
  winRate: number;
  usageShare7d?: number;
  metaScore?: number;
  windows?: {
    "1d": MetaWindowStats;
    "3d": MetaWindowStats;
    "7d": MetaWindowStats;
  };
  avgElixir: string;
  samplePlayers: string[];
  sampleMatchups?: MetaSampleMatchup[];
}

interface PlacementGuide {
  cardName: string;
  tileLabel: string;
  colTile: number;
  rowTile: number;
  note: string;
}

function getPlacementGuides(cards: CRCard[]): PlacementGuide[] {
  const guides: PlacementGuide[] = [];
  for (const c of cards.slice(0, 8)) {
    const n = c.name.toLowerCase();
    if (n.includes("cannon") || n.includes("tesla") || n.includes("bomb tower") || n.includes("inferno tower")) {
      guides.push({
        cardName: c.name,
        tileLabel: "4-3 High Pull",
        colTile: 8,
        rowTile: 20,
        note: "Center-high pull tile to draw win-cons across both princess towers."
      });
    } else if (n.includes("x-bow") || n.includes("mortar")) {
      guides.push({
        cardName: c.name,
        tileLabel: "5-3 River Siege",
        colTile: 6,
        rowTile: 18,
        note: "Locks onto the tower when paired with cycle or defensive cover."
      });
    } else if (n.includes("golem") || n.includes("lava hound") || n.includes("royal giant")) {
      guides.push({
        cardName: c.name,
        tileLabel: "Back Corner Tank",
        colTile: 2,
        rowTile: 27,
        note: "Build elixir behind your heavy tank before crossing the bridge."
      });
    } else if (n.includes("hog rider") || n.includes("ram rider") || n.includes("battle ram")) {
      guides.push({
        cardName: c.name,
        tileLabel: "Bridge Pressure",
        colTile: 3,
        rowTile: 16,
        note: "Send at the bridge with cycle or spirit support when opponent lacks a counter."
      });
    }
    if (guides.length >= 2) break;
  }

  if (guides.length === 0 && cards.length > 0) {
    guides.push({
      cardName: cards[0].name,
      tileLabel: "4-3 Mid Defense",
      colTile: 8,
      rowTile: 20,
      note: "Central defensive anchor to contest lane pushes and counter-push."
    });
  }
  return guides;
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
  const [metaWindow, setMetaWindow] = useState<"1d" | "3d" | "7d">("7d");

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
  const totalElixirCost = labDeck.reduce(
    (sum, c) => sum + (typeof c.elixirCost === "number" ? c.elixirCost : 0),
    0
  );
  const detectedLabArchetype = detectArchetype(labDeck);
  const placementGuides = useMemo(() => getPlacementGuides(labDeck), [labDeck]);

  const activeWindowStats = useMemo(() => {
    if (!labMetaMatch) return null;
    if (labMetaMatch.windows?.[metaWindow]) return labMetaMatch.windows[metaWindow];
    return {
      games: labMetaMatch.games,
      wins: labMetaMatch.wins,
      winRate: labMetaMatch.winRate,
      usageShare: labMetaMatch.usageShare7d ?? 0
    };
  }, [labMetaMatch, metaWindow]);

  const activeMetaScore = useMemo(() => {
    if (!labMetaMatch) return null;
    if (typeof labMetaMatch.metaScore === "number") return labMetaMatch.metaScore;
    const usage = labMetaMatch.usageShare7d ?? 0;
    return Math.max(
      1,
      Math.min(
        99,
        Math.round(labMetaMatch.winRate * 0.55 + Math.min(35, usage * 2.2) + Math.min(10, labMetaMatch.games * 1.5))
      )
    );
  }, [labMetaMatch]);

  const toggleSlotSpecialForm = (slotIdx: number, targetLevel: number) => {
    setLabDeck((prev) =>
      prev.map((c, idx) => {
        if (idx !== slotIdx || idx >= 3) return c;
        const nextLevel = c.evolutionLevel === targetLevel ? 0 : targetLevel;
        return { ...c, evolutionLevel: nextLevel };
      })
    );
  };

  const resetDeckToDefault = () => {
    if (allCards.length >= 8) {
      setLabDeck(allCards.slice(0, 8));
      setDeckReport(null);
    }
  };

  const analyzeLabDeck = async () => {
    if (labDeck.length < 8) return;
    setLoadingDeckAi(true);
    setDeckReport(null);
    setDeckModelUsed(null);
    try {
      const deckStr = labDeck
        .map(
          (c, idx) =>
            `${c.name}${
              idx < 3 && c.evolutionLevel === 1
                ? " [EVO]"
                : idx < 3 && c.evolutionLevel && c.evolutionLevel >= 2
                ? " [HERO]"
                : ""
            }`
        )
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

  const activePickingCard = pickingSlot !== null ? labDeck[pickingSlot] : null;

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

          <nav className="flex items-center gap-1 rounded-xl border border-[#232d42] bg-[#121721] p-1 text-xs font-semibold">
            <button
              onClick={() => setActiveTab("player")}
              className={`rounded-lg px-3 py-1.5 transition ${
                activeTab === "player" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Player Scout
            </button>
            <button
              onClick={() => setActiveTab("meta")}
              className={`rounded-lg px-3 py-1.5 transition ${
                activeTab === "meta" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Live Meta
            </button>
            <button
              onClick={() => setActiveTab("decklab")}
              className={`rounded-lg px-3 py-1.5 transition ${
                activeTab === "decklab" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Deck Lab
            </button>
          </nav>

          <form onSubmit={searchPlayer} className="flex items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Player tag e.g. #2P0LYQ"
                className="w-48 sm:w-56 rounded-lg border border-[#232d42] bg-[#121721] py-1.5 pr-3 pl-8 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loadingPlayer}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {loadingPlayer ? <Loader2 className="h-4 w-4 animate-spin" /> : "Scout"}
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {activeTab === "player" && (
          <div className="space-y-6">
            {!player && !loadingPlayer && !playerError && (
              <div className="rounded-2xl border border-[#232d42] bg-[#121721] p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/20 text-blue-400">
                  <Swords className="h-6 w-6" />
                </div>
                <h1 className="text-2xl font-extrabold text-white">Clash Royale Matchup & Deck Coach</h1>
                <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
                  Enter any Clash Royale player tag above to inspect live battle logs, matchup win/loss
                  context, and get post-match coaching or build and test decks in Deck Lab.
                </p>
              </div>
            )}

            {playerError && (
              <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                <div>{playerError}</div>
              </div>
            )}

            {loadingPlayer && (
              <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
                <span>Fetching live player profile & battle log...</span>
              </div>
            )}

            {player && (
              <>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="rounded-2xl border border-[#232d42] bg-[#121721] p-5 lg:col-span-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h1 className="text-xl font-extrabold text-white">{player.name}</h1>
                        <p className="text-xs font-mono text-slate-400">{player.tag}</p>
                        {player.clan && (
                          <p className="mt-1 text-xs text-blue-400">
                            {player.clan.name} ({player.clan.tag})
                          </p>
                        )}
                      </div>
                      <span className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-300">
                        Lv.{player.expLevel}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#232d42] pt-4 text-sm">
                      <div>
                        <div className="text-xs text-slate-400">Trophies</div>
                        <div className="mt-0.5 flex items-center gap-1 font-bold text-amber-400">
                          <Trophy className="h-4 w-4" />
                          {player.trophies.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Best Trophies</div>
                        <div className="mt-0.5 font-bold text-slate-200">
                          {player.bestTrophies.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">3-Crown Wins</div>
                        <div className="mt-0.5 flex items-center gap-1 font-bold text-orange-400">
                          <Flame className="h-4 w-4" />
                          {player.threeCrownWins.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Arena</div>
                        <div className="mt-0.5 truncate font-semibold text-slate-200">
                          {player.arena?.name || "—"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#232d42] bg-[#121721] p-5 lg:col-span-2">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-300">
                        <Layers className="h-4 w-4 text-blue-400" />
                        Active Battle Deck
                      </h2>
                      <span className="text-xs font-semibold text-fuchsia-400">
                        Avg {avgElixir(player.currentDeck)} Elixir
                      </span>
                    </div>
                    <DeckGrid cards={player.currentDeck} cardCatalog={cardCatalog} compact />
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-base font-bold text-white">
                    Recent Battles ({battles.length}) — Click any match for AI Replay Coach
                  </h2>

                  {battles.map((b, i) => {
                    const me = b.team?.[0];
                    const opp = b.opponent?.[0];
                    if (!me || !opp) return null;
                    const won = me.crowns > opp.crowns;
                    const draw = me.crowns === opp.crowns;

                    return (
                      <div
                        key={`${b.battleTime}-${i}`}
                        onClick={() => setSelectedBattle(b)}
                        className="cursor-pointer rounded-xl border border-[#232d42] bg-[#121721] p-4 transition hover:border-blue-500/70"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded px-2 py-0.5 font-extrabold uppercase ${
                                won
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : draw
                                  ? "bg-slate-500/20 text-slate-300"
                                  : "bg-red-500/20 text-red-300"
                              }`}
                            >
                              {won ? "Victory" : draw ? "Draw" : "Defeat"}
                            </span>
                            <span className="font-semibold text-slate-300">
                              {b.gameMode?.name || b.type}
                            </span>
                            <span className="text-slate-500">• {b.arena?.name || ""}</span>
                          </div>
                          <span className="font-bold text-white">
                            {me.crowns} – {opp.crowns} Crowns •{" "}
                            <span className="text-blue-400 underline">Analyze Matchup</span>
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <div className="mb-1.5 flex justify-between text-xs text-slate-400">
                              <span className="font-semibold text-slate-200">{me.name} (You)</span>
                              <span>Avg {avgElixir(me.cards)}</span>
                            </div>
                            <DeckGrid cards={me.cards} cardCatalog={cardCatalog} compact />
                          </div>
                          <div>
                            <div className="mb-1.5 flex justify-between text-xs text-slate-400">
                              <span className="font-semibold text-slate-200">{opp.name} (Opponent)</span>
                              <span>Avg {avgElixir(opp.cards)}</span>
                            </div>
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
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-white">Live Top-Ladder Meta Decks</h1>
                <p className="text-xs text-slate-400">
                  Aggregated from recent top-player battles ({metaScanned} battles scanned)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={metaFilter}
                  onChange={(e) => setMetaFilter(e.target.value)}
                  placeholder="Filter by card name..."
                  className="rounded-lg border border-[#232d42] bg-[#121721] px-3 py-1.5 text-sm text-white placeholder:text-slate-500"
                />
                <button
                  onClick={loadLiveMeta}
                  className="rounded-lg border border-[#232d42] bg-[#121721] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-blue-500"
                >
                  Refresh
                </button>
              </div>
            </div>

            {metaError && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
                {metaError}
              </div>
            )}

            {loadingMeta ? (
              <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
                <span>Scanning top ladder battle logs...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredMeta.map((deck) => (
                  <div
                    key={deck.key}
                    className="rounded-2xl border border-[#232d42] bg-[#121721] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-extrabold text-emerald-400">
                          {deck.winRate}% WR
                        </span>
                        <span className="ml-2 text-xs text-slate-400">
                          ({deck.wins}W–{deck.losses}L • {deck.games} games)
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-fuchsia-400">
                        {deck.avgElixir} Avg Elixir
                      </span>
                    </div>

                    <DeckGrid cards={deck.cards} cardCatalog={cardCatalog} compact />

                    <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                      <span>Sample: {deck.samplePlayers.slice(0, 2).join(", ")}</span>
                      <button
                        onClick={() => {
                          setLabDeck(deck.cards);
                          setActiveTab("decklab");
                        }}
                        className="font-semibold text-blue-400 hover:underline"
                      >
                        Load in Deck Lab →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "decklab" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-white">Deck Builder & Live Stats</h1>
                <p className="text-xs text-slate-400">
                  Archetype: <span className="font-semibold text-blue-400">{detectedLabArchetype}</span> • {allCards.length} official cards synced
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={resetDeckToDefault}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#232d42] bg-[#121721] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Deck
                </button>
                <button
                  onClick={analyzeLabDeck}
                  disabled={loadingDeckAi || labDeck.length < 8}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {loadingDeckAi ? "Analyzing..." : "Get Pro AI Deck Fix"}
                </button>
              </div>
            </div>

            {/* Deck Builder Left + Live Stats Right */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* Left: Deck Grid & Slot Controls */}
              <div className="lg:col-span-7 space-y-4 rounded-2xl border border-[#232d42] bg-[#121721] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <span>SLOTS 1–3: EVO / HERO / SPECIAL • SLOTS 4–8: STANDARD</span>
                  <span className="text-blue-400 font-medium">Tap any card to swap</span>
                </div>

                <DeckGrid
                  cards={labDeck}
                  cardCatalog={cardCatalog}
                  onCardClick={(idx) => {
                    setCardSearch("");
                    setPickingSlot(idx);
                  }}
                />

                <div className="border-t border-[#232d42] pt-3">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Special Slot Modifiers (Slots 1–3)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {labDeck.slice(0, 3).map((card, idx) => (
                      <div
                        key={`mod-${card.id}-${idx}`}
                        className="flex items-center justify-between rounded-xl border border-[#232d42] bg-[#0b0e14]/70 px-2.5 py-2 text-xs"
                      >
                        <span className="truncate font-semibold text-slate-200 pr-2">
                          #{idx + 1} {card.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleSlotSpecialForm(idx, 1)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                              card.evolutionLevel === 1
                                ? "bg-purple-600 text-white"
                                : "bg-[#121721] text-slate-400 hover:text-purple-300 border border-[#232d42]"
                            }`}
                          >
                            EVO
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSlotSpecialForm(idx, 2)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                              card.evolutionLevel && card.evolutionLevel >= 2
                                ? "bg-amber-500 text-black"
                                : "bg-[#121721] text-slate-400 hover:text-amber-300 border border-[#232d42]"
                            }`}
                          >
                            HERO
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Live Deck Stats Panel */}
              <div className="lg:col-span-5 rounded-2xl border border-[#232d42] bg-[#121721] p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-[#232d42] pb-3">
                  <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-200">
                    <BarChart3 className="h-4 w-4 text-fuchsia-400" />
                    Deck Stats
                  </h2>
                  <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                    {detectedLabArchetype}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#232d42] bg-[#0b0e14]/70 p-3">
                    <div className="text-xs text-slate-400">Avg Elixir</div>
                    <div className="mt-1 text-2xl font-extrabold text-fuchsia-400">
                      {avgElixir(labDeck)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#232d42] bg-[#0b0e14]/70 p-3">
                    <div className="text-xs text-slate-400">4-Card Cycle</div>
                    <div className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-blue-400">
                      <Zap className="h-4 w-4 text-blue-400" />
                      {shortestCycleCost(labDeck)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#232d42] bg-[#0b0e14]/70 p-3">
                    <div className="text-xs text-slate-400">Total Elixir</div>
                    <div className="mt-1 text-xl font-extrabold text-slate-100">
                      {totalElixirCost}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#232d42] bg-[#0b0e14]/70 p-3">
                    <div className="text-xs text-slate-400">Evo / Hero</div>
                    <div className="mt-1 text-sm font-extrabold text-purple-300">
                      {evoCount} Evo • <span className="text-amber-300">{heroCount} Hero</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#232d42] bg-[#0b0e14]/70 p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Shield className="h-4 w-4 text-emerald-400" />
                    <span>Live Meta Match</span>
                  </div>
                  <div className="text-sm font-extrabold text-emerald-400">
                    {labMetaMatch
                      ? `${labMetaMatch.winRate}% WR (${labMetaMatch.games}g)`
                      : "Custom Deck"}
                  </div>
                </div>

                {/* Meta Indicator (1D / 3D / 7D) */}
                <div className="space-y-2 rounded-xl border border-[#232d42] bg-[#0b0e14]/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">Meta Indicator</span>
                    <div className="flex items-center gap-1 rounded-lg bg-[#121721] p-0.5 text-[10px] font-bold">
                      {(["1d", "3d", "7d"] as const).map((win) => (
                        <button
                          key={win}
                          type="button"
                          onClick={() => setMetaWindow(win)}
                          className={`rounded px-2 py-0.5 uppercase transition ${
                            metaWindow === win
                              ? "bg-blue-600 text-white"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {win}
                        </button>
                      ))}
                    </div>
                  </div>

                  {labMetaMatch && activeWindowStats && activeMetaScore !== null ? (
                    <>
                      <div className="flex items-baseline justify-between">
                        <span className="text-xl font-extrabold text-emerald-400">
                          {activeMetaScore}/99 Meta Score
                        </span>
                        <span className="text-xs font-semibold text-blue-300">
                          {activeWindowStats.usageShare}% usage ({activeWindowStats.games}g)
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#121721]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all"
                          style={{ width: `${activeMetaScore}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>
                          {metaWindow.toUpperCase()} Win Rate: {activeWindowStats.winRate}%
                        </span>
                        <span>7D Total: {labMetaMatch.games} games</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Not matched in current top-ladder scan—adjust cards or load a meta deck to see 1D/3D/7D usage & meta score.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Visual Placement Diagrams + Top-Ladder Matchups */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              <div className="lg:col-span-7 rounded-2xl border border-[#232d42] bg-[#121721] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                    <MapPin className="h-4 w-4 text-fuchsia-400" />
                    Key Tile Placements
                  </h2>
                  <a
                    href="https://www.youtube.com/watch?v=iy7102X1rRI"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-blue-400 hover:underline"
                  >
                    Placement Video Guide →
                  </a>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {placementGuides.map((g) => (
                    <PlacementBoard
                      key={`${g.cardName}-${g.tileLabel}`}
                      cardName={g.cardName}
                      tileLabel={g.tileLabel}
                      colTile={g.colTile}
                      rowTile={g.rowTile}
                      note={g.note}
                    />
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-[#232d42] bg-[#121721] p-4 space-y-3">
                <h2 className="text-sm font-bold text-white">Top-Ladder Deck Logs</h2>
                {labMetaMatch?.sampleMatchups && labMetaMatch.sampleMatchups.length > 0 ? (
                  <div className="space-y-2">
                    {labMetaMatch.sampleMatchups.map((m, idx) => (
                      <div
                        key={`${m.battleTime}-${idx}`}
                        className="rounded-xl border border-[#232d42] bg-[#0b0e14]/70 p-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-200">{m.playerName}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              m.result === "W"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-red-500/20 text-red-300"
                            }`}
                          >
                            {m.result === "W" ? "WIN" : "LOSS"}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          vs {m.oppCards.join(", ")}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Load a deck from Live Meta or scan top ladder logs to view recent pro/top-player games using this setup.
                  </p>
                )}
              </div>
            </div>

            {deckReport && (
              <div className="space-y-2">
                {deckModelUsed && (
                  <span className="inline-block rounded-full bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-300">
                    Model: {deckModelUsed}
                  </span>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {deckReport
                    .split(/\n{2,}/)
                    .filter((block) => block.trim().length > 0)
                    .map((block, idx) => (
                      <div
                        key={`ai-card-${idx}`}
                        className="whitespace-pre-wrap rounded-xl border border-[#232d42] bg-[#121721] p-4 text-sm leading-relaxed text-slate-200"
                      >
                        {block.trim()}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {pickingSlot !== null && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
                <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-[#232d42] bg-[#0f141e] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold text-white">Pick Card for Slot {pickingSlot + 1}</h3>
                    <button
                      onClick={() => setPickingSlot(null)}
                      className="text-sm text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <input
                    value={cardSearch}
                    onChange={(e) => setCardSearch(e.target.value)}
                    placeholder="Search any Clash Royale card..."
                    className="mb-3 rounded-lg border border-[#232d42] bg-[#121721] px-3 py-2 text-sm text-white"
                  />
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 overflow-y-auto pr-1">
                    {allCards
                      .filter((c) => c.name.toLowerCase().includes(cardSearch.toLowerCase()))
                      .map((card) => {
                        const duplicateIdx = labDeck.findIndex(
                          (item, i) => i !== pickingSlot && item.id === card.id
                        );
                        return (
                          <button
                            key={card.id}
                            onClick={() => {
                              setLabDeck((prev) => {
                                const updated = [...prev];
                                const hasEvo = Boolean(card.iconUrls?.evolutionMedium);
                                const hasHero = Boolean(card.iconUrls?.heroMedium);
                                const nextCard: CRCard = {
                                  ...card,
                                  evolutionLevel:
                                    pickingSlot < 3 ? (hasEvo ? 1 : hasHero ? 2 : 0) : 0
                                };

                                if (duplicateIdx !== -1) {
                                  const displaced = updated[pickingSlot];
                                  updated[duplicateIdx] = {
                                    ...displaced,
                                    evolutionLevel:
                                      duplicateIdx < 3 ? displaced.evolutionLevel || 0 : 0
                                  };
                                }
                                updated[pickingSlot] = nextCard;
                                return updated;
                              });
                              setPickingSlot(null);
                            }}
                            className={`flex flex-col items-center rounded-lg border bg-[#121721] p-2 hover:border-blue-500 ${
                              activePickingCard?.id === card.id
                                ? "border-blue-500"
                                : "border-[#232d42]"
                            }`}
                          >
                            <img
                              src={
                                pickingSlot < 3 && card.iconUrls?.evolutionMedium
                                  ? card.iconUrls.evolutionMedium
                                  : card.iconUrls?.medium
                              }
                              alt={card.name}
                              className="h-14 w-14 object-contain"
                            />
                            <span className="mt-1 w-full truncate text-center text-[11px] text-slate-200">
                              {card.name}
                            </span>
                            {duplicateIdx !== -1 && (
                              <span className="mt-0.5 text-[9px] font-semibold text-amber-400">
                                Swap #{duplicateIdx + 1}
                              </span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[#232d42] bg-[#0b0e14] py-5 text-center text-[11px] text-slate-500 px-4">
        This content is not affiliated with, endorsed, sponsored, or specifically approved by
        Supercell and Supercell is not responsible for it. For more information see Supercell&apos;s
        Fan Content Policy: www.supercell.com/fan-content-policy.
      </footer>

      <CoachDrawer
        battle={selectedBattle}
        playerTag={player?.tag || ""}
        onClose={() => setSelectedBattle(null)}
      />
    </div>
  );
}
