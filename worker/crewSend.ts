// Phase 8d-2 (prompts 217-218): the three crew emails (halfway, the landing burn, arrival) to accounts that opted in.
//
// The Probe calls queueCrew() at each moment: one email_sends row per opted-in account (status queued; an account with
// the game open during the burn is skipped), and it keeps the moment (CrewMoment) in its own crew_job table. Its alarm
// then calls crewBatch() every few seconds until the queue is empty. Each email's own numbers are read from D1 when it
// is sent. The wording is content/crew-emails.json; until Nav approves it, production sends nothing (locally nothing
// is ever sent: the Probe keeps the emails in its crew_outbox for /admin and scripts/check-crew-sends.mjs).

import copy from "../content/crew-emails.json";
import { stop as campaignStop, stopName } from "../shared/campaign";
import { CREW_BANDS, type CrewEmailKind, type CrewEmailOut, type CrewMoment } from "../shared/crewEmails";
import { MEDAL_NAMES, type Medal } from "../shared/medals";
import { PREVIEW_IMAGES } from "../shared/share";
import { kmMi } from "../shared/units";
import { crewLayout, unsubscribeLinks, type CrewContent } from "./crewEmails";
import { sendCrewEmail } from "./email";

const intFmt = new Intl.NumberFormat("en-GB");
const int = (n: number) => intFmt.format(Math.floor(Math.max(0, n)));
const count = (n: number, one: string, many: string) => `${int(n)} ${n === 1 ? one : many}`;
const fill = (t: string, f: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(f[k] ?? `{${k}}`));
const medalName = (m: string) => MEDAL_NAMES[m as Medal] ?? m;

/** The date Nav approved the wording, or null for a draft. */
export function crewApproved(): string | null {
  return (copy as { approved: string | null }).approved;
}

/** Locally (DEV_SIGN_IN_LINKS) nothing is really sent, so a draft can be tried; in production it must be approved. */
export function crewDev(env: Env): boolean {
  return env.DEV_SIGN_IN_LINKS === "1";
}

export function crewCanQueue(env: Env): boolean {
  return crewApproved() !== null || crewDev(env);
}

/** Accounts with an active ban get no crew emails. */
const BANNED = `SELECT substr(player_key, 3) FROM moderation
  WHERE kind = 'ban' AND lifted_at IS NULL AND (until IS NULL OR until > ?) AND player_key LIKE 'a:%'`;

/** Queues the moment's email for everyone opted in; `skip` (accounts with the game open) are recorded as skipped. */
export async function queueCrew(env: Env, missionId: number, kind: CrewEmailKind, skip: string[]): Promise<number> {
  const now = Date.now();
  const db = env.DB;
  await db
    .prepare(
      `INSERT OR IGNORE INTO email_sends (account_id, mission_id, kind, status, queued_at)
       SELECT id, ?, ?, 'queued', ? FROM accounts WHERE email_updates = 1 AND email IS NOT NULL AND id NOT IN (${BANNED})`,
    )
    .bind(missionId, kind, now, now)
    .run();
  for (let i = 0; i < skip.length; i += 50) {
    const part = skip.slice(i, i + 50);
    await db
      .prepare(
        `UPDATE email_sends SET status = 'skipped' WHERE mission_id = ? AND kind = ? AND status = 'queued' AND queued_at = ?
           AND account_id IN (${part.map(() => "?").join(",")})`,
      )
      .bind(missionId, kind, now, ...part)
      .run();
  }
  const r = await db
    .prepare(`SELECT COUNT(*) AS n FROM email_sends WHERE mission_id = ? AND kind = ? AND status = 'queued'`)
    .bind(missionId, kind)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

/** Everything still queued for the moment becomes skipped (too late, or the sender isn't set up). */
export async function dropCrew(env: Env, missionId: number, kind: CrewEmailKind, status: "skipped" | "failed"): Promise<void> {
  await env.DB.prepare(`UPDATE email_sends SET status = ? WHERE mission_id = ? AND kind = ? AND status = 'queued'`).bind(status, missionId, kind).run();
}

export interface CrewBatchResult {
  sent: number;
  /** More are waiting. */
  more: boolean;
  /** Cloudflare asked us to slow down: wait, then carry on. */
  limit: boolean;
  /** The sender isn't set up: the rest were marked failed. */
  off: boolean;
  /** Locally: the emails that would have gone. */
  previews: (CrewEmailOut & { accountId: string })[];
}

/** One batch of the moment's queued emails. */
export async function crewBatch(env: Env, m: CrewMoment, size: number): Promise<CrewBatchResult> {
  const db = env.DB;
  const out: CrewBatchResult = { sent: 0, more: false, limit: false, off: false, previews: [] };
  // Changed their mind (or deleted, or banned) since it was queued.
  await db
    .prepare(
      `UPDATE email_sends SET status = 'skipped' WHERE mission_id = ? AND kind = ? AND status = 'queued'
         AND account_id NOT IN (SELECT id FROM accounts WHERE email_updates = 1 AND email IS NOT NULL AND id NOT IN (${BANNED}))`,
    )
    .bind(m.missionId, m.kind, Date.now())
    .run();
  const rows = (
    await db
      .prepare(`SELECT account_id AS id FROM email_sends WHERE mission_id = ? AND kind = ? AND status = 'queued' ORDER BY queued_at, account_id LIMIT ?`)
      .bind(m.missionId, m.kind, size + 1)
      .all<{ id: string }>()
  ).results;
  out.more = rows.length > size;
  const mark = (id: string, status: string) =>
    db
      .prepare(`UPDATE email_sends SET status = ?, sent_at = ? WHERE account_id = ? AND mission_id = ? AND kind = ?`)
      .bind(status, Date.now(), id, m.missionId, m.kind)
      .run();
  for (const { id } of rows.slice(0, size)) {
    const mail = await buildCrewEmail(env, m, id);
    if (!mail) {
      await mark(id, "skipped");
      continue;
    }
    if (crewDev(env)) {
      out.previews.push({ accountId: id, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html });
      await mark(id, "sent");
      out.sent++;
      continue;
    }
    const r = await sendCrewEmail(env, mail);
    if (r.ok) {
      await mark(id, "sent");
      out.sent++;
    } else if (r.why === "limit") {
      out.limit = true;
      out.more = true;
      return out;
    } else if (r.why === "off") {
      await dropCrew(env, m.missionId, m.kind, "failed");
      out.off = true;
      out.more = false;
      return out;
    } else await mark(id, "failed");
  }
  return out;
}

/** Which band of the crew `km` is in ("top 10%"), or null. `cuts` are the least km in each of CREW_BANDS. */
export function crewBand(km: number, cuts: number[]): string | null {
  if (!(km > 0)) return null;
  const i = cuts.findIndex((c) => km >= c);
  return i >= 0 ? (copy.bands[i] ?? null) : null;
}

/** The least km in each of CREW_BANDS, from everyone's km on the leg (any order). */
export function crewCuts(kms: number[]): number[] {
  const sorted = [...kms].sort((a, b) => b - a);
  if (sorted.length === 0) return [];
  return CREW_BANDS.map((f) => sorted[Math.max(0, Math.ceil(sorted.length * f) - 1)]);
}

const image = (name: string) => `/share/${(PREVIEW_IMAGES as readonly string[]).includes(name) ? name : "default"}.png`;

/**
 * One account's email for the moment (the account's own numbers read now), or null if the account is gone.
 * `to` (/admin): send it to another address (or null: the account's), with `unsubFor`'s unsubscribe link (null: an example).
 */
export async function buildCrewEmail(
  env: Env,
  m: CrewMoment,
  accountId: string,
  to?: { email: string | null; unsubFor: string | null },
): Promise<(CrewEmailOut & { unsubscribe: string }) | null> {
  const db = env.DB;
  const acc = await db.prepare(`SELECT email FROM accounts WHERE id = ?`).bind(accountId).first<{ email: string | null }>();
  const address = to?.email ?? acc?.email ?? null;
  if (!address) return null;
  const links = to
    ? to.unsubFor
      ? await unsubscribeLinks(env, to.unsubFor)
      : { page: `${env.SITE_URL}/unsubscribe`, oneClick: `${env.SITE_URL}/api/email/unsubscribe` }
    : await unsubscribeLinks(env, accountId);
  const dest = stopName(m.stop);
  const play = `${env.SITE_URL}/play`;
  let subject: string;
  let c: CrewContent;
  if (m.kind === "halfway") {
    const t = copy.halfway;
    const [mine, pings, votes] = await db.batch([
      db.prepare(`SELECT COALESCE(SUM(km), 0) AS km, COALESCE(SUM(taps), 0) AS taps FROM daily_km WHERE account_id = ? AND day >= ?`).bind(accountId, m.startDay),
      db.prepare(`SELECT COUNT(*) AS n FROM pings WHERE account_id = ? AND mission_id = ?`).bind(accountId, m.missionId),
      db.prepare(`SELECT COUNT(*) AS n FROM votes WHERE account_id = ? AND at >= ?`).bind(accountId, m.startedAt),
    ]);
    const me = (mine.results[0] ?? { km: 0, taps: 0 }) as { km: number; taps: number };
    const nPings = (pings.results[0] as { n: number } | undefined)?.n ?? 0;
    const nVotes = (votes.results[0] as { n: number } | undefined)?.n ?? 0;
    const paras = [fill(t.crew, { probe: m.probe, km: kmMi(m.km), crew: int(m.crew) })];
    if (m.pace) {
      const days = Math.max(1, Math.ceil(m.pace.gapDays));
      paras.push(
        m.pace.medal === "gold"
          ? t.paceGold
          : fill(t.pace, { medal: medalName(m.pace.medal), target: medalName(m.pace.target), days: count(days, "day", "days") }),
      );
    }
    if (me.taps > 0) {
      paras.push(fill(t.you, { km: kmMi(me.km), taps: int(me.taps), pings: count(nPings, "ping", "pings"), votes: count(nVotes, "vote", "votes") }));
      const band = crewBand(me.km, m.cuts);
      if (band) paras.push(fill(t.rank, { band }));
    } else paras.push(t.notYet);
    subject = fill(t.subject, { dest });
    c = { title: fill(t.title, { dest }), paragraphs: paras, button: { label: t.button, href: play }, image: image(`milestone-${m.milestone}`) };
  } else if (m.kind === "burn") {
    const t = copy.burn;
    const time = new Date(m.landAt).toISOString().slice(11, 16);
    subject = fill(t.subject, { probe: m.probe, dest });
    c = {
      title: t.title,
      paragraphs: [fill(t.body, { probe: m.probe, dest, time, km: kmMi(m.target) })],
      button: { label: t.button, href: play },
      image: image("burn"),
    };
  } else {
    const t = copy.arrival;
    const mine = await db
      .prepare(`SELECT km, taps FROM mission_crew WHERE mission_id = ? AND account_id = ?`)
      .bind(m.missionId, accountId)
      .first<{ km: number; taps: number }>();
    const paras = [fill(t.crew, { day: int(m.day), crew: int(m.crew), probe: m.probe, taps: int(m.taps), medal: medalName(m.medal) })];
    const tech = campaignStop(m.stop)?.tech;
    if (tech) paras.push(fill(t.tech, { tech: tech.name, effect: tech[m.medal as Medal] ?? "" }));
    paras.push(mine && mine.taps > 0 ? fill(t.you, { km: kmMi(mine.km), taps: int(mine.taps) }) : t.missed);
    const after = m.vote ? [t.vote] : m.next ? [fill(t.next, { next: stopName(m.next) })] : [];
    subject = fill(t.subject, { dest });
    c = {
      title: fill(t.title, { dest }),
      paragraphs: paras,
      list: m.top.length > 0 ? { title: t.topTitle, items: m.top.map((r, i) => fill(t.topLine, { n: i + 1, name: r.name, km: kmMi(r.km) })) } : undefined,
      after,
      button: m.vote
        ? { label: fill(t.voteButton, { a: stopName(m.vote[0]), b: stopName(m.vote[1]) }), href: play }
        : { label: t.nextButton, href: play },
      image: image(`arrival-${m.stop}`),
    };
  }
  const { text, html } = crewLayout(env, c, links.page);
  return { to: address, subject, text, html, unsubscribe: links.oneClick };
}
