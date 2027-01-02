// Phase A2c (prompts 173-174): the Flags queue, Report name and the name blocklist. Numbers in shared/flags.ts.
//
// A flag is something for mission control to look at: nothing happens to the player because of one. Where they come from:
//   name-report  POST /api/name-report from the players board (signed-in players, one per name, 10 a day)
//   tap-cap      the Probe: a player's taps at (or near) the cap for 45+ minutes of an hour, 2+ such hours in a UTC day
//   network      a new device or account (/api/session, sign-in): 8+ from one network in a UTC day (a per-day HMAC)
//   fast-climb   the hourly cron: an account under 3 days old in today's top 10
//   turnstile    a failed bot check (ping, vote, feedback, email sign-in): 5+ from one device in a UTC day
// One open flag per subject; the same thing again updates it. A closed one isn't reopened for a day (a dismissed name
// report: never, for that name).
//
//   POST /api/name-report               { name } → NameReportResult
//   GET  /api/admin/flags               → FlagsView
//   POST /api/admin/flag-dismiss        { id } → FlagsView
//   POST /api/admin/flags-dismiss       { ids } → FlagsView (prompt 396: all of one player's, or all the old ones)
//   POST /api/admin/flags-reopen        { ids } → FlagsView (undo a dismissal)
//   GET  /api/admin/blocklist-check     ?word= → BlockCheck
//   POST /api/admin/blocklist           { word, add } → FlagsView (owner)
//   POST /api/admin/flags-scan          → runs the hourly fast-climb check now (owner) → FlagsView
// The quick actions (warn, time out, hide, ban) are /api/admin/moderate with a flagId or flagIds (worker/moderation.ts).

import type { AdminWho } from "../shared/admin";
import {
  CAP_HOURS_TO_FLAG,
  COUNTS_KEEP_DAYS,
  FAST_CLIMB_MAX_AGE_DAYS,
  FAST_CLIMB_TOP,
  FLAG_KEEP_MS,
  NAME_REPORTS_PER_DAY,
  NETWORK_SIGNUPS_TO_FLAG,
  TURNSTILE_FAILS_TO_FLAG,
  cleanWord,
  nameBlocked,
  type BlockCheck,
  type FlagAction,
  type FlagEvidence,
  type FlagItem,
  type FlagKind,
  type FlagsView,
  type NameReportResult,
} from "../shared/flags";
import { utcDay } from "../shared/mission";
import { ADJECTIVES, ANIMALS, generateName } from "../shared/names";
import { adminLog } from "./admin";
import { readSession } from "./auth";
import { todayNetHash } from "./caps";
import { readDevice } from "./device";
import { HIDDEN_ACCOUNTS, heldNow } from "./moderation";

const DAY_MS = 86_400_000;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

// ---------- The blocklist ----------

let words: { at: number; list: string[] } | null = null;

/** The blocked words (cached a minute per Worker instance; cleared here when /admin edits them). */
export async function blockedWords(env: Env): Promise<string[]> {
  if (words && Date.now() - words.at < 60_000) return words.list;
  try {
    const r = await env.DB.prepare(`SELECT word FROM name_blocklist`).all<{ word: string }>();
    words = { at: Date.now(), list: r.results.map((w) => w.word) };
  } catch {
    words = { at: Date.now(), list: [] }; // before migration 0026: nothing is blocked
  }
  return words.list;
}

export async function isBlockedName(env: Env, name: string): Promise<boolean> {
  return nameBlocked(name, await blockedWords(env));
}

/** A generated name with no blocked word in it. */
export async function safeGeneratedName(env: Env, withNumber = false): Promise<string> {
  const list = await blockedWords(env);
  for (let i = 0; i < 50; i++) {
    const n = generateName(withNumber);
    if (!nameBlocked(n, list)) return n;
  }
  return generateName(withNumber); // a blocklist that catches nearly everything: better a name than none
}

// ---------- Raising flags ----------

async function nameOf(env: Env, key: string): Promise<string | null> {
  const r = key.startsWith("a:")
    ? await env.DB.prepare(`SELECT name FROM accounts WHERE id = ?`).bind(key.slice(2)).first<{ name: string }>()
    : await env.DB.prepare(`SELECT name FROM devices WHERE id = ?`).bind(key).first<{ name: string }>();
  return r?.name ?? null;
}

/**
 * Opens a flag, or updates the open one for this subject (new evidence, `count` up by one or set to `count`).
 * Skipped when one for this subject was closed in the last day (a dismissed name report: ever). Never throws.
 */
export async function raiseFlag(
  env: Env,
  f: { kind: FlagKind; subject: string; playerKey: string | null; evidence: FlagEvidence; count?: number },
): Promise<void> {
  try {
    const now = Date.now();
    const quiet = f.kind === "name-report" ? 0 : now - DAY_MS;
    const closed = await env.DB.prepare(`SELECT 1 FROM flags WHERE kind = ? AND subject = ? AND status <> 'open' AND closed_at > ? LIMIT 1`)
      .bind(f.kind, f.subject, quiet)
      .first();
    if (closed) return;
    const name = f.playerKey ? await nameOf(env, f.playerKey) : null;
    await env.DB.prepare(
      `INSERT INTO flags (kind, subject, player_key, name, evidence, count, first_at, last_at) VALUES (?1, ?2, ?3, ?4, ?5, COALESCE(?6, 1), ?7, ?7)
       ON CONFLICT (kind, subject) WHERE status = 'open'
       DO UPDATE SET evidence = excluded.evidence, last_at = excluded.last_at, count = COALESCE(?6, count + 1)`,
    )
      .bind(f.kind, f.subject, f.playerKey, name, JSON.stringify(f.evidence), f.count ?? null, now)
      .run();
  } catch (err) {
    console.error(JSON.stringify({ event: "flag-failed", kind: f.kind, error: String(err) }));
  }
}

/** A moderation quick action from the Flags page closes the player's flags it was about (worker/moderation.ts). */
export async function closeFlags(env: Env, ids: number[], playerKey: string, who: AdminWho, action: FlagAction): Promise<void> {
  if (ids.length === 0) return;
  await env.DB.prepare(
    `UPDATE flags SET status = 'acted', closed_at = ?, closed_by = ?, action = ? WHERE status = 'open' AND player_key = ? AND id IN (SELECT value FROM json_each(?))`,
  )
    .bind(Date.now(), who.email, action, playerKey, JSON.stringify(ids))
    .run();
}

/** The Probe: a player spent another hour at the tap cap today; `hours` are the UTC hours so far. */
export async function flagTapCap(env: Env, playerKey: string, day: string, hours: number[]): Promise<void> {
  if (hours.length < CAP_HOURS_TO_FLAG) return;
  await raiseFlag(env, { kind: "tap-cap", subject: `${playerKey}|${day}`, playerKey, evidence: { kind: "tap-cap", day, hours } });
}

/** A new device or account: counted against today's network; 8+ in a day flags the network. Never throws. */
export async function noteSignup(request: Request, env: Env, playerKey: string): Promise<void> {
  if (!env.DEVICE_SECRET) return;
  try {
    await noteSignupOn(env, await todayNetHash(request, env.DEVICE_SECRET), playerKey);
  } catch (err) {
    console.error(JSON.stringify({ event: "signup-count-failed", error: String(err) }));
  }
}

/** The same, for a network the Worker hashed earlier (phase F1b: the Probe counts a guest at their first tap). */
export async function noteSignupOn(env: Env, net: { day: number; hash: string }, playerKey: string): Promise<void> {
  try {
    const { day, hash } = net;
    const now = Date.now();
    await env.DB.prepare(`INSERT OR IGNORE INTO net_signups (day, net_hash, player_key, at) VALUES (?, ?, ?, ?)`).bind(day, hash, playerKey, now).run();
    const rows = await env.DB.prepare(`SELECT player_key, at FROM net_signups WHERE day = ? AND net_hash = ? ORDER BY at LIMIT 50`)
      .bind(day, hash)
      .all<{ player_key: string; at: number }>();
    if (rows.results.length < NETWORK_SIGNUPS_TO_FLAG) return;
    const players = await Promise.all(rows.results.map(async (r) => ({ key: r.player_key, name: await nameOf(env, r.player_key), at: r.at })));
    const dayText = utcDay(day * DAY_MS);
    await raiseFlag(env, {
      kind: "network",
      subject: `${dayText}|${hash.slice(0, 12)}`,
      playerKey: null,
      evidence: { kind: "network", day: dayText, players },
      count: players.length,
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "signup-count-failed", error: String(err) }));
  }
}

// ---------- Phase F1b: guests count from their first tap (decision 58) ----------

/**
 * A guest's generated name, picked from its device id, so the name shown before the first tap is the one saved at it.
 * Skips names with a blocked word, like safeGeneratedName.
 */
export async function guestName(env: Env, deviceId: string): Promise<string> {
  const list = await blockedWords(env);
  for (let i = 0; i < 50; i++) {
    const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${deviceId}:${i}`)));
    const n = `${ADJECTIVES[(b[0] * 256 + b[1]) % ADJECTIVES.length]}_${ANIMALS[(b[2] * 256 + b[3]) % ANIMALS.length]}`;
    if (!nameBlocked(n, list)) return n;
  }
  return generateName();
}

/** What the Worker hands the Probe at connect for a guest with no row yet, so its first tap can write it. */
export interface PendingDevice {
  name: string;
  country: string | null;
  net: { day: number; hash: string } | null;
}

/** Everything needed to write this guest's row later (null when the row is already there). */
export async function pendingDevice(request: Request, env: Env, deviceId: string): Promise<PendingDevice | null> {
  const row = await env.DB.prepare(`SELECT 1 FROM devices WHERE id = ?`).bind(deviceId).first();
  if (row) return null;
  return {
    name: await guestName(env, deviceId),
    country: (request.cf as IncomingRequestCfProperties | undefined)?.country ?? null,
    net: env.DEVICE_SECRET ? await todayNetHash(request, env.DEVICE_SECRET) : null,
  };
}

/**
 * Writes a guest's devices row if it isn't there yet, and (when `count`) counts it toward its network's new players.
 * Returns true when this call wrote it. Never throws.
 */
export async function registerDevice(env: Env, deviceId: string, p: PendingDevice, count = true): Promise<boolean> {
  try {
    const now = Date.now();
    const res = await env.DB.prepare(`INSERT OR IGNORE INTO devices (id, name, country, created_at, last_seen) VALUES (?, ?, ?, ?, ?)`)
      .bind(deviceId, p.name, p.country, now, now)
      .run();
    const wrote = (res.meta.changes ?? 0) > 0;
    if (wrote && count && p.net) await noteSignupOn(env, p.net, deviceId);
    return wrote;
  } catch (err) {
    console.error(JSON.stringify({ event: "register-device-failed", error: String(err) }));
    return false;
  }
}

/** The Worker's side: this browser's first Ping, vote or sign-in writes its row (if its first tap hasn't). */
export async function ensureDevice(request: Request, env: Env, deviceId: string, count = true): Promise<void> {
  const p = await pendingDevice(request, env, deviceId);
  if (p) await registerDevice(env, deviceId, p, count);
}

/** A failed bot check from this browser: counted per device per day; 5+ flags it. Never throws. */
export async function noteTurnstileFail(request: Request, env: Env): Promise<void> {
  if (!env.DEVICE_SECRET) return;
  try {
    const deviceId = await readDevice(request, env.DEVICE_SECRET);
    if (!deviceId) return;
    const day = Math.floor(Date.now() / DAY_MS);
    const row = await env.DB.prepare(
      `INSERT INTO turnstile_fails (day, device_id, count) VALUES (?, ?, 1)
       ON CONFLICT (day, device_id) DO UPDATE SET count = count + 1 RETURNING count`,
    )
      .bind(day, deviceId)
      .first<{ count: number }>();
    const fails = row?.count ?? 0;
    if (fails < TURNSTILE_FAILS_TO_FLAG) return;
    const signedIn = await readSession(request, env);
    const key = signedIn ? `a:${signedIn.account.id}` : deviceId;
    const dayText = utcDay(day * DAY_MS);
    await raiseFlag(env, { kind: "turnstile", subject: `${key}|${dayText}`, playerKey: key, evidence: { kind: "turnstile", day: dayText, fails }, count: fails });
  } catch (err) {
    console.error(JSON.stringify({ event: "turnstile-count-failed", error: String(err) }));
  }
}

/** The hourly cron: accounts under 3 days old in today's top 10. */
export async function checkFastClimbers(env: Env, now = Date.now()): Promise<number> {
  const day = utcDay(now);
  const top = await env.DB.prepare(
    `SELECT a.id AS id, a.created_at AS created, SUM(d.km) AS km FROM daily_km d JOIN accounts a ON a.id = d.account_id
     WHERE d.day = ? AND a.id NOT IN (${HIDDEN_ACCOUNTS}) GROUP BY a.id HAVING km > 0 ORDER BY km DESC LIMIT ?`,
  )
    .bind(day, now, FAST_CLIMB_TOP)
    .all<{ id: string; created: number; km: number }>();
  let n = 0;
  for (const [i, r] of top.results.entries()) {
    if (now - r.created >= FAST_CLIMB_MAX_AGE_DAYS * DAY_MS) continue;
    const key = `a:${r.id}`;
    await raiseFlag(env, {
      kind: "fast-climb",
      subject: `${key}|${day}`,
      playerKey: key,
      evidence: { kind: "fast-climb", day, rank: i + 1, km: Math.round(r.km), ageHours: Math.round((now - r.created) / 3_600_000) },
    });
    n++;
  }
  return n;
}

/** Daily (the 00:05 cron): flags and name reports after a year, the counting tables after 7 days. */
export async function pruneFlags(env: Env, now = Date.now()): Promise<void> {
  const day = Math.floor(now / DAY_MS);
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM flags WHERE last_at < ? AND status <> 'open'`).bind(now - FLAG_KEEP_MS),
    env.DB.prepare(`DELETE FROM name_reports WHERE at < ?`).bind(now - FLAG_KEEP_MS),
    env.DB.prepare(`DELETE FROM net_signups WHERE day < ?`).bind(day - COUNTS_KEEP_DAYS),
    env.DB.prepare(`DELETE FROM turnstile_fails WHERE day < ?`).bind(day - COUNTS_KEEP_DAYS),
  ]);
}

/** For the daily digest: flags opened in the last 24 hours, and all still open. */
export async function flagCounts(env: Env, now = Date.now()): Promise<{ newFlags: number; openFlags: number }> {
  try {
    const r = await env.DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN first_at >= ? THEN 1 ELSE 0 END), 0) AS newFlags, COUNT(*) AS openFlags FROM flags WHERE status = 'open'`,
    )
      .bind(now - DAY_MS)
      .first<{ newFlags: number; openFlags: number }>();
    return r ?? { newFlags: 0, openFlags: 0 };
  } catch {
    return { newFlags: 0, openFlags: 0 }; // before migration 0026
  }
}

// ---------- Report name (the players board) ----------

export async function reportName(request: Request, env: Env): Promise<Response> {
  const fail = (reason: Extract<NameReportResult, { ok: false }>["reason"], status: number) => json({ ok: false, reason } satisfies NameReportResult, status);
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return fail("no-device", 403);
  const deviceId = env.DEVICE_SECRET ? await readDevice(request, env.DEVICE_SECRET) : null;
  if (!deviceId) return fail("no-device", 401);
  const signedIn = await readSession(request, env);
  if (!signedIn) return fail("signed-out", 401);
  const reporter = `a:${signedIn.account.id}`;
  const b = (await request.json().catch(() => ({}))) as { name?: unknown };
  const name = typeof b.name === "string" ? b.name.trim().toLowerCase().slice(0, 40) : "";
  if (!name) return fail("invalid", 400);
  if (name === signedIn.account.name) return fail("yourself", 400);
  // Timed out or banned players can't report (as for pings, votes and shares).
  if (await heldNow(env, request, deviceId, signedIn.account.id)) return fail("paused", 403);
  const target = await env.DB.prepare(`SELECT id FROM accounts WHERE name = ?`).bind(name).first<{ id: string }>();
  if (!target) return fail("invalid", 404);
  const key = `a:${target.id}`;
  const now = Date.now();
  const today = await env.DB.prepare(`SELECT COUNT(*) AS n FROM name_reports WHERE reporter = ? AND at > ?`)
    .bind(reporter, now - DAY_MS)
    .first<{ n: number }>();
  if ((today?.n ?? 0) >= NAME_REPORTS_PER_DAY) return fail("too-many", 429);
  const res = await env.DB.prepare(`INSERT OR IGNORE INTO name_reports (reporter, name, player_key, at) VALUES (?, ?, ?, ?)`)
    .bind(reporter, name, key, now)
    .run();
  if (!res.meta.changes) return fail("already", 409);
  const reports = await env.DB.prepare(`SELECT COUNT(*) AS n FROM name_reports WHERE name = ? AND player_key = ?`)
    .bind(name, key)
    .first<{ n: number }>();
  const n = reports?.n ?? 1;
  await raiseFlag(env, { kind: "name-report", subject: `${key}|${name}`, playerKey: key, evidence: { kind: "name-report", reports: n }, count: n });
  return json({ ok: true } satisfies NameReportResult);
}

// ---------- /admin ----------

type FlagRow = {
  id: number;
  kind: FlagKind;
  player_key: string | null;
  name: string | null;
  name_now: string | null;
  evidence: string;
  count: number;
  first_at: number;
  last_at: number;
  status: FlagItem["status"];
  closed_at: number | null;
  closed_by: string | null;
  action: FlagAction | null;
};

const NAME_NOW = `CASE WHEN f.player_key LIKE 'a:%' THEN (SELECT name FROM accounts WHERE id = substr(f.player_key, 3))
  ELSE (SELECT name FROM devices WHERE id = f.player_key) END AS name_now`;

function item(r: FlagRow): FlagItem {
  let evidence: FlagEvidence;
  try {
    evidence = JSON.parse(r.evidence) as FlagEvidence;
  } catch {
    evidence = { kind: "name-report", reports: r.count };
  }
  return {
    id: r.id,
    kind: r.kind,
    playerKey: r.player_key,
    name: r.name,
    nameNow: r.name_now,
    evidence,
    count: r.count,
    firstAt: r.first_at,
    lastAt: r.last_at,
    status: r.status,
    closedAt: r.closed_at,
    closedBy: r.closed_by,
    action: r.action,
  };
}

async function view(env: Env): Promise<FlagsView> {
  const db = env.DB;
  const [open, closed, block] = await db.batch([
    db.prepare(`SELECT f.*, ${NAME_NOW} FROM flags f WHERE f.status = 'open' ORDER BY f.last_at DESC LIMIT 500`),
    db.prepare(`SELECT f.*, ${NAME_NOW} FROM flags f WHERE f.status <> 'open' ORDER BY f.closed_at DESC LIMIT 50`),
    db.prepare(`SELECT word, added_at, added_by FROM name_blocklist ORDER BY word`),
  ]);
  return {
    open: (open.results as FlagRow[]).map(item),
    closed: (closed.results as FlagRow[]).map(item),
    blocklist: (block.results as { word: string; added_at: number; added_by: string }[]).map((w) => ({ word: w.word, addedAt: w.added_at, addedBy: w.added_by })),
  };
}

async function blockCheck(env: Env, word: string): Promise<BlockCheck> {
  const like = `%${word}%`;
  const db = env.DB;
  const [accts, devs] = await db.batch([
    db.prepare(`SELECT id, name FROM accounts WHERE name LIKE ? OR replace(name, '_', '') LIKE ? LIMIT 100`).bind(like, like),
    db.prepare(`SELECT id, name FROM devices WHERE account_id IS NULL AND (name LIKE ? OR replace(name, '_', '') LIKE ?) LIMIT 100`).bind(like, like),
  ]);
  return {
    word,
    players: [
      ...(accts.results as { id: string; name: string }[]).map((a) => ({ key: `a:${a.id}`, name: a.name })),
      ...(devs.results as { id: string; name: string }[]).map((d) => ({ key: d.id, name: d.name })),
    ],
    generatorWords: [...ADJECTIVES, ...ANIMALS].filter((w) => w.includes(word)),
  };
}

/** Flag ids from a request: whole numbers, at most 500 (what the page can show). */
export function flagIds(v: unknown): number[] {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is number => Number.isInteger(x)))].slice(0, 500) : [];
}

/** The Flags tab's routes, or null for anything else. Looking and dismissing: any admin; the blocklist: the owner. */
export async function flagsPanel(request: Request, env: Env, action: string, who: AdminWho): Promise<Response | null> {
  if (!["flags", "flag-dismiss", "flags-dismiss", "flags-reopen", "blocklist", "blocklist-check", "flags-scan"].includes(action)) return null;
  const url = new URL(request.url);
  if (action === "flags" && request.method === "GET") return json(await view(env));
  if (action === "flag-dismiss" && request.method === "POST") {
    const b = (await request.json().catch(() => ({}))) as { id?: unknown };
    if (!Number.isInteger(b.id)) return json({ error: "id" }, 400);
    const row = await env.DB.prepare(`SELECT kind, player_key FROM flags WHERE id = ? AND status = 'open'`).bind(b.id).first<{ kind: string; player_key: string | null }>();
    if (!row) return json({ error: "That flag is already closed." }, 409);
    await env.DB.prepare(`UPDATE flags SET status = 'dismissed', closed_at = ?, closed_by = ?, action = 'dismiss' WHERE id = ? AND status = 'open'`)
      .bind(Date.now(), who.email, b.id)
      .run();
    await adminLog(env, who.email, "flag-dismiss", row.player_key, null, { id: b.id, kind: row.kind });
    return json(await view(env));
  }
  if ((action === "flags-dismiss" || action === "flags-reopen") && request.method === "POST") {
    const ids = flagIds(((await request.json().catch(() => ({}))) as { ids?: unknown }).ids);
    if (ids.length === 0) return json({ error: "ids" }, 400);
    const list = JSON.stringify(ids);
    // OR IGNORE: one raised again since keeps its new open flag (one open flag per subject).
    const res =
      action === "flags-dismiss"
        ? await env.DB.prepare(`UPDATE flags SET status = 'dismissed', closed_at = ?, closed_by = ?, action = 'dismiss' WHERE status = 'open' AND id IN (SELECT value FROM json_each(?))`)
            .bind(Date.now(), who.email, list)
            .run()
        : await env.DB.prepare(
            `UPDATE OR IGNORE flags SET status = 'open', closed_at = NULL, closed_by = NULL, action = NULL WHERE status = 'dismissed' AND id IN (SELECT value FROM json_each(?))`,
          )
            .bind(list)
            .run();
    const changed = res.meta.changes ?? 0;
    if (changed === 0) return json({ error: action === "flags-dismiss" ? "Those flags are already closed." : "Those flags are open already." }, 409);
    const keys = (await env.DB.prepare(`SELECT DISTINCT player_key AS key FROM flags WHERE id IN (SELECT value FROM json_each(?))`).bind(list).all<{ key: string | null }>()).results;
    await adminLog(env, who.email, action, keys.length === 1 ? keys[0].key : null, null, { ids, changed });
    return json(await view(env));
  }
  if (action === "blocklist-check" && request.method === "GET") {
    const word = cleanWord(url.searchParams.get("word"));
    if (!word) return json({ error: "A word is 2–24 letters or digits." }, 400);
    return json(await blockCheck(env, word));
  }
  if (action === "flags-scan" && request.method === "POST") {
    if (who.role !== "owner") return json({ error: "Only the owner can do that." }, 403);
    const found = await checkFastClimbers(env);
    await adminLog(env, who.email, "flags-scan", null, null, { found });
    return json(await view(env));
  }
  if (action === "blocklist" && request.method === "POST") {
    if (who.role !== "owner") return json({ error: "Only the owner can do that." }, 403);
    const b = (await request.json().catch(() => ({}))) as { word?: unknown; add?: unknown };
    const word = cleanWord(b.word);
    if (!word) return json({ error: "A word is 2–24 letters or digits." }, 400);
    if (b.add === true) {
      await env.DB.prepare(`INSERT OR IGNORE INTO name_blocklist (word, added_at, added_by) VALUES (?, ?, ?)`).bind(word, Date.now(), who.email).run();
    } else {
      await env.DB.prepare(`DELETE FROM name_blocklist WHERE word = ?`).bind(word).run();
    }
    words = null;
    await adminLog(env, who.email, b.add === true ? "blocklist-add" : "blocklist-remove", null, null, { word });
    return json(await view(env));
  }
  return null;
}
