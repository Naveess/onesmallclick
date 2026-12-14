// The reward art: PixelLab's medals and passport stamps (6 Dec round, wired in prompt 227), shown at whole-number
// scales only. Until then they were drawn in code from the design's medal(); Mars's stamp keeps its 32px sprite.

import type { Medal } from "../../shared/medals";
import { destinationArt } from "./flightArt";

/** The medal is 14×24 (shown at 1× in lists and on the game home, 2× and 3× on the big screens). */
export const MEDAL_W = 14;
export const MEDAL_H = 24;

export function medalArt(medal: Medal): string {
  return `/sprites/medals/${medal}.png`;
}

/** Stops with a 32×32 PixelLab stamp icon (public/sprites/stamps/<stop>.png, which npm run check-leg looks for). */
const STAMPS = new Set(["ceres", "vesta", "jupiter", "europa", "ganymede", "saturn", "titan", "enceladus", "uranus", "miranda", "titania", "neptune", "pluto", "arrokoth", "heliopause"]);

/** A stop's passport-stamp icon, shown 32×32: Mars's 32px sprite, PixelLab's stamp icons, else the drawn 16×16 planet at 2×. */
export function stampIcon(stop: string): { src: string; scale: 1 | 2 } {
  if (stop === "mars") return { src: "/sprites/mars-32.png", scale: 1 };
  if (STAMPS.has(stop)) return { src: `/sprites/stamps/${stop}.png`, scale: 1 };
  return { src: destinationArt(stop, 7), scale: 2 };
}
