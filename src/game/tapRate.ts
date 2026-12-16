// Phase F2: the screen never shows more taps than the server credits. At most MAX_TAPS_PER_S taps in any one
// second (a sliding window) count; from P1b (decision 77) a press past that still gets THRUST's effects, up to
// MAX_EFFECT_PRESSES_PER_S, but no "+km", sound or credit, so what players see as counted is always what counts.
import { MAX_TAPS_PER_S } from "../../shared/mission";

const WINDOW_MS = 1000;

/** A sliding-window limiter: take() says whether one more tap fits in the last second, and counts it if so. */
export function makeTapLimiter(max = MAX_TAPS_PER_S) {
  const recent: number[] = [];
  return (now = performance.now()): boolean => {
    while (recent.length && now - recent[0] >= WINDOW_MS) recent.shift();
    if (recent.length >= max) return false;
    recent.push(now);
    return true;
  };
}

/** P1b (decision 77): THRUST's effects (streak, shock waves, overdrive, the squash) follow every real press up to this. */
export const MAX_EFFECT_PRESSES_PER_S = 25;

/** For the checks (scripts/check-f2.mjs): taps THRUST counted and refused, and presses that showed effects. */
export const tapDebug = { taps: 0, refused: 0, times: [] as number[], effects: 0, effectTimes: [] as number[] };
if (typeof window !== "undefined") (window as unknown as { __oscTaps: typeof tapDebug }).__oscTaps = tapDebug;

const buttonLimit = makeTapLimiter();
const effectLimit = makeTapLimiter(MAX_EFFECT_PRESSES_PER_S);

/** P1b: whether a real press (never a key repeat) still gets THRUST's effects: up to MAX_EFFECT_PRESSES_PER_S. */
export function takeEffectPress(): boolean {
  const now = performance.now();
  const ok = effectLimit(now);
  if (ok) {
    tapDebug.effects++;
    tapDebug.effectTimes.push(now);
    if (tapDebug.effectTimes.length > 300) tapDebug.effectTimes.shift();
  }
  return ok;
}

/** Every THRUST button asks this before a tap counts (the "+km", credits, the per-tap sound, haptics). */
export function takeThrustTap(): boolean {
  const now = performance.now();
  const ok = buttonLimit(now);
  if (ok) {
    tapDebug.taps++;
    tapDebug.times.push(now);
    if (tapDebug.times.length > 200) tapDebug.times.shift();
  } else tapDebug.refused++;
  return ok;
}
