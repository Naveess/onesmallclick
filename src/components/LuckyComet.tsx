import { useEffect } from "react";
import COPY from "../../content/news.json";
import { setDrone, sfxAfter } from "../game/sound";
import { catchComet } from "../game/store";
import "./LuckyComet.css";

// Phase H3 (decision 43): the lucky comet. The server sends one now and then (shared/comet.ts); it crosses the flight
// view in pixel steps and is a real button: catch it for 30 seconds of double tap power. With reduced motion it stays
// still in the middle of the view for the same time. The server checks the catch.

/** PixelLab's gold comet (6 Dec round, prompt 227): 24 × 23, head down-left as it crosses, shown at 2×. */
const COMET_SRC = "/sprites/fleet/comet-lucky.png";

export function LuckyComet({ comet, now }: { comet: { id: string; until: number } | null; now: number }) {
  // AU2a: a soft shimmer as it appears.
  const id = comet?.id;
  useEffect(() => (id ? sfxAfter("comet", 0) : undefined), [id]);
  if (!comet) return null;
  const leftMs = Math.max(0, comet.until - now);
  return (
    <>
      <button
        key={comet.id}
        type="button"
        className="lucky-comet"
        aria-label={COPY.comet.label}
        style={{ "--comet-ms": `${leftMs}ms` } as React.CSSProperties}
        onClick={catchComet}
      >
        <img src={COMET_SRC} alt="" width={48} height={46} />
      </button>
      <p className="visually-hidden" role="status">
        {COPY.comet.appeared}
      </p>
    </>
  );
}

/** The bar under the flight view while the boost lasts: "Lucky comet · double thrust 23 s". */
export function LuckyBar({ until, now, over = false }: { until: number; now: number; over?: boolean }) {
  const left = Math.ceil((until - now) / 1000);
  // AU2a: a faint hum while the double power lasts.
  const on = left > 0;
  useEffect(() => {
    setDrone("boost", on ? 1 : 0);
    return () => setDrone("boost", 0);
  }, [on]);
  if (left <= 0) return null;
  return (
    <div className={`lucky-bar${over ? " lucky-bar--over" : ""}`} role="status">
      <span>{COPY.comet.bar}</span>
      {/* The countdown isn't read out each second; the bar is announced once. */}
      <span className="lucky-bar__s num" aria-hidden="true">
        {left} s
      </span>
    </div>
  );
}
