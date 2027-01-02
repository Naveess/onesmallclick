// Phase A2c (prompts 173-174): the Flags queue, Report name and the name blocklist. Both the app and the Worker use this.
// A flag is something for mission control to look at; nothing happens to a player because of one. The thresholds are
// here, one line each, so they're easy to change after launch (Nav, prompt 174: start with these).

import type { ModKind } from "./moderation";

export const FLAG_KINDS = ["name-report", "tap-cap", "network", "fast-climb", "turnstile", "high-taps", "steady-rhythm", "crew-network"] as const;
export type FlagKind = (typeof FLAG_KINDS)[number];

/** Hours in one UTC day a player spends at (or near) the tap cap before they're flagged. */
export const CAP_HOURS_TO_FLAG = 2;
/** An hour counts as "at the cap" when this many of its minutes were. */
export const CAP_MINUTES_PER_HOUR = 45;
/** A minute counts as "at the cap" when its credited taps reach this share of the cap (15 a second = 900 a minute). */
export const CAP_MINUTE_SHARE = 0.8;
/** New devices and accounts from one network in one UTC day before it's flagged. */
export const NETWORK_SIGNUPS_TO_FLAG = 8;
/** An account younger than this, in today's top `FAST_CLIMB_TOP` on the players board, is flagged. */
export const FAST_CLIMB_MAX_AGE_DAYS = 3;
export const FAST_CLIMB_TOP = 10;
/** Failed bot checks (Turnstile) from one device in one UTC day before it's flagged. */
export const TURNSTILE_FAILS_TO_FLAG = 5;
/** Phase F1b (decision 57): credited taps in one UTC day past which a player is flagged. */
export const HIGH_TAPS_TO_FLAG = 10_000;
/** Phase F1b: tap gaps in a row, each batch's gaps varying by under `STEADY_SPREAD`, before a player is flagged. */
export const STEADY_GAPS_TO_FLAG = 300;
/** How much a batch's gaps may vary (standard deviation over mean), and how far its mean may drift from the streak's. */
export const STEADY_SPREAD = 0.03;
/** Batches with fewer gaps than this say too little about a rhythm: they neither add to a streak nor break it. */
export const STEADY_MIN_BATCH = 5;

/** Name reports one signed-in player can send in a day. */
export const NAME_REPORTS_PER_DAY = 10;
/** Flags (and name reports) are kept a year, like moderation records (decision 40); the counting tables 7 days. */
export const FLAG_KEEP_MS = 365 * 86_400_000;
export const COUNTS_KEEP_DAYS = 7;

/** Each kind, short enough for a tag on the Flags page. */
export const FLAG_SHORT: Record<FlagKind, string> = {
  "name-report": "Name reported",
  "tap-cap": "At the tap cap",
  network: "Shared network",
  "fast-climb": "New and climbing",
  turnstile: "Failed bot checks",
  "high-taps": "Very high taps",
  "steady-rhythm": "Steady tapping",
  "crew-network": "Crewmate, same network",
};

/** "Dismiss all over this many days old" on the Flags page. */
export const OLD_FLAG_DAYS = 14;

/** What each kind of flag carries as evidence. */
export type FlagEvidence =
  | { kind: "name-report"; reports: number }
  | { kind: "tap-cap"; day: string; hours: number[] }
  | { kind: "network"; day: string; players: { key: string; name: string | null; at: number }[] }
  | { kind: "fast-climb"; day: string; rank: number; km: number; ageHours: number }
  | { kind: "turnstile"; day: string; fails: number }
  | { kind: "high-taps"; day: string; taps: number }
  | { kind: "steady-rhythm"; day: string; gaps: number; meanMs: number; spread: number }
  /** Phase S3: a recruit who played from the recruiter's network on `day`, so no crew reward. */
  | { kind: "crew-network"; day: string; recruitKey: string; recruitName: string };

export type FlagStatus = "open" | "dismissed" | "acted";
/** What closed a flag: dismissed, or one of the moderation actions. */
export type FlagAction = "dismiss" | ModKind;

/** One flag, as /admin › Flags lists it. */
export interface FlagItem {
  id: number;
  kind: FlagKind;
  playerKey: string | null;
  /** The player's name when flagged, and now (null if they're gone). */
  name: string | null;
  nameNow: string | null;
  evidence: FlagEvidence;
  count: number;
  firstAt: number;
  lastAt: number;
  status: FlagStatus;
  closedAt: number | null;
  closedBy: string | null;
  action: FlagAction | null;
}

export interface BlockedWord {
  word: string;
  addedAt: number;
  addedBy: string;
}

/** GET /api/admin/flags */
export interface FlagsView {
  open: FlagItem[];
  /** The last 50 closed ones. */
  closed: FlagItem[];
  blocklist: BlockedWord[];
}

/** GET /api/admin/blocklist-check?word= : who has a name containing it now, and which generator words it catches. */
export interface BlockCheck {
  word: string;
  players: { key: string; name: string }[];
  /** Generator words (adjectives and animals) that contain it: those names can't be made any more. */
  generatorWords: string[];
}

/** POST /api/name-report */
export type NameReportResult = { ok: true } | { ok: false; reason: "signed-out" | "invalid" | "yourself" | "already" | "too-many" | "paused" | "no-device" };

/** A blocklist word: 2–24 lower-case letters or digits. */
export function cleanWord(w: unknown): string | null {
  if (typeof w !== "string") return null;
  const s = w.trim().toLowerCase();
  return /^[a-z0-9]{2,24}$/.test(s) ? s : null;
}

/** True when the name contains any blocked word (anywhere: "bad" blocks "badger"). Underscores are ignored. */
export function nameBlocked(name: string, words: readonly string[]): boolean {
  const flat = name.toLowerCase().replace(/_/g, "");
  return words.some((w) => flat.includes(w) || name.toLowerCase().includes(w));
}
