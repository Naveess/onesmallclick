// Phase A2b-2 (prompts 165-166): announcements from mission control to everyone, from /admin › Messages (owner only).
//
// One title and one text, sent to any mix of: the banner (the Probe keeps the one that's set and sends it over every
// open socket at once; each browser shows it between its start and end), the push broadcast (a "news" push job in the
// Probe: batches of 30, at most 3 alerts a day per browser, only to browsers with the News switch on; worker/push.ts)
// and a Discord post (the Probe's queue: at most one post a minute). Each send is kept in D1 `announcements` for 90
// days and logged (announce-banner, announce-push, announce-discord; announce-down for taking a banner down).
// Nothing carrying an email address or anything shaped like an id is sent.
//
//   GET  /api/admin/announce       → AnnounceView
//   POST /api/admin/announce-send  AnnounceSend → AnnounceView
//   POST /api/admin/announce-down  { reason } → AnnounceView (takes the banner down now)

import {
  ANNOUNCE_BODY_MAX,
  ANNOUNCE_KEEP_MS,
  ANNOUNCE_LEVELS,
  ANNOUNCE_PUSH_BODY_MAX,
  ANNOUNCE_TITLE_MAX,
  BANNER_AHEAD_MS,
  BANNER_MAX_MS,
  personalData,
  type AdminAnnouncement,
  type AnnounceLevel,
  type AnnounceTemplate,
  type AnnounceView,
  type Announcement,
} from "../shared/announce";
import type { AdminWho } from "../shared/admin";
import { PUSH_MAX_PER_DAY } from "../shared/push";
import { adminLog } from "./admin";
import { cleanWebhook } from "./discord";
import announce from "../content/announce.json";

const ANNOUNCE_TEMPLATES = announce.templates as AnnounceTemplate[];
const ANNOUNCE_TEMPLATES_APPROVED: string | null = announce.approved;

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function probe(env: Env) {
  return env.PROBE.get(env.PROBE.idFromName("mission"));
}

class AnnounceError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

type Row = {
  id: number;
  at: number;
  admin: string;
  reason: string;
  level: string;
  title: string;
  body: string;
  banner: number;
  starts_at: number | null;
  ends_at: number | null;
  taken_down_at: number | null;
  push: number;
  push_sent: number | null;
  discord: number;
  discord_tone: string | null;
};

async function view(env: Env): Promise<AnnounceView> {
  const db = env.DB;
  const day = utcDay(Date.now());
  const [rows, reach] = await db.batch([
    db.prepare(`SELECT * FROM announcements ORDER BY at DESC LIMIT 20`),
    db
      .prepare(`SELECT COUNT(*) AS news_on, COALESCE(SUM(CASE WHEN sent_day = ? AND sent_today >= ? THEN 1 ELSE 0 END), 0) AS at_limit FROM push_subscriptions WHERE a_news = 1`)
      .bind(day, PUSH_MAX_PER_DAY),
  ]);
  const r = reach.results[0] as { news_on: number; at_limit: number } | undefined;
  const recent: AdminAnnouncement[] = (rows.results as Row[]).map((a) => ({
    id: a.id,
    at: a.at,
    admin: a.admin,
    reason: a.reason,
    level: a.level as AnnounceLevel,
    title: a.title,
    body: a.body,
    channels: { banner: !!a.banner, push: !!a.push, discord: !!a.discord },
    startsAt: a.starts_at,
    endsAt: a.ends_at,
    takenDownAt: a.taken_down_at,
    pushSent: a.push ? (a.push_sent ?? 0) : null,
    discordTone: a.discord ? ((a.discord_tone as "blue" | "orange") ?? "blue") : null,
  }));
  return {
    banner: await probe(env).announcement(),
    recent,
    reach: { newsOn: r?.news_on ?? 0, atLimit: r?.at_limit ?? 0, available: !!env.VAPID_PRIVATE_KEY },
    discordSetUp: !!cleanWebhook(env.DISCORD_WEBHOOK_URL),
    templates: ANNOUNCE_TEMPLATES,
    templatesApproved: ANNOUNCE_TEMPLATES_APPROVED,
  };
}

async function send(request: Request, env: Env, who: AdminWho): Promise<Response> {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = text(b.title);
  const body = text(b.body);
  const reason = text(b.reason).slice(0, 300);
  const level = ANNOUNCE_LEVELS.includes(b.level as AnnounceLevel) ? (b.level as AnnounceLevel) : null;
  const ch = (b.channels ?? {}) as Record<string, unknown>;
  const channels = { banner: ch.banner === true, push: ch.push === true, discord: ch.discord === true };
  if (!channels.banner && !channels.push && !channels.discord) throw new AnnounceError("Tick at least one: banner, push or Discord.");
  if (!level) throw new AnnounceError("Pick a level: info, warning or celebration.");
  if (title.length < 2 || title.length > ANNOUNCE_TITLE_MAX) throw new AnnounceError(`The title is 2 to ${ANNOUNCE_TITLE_MAX} characters.`);
  const bodyMax = channels.push ? ANNOUNCE_PUSH_BODY_MAX : ANNOUNCE_BODY_MAX;
  if (body.length < 2 || body.length > bodyMax)
    throw new AnnounceError(`The text is 2 to ${bodyMax} characters${channels.push ? " when it's pushed (what a phone shows)" : ""}.`);
  if (reason.length < 3) throw new AnnounceError("Say why (for the log).");
  const found = personalData(`${title}\n${body}`);
  if (found) throw new AnnounceError(`That looks like it has ${found} in it. Announcements go to everyone, so they can't carry anyone's details.`);

  const now = Date.now();
  let startsAt: number | null = null;
  let endsAt: number | null = null;
  if (channels.banner) {
    startsAt = b.startsAt === null || b.startsAt === undefined ? now : Number(b.startsAt);
    endsAt = Number(b.endsAt);
    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt)) throw new AnnounceError("The banner needs an end time.");
    startsAt = Math.max(now, Math.round(startsAt));
    endsAt = Math.round(endsAt);
    if (startsAt > now + BANNER_AHEAD_MS) throw new AnnounceError("A banner can start at most 7 days ahead.");
    if (endsAt <= startsAt + 60_000) throw new AnnounceError("The banner has to end after it starts.");
    if (endsAt - startsAt > BANNER_MAX_MS) throw new AnnounceError("A banner is up for at most 7 days.");
  }
  const discordTone = b.discordTone === "orange" ? "orange" : "blue";

  const db = env.DB;
  const res = await db
    .prepare(
      `INSERT INTO announcements (at, admin, reason, level, title, body, banner, starts_at, ends_at, push, discord, discord_tone)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(now, who.email, reason, level, title, body, +channels.banner, startsAt, endsAt, +channels.push, +channels.discord, channels.discord ? discordTone : null)
    .run();
  const id = Number(res.meta.last_row_id);

  // Only one banner at a time: a new one replaces the old (recorded as taken down).
  if (channels.banner) {
    await db
      .prepare(`UPDATE announcements SET taken_down_at = ?, taken_down_by = ? WHERE banner = 1 AND id != ? AND taken_down_at IS NULL AND ends_at > ?`)
      .bind(now, who.email, id, now)
      .run();
  }
  const banner: Announcement | undefined = channels.banner ? { id, level, title, body, startsAt: startsAt!, endsAt: endsAt! } : undefined;
  const out = await probe(env).adminAnnounce({
    banner,
    pushId: channels.push ? id : undefined,
    discord: channels.discord ? { tone: discordTone, title, text: body } : undefined,
  });
  if (channels.push && !out.pushQueued) await db.prepare(`UPDATE announcements SET push_sent = 0 WHERE id = ?`).bind(id).run();

  const detail = { id, title, level };
  if (channels.banner) await adminLog(env, who.email, "announce-banner", null, reason, { ...detail, startsAt, endsAt });
  if (channels.push) await adminLog(env, who.email, "announce-push", null, reason, { ...detail, queued: out.pushQueued });
  if (channels.discord) await adminLog(env, who.email, "announce-discord", null, reason, { ...detail, tone: discordTone });
  return json(await view(env));
}

async function takeDown(request: Request, env: Env, who: AdminWho): Promise<Response> {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const reason = text(b.reason).slice(0, 300);
  if (reason.length < 3) throw new AnnounceError("Say why (for the log).");
  const current = await probe(env).announcement();
  if (!current) throw new AnnounceError("There's no banner up.");
  const now = Date.now();
  await env.DB.prepare(`UPDATE announcements SET taken_down_at = ?, taken_down_by = ? WHERE id = ? AND taken_down_at IS NULL`).bind(now, who.email, current.id).run();
  await probe(env).adminAnnounce({ banner: null });
  await adminLog(env, who.email, "announce-down", null, reason, { id: current.id, title: current.title });
  return json(await view(env));
}

/** Decision 40: kept 90 days. Run daily (the 00:05 cron). */
export async function pruneAnnouncements(env: Env): Promise<void> {
  await env.DB.prepare(`DELETE FROM announcements WHERE at < ?`).bind(Date.now() - ANNOUNCE_KEEP_MS).run();
}

/** The announcement routes (owner only), or null for anything else. */
export async function announcePanel(request: Request, env: Env, action: string, who: AdminWho): Promise<Response | null> {
  if (!["announce", "announce-send", "announce-down"].includes(action)) return null;
  if (who.role !== "owner") return json({ error: "Only the owner can send announcements." }, 403);
  try {
    if (action === "announce" && request.method === "GET") return json(await view(env));
    if (action === "announce-send" && request.method === "POST") return await send(request, env, who);
    if (action === "announce-down" && request.method === "POST") return await takeDown(request, env, who);
  } catch (err) {
    if (err instanceof AnnounceError) return json({ error: err.message }, err.status);
    throw err;
  }
  return json({ error: "Not found" }, 404);
}
