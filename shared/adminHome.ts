// Prompt 394 (admin A, stage 2): what the admin's Overview and Community get from the Worker (worker/adminHome.ts).

export interface AdminLink {
  name: string;
  url: string;
}

/** A date to get ready for (content/admin-home.json). */
export interface AdminUpcoming {
  id: string;
  title: string;
  at: number;
  text: string;
  steps: string[];
}

export const HAPPENED_GROUPS = ["players", "mission", "admin"] as const;
export type HappenedGroup = (typeof HAPPENED_GROUPS)[number];

/** One line of "What's happened". */
export interface Happened {
  at: number;
  /** `at` is the mission's clock (the log), which the Game page can move ahead of the real one. */
  missionClock?: true;
  group: HappenedGroup;
  /** "New player", "Milestone", "Save state"... */
  what: string;
  text: string;
  /** The player it's about, to open. */
  player?: { key: string; name: string };
}

/** GET /api/admin/home */
export interface AdminHome {
  links: AdminLink[];
  /** What to do when something goes wrong (docs/runbook.md on GitHub), and the full backups: where, and the newest one's day. */
  runbook: string;
  backups: { url: string; newest: string };
  upcoming: AdminUpcoming[];
  /** Newest first, up to HAPPENED_MAX from each group. */
  happened: Happened[];
}
export const HAPPENED_MAX = 20;

/** GET /api/admin/discord-room: the server's public counts. `at` is when Discord gave them; null if it never has. */
export interface DiscordRoom {
  members: number | null;
  online: number | null;
  at: number | null;
}

/** The counts in Discord's public invite answer (?with_counts=true), or null if they aren't there. */
export function roomCounts(answer: unknown): { members: number; online: number } | null {
  const a = answer as { approximate_member_count?: unknown; approximate_presence_count?: unknown } | null;
  const members = a?.approximate_member_count;
  const online = a?.approximate_presence_count;
  return typeof members === "number" && typeof online === "number" && members >= 0 && online >= 0 ? { members, online } : null;
}

/** The invite's code: "https://discord.gg/abc" → "abc". */
export function inviteCode(url: string): string | null {
  return /^https:\/\/(?:discord\.gg|discord\.com\/invite)\/([\w-]+)$/.exec(url)?.[1] ?? null;
}
