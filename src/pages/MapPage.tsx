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
import { ProbeArt, nozzleOf, probeHeight } from "../components/ProbeArt";
import { Sprite } from "../components/Sprite";
import { factCount, firstFact } from "../game/facts";
import { stopArt } from "../game/mapArt";
import { COOL_MS, TICK_MS, beltRocks, drawAir, drawFresh, drawSpark, drawWay, lastSeen, saveSeen, sparkStep, sparksFor, wayMs, wayTo, type Spark } from "../game/mapMotion";
import { NODE_STOPS, mapModel, type MapModel, type StopState, type StopView } from "../game/mapLayout";
import { PHONE_H, coloursOf, drawRoute, drawSky, solarMap, start, type Spot } from "../game/solarMap";
import { MEDAL_H, MEDAL_W, medalArt } from "../game/rewardArt";
import { castVote, useGame, type CrewPulse } from "../game/store";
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

/** A flight shorter than this (of the leg) isn't worth the wait. */
const MIN_FLIGHT = 0.01;
const FLIGHT_WAIT_MS = 400;
const FLIGHT_MS = 1_300;
/** Opened offline: show the last known place after this, without a flight. */
const GIVE_UP_MS = 2_500;

interface Flight {
  /** How far along the leg to draw the probe now, 0..1. */
  t: number;
  /** Where it was when this browser last looked. */
  from: number;
  phase: "wait" | "fly" | "done";
  /** It flew this time, so the ring closes in on it at the end. */
  flew: boolean;
}

/** The map opens where you last saw the probe and flies it to where it is now, once each time it's opened. */
function useFlight(leg: string, progress: number, orbit: boolean, live: boolean, still: boolean): Flight {
  const [from] = useState(() => (still ? progress : lastSeen(leg)));
  const [flight, setFlight] = useState<Flight>(() => ({ t: from, from, phase: still || orbit ? "done" : "wait", flew: false }));
  const target = useRef(progress);
  const at = useRef(leg);
  useEffect(() => {
    target.current = progress;
  }, [progress]);

  useEffect(() => {
    if (flight.phase === "done") return;
    if (still) {
      setFlight((f) => ({ ...f, phase: "done" }));
      return;
    }
    if (!live) {
      const id = setTimeout(() => setFlight((f) => ({ ...f, phase: "done" })), GIVE_UP_MS);
      return () => clearTimeout(id);
    }
    // What the page opened with may have been another leg (an old copy): then it's this leg from its start.
    const begin = at.current === leg ? from : lastSeen(leg);
    if (orbit || target.current - begin < MIN_FLIGHT) {
      setFlight((f) => ({ ...f, phase: "done" }));
      return;
    }
    const takeoff = performance.now() + FLIGHT_WAIT_MS;
    const id = setInterval(() => {
      const u = (performance.now() - takeoff) / FLIGHT_MS;
      if (u < 0) return;
      if (u >= 1) clearInterval(id);
      const eased = 1 - (1 - Math.min(1, u)) ** 3;
      setFlight({ t: begin + (target.current - begin) * eased, from: begin, phase: u >= 1 ? "done" : "fly", flew: true });
    }, TICK_MS);
    return () => clearInterval(id);
  }, [live, still, orbit, leg]); // eslint-disable-line react-hooks/exhaustive-deps

  // Remember the place only once it's been shown: leaving mid-flight flies it again.
  const seen = Math.round(progress * 1000) / 1000;
  useEffect(() => {
    if (flight.phase === "done" && live) saveSeen(leg, seen);
  }, [flight.phase, live, leg, seen]);

  if (flight.phase === "done") return { ...flight, t: progress };
  return { ...flight, t: Math.min(flight.t, progress) };
}

export function MapPage() {
  useDocumentTitle("Campaign map · OneSmallClick");
  const { probe, player, view, connection, crewPulse } = useGame();
  const reduceMotion = usePrefersReducedMotion();
  useUnit(); // re-render when the unit changes
  const legs = thisTour(useTour(probe.lastArrival?.missionId ?? 0), probe.missionId, probe.fromStop, probe.arrivedAt !== null);
  const [selected, setSelected] = useState<string | null>(null);
  const [techOpen, setTechOpen] = useState(false);

  const voteStops = probe.vote.kind === "branch" ? probe.vote.options.map((o) => branchStopId(o.id) ?? "") : [];
  const flight = useFlight(`${probe.missionId}:${probe.stop}`, view.progress, view.orbit, connection === "live", reduceMotion);
  const model = useMemo(
    () => mapModel(legs, { stop: probe.stop, fromStop: probe.fromStop, progress: flight.t, orbit: view.orbit, voteStops }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [legs, probe.stop, probe.fromStop, Math.round(flight.t * 400), view.orbit, voteStops.join()],
  );
  const flyingProbe = probeFor(probe.stop, probe.fromStop);
  const legDay = Math.max(1, view.missionDay);
  const pct = Math.min(99, Math.floor(view.progress * 100));
  const shownPct = Math.min(99, Math.floor(flight.t * 100)); // counts up with the flight
  // Why the probe isn't moving, in the flight view's words.
  const waiting = probe.maintenance ? "Paused" : view.orbit ? null : view.safe ? "Safe mode" : view.paused ? "Probe idle" : null;

  // Crew tech: every planet tech unlocked by an arrival, at its medal.
  const tech = [...model.stops.values()].filter((v) => v.state === "visited" && v.stop.tech && v.medal);

  const subline = view.orbit
    ? `In orbit at ${view.destName}${probe.vote.kind === "branch" ? " · crew vote open" : ""}`
    : `Day ${legDay} to ${view.destName} · ${shownPct}%`;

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
      pct={id === probe.stop && !view.orbit ? shownPct : null}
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
            picked={selected}
            flight={flight}
            pulse={crewPulse}
            waiting={waiting}
            onPick={(id) => {
              setTechOpen(false);
              setSelected((s) => (s === id && !wide ? null : id));
            }}
            probeId={flyingProbe?.id ?? "pathfinder"}
            probeLabel={`${flyingProbe?.name ?? "Probe OSC-1"}, ${view.orbit ? `in orbit at ${view.destName}` : `${pct}% of the way to ${view.destName}`}${waiting ? `. ${waiting}` : ""}`}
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
  /** The stop the player picked, if any: the way there lights up. */
  picked: string | null;
  onPick: (id: string) => void;
  flight: Flight;
  /** Other players' km just landed. */
  pulse: CrewPulse | null;
  /** Why the probe isn't moving, or null while it is. */
  waiting: string | null;
  probeId: string;
  probeLabel: string;
  voteShare: (id: string) => number;
  /** The title, the buttons and the Crew tech panel, over the chart. */
  children: ReactNode;
}

/** The desktop details bar's height at the normal text size (MapPage.css), kept free under the chart. */
const BAR_H = 144;
const MIN_WIDE_H = 480;
/** The engine kick: the flame sheet's 27×14 frames at 2×. */
const KICK_W = 54;
const KICK_H = 28;

/** The solar system, edge to edge: on desktop it fills the window above the details bar, on phones it scrolls with the page. */
function Stage({ wide, model, selected, picked, onPick, flight, pulse, waiting, probeId, probeLabel, voteShare, children }: StageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const route = useRef<HTMLCanvasElement>(null);
  const live = useRef<HTMLCanvasElement>(null);
  const air = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const probe = useRef<HTMLDivElement>(null);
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

  const rocks = useMemo(() => (map && stage.current ? beltRocks(map, coloursOf(stage.current)) : []), [map?.w, map?.h, wide]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (map && sky.current && stage.current) drawSky(sky.current, map, coloursOf(stage.current));
  }, [map?.w, map?.h, wide]); // eslint-disable-line react-hooks/exhaustive-deps

  // What the clock below draws from: one clock for the whole chart, so nothing restarts when the probe moves on.
  const still = waiting !== null;
  const now = useRef({ map, model, rocks, flight, still, picked });
  const motion = useRef({ tick: 0, phase: 0, sparks: [] as Spark[], queued: 0, kick: 0, landedAt: 0, pickedAt: 0, painted: false });

  /** Everything over the route: the way to the picked stop, the fresh stretch and the sparks. True while it's moving. */
  const paint = useRef((t: number): boolean => {
    const { map, model, flight, picked } = now.current;
    const m = motion.current;
    const g = map && fx.current && start(fx.current, map);
    if (!map || !g || !stage.current) return false;
    const colour = coloursOf(stage.current);
    let moving = false;
    if (picked) {
      const way = wayTo(map, model, picked);
      const ms = wayMs(way);
      const u = m.pickedAt && ms ? Math.min(1, (t - m.pickedAt) / ms) : 1;
      drawWay(g, map, model, colour, way, way.length * (1 - (1 - u) ** 2));
      moving = u < 1;
    }
    const cool = flight.phase === "fly" ? 0 : m.landedAt ? (t - m.landedAt) / COOL_MS : 1;
    if (cool < 1 && !model.orbit) {
      drawFresh(g, map, model, colour, flight.from, cool);
      moving = true;
    }
    for (const spark of m.sparks) drawSpark(g, map, model, colour, spark);
    return moving || m.sparks.length > 0;
  });

  useEffect(() => {
    now.current = { map, model, rocks, flight, still, picked };
    if (!map || !route.current || !live.current || !stage.current) return;
    const colour = coloursOf(stage.current);
    drawRoute(route.current, map, model, colour, false);
    drawRoute(live.current, map, model, colour, true, motion.current.phase);
    paint.current(performance.now());
  }, [map, model]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    now.current = { map, model, rocks, flight, still, picked };
  });

  // D: a pick sends the light on its way (or, with reduced motion, is simply lit).
  useEffect(() => {
    motion.current.pickedAt = picked && !reduceMotion ? performance.now() : 0;
    motion.current.painted = true;
    paint.current(performance.now());
  }, [picked, reduceMotion]);

  // Phones: the card covers the bottom of the screen, so bring the picked stop (and its name) up clear of it.
  useEffect(() => {
    if (wide || !picked) return;
    const card = document.querySelector(".map__card")?.getBoundingClientRect();
    const node = stage.current?.querySelector(".map__node--on");
    const chip = node?.querySelector(".map__chip")?.getBoundingClientRect();
    if (!card || !node || !chip) return;
    const over = Math.min(chip.bottom + 12 - card.top, node.getBoundingClientRect().top - 16);
    if (over > 0) window.scrollBy({ top: over, behavior: reduceMotion ? "auto" : "smooth" });
  }, [picked, wide, reduceMotion]);

  // A: the probe has just arrived where it is now.
  const flew = useRef(false);
  useEffect(() => {
    if (flight.phase === "fly") flew.current = true;
    else if (flight.phase === "done" && flew.current) {
      flew.current = false;
      motion.current.landedAt = performance.now();
      motion.current.painted = true;
    }
  }, [flight.phase]);

  // B: each crew pulse sends its sparks (not the one that was already there when the map opened).
  const lastPulse = useRef(pulse?.n ?? 0);
  useEffect(() => {
    if (!pulse || pulse.n === lastPulse.current) return;
    lastPulse.current = pulse.n;
    if (!reduceMotion && flight.phase === "done" && !still && !model.orbit && !document.hidden) motion.current.queued = sparksFor(pulse.km);
  }, [pulse]); // eslint-disable-line react-hooks/exhaustive-deps

  // C, with reduced motion: the belts, still.
  useEffect(() => {
    if (map && air.current && stage.current && reduceMotion) drawAir(air.current, map, rocks, coloursOf(stage.current), 0, false);
  }, [map, rocks, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => {
      const { map, model, rocks, flight, still } = now.current;
      if (document.hidden || !map || !stage.current) return;
      const m = motion.current;
      const t = performance.now();
      const colour = coloursOf(stage.current);
      const even = m.tick++ % 2 === 0;
      // The leg being flown (or the open vote) has dashes that run towards the stop, one art pixel at a time.
      if (even && !still && live.current) {
        m.phase = (m.phase + 2) % 16;
        drawRoute(live.current, map, model, colour, true, m.phase);
      }
      // The sky is slow, so it's drawn four times a second, and only the part on screen.
      if (m.tick % 3 === 0 && air.current) {
        const top = -stage.current.getBoundingClientRect().top;
        drawAir(air.current, map, rocks, colour, t / 1000, true, [top, top + window.innerHeight]);
      }

      if (still || model.orbit) {
        m.sparks = [];
        m.queued = 0;
      }
      if (m.queued > 0 && even) {
        m.queued -= 1;
        m.sparks.push({ t: 0 });
      }
      const step = sparkStep(map, model);
      for (const spark of m.sparks) spark.t += step;
      const flying = m.sparks.filter((s) => s.t < map.flown);
      if (flying.length < m.sparks.length) m.kick = 5; // one got there: the engine kicks
      m.sparks = flying;
      probe.current?.toggleAttribute("data-kick", flight.phase === "fly" || m.kick > 0);
      m.kick = Math.max(0, m.kick - 1);

      // Nothing moving: the last picture stays as it is.
      if (m.painted || m.sparks.length > 0 || flight.phase === "fly") m.painted = paint.current(t) || m.sparks.length > 0;
    }, TICK_MS);
    return () => clearInterval(id);
  }, [reduceMotion]);

  // Phones: once the crew is past the first screen, open the page at the probe.
  const opened = useRef(false);
  useEffect(() => {
    if (!map || wide || opened.current || !stage.current) return;
    opened.current = true;
    const y = stage.current.getBoundingClientRect().top + window.scrollY + map.probe.y;
    if (y > window.innerHeight * 0.6) window.scrollTo(0, y - window.innerHeight * 0.45);
  }, [map, wide]);

  const nozzle = nozzleOf(probeId);
  return (
    <div
      ref={stage}
      className="map__stage"
      style={{ width: size.w || undefined, height: size.h || undefined, marginLeft: -size.bleed }}
    >
      <canvas ref={sky} className="map__canvas" aria-hidden="true" />
      <span className="map__glow" aria-hidden="true" />
      <span className="map__comet" aria-hidden="true" />
      <canvas ref={air} className="map__canvas" aria-hidden="true" />
      <canvas ref={route} className="map__canvas" aria-hidden="true" />
      <canvas ref={live} className="map__canvas" aria-hidden="true" />
      <canvas ref={fx} className="map__canvas" aria-hidden="true" />
      {children}
      {map &&
        NODE_STOPS.map((s) => {
          const v = model.stops.get(s.id)!;
          return (
            <StopNode key={s.id} v={v} spot={map.spots.get(s.id)!} on={selected === s.id} lockMs={picked === s.id ? (reduceMotion ? 0 : wayMs(wayTo(map, model, s.id))) : null} pct={v.state === "vote" ? voteShare(s.id) : null} onPick={onPick} />
          );
        })}
      {map && (
        <div
          ref={probe}
          className={["map__probe", still && "map__probe--still", flight.phase === "done" && flight.flew && !model.orbit && "map__probe--landed"]
            .filter(Boolean)
            .join(" ")}
          style={{ left: map.probe.x, top: map.probe.y }}
          role="img"
          aria-label={probeLabel}
        >
          <img className="map__ring" src="/sprites/probe-ring.png" alt="" width={54} height={54} />
          <span
            className="map__kick"
            style={wide ? { left: nozzle[0] - 32 - KICK_W, top: nozzle[1] - probeHeight(probeId) / 2 - KICK_H / 2 } : { left: -KICK_W / 2, top: -KICK_W + 1 }}
          >
            <img src="/sprites/flight/flame-sheet.png" alt="" width={KICK_W * 4} height={KICK_H} />
          </span>
          <span className="map__probe-art" style={{ left: -32, top: -probeHeight(probeId) / 2 }}>
            {/* Phones fly down the page, across the way the probe's own flame points, so there it only kicks. */}
            <ProbeArt id={probeId} engine={wide && !still && !model.orbit} bob={false} paint={null} />
          </span>
          {waiting && flight.phase === "done" && <span className="map__waiting">{waiting}</span>}
        </div>
      )}
    </div>
  );
}

interface NodeProps {
  v: StopView;
  spot: Spot;
  on: boolean;
  /** Picked by the player: when the light gets here, ms after the pick, and the brackets close. Null for the rest. */
  lockMs: number | null;
  pct: number | null;
  onPick: (id: string) => void;
}

function StopNode({ v, spot, on, lockMs, pct, onPick }: NodeProps) {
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
      {lockMs !== null && (
        <span className="map__lock" style={{ animationDelay: `${lockMs}ms` }} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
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

