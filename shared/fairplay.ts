// Phase F1a (prompts 205-206, decisions 53-56): fresh engines each day.
// Each player (the account when signed in, else the device) gets FULL_TAPS_PER_DAY full-value taps a
// UTC day on the shared probe. Past it each tap still moves the probe, for less (half, a quarter, then
// a tenth, never zero), until 00:00 UTC. Only the shared side tapers: the probe, the self-balancing
// thrust, today's leaderboard and the countries board, the crew goal and the landing-burn bar.
// Credits, "You've clicked", the click badges and the arcade effects stay at full value.
// No imports, so Node scripts (`npm run sim`, `scripts/check-fairplay.mjs`) can load it; the wording is in
// content/fairplay.json (src/components/EngineHeat.tsx).

/** Full-value taps a day (decision 53). Counted in taps, so upgrades don't change it. */
export const FULL_TAPS_PER_DAY = 3_000;

/** The falloff (decision 54): each band's size in taps and what one tap is worth in it. The last never ends. */
export const TAPER: readonly { taps: number; worth: number }[] = [
  { taps: FULL_TAPS_PER_DAY, worth: 1 },
  { taps: 3_000, worth: 0.5 },
  { taps: 6_000, worth: 0.25 },
  { taps: Infinity, worth: 0.1 },
];

/** What one more tap is worth for the crew after `tapsToday` credited taps today: 1, 0.5, 0.25 or 0.1. */
export function tapWorth(tapsToday: number): number {
  let start = 0;
  for (const band of TAPER) {
    if (tapsToday < start + band.taps) return band.worth;
    start += band.taps;
  }
  return TAPER[TAPER.length - 1].worth;
}

/** `taps` more taps after `before` today, as full-value taps for the crew (a band edge inside a batch splits it). */
export function sharedTaps(before: number, taps: number): number {
  if (taps <= 0) return 0;
  let out = 0;
  let at = Math.max(0, before);
  let left = taps;
  let start = 0;
  for (const band of TAPER) {
    const end = start + band.taps;
    if (at < end) {
      const n = Math.min(left, end - at);
      out += n * band.worth;
      at += n;
      left -= n;
      if (left <= 0) break;
    }
    start = end;
  }
  return out;
}

/** The taps left today at the current worth before the next step down (Infinity in the last band). */
export function tapsToNextStep(tapsToday: number): number {
  let start = 0;
  for (const band of TAPER) {
    start += band.taps;
    if (tapsToday < start) return start - tapsToday;
  }
  return Infinity;
}
