export type CardRole =
  | "win_con"
  | "building"
  | "tank_killer"
  | "splash"
  | "air_dps"
  | "reset"
  | "swarm"
  | "cycle"
  | "mini_tank"
  | "big_spell"
  | "small_spell"
  | "support";

export interface CardKnowledge {
  name: string;
  elixir: number;
  hpLv11?: number;
  dmgLv11?: number;
  spellTowerDmgLv11?: number;
  isBuildingSpell?: boolean;
  roles: CardRole[];
  hardCounters: string[];
  countersMe: string[];
  placementTip: string;
}

const CARD_KB: Record<string, CardKnowledge> = {
  "hog rider": {
    name: "Hog Rider",
    elixir: 4,
    hpLv11: 1696,
    dmgLv11: 318,
    roles: ["win_con"],
    hardCounters: ["Cannon", "Tesla", "Bomb Tower", "Goblin Cage", "Mini P.E.K.K.A", "Tornado", "P.E.K.K.A"],
    countersMe: ["Buildings (4-3 placement)", "Tornado King activation", "Mini P.E.K.K.A", "E-Barb"],
    placementTip: "Play at bridge or pair with 1-elixir cycle/spirit; watch for Tornado king tower pull."
  },
  "royal giant": {
    name: "Royal Giant",
    elixir: 6,
    hpLv11: 3108,
    dmgLv11: 307,
    roles: ["win_con", "tank_killer"],
    hardCounters: ["Inferno Tower", "Mini P.E.K.K.A", "P.E.K.K.A", "Hunter", "Fisherman"],
    countersMe: ["High-DPS tank killers", "Fisherman pulling support/tank"],
    placementTip: "Deploy in back to build support or at bridge in single/double with Fisherman support."
  },
  "graveyard": {
    name: "Graveyard",
    elixir: 5,
    roles: ["win_con"],
    hardCounters: ["Poison", "Mother Witch", "Valkyrie", "Bowler", "Dark Prince", "Bomb Tower"],
    countersMe: ["Poison on tower", "Valkyrie/Bowler/Dark Prince splash", "Mother Witch"],
    placementTip: "Offset Graveyard slightly toward the outside edge of the tower to split skeleton spawns."
  },
  "goblin barrel": {
    name: "Goblin Barrel",
    elixir: 3,
    roles: ["win_con"],
    hardCounters: ["The Log", "Barbarian Barrel", "Arrows", "Valkyrie", "Bowler", "Dark Prince"],
    countersMe: ["Small spells (Log/Barb Barrel/Arrows)", "Splash units"],
    placementTip: "Vary throw tiles (front, back, inner corner, outer corner) to force out small spells."
  },
  "x-bow": {
    name: "X-Bow",
    elixir: 6,
    hpLv11: 1596,
    dmgLv11: 42,
    roles: ["win_con", "building"],
    hardCounters: ["Earthquake", "Lightning", "Rocket", "Royal Giant", "Golem", "Mega Knight"],
    countersMe: ["Earthquake/Lightning/Rocket", "Heavy tanks"],
    placementTip: "Place at 6-3 or 5-3 near river only after securing an elixir or cycle advantage."
  },
  "mortar": {
    name: "Mortar",
    elixir: 4,
    hpLv11: 1372,
    dmgLv11: 263,
    roles: ["win_con", "building"],
    hardCounters: ["Earthquake", "Lightning", "Mega Knight", "Royal Giant", "Miner"],
    countersMe: ["Earthquake/Lightning", "Heavy tanks"],
    placementTip: "Defensive 4-3 Mortar pulls win-cons; offensive Mortar locks tower when opponent lacks building/tank."
  },
  "balloon": {
    name: "Balloon",
    elixir: 5,
    hpLv11: 1672,
    dmgLv11: 798,
    roles: ["win_con"],
    hardCounters: ["Tesla", "Inferno Tower", "Bats", "Mega Minion", "Electro Wizard", "Rockets"],
    countersMe: ["Air-targeting buildings", "High-DPS air/anti-air", "Freeze/Rage synergy"],
    placementTip: "Pair with Lumberjack/Freeze/Lava Hound; never send naked Balloon into full-HP air defense."
  },
  "lava hound": {
    name: "Lava Hound",
    elixir: 7,
    hpLv11: 3560,
    dmgLv11: 53,
    roles: ["win_con"],
    hardCounters: ["Inferno Dragon", "Inferno Tower", "Electro Dragon", "Executioner", "Tornado"],
    countersMe: ["Multi-target air splash", "Inferno/reset mechanics"],
    placementTip: "Start in back corner when up elixir or in 2x elixir; support with Balloon, Flying Machine, or Skeleton Dragons."
  },
  "golem": {
    name: "Golem",
    elixir: 8,
    hpLv11: 5120,
    dmgLv11: 312,
    roles: ["win_con"],
    hardCounters: ["Inferno Tower", "Inferno Dragon", "P.E.K.K.A", "Mini P.E.K.K.A"],
    countersMe: ["Tank killers", "Opposite-lane pressure when Golem is dropped in back"],
    placementTip: "Drop in back at 10 elixir or during 2x elixir; never drop naked when down 3+ elixir."
  },
  "royal hogs": {
    name: "Royal Hogs",
    elixir: 5,
    hpLv11: 840,
    dmgLv11: 71,
    roles: ["win_con"],
    hardCounters: ["Bomb Tower", "Valkyrie", "Mega Knight", "Fireball", "Bowler"],
    countersMe: ["Bomb Tower/Valkyrie/Mega Knight splash", "Fireball"],
    placementTip: "Split 2-2 in both lanes to force split defense or punish heavy single-lane investments."
  },
  "wall breakers": {
    name: "Wall Breakers",
    elixir: 2,
    hpLv11: 331,
    dmgLv11: 392,
    roles: ["win_con", "cycle"],
    hardCounters: ["The Log", "Arrows", "Fire Spirit", "Electro Spirit", "Cannon"],
    countersMe: ["Cheap cycle/spirits", "Small spells"],
    placementTip: "Split in the middle (4-3) for dual-lane pressure or send behind a tank."
  },
  "miner": {
    name: "Miner",
    elixir: 3,
    hpLv11: 1210,
    dmgLv11: 193,
    roles: ["win_con", "mini_tank"],
    hardCounters: ["Skeletons", "Goblins", "Mini P.E.K.K.A", "Knight"],
    countersMe: ["Fast cheap troops placed on arrival tile"],
    placementTip: "Tank for Goblin Barrel/Wall Breakers or snipe low-HP support/pumps; vary placement tiles."
  },
  "bowler": {
    name: "Bowler",
    elixir: 5,
    hpLv11: 2081,
    dmgLv11: 288,
    roles: ["splash", "mini_tank"],
    hardCounters: ["Hog Rider (knockback)", "Goblin Barrel", "Graveyard", "Wall Breakers", "Royal Hogs"],
    countersMe: ["Air troops (Minions/Bats/Phoenix/Dragon)", "Mini P.E.K.K.A / P.E.K.K.A"],
    placementTip: "NOTE: Fireball (689 dmg) does NOT kill Bowler (2,081 HP), and Earthquake does NOT affect ground troops. Use Bowler for knockback lanes and Graveyard/ground swarms."
  },
  "earthquake": {
    name: "Earthquake",
    elixir: 3,
    hpLv11: undefined,
    dmgLv11: 78,
    spellTowerDmgLv11: 147,
    isBuildingSpell: true,
    roles: ["big_spell"],
    hardCounters: ["Cannon", "Tesla", "Bomb Tower", "Inferno Tower", "Mortar", "X-Bow", "Goblin Hut"],
    countersMe: ["Opponent has NO buildings (Earthquake gets almost zero value against troop-only decks)"],
    placementTip: "CRITICAL: Earthquake deals bonus damage ONLY to BUILDINGS and slows ground troops. Never hype EQ value against a deck with zero buildings."
  },
  "fireball": {
    name: "Fireball",
    elixir: 4,
    dmgLv11: 689,
    spellTowerDmgLv11: 159,
    roles: ["big_spell"],
    hardCounters: ["Barbarians", "Musketeer", "Wizard", "Flying Machine", "Zappies", "Royal Hogs"],
    countersMe: ["High-HP tanks (Bowler, Knight, Valkyrie, P.E.K.K.A, Giant) survive Fireball easily"],
    placementTip: "689 Lv11 damage kills ~<=689 HP targets (like Musketeer/Wizard/Zappies) and hits 159 tower damage. Never claim Fireball one-shots high-HP tanks."
  },
  "poison": {
    name: "Poison",
    elixir: 4,
    dmgLv11: 900,
    spellTowerDmgLv11: 144,
    roles: ["big_spell"],
    hardCounters: ["Graveyard", "Night Witch", "Minion Horde", "Skeleton Army", "Goblin Gang"],
    countersMe: ["Fast cycle decks that move troops out of the Poison radius quickly"],
    placementTip: "Place slightly ahead of the tower/push to catch both the defensive unit and incoming support."
  },
  "lightning": {
    name: "Lightning",
    elixir: 6,
    dmgLv11: 1057,
    spellTowerDmgLv11: 211,
    roles: ["big_spell"],
    hardCounters: ["Inferno Tower", "Inferno Dragon", "Wizard", "Witch", "Musketeer", "Sparky"],
    countersMe: ["Cheap swarm/cycle spam that absorbs Lightning strikes"],
    placementTip: "Hits top 3 highest-HP targets in radius; stagger or cycle cheap bodies if opponent runs Lightning."
  },
  "rocket": {
    name: "Rocket",
    elixir: 6,
    dmgLv11: 1484,
    spellTowerDmgLv11: 297,
    roles: ["big_spell"],
    hardCounters: ["Sparky", "X-Bow", "Elixir Collector", "Balloon"],
    countersMe: ["Fast split-lane pressure while opponent spends 6 elixir"],
    placementTip: "Clip both the tower and a high-value troop/building when possible; punish 6-elixir Rockets opposite lane."
  },
  "the log": {
    name: "The Log",
    elixir: 2,
    dmgLv11: 290,
    spellTowerDmgLv11: 58,
    roles: ["small_spell"],
    hardCounters: ["Goblin Barrel", "Skeleton Army", "Goblin Gang", "Princess", "Dart Goblin"],
    countersMe: ["Air units (Bats, Minions, Mega Minion, Phoenix, Dragons) and heavy tanks"],
    placementTip: "Hits ground only; save for Goblin Barrel/Princess/swarms when needed."
  },
  "arrows": {
    name: "Arrows",
    elixir: 3,
    dmgLv11: 367,
    spellTowerDmgLv11: 75,
    roles: ["small_spell"],
    hardCounters: ["Minions", "Minion Horde", "Firecracker", "Dart Goblin", "Princess", "Goblin Gang"],
    countersMe: ["High-HP ground tanks"],
    placementTip: "Wide radius clears Firecracker, Dart Goblin, and air swarms reliably."
  },
  "barbarian barrel": {
    name: "Barbarian Barrel",
    elixir: 2,
    dmgLv11: 242,
    roles: ["small_spell", "mini_tank"],
    hardCounters: ["Graveyard", "Goblin Barrel", "Royal Ghost", "Bandit", "Wizard"],
    countersMe: ["Air units"],
    placementTip: "Spawn Barbarian directly on top of Graveyard/Goblin Barrel/support units."
  },
  "tornado": {
    name: "Tornado",
    elixir: 3,
    dmgLv11: 102,
    roles: ["small_spell"],
    hardCounters: ["Hog Rider (King activation)", "Miner", "Balloon", "Magic Archer", "Goblin Barrel"],
    countersMe: ["Buildings/cycle decks that don't rely on pullable win-cons"],
    placementTip: "Pull Hog Rider or Miner toward King Tower center to activate King early."
  },
  "cannon": {
    name: "Cannon",
    elixir: 3,
    hpLv11: 824,
    dmgLv11: 212,
    roles: ["building"],
    hardCounters: ["Hog Rider", "Giant", "Royal Hogs", "Ram Rider"],
    countersMe: ["Earthquake", "Lightning", "Air pushes (Balloon/Lava Hound)"],
    placementTip: "Place at 4-3 (high pull) to pull Hog/Giant/Ram Rider across both towers; avoid 4-3 if opponent has EQ unless baiting."
  },
  "tesla": {
    name: "Tesla",
    elixir: 4,
    hpLv11: 1142,
    dmgLv11: 216,
    roles: ["building", "air_dps"],
    hardCounters: ["Balloon", "Hog Rider", "Royal Giant", "Lava Hound"],
    countersMe: ["Earthquake", "Lightning"],
    placementTip: "Hides underground when idle; pop up at 4-3 to pull win-cons and target air."
  },
  "bomb tower": {
    name: "Bomb Tower",
    elixir: 4,
    hpLv11: 1356,
    dmgLv11: 222,
    roles: ["building", "splash"],
    hardCounters: ["Royal Hogs", "Goblin Drill", "Barbarians", "Goblin Gang", "Hog Rider"],
    countersMe: ["Air units (Lava Hound, Balloon, Minions)", "Earthquake"],
    placementTip: "4-3 placement shuts down Royal Hogs, Drill, and ground swarms with splash + death bomb."
  },
  "inferno tower": {
    name: "Inferno Tower",
    elixir: 5,
    hpLv11: 1754,
    roles: ["building", "tank_killer"],
    hardCounters: ["Golem", "Lava Hound", "Royal Giant", "Mega Knight", "P.E.K.K.A"],
    countersMe: ["Lightning", "Electro Wizard", "Zap", "Electro Dragon", "Guards/Skeletons"],
    placementTip: "High 4-3 against Golem/Lava Hound/RG; watch for Zap/E-Wiz/Lightning resets."
  },
  "mega knight": {
    name: "Mega Knight",
    elixir: 7,
    hpLv11: 3960,
    dmgLv11: 266,
    roles: ["splash", "mini_tank"],
    hardCounters: ["Royal Hogs", "Wall Breakers", "Ground swarm pushes"],
    countersMe: ["P.E.K.K.A", "Mini P.E.K.K.A", "Inferno Tower/Dragon", "Knight kiting"],
    placementTip: "Drop on clustered ground support/Hogs for spawn + jump damage; never treat Mega Knight as a win condition."
  },
  "p.e.k.k.a": {
    name: "P.E.K.K.A",
    elixir: 7,
    hpLv11: 3891,
    dmgLv11: 867,
    roles: ["tank_killer", "mini_tank"],
    hardCounters: ["Mega Knight", "Golem", "Giant", "Royal Giant", "Ram Rider", "Battle Ram"],
    countersMe: ["Swarms (Skeleton Army, Goblin Gang, Minions)", "Kiting with cheap cycle cards"],
    placementTip: "Defend heavy tanks at 3-2 / 4-3 to counter-push; kite with cheap cycle cards when facing opponent P.E.K.K.A."
  },
  "mini p.e.k.k.a": {
    name: "Mini P.E.K.K.A",
    elixir: 4,
    hpLv11: 1364,
    dmgLv11: 720,
    roles: ["tank_killer", "mini_tank"],
    hardCounters: ["Hog Rider", "Royal Giant", "Giant", "Valkyrie", "Wizard"],
    countersMe: ["Swarms (Skeletons, Goblins, Bats)", "Cheap cycle distraction"],
    placementTip: "High single-target burst; place right on top of Hog Rider or Royal Giant."
  },
  "valkyrie": {
    name: "Valkyrie",
    elixir: 4,
    hpLv11: 1907,
    dmgLv11: 266,
    roles: ["splash", "mini_tank"],
    hardCounters: ["Graveyard", "Goblin Barrel", "Royal Hogs", "Witch", "Wizard"],
    countersMe: ["Air units", "High-HP single targets"],
    placementTip: "360-degree splash clears Graveyard and ground support cleanly."
  },
  "knight": {
    name: "Knight",
    elixir: 3,
    hpLv11: 1766,
    dmgLv11: 202,
    roles: ["mini_tank"],
    hardCounters: ["Musketeer", "Wizard", "Archers", "Miner", "Hog Rider (with support)"],
    countersMe: ["Tank killers", "Swarms"],
    placementTip: "High HP-per-elixir mini-tank for kiting or tanking tower shots."
  },
  "firecracker": {
    name: "Firecracker",
    elixir: 3,
    hpLv11: 304,
    dmgLv11: 320,
    roles: ["splash", "support"],
    hardCounters: ["Minions", "Skeleton Army", "Goblin Gang"],
    countersMe: ["Arrows", "Fireball", "King Tower activation"],
    placementTip: "Avoid playing Firecracker when King Tower is inactive if opponent can pull/splash to King."
  },
  "musketeer": {
    name: "Musketeer",
    elixir: 4,
    hpLv11: 720,
    dmgLv11: 218,
    roles: ["air_dps", "support"],
    hardCounters: ["Balloon", "Lava Hound", "Mega Minion", "Phoenix"],
    countersMe: ["Fireball", "Lightning", "Mini-tanks/spells"],
    placementTip: "Keep spaced from tower/support so a single Fireball doesn't hit both."
  },
  "electro wizard": {
    name: "Electro Wizard",
    elixir: 4,
    hpLv11: 713,
    dmgLv11: 110,
    roles: ["air_dps", "reset"],
    hardCounters: ["Inferno Dragon", "Inferno Tower", "Sparky", "Prince", "Ram Rider"],
    countersMe: ["Fireball", "Mini P.E.K.K.A / Knight"],
    placementTip: "Spawn zap resets charge/Inferno/Sparky immediately."
  },
  "inferno dragon": {
    name: "Inferno Dragon",
    elixir: 4,
    hpLv11: 1298,
    roles: ["air_dps", "tank_killer"],
    hardCounters: ["Golem", "Lava Hound", "Royal Giant", "Mega Knight", "P.E.K.K.A"],
    countersMe: ["Electro Wizard", "Zap", "Lightning", "Bats/Minions/Firecracker"],
    placementTip: "Melts tanks from air; protect from Zap/E-Wiz/air distractions."
  },
  "skeletons": {
    name: "Skeletons",
    elixir: 1,
    hpLv11: 81,
    dmgLv11: 81,
    roles: ["cycle", "swarm"],
    hardCounters: ["Mini P.E.K.K.A", "Prince", "P.E.K.K.A (distraction)", "Musketeer (surround)"],
    countersMe: ["Any small spell (Log, Rage/Zap, Arrows, Barb Barrel)"],
    placementTip: "Surround ranged/single-target troops or pull/cycle fast."
  },
  "ice spirit": {
    name: "Ice Spirit",
    elixir: 1,
    hpLv11: 230,
    dmgLv11: 110,
    roles: ["cycle", "reset"],
    hardCounters: ["Hog Rider (extra hits saved)", "Prince/Ram Rider charge reset"],
    countersMe: ["Tower/spells"],
    placementTip: "1-elixir freeze + cycle piece; pair with cheap defense to save tower hits."
  }
};

function lookupCard(name: string): CardKnowledge {
  const key = name.trim().toLowerCase();
  if (CARD_KB[key]) return CARD_KB[key];

  const stripped = key
    .replace(/^evo\s+/i, "")
    .replace(/^hero\s+/i, "")
    .replace(/\s+evolution$/i, "")
    .replace(/\s+hero$/i, "");

  if (CARD_KB[stripped]) {
    const base = CARD_KB[stripped];
    const isEvo = key.includes("evo") || key.includes("evolution");
    const isHero = key.includes("hero");
    return {
      ...base,
      name,
      roles: isEvo && !base.roles.includes("splash") ? [...base.roles, "support"] : base.roles,
      placementTip: `${base.placementTip} (${isEvo ? "Evolution active" : isHero ? "Hero active" : "Variant"}).`
    };
  }

  return {
    name,
    elixir: 3,
    roles: ["support"],
    hardCounters: [],
    countersMe: [],
    placementTip: "Play around elixir trade and support positioning."
  };
}

export function detectArchetype(cards: Array<{ name: string }>): string {
  const names = cards.map((c) => c.name.toLowerCase());
  const has = (sub: string) => names.some((n) => n.includes(sub));

  if (has("lava hound") && has("balloon")) return "LavaLoon";
  if (has("lava hound")) return "Lava Hound Beatdown";
  if (has("golem")) return "Golem Beatdown";
  if (has("x-bow")) return "X-Bow Cycle / Siege";
  if (has("mortar")) return "Mortar Siege";
  if (has("graveyard") && (has("freeze") || has("ice wizard") || has("bowler"))) return "Splashyard / Freeze Yard";
  if (has("graveyard")) return "Graveyard Control";
  if (has("goblin barrel") && (has("princess") || has("goblin gang"))) return "Log Bait";
  if (has("hog rider") && has("earthquake")) return "Hog Earthquake Cycle";
  if (has("hog rider")) return "Hog Cycle";
  if (has("royal giant")) return "Royal Giant Control";
  if (has("royal hogs")) return "Royal Hogs Split-Lane";
  if (has("wall breakers") && has("miner")) return "Miner Wall Breakers";
  if (has("mega knight")) return "Mega Knight Bridge / Control";
  if (has("p.e.k.k.a")) return "P.E.K.K.A Bridge Spam / Control";
  return "Custom / Hybrid Control";
}

export interface MatchupFacts {
  myArchetype: string;
  oppArchetype: string;
  myWinCons: string[];
  oppWinCons: string[];
  myBuildings: string[];
  oppBuildings: string[];
  mySpells: Array<{ name: string; isBuildingOnly: boolean; killsOppCards: string[] }>;
  oppSpells: Array<{ name: string; isBuildingOnly: boolean; killsMyCards: string[] }>;
  verifiedInteractions: string[];
  strictForbiddenClaims: string[];
}

export function buildMatchupFacts(
  myCards: Array<{ name: string; elixirCost?: number }>,
  oppCards: Array<{ name: string; elixirCost?: number }>
): MatchupFacts {
  const myKB = myCards.map((c) => lookupCard(c.name));
  const oppKB = oppCards.map((c) => lookupCard(c.name));

  const myArchetype = detectArchetype(myCards);
  const oppArchetype = detectArchetype(oppCards);

  const myWinCons = myKB.filter((k) => k.roles.includes("win_con")).map((k) => k.name);
  const oppWinCons = oppKB.filter((k) => k.roles.includes("win_con")).map((k) => k.name);

  const myBuildings = myKB.filter((k) => k.roles.includes("building")).map((k) => k.name);
  const oppBuildings = oppKB.filter((k) => k.roles.includes("building")).map((k) => k.name);

  const mySpells = myKB
    .filter((k) => k.roles.includes("big_spell") || k.roles.includes("small_spell"))
    .map((sp) => {
      const dmg = sp.dmgLv11 || 0;
      const kills = dmg > 0
        ? oppKB.filter((t) => typeof t.hpLv11 === "number" && dmg >= t.hpLv11).map((t) => t.name)
        : [];
      return {
        name: sp.name,
        isBuildingOnly: Boolean(sp.isBuildingSpell),
        killsOppCards: kills
      };
    });

  const oppSpells = oppKB
    .filter((k) => k.roles.includes("big_spell") || k.roles.includes("small_spell"))
    .map((sp) => {
      const dmg = sp.dmgLv11 || 0;
      const kills = dmg > 0
        ? myKB.filter((t) => typeof t.hpLv11 === "number" && dmg >= t.hpLv11).map((t) => t.name)
        : [];
      return {
        name: sp.name,
        isBuildingOnly: Boolean(sp.isBuildingSpell),
        killsMyCards: kills
      };
    });

  const verifiedInteractions: string[] = [];
  const strictForbiddenClaims: string[] = [];

  if (oppBuildings.length === 0) {
    strictForbiddenClaims.push(
      "Opponent has ZERO buildings. NEVER claim Earthquake gets building value on opponent buildings or mention dodging building spells on non-existent buildings."
    );
  }
  if (myBuildings.length === 0) {
    strictForbiddenClaims.push(
      "You have ZERO buildings. NEVER claim you have a defensive building (like Cannon/Tesla/Bomb Tower) to pull win-cons."
    );
  }

  for (const sp of mySpells) {
    if (sp.isBuildingOnly && oppBuildings.length === 0) {
      strictForbiddenClaims.push(
        `Your ${sp.name} is a building-damage spell and opponent has NO buildings—do NOT pretend it hits a building.`
      );
    } else if (sp.killsOppCards.length > 0) {
      verifiedInteractions.push(
        `Your ${sp.name} (Lv11) can one-shot opponent's: ${sp.killsOppCards.join(", ")}.`
      );
    }
  }

  for (const sp of oppSpells) {
    if (sp.killsMyCards.length > 0) {
      verifiedInteractions.push(
        `Opponent's ${sp.name} (Lv11) can one-shot your: ${sp.killsMyCards.join(", ")}.`
      );
    } else if (!sp.isBuildingOnly) {
      strictForbiddenClaims.push(
        `Opponent's ${sp.name} does NOT one-shot your high-HP troops (${myKB
          .filter((t) => (t.hpLv11 || 0) >= 1200)
          .map((t) => t.name)
          .join(", ")}).`
      );
    }
  }

  for (const mk of myKB) {
    for (const ok of oppKB) {
      if (mk.hardCounters.some((hc) => hc.toLowerCase().includes(ok.name.toLowerCase()))) {
        verifiedInteractions.push(`Your ${mk.name} is a verified answer to opponent's ${ok.name}.`);
      }
      if (ok.hardCounters.some((hc) => hc.toLowerCase().includes(mk.name.toLowerCase()))) {
        verifiedInteractions.push(`Opponent's ${ok.name} is a verified answer to your ${mk.name}.`);
      }
    }
  }

  return {
    myArchetype,
    oppArchetype,
    myWinCons,
    oppWinCons,
    myBuildings,
    oppBuildings,
    mySpells,
    oppSpells,
    verifiedInteractions: Array.from(new Set(verifiedInteractions)).slice(0, 14),
    strictForbiddenClaims: Array.from(new Set(strictForbiddenClaims))
  };
}
