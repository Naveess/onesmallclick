// Phase A3a: the /admin Stats tab (docs/plan.md "A3a", decisions 63-66). Counts only, never a list of players.
//   GET /api/admin/stats      ?range=7|30|90 → StatsReport; &before=1 adds the same number of days before, to compare
//   GET /api/admin/stats-csv  ?range=7|30|90 → the daily totals as CSV (live, or stats_daily for days the live rows
//                                               no longer hold, such as before the launch wipe)
// Also: noteSource (from /api/session: where a device came from, first touch) and dailyStats (the 00:05 UTC cron:
// yesterday's totals into stats_daily, kept for good; per-device active time older than 90 days set back to 0).
// "A player" here is a device: retention and sources follow the browser, which keeps its id when it signs in.
// Active players (today, week, month) count an account's devices once.

import type { AdminWho } from "../shared/admin";
import { utcDay } from "../shared/mission";
import {
  ACTIVE_KEEP_DAYS,
  STATS_RANGES,
  cleanFrom,
  referrerHost,
  sourceOf,
  type CohortRow,
  type DayTotals,
  type SourceRow,
  type StatsBefore,
  type StatsReport,
} from "../shared/stats";

const DAY_MS = 86_400_000;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const PLAYED = `(taps > 0 OR active_ms > 0)`;
const KEY = `COALESCE('a:' || account_id, device_id)`;

const addDays = (day: string, n: number) => utcDay(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS);
const n = (v: unknown) => Number(v ?? 0);

/**
 * From /api/session: the first touch the browser saved (decision 64), and whether it runs as the installed app.
 * Query: src (a `?from=` value or "crew"), ref (the referring site's host), kind (phone, tablet, desktop), app=1.
 * One row per device, written once; `installed` is set once. Returns true when the browser can stop sending it.
 */
export async function noteSource(env: Env, deviceId: string, url: URL, now: number): Promise<boolean> {
  const p = url.searchParams;
  const src = p.get("src");
  const app = p.get("app") === "1";
  if (!src && !app) return false;
  if (src) {
    const ref = referrerHost(p.get("ref") ? `https://${p.get("ref")}` : null, url.hostname);
    const raw = cleanFrom(src);
    // The browser sends what it saw: a ?from= value (or "direct", "crew"); the referrer decides "other" vs a known site.
    const source = raw === "direct" || raw === null ? sourceOf(null, ref, false) : raw === "crew" ? "crew" : sourceOf(raw, ref, false);
    const kind = ["phone", "tablet", "desktop"].includes(p.get("kind") ?? "") ? p.get("kind") : null;
    await env.DB.prepare(
      `INSERT OR IGNORE INTO device_sources (device_id, source, referrer, kind, installed, first_at) VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(deviceId, source, ref, kind, app ? 1 : 0, now)
      .run();
  }
  if (app) await env.DB.prepare(`UPDATE device_sources SET installed = 1 WHERE device_id = ? AND installed = 0`).bind(deviceId).run();
  return true;
}

/** Each day's crew-wide totals from the live tables, from..to (UTC days, inclusive). */
async function dayTotals(env: Env, from: string, to: string): Promise<DayTotals[]> {
  const db = env.DB;
  const fromMs = Date.parse(`${from}T00:00:00Z`);
  const toMs = Date.parse(`${to}T00:00:00Z`) + DAY_MS;
  const r = await db.batch<Record<string, unknown>>([
    db
      .prepare(
        `SELECT day, COUNT(DISTINCT CASE WHEN ${PLAYED} THEN ${KEY} END) AS active, SUM(taps) AS taps, SUM(km) AS km,
           SUM(active_ms) AS ms FROM daily_km WHERE day BETWEEN ? AND ? GROUP BY day`,
      )
      .bind(from, to),
    db
      .prepare(
        `SELECT d0 AS day, COUNT(*) AS n FROM (SELECT MIN(day) AS d0 FROM daily_km WHERE ${PLAYED} GROUP BY device_id)
         WHERE d0 BETWEEN ? AND ? GROUP BY d0`,
      )
      .bind(from, to),
    db
      .prepare(`SELECT date(created_at / 1000, 'unixepoch') AS day, COUNT(*) AS n FROM accounts WHERE created_at >= ? AND created_at < ? GROUP BY day`)
      .bind(fromMs, toMs),
    db.prepare(`SELECT day, SUM(shares) AS shares, SUM(visits) AS visits FROM share_counts WHERE day BETWEEN ? AND ? GROUP BY day`).bind(from, to),
    db
      .prepare(
        `SELECT date(converted_at / 1000, 'unixepoch') AS day, COUNT(*) AS n FROM recruits
         WHERE status IN ('recruit', 'over-cap') AND converted_at >= ? AND converted_at < ? GROUP BY day`,
      )
      .bind(fromMs, toMs),
  ]);
  const by = (i: number) => new Map(r[i].results.map((x) => [String(x.day), x]));
  const [km, fresh, accounts, shares, recruits] = [0, 1, 2, 3, 4].map(by);
  const out: DayTotals[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const k = km.get(day);
    const s = shares.get(day);
    out.push({
      day,
      newPlayers: n(fresh.get(day)?.n),
      newAccounts: n(accounts.get(day)?.n),
      active: n(k?.active),
      taps: n(k?.taps),
      km: Math.round(n(k?.km)),
      activeMinutes: Math.round(n(k?.ms) / 60_000),
      shares: n(s?.shares),
      linkOpens: n(s?.visits),
      recruits: n(recruits.get(day)?.n),
    });
  }
  return out;
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The Monday (UTC) of a day's week. */
const weekOf = (day: string) => {
  const t = Date.parse(`${day}T00:00:00Z`);
  return utcDay(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY_MS);
};

type NewRow = { d0: string; taps: number; source: string | null; referrer: string | null; kind: string | null; signed: number; cc: string | null; r1: number; r7: number; r30: number };

/** K: new players who played through a crew link, per active player (shares per player × recruits per share). */
const kOf = (recruits: number, players: number) => (players ? Math.round((recruits / players) * 1000) / 1000 : 0);
const medianMin = (ms: number[]) => Math.round((median(ms) / 60_000) * 10) / 10;
const sum = (days: DayTotals[], k: Exclude<keyof DayTotals, "day">) => days.reduce((t, d) => t + d[k], 0);

/** Prompt 398: the `range` days before `from`, in the numbers the Stats page compares. */
async function statsBefore(env: Env, range: number, from: string): Promise<StatsBefore> {
  const db = env.DB;
  const a = addDays(from, -range);
  const b = addDays(from, -1);
  const [days, r] = await Promise.all([
    dayTotals(env, a, b),
    db.batch<Record<string, unknown>>([
      db
        .prepare(
          `SELECT COUNT(*) AS n, SUM(v.account_id IS NOT NULL) AS signed FROM (SELECT device_id AS k, MIN(day) AS d0 FROM daily_km WHERE ${PLAYED} GROUP BY device_id) f
           LEFT JOIN devices v ON v.id = f.k WHERE f.d0 BETWEEN ? AND ?`,
        )
        .bind(a, b),
      db.prepare(`SELECT COUNT(DISTINCT ${KEY}) AS n FROM daily_km WHERE day BETWEEN ? AND ? AND ${PLAYED}`).bind(a, b),
      db.prepare(`SELECT SUM(active_ms) AS ms FROM daily_km WHERE day BETWEEN ? AND ? GROUP BY day, ${KEY} HAVING ms > 0`).bind(a, b),
      db.prepare(`SELECT MIN(CASE WHEN ${PLAYED} THEN day END) AS d, MIN(CASE WHEN active_ms > 0 THEN day END) AS t FROM daily_km`),
    ]),
  ]);
  const players = n(r[1].results[0]?.n);
  return {
    from: a,
    to: b,
    days,
    newPlayers: n(r[0].results[0]?.n),
    newAccounts: sum(days, "newAccounts"),
    newSignedIn: n(r[0].results[0]?.signed),
    players,
    medianPerPlayerDay: medianMin(r[2].results.map((x) => n(x.ms))),
    k: kOf(sum(days, "recruits"), players),
    firstDay: (r[3].results[0]?.d as string | null) ?? null,
    firstTimed: (r[3].results[0]?.t as string | null) ?? null,
  };
}

export async function statsReport(env: Env, range: number, now = Date.now(), before = false): Promise<StatsReport> {
  const db = env.DB;
  const to = utcDay(now);
  const from = addDays(to, -(range - 1));
  const fromMs = Date.parse(`${from}T00:00:00Z`);
  const back = (k: number) => `EXISTS (SELECT 1 FROM daily_km d WHERE d.device_id = f.k AND d.day = date(f.d0, '+${k} day') AND (d.taps > 0 OR d.active_ms > 0))`;
  const [earlier, days, r] = await Promise.all([
    before ? statsBefore(env, range, from) : undefined,
    dayTotals(env, from, to),
    db.batch<Record<string, unknown>>([
      // 0: every device whose first day of play is in the range, with where it came from and whether it came back.
      db
        .prepare(
          `WITH f AS (SELECT device_id AS k, MIN(day) AS d0, SUM(taps) AS taps FROM daily_km WHERE ${PLAYED} GROUP BY device_id)
           SELECT f.d0, f.taps, s.source, s.referrer, s.kind, v.account_id IS NOT NULL AS signed, v.country AS cc,
             ${back(1)} AS r1, ${back(7)} AS r7, ${back(30)} AS r30
           FROM f LEFT JOIN device_sources s ON s.device_id = f.k LEFT JOIN devices v ON v.id = f.k WHERE f.d0 BETWEEN ? AND ?`,
        )
        .bind(from, to),
      // 1: active players today, this week, this month (an account's devices count once).
      db
        .prepare(
          `SELECT COUNT(DISTINCT CASE WHEN day >= ? THEN ${KEY} END) AS today, COUNT(DISTINCT CASE WHEN day >= ? THEN ${KEY} END) AS week,
             COUNT(DISTINCT ${KEY}) AS month FROM daily_km WHERE day >= ? AND ${PLAYED}`,
        )
        .bind(to, addDays(to, -6), addDays(to, -29)),
      // 2: each player's active time per day, for the average and median.
      db
        .prepare(`SELECT SUM(active_ms) AS ms FROM daily_km WHERE day BETWEEN ? AND ? GROUP BY day, ${KEY} HAVING ms > 0`)
        .bind(from, to),
      // 3: the busiest hours.
      db.prepare(`SELECT hour, taps, active_ms FROM hourly_activity WHERE hour >= ? ORDER BY hour`).bind(`${from}T00`),
      // 4: sign-ups by nudge (G1).
      db
        .prepare(`SELECT signup_source AS source, COUNT(*) AS n FROM accounts WHERE created_at >= ? GROUP BY signup_source ORDER BY n DESC`)
        .bind(fromMs),
      // 5: crew links arrived through in the range, and the distinct players in the range (for K).
      db
        .prepare(
          `SELECT (SELECT COUNT(*) FROM recruits WHERE arrived_at >= ?) AS arrived,
             (SELECT COUNT(DISTINCT ${KEY}) FROM daily_km WHERE day >= ? AND ${PLAYED}) AS players,
             (SELECT COUNT(*) FROM share_links) AS links`,
        )
        .bind(fromMs, from),
      // 6: the other numbers.
      db.prepare(
        `SELECT (SELECT COUNT(*) FROM push_subscriptions) AS alerts, (SELECT COUNT(*) FROM accounts WHERE email_updates = 1) AS crew,
           (SELECT COUNT(*) FROM device_sources WHERE installed = 1) AS installed`,
      ),
    ]),
  ]);

  const rows = r[0].results as unknown as NewRow[];
  const old = (k: number) => addDays(to, -k); // a player who started on or before this day can have come back on day k
  const tally = (xs: NewRow[], k: 1 | 7 | 30) => {
    const of = xs.filter((x) => x.d0 <= old(k));
    return { of: of.length, back: of.filter((x) => x[`r${k}`]).length };
  };

  // Sources (decision 64).
  const bySource = new Map<string, NewRow[]>();
  for (const x of rows) {
    const s = x.source ?? "unknown";
    bySource.set(s, [...(bySource.get(s) ?? []), x]);
  }
  const sources: SourceRow[] = [...bySource.entries()]
    .map(([source, xs]) => ({
      source,
      newPlayers: xs.length,
      signedIn: xs.filter((x) => x.signed).length,
      d1: tally(xs, 1),
      d7: tally(xs, 7),
      taps: xs.reduce((t, x) => t + n(x.taps), 0),
    }))
    .sort((a, b) => b.newPlayers - a.newPlayers);
  const refs = new Map<string, number>();
  for (const x of rows) if (x.source === "other" && x.referrer) refs.set(x.referrer, (refs.get(x.referrer) ?? 0) + 1);

  // Retention by the week players started.
  const byWeek = new Map<string, NewRow[]>();
  for (const x of rows) byWeek.set(weekOf(x.d0), [...(byWeek.get(weekOf(x.d0)) ?? []), x]);
  const retention: CohortRow[] = [...byWeek.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([week, xs]) => ({ week, players: xs.length, d1: tally(xs, 1), d7: tally(xs, 7), d30: tally(xs, 30) }));

  const count = <T extends string | null>(xs: T[]) => {
    const m = new Map<T, number>();
    for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };

  const ms = r[2].results.map((x) => n(x.ms));
  const totalMs = ms.reduce((t, x) => t + x, 0);
  const recruits = sum(days, "recruits");
  const s5 = r[5].results[0] ?? {};
  const s6 = r[6].results[0] ?? {};
  const act = r[1].results[0] ?? {};
  return {
    range,
    from,
    to,
    days,
    players: {
      newPlayers: rows.length,
      newAccounts: sum(days, "newAccounts"),
      newSignedIn: rows.filter((x) => x.signed).length,
      signupsByNudge: r[4].results.map((x) => ({ source: (x.source as string | null) ?? null, n: n(x.n) })),
    },
    activity: { today: n(act.today), week: n(act.week), month: n(act.month), range: n(s5.players) },
    hours: r[3].results.map((x) => ({ hour: String(x.hour), taps: n(x.taps), activeMinutes: Math.round(n(x.active_ms) / 60_000) })),
    playTime: {
      totalMinutes: Math.round(totalMs / 60_000),
      avgPerPlayerDay: ms.length ? Math.round((totalMs / ms.length / 60_000) * 10) / 10 : 0,
      medianPerPlayerDay: medianMin(ms),
      playerDays: ms.length,
    },
    retention,
    sharing: {
      shares: sum(days, "shares"),
      linkOpens: sum(days, "linkOpens"),
      arrived: n(s5.arrived),
      recruits,
      k: kOf(recruits, n(s5.players)),
      crewLinks: n(s5.links),
    },
    before: earlier,
    sources,
    referrers: [...refs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([host, c]) => ({ host, n: c })),
    other: {
      alerts: n(s6.alerts),
      crewEmails: n(s6.crew),
      installed: n(s6.installed),
      kinds: count(rows.map((x) => x.kind ?? "unknown")).map(([kind, c]) => ({ kind, n: c })),
      countries: count(rows.map((x) => x.cc ?? null)).slice(0, 10).map(([cc, c]) => ({ cc, n: c })),
    },
  };
}

const CSV_COLUMNS: (keyof DayTotals)[] = ["day", "newPlayers", "newAccounts", "active", "taps", "km", "activeMinutes", "shares", "linkOpens", "recruits"];

/** The daily totals as CSV. A day with nothing live (the live rows were wiped) falls back to its stats_daily copy. */
export async function statsCsv(env: Env, range: number, now = Date.now()): Promise<string> {
  const to = utcDay(now);
  const from = addDays(to, -(range - 1));
  const live = await dayTotals(env, from, to);
  const kept = await env.DB.prepare(`SELECT day, data FROM stats_daily WHERE day BETWEEN ? AND ?`).bind(from, to).all<{ day: string; data: string }>();
  const saved = new Map(kept.results.map((x) => [x.day, JSON.parse(x.data) as DayTotals]));
  const empty = (d: DayTotals) => CSV_COLUMNS.every((c) => c === "day" || d[c] === 0);
  const rows = live.map((d) => (empty(d) && saved.has(d.day) ? { ...saved.get(d.day)!, day: d.day } : d));
  return [CSV_COLUMNS.join(","), ...rows.map((d) => CSV_COLUMNS.map((c) => d[c] ?? 0).join(","))].join("\n") + "\n";
}

/** The 00:05 UTC cron: yesterday's totals kept for good, and per-device active time older than 90 days set to 0. */
export async function dailyStats(env: Env, now = Date.now()) {
  const day = utcDay(now - DAY_MS);
  const [t] = await dayTotals(env, day, day);
  await env.DB.prepare(`INSERT OR REPLACE INTO stats_daily (day, data, made_at) VALUES (?, ?, ?)`).bind(day, JSON.stringify(t), now).run();
  const cut = utcDay(now - ACTIVE_KEEP_DAYS * DAY_MS);
  const res = await env.DB.batch([
    env.DB.prepare(`UPDATE daily_km SET active_ms = 0 WHERE day < ? AND active_ms > 0`).bind(cut),
    env.DB.prepare(`DELETE FROM hourly_activity WHERE hour < ?`).bind(`${utcDay(now - 120 * DAY_MS)}T00`),
  ]);
  return { day, totals: t, cleared: res[0].meta?.changes ?? 0 };
}

const rangeOf = (url: URL) => {
  const r = Number(url.searchParams.get("range") ?? 30);
  return (STATS_RANGES as readonly number[]).includes(r) ? r : 30;
};

/** The Stats tab's routes. Owner and moderator both (decision 66). */
export async function statsPanel(request: Request, env: Env, action: string, who: AdminWho): Promise<Response | null> {
  if (request.method !== "GET" || !who) return null;
  const url = new URL(request.url);
  if (action === "stats") return json(await statsReport(env, rangeOf(url), Date.now(), url.searchParams.get("before") === "1"));
  if (action === "stats-csv") {
    const range = rangeOf(url);
    return new Response(await statsCsv(env, range), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="onesmallclick-daily-${utcDay(Date.now())}-${range}d.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }
  return null;
}
