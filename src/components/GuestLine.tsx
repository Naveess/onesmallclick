import { useEffect, useState } from "react";
import landing from "../../content/landing.json";
import { int } from "../game/format";
import "./GuestLine.css";

// Phase L1 (design 4c): one line for a guest on their first visits to /play, saying what this is:
// "You're one of 1,204 crew pushing OSC-1 to Mars. Tap THRUST to help." The number is real (crew today, from
// /api/landing, the landing page's cached numbers) or left out. Shown on the first 3 days a guest plays here,
// and never again once closed. The words are in content/landing.json (guestLine).

const COPY = landing.guestLine;
const DAYS_KEY = "osc.guestLineDays";
const CLOSED_KEY = "osc.guestLineClosed";
const SHOW_DAYS = 3;

/** True while this browser is within its first SHOW_DAYS days (UTC) on the game, counting today. */
function firstVisits(): boolean {
  try {
    if (localStorage.getItem(CLOSED_KEY)) return false;
    const today = new Date().toISOString().slice(0, 10);
    const days: string[] = JSON.parse(localStorage.getItem(DAYS_KEY) ?? "[]");
    if (!days.includes(today)) {
      if (days.length >= SHOW_DAYS) return false;
      days.push(today);
      localStorage.setItem(DAYS_KEY, JSON.stringify(days));
    }
    return true;
  } catch {
    return true; // storage blocked: show it (it can still be closed for this page load)
  }
}

const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

export function GuestLine({ probeTag, destName }: { probeTag: string; destName: string }) {
  const [show, setShow] = useState(firstVisits);
  const [crew, setCrew] = useState<number | null>(null);

  useEffect(() => {
    if (!show) return;
    let live = true;
    fetch("/api/landing")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { crew?: number } | null) => {
        if (live && typeof d?.crew === "number" && d.crew > 0) setCrew(d.crew);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [show]);

  if (!show) return null;
  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(CLOSED_KEY, "1");
    } catch {
      // storage blocked: closed until the next reload
    }
  };
  const [before, after] = (crew === null ? COPY.noCount : COPY.withCount).split("{crew}");
  const v = { probe: probeTag, dest: destName };
  return (
    <aside className="guest-line" aria-label="What this is">
      <div className="guest-line__body">
        <p className="guest-line__text">
          {fill(before, v)}
          {crew !== null && (
            <>
              <span className="guest-line__num">{int(crew)}</span>
              {fill(after, v)}
            </>
          )}
        </p>
        <a className="guest-line__how" href="/how-to-play">
          {COPY.howTo}
        </a>
      </div>
      <button type="button" className="guest-line__close" onClick={close} aria-label={COPY.close}>
        ×
      </button>
    </aside>
  );
}
