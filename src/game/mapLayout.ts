// The campaign map (E1): the order of the stops, the links between them, and each stop's state from the legs flown
// (GET /api/tour) and the live probe, read from content/campaign.json. Where they sit on screen is solarMap.ts.

import { STOPS, stop as stopById, type Stop } from "../../shared/campaign";
import { medalFor, type Medal } from "../../shared/medals";
import type { TourLeg } from "../../shared/boards";

const DAY_MS = 86_400_000;

/** visited · next (the leg's destination, on the way) · vote (the open branch vote) · teaser (the branches after
 * the next stop) · future · skip (the branch not taken). */
export type StopState = "visited" | "next" | "vote" | "teaser" | "future" | "skip";
export type PathState = "done" | "cur" | "vote" | "fut" | "skip";

/** Row (0 = Earth, 12 = interstellar space) and side (-1 left/top, 0 middle, 1 right/bottom) of each stop. */
interface Place {
  row: number;
  side: number;
}

function places(): Map<string, Place> {
  const out = new Map<string, Place>();
  for (const s of STOPS) {
    if (s.kind === "start") {
      out.set(s.id, { row: 0, side: 0 });
      continue;
    }
    const froms = Array.isArray(s.from) ? s.from : s.from ? [s.from] : [];
    const row = Math.max(...froms.map((f) => out.get(f)?.row ?? 0)) + 1;
    let side = 0;
    if (s.kind === "branch") {
      const parent = stopById(froms[0]);
      side = parent?.branchVote?.indexOf(s.id) === 0 ? -1 : 1;
    }
    out.set(s.id, { row, side });
  }
  return out;
}

export const PLACES = places();
export const LAST_ROW = Math.max(...[...PLACES.values()].map((p) => p.row));

/** Every link on the chart: from each stop to the ones that follow it. */
export const EDGES: [string, string][] = STOPS.flatMap((s) => {
  const froms = Array.isArray(s.from) ? s.from : s.from ? [s.from] : [];
  return froms.map((f) => [f, s.id] as [string, string]);
});

/** The stops drawn as nodes (interstellar space is the label across the top of the chart). */
export const NODE_STOPS: Stop[] = STOPS.filter((s) => s.kind !== "endless");

export interface StopView {
  stop: Stop;
  state: StopState;
  leg: TourLeg | null;
  medal: Medal | null;
  /** The leg's day of arrival ("arrived on day 24 of 30"). */
  day: number | null;
}

export interface MapModel {
  stops: Map<string, StopView>;
  paths: Map<string, PathState>;
  /** Where the probe is: on this link, this far along it (0..1), or parked at a stop. */
  probe: { from: string; to: string; t: number };
  /** The leg's destination. */
  dest: string;
  /** Parked at the destination, waiting for the next leg. */
  orbit: boolean;
}

export interface LiveProbe {
  stop: string;
  fromStop: string;
  /** 0..1 of this leg. */
  progress: number;
  orbit: boolean;
  /** The open branch vote's stop ids, or none. */
  voteStops: string[];
}

const edgeKey = (a: string, b: string) => `${a}>${b}`;

/** Each stop's and each link's state, from the legs flown and the live probe. */
export function mapModel(legs: TourLeg[], live: LiveProbe): MapModel {
  const byStop = new Map(legs.map((l) => [l.stop, l]));
  const visited = new Set<string>(["earth", ...legs.map((l) => l.stop)]);
  if (live.orbit) visited.add(live.stop);
  const flown = new Set(legs.map((l) => edgeKey(l.fromStop, l.stop)));
  if (live.orbit) flown.add(edgeKey(live.fromStop, live.stop));
  const vote = new Set(live.orbit ? live.voteStops : []);
  const teaser = new Set(!live.orbit ? (stopById(live.stop)?.branchVote ?? []) : []);

  // A branch whose sibling was flown (or is being flown) wasn't taken.
  const skip = new Set<string>();
  for (const s of STOPS) {
    if (!s.branchVote) continue;
    const [a, b] = s.branchVote;
    const took = (x: string) => visited.has(x) || x === live.stop;
    if (took(a) && !took(b)) skip.add(b);
    if (took(b) && !took(a)) skip.add(a);
  }

  const stops = new Map<string, StopView>();
  for (const s of NODE_STOPS) {
    const state: StopState = visited.has(s.id)
      ? "visited"
      : s.id === live.stop
        ? "next"
        : vote.has(s.id)
          ? "vote"
          : skip.has(s.id)
            ? "skip"
            : teaser.has(s.id)
              ? "teaser"
              : "future";
    const leg = byStop.get(s.id) ?? null;
    const days = leg ? (leg.arrivedAt - leg.startedAt) / DAY_MS : null;
    stops.set(s.id, {
      stop: s,
      state,
      leg,
      medal: leg ? (leg.medal ?? medalFor(days!)) : null, // saved at arrival (E4b part 2a)
      day: days === null ? null : Math.max(1, Math.ceil(days)),
    });
  }

  const paths = new Map<string, PathState>();
  for (const [a, b] of EDGES) {
    const k = edgeKey(a, b);
    let st: PathState = "fut";
    if (flown.has(k)) st = "done";
    else if (!live.orbit && a === live.fromStop && b === live.stop) st = "cur";
    else if (live.orbit && a === live.stop && vote.has(b)) st = "vote";
    else if (skip.has(a) || skip.has(b)) st = "skip";
    paths.set(k, st);
  }
  const probe = live.orbit
    ? { from: live.fromStop, to: live.stop, t: 1 }
    : { from: live.fromStop, to: live.stop, t: Math.max(0, Math.min(1, live.progress)) };
  return { stops, paths, probe, dest: live.stop, orbit: live.orbit };
}
