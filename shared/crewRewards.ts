// Phase S3 (prompts 253-254, decisions 67-71): crew rewards, a reward for bringing a crewmate. Both the app and the
// Worker use this. Never paid in shared probe distance (decision 70): credits for the players' own games, and looks.

import wording from "../content/crew-rewards.json";
import { autoKmS, type UpgradeLevels } from "./upgrades";

/** UTC days a recruit must play on, within `WINDOW_DAYS` of arriving through the link (decision 67). */
export const PLAY_DAYS = 2;
export const WINDOW_DAYS = 14;
/** Rewarded recruits a player can get in any 7 days (decision 70). */
export const WEEK_CAP = 5;
/** The recruiter's gift: an hour of their own auto-thrust (1 km = 1 credit), at least this (decision 68). */
export const RECRUITER_HOURS = 1;
export const RECRUITER_FLOOR = 3_000;
/** The new player's welcome boost, at their first sign-in through a link. */
export const WELCOME_CREDITS = 2_000;

/** The milestones (decision 69): cosmetics you can't get any other way. */
export const CREW_MILESTONES: { n: number; id: string; slot: "trail" | "paint" | "sky"; name: string }[] = [
  { n: 3, id: "crew-leader", slot: "trail", name: "Crew Leader trail" },
  { n: 10, id: "mission-control", slot: "paint", name: "Mission Control paint" },
  { n: 25, id: "signal-orange", slot: "sky", name: "Signal Orange sky" },
];

/** The recruiter's gift for one rewarded recruit, from their upgrades. */
export function recruiterCredits(levels: UpgradeLevels, patches: number): number {
  return Math.max(RECRUITER_FLOOR, Math.round(autoKmS(levels, patches) * 3600 * RECRUITER_HOURS));
}

/** The next milestone from this many rewarded recruits, or null past the last. */
export function nextMilestone(rewarded: number) {
  return CREW_MILESTONES.find((m) => rewarded < m.n) ?? null;
}

export type RecruitReward = "rewarded" | "same-network" | "over-week";

const fill = (t: string, f: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(f[k] ?? `{${k}}`));

/** "Bring a crewmate · 1 of 3 · next: Crew Leader trail" (the crew card and the profile). */
export function crewMissionLine(rewarded: number): string {
  const next = nextMilestone(rewarded);
  return next
    ? fill(wording.mission, { n: rewarded.toLocaleString("en-GB"), target: next.n, next: next.name })
    : fill(wording.missionDone, { n: rewarded.toLocaleString("en-GB") });
}

/** The rule, one sentence. */
export const CREW_RULE = fill(wording.rule, { days: PLAY_DAYS, window: WINDOW_DAYS });
