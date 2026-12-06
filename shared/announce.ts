// Phase A2b-2 (prompts 165-166): announcements from mission control to everyone. One title and one text, sent from
// /admin › Messages to any mix of three places: a banner across the top of every game page (with a start and an end),
// a push broadcast to browsers with the "News from mission control" alert on (counted in the 3 a day), and a post in
// the Discord channel. The templates' wording is in content/announce.json (read by worker/announce.ts, so this file
// has no imports and the check script can load it). Used by the app and the Worker.

export type AnnounceLevel = "info" | "warning" | "celebration";
export const ANNOUNCE_LEVELS: AnnounceLevel[] = ["info", "warning", "celebration"];
/** The banner's label, and its colour: blue for news, orange for signal and celebration (the palette's rule). */
export const LEVEL_INFO: Record<AnnounceLevel, { label: string; tone: "blue" | "orange" }> = {
  info: { label: "News", tone: "blue" },
  warning: { label: "Heads up", tone: "orange" },
  celebration: { label: "Good news", tone: "orange" },
};

/** A phone shows about this much of a notification's title and text, so these hold for every announcement. */
export const ANNOUNCE_TITLE_MAX = 50;
/** The text's limit for a banner or Discord post. */
export const ANNOUNCE_BODY_MAX = 280;
/** …and when it's also pushed (what a phone shows in a notification). */
export const ANNOUNCE_PUSH_BODY_MAX = 120;
/** A banner is up for at most a week. */
export const BANNER_MAX_MS = 7 * 86_400_000;
/** …and can be set to start at most a week ahead. */
export const BANNER_AHEAD_MS = 7 * 86_400_000;
/** Kept 90 days, like messages (decision 40). */
export const ANNOUNCE_KEEP_MS = 90 * 86_400_000;

export interface AnnounceTemplate {
  id: string;
  label: string;
  level: AnnounceLevel;
  title: string;
  body: string;
}

/** The banner as every game page gets it (in the probe's snapshot). Times are real ms, not the probe's clock. */
export interface Announcement {
  id: number;
  level: AnnounceLevel;
  title: string;
  body: string;
  startsAt: number;
  endsAt: number;
}

/**
 * Does this browser show the banner now? Not before it starts or after it ends, not once closed on this device, not
 * in safe mode (the Ping matters more), and never over THRUST in the signal's final 60 seconds.
 */
export function bannerShows(a: Announcement | null | undefined, realNow: number, closed: readonly number[], o: { safe: boolean; urgent: boolean }): boolean {
  if (!a) return false;
  if (realNow < a.startsAt || realNow >= a.endsAt) return false;
  if (closed.includes(a.id)) return false;
  return !o.safe && !o.urgent;
}

/** Is the banner up right now for everyone (started, not ended)? While it is, it has the Early Beta banner's place. */
export function bannerLive(a: Announcement | null | undefined, realNow: number): boolean {
  return !!a && realNow >= a.startsAt && realNow < a.endsAt;
}

/**
 * Personal data that mustn't go to everyone: an email address, or something shaped like an account or device id (a
 * UUID, an account key, or a long random token). Returns what was found, or null.
 */
export function personalData(text: string): string | null {
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return "an email address";
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(text)) return "an id";
  if (/\ba:[\w-]{6,}/.test(text)) return "an account key";
  // A long run of letters and digits mixed (a token or id), not a long ordinary word.
  for (const w of text.match(/[A-Za-z0-9_-]{20,}/g) ?? []) if (/\d/.test(w) && /[A-Za-z]/.test(w)) return "an id";
  return null;
}

/** Where an announcement went. */
export interface AnnounceChannels {
  banner: boolean;
  push: boolean;
  discord: boolean;
}

/** One sent announcement, as /admin lists it. */
export interface AdminAnnouncement {
  id: number;
  at: number;
  admin: string;
  reason: string;
  level: AnnounceLevel;
  title: string;
  body: string;
  channels: AnnounceChannels;
  startsAt: number | null;
  endsAt: number | null;
  takenDownAt: number | null;
  /** Browsers the push reached so far (null: no push). */
  pushSent: number | null;
  discordTone: "blue" | "orange" | null;
}

/** GET /api/admin/announce. */
export interface AnnounceView {
  /** The banner that's set (up now, or waiting to start), or null. */
  banner: Announcement | null;
  recent: AdminAnnouncement[];
  /** Before a push: browsers with News on, and how many of them are already at today's limit. */
  reach: { newsOn: number; atLimit: number; available: boolean };
  discordSetUp: boolean;
  templates: AnnounceTemplate[];
  templatesApproved: string | null;
}

/** POST /api/admin/announce-send. */
export interface AnnounceSend {
  title: string;
  body: string;
  level: AnnounceLevel;
  channels: AnnounceChannels;
  /** Banner: real ms, or null for now. */
  startsAt?: number | null;
  endsAt?: number;
  discordTone?: "blue" | "orange";
  reason: string;
}
