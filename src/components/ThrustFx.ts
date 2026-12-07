import { useEffect, useRef } from "react";

// Prompt 191: arcade THRUST on the game home (picked from the prompt 190 previews). Taps in a row build a streak
// that climbs through four levels; the button, its ring and the dock box all show it. Display only: a streak never
// changes what a tap is worth.

/** The streak's levels, from the number of taps in a row each starts at. Level 0 is under 3 taps. */
export const LEVELS = [
  { at: 3, name: "Streak" },
  { at: 10, name: "Boost" },
  { at: 25, name: "Overdrive" },
  { at: 50, name: "Max Q" },
] as const;

/** A tap more than this long after the last one starts a new streak. */
export const STREAK_GAP_MS = 700;

export function levelOf(n: number) {
  let level = 0;
  for (let i = 0; i < LEVELS.length; i++) if (n >= LEVELS[i].at) level = i + 1;
  return level;
}

/** How far a streak of `n` is towards its next level, 0..1 (1 at the top level). */
export function towardNext(n: number) {
  const level = levelOf(n);
  if (level >= LEVELS.length) return 1;
  const from = level === 0 ? 0 : LEVELS[level - 1].at;
  return (n - from) / (LEVELS[level].at - from);
}

/** One THRUST tap on the game home, in viewport pixels (the middle of the button for a keyboard press). */
export interface ThrustTap {
  x: number;
  y: number;
  km: number;
  streak: number;
  level: number;
  /** True on the tap that reaches Boost, Overdrive or Max Q. */
  levelUp: boolean;
}

const TAP = "osc:thrust";
const END = "osc:thrust-end";
let streak = 0;
let lastAt = 0;
let endTimer = 0;

/** ThrustButton calls this on every counted tap on the home; it counts the streak and tells the effects. */
export function emitThrust(at: { x: number; y: number; km: number }): ThrustTap {
  const now = performance.now();
  streak = now - lastAt < STREAK_GAP_MS ? streak + 1 : 1;
  lastAt = now;
  const level = levelOf(streak);
  const tap: ThrustTap = { ...at, streak, level, levelUp: level >= 2 && level > levelOf(streak - 1) };
  window.clearTimeout(endTimer);
  endTimer = window.setTimeout(() => {
    streak = 0;
    window.dispatchEvent(new Event(END));
  }, STREAK_GAP_MS);
  window.dispatchEvent(new CustomEvent<ThrustTap>(TAP, { detail: tap }));
  return tap;
}

/** Calls `onTap` on every THRUST tap and `onEnd` when the streak runs out; both can change every render. */
export function useThrustTaps(onTap: (tap: ThrustTap) => void, onEnd?: () => void) {
  const ref = useRef({ onTap, onEnd });
  ref.current = { onTap, onEnd };
  useEffect(() => {
    const tap = (e: Event) => ref.current.onTap((e as CustomEvent<ThrustTap>).detail);
    const end = () => ref.current.onEnd?.();
    window.addEventListener(TAP, tap);
    window.addEventListener(END, end);
    return () => {
      window.removeEventListener(TAP, tap);
      window.removeEventListener(END, end);
    };
  }, []);
}
