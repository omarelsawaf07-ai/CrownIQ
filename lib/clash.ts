const PROXY_BASE = "https://proxy.royaleapi.dev/v1";

export interface CRCard {
  id: number;
  name: string;
  level?: number;
  maxLevel?: number;
  maxEvolutionLevel?: number;
  evolutionLevel?: number;
  elixirCost?: number;
  rarity?: string;
  iconUrls?: {
    medium?: string;
    evolutionMedium?: string;
    heroMedium?: string;
  };
}

export interface CRPlayer {
  tag: string;
  name: string;
  expLevel: number;
  trophies: number;
  bestTrophies: number;
  wins: number;
  losses: number;
  battleCount: number;
  threeCrownWins: number;
  clan?: {
    tag: string;
    name: string;
  };
  arena?: {
    id: number;
    name: string;
  };
  currentPathOfLegendSeasonResult?: {
    leagueNumber: number;
    trophies: number;
    rank?: number;
  };
  currentDeck: CRCard[];
  currentDeckSupportCards?: CRCard[];
  cards: CRCard[];
}

export interface CRBattleParticipant {
  tag: string;
  name: string;
  startingTrophies?: number;
  trophyChange?: number;
  crowns: number;
  kingTowerHitPoints?: number;
  princessTowersHitPoints?: number[];
  elixirLeaked?: number;
  cards: CRCard[];
  supportCards?: CRCard[];
}

export interface CRBattle {
  type: string;
  battleTime: string;
  isLadderTournament?: boolean;
  arena?: { id: number; name: string };
  gameMode?: { id: number; name: string };
  team: CRBattleParticipant[];
  opponent: CRBattleParticipant[];
}

export function normalizeTag(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return cleaned.startsWith("#") ? cleaned : `#${cleaned}`;
}

export function encodeTag(raw: string): string {
  return encodeURIComponent(normalizeTag(raw));
}

export async function crFetch<T>(path: string, revalidateSeconds = 120): Promise<T> {
  const apiKey = process.env.CLASH_ROYALE_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Missing CLASH_ROYALE_API_KEY in Environment Variables. Add it in Vercel Settings -> Environment Variables."
    );
  }

  const res = await fetch(`${PROXY_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json"
    },
    next: { revalidate: revalidateSeconds }
  });

  if (!res.ok) {
    let reason = `Clash Royale API error (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.message) reason = `${reason}: ${errJson.message}`;
    } catch {
      // ignore json parse failure
    }
    if (res.status === 403) {
      reason += " — Make sure your Clash Royale API key whitelists IP 45.79.218.79 (RoyaleAPI Proxy).";
    }
    if (res.status === 404) {
      reason = "Player tag not found. Double-check the tag (note: Clash Royale uses the number 0, not the letter O).";
    }
    throw new Error(reason);
  }

  return res.json() as Promise<T>;
}

export function toCardSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getCardArtCandidates(
  card: CRCard,
  slotIndex?: number,
  catalogCard?: CRCard
): {
  urls: string[];
  form: "evo" | "hero" | "champ" | "normal";
} {
  const isSpecialSlot = slotIndex === undefined || slotIndex < 3;
  const rarity = (card.rarity || catalogCard?.rarity || "").toLowerCase();
  const slug = toCardSlug(card.name);
  const rawBase = "https://raw.githubusercontent.com/RoyaleAPI/cr-api-assets/master";

  const evoUrl = card.iconUrls?.evolutionMedium || catalogCard?.iconUrls?.evolutionMedium;
  const heroUrl = card.iconUrls?.heroMedium || catalogCard?.iconUrls?.heroMedium;
  const baseUrl = card.iconUrls?.medium || catalogCard?.iconUrls?.medium;

  const urls: string[] = [];
  let form: "evo" | "hero" | "champ" | "normal" = "normal";

  if (isSpecialSlot && card.evolutionLevel === 1) {
    form = "evo";
    if (evoUrl) urls.push(evoUrl);
    urls.push(`${rawBase}/cards-150/${slug}-ev1.png`);
  } else if (isSpecialSlot && card.evolutionLevel && card.evolutionLevel >= 2) {
    form = "hero";
    if (heroUrl) urls.push(heroUrl);
    urls.push(`${rawBase}/cards-150-gold/${slug}-hero.png`);
    urls.push(`${rawBase}/cards-150/${slug}-hero.png`);
    if (evoUrl) urls.push(evoUrl);
  } else if (isSpecialSlot && rarity === "champion") {
    form = "champ";
  }

  if (baseUrl) urls.push(baseUrl);
  urls.push(`${rawBase}/cards-150/${slug}.png`);

  return { urls: Array.from(new Set(urls.filter(Boolean))), form };
}

export function avgElixir(cards: CRCard[]): string {
  const costs = cards.map((c) => c.elixirCost).filter((n): n is number => typeof n === "number");
  if (!costs.length) return "—";
  const sum = costs.reduce((a, b) => a + b, 0);
  return (sum / costs.length).toFixed(1);
}

export function shortestCycleCost(cards: CRCard[]): number {
  const costs = cards
    .map((c) => c.elixirCost)
    .filter((n): n is number => typeof n === "number")
    .sort((a, b) => a - b);
  return costs.slice(0, 4).reduce((a, b) => a + b, 0);
}

