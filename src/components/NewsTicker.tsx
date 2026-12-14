import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import COPY from "../../content/news.json";
import { LEG_FACTS } from "../../shared/content";
import { NEWS_LINE_MS, NEWS_REFRESH_MS, type NewsItem, type NewsResult } from "../../shared/news";
import { countryName } from "../game/countries";
import { useUnits } from "../game/units";
import "./NewsTicker.css";

// Phase H3 (decision 42): the mission news ticker. One line under the header, a new one every 6 seconds, from real
// events only (GET /api/news) plus the current leg's checked facts. A line too long to fit slides left in pixel steps
// and stays up longer. It stops while the tab is hidden, and tapping it pauses it (WCAG 2.2.2: moving content can be
// paused). Screen readers get the line as text but aren't interrupted by every change.

/** How fast a long line slides (px a second), and the pause before it starts. */
const SLIDE_PX_S = 45;
const SLIDE_WAIT_MS = 1_200;
/** Facts mixed in between the events. */
const FACTS = 3;

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

function leftText(s: number): string {
  if (s < 60) return `${s} second${s === 1 ? "" : "s"}`;
  const m = Math.round(s / 60);
  return `${m} minute${m === 1 ? "" : "s"}`;
}

export function NewsTicker({ stop, destName }: { stop: string; destName: string }) {
  const units = useUnits();
  const [items, setItems] = useState<NewsItem[]>([]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(document.visibilityState === "hidden");
  const [slide, setSlide] = useState(0);
  const textRef = useRef<HTMLSpanElement>(null);
  const boxRef = useRef<HTMLSpanElement>(null);
  const still = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  // The news: on load, then every 2 minutes while the tab is visible.
  useEffect(() => {
    if (hidden) return;
    let live = true;
    const load = () =>
      fetch("/api/news")
        .then((r) => (r.ok ? (r.json() as Promise<NewsResult>) : null))
        .then((r) => live && r && setItems(r.items))
        .catch(() => undefined);
    void load();
    const t = window.setInterval(load, NEWS_REFRESH_MS);
    return () => {
      live = false;
      window.clearInterval(t);
    };
  }, [hidden]);

  useEffect(() => {
    const on = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  const lines = useMemo(() => {
    const events = items.map((it) => {
      switch (it.k) {
        case "log":
          return it.text;
        case "save":
          return it.name ? fill(COPY.save, { name: it.name, left: leftText(it.leftS) }) : fill(COPY.saveUnnamed, { left: leftText(it.leftS) });
        case "today":
          return fill(it.record ? COPY.record : COPY.today, { km: units.compact(it.km) });
        case "country":
          return fill(COPY.country, { country: countryName(it.cc) });
        case "comets":
          return it.n === 1 ? COPY.comet1 : fill(COPY.comets, { n: it.n.toLocaleString("en-GB") });
      }
    });
    // Three of the leg's facts, a different three each day.
    const all = LEG_FACTS[stop] ?? [];
    const day = Math.floor(Date.now() / 86_400_000);
    const facts = all.length ? Array.from({ length: Math.min(FACTS, all.length) }, (_, n) => fill(COPY.fact, { dest: destName, fact: all[(day * FACTS + n) % all.length].fact })) : [];
    // Events first, with a fact after every two.
    const out: string[] = [];
    let f = 0;
    events.forEach((e, n) => {
      out.push(e);
      if (n % 2 === 1 && f < facts.length) out.push(facts[f++]);
    });
    while (f < facts.length) out.push(facts[f++]);
    return out.length ? out : [fill(COPY.empty, { dest: destName })];
  }, [items, stop, destName, units]);

  const line = lines[i % lines.length];

  // A line too wide for the box slides left once it has been read for a moment (not with reduced motion).
  useLayoutEffect(() => {
    const box = boxRef.current;
    const text = textRef.current;
    if (!box || !text || still) return setSlide(0);
    setSlide(Math.max(0, Math.ceil(text.scrollWidth - box.clientWidth)));
  }, [line, still]);

  const showMs = Math.max(NEWS_LINE_MS, slide ? SLIDE_WAIT_MS + (slide / SLIDE_PX_S) * 1000 + 1_500 : 0);
  useEffect(() => {
    if (paused || hidden || lines.length < 2) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % lines.length), showMs);
    return () => window.clearTimeout(t);
  }, [i, paused, hidden, lines.length, showMs]);

  const slideMs = (slide / SLIDE_PX_S) * 1000;
  return (
    <button
      type="button"
      className={`news${paused ? " news--paused" : ""}`}
      aria-label={`${COPY.label}: ${line}. ${paused ? "Paused; tap to carry on" : "Tap to pause"}`}
      aria-pressed={paused}
      onClick={() => setPaused((p) => !p)}
    >
      <span className="news__tag" aria-hidden="true">
        {paused ? "Paused" : COPY.tag}
      </span>
      <span className="news__box" ref={boxRef} aria-hidden="true">
        <span
          key={`${i}-${line}`}
          ref={textRef}
          className={`news__line${slide && !paused ? " news__line--slide" : ""}${slide ? "" : " news__line--fit"}`}
          style={
            slide
              ? ({ "--slide": `-${slide}px`, "--slide-ms": `${Math.round(slideMs)}ms`, "--slide-steps": Math.max(4, Math.round(slide / 4)) } as React.CSSProperties)
              : undefined
          }
        >
          {line}
        </span>
      </span>
    </button>
  );
}
