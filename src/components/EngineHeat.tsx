import { useEffect, useRef } from "react";
import { tapWorth } from "../../shared/fairplay";
import COPY from "../../content/fairplay.json";
import { notify } from "../game/store";
import { sfx } from "../game/sound";
import "./EngineHeat.css";

/** 00:00 UTC tonight in the player's own time: "00:00 UTC" or "00:00 UTC (01:00 your time)". */
function resetText(now: number): string {
  const midnight = Math.ceil((now + 1) / 86_400_000) * 86_400_000;
  const local = new Date(midnight).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });
  return local === "00:00" ? "00:00 UTC" : `00:00 UTC (${local} your time)`;
}

const words = (worth: number, set: Record<string, string>) => set[String(worth)] ?? String(worth);
const fill = (s: string, worth: number, now: number) =>
  s.replace("{worth}", words(worth, COPY.worth)).replace("{short}", words(worth, COPY.worthShort)).replace("{time}", resetText(now));

/** Phase F1a: once today's full-value taps are used, a toast at each step down (not on load). */
export function useEngineHeatToast(tapsToday: number, now: number) {
  const worth = tapWorth(tapsToday);
  const last = useRef<number | null>(null);
  useEffect(() => {
    const before = last.current;
    last.current = worth;
    if (before !== null && worth < before) {
      notify(COPY.toastTitle, fill(COPY.toastBody, worth, now));
      sfx("heat"); // phase AU1: a gentle sizzle
    }
    // `now` only fills in the time; a new value alone isn't a step down.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worth]);
}

/**
 * Phase F1a: the honest engine-heat line (content/fairplay.json). `short` is the dock's one-line strip on a phone;
 * the full line says until when. Nothing while taps count in full.
 */
export function EngineHeat({ tapsToday, now, short = false }: { tapsToday: number; now: number; short?: boolean }) {
  const worth = tapWorth(tapsToday);
  if (worth >= 1) return null;
  return (
    <p className={short ? "heat heat--short" : "heat"}>
      <span className="heat__flame" aria-hidden="true" />
      <span>{fill(short ? COPY.short : COPY.line, worth, now)}</span>
    </p>
  );
}
