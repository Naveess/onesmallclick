// Each Grand Tour stop's PixelLab still (Jupiter, Saturn and Europa from E2; the rest from the 6 Dec round,
// wired in prompt 227). Mars and Earth keep their own sprites and drawn sizes (flightArt.ts).
// Shown only at whole-number scales: `fitStop` picks the largest that fits a box.

export interface StopSprite {
  src: string;
  w: number;
  h: number;
}

const SIZES: Record<string, [number, number]> = {
  ceres: [37, 37],
  vesta: [56, 44],
  jupiter: [96, 96],
  europa: [64, 64],
  ganymede: [56, 56],
  saturn: [128, 80],
  titan: [50, 50],
  enceladus: [37, 37],
  uranus: [38, 64],
  miranda: [56, 56],
  titania: [50, 50],
  neptune: [37, 37],
  pluto: [50, 50],
  arrokoth: [56, 36],
  heliopause: [38, 58],
};

/** The stop's still at 1×, or null (Mars, Earth, or a stop without art yet). */
export function stopSprite(stop: string): StopSprite | null {
  const s = SIZES[stop];
  return s ? { src: `/sprites/${stop}.png`, w: s[0], h: s[1] } : null;
}

/** The stop's still at the largest whole-number scale that fits a `box`×`box` square, or null if it doesn't fit at 1×. */
export function fitStop(stop: string, box: number): StopSprite | null {
  const s = stopSprite(stop);
  if (!s) return null;
  const k = Math.floor(Math.min(box / s.w, box / s.h));
  return k >= 1 ? { src: s.src, w: s.w * k, h: s.h * k } : null;
}

/** The 16×16-ish small stop ahead in the flight view: Vesta has its own; the rest stay drawn (null). */
export function smallStop(stop: string): StopSprite | null {
  return stop === "vesta" ? { src: "/sprites/flight/vesta-small.png", w: 14, h: 14 } : null;
}
