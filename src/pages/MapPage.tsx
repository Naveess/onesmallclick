import { distCompact } from "../../shared/units";
import { currentUnit, useUnit } from "../game/units";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { branchStopId, legKm, probeFor, stopName, type Stop } from "../../shared/campaign";
import type { TourInfo, TourLeg } from "../../shared/boards";
import { MEDAL_NAMES, SILVER_DAYS, type Medal } from "../../shared/medals";
import { GameShell } from "../components/GameShell";
import { PixelButton } from "../components/PixelButton";
import { PixelIcon } from "../components/PixelIcon";
import { ShareNudge } from "../components/ShareNudge";
import { Sprite } from "../components/Sprite";
import { factCount, firstFact } from "../game/facts";
import { stopArt } from "../game/mapArt";
import { NODE_STOPS, mapModel, type MapModel, type StopState, type StopView } from "../game/mapLayout";
import { PHONE_H, coloursOf, drawRoute, drawSky, solarMap, type Spot } from "../game/solarMap";
import { MEDAL_H, MEDAL_W, medalArt } from "../game/rewardArt";
import { castVote, useGame } from "../game/store";
import { Link } from "../router";
import { probeStill } from "../sprites";
import { usePrefersReducedMotion } from "../theme";
import { useDocumentTitle } from "./useDocumentTitle";
import "./MapPage.css";

/** The legs flown so far (GET /api/tour), fetched again after each arrival. */
function useTour(arrivals: number): TourLeg[] {
  const [legs, setLegs] = useState<TourLeg[]>([]);
  useEffect(() => {
    let alive = true;
    fetch("/api/tour", { credentials: "same-origin" })
      .then((r) => (r.ok ? (r.json() as Promise<TourInfo>) : { legs: [] }))
      .then((t) => alive && setLegs(t.legs))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [arrivals]);
  return legs;
}

/** Only this tour's legs: the ones before the current mission, from the last time the probe left Earth
 * (an /admin reset or the launch reset starts the tour again; older arrivals stay in D1). */
function thisTour(legs: TourLeg[], missionId: number, fromStop: string, orbit: boolean): TourLeg[] {
  const done = legs.filter((l) => l.missionId < missionId || (orbit && l.missionId === missionId));
  if (fromStop === "earth") return done.filter((l) => l.missionId === missionId);
  let start = -1;
  done.forEach((l, i) => {
    if (l.fromStop === "earth") start = i;
  });
  return start < 0 ? done : done.slice(start);
}

/** "1.07M km", "186M km", "1.44B km", or in miles: the player's unit (prompt 108). */
function distance(km: number): string {
  return distCompact(km, currentUnit());
}

const dateOf = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** How far from the stop before, for the card: the branch actually flown when there were two ways in. */
function distanceLine(s: Stop, flownFrom: string | null): string {
  if (s.kind === "start") return "Start of the journey";
  const froms = Array.isArray(s.from) ? s.from : s.from ? [s.from] : [];
  const from = flownFrom && froms.includes(flownFrom) ? flownFrom : froms.length === 1 ? froms[0] : null;
  if (from) {
    const km = legKm(from, s.id);
    return km === null ? `Distance from ${stopName(from)} not charted yet` : `${distance(km)} from ${stopName(from)}`;
  }
  const kms = froms.map((f) => legKm(f, s.id)).filter((k): k is number => k !== null);
  if (kms.length < froms.length || kms.length === 0) return "Distance not charted yet";
  const lo = Math.min(...kms);
  const hi = Math.max(...kms);
  const where = froms.map(stopName).join(" or ");
  return lo === hi ? `${distance(lo)} from ${where}` : `${distance(lo)}–${distance(hi)} from ${where}`;
}

const KICKER: Record<StopState, string> = {
  visited: "VISITED",
  next: "NEXT STOP",
  vote: "CREW VOTE · PICK ONE",
  teaser: "THE ROUTE SPLITS HERE NEXT",
  future: "FUTURE STOP",
  skip: "NOT TAKEN",
};

export function MapPage() {
  useDocumentTitle("Campaign map · OneSmallClick");
  const { probe, player, view } = useGame();
  useUnit(); // re-render when the unit changes
  const legs = thisTour(useTour(probe.lastArrival?.missionId ?? 0), probe.missionId, probe.fromStop, probe.arrivedAt !== null);
  const [selected, setSelected] = useState<string | null>(null);
  const [techOpen, setTechOpen] = useState(false);

  const voteStops = probe.vote.kind === "branch" ? probe.vote.options.map((o) => branchStopId(o.id) ?? "") : [];
  const model = useMemo(
    () => mapModel(legs, { stop: probe.stop, fromStop: probe.fromStop, progress: view.progress, orbit: view.orbit, voteStops }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [legs, probe.stop, probe.fromStop, Math.round(view.progress * 400), view.orbit, voteStops.join()],
  );
  const flyingProbe = probeFor(probe.stop, probe.fromStop);
  const legDay = Math.max(1, view.missionDay);
  const pct = Math.min(99, Math.floor(view.progress * 100));

  // Crew tech: every planet tech unlocked by an arrival, at its medal.
  const tech = [...model.stops.values()].filter((v) => v.state === "visited" && v.stop.tech && v.medal);

  const subline = view.orbit
    ? `In orbit at ${view.destName}${probe.vote.kind === "branch" ? " · crew vote open" : ""}`
    : `Day ${legDay} to ${view.destName} · ${pct}%`;

  const close = () => {
    setSelected(null);
    setTechOpen(false);
  };
  // Desktop's details bar always shows a stop: the one picked, or where the crew is headed (or voting).
  const shown = selected ?? voteStops.find((id) => model.stops.has(id)) ?? probe.stop;
  const card = (id: string, bar: boolean) => (
    <StopCard
      bar={bar}
      v={model.stops.get(id)!}
      legDay={legDay}
      pct={id === probe.stop && !view.orbit ? pct : null}
      probe={id === probe.stop ? flyingProbe : undefined}
      fact={id === "mars" && probe.stop === "mars" ? (view.fact?.fact ?? null) : null}
      vote={
        voteStops.includes(id)
          ? {
              index: voteStops.indexOf(id),
              pct: view.voteTotal ? Math.round((probe.vote.options[voteStops.indexOf(id)].votes / view.voteTotal) * 100) : 0,
              mine: player.voteChoice,
              busy: player.voting,
            }
          : null
      }
      onClose={close}
      onStep={(by) => {
        const ids = NODE_STOPS.map((s) => s.id);
        setSelected(ids[(ids.indexOf(id) + by + ids.length) % ids.length]);
      }}
    />
  );

  return (
    <GameShell tab="map">
      {({ wide }) => (
        <main className={wide ? "map map--wide" : "map"} aria-labelledby="map-title">
          <Stage
            wide={wide}
            model={model}
            selected={wide ? shown : selected}
            onPick={(id) => {
              setTechOpen(false);
              setSelected((s) => (s === id && !wide ? null : id));
            }}
            probeSrc={probeStill(flyingProbe?.id ?? "pathfinder")}
            probeLabel={`${flyingProbe?.name ?? "Probe OSC-1"}, ${view.orbit ? `in orbit at ${view.destName}` : `${pct}% of the way to ${view.destName}`}`}
            voteShare={(id) => {
              const i = voteStops.indexOf(id);
              const total = view.voteTotal;
              return i < 0 || total === 0 ? 0 : Math.round((probe.vote.options[i].votes / total) * 100);
            }}
          >
            <header className="map__head">
              <div className="map__titles">
                <h1 id="map-title" className="map__title">
                  Campaign map
                </h1>
                <p className="map__sub num">{subline}</p>
              </div>
              <div className="map__actions">
                <ShareNudge
                  moment="map"
                  detail={String(pct)}
                  fill={{ pct, dest: view.destName }}
                  alt={view.orbit}
                  label={wide ? "Share the map" : "Share"}
                  title="Share the map"
                  block={false}
                />
                <PixelButton
                  variant="outline"
                  className="map__tech-btn"
                  aria-haspopup="dialog"
                  aria-expanded={techOpen}
                  onClick={() => {
                    setSelected(null);
                    setTechOpen((o) => !o);
                  }}
                  icon={<PixelIcon name="bolt" size={18} tone="blue" />}
                >
                  Crew tech · {tech.length}
                </PixelButton>
              </div>
            </header>
            {techOpen && <CrewTech wide={wide} tech={tech} onClose={close} />}
          </Stage>
          {wide ? card(shown, true) : selected && model.stops.get(selected) && card(selected, false)}
        </main>
      )}
    </GameShell>
  );
}

interface StageProps {
  wide: boolean;
  model: MapModel;
  selected: string | null;
  onPick: (id: string) => void;
  probeSrc: { src: string; width: number; height: number };
  probeLabel: string;
  voteShare: (id: string) => number;
  /** The title, the buttons and the Crew tech panel, over the chart. */
  children: ReactNode;
}

/** The desktop details bar's height at the normal text size (MapPage.css), kept free under the chart. */
const BAR_H = 144;
const MIN_WIDE_H = 480;

/** The solar system, edge to edge: on desktop it fills the window above the details bar, on phones it scrolls with the page. */
function Stage({ wide, model, selected, onPick, probeSrc, probeLabel, voteShare, children }: StageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const route = useRef<HTMLCanvasElement>(null);
  const live = useRef<HTMLCanvasElement>(null);
  const reduceMotion = usePrefersReducedMotion();
  const [size, setSize] = useState({ w: 0, h: 0, bleed: 0, ts: 1 });

  // The window's width (without its scrollbar) and the height left under the header.
  useLayoutEffect(() => {
    const measure = () => {
      const el = stage.current;
      const parent = el?.parentElement;
      if (!el || !parent) return;
      const w = document.documentElement.clientWidth;
      const ts = parseFloat(getComputedStyle(el).getPropertyValue("--ts")) || 1;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const h = wide ? Math.max(MIN_WIDE_H, Math.round(window.innerHeight - top - BAR_H * ts)) : PHONE_H;
      const bleed = parent.getBoundingClientRect().left;
      setSize((s) => (s.w === w && s.h === h && s.bleed === bleed && s.ts === ts ? s : { w, h, bleed, ts }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [wide]);

  const map = useMemo(() => (size.w ? solarMap(model, size.w, size.h, !wide, size.ts) : null), [model, size.w, size.h, size.ts, wide]);

  useEffect(() => {
    if (map && sky.current && stage.current) drawSky(sky.current, map, coloursOf(stage.current));
  }, [map?.w, map?.h, wide]); // eslint-disable-line react-hooks/exhaustive-deps

  // The leg being flown (or the open vote) has dashes that run towards the stop, one art pixel at a time.
  useEffect(() => {
    if (!map || !route.current || !live.current || !stage.current) return;
    const colour = coloursOf(stage.current);
    drawRoute(route.current, map, model, colour, false);
    drawRoute(live.current, map, model, colour, true);
    if (reduceMotion) return;
    let phase = 0;
    const id = setInterval(() => {
      if (document.hidden || !live.current) return;
      phase = (phase + 2) % 16;
      drawRoute(live.current, map, model, colour, true, phase);
    }, 160);
    return () => clearInterval(id);
  }, [map, model, reduceMotion]);

  // Phones: once the crew is past the first screen, open the page at the probe.
  const opened = useRef(false);
  useEffect(() => {
    if (!map || wide || opened.current || !stage.current) return;
    opened.current = true;
    const y = stage.current.getBoundingClientRect().top + window.scrollY + map.probe.y;
    if (y > window.innerHeight * 0.6) window.scrollTo(0, y - window.innerHeight * 0.45);
  }, [map, wide]);

  return (
    <div
      ref={stage}
      className="map__stage"
      style={{ width: size.w || undefined, height: size.h || undefined, marginLeft: -size.bleed }}
    >
      <canvas ref={sky} className="map__canvas" aria-hidden="true" />
      <span className="map__glow" aria-hidden="true" />
      <span className="map__comet" aria-hidden="true" />
      <canvas ref={route} className="map__canvas" aria-hidden="true" />
      <canvas ref={live} className="map__canvas" aria-hidden="true" />
      {children}
      {map &&
        NODE_STOPS.map((s) => {
          const v = model.stops.get(s.id)!;
          return (
            <StopNode key={s.id} v={v} spot={map.spots.get(s.id)!} on={selected === s.id} pct={v.state === "vote" ? voteShare(s.id) : null} onPick={onPick} />
          );
        })}
      {map && (
        <div className="map__probe" style={{ left: map.probe.x, top: map.probe.y }} role="img" aria-label={probeLabel}>
          <img className="map__ring" src="/sprites/probe-ring.png" alt="" width={54} height={54} />
          <img
            className="map__probe-art"
            src={probeSrc.src}
            alt=""
            width={probeSrc.width}
            height={probeSrc.height}
            style={{ left: -probeSrc.width / 2, top: -probeSrc.height / 2 }}
          />
        </div>
      )}
    </div>
  );
}

function StopNode({ v, spot, on, pct, onPick }: { v: StopView; spot: Spot; on: boolean; pct: number | null; onPick: (id: string) => void }) {
  const art = stopArt(v.stop.id);
  const line = v.state === "next" ? "Next stop" : v.state === "vote" ? `Vote · ${pct ?? 0}%` : v.state === "skip" ? "Not taken" : v.state === "teaser" ? "Vote on arrival" : "";
  return (
    <button
      type="button"
      className={["map__node", `map__node--${v.state}`, on && "map__node--on"].filter(Boolean).join(" ")}
      style={{ left: spot.x, top: spot.y, "--art-w": `${spot.w}px`, "--art-h": `${spot.h}px` } as CSSProperties}
      onClick={() => onPick(v.stop.id)}
      aria-label={`${v.stop.name}, ${KICKER[v.state].toLowerCase()}`}
      aria-pressed={on}
    >
      <span className="map__art">
        {art.kind === "sheet" ? (
          <Sprite sprite={art.sheet} scale={spot.scale} />
        ) : (
          <img src={art.kind === "still" ? art.still.src : art.src} alt="" width={spot.w} height={spot.h} />
        )}
      </span>
      <span className="map__chip">
        <span className="map__name">{v.stop.name}</span>
        {v.state === "visited" && v.leg && (
          <span className="map__date num">
            {dateOf(v.leg.arrivedAt)}
            {v.medal && <img src={medalArt(v.medal)} alt={`${MEDAL_NAMES[v.medal]} medal`} width={MEDAL_W} height={MEDAL_H} />}
          </span>
        )}
        {line && <span className="map__line">{line}</span>}
      </span>
    </button>
  );
}

interface CardProps {
  /** Desktop: the bar along the bottom, always there. Phones: a card over the chart, with a Close button. */
  bar: boolean;
  v: StopView;
  legDay: number;
  /** How far along the leg to this stop the crew is, when it's the one being flown. */
  pct: number | null;
  /** The probe flying there now, when it's the leg's destination. */
  probe: ReturnType<typeof probeFor>;
  /** Today's Destination file fact, when this is the leg's destination. */
  fact: string | null;
  vote: { index: number; pct: number; mine: number | null; busy: boolean } | null;
  onClose: () => void;
  /** To the stop before or after this one. */
  onStep: (by: 1 | -1) => void;
}

function StopCard({ bar, v, legDay, pct, probe: flying, fact, vote, onClose, onStep }: CardProps) {
  const s = v.stop;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!bar) ref.current?.focus();
  }, [s.id, bar]);
  const flownFrom = v.leg?.fromStop ?? null;
  const probe = s.kind === "start" ? null : flying ? flying : s.probe ? probeFor(s.id, "") : flownFrom ? probeFor(s.id, flownFrom) : null;
  const probeLine = s.kind === "start" ? "Where every tap starts" : (probe?.name ?? "Chosen by the crew vote before this stop");
  const kicker =
    v.state === "visited" && v.leg ? `VISITED · ${dateOf(v.leg.arrivedAt)}` : v.state === "next" ? `NEXT STOP · DAY ${legDay}` : KICKER[v.state];
  const medal: Medal | null = v.state === "visited" ? v.medal : null;
  const techLabel = v.state === "visited" ? "PLANET TECH UNLOCKED" : v.state === "skip" ? "PLANET TECH · MISSED" : "PLANET TECH · TEASER";
  const techFx = s.tech ? (medal ? `${s.tech[medal]} (${MEDAL_NAMES[medal]})` : `${s.tech.gold} with Gold`) : "";
  // A stop with its Destination file (E3: Mars, Ceres, Vesta) shows its first fact and links all of them.
  const facts = factCount(s.id);
  const text = fact ?? (facts > 0 ? firstFact(s.id) : (s.fact?.text ?? null));
  const hasPage = facts > 0;
  const voteName = vote && vote.mine !== null && vote.mine !== vote.index ? "You voted for the other branch" : null;

  return (
    <section
      ref={ref}
      tabIndex={bar ? undefined : -1}
      className={bar ? "map__card map__card--bar" : "map__card"}
      aria-labelledby="map-card-title"
      aria-live={bar ? "polite" : undefined}
    >
      <div className="map__card-top">
        <div>
          <p className={`map__card-kicker map__card-kicker--${v.state}`}>{kicker}</p>
          <h2 id="map-card-title" className="map__card-title">
            {s.name}
          </h2>
        </div>
        {bar ? (
          <div className="map__steps">
            <button type="button" className="map__close" onClick={() => onStep(-1)} aria-label="The stop before">
              ‹
            </button>
            <button type="button" className="map__close" onClick={() => onStep(1)} aria-label="The next stop along">
              ›
            </button>
          </div>
        ) : (
          <button type="button" className="map__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        )}
      </div>
      {pct !== null && (
        <div className="map__way" role="progressbar" aria-label={`The way to ${s.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <span style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className="map__card-probe">
        <span className="map__probe-box">
          {probe ? (
            (() => {
              const st = probeStill(probe.id);
              return <img src={st.src} alt="" width={st.width} height={st.height} />;
            })()
          ) : s.kind === "start" ? (
            <img src={probeStill("pathfinder").src} alt="" width={64} height={40} />
          ) : (
            <span className="map__probe-unknown">?</span>
          )}
        </span>
        <div>
          <p className="map__card-label">PROBE</p>
          <p className="map__card-probe-name">{probeLine}</p>
          <p className="map__card-dist num">{distanceLine(s, flownFrom)}</p>
        </div>
      </div>
      {text && (
        <div className="map__card-fact">
          <p className="map__card-label">{fact ? "TODAY'S FACT" : v.state === "visited" || v.state === "next" ? "FACT" : "FACT · TEASER"}</p>
          <p className="map__card-fact-text">
            <PixelIcon name="star" size={9} tone="orange" />
            {text}
          </p>
          {hasPage && (
            <Link href={`/destinations/${s.id}`} className="map__card-more">
              All {facts} {s.name} facts, with sources
            </Link>
          )}
        </div>
      )}
      <div className="map__card-extra">
        {medal && v.day !== null && (
          <p className={`map__card-medal map__card-medal--${medal} num`}>
            <img src={medalArt(medal)} alt="" width={MEDAL_W} height={MEDAL_H} />
            {MEDAL_NAMES[medal].toUpperCase()} · arrived on day {v.day} of {SILVER_DAYS}
          </p>
        )}
        {v.leg?.helped && <p className="map__card-stamp">YOUR STAMP · you pushed on this leg</p>}
        {s.tech && (
          <div className={v.state === "visited" ? "map__card-tech map__card-tech--on" : "map__card-tech"}>
            <PixelIcon name="bolt" size={18} tone={v.state === "visited" ? "blue" : "muted"} />
            <div>
              <p className="map__card-label">{techLabel}</p>
              <p className="map__card-tech-name">
                {s.tech.name} · <span>{techFx}</span>
              </p>
            </div>
          </div>
        )}
        {vote && (
          <div className="map__card-vote">
            <PixelButton
              variant="outline"
              block
              className="map__vote"
              disabled={vote.busy || (vote.mine !== null && vote.mine !== vote.index)}
              onClick={() => void castVote(vote.index)}
            >
              {vote.mine === vote.index ? "Your vote ✓" : (voteName ?? `Vote ${s.name}`)}
            </PixelButton>
            <span className="map__card-pct num">{vote.pct}%</span>
          </div>
        )}
      </div>
    </section>
  );
}

function CrewTech({ wide, tech, onClose }: { wide: boolean; tech: StopView[]; onClose: () => void }) {
  return (
    <section className={wide ? "map__card map__card--wide" : "map__card"} aria-labelledby="map-tech-title">
      <div className="map__card-top">
        <div>
          <p className="map__card-kicker map__card-kicker--visited">CREW TECH · FOR EVERYONE</p>
          <h2 id="map-tech-title" className="map__card-title">
            Unlocked so far
          </h2>
        </div>
        <button type="button" className="map__close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      {tech.length === 0 && <p className="map__card-note">Nothing yet. The first arrives with the crew at Mars.</p>}
      {tech.map((t) => (
        <div key={t.stop.id} className="map__tech-row">
          <img src={medalArt(t.medal!)} alt={`${MEDAL_NAMES[t.medal!]} medal`} width={MEDAL_W * 2} height={MEDAL_H * 2} />
          <div>
            <p className="map__tech-row-name">{t.stop.tech!.name}</p>
            <p className="map__card-note">
              {t.stop.name} · {MEDAL_NAMES[t.medal!]}
            </p>
          </div>
          <span className="map__tech-row-fx num">{t.stop.tech![t.medal!]}</span>
        </div>
      ))}
      <p className="map__card-note">Every stop adds one. Arrive faster for a stronger version.</p>
    </section>
  );
}

