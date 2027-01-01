// The campaign map's art (E1). Every stop now has a PixelLab still (prompt 227, src/game/stopSprites.ts); the drawn
// balls stay only as a fallback for a stop without one, at the design's sizes (its mapSprites()).
// Every image is shown 1:1 or at a whole-number scale.

import { destinationArt } from "./flightArt";
import { SPRITES, type SpriteSheet, type Still } from "../sprites";
import { stopSprite } from "./stopSprites";

export type StopArt = { kind: "still"; still: Still } | { kind: "sheet"; sheet: SpriteSheet } | { kind: "drawn"; src: string; w: number; h: number };

/** The design's radius for each drawn body (an image of 2R+2 px). */
const DRAWN_R: Record<string, number> = {
  ceres: 18,
  vesta: 16,
  ganymede: 26,
  titan: 24,
  enceladus: 16,
  uranus: 26,
  miranda: 14,
  titania: 17,
  neptune: 26,
  pluto: 18,
  arrokoth: 14,
};

/** Each stop's picture on the chart. */
export function stopArt(id: string): StopArt {
  switch (id) {
    case "earth":
      return { kind: "sheet", sheet: SPRITES.earth };
    case "mars":
      return { kind: "sheet", sheet: SPRITES.marsSmall };
  }
  // Every other stop: its PixelLab still at 1× (Jupiter, Saturn and Europa from E2, the rest from prompt 227).
  const s = stopSprite(id);
  if (s) return { kind: "still", still: { name: id, src: s.src, width: s.w, height: s.h } };
  const R = DRAWN_R[id] ?? 16;
  return { kind: "drawn", src: destinationArt(id, R), w: R * 2 + 2, h: R * 2 + 2 };
}
