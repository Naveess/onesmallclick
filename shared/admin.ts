// Phase A1a: the admin panel's types, used by the Worker (worker/admin.ts) and /admin.

import { BADGE_INFO, type BadgeId } from "./badges";
import { stopName } from "./campaign";
import type { ModKind } from "./moderation";
import { UPGRADES } from "./upgrades";

export type AdminRole = "owner" | "moderator";

/** Who's using the panel. */
export interface AdminWho {
  email: string;
  role: AdminRole;
  /** When the admin session ends (12 hours after signing in). */
  expiresAt: number;
}

/** A player's key: "a:<account id>" for an account, or a guest's device id. */
export type PlayerKey = string;

export const isAccountKey = (key: string) => key.startsWith("a:");

/** One row in a search or a list. */
export interface PlayerRow {
  key: PlayerKey;
  kind: "account" | "guest";
  name: string;
  country: string | null;
  email: string | null;
  google: boolean;
  createdAt: number;
  lastSeen: number | null;
  kmToday: number;
  tapsToday: number;
  /** Prompt 396: their open flags, and what moderation has on them now (the strongest; a warning isn't counted). */
  flags: number;
  standing: HeldKind;
}

/** Hidden from the boards, timed out or banned right now. */
export type HeldKind = Exclude<ModKind, "warn"> | null;

/** GET /api/admin/player-counts */
export interface PlayerCounts {
  accounts: number;
  guests: number;
  /** Accounts with the Early Beta badge. */
  beta: number;
}

/** How many a list or a search gives, and after "Show more". */
export const PLAYERS_SHOWN = 50;
export const PLAYERS_SHOWN_MORE = 200;

export type PlayerList = "newest" | "active" | "top" | "changed" | "beta" | "held";
/** "Changed": by an admin, the latest first. */
export const PLAYER_LISTS: { id: PlayerList; label: string }[] = [
  { id: "active", label: "Most taps" },
  { id: "top", label: "Top km" },
  { id: "newest", label: "Newest" },
  { id: "beta", label: "Early Beta" },
  { id: "held", label: "Hidden or banned" },
  { id: "changed", label: "Changed" },
];

export interface AdminLogItem {
  id: number;
  at: number;
  admin: string;
  action: string;
  target: string | null;
  reason: string | null;
  detail: string | null;
}

export interface AdminNote {
  id: number;
  at: number;
  admin: string;
  text: string;
}

/** Everything about one player, on one screen (A1a: read only; A1b adds the fixes). */
export interface PlayerDetail {
  key: PlayerKey;
  kind: "account" | "guest";
  profile: {
    name: string;
    nameChosen: boolean | null;
    country: string | null;
    countryChangedAt: number | null;
    email: string | null;
    google: boolean;
    createdAt: number;
    lastSeen: number | null;
    signupSource: string | null;
    crewCode: string | null;
    recruitedBy: { key: string; name: string | null; moment: string; channel: string; at: number } | null;
    recruits: { arrived: number; recruits: number; rewarded: number; sameNetwork: number; overWeek: number };
    alerts: number;
  };
  /** The copy of their progress in D1 (the Probe saves it every few seconds while they play). */
  progress: {
    credits: number;
    levels: Record<string, number>;
    patches: number;
    kmSinceShift: number;
    savedAt: number;
  } | null;
  badges: { badge: string; name: string; at: number }[];
  legs: { missionId: number; stop: string | null; medal: string | null; km: number; taps: number }[];
  /** The last 30 days, newest first. */
  days: { day: string; km: number; taps: number; pinged: boolean }[];
  totals: { km: number; taps: number; pings: number; votes: number; feedback: number };
  devices: { id: string; name: string; country: string | null; createdAt: number; lastSeen: number }[];
  sessions: { count: number; lastCreated: number | null };
  log: AdminLogItem[];
  notes: AdminNote[];
  /** Phase A1b: name changes (recorded from A1b on), their save states, and the arrived legs crew credit can name. */
  nameHistory: { at: number; oldName: string | null; newName: string; by: string }[];
  snapshots: SnapshotItem[];
  arrivedLegs: { missionId: number; stop: string | null }[];
  /** Prompt 396: open flags, standing, and where their first browser came from (shared/stats.ts sources). */
  openFlags: number;
  standing: HeldKind;
  source: string | null;
}

// ---------- Phase A1b: save states and fixes ----------

/** One save state in the index (the file is gzipped JSON in R2). */
export interface SnapshotItem {
  id: number;
  at: number;
  reason: string;
  admin: string | null;
  bytes: number;
}

/** A player's progress as a save state holds it (credits in thousandths, as the Probe keeps them). */
export interface ProgressState {
  creditsMilli: number;
  levels: Record<string, number>;
  patches: number;
  kmSinceShift: number;
}

/** One daily_km row (a device's day). */
export interface DayRow {
  deviceId: string;
  accountId: string | null;
  km: number;
  tapKm: number;
  tapMovedKm: number;
  taps: number;
}

/** One player's save state: everything a fix can change, so any fix can be undone. */
export interface PlayerState {
  v: 1;
  key: PlayerKey;
  at: number;
  kind: "account" | "guest";
  profile: { name: string; nameChosen: boolean | null; country: string | null; countryChangedAt: number | null };
  progress: ProgressState | null;
  badges: { badge: string; at: number }[];
  crew: { missionId: number; accountId: string | null; name: string | null; country: string | null; km: number; taps: number }[];
  /** Today's km and taps (by the probe's clock), per device. */
  today: { day: string; rows: DayRow[] };
}

/** The parts of a save state a restore (or an undo) can put back. */
export type StatePart = "credits" | "upgrades" | "prestige" | "today" | "badges" | "crew" | "name" | "country";
export const STATE_PARTS: { id: StatePart; label: string }[] = [
  { id: "credits", label: "Credits" },
  { id: "upgrades", label: "Upgrades" },
  { id: "prestige", label: "Patches (prestige)" },
  { id: "today", label: "Today's km and taps" },
  { id: "badges", label: "Badges" },
  { id: "crew", label: "Crew credit for legs" },
  { id: "name", label: "Name" },
  { id: "country", label: "Country" },
];

/** Every fix the player page offers (owner only). Each needs a reason and saves a save state first. */
export type Fix =
  | { kind: "reset"; parts: ("credits" | "upgrades" | "prestige" | "today" | "badges" | "crew")[] }
  | { kind: "set"; credits?: number; levels?: Record<string, number>; patches?: number }
  | { kind: "badge"; badge: string; on: boolean }
  | { kind: "crew"; missionId: number; on: boolean; km?: number }
  | { kind: "name"; name: string; lock: boolean }
  | { kind: "country"; country: string | null; clearCooldown: boolean }
  | { kind: "signout" }
  | { kind: "delete" };

export type FixKind = Fix["kind"];

/** Fixes that also ask for the player's name typed out (they're destructive), as an undo does. */
export const CONFIRM_FIXES: FixKind[] = ["reset", "delete"];

/** What each fix can change: an undo puts back these parts of the save state taken before it. */
export function fixParts(fix: Fix): StatePart[] {
  switch (fix.kind) {
    case "reset":
      return fix.parts;
    case "set":
      return [
        ...(fix.credits !== undefined ? (["credits"] as const) : []),
        ...(fix.levels ? (["upgrades"] as const) : []),
        ...(fix.patches !== undefined ? (["prestige"] as const) : []),
      ];
    case "badge":
      return ["badges"];
    case "crew":
      return ["crew"];
    case "name":
      return ["name"];
    case "country":
      return ["country"];
    default:
      return [];
  }
}

/** A name an admin types by hand: lower-case letters, digits and underscores, 3–24 long. */
export const isAdminName = (name: string) => /^[a-z0-9_]{3,24}$/.test(name);

/** The admin log's reasons and notes: plain text, this long at most. */
export const ADMIN_TEXT_MAX = 1000;

// ---------- Phase A1b-2: compare a save state with now, restore ticked parts, merge and move ----------

/** GET /api/admin/save-state: a save state and the player as they are now (with the same day's km, for "today"). */
export interface StateCompare {
  snapshot: SnapshotItem;
  then: PlayerState;
  now: PlayerState;
}

/** One part of a comparison: what changed between the save state and now. */
export interface PartDiff {
  part: StatePart;
  label: string;
  changed: boolean;
  lines: string[];
}

const fmt = (n: number) => Math.floor(n).toLocaleString("en-GB");
const sum = (rows: DayRow[], f: (r: DayRow) => number) => rows.reduce((t, r) => t + f(r), 0);

/** The save state against now, part by part, e.g. "credits 3,100 → 12,400". */
export function diffStates(then: PlayerState, now: PlayerState): PartDiff[] {
  const a = then.progress;
  const b = now.progress;
  const out: PartDiff[] = [];
  const add = (part: StatePart, label: string, lines: string[]) => out.push({ part, label, changed: lines.length > 0, lines });
  const arrow = (what: string, x: string, y: string) => (x === y ? [] : [`${what} ${x} → ${y}`]);

  add("credits", "Credits", arrow("credits", fmt((a?.creditsMilli ?? 0) / 1000), fmt((b?.creditsMilli ?? 0) / 1000)));
  add(
    "upgrades",
    "Upgrades",
    UPGRADES.flatMap((u) => arrow(u.name, String(a?.levels[u.key] ?? 0), String(b?.levels[u.key] ?? 0))),
  );
  add("prestige", "Patches (prestige)", [
    ...arrow("patches", String(a?.patches ?? 0), String(b?.patches ?? 0)),
    ...arrow("km towards the next handover", fmt(a?.kmSinceShift ?? 0), fmt(b?.kmSinceShift ?? 0)),
  ]);
  const day = then.today.day;
  add("today", `Km and taps on ${day}`, [
    ...arrow("km", fmt(sum(then.today.rows, (r) => r.km)), fmt(sum(now.today.rows, (r) => r.km))),
    ...arrow("taps", fmt(sum(then.today.rows, (r) => r.taps)), fmt(sum(now.today.rows, (r) => r.taps))),
  ]);
  const badge = (id: string) => BADGE_INFO[id as BadgeId]?.name ?? id;
  const had = new Set(then.badges.map((x) => x.badge));
  const has = new Set(now.badges.map((x) => x.badge));
  add("badges", "Badges", [
    ...[...had].filter((x) => !has.has(x)).map((x) => `${badge(x)}: in the save state, not now`),
    ...[...has].filter((x) => !had.has(x)).map((x) => `${badge(x)}: now, not in the save state`),
  ]);
  const legsThen = new Map(then.crew.map((c) => [c.missionId, c]));
  const legsNow = new Map(now.crew.map((c) => [c.missionId, c]));
  add("crew", "Crew credit for legs", [
    ...[...legsThen.keys()].filter((m) => !legsNow.has(m)).map((m) => `leg ${m}: crewed in the save state, not now`),
    ...[...legsNow.keys()].filter((m) => !legsThen.has(m)).map((m) => `leg ${m}: crewed now, not in the save state`),
    ...[...legsThen].filter(([m, c]) => legsNow.has(m) && legsNow.get(m)!.km !== c.km).map(([m, c]) => `leg ${m} km ${fmt(c.km)} → ${fmt(legsNow.get(m)!.km)}`),
  ]);
  add("name", "Name", arrow("name", then.profile.name, now.profile.name));
  add("country", "Country", arrow("country", then.profile.country ?? "none", now.profile.country ?? "none"));
  return out;
}

/** The parts a merge changes on the account (and puts back on both, if it's undone). */
export const MERGE_PARTS: StatePart[] = ["credits", "upgrades", "prestige", "badges", "crew"];

// ---------- Phase A1c-1: game save states ----------

/** A copy of the Probe's game tables (not players' progress, not the outboxes): the probe, the leg, the clock, the
 *  signal, the vote, the landing burn, milestones, pace and the crew goal. One gzipped file under game/ in R2. */
export interface GameDump {
  v: 1;
  at: number;
  /** The probe's clock when it was taken (real time plus the test offset). */
  probeNow: number;
  tables: Record<string, Record<string, string | number | null>[]>;
}

/** The words typed to restore the probe from a game save state. */
export const GAME_RESTORE_PHRASE = "RESTORE THE PROBE";
/** Phase A1c-2: rewinding the Probe's whole storage (point-in-time recovery) needs this typed out. */
export const PROBE_REWIND_PHRASE = "REWIND THE PROBE";
/** How far back point-in-time recovery reaches: 30 days. */
export const PROBE_REWIND_MAX_MIN = 30 * 24 * 60;

/** GET /api/admin/game-states: the game's save states, and the group files of player save states. */
export interface GameStatesList {
  game: SnapshotItem[];
  groups: { file: string; reason: string; at: number; players: number }[];
  restores: AdminLogItem[];
  /** Phase A1c-2: rewinds of the Probe's storage, newest first; each one's detail holds the bookmark that undoes it. */
  rewinds: AdminLogItem[];
}

/** GET /api/admin/game-state: one game save state and the game now. */
export interface GameCompare {
  snapshot: SnapshotItem;
  then: GameDump;
  now: GameDump;
}

/** The parts of a game save state worth reading at a glance. */
export function summarizeGame(d: GameDump) {
  const missions = [...(d.tables.mission ?? [])].sort((a, b) => Number(a.id) - Number(b.id));
  const m = missions[missions.length - 1] ?? {};
  // The open round, the last one started (as the Probe picks it: rounds opened while the clock was moved ahead have later times).
  const vote = (d.tables.vote_round ?? []).findLast((r) => r.closed_at === null) ?? (d.tables.vote_round ?? []).at(-1) ?? {};
  const meta = new Map((d.tables.meta ?? []).map((r) => [String(r.key), Number(r.value)]));
  const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  let tallies: unknown[] = [];
  try {
    const v: unknown = JSON.parse(String(vote.tallies ?? "[]"));
    if (Array.isArray(v)) tallies = v;
  } catch {
    // an old save state without them: no votes shown
  }
  return {
    missionId: n(m.id),
    stop: String(m.stop ?? "mars"),
    leg: `${stopName(String(m.from_stop ?? "earth"))} to ${stopName(String(m.stop ?? "mars"))}`,
    distanceKm: n(m.distance_km) ?? 0,
    legKm: n(m.leg_km),
    arrivedAt: n(m.arrived_at),
    signalDeadline: n(m.signal_deadline),
    safeSince: n(m.safe_since),
    pausedSince: n(m.paused_since),
    burnStartedAt: n(m.burn_started_at),
    clockOffsetH: (meta.get("clock_offset_ms") ?? 0) / 3_600_000,
    voteRound: vote.round === undefined ? null : String(vote.round),
    votes: tallies.reduce<number>((t, v) => t + (Number(v) || 0), 0),
    voteClosesAt: n(vote.closes_at),
    voteWinner: n(vote.winner),
    milestones: (d.tables.milestone_reached ?? []).filter((r) => r.mission_id === m.id).length,
    // Since the last start from Earth: older missions are earlier tours.
    legsArrived: missions.slice(Math.max(0, missions.findLastIndex((r) => (r.from_stop ?? "earth") === "earth"))).filter((r) => r.arrived_at !== null && r.arrived_at !== undefined).length,
  };
}

/** One line of "Then and now": a game save state against the game. */
export interface GameLine {
  what: string;
  then: string;
  now: string;
  same: boolean;
}

/** A game save state against now, for the Save states page. Times left are by each one's own clock. */
export function compareGame(then: GameDump, now: GameDump): GameLine[] {
  const a = summarizeGame(then);
  const b = summarizeGame(now);
  const t = (ms: number | null) => (ms === null ? "–" : `${new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`);
  const hm = (ms: number) => `${Math.floor(ms / 3_600_000)} h ${Math.floor((ms % 3_600_000) / 60_000)} min`;
  const doing = (s: typeof a) =>
    s.arrivedAt !== null ? "In orbit" : s.safeSince !== null ? "Safe mode" : s.burnStartedAt !== null ? "Landing burn" : s.pausedSince !== null ? "Paused, nobody tapping" : "Flying";
  const signal = (s: typeof a, d: GameDump) =>
    s.safeSince !== null ? "Lost" : s.signalDeadline === null ? "–" : hm(Math.max(0, s.signalDeadline - (s.pausedSince ?? d.probeNow)));
  const vote = (s: typeof a) => (s.voteRound === null ? "–" : `Round ${s.voteRound}, ${s.votes} ${s.votes === 1 ? "vote" : "votes"}`);
  const line = (what: string, x: string, y: string, same = x === y): GameLine => ({ what, then: x, now: y, same });
  const out = [
    line("Leg", a.leg, b.leg, a.missionId === b.missionId),
    line("Mission", String(a.missionId ?? "–"), String(b.missionId ?? "–")),
    line("Distance", `${fmt(a.distanceKm)} km`, `${fmt(b.distanceKm)} km`),
    line("Status", doing(a), doing(b)),
    line("Signal left", signal(a, then), signal(b, now)),
    line("Today's vote", vote(a), vote(b)),
    line("Vote closes", t(a.voteClosesAt), t(b.voteClosesAt)),
    line("Milestones this leg", String(a.milestones), String(b.milestones)),
    line("Legs flown since Earth", String(a.legsArrived), String(b.legsArrived)),
  ];
  // Only when one has it: the rest of the time it says nothing.
  if (a.arrivedAt !== b.arrivedAt) out.push(line("Arrived", t(a.arrivedAt), t(b.arrivedAt)));
  if (a.clockOffsetH > 0 || b.clockOffsetH > 0) out.push(line("Clock moved ahead", `${a.clockOffsetH.toFixed(1)} h`, `${b.clockOffsetH.toFixed(1)} h`));
  return out;
}

/** What the Save states page says for each reason a save state is kept with (the Worker writes the reasons). */
export function saveReason(reason: string): string {
  const version = /^new version (\w+) started$/.exec(reason);
  if (version) return `New version ${version[1]}`;
  const known: Record<string, string> = {
    hourly: "Hourly",
    daily: "Daily",
    "by hand": "By hand",
    "before distance": "Before setting the distance",
    "before clock": "Before moving the clock",
    "before burn": "Before starting the landing burn",
    "before goal": "Before setting the crew goal",
    "before leg-start": "Before setting the launch day",
    "before signal": "Before setting the signal",
    "before give": "Before giving a browser km",
    "before close-vote": "Before closing the vote",
    "before maintenance": "Before maintenance mode changed",
    "before reset": "Before resetting the mission",
    "before launch-wipe": "Before the launch wipe",
    "before restore": "Before going back to a save state",
    "before rewind": "Before an emergency rewind",
    "before remove-km": "Before removing a player's km",
    "before remove-km-undo": "Before giving removed km back",
    "before gift take-back": "Before taking a gift back",
  };
  return known[reason] ?? reason.charAt(0).toUpperCase() + reason.slice(1); // a note of your own
}

/** GET /api/admin/game-km?ids=1,2: where the probe was in each save state, up to GAME_KM_MAX of them. */
export type GameKm = Record<string, { km: number; stop: string }>;
export const GAME_KM_MAX = 60;
