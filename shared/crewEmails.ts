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
