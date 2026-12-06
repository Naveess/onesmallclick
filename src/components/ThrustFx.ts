import { useEffect, useRef } from "react";

// Prompt 190 (Impeccable overdrive): three ways to push THRUST and its dock box further, to compare side by side.
// Preview only: ?thrust=uplink | arcade | reactor on /play. Without it THRUST is unchanged.
//   uplink  · each tap fires a pixel packet from THRUST into the flight view's engine; the dock lights an uplink strip.
//   arcade  · a deeper stepped press, a light that chases round the box, a streak count (shown only, no bonus).
//   reactor · a live pixel core inside the button that runs hotter as you tap; a throttle gauge in the dock.

export type ThrustFx = "uplink" | "arcade" | "reactor" | null;

export const THRUST_FX: ThrustFx = (() => {
  try {
    const v = new URLSearchParams(window.location.search).get("thrust");
    return v === "uplink" || v === "arcade" || v === "reactor" ? v : null;
  } catch {
    return null;
  }
})();

/** One THRUST tap, in viewport pixels (the middle of the button for a keyboard press). */
export interface ThrustTap {
  x: number;
  y: number;
  km: number;
}

const EVENT = "osc:thrust";

/** ThrustButton calls this on every counted tap. */
export function emitThrust(tap: ThrustTap) {
  if (THRUST_FX) window.dispatchEvent(new CustomEvent<ThrustTap>(EVENT, { detail: tap }));
}

/** Calls `fn` on every THRUST tap; `fn` can change every render. */
export function useThrustTaps(fn: (tap: ThrustTap) => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const on = (e: Event) => ref.current((e as CustomEvent<ThrustTap>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
}

/** Taps a second, smoothed: 0..1 "heat" that rises with fast tapping and cools in about two seconds. */
export class Heat {
  value = 0;
  private last = performance.now();
  tap(add = 0.16) {
    this.cool();
    this.value = Math.min(1, this.value + add);
  }
  cool() {
    const now = performance.now();
    this.value = Math.max(0, this.value - ((now - this.last) / 1000) * 0.55);
    this.last = now;
    return this.value;
  }
}
