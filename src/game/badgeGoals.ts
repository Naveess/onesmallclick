import { BADGE_INFO, CLICK_BADGE_IDS, KEEPER_DAYS, KEEPER_IDS, RECRUITER_IDS, type BadgeId } from "../../shared/badges";
import { CLICK_BADGES } from "../../shared/clicks";
import { RECRUITER_LEVELS } from "../../shared/share";
import { int } from "./format";

// Prompt 371: how close you are to each badge, for the profile's Next badges and the bars on the badges still to earn.

export interface BadgeCounts {
  clicks: number;
  streak: number;
  recruits: number;
}

export interface BadgeGoal {
  id: BadgeId;
  name: string;
  /** What's left to do. */
  todo: string;
  have?: number;
  need?: number;
}

/** What you have and what the badge needs, for the badges the game can count here; null for the rest. */
export function badgeCount(id: BadgeId, c: BadgeCounts): { have: number; need: number } | null {
  const at = (ids: BadgeId[], needs: readonly number[], have: number) => {
    const i = ids.indexOf(id);
    return i < 0 ? null : { have: Math.min(have, needs[i]), need: needs[i] };
  };
  return (
    at(CLICK_BADGE_IDS, CLICK_BADGES.map((b) => b.clicks), c.clicks) ??
    at(KEEPER_IDS, KEEPER_DAYS, c.streak) ??
    at(RECRUITER_IDS, RECRUITER_LEVELS, c.recruits)
  );
}

const plural = (n: number, one: string) => `${int(n)} more ${one}${n === 1 ? "" : "s"}`;

/** The badges with nothing to count here, and how to get each. */
const TODO: [BadgeId, string][] = [
  ["first-ping", "Ping the probe once"],
  ["halfway", "Push before the probe is halfway"],
  ["night-shift", "Push between 2 and 5 am"],
  ["patch", "Hand over the shift"],
  ["voter-30", "Vote on 30 routes"],
];

/** The next badges to aim for, the closest first: the next step of each ladder, then the one-offs. */
export function nextBadges(have: Set<BadgeId>, c: BadgeCounts, most: number): BadgeGoal[] {
  const ladders: [BadgeId[], (left: number) => string][] = [
    [CLICK_BADGE_IDS, (n) => plural(n, "click")],
    [KEEPER_IDS, (n) => `Ping ${plural(n, "day")} in a row`],
    [RECRUITER_IDS, (n) => plural(n, "recruit")],
  ];
  const counted = ladders.flatMap(([ids, say]) => {
    const id = ids.find((b) => !have.has(b));
    const n = id && badgeCount(id, c);
    return id && n ? [{ id, name: BADGE_INFO[id].name, todo: say(Math.max(1, n.need - n.have)), ...n }] : [];
  });
  counted.sort((a, b) => b.have / b.need - a.have / a.need);
  const rest = TODO.filter(([id]) => !have.has(id)).map(([id, todo]) => ({ id, name: BADGE_INFO[id].name, todo }));
  return [...counted, ...rest].slice(0, most);
}
