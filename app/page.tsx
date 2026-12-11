"use client";
import React, { useState, useEffect } from "react";
import {
  Search,
  Trophy,
  Swords,
  Layers,
  Flame,
  Crown,
  Sparkles,
  Loader2,
  AlertCircle
} from "lucide-react";
import { CRPlayer, CRBattle, CRCard, avgElixir } from "@/lib/clash";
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
  const [activeTab, setActiveTab] = useState<"player" | "meta" | "decklab" | "plans">("player");
  const [tagInput, setTagInput] = useState("");
  const [loadingPlayer, setLoadingPlayer] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [player, setPlayer] = useState<CRPlayer | null>(null);
  const [battles, setBattles] = useState<CRBattle[]>([]);
  const [selectedBattle, setSelectedBattle] = useState<CRBattle | null>(null);

  // Live Meta Database
  const [metaDecks, setMetaDecks] = useState<MetaDeck[]>([]);
  const [metaScanned, setMetaScanned] = useState(0);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [metaFilter, setMetaFilter] = useState("");

  // Live 100% Supercell Cards for Deck Lab
  const [allCards, setAllCards] = useState<CRCard[]>([]);
  const [labDeck, setLabDeck] = useState<CRCard[]>([]);
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [cardSearch, setCardSearch] = useState("");
  const [deckReport, setDeckReport] = useState<string | null>(null);
  const [loadingDeckAi, setLoadingDeckAi] = useState(false);

  // Weekly Coaching Plan State
  const [plan, setPlan] = useState<"free" | "pro" | "premium">("free");
  const [quotaUsed, setQuotaUsed] = useState(0);
  const maxQuota = plan === "free" ? 2 : plan === "pro" ? 20 : 999;
  const quotaLeft = Math.max(0, maxQuota - quotaUsed);

  const consumeQuota = () => {
    if (quotaLeft <= 0) return false;
    setQuotaUsed((q) => q + 1);
    return true;
  };

  // Load 100% official cards from Supercell /v1/cards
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
    if (activeTab === "meta" && metaDecks.length === 0 && !loadingMeta) {
      loadLiveMeta();
    }
  }, [activeTab]);

  const analyzeLabDeck = async () => {
    if (labDeck.length < 8) return;
    setLoadingDeckAi(true);
    setDeckReport(null);
    try {
      const deckStr = labDeck
        .map((c, idx) => `${c.name}${idx < 3 && c.evolutionLevel === 1 ? " [EVO]" : idx < 3 && c.evolutionLevel === 2 ? " [HERO]" : ""}`)
        .join(", ");
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "deck", playerDeck: deckStr })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Deck analysis failed");
      setDeckReport(data.analysis);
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
      {/* Top Navbar */}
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

          <button
            onClick={() => setActiveTab("plans")}
            className="rounded-full border border-[#232d42] bg-[#121721] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-blue-500"
          >
            {plan.toUpperCase()} • {plan === "premium" ? "Unlimited" : `${quotaLeft} left`}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {[
            { id: "player", label: "Player & Battles", icon: Swords },
            { id: "meta", label: "Live Meta Decks", icon: Flame },
            { id: "decklab", label: "Deck Lab", icon: Layers },
            { id: "plans", label: "Coaching Plans", icon: Crown }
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

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {/* TAB 1: PLAYER & BATTLES */}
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
                {/* Player Header */}
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="md:col-span-2 rounded-xl border border-[#232d42] bg-[#121721] p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h1 className="text-2xl font-extrabold text-white">{player.name}</h1>
                        <p className="text-xs text-slate-400">
                          {player.tag} • {player.clan?.name || "No Clan"} • Level {player.expLevel}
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
                    <DeckGrid cards={player.currentDeck} compact />
                  </div>
                </div>

                {/* Battle Log */}
                <div className="space-y-3">
                  <h2 className="text-base font-bold text-white">
                    Recent Battles ({battles.length})
                  </h2>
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
                          won
                            ? "border-l-emerald-500"
                            : lost
                            ? "border-l-rose-500"
                            : "border-l-slate-500"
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
                            <div className="mb-1.5 text-xs font-semibold text-slate-300">
                              {me.name} (You)
                            </div>
                            <DeckGrid cards={me.cards} compact />
                          </div>
                          <div>
                            <div className="mb-1.5 text-xs font-semibold text-slate-300">
                              {opp.name} (Opponent)
                            </div>
                            <DeckGrid cards={opp.cards} compact />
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

        {/* TAB 2: LIVE META DECKS (ALL DECKS FROM TOP LADDER) */}
        {activeTab === "meta" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-white">Live Top-Ladder Meta Decks</h1>
                <p className="text-xs text-slate-400">
                  Aggregated live from {metaScanned} real top-ladder battles ({metaDecks.length}{" "}
                  unique decks found)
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
                <div
                  key={deck.key}
                  className="rounded-xl border border-[#232d42] bg-[#121721] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-400">
                      {deck.winRate}% WR ({deck.wins}W–{deck.losses}L)
                    </span>
                    <span className="text-slate-400">
                      {deck.avgElixir} Avg Elixir • {deck.games} games
                    </span>
                  </div>
                  <DeckGrid cards={deck.cards} compact />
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

        {/* TAB 3: DECK LAB (100% LIVE SUPERCELL CARDS) */}
        {activeTab === "decklab" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-white">Deck Lab & AI Critique</h1>
                <p className="text-xs text-slate-400">
                  All {allCards.length} official Clash Royale cards synced live. Tap any slot to
                  swap cards (Slots 1–3 support Evo/Hero forms).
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

            <div className="rounded-xl border border-[#232d42] bg-[#121721] p-4">
              <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
                <span>SLOTS 1–3: SPECIAL (EVO / HERO / WILD) • SLOTS 4–8: STANDARD</span>
                <span>Avg {avgElixir(labDeck)} Elixir</span>
              </div>
              <DeckGrid
                cards={labDeck}
                onCardClick={(idx) => setPickingSlot(idx)}
              />
            </div>

            {deckReport && (
              <div className="whitespace-pre-wrap rounded-xl border border-[#232d42] bg-[#121721] p-5 text-sm leading-relaxed text-slate-200">
                {deckReport}
              </div>
            )}

            {/* Card Picker Modal */}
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
                      .map((card) => (
                        <button
                          key={card.id}
                          onClick={() => {
                            const updated = [...labDeck];
                            const hasEvo = Boolean(card.iconUrls?.evolutionMedium);
                            const hasHero = Boolean(card.iconUrls?.heroMedium);
                            updated[pickingSlot] = {
                              ...card,
                              evolutionLevel:
                                pickingSlot < 3 ? (hasEvo ? 1 : hasHero ? 2 : 0) : 0
                            };
                            setLabDeck(updated);
                            setPickingSlot(null);
                          }}
                          className="flex flex-col items-center rounded-lg border border-[#232d42] bg-[#121721] p-2 hover:border-blue-500"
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
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: COACHING PLANS */}
        {activeTab === "plans" && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-extrabold text-white">AI Coaching Plans</h1>
              <p className="text-xs text-slate-400">
                Player stats, battle logs, and live meta decks are 100% free. Coaching plans cover
                AI Match & Video Replay reviews.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  id: "free" as const,
                  name: "Free",
                  price: "$0 / wk",
                  features: [
                    "100% Free Player Lookup & Live Meta",
                    "2 AI Matchup Reports / week",
                    "Permanent report caching"
                  ]
                },
                {
                  id: "pro" as const,
                  name: "Pro Coach",
                  price: "$4.99 / wk",
                  features: [
                    "20 AI Matchup Reports / week",
                    "5 Video Replay AI Reviews / week",
                    "Priority Pro Deck Lab fixes"
                  ]
                },
                {
                  id: "premium" as const,
                  name: "Premium Coach",
                  price: "$11.99 / wk",
                  features: [
                    "Unlimited AI Matchup Reports",
                    "25 Video Replay AI Reviews / week (Fair Use)",
                    "Full Pro Matchup Grounding"
                  ]
                }
              ].map((tier) => (
                <div
                  key={tier.id}
                  className={`rounded-xl border p-5 ${
                    plan === tier.id
                      ? "border-blue-500 bg-[#182030]"
                      : "border-[#232d42] bg-[#121721]"
                  }`}
                >
                  <div className="text-lg font-bold text-white">{tier.name}</div>
                  <div className="mt-1 text-2xl font-extrabold text-blue-400">{tier.price}</div>
                  <ul className="mt-4 space-y-2 text-xs text-slate-300">
                    {tier.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                  <button
                    onClick={() => {
                      setPlan(tier.id);
                      setQuotaUsed(0);
                    }}
                    className="mt-5 w-full rounded-lg bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    {plan === tier.id ? "Active Plan" : `Switch to ${tier.name}`}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Supercell Fan Content Policy Footer */}
      <footer className="border-t border-[#232d42] bg-[#0b0e14] py-5 text-center text-[11px] text-slate-500 px-4">
        This content is not affiliated with, endorsed, sponsored, or specifically approved by
        Supercell and Supercell is not responsible for it. For more information see Supercell&apos;s
        Fan Content Policy: www.supercell.com/fan-content-policy.
      </footer>

      {/* Pro AI Coach Side Drawer */}
      <CoachDrawer
        battle={selectedBattle}
        playerTag={player?.tag || ""}
        onClose={() => setSelectedBattle(null)}
        quotaLeft={quotaLeft}
        onConsumeQuota={consumeQuota}
      />
    </div>
  );
}
