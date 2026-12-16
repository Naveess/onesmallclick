// Phase F2: the screen never shows more taps than the server credits. At most MAX_TAPS_PER_S taps in any one
// second (a sliding window); a tap over that does nothing at all, so what players see is always what counts.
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

/** For the checks (scripts/check-f2.mjs): taps THRUST let through and taps it refused. */
export const tapDebug = { taps: 0, refused: 0, times: [] as number[] };
if (typeof window !== "undefined") (window as unknown as { __oscTaps: typeof tapDebug }).__oscTaps = tapDebug;

const buttonLimit = makeTapLimiter();

/** Every THRUST button asks this before anything happens (the "+km", streak, effects, sound, haptics). */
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
