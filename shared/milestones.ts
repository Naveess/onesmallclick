// The milestones (phase 7b; per leg from E3), shared by the Worker and the app. Content: content/milestones/<stop>.json,
// listed in shared/content.ts. The fact pages (/milestones/<slug>) are built from the same files by scripts/build-pages.mjs.

import { LEG_MILESTONES, type MilestoneEntry } from "./content";

export interface Milestone {
  n: number;
  slug: string;
  /** Short name, for the track and lists. */
  name: string;
  /** Km travelled from the start of the leg (on a leg with two starts, from the start it was asked for). */
  km: number;
  /** On a leg with two starts (Jupiter, J1): the km from each one, as the content file gives them. */
  kmByStart?: Record<string, number>;
  /** The milestone moment's big title. */
  title: string;
  fact: string;
  sub: string;
  /** The Halfway Crew badge's milestone on this leg. */
  halfway?: boolean;
}

/**
 * A milestone's km on the leg from `fromStop` (J1): a plain number is the same from every start; one given per start
 * uses that start's, or the first one listed when the start isn't known or isn't listed (a share preview, the fact pages).
 */
export function milestoneKm(km: number | Record<string, number>, fromStop?: string): number {
  if (typeof km === "number") return km;
  return (fromStop !== undefined ? km[fromStop] : undefined) ?? Object.values(km)[0] ?? 0;
}

const pick = (e: MilestoneEntry, fromStop?: string): Milestone => {
  const { n, slug, name, km, title, fact, sub, halfway } = e;
  const m: Milestone = { n, slug, name, km: milestoneKm(km, fromStop), title, fact, sub, halfway };
  if (typeof km === "object") m.kmByStart = km;
  return m;
};

// Built once per leg and start, so the same leg always gives the same objects (the flight view compares them: `m === next`).
const BUILT = new Map<string, Milestone[]>();
const NONE: Milestone[] = [];

/**
 * The milestones on the leg to `stop` (none on a leg whose content isn't written yet). `fromStop` is where the leg
 * started, which matters only on a leg with two starts (Jupiter, from Ceres or Vesta): there each milestone's km is
 * the one for that start, so "Halfway to Jupiter!" is half of the leg actually flown.
 */
export function milestonesFor(stop: string, fromStop?: string): Milestone[] {
  const list = LEG_MILESTONES[stop];
  if (!list) return NONE;
  const key = list.some((e) => typeof e.km === "object") ? `${stop}|${fromStop ?? ""}` : stop;
  let built = BUILT.get(key);
  if (!built) BUILT.set(key, (built = list.map((e) => pick(e, fromStop))));
  return built;
}

/** One milestone on the leg to `stop`, by its number. */
export function milestoneOf(stop: string, n: number, fromStop?: string): Milestone | undefined {
  return milestonesFor(stop, fromStop).find((m) => m.n === n);
}

/** The first leg's (Earth → Mars) milestones: How to play and /kit show these. */
export const MILESTONES: Milestone[] = milestonesFor("mars");

export const MILESTONE_COUNT = MILESTONES.length;

/** The share detail for a milestone: "3" on the Mars leg (as since phase S1), "ceres-3" on the others. */
export function milestoneDetail(stop: string, n: number): string {
  return stop === "mars" ? String(n) : `${stop}-${n}`;
}

/** Reads a share detail back: [stop, n], or null. */
export function parseMilestoneDetail(d: string): [string, number] | null {
  const m = /^(?:([a-z]+)-)?(\d{1,2})$/.exec(d);
  return m ? [m[1] ?? "mars", Number(m[2])] : null;
}

/** A milestone the current mission has reached, and when (server time). */
export interface ReachedMilestone {
  n: number;
  at: number;
}
