// Phase A3a: the /admin Stats tab (docs/plan.md "A3a", decisions 63-66). Counts and charts only, never a list of players.

/** An action keeps the next 2 minutes active (decision 63). */
export const ACTIVE_WINDOW_MS = 2 * 60_000;
/** Per-device daily active time is kept this long; the daily totals for good (decision 65). */
export const ACTIVE_KEEP_DAYS = 90;
/** The ranges the tab offers. */
export const STATS_RANGES = [7, 30, 90] as const;
export type StatsRange = (typeof STATS_RANGES)[number];

/** The known sources (decision 64). A `?from=` value outside them is kept as given. */
export const KNOWN_SOURCES = ["tiktok", "instagram", "reddit", "x", "youtube", "facebook", "discord", "crew", "direct", "other"] as const;
/** The source links Nav copies from the tab. */
export const SOURCE_LINKS = ["tiktok", "instagram", "reddit", "x", "youtube", "facebook", "discord"] as const;

/** Referring sites → source. Anything else with a referrer is "other" (its host is kept). */
const REFERRERS: [RegExp, string][] = [
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)reddit\.com$|^redd\.it$/, "reddit"],
  [/^t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$/, "x"],
  [/(^|\.)youtube\.com$|^youtu\.be$/, "youtube"],
  [/(^|\.)facebook\.com$|^fb\.(com|me)$/, "facebook"],
  [/(^|\.)discord\.com$|^discord\.gg$|(^|\.)discordapp\.com$/, "discord"],
];

/** A `?from=` value, cleaned: lower case, letters, digits and dashes, at most 24. Null if nothing is left. */
export function cleanFrom(v: string | null | undefined): string | null {
  const s = (v ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
  return s || null;
}

/** A referrer's host, or null for none or our own site. */
export function referrerHost(ref: string | null | undefined, ownHost: string): string | null {
  if (!ref) return null;
  try {
    const h = new URL(ref).hostname.toLowerCase().replace(/^www\./, "");
    if (!h || h === ownHost.replace(/^www\./, "") || h === "localhost" || h.endsWith(".workers.dev")) return null;
    return h.slice(0, 64);
  } catch {
    return null;
  }
}

/** First touch (decision 64): `?from=` wins, then a crew link, then the referring site, else direct. */
export function sourceOf(from: string | null, ref: string | null, crewLink: boolean): string {
  const f = cleanFrom(from);
  if (f) return f === "twitter" ? "x" : f;
  if (crewLink) return "crew";
  if (ref) return REFERRERS.find(([re]) => re.test(ref))?.[1] ?? "other";
  return "direct";
}

/** One UTC day's crew-wide totals (stats_daily, the chart and the CSV). */
export interface DayTotals {
  day: string;
  newPlayers: number;
  newAccounts: number;
  active: number;
  taps: number;
  km: number;
  activeMinutes: number;
  shares: number;
  linkOpens: number;
  recruits: number;
}

export interface SourceRow {
  source: string;
  newPlayers: number;
  signedIn: number;
  /** Day-1 and day-7 return: players old enough to count, and how many came back. */
  d1: { of: number; back: number };
  d7: { of: number; back: number };
  taps: number;
}

export interface CohortRow {
  /** The Monday (UTC) of the week the players started. */
  week: string;
  players: number;
  d1: { of: number; back: number };
  d7: { of: number; back: number };
  d30: { of: number; back: number };
}

/** Prompt 398: the same number of days just before the range, to compare with (`?before=1`). */
export interface StatsBefore {
  from: string;
  to: string;
  days: DayTotals[];
  newPlayers: number;
  newAccounts: number;
  newSignedIn: number;
  /** Different players over those days. */
  players: number;
  medianPerPlayerDay: number;
  k: number;
  /** The first day anyone played, and the first with play time counted: a comparison reaching back past it isn't a fair one. */
  firstDay: string | null;
  firstTimed: string | null;
}

export interface StatsReport {
  range: number;
  from: string;
  to: string;
  days: DayTotals[];
  players: {
    newPlayers: number;
    newAccounts: number;
    /** Of the new players in the range, how many have signed in. */
    newSignedIn: number;
    signupsByNudge: { source: string | null; n: number }[];
  };
  activity: { today: number; week: number; month: number; /** Different players over the whole range. */ range: number };
  /** Taps and active minutes per UTC hour over the range (the tab buckets them in UTC and UK time). */
  hours: { hour: string; taps: number; activeMinutes: number }[];
  playTime: { totalMinutes: number; avgPerPlayerDay: number; medianPerPlayerDay: number; playerDays: number };
  retention: CohortRow[];
  sharing: { shares: number; linkOpens: number; arrived: number; recruits: number; k: number; crewLinks: number };
  before?: StatsBefore;
  sources: SourceRow[];
  /** "other" sources' referring sites. */
  referrers: { host: string; n: number }[];
  other: {
    alerts: number;
    crewEmails: number;
    installed: number;
    kinds: { kind: string; n: number }[];
    countries: { cc: string | null; n: number }[];
  };
}
