// The campaign map as a solar system (prompt 344, map B): where every stop sits, the curved route between them,
// and the art drawn in code (the Sun, the orbits, the two belts, the route). One layout for both shapes:
// desktop runs left to right with the Sun on the left, phones run top to bottom with the Sun at the top.

import { stopArt } from "./mapArt";
import { EDGES, LAST_ROW, NODE_STOPS, PLACES, type MapModel, type PathState } from "./mapLayout";

export interface Point {
  x: number;
  y: number;
}

export interface Spot extends Point {
  id: string;
  /** The art's whole-number scale. */
  scale: 1 | 2;
  /** The art's size on the chart, px. */
  w: number;
  h: number;
}

export interface SolarMap {
  w: number;
  h: number;
  /** Top to bottom (phones). */
  vertical: boolean;
  spots: Map<string, Spot>;
  /** The Sun's centre, and each row's orbit around it. */
  sun: Point & { r: number };
  orbits: number[];
  probe: Point;
  /** How much of the leg is drawn as flown, 0..1. */
  flown: number;
}

const FAR = 260; // how far off the edge the Sun's centre sits
const PHONE_ROW = 168;
/** Small worlds stay small when there's only room for the moons at 1×. */
const SMALL = new Set(["ceres", "enceladus"]);

/** Where a single stop sits across the chart (0 to 1), by row: a gentle weave, so the route is never a straight line. */
const WEAVE_WIDE = [0.66, 0.51, 0, 0.56, 0, 0.47, 0, 0.56, 0, 0.47, 0, 0.55];
const WEAVE_TIGHT = [0.66, 0.54, 0, 0.56, 0, 0.5, 0, 0.56, 0, 0.5, 0, 0.55];
const WEAVE_PHONE = [0.46, 0.56, 0, 0.46, 0, 0.54, 0, 0.46, 0, 0.54, 0, 0.5];

/** The leg being flown gets more room than the rest, so there's a journey to watch. */
const LIVE_LEG = 2.1;
const FIRST = 150;
const PHONE_FIRST = 168;

/** The phone chart's height: it scrolls with the page. */
export const PHONE_H = PHONE_FIRST + (LAST_ROW - 2 + LIVE_LEG) * PHONE_ROW + 110;

/** `ts` is the player's text size (1 to 1.25): the name chips grow with it. */
export function solarMap(model: MapModel, w: number, h: number, vertical: boolean, ts = 1): SolarMap {
  const len = vertical ? h : w; // along the journey
  const across = vertical ? w : h;
  const chip = 34 * ts;
  const rows = LAST_ROW - 1; // the last row is interstellar space, which has no stop of its own
  const step = vertical ? PHONE_ROW : (len - FIRST - 78) / (rows - 1 + LIVE_LEG);
  const roomy = !vertical && w >= 1400 && h >= 500;
  // The live leg ends at the next stop's row; in orbit, it's the one the crew is voting on.
  const liveRow = Math.min(rows, PLACES.get(model.dest)!.row + (model.orbit ? 1 : 0));
  const orbits: number[] = [];
  for (let row = 0; row <= rows; row++) orbits.push((vertical ? PHONE_FIRST : FIRST) + (row + (row >= liveRow ? LIVE_LEG - 1 : 0)) * step + FAR);

  const spots = new Map<string, Spot>();
  for (const s of NODE_STOPS) {
    const place = PLACES.get(s.id)!;
    const art = stopArt(s.id);
    const [aw, ah] =
      art.kind === "sheet" ? [art.sheet.frameWidth, art.sheet.frameHeight] : art.kind === "still" ? [art.still.width, art.still.height] : [art.w, art.h];
    const scale = Math.max(aw, ah * 0.9) * 2 <= (roomy ? 116 : vertical ? 112 : 80) && (roomy || vertical || !SMALL.has(s.id)) ? 2 : 1;
    let c: number;
    if (place.side === 0) c = across * (vertical ? WEAVE_PHONE : roomy ? WEAVE_WIDE : WEAVE_TIGHT)[place.row];
    else if (vertical) c = across / 2 + place.side * across * 0.26;
    else c = place.side < 0 ? (roomy ? 146 : 120 + 40 * (ts - 1)) : across - chip - (roomy ? 78 : 52);
    // On its orbit: the circle around the Sun, so stops far from the middle sit a little nearer.
    const off = c - across / 2;
    const m = Math.sqrt(Math.max(0, orbits[place.row] ** 2 - off * off)) - FAR;
    spots.set(s.id, {
      id: s.id,
      x: Math.round(vertical ? c : m),
      y: Math.round(vertical ? m : c),
      scale,
      w: aw * scale,
      h: ah * scale,
    });
  }

  const map: SolarMap = {
    w,
    h,
    vertical,
    spots,
    sun: vertical ? { x: w / 2, y: -FAR, r: 325 } : { x: -FAR, y: h / 2, r: 335 },
    orbits,
    probe: { x: 0, y: 0 },
    flown: 0,
  };
  const { from, to } = model.probe;
  if (model.orbit) {
    const at = spots.get(to)!;
    map.probe = { x: at.x + at.w / 2 + 6, y: at.y - at.h / 2 };
  } else {
    // Between the two stops' edges, so the probe is never hidden behind either.
    const A = spots.get(from)!;
    const B = spots.get(to)!;
    const length = Math.hypot(A.x - B.x, A.y - B.y);
    const near = (vertical ? A.h / 2 + (model.stops.get(from)?.leg ? 58 * ts : chip) + 34 : A.w / 2 + 42) / length;
    const far = 1 - (vertical ? B.h / 2 + 30 : Math.max(B.w / 2, 48 * ts) + 32) / length;
    map.flown = near < far ? near + (far - near) * model.probe.t : 0.5;
    map.probe = along(map, from, to, map.flown);
  }
  return map;
}

/** A point on the link between two stops, 0..1: an S-bend that leaves and arrives along the journey's direction. */
export function along(map: SolarMap, a: string, b: string, t: number): Point {
  const A = map.spots.get(a);
  const B = map.spots.get(b);
  if (!A || !B) return { x: 0, y: 0 };
  const e = t * t * (3 - 2 * t);
  return map.vertical ? { x: A.x + (B.x - A.x) * e, y: A.y + (B.y - A.y) * t } : { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * e };
}

// ---------- Drawing: on canvases at half size, shown at 2×, so every dot is a 2px art pixel ----------

type Colours = (name: string) => string;

export function coloursOf(el: Element): Colours {
  const style = getComputedStyle(el);
  return (name) => style.getPropertyValue(name).trim();
}

function start(canvas: HTMLCanvasElement, map: SolarMap): CanvasRenderingContext2D | null {
  canvas.width = Math.ceil(map.w / 2);
  canvas.height = Math.ceil(map.h / 2);
  return canvas.getContext("2d");
}

/** The Sun, the orbits and the belts: drawn once per size. */
export function drawSky(canvas: HTMLCanvasElement, map: SolarMap, colour: Colours) {
  const g = start(canvas, map);
  if (!g) return;
  const { x: cx, y: cy, r } = map.sun;
  const dot = (x: number, y: number, size = 1) => g.fillRect(Math.round(x / 2), Math.round(y / 2), size, size);

  // The Sun: hard-edged rings, brightest in the middle.
  for (const [i, less] of [0, 12, 26, 40, 58].entries()) {
    const ring = r - less;
    g.fillStyle = colour(`--sun-${i + 1}`);
    for (let d = -ring; d <= ring; d += 2) {
      const reach = Math.sqrt(ring * ring - d * d) - FAR;
      if (reach <= 0) continue;
      if (map.vertical) g.fillRect(Math.round((cx + d) / 2), 0, 1, Math.round(reach / 2));
      else g.fillRect(0, Math.round((cy + d) / 2), Math.round(reach / 2), 1);
    }
  }

  // Each row's orbit, dashed; angle 0 points along the journey.
  const at = (R: number, a: number): Point =>
    map.vertical ? { x: cx + R * Math.sin(a), y: cy + R * Math.cos(a) } : { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) };
  g.fillStyle = colour("--space-line-dim");
  for (const R of map.orbits) {
    for (let a = -1.5; a < 1.5; a += 2 / R) {
      if (Math.floor(((a + 2) * R) / 8) % 2 === 0) continue;
      const p = at(R, a);
      dot(p.x, p.y);
    }
  }

  // The asteroid belt (Ceres and Vesta's row) and the Kuiper belt (Pluto and Arrokoth's): the same rocks every time.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rocks = ["--sun-1", "--sun-2", "--space-line"].map(colour);
  for (const id of ["ceres", "pluto"]) {
    const R = map.orbits[PLACES.get(id)!.row];
    const half = Math.min(1.45, Math.asin(Math.min(1, (map.vertical ? map.w : map.h) / 2 / R)) + 0.06);
    const n = Math.round((half * R) / 1.6);
    for (let i = 0; i < n; i++) {
      const p = at(R + (rnd() - 0.5) * 56, -half + 2 * half * rnd());
      g.fillStyle = rocks[i % 3];
      dot(p.x, p.y, i % 7 ? 1 : 2);
    }
  }
}

const TRACK: Record<PathState, { colour: string; on: number; every: number }> = {
  done: { colour: "--space-blue", on: 1, every: 1 },
  cur: { colour: "--space-blue", on: 8, every: 16 },
  vote: { colour: "--space-orange", on: 8, every: 16 },
  fut: { colour: "--space-line", on: 8, every: 18 },
  skip: { colour: "--space-line-dim", on: 3, every: 14 },
};

/** The route. `moving` draws only what the crew can act on (the leg being flown, or the open vote), with its dashes
 * shifted along by `phase` px; otherwise everything else. */
export function drawRoute(canvas: HTMLCanvasElement, map: SolarMap, model: MapModel, colour: Colours, moving: boolean, phase = 0) {
  const g = start(canvas, map);
  if (!g) return;
  const order: PathState[] = ["skip", "fut", "vote", "cur", "done"];
  const edges = EDGES.filter(([a, b]) => map.spots.has(a) && map.spots.has(b))
    .map(([a, b]) => ({ a, b, state: model.paths.get(`${a}>${b}`) ?? ("fut" as PathState) }))
    .filter((e) => (e.state === "cur" || e.state === "vote") === moving)
    .sort((x, y) => order.indexOf(x.state) - order.indexOf(y.state));
  for (const { a, b, state } of edges) {
    const A = map.spots.get(a)!;
    const B = map.spots.get(b)!;
    const n = Math.ceil((Math.abs(A.x - B.x) + Math.abs(A.y - B.y)) * 1.2);
    const upTo = state === "cur" ? map.flown : state === "done" ? 1 : 0;
    let run = 0;
    let last: Point = A;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = along(map, a, b, t);
      run += Math.hypot(p.x - last.x, p.y - last.y);
      last = p;
      const look = TRACK[t < upTo ? "done" : state];
      const pos = (((run - phase) % look.every) + look.every) % look.every;
      if (pos >= look.on) continue;
      g.fillStyle = colour(look.colour);
      g.fillRect(Math.round(p.x / 2) - 1, Math.round(p.y / 2) - 1, 2, 2);
    }
  }
}
