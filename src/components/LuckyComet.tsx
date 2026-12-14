import { useMemo } from "react";
import COPY from "../../content/news.json";
import { catchComet } from "../game/store";
import "./LuckyComet.css";

// Phase H3 (decision 43): the lucky comet. The server sends one now and then (shared/comet.ts); it crosses the flight
// view in pixel steps and is a real button: catch it for 30 seconds of double tap power. With reduced motion it stays
// still in the middle of the view for the same time. The server checks the catch.

/** The design's gold comet, 18 × 5 pixels (shown at 2×). */
const GRID = ["..............bb..", ".........bbBBBwww.", "...bbBBBBBBwwwwwww", ".........bbBBBwww.", "..............bb.."];
const INK: Record<string, string> = { b: "#9a6418", B: "#ffd27a", w: "#fff1b0" }; // --medal-gold-4, -2, -1

let sprite: string | null = null;
function cometSprite(): string {
  if (sprite) return sprite;
  const c = document.createElement("canvas");
  c.width = GRID[0].length;
  c.height = GRID.length;
  const g = c.getContext("2d")!;
  GRID.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!INK[ch]) return;
      g.fillStyle = INK[ch];
      g.fillRect(x, y, 1, 1);
    }),
  );
  sprite = c.toDataURL();
  return sprite;
}

export function LuckyComet({ comet, now }: { comet: { id: string; until: number } | null; now: number }) {
  const src = useMemo(() => (comet ? cometSprite() : ""), [comet]);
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
        <img src={src} alt="" width={36} height={10} />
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
