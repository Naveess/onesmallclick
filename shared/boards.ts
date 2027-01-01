// The leaderboards (1g) and the profile (1j), phase 8b: what /api/leaderboard and /api/profile answer.

import type { BurnResult } from "./burn";
import type { Medal } from "./medals";

export type Board = "players" | "countries";

/** What a board counts (prompt 356): today, this week (Monday to Sunday), this month, or every day since launch. UTC. */
export type Period = "day" | "week" | "month" | "all";
export const PERIODS: readonly Period[] = ["day", "week", "month", "all"];

const DAY_MS = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The first day of the period `day` (YYYY-MM-DD, UTC) is in. "all" starts before any day there is. */
export function periodStart(period: Period, day: string): string {
  if (period === "day") return day;
  if (period === "month") return `${day.slice(0, 8)}01`;
  if (period === "all") return "0000-01-01";
  const ms = Date.parse(`${day}T00:00:00Z`);
  return iso(ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY_MS);
}

/** The period just before, first and last day; null for "all". */
export function periodBefore(period: Period, day: string): { from: string; to: string } | null {
  if (period === "all") return null;
  const to = iso(Date.parse(`${periodStart(period, day)}T00:00:00Z`) - DAY_MS);
  return { from: periodStart(period, to), to };
}

/** When the period `now` is in ends and its board starts again (epoch ms); null for "all". */
export function periodEnd(period: Period, now: number): number | null {
  if (period === "all") return null;
  const start = new Date(`${periodStart(period, iso(now))}T00:00:00Z`);
  if (period === "month") return Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
  return start.getTime() + (period === "week" ? 7 : 1) * DAY_MS;
}

export interface BoardRow {
  /** 1 = top. Null for your own row when you're not on the board yet. */
  rank: number | null;
  /** Two-letter country code (ISO 3166-1), or null if unknown. */
  cc: string | null;
  /** A player's crew name; for countries, the country code (the app shows its name). */
  name: string;
  /** Km pushed in the board's period (UTC days). */
  km: number;
}

export interface BoardResult {
  board: Board;
  period: Period;
  /** The UTC day it was asked for: the board counts from the period's start up to this day. */
  day: string;
  /** The top of the board, highest first. */
  rows: BoardRow[];
  /** Your row: you (players) or your country (countries). */
  me: BoardRow | null;
  /** Only signed-in players are on the Players board. */
  signedIn: boolean;
  /** A guest's rank on the Players board if they signed in (phase G1's ghost row), or null. */
  ghostRank?: number | null;
  /** Your place on each period's board (a guest's: where they'd be); null when you haven't pushed in it. */
  places: Record<Period, number | null>;
  /** Who came first in the period before this one; null if nobody did, and for "all". */
  winner: BoardRow | null;
}

export interface ProfileInfo {
  name: string;
  country: string | null;
  /** When this player first played (epoch ms): "Crew since day N". */
  joinedAt: number;
  /** All the km you've pushed, every mission. */
  totalKm: number;
  /** The UTC days you pinged in the last 30 days (today included). */
  pingDays: string[];
  /** The 30 UTC days of the ping grid, oldest first, ending today. */
  days: string[];
  signedIn: boolean;
  /** Phase S2: new players who came through your crew link and played, and the km they've pushed since. */
  recruits: number;
  recruitKm: number;
  /** Phase S3: rewarded recruits (crew rewards). */
  crewRewarded: number;
}

/** How many players the Players board lists. */
export const BOARD_TOP = 50;

/** The mission credits for one leg (phase 8c): GET /api/credits?mission=<id>. */
/** One leg the crew has flown (E1, the campaign map): GET /api/tour. */
export interface TourLeg {
  missionId: number;
  stop: string;
  fromStop: string;
  startedAt: number;
  arrivedAt: number;
  /** The branch vote's winner at this stop, if it had one. */
  branch: string | null;
  /** You pushed on this leg (at least one credited tap): your passport stamp, in the medal's colour. */
  helped: boolean;
  /** The crew's medal for the leg (E4b part 2a), saved at arrival. */
  medal: Medal;
}

export interface TourInfo {
  legs: TourLeg[];
}

export interface CreditsInfo {
  missionId: number;
  stop: string;
  fromStop: string;
  startedAt: number;
  arrivedAt: number;
  /** Everyone who helped (at least one credited tap), guests included. */
  crew: number;
  taps: number;
  /** Signed-in crew who helped, most km first: every name (prompt 46). */
  names: { name: string; cc: string | null; km: number }[];
  /** Guests who helped, counted but not named. */
  guests: number;
  /** The crew's medal for the leg (E4b part 2a). */
  medal: Medal;
  /** How its landing burn went (E4b part 2b), or null for legs before it. */
  burn: BurnResult | null;
}
