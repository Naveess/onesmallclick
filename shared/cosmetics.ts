// E4b part 2c: cosmetics. Three slots (the design's 1j): the sky behind the game, the THRUST trail behind the probe
// and the probe's paint. Each stop gives its own (content/campaign.json `cosmetics`) to everyone who helped on the leg
// that arrived there; the default of each slot is everyone's. Looks only: nothing here changes the game.

import campaign from "../content/campaign.json";

export type CosmeticSlot = "sky" | "trail" | "paint";
export const SLOTS: CosmeticSlot[] = ["sky", "trail", "paint"];

export interface Cosmetic {
  id: string;
  slot: CosmeticSlot;
  name: string;
  /** The stop that gives it (null for one given another way, like Gold foil). */
  stop: string | null;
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
};

type RawStop = { id: string; cosmetics?: { slot: string; id: string; name: string }[] };

export const COSMETICS: Cosmetic[] = [
  ...(campaign.stops as RawStop[]).flatMap((s) =>
    (s.cosmetics ?? []).filter((c) => c.id).map((c) => ({ id: c.id, slot: c.slot as CosmeticSlot, name: c.name, stop: s.id })),
  ),
  { ...(campaign.firstGoldCosmetic as { id: string; name: string }), slot: "paint" as CosmeticSlot, stop: null },
];

/** The ones the game can show so far (their art is in). The rest show as locked teasers, never as choices. */
export const WIRED = new Set(["mars-dust", "red-dust"]);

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
}

/** POST /api/cosmetics: put one on (item null = back to the default). */
export interface CosmeticPick {
  slot: CosmeticSlot;
  item: string | null;
}
