// Phase 8d (decisions 22–25): crew emails. Opt-in mission updates for accounts (halfway, the landing burn, arrival),
// from crew@onesmallclick.io, with one-click unsubscribe. 8d-1 is the consent, unsubscribe and the test send;
// 8d-2 sends the three emails.

/** Where a player said yes or no. */
export type CrewEmailSource = "name-picker" | "account" | "home-card" | "unsubscribe";

export const CREW_EMAIL_SOURCES: CrewEmailSource[] = ["name-picker", "account", "home-card"];

/** The emails 8d-2 sends, at most one of each per account per leg. */
export type CrewEmailKind = "halfway" | "burn" | "arrival";

/** The wording players see (the box approved by Nav, prompt 159). */
export const CREW_EMAIL_TEXT = {
  box: "Email me mission updates (a few a month)",
  boxSmall: "When the probe passes halfway, when the landing burn starts, and when it arrives. Stop any time.",
  cardLabel: "MISSION UPDATES",
  cardText:
    "Want an email when the probe passes halfway, when the landing burn starts, and when it arrives? A few a month, and you can stop them any time.",
  cardYes: "Yes, email me",
  cardNo: "No thanks",
  accountLabel: "CREW EMAILS",
  accountOn: "You get mission updates by email: halfway, the landing burn and arrival. A few a month.",
  accountOff: "Get an email when the probe passes halfway, when the landing burn starts, and when it arrives. A few a month.",
} as const;

/** POST /api/auth/email-updates. */
export type EmailUpdatesBody = { on: boolean; source: CrewEmailSource } | { dismiss: true };

/** POST /api/email/unsubscribe. */
export type UnsubscribeResult = { ok: true; email: string | null } | { ok: false; reason: "invalid" };

/** GET /api/admin/crew-emails: who has opted in. */
export interface CrewEmailsReport {
  accounts: number;
  optedIn: number;
  saidNo: number;
  notAsked: number;
  unsubscribed: number;
  /** The sender, or null if the crew email binding isn't set up. */
  from: string | null;
}

/** POST /api/admin/crew-email-test. Locally (no real sending) the email comes back in `preview`. */
export type CrewTestResult =
  | { ok: true; to: string; preview?: { subject: string; text: string; unsubscribe: string } }
  | { ok: false; error: string };

// ---------- Phase 8d-2: the three emails ----------

/** Sending: a batch every few seconds from the Probe's alarm (the burn's faster: it only lasts an hour). */
export const CREW_BATCH = 20;
export const CREW_BATCH_GAP_MS = 10_000;
export const CREW_BURN_BATCH = 50;
export const CREW_BURN_GAP_MS = 2_000;
/** Cloudflare said slow down (or the day's limit): wait this long, then carry on. */
export const CREW_LIMIT_WAIT_MS = 10 * 60_000;
/** An email still unsent this long after its moment is dropped (the burn's is over within the hour). */
export const CREW_STALE_MS: Record<CrewEmailKind, number> = { halfway: 24 * 3_600_000, burn: 45 * 60_000, arrival: 24 * 3_600_000 };
/** The crew bands for "That puts you in the top 10% of the crew" (fractions of the crew, best first). */
export const CREW_BANDS = [0.01, 0.05, 0.1, 0.25, 0.5];

/** What the Probe knew at the moment (saved with the job, so every email in it tells the same story). */
export type CrewMoment =
  | {
      kind: "halfway";
      missionId: number;
      stop: string;
      probe: string;
      /** The leg's km flown, and the crew who've pushed on it so far. */
      km: number;
      crew: number;
      /** The medal pace at the moment, or null without an estimate (paused). */
      pace: { medal: string; target: string; gapDays: number } | null;
      /** The km at each of CREW_BANDS (the least km still in that band), for "top 10%". */
      cuts: number[];
      /** The leg's first UTC day, and its start (mission clock), for each player's own numbers. */
      startDay: string;
      startedAt: number;
      milestone: string;
    }
  | { kind: "burn"; missionId: number; stop: string; probe: string; landAt: number; target: number }
  | {
      kind: "arrival";
      missionId: number;
      stop: string;
      probe: string;
      day: number;
      crew: number;
      taps: number;
      medal: string;
      top: { name: string; km: number }[];
      /** The destination vote's two stops (ids), or null when the next leg launched straight away. */
      vote: [string, string] | null;
      next: string | null;
    };

/** One email, as sent or previewed. */
export interface CrewEmailOut {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** GET /api/admin/crew-email-sends: each moment's numbers (latest first). */
export interface CrewSendsReport {
  approved: string | null;
  rows: { missionId: number; kind: CrewEmailKind; queued: number; sent: number; failed: number; skipped: number; firstAt: number; lastSentAt: number | null }[];
}

/** POST /api/admin/crew-email-preview { kind, account?, send? }. */
export type CrewPreviewResult = { ok: true; email: CrewEmailOut; sent?: boolean } | { ok: false; error: string };
