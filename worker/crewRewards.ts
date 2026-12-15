// Phase S3 (prompts 253-254, decisions 67-71): crew rewards.
//
// A recruit (S2, worker/probe.ts convertRecruit) becomes a rewarded recruit when the new player has signed in and
// played on PLAY_DAYS UTC days within WINDOW_DAYS of arriving through the link, and wasn't on the recruiter's network
// on any day both played (player_nets: the caps' per-day keyed hash, kept 21 days, only for players with a recruit
// row). The hourly cron decides them (crewRewardsTick). Then:
//   - the recruiter gets an inbox gift of credits (an hour of their auto-thrust, at least RECRUITER_FLOOR);
//   - at 3, 10 and 25 rewarded recruits, an exclusive cosmetic (cosmetics_extra) and a message;
//   - same network: no reward, a flag for mission control; past WEEK_CAP in 7 days: no reward.
// The new player gets a welcome boost (an inbox gift) at their first sign-in through a link (welcomeRecruit).
// Never shared probe distance (decision 70).

import wording from "../content/crew-rewards.json";
import {
  CREW_MILESTONES,
  PLAY_DAYS,
  WEEK_CAP,
  WELCOME_CREDITS,
  WINDOW_DAYS,
  recruiterCredits,
} from "../shared/crewRewards";
import { todayNetHash } from "./caps";
import { raiseFlag } from "./flags";

const DAY_MS = 86_400_000;
const NETS_KEEP_DAYS = 21;
const fill = (t: string, f: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(f[k] ?? `{${k}}`));
const int = (n: number) => n.toLocaleString("en-GB");
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function probe(env: Env) {
  return env.PROBE.get(env.PROBE.idFromName("mission"));
}

/** An inbox message from mission control with a gift of credits (A2b's messages), and the envelope on their screens. */
async function gift(env: Env, key: string, title: string, body: string, credits: number | null, reason: string) {
  await env.DB.prepare(
    `INSERT INTO messages (to_key, title, body, template, gift_credits, gift_badge, at, admin, reason) VALUES (?, ?, ?, NULL, ?, NULL, ?, 'crew rewards', ?)`,
  )
    .bind(key, title, body, credits, Date.now(), reason)
    .run();
  await probe(env)
    .adminReconnect([key], key.startsWith("a:") ? [] : [key])
    .catch(() => {});
}

/**
 * Notes today's network for a player taking part in crew rewards (a recruiter with a recruit still to decide, or a
 * recruit device). Everyone else: one indexed read, nothing written. Never throws.
 */
export async function notePlayerNet(env: Env, request: Request, deviceId: string, accountId: string | null): Promise<void> {
  try {
    if (!env.DEVICE_SECRET) return;
    const key = accountId ? `a:${accountId}` : deviceId;
    const since = Date.now() - (WINDOW_DAYS + 1) * DAY_MS;
    const r = await env.DB.prepare(
      `SELECT 1 FROM recruits WHERE arrived_at > ? AND reward IS NULL AND (device_id = ? OR recruiter_key = ? OR recruiter_key = ?) LIMIT 1`,
    )
      .bind(since, deviceId, key, deviceId)
      .first();
    if (!r) return;
    const { day, hash } = await todayNetHash(request, env.DEVICE_SECRET);
    const keys = accountId ? [key, deviceId] : [deviceId];
    await env.DB.batch(keys.map((k) => env.DB.prepare(`INSERT OR IGNORE INTO player_nets (day, player_key, net_hash) VALUES (?, ?, ?)`).bind(day, k, hash)));
  } catch (err) {
    console.error("player net not noted", err);
  }
}

/** How many rewarded recruits this player has (the mission line, the milestones). */
export async function rewardedCount(env: Env, key: string): Promise<number> {
  const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM recruits WHERE recruiter_key = ? AND reward = 'rewarded'`)
    .bind(key)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

/** The new player's welcome boost: once per account, at its first sign-in from a device that came through a link. */
export async function welcomeRecruit(env: Env, deviceId: string, accountId: string): Promise<void> {
  try {
    const row = await env.DB.prepare(
      `SELECT r.arrived_at, r.recruiter_key, r.welcome_at, a.created_at FROM recruits r, accounts a
       WHERE r.device_id = ? AND a.id = ?`,
    )
      .bind(deviceId, accountId)
      .first<{ arrived_at: number; recruiter_key: string; welcome_at: number | null; created_at: number }>();
    // Only a new account (made after the arrival), never the recruiter's own, and once.
    if (!row || row.welcome_at || row.created_at < row.arrived_at || row.recruiter_key === `a:${accountId}`) return;
    const already = await env.DB.prepare(
      `SELECT 1 FROM recruits WHERE welcome_at IS NOT NULL AND device_id IN (SELECT id FROM devices WHERE account_id = ?) LIMIT 1`,
    )
      .bind(accountId)
      .first();
    if (already) return;
    const now = Date.now();
    const claimed = await env.DB.prepare(`UPDATE recruits SET welcome_at = ? WHERE device_id = ? AND welcome_at IS NULL`).bind(now, deviceId).run();
    if (!claimed.meta.changes) return;
    const w = wording.welcome;
    await gift(env, `a:${accountId}`, w.title, fill(w.body, { credits: int(WELCOME_CREDITS) }), WELCOME_CREDITS, "S3: welcome boost (came through a crew link)");
  } catch (err) {
    console.error("welcome boost failed", err);
  }
}

type Candidate = { device_id: string; recruiter_key: string; arrived_at: number; account_id: string };

/** The hourly decision: every recruit not decided yet, inside its window. Returns what it decided. */
export async function crewRewardsTick(env: Env): Promise<{ rewarded: number; sameNetwork: number; overWeek: number }> {
  const out = { rewarded: 0, sameNetwork: 0, overWeek: 0 };
  await probe(env)
    .flushNow()
    .catch((err) => console.error("crew rewards: flush failed", err)); // today's play reaches daily_km first
  const now = Date.now();
  const db = env.DB;
  const rows = await db
    .prepare(
      `SELECT r.device_id, r.recruiter_key, r.arrived_at, d.account_id FROM recruits r JOIN devices d ON d.id = r.device_id
       WHERE r.status = 'recruit' AND r.reward IS NULL AND d.account_id IS NOT NULL AND r.arrived_at > ?
       ORDER BY r.arrived_at LIMIT 200`,
    )
    .bind(now - (WINDOW_DAYS + 1) * DAY_MS)
    .all<Candidate>();
  for (const c of rows.results) {
    try {
      const last = dayOf(c.arrived_at + WINDOW_DAYS * DAY_MS);
      const days = await db
        .prepare(
          `SELECT COUNT(DISTINCT day) AS n FROM daily_km
           WHERE (device_id = ? OR account_id = ?) AND (taps > 0 OR km > 0) AND day >= ? AND day <= ?`,
        )
        .bind(c.device_id, c.account_id, dayOf(c.arrived_at), last)
        .first<{ n: number }>();
      if ((days?.n ?? 0) < PLAY_DAYS) continue;
      out[await decide(env, c, now)]++;
    } catch (err) {
      console.error("crew reward failed", c.device_id, err);
    }
  }
  return out;
}

async function decide(env: Env, c: Candidate, now: number): Promise<"rewarded" | "sameNetwork" | "overWeek"> {
  const db = env.DB;
  const recruitKeys = [c.device_id, `a:${c.account_id}`];
  // The recruiter's keys: the key, and (an account) its devices, as either may have been noted.
  const rk = c.recruiter_key;
  const recruiterKeys = rk.startsWith("a:")
    ? [rk, ...(await db.prepare(`SELECT id FROM devices WHERE account_id = ?`).bind(rk.slice(2)).all<{ id: string }>()).results.map((d) => d.id)]
    : [rk];
  const q = (n: number) => Array(n).fill("?").join(",");
  const same = await db
    .prepare(
      `SELECT a.day FROM player_nets a JOIN player_nets b ON a.day = b.day AND a.net_hash = b.net_hash
       WHERE a.player_key IN (${q(recruitKeys.length)}) AND b.player_key IN (${q(recruiterKeys.length)}) LIMIT 1`,
    )
    .bind(...recruitKeys, ...recruiterKeys)
    .first<{ day: number }>();
  const name = (await db.prepare(`SELECT name FROM accounts WHERE id = ?`).bind(c.account_id).first<{ name: string }>())?.name ?? "A new crewmate";

  if (same) {
    await mark(env, c.device_id, "same-network", now, null);
    await raiseFlag(env, {
      kind: "crew-network",
      subject: c.device_id,
      playerKey: rk,
      evidence: { kind: "crew-network", day: new Date(same.day * DAY_MS).toISOString().slice(0, 10), recruitKey: `a:${c.account_id}`, recruitName: name },
    });
    return "sameNetwork";
  }
  const week = await db
    .prepare(`SELECT COUNT(*) AS n FROM recruits WHERE recruiter_key = ? AND reward = 'rewarded' AND rewarded_at > ?`)
    .bind(rk, now - 7 * DAY_MS)
    .first<{ n: number }>();
  if ((week?.n ?? 0) >= WEEK_CAP) {
    await mark(env, c.device_id, "over-week", now, null);
    return "overWeek";
  }

  const p = await db
    .prepare(`SELECT cold, ion, sail, hands, chant, patches FROM progress WHERE device_id = ?`)
    .bind(rk)
    .first<{ cold: number; ion: number; sail: number; hands: number; chant: number; patches: number }>();
  const credits = recruiterCredits(
    { cold: p?.cold ?? 0, ion: p?.ion ?? 0, sail: p?.sail ?? 0, hands: p?.hands ?? 0, chant: p?.chant ?? 0 },
    p?.patches ?? 0,
  );
  if (!(await mark(env, c.device_id, "rewarded", now, credits))) return "rewarded"; // decided elsewhere meanwhile
  const w = wording.recruiter;
  await gift(env, rk, fill(w.title, { name }), fill(w.body, { name, days: PLAY_DAYS, credits: int(credits) }), credits, `S3: rewarded recruit ${c.device_id}`);

  const n = await rewardedCount(env, rk);
  for (const m of CREW_MILESTONES) {
    if (n < m.n) continue;
    const added = await db
      .prepare(`INSERT OR IGNORE INTO cosmetics_extra (player_key, item, source, earned_at) VALUES (?, ?, ?, ?)`)
      .bind(rk, m.id, `crew-${m.n}`, now)
      .run();
    if (added.meta.changes) {
      const t = wording.milestone;
      await gift(env, rk, fill(t.title, { cosmetic: m.name }), fill(t.body, { n: m.n, cosmetic: m.name }), null, `S3: ${m.n} rewarded recruits`);
    }
  }
  return "rewarded";
}

/** Decides one recruit, once (true if this call did). */
async function mark(env: Env, deviceId: string, reward: string, now: number, credits: number | null): Promise<boolean> {
  const r = await env.DB.prepare(`UPDATE recruits SET reward = ?, rewarded_at = ?, reward_credits = ? WHERE device_id = ? AND reward IS NULL`)
    .bind(reward, now, credits, deviceId)
    .run();
  return r.meta.changes > 0;
}

/** Daily: networks older than 21 days go. */
export async function prunePlayerNets(env: Env): Promise<void> {
  await env.DB.prepare(`DELETE FROM player_nets WHERE day < ?`).bind(Math.floor(Date.now() / DAY_MS) - NETS_KEEP_DAYS).run();
}
