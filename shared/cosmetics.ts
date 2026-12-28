// E4b part 2c: cosmetics. Three slots (the design's 1j): the sky behind the game, the THRUST trail behind the probe
// and the probe's paint. Each stop gives its own (content/campaign.json `cosmetics`) to everyone who helped on the leg
// that arrived there; the default of each slot is everyone's. Looks only: nothing here changes the game.

import campaign from "../content/campaign.json";
import { CREW_MILESTONES } from "./crewRewards";

export type CosmeticSlot = "sky" | "trail" | "paint";
export const SLOTS: CosmeticSlot[] = ["sky", "trail", "paint"];

export interface Cosmetic {
  id: string;
  slot: CosmeticSlot;
  name: string;
  /** The stop that gives it (null for one given another way, like Gold foil). */
  stop: string | null;
  /** S3: the crew rewards' ones, how many rewarded recruits unlock it. */
  crew?: number;
}

/** Each slot's default, which everyone has. Its id is never stored: the default is NULL. */
export const DEFAULTS: Record<CosmeticSlot, { name: string }> = {
  sky: { name: "Night sky" },
  trail: { name: "Blue sparks" },
  paint: { name: "Standard white" },
};

/** One line for each, on the arrival screen (the design's 1k wording for the sky). */
export const BLURBS: Record<string, string> = {
  "mars-dust": "Swap your night sky for drifting red dust.",
  "red-dust": "Your THRUST leaves a trail of red Martian dust.",
  "gold-foil": "The crew's first Gold: your probe in gold foil.",
  "crew-leader": "Three crewmates brought aboard: your THRUST trails gold stars.",
  "mission-control": "Ten crewmates brought aboard: your probe in mission control blue and white.",
  "signal-orange": "Twenty-five crewmates brought aboard: a sky lit orange at the horizon.",
  // J3 (prompt 301): wording approved by Nav, prompt 302.
  "storm-bands": "Swap your night sky for Jupiter's storm bands.",
  // Prompt 314 (Nav: "go with everything else"): drafted to match the others.
  "salt-glow": "Swap your night sky for the glow of Ceres's bright salt.",
  "basalt": "Your probe in Vesta's basalt grey.",
  // Prompt 317 (Nav: "work your way through the pixel art stuff"): drafted to match the others.
  aurora: "Your THRUST trails Ganymede's aurora glow.",
  "ring-dust": "Your THRUST trails icy dust from Saturn's rings.",
  geyser: "Your THRUST trails an Enceladus ice plume.",
  "fairy-lights": "Your THRUST trails a string of fairy lights.",
};

/**
 * Each paint's shades, darkest to lightest (2c part 2, prompt 251). The browser recolours whichever probe is flying
 * (src/game/paint.ts): outlines, blue panels and windows and the engine flame stay; every other pixel takes the shade
 * matching its lightness. Gold foil is the five medal golds (--medal-gold-5 … -1, docs/tokens.css).
 */
export const PAINTS: Record<string, string[]> = {
  "gold-foil": ["#4a2c0a", "#9a6418", "#e0a83a", "#ffd27a", "#fff1b0"],
  // S3: palette blues (kf-1b2a55, kf-3c5a8e, kf-7fb0e6, the silver text #c9d4ee, kf-eef3ff)
  "mission-control": ["#1b2a55", "#3c5a8e", "#7fb0e6", "#c9d4ee", "#eef3ff"],
  // Prompt 314: Vesta's basalt, palette greys (kf-1a1f30, kf-3c4560, kf-4a5170, kf-6a7aa0, the muted text #a9b7d6).
  basalt: ["#1a1f30", "#3c4560", "#4a5170", "#6a7aa0", "#a9b7d6"],
};

type RawStop = { id: string; cosmetics?: { slot: string; id: string; name: string }[] };

export const COSMETICS: Cosmetic[] = [
  ...(campaign.stops as RawStop[]).flatMap((s) =>
    (s.cosmetics ?? []).filter((c) => c.id).map((c) => ({ id: c.id, slot: c.slot as CosmeticSlot, name: c.name, stop: s.id })),
  ),
  { ...(campaign.firstGoldCosmetic as { id: string; name: string }), slot: "paint" as CosmeticSlot, stop: null },
  ...CREW_MILESTONES.map((m) => ({ id: m.id, slot: m.slot as CosmeticSlot, name: m.name, stop: null, crew: m.n })),
];

/** Gold foil's id: the crew's first Gold gives it. */
export const FIRST_GOLD: string = campaign.firstGoldCosmetic.id;

/** The ones the game can show so far (their art is in). The rest show as locked teasers, never as choices. */
export const WIRED = new Set(["mars-dust", "red-dust", "gold-foil", "crew-leader", "mission-control", "signal-orange", "storm-bands", "salt-glow", "basalt", "aurora", "ring-dust", "geyser", "fairy-lights"]);

export function cosmetic(id: string | null | undefined): Cosmetic | undefined {
  return id ? COSMETICS.find((c) => c.id === id) : undefined;
}

export function stopCosmetics(stop: string): Cosmetic[] {
  return COSMETICS.filter((c) => c.stop === stop);
}

export type InUse = Record<CosmeticSlot, string | null>;
export const NONE_IN_USE: InUse = { sky: null, trail: null, paint: null };

/** GET /api/cosmetics. */
export interface CosmeticsInfo {
  owned: string[];
  inUse: InUse;
  /** The tour's first leg to arrive with Gold (its helpers own Gold foil), or null before one. */
  firstGold: number | null;
}

/** POST /api/cosmetics: put one on (item null = back to the default). */
export interface CosmeticPick {
  slot: CosmeticSlot;
  item: string | null;
}
