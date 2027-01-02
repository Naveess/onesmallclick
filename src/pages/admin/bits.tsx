import { useEffect, useRef, useState } from "react";
import type { DayTotals } from "../../../shared/stats";

// Small pieces the admin pages share: the numbers, the bar charts (plain SVG, no library) and copying a link.

export const int = (v: number) => Math.round(v).toLocaleString("en-GB");
export const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");
export const dm = (day: string) => `${Number(day.slice(8))} ${new Date(`${day}T12:00:00Z`).toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}`;

/** "2 Jan, 16:25 UTC": everything the server keeps is in UTC. */
export const utc = (ms: number) => `${dm(new Date(ms).toISOString().slice(0, 10))}, ${new Date(ms).toISOString().slice(11, 16)} UTC`;
/** "46 h 14 min". */
export const hoursMin = (ms: number) => `${Math.floor(ms / 3_600_000)} h ${Math.floor((ms % 3_600_000) / 60_000)} min`;

/** The game's address that counts who came from `from` (shared/stats.ts). */
export const sourceLink = (from: string) => `${location.origin}/?from=${from}`;

/** Copies text, and says which text was copied for 2 seconds. Where the browser won't, a box to copy from. */
export function useCopy(): [string, (text: string) => void] {
  const [copied, setCopied] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = (text: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(text);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(""), 2000);
      },
      () => window.prompt("Copy this", text),
    );
  };
  return [copied, copy];
}

/** "just now", "20 min ago", "3 h ago", "4 days ago". */
export function ago(at: number, now = Date.now()): string {
  const min = Math.floor((now - at) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 48 * 60) return `${Math.floor(min / 60)} h ago`;
  return `${Math.floor(min / 1440)} days ago`;
}

/** Bars, one per item, in the palette's blue (or orange), with the biggest value and the first and last labels. */
export function Bars({ label, values, labels, tone = "blue", unit = "" }: { label: string; values: number[]; labels: string[]; tone?: "blue" | "orange"; unit?: string }) {
  const max = Math.max(1, ...values);
  const total = values.reduce((t, v) => t + v, 0);
  const w = 10;
  return (
    <figure className="stats__chart">
      <figcaption className="stats__cap">
        <span>{label}</span>
        <span className="num">
          total {int(total)}
          {unit} · most {int(Math.max(0, ...values))}
          {unit}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${values.length * w} 100`}
        preserveAspectRatio="none"
        className={`stats__svg stats__svg--${tone}`}
        role="img"
        aria-label={`${label}: ${values.map((v, i) => `${labels[i]} ${int(v)}`).join(", ")}`}
      >
        {values.map((v, i) => {
          const h = v > 0 ? Math.max(2, (v / max) * 100) : 0;
          return (
            <rect key={i} x={i * w + 1} y={100 - h} width={w - 2} height={h}>
              <title>{`${labels[i]}: ${int(v)}${unit}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="stats__axis num">
        <span>{labels[0]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </figure>
  );
}

export function DayBars({ days, pick, label, tone, unit }: { days: DayTotals[]; pick: (d: DayTotals) => number; label: string; tone?: "blue" | "orange"; unit?: string }) {
  return <Bars label={label} values={days.map(pick)} labels={days.map((d) => dm(d.day))} tone={tone} unit={unit} />;
}

export function Big({ n, label }: { n: string; label: string }) {
  return (
    <div className="stats__big">
      <span className="stats__n num">{n}</span>
      <span className="stats__l">{label}</span>
    </div>
  );
}
