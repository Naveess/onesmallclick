// The campaign map's motion (prompts 361-362), drawn on canvases at half size like the rest of the chart:
//   A · the flight since you last looked (the stretch flown burns white, then cools to the path's blue)
//   B · crew sparks: a crew pulse (src/game/store.ts) runs up the line from the stop behind to the probe
//   C · the living sky: both belts drift around their orbits, and the Sun throws flares
//   D · the way there: picking a stop lights every route the crew could still take to it
// Everything moves in steps of whole art pixels. The clock that calls these is in MapPage's Stage.

import { EDGES, PLACES, type MapModel } from "./mapLayout";
import { TRACK, along, around, flownAt, start, walk, type Colours, type Point, type SolarMap } from "./solarMap";

/** One step of the map's clock, like the sprites: 12 a second. */
export const TICK_MS = 80;

const square = (g: CanvasRenderingContext2D, p: Point, half: number) =>
  g.fillRect(Math.round(p.x / 2) - half, Math.round(p.y / 2) - half, half * 2, half * 2);

// ---------- A: where this browser last saw the probe ----------

const SEEN_KEY = "osc.mapSeen";

/** How far along this leg the probe was when this browser last looked, 0..1 (0 for a leg it hasn't seen). */
export function lastSeen(leg: string): number {
  try {
    const seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "null") as { leg?: unknown; t?: unknown } | null;
    if (seen?.leg === leg && typeof seen.t === "number" && seen.t >= 0 && seen.t <= 1) return seen.t;
  } catch {
    // storage blocked or not ours: as if it's the first look
  }
  return 0;
}

export function saveSeen(leg: string, t: number) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ leg, t }));
  } catch {
    // fine: the next look flies the whole leg again
  }
}

/** How long the new stretch takes to cool, after the probe stops. */
export const COOL_MS = 1_400;

/** The stretch flown since `from` (of the leg), cooling from its far end: `cool` 0 is all white, 1 is gone. */
export function drawFresh(g: CanvasRenderingContext2D, map: SolarMap, model: MapModel, colour: Colours, from: number, cool: number) {
  const a = flownAt(map, from);
  const back = a + (map.flown - a) * cool;
  g.fillStyle = colour("--space-text");
  walk(map, model.probe.from, model.probe.to, (p, t) => {
    if (t >= back && t <= map.flown) square(g, p, 1);
  });
}

// ---------- B: crew sparks ----------

export interface Spark {
  /** How far along the link, 0..1. */
  t: number;
}

/** How many sparks a crew pulse sends: 1 for a tap or two, up to 4 for a crowd. */
export function sparksFor(km: number): number {
  return Math.max(1, Math.min(4, Math.round(Math.log10(Math.max(10, km)))));
}

/** One tick's move: about 300 px a second, but never so fast on a short hop that it can't be seen. */
export function sparkStep(map: SolarMap, model: MapModel): number {
  const A = map.spots.get(model.probe.from);
  const B = map.spots.get(model.probe.to);
  if (!A || !B) return 1;
  return Math.min(map.flown / 5, 24 / Math.max(1, Math.hypot(A.x - B.x, A.y - B.y)));
}

const TAIL = [1, 1, 0.75, 0.5, 0.25];

export function drawSpark(g: CanvasRenderingContext2D, map: SolarMap, model: MapModel, colour: Colours, spark: Spark) {
  const step = sparkStep(map, model) * 0.32;
  TAIL.forEach((alpha, k) => {
    const t = spark.t - k * step;
    if (t < 0 || t > map.flown) return;
    g.globalAlpha = alpha;
    g.fillStyle = colour(k < 2 ? "--space-text" : "--space-blue");
    square(g, along(map, model.probe.from, model.probe.to, t), k < 3 ? 2 : 1);
  });
  g.globalAlpha = 1;
}

// ---------- C: the living sky ----------

interface Rock {
  /** Distance from the Sun, px, and the angle it starts at. */
  R: number;
  a: number;
  /** How far either side of the middle its stretch of belt runs, and how fast it drifts (radians a second). */
  half: number;
  v: number;
  colour: string;
  size: 1 | 2;
}

/** The asteroid belt (Ceres and Vesta's row) and the Kuiper belt (Pluto and Arrokoth's): the same rocks every time. */
export function beltRocks(map: SolarMap, colour: Colours): Rock[] {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shades = ["--sun-1", "--sun-2", "--space-line"].map(colour);
  const rocks: Rock[] = [];
  for (const [id, pace] of [
    ["ceres", 9],
    ["pluto", 5],
  ] as const) {
    const orbit = map.orbits[PLACES.get(id)!.row];
    const half = Math.min(1.45, Math.asin(Math.min(1, (map.vertical ? map.w : map.h) / 2 / orbit)) + 0.06);
    const n = Math.round((half * orbit) / 1.6);
    for (let i = 0; i < n; i++) {
      const R = orbit + (rnd() - 0.5) * 56;
      rocks.push({ R, a: -half + 2 * half * rnd(), half, v: (pace * (0.7 + 0.6 * ((i % 11) / 10))) / R, colour: shades[i % 3], size: i % 7 ? 1 : 2 });
    }
  }
  return rocks;
}

const FLARES = 3;
const FLARE_S = 5.5;

/** The belts where they've drifted to, and the Sun's flares (`flares` off: a still sky). `seen` is the part of the
 * chart on screen, top and bottom: the rest is left out (phones scroll it). */
export function drawAir(
  canvas: HTMLCanvasElement,
  map: SolarMap,
  rocks: Rock[],
  colour: Colours,
  sec: number,
  flares: boolean,
  seen: [top: number, bottom: number] = [-Infinity, Infinity],
) {
  const g = start(canvas, map);
  if (!g) return;
  for (const k of rocks) {
    const p = around(map, k.R, ((k.a + k.half + k.v * sec) % (2 * k.half)) - k.half);
    if (p.y < seen[0] - 40 || p.y > seen[1] + 40) continue;
    g.fillStyle = k.colour;
    g.fillRect(Math.round(p.x / 2), Math.round(p.y / 2), k.size, k.size);
  }
  if (!flares || (map.vertical && seen[0] > 160)) return;
  // Tongues of fire in the Sun's own ring colours, a dark skin around a bright core, each from a new place.
  const R = map.sun.r;
  const edge = Math.asin(Math.min(0.95, (map.vertical ? map.w : map.h) / 2 / R));
  for (let f = 0; f < FLARES; f++) {
    const turn = sec / FLARE_S + f / FLARES;
    const nth = Math.floor(turn);
    const u = (turn - nth) / 0.62; // the rest of its turn it's out
    if (u >= 1) continue;
    const rise = Math.sin(u * Math.PI);
    const mid = (((nth * 0.37 + f * 0.31) % 1) * 1.5 - 0.75) * edge;
    for (const [k, name] of ["--sun-2", "--sun-3", "--sun-4"].entries()) {
      const wide = (0.1 + 0.025 * f) * (1 - k * 0.26);
      const high = (34 + 10 * f) * rise * (1 - k * 0.3);
      const n = Math.ceil(wide * R);
      g.fillStyle = colour(name);
      for (let i = 0; i <= n; i++) {
        const s = i / n;
        const ragged = 1 + 0.22 * Math.sin(i * 2.1 + Math.floor(sec * 5) * 1.7);
        const top = high * Math.sin(s * Math.PI) ** 1.6 * ragged;
        for (let d = -4; d < top; d += 2) {
          const p = around(map, R + d, mid + (s - 0.5) * 2 * wide);
          g.fillRect(Math.round(p.x / 2), Math.round(p.y / 2), 1, 1);
        }
      }
    }
  }
}

// ---------- D: the way there ----------

interface WayLink {
  a: string;
  b: string;
  /** The part of the link to light, in the direction of travel: 0..1 each. */
  from: number;
  to: number;
  /** How far from the probe it starts, in links. */
  at: number;
}

export interface Way {
  links: WayLink[];
  /** The whole way, in links. */
  length: number;
}

/** From the probe to a stop: every route the crew could still take (both sides of a vote to come), or, for a stop
 * behind it, back down the one it flew. Nothing for a stop that wasn't taken. */
export function wayTo(map: SolarMap, model: MapModel, id: string): Way {
  const { from, to } = model.probe;
  const links: WayLink[] = [];
  const row = (s: string) => PLACES.get(s)!.row;
  const live = !model.orbit;
  const state = model.stops.get(id)?.state;
  if (state === "visited") {
    let at = 0;
    let here = to;
    if (live && id !== to) {
      links.push({ a: from, b: to, from: map.flown, to: 0, at: 0 });
      at = map.flown;
      here = from;
    }
    while (here !== id) {
      const back = EDGES.find(([a, b]) => b === here && model.paths.get(`${a}>${b}`) === "done");
      if (!back) break;
      links.push({ a: back[0], b: back[1], from: 1, to: 0, at });
      at += 1;
      here = back[0];
    }
    return { links, length: at };
  }
  if (state === "skip" || !state) return { links, length: 0 };
  // What's left of the leg being flown counts as less than a whole link.
  const first = live ? 1 - map.flown : 0;
  const reach = new Set([id]);
  for (let r = row(id); r > row(to); r--) {
    for (const [a, b] of EDGES) {
      if (row(b) !== r || !reach.has(b) || row(a) < row(to) || model.stops.get(a)?.state === "skip") continue;
      if (row(a) === row(to) && a !== to) continue;
      reach.add(a);
      links.push({ a, b, from: 0, to: 1, at: first + row(a) - row(to) });
    }
  }
  if (live) links.push({ a: from, b: to, from: map.flown, to: 1, at: 0 });
  return { links, length: first + row(id) - row(to) };
}

/** How long the light takes to get there: a short hop is quick, and no way is a wait. */
export function wayMs(way: Way): number {
  return way.length === 0 ? 0 : Math.min(800, 240 + way.length * 80);
}

/** The way lit as far as `lit` links from the probe. A dashed link keeps its own dashes, in the path's bright blue;
 * the light's tip is white until it gets there. */
export function drawWay(g: CanvasRenderingContext2D, map: SolarMap, model: MapModel, colour: Colours, way: Way, lit: number) {
  const white = colour("--space-text");
  const blue = colour("--space-blue");
  const going = lit < way.length;
  for (const link of way.links) {
    const look = TRACK[model.paths.get(`${link.a}>${link.b}`) ?? "fut"];
    const back = link.to < link.from;
    walk(map, link.a, link.b, (p, t, run) => {
      if (back ? t > link.from : t < link.from) return;
      const at = link.at + Math.abs(t - link.from);
      if (at > lit) return;
      if (going && lit - at < 0.12) {
        g.fillStyle = white;
        square(g, p, 2);
      } else if (look === TRACK.fut && run % look.every < look.on) {
        g.fillStyle = blue;
        square(g, p, 1);
      }
    });
  }
}
