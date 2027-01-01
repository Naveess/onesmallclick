// Phase S1 (prompt 62): crew links, share counts and link previews. Rules and texts in shared/share.ts
// and content/share.json; tables in migrations/0012_sharing.sql.
//
//   GET  /api/crew-link     this player's crew code (made the first time they share)
//   GET  /api/crew-card     phase G2: the code, your recruits and their km (the home's Bring your crew card)
//   POST /api/share         { m, v } → one share counted (a share button pressed)
//   GET  /api/crew/<code>   ?m&v → { name, own } for the invite banner; counts one visit (not for your own link)
//   GET  /c/<code>          the game, with the link preview's title, description and image for that crew link
//   GET  /milestones/*, /destinations/*, /how-to-play   the content page, with its preview links made absolute
//
// Link-preview robots only fetch /c/<code>; visits are counted by the app (robots don't run it).

import { pageStyle } from "./planet";
import { notePlayerNet, rewardedCount } from "./crewRewards";
import { BADGE_INFO, type BadgeId } from "../shared/badges";
import { stop as campaignStop, stopName } from "../shared/campaign";
import { milestoneOf, parseMilestoneDetail } from "../shared/milestones";
import { utcDay } from "../shared/mission";
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  CODE_PATTERN,
  DETAIL_PATTERN,
  PREVIEW_IMAGES,
  RECRUIT_NEW_MS,
  isChannel,
  isMoment,
  type CrewCardInfo,
  previewImage,
  previewText,
  sentence,
  type Moment,
} from "../shared/share";
import { LEG_FACTS } from "../shared/content";
import { readSession } from "./auth";
import { readDevice } from "./device";
import { guestName } from "./flags";
import { heldNow } from "./moderation";

const FACTS = LEG_FACTS;
const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: NO_STORE });
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !origin || new URL(origin).host === new URL(request.url).host;
}

/** Who is asking: the account (a:<id>) when signed in, else the device. Null with no device cookie. */
async function playerKey(request: Request, env: Env): Promise<{ key: string; deviceId: string; accountId: string | null } | null> {
  if (!env.DEVICE_SECRET) return null;
  const deviceId = await readDevice(request, env.DEVICE_SECRET);
  if (!deviceId) return null;
  const s = await readSession(request, env);
  return { key: s ? `a:${s.account.id}` : deviceId, deviceId, accountId: s?.account.id ?? null };
}

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

/** This player's crew code, made on first use. A guest's code moves to their account when they sign in
 * and the account has none yet (so links shared as a guest keep working, under the account's name). */
export async function crewLink(request: Request, env: Env): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: "Wrong origin" }, 403);
  const who = await playerKey(request, env);
  if (!who) return json({ error: "No device; call /api/session first" }, 401);
  const code = await ensureCode(env, who);
  return code ? json({ code }) : json({ error: "Couldn't make a code" }, 503);
}

async function ensureCode(env: Env, who: { key: string; deviceId: string; accountId: string | null }): Promise<string | null> {
  const db = env.DB;
  const found = await db.prepare(`SELECT code FROM share_links WHERE player_key = ?`).bind(who.key).first<{ code: string }>();
  if (found) return found.code;
  if (who.accountId) {
    const moved = await db
      .prepare(`UPDATE share_links SET player_key = ? WHERE player_key = ? RETURNING code`)
      .bind(who.key, who.deviceId)
      .first<{ code: string }>();
    if (moved) return moved.code;
  }
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    const res = await db
      .prepare(`INSERT INTO share_links (code, player_key, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING`)
      .bind(code, who.key, Date.now())
      .run();
    if (res.meta.changes) return code;
    // A clash on the code (rare), or another tab made this player's code a moment ago.
    const again = await db.prepare(`SELECT code FROM share_links WHERE player_key = ?`).bind(who.key).first<{ code: string }>();
    if (again) return again.code;
  }
  return null;
}

/** Phase G2: the home's Bring your crew card. Your crew code (made now if need be), your recruits and their km. */
export async function crewCard(request: Request, env: Env): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: "Wrong origin" }, 403);
  const who = await playerKey(request, env);
  if (!who) return json({ error: "No device; call /api/session first" }, 401);
  const db = env.DB;
  const [code, [n, km], rewarded] = await Promise.all([
    ensureCode(env, who),
    db.batch<{ n?: number; km?: number }>([
      db.prepare(`SELECT COUNT(*) AS n FROM recruits WHERE recruiter_key = ? AND status = 'recruit'`).bind(who.key),
      db
        .prepare(
          `SELECT COALESCE(SUM(km), 0) AS km FROM daily_km
           WHERE device_id IN (SELECT device_id FROM recruits WHERE recruiter_key = ? AND status = 'recruit')`,
        )
        .bind(who.key),
    ]),
    rewardedCount(env, who.key),
  ]);
  return json({ code, recruits: n.results[0]?.n ?? 0, recruitKm: Math.round(km.results[0]?.km ?? 0), rewarded } satisfies CrewCardInfo);
}

async function count(env: Env, column: "shares" | "visits", moment: Moment, channel: string) {
  await env.DB.prepare(
    `INSERT INTO share_counts (day, moment, channel, ${column}) VALUES (?, ?, ?, 1)
     ON CONFLICT (day, moment, channel) DO UPDATE SET ${column} = ${column} + 1`,
  )
    .bind(utcDay(Date.now()), moment, channel)
    .run();
}

/** One share counted. Counters only: nothing about who shared. */
export async function countShare(request: Request, env: Env): Promise<Response> {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { m?: unknown; v?: unknown };
  if (!isMoment(body.m) || !isChannel(body.v)) return new Response(null, { status: 400 });
  // Phase A2a: a timed out or banned player's shares don't count.
  const deviceId = env.DEVICE_SECRET ? await readDevice(request, env.DEVICE_SECRET) : null;
  if (deviceId && (await heldNow(env, request, deviceId, (await readSession(request, env))?.account.id ?? null))) return new Response(null, { status: 204 });
  await count(env, "shares", body.m, body.v);
  return new Response(null, { status: 204 });
}

/** The crew link's owner: their name, and all-time km (for the preview text). */
async function owner(env: Env, code: string): Promise<{ key: string; name: string; km: number } | null> {
  const link = await env.DB.prepare(`SELECT player_key FROM share_links WHERE code = ?`).bind(code).first<{ player_key: string }>();
  if (!link) return null;
  const key = link.player_key;
  const isAccount = key.startsWith("a:");
  const id = isAccount ? key.slice(2) : key;
  const [name, km] = await env.DB.batch<{ name?: string; km?: number }>([
    isAccount
      ? env.DB.prepare(`SELECT name FROM accounts WHERE id = ?`).bind(id)
      : env.DB.prepare(`SELECT name FROM devices WHERE id = ?`).bind(id),
    isAccount
      ? env.DB.prepare(`SELECT COALESCE(SUM(km), 0) AS km FROM daily_km WHERE account_id = ?`).bind(id)
      : env.DB.prepare(`SELECT COALESCE(SUM(km), 0) AS km FROM daily_km WHERE device_id = ?`).bind(id),
  ]);
  // Phase F1b: a guest who shared before their first tap has no row yet: the name they see (guestName) is theirs.
  const n = name.results[0]?.name ?? (isAccount ? undefined : await guestName(env, id));
  if (!n) return null; // a deleted account
  return { key, name: n, km: Math.round(km.results[0]?.km ?? 0) };
}

/** The invite banner: whose link this is. Counts a visit unless it's your own link. */
export async function crewInfo(request: Request, env: Env, code: string, url: URL): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: "Wrong origin" }, 403);
  if (!CODE_PATTERN.test(code)) return json({ error: "Not found" }, 404);
  const who = await owner(env, code);
  if (!who) return json({ error: "Not found" }, 404);
  const me = await playerKey(request, env);
  const own = me !== null && (me.key === who.key || me.deviceId === who.key);
  if (!own) {
    const m = url.searchParams.get("m");
    const v = url.searchParams.get("v");
    const moment = isMoment(m) ? m : "invite";
    const channel = isChannel(v) ? v : "copy";
    await count(env, "visits", moment, channel);
    if (me && !me.accountId) {
      await noteArrival(env, me.deviceId, who.key, moment, channel);
      await notePlayerNet(env, request, me.deviceId, null); // phase S3: the same-network rule
    }
  }
  return json({ name: who.name, own });
}

/** Phase S2: a new guest device arrived through someone's link (first seen under 30 minutes ago, never
 * tapped). It becomes their recruit at 50 credited taps or a Ping (worker/probe.ts convertRecruit).
 * Once per device: the first link it came through keeps it. */
async function noteArrival(env: Env, deviceId: string, recruiterKey: string, moment: Moment, channel: string) {
  const now = Date.now();
  try {
    const [dev, taps] = await env.DB.batch<{ created_at?: number; n?: number }>([
      env.DB.prepare(`SELECT created_at FROM devices WHERE id = ?`).bind(deviceId),
      env.DB.prepare(`SELECT COALESCE(SUM(taps), 0) AS n FROM daily_km WHERE device_id = ?`).bind(deviceId),
    ]);
    const created = dev.results[0]?.created_at;
    // Phase F1b: no row yet means a guest who hasn't played (rows come with the first THRUST, Ping or vote): new.
    if ((created !== undefined && now - created > RECRUIT_NEW_MS) || (taps.results[0]?.n ?? 0) > 0) return;
    // A link made as a guest whose owner has since signed in: the recruit counts for their account.
    if (!recruiterKey.startsWith("a:")) {
      const owner = await env.DB.prepare(`SELECT account_id FROM devices WHERE id = ?`).bind(recruiterKey).first<{ account_id: string | null }>();
      if (owner?.account_id) recruiterKey = `a:${owner.account_id}`;
    }
    await env.DB.prepare(
      `INSERT OR IGNORE INTO recruits (device_id, recruiter_key, moment, channel, arrived_at) VALUES (?, ?, ?, ?, ?)`,
    )
      .bind(deviceId, recruiterKey, moment, channel, now)
      .run();
  } catch (err) {
    console.error("recruit arrival failed", err);
  }
}

/** Where the probe is heading now, for "{dest}" (the newest leg; NULL is the first, Mars). */
async function currentStop(env: Env): Promise<string> {
  const row = await env.DB.prepare(`SELECT stop FROM missions ORDER BY id DESC LIMIT 1`).first<{ stop: string | null }>();
  return row?.stop ?? "mars";
}

/** The fill-ins the preview needs for a moment and its detail. */
function detailFill(moment: Moment, detail: string | null, stopNow: string): Record<string, string> {
  const d = detail && DETAIL_PATTERN.test(detail) ? detail : "";
  const fill: Record<string, string> = { stop: stopNow, dest: stopName(stopNow) };
  if (moment === "milestone") {
    // "3" on the Mars leg, "ceres-3" on the others (E3).
    const at = parseMilestoneDetail(d);
    const m = at ? milestoneOf(at[0], at[1]) : undefined;
    if (m && at) Object.assign(fill, { milestone: sentence(m.title), slug: m.slug, stop: at[0], dest: stopName(at[0]) });
  } else if (moment === "arrival" || moment === "branch") {
    const s = campaignStop(d);
    if (s) {
      fill.stop = d;
      fill.dest = s.name;
      const [a, b] = s.branchVote ?? [];
      if (a && b) Object.assign(fill, { a: stopName(a), b: stopName(b) });
    }
  } else if (moment === "badge") {
    const b = BADGE_INFO[d as BadgeId];
    if (b) fill.badge = b.name;
  } else if (moment === "fact") {
    const [stop, n] = d.split("-");
    const f = FACTS[stop]?.find((x) => String(x.n) === n);
    if (f) Object.assign(fill, { fact: f.fact, stop });
  }
  return fill;
}

/** Turns the page's relative preview links (og:url, og:image, twitter:image) into absolute ones for this site. */
function absolutize(rewriter: HTMLRewriter, origin: string): HTMLRewriter {
  return rewriter.on('meta[property="og:image"], meta[property="og:url"], meta[name="twitter:image"]', {
    element(el) {
      const v = el.getAttribute("content");
      if (v?.startsWith("/")) el.setAttribute("content", origin + v);
    },
  });
}

/** /c/<code>: the game itself, with this crew link's preview. An unknown code still gets the game. */
export async function crewPage(request: Request, env: Env, url: URL): Promise<Response> {
  const code = url.pathname.split("/")[2] ?? "";
  const page = await env.ASSETS.fetch(new Request(new URL("/", url), { headers: request.headers }));
  let rewriter = absolutize(new HTMLRewriter(), url.origin).on("head", {
    element(el) {
      // Every crew link is the same game: keep them out of search results (previews still work).
      el.append(`<meta name="robots" content="noindex" />`, { html: true });
    },
  });

  const who = CODE_PATTERN.test(code) ? await owner(env, code).catch(() => null) : null;
  if (who) {
    const m = url.searchParams.get("m");
    const moment: Moment = isMoment(m) ? m : "invite";
    const fill = { ...detailFill(moment, url.searchParams.get("d"), await currentStop(env)), name: who.name, km: who.km.toLocaleString("en-GB") };
    const { title, description } = previewText(moment, fill, who.km);
    const image = previewImage(moment, fill);
    const imagePath = `/share/${(PREVIEW_IMAGES as readonly string[]).includes(image) ? image : "default"}.png`;
    const linkPath = `/c/${code}${url.search}`;
    const set = (selector: string, value: string) =>
      rewriter.on(selector, {
        element(el) {
          el.setAttribute("content", value);
        },
      });
    rewriter = rewriter.on("title", {
      element(el) {
        el.setInnerContent(title);
      },
    });
    rewriter = set('meta[name="description"]', description);
    rewriter = set('meta[property="og:title"]', title);
    rewriter = set('meta[property="og:description"]', description);
    rewriter = set('meta[property="og:image"]', url.origin + imagePath);
    rewriter = set('meta[property="og:url"]', url.origin + linkPath);
  }
  const res = rewriter.transform(page);
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: 200, headers });
}

/** A content page with its preview links made absolute and its planet's colours added (prompt 350, worker/planet.ts). */
export async function contentPage(request: Request, env: Env, url: URL): Promise<Response> {
  // The colours change while the file doesn't, so the file's own version tag says nothing: never answer "not modified".
  const ask = new Request(request);
  ask.headers.delete("If-None-Match");
  ask.headers.delete("If-Modified-Since");
  const [file, style] = await Promise.all([env.ASSETS.fetch(ask), pageStyle(env, url)]);
  if (!(file.headers.get("Content-Type") ?? "").includes("text/html")) return file;
  const res = new Response(file.body, file);
  res.headers.delete("ETag");
  res.headers.delete("Last-Modified");
  const rewriter = absolutize(new HTMLRewriter(), url.origin);
  if (style) rewriter.on("head", { element: (el) => void el.append(style, { html: true }) });
  return rewriter.transform(res);
}

/** /admin: shares and visits per day, moment and channel over the last 7 days, and (phase S2) the K-factor. */
export async function shareReport(env: Env) {
  const since = utcDay(Date.now() - 6 * 86_400_000);
  const sinceMs = Date.parse(`${since}T00:00:00Z`);
  const db = env.DB;
  const [rows, links, active, arrivals, cycles] = await db.batch<{
    day?: string;
    moment?: string;
    channel?: string;
    shares?: number;
    visits?: number;
    n?: number;
    status?: string;
    ms?: number;
  }>([
    db.prepare(`SELECT day, moment, channel, shares, visits FROM share_counts WHERE day >= ? ORDER BY day DESC, shares + visits DESC`).bind(since),
    db.prepare(`SELECT COUNT(*) AS n FROM share_links`),
    // Active players: anyone who pushed (a player is the account when signed in, else the device).
    db
      .prepare(
        `SELECT COUNT(DISTINCT CASE WHEN account_id IS NOT NULL THEN 'a:' || account_id ELSE device_id END) AS n
         FROM daily_km WHERE day >= ? AND km > 0`,
      )
      .bind(since),
    db.prepare(`SELECT status, COUNT(*) AS n FROM recruits WHERE arrived_at >= ? GROUP BY status`).bind(sinceMs),
    db
      .prepare(`SELECT converted_at - arrived_at AS ms FROM recruits WHERE arrived_at >= ? AND status IN ('recruit', 'over-cap') ORDER BY ms`)
      .bind(sinceMs),
  ]);
  const shareRows = rows.results as { day: string; moment: string; channel: string; shares: number; visits: number }[];
  const by = Object.fromEntries(arrivals.results.map((r) => [r.status!, r.n!]));
  const shares = shareRows.reduce((n, r) => n + r.shares, 0);
  const players = active.results[0]?.n ?? 0;
  // New players who played: recruits, and those past a recruiter's daily cap (real players, just not rewarded).
  const recruits = (by.recruit ?? 0) + (by["over-cap"] ?? 0);
  const ms = cycles.results.map((r) => r.ms!);
  const median = ms.length ? (ms.length % 2 ? ms[(ms.length - 1) / 2] : (ms[ms.length / 2 - 1] + ms[ms.length / 2]) / 2) : null;
  const i = players ? shares / players : 0;
  const c = shares ? recruits / shares : 0;
  return {
    since,
    rows: shareRows,
    crewLinks: links.results[0]?.n ?? 0,
    k: {
      players,
      shares,
      visits: shareRows.reduce((n, r) => n + r.visits, 0),
      arrived: Object.values(by).reduce((n, x) => n + x, 0),
      recruits,
      overCap: by["over-cap"] ?? 0,
      notCounted: (by.own ?? 0) + (by.existing ?? 0),
      waiting: by.arrived ?? 0,
      i,
      c,
      k: i * c,
      medianCycleMs: median,
    },
  };
}
