// Phase H3 (decision 42): GET /api/news, the mission news ticker's real events from the last 24 hours. Kept at the
// edge for a minute, so a busy crowd costs a few D1 reads a minute. Names: only players signed in and in today's top
// 10 are named; anyone else is "a crew member" (null here). The app adds the leg's facts and writes the lines.

import { NEWS_CACHE_S, NEWS_NAMED_TOP, NEWS_SAVE_UNDER_S, NEWS_WINDOW_MS, type NewsItem, type NewsResult } from "../shared/news";
import { HIDDEN_ACCOUNTS } from "./moderation";

const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Shown in place of a name the ticker mustn't show. */
export const UNNAMED = "a crew member";

function probe(env: Env) {
  return env.PROBE.get(env.PROBE.idFromName("mission"));
}

export async function newsRoute(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const cache = caches.default;
  const key = new Request(new URL("/api/news", request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  let body: NewsResult;
  try {
    body = await buildNews(env);
  } catch (err) {
    console.error("news failed", err);
    body = { items: [], at: Date.now() };
  }
  const res = Response.json(body, { headers: { "Cache-Control": `public, max-age=${NEWS_CACHE_S}` } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

export async function buildNews(env: Env): Promise<NewsResult> {
  const db = env.DB;
  const now = Date.now();
  const since = now - NEWS_WINDOW_MS;
  const today = utcDay(now);
  const [named, logs, pings, days, countries] = await db.batch<Record<string, unknown>>([
    // Today's top 10 signed-in players (the players board), by account id: the only ones the ticker may name.
    db
      .prepare(
        `SELECT a.id AS id, a.name AS name FROM daily_km d JOIN accounts a ON a.id = d.account_id
         WHERE d.day = ? AND a.id NOT IN (${HIDDEN_ACCOUNTS}) GROUP BY a.id HAVING SUM(d.km) > 0 ORDER BY SUM(d.km) DESC, a.name LIMIT ?`,
      )
      .bind(today, now, NEWS_NAMED_TOP),
    db
      .prepare(`SELECT at, kind, title, data FROM log_entries WHERE at > ? AND kind <> 'close_save' ORDER BY at DESC LIMIT 6`)
      .bind(since),
    db
      .prepare(
        `SELECT p.at AS at, p.seconds_left AS leftS, COALESCE(p.account_id, v.account_id) AS account FROM pings p
         LEFT JOIN devices v ON v.id = p.device_id
         WHERE p.at > ? AND p.seconds_left > 0 AND p.seconds_left < ? ORDER BY p.at DESC LIMIT 4`,
      )
      .bind(since, NEWS_SAVE_UNDER_S),
    // Each day's crew km since the current leg started (for today's total and whether it's a record).
    db
      .prepare(
        `SELECT day, SUM(km) AS km FROM daily_km
         WHERE day >= (SELECT substr(datetime(started_at / 1000, 'unixepoch'), 1, 10) FROM missions ORDER BY id DESC LIMIT 1)
         GROUP BY day`,
      ),
    // Countries whose crew pushed for the first time ever today.
    db
      .prepare(
        `SELECT cc FROM (
           SELECT COALESCE(a.country, v.country) AS cc, MIN(d.day) AS first FROM daily_km d
           LEFT JOIN accounts a ON a.id = d.account_id LEFT JOIN devices v ON v.id = d.device_id
           WHERE d.km > 0 GROUP BY cc
         ) WHERE first = ? AND cc IS NOT NULL ORDER BY cc LIMIT 3`,
      )
      .bind(today),
  ]);
  const top = new Map((named.results as { id: string; name: string }[]).map((r) => [r.id, r.name]));
  const items: NewsItem[] = [];
  const logRows = logs.results as { at: number; kind: string; title: string; data: string | null }[];
  const parsed = logRows.map((r) => {
    try {
      return (r.data ? JSON.parse(r.data) : {}) as { by?: unknown; account?: unknown; device?: unknown };
    } catch {
      return {}; // an old or cut-short line: no name to check
    }
  });
  // The probe woken by a device: its account, if it's signed in.
  const devices = [...new Set(parsed.map((d) => d.device).filter((d): d is string => typeof d === "string"))];
  const accountOf = new Map<string, string>();
  if (devices.length) {
    const r = await db
      .prepare(`SELECT id, account_id FROM devices WHERE account_id IS NOT NULL AND id IN (SELECT value FROM json_each(?))`)
      .bind(JSON.stringify(devices))
      .all<{ id: string; account_id: string }>();
    for (const x of r.results) accountOf.set(x.id, x.account_id);
  }

  // The mission log: names in the title (signal restored, probe woken) only for the top 10.
  logRows.forEach((r, i) => {
    let text = r.title;
    const data = parsed[i];
    if (typeof data.by === "string" && data.by && text.includes(data.by)) {
      const account = typeof data.account === "string" ? data.account : typeof data.device === "string" ? accountOf.get(data.device) : undefined;
      const ok = !!account && top.get(account) === data.by;
      if (!ok) text = text.replace(data.by, UNNAMED);
    }
    items.push({ k: "log", at: r.at, kind: r.kind, text });
  });
  for (const r of pings.results as { at: number; leftS: number; account: string | null }[]) {
    items.push({ k: "save", at: r.at, leftS: Math.max(1, Math.round(r.leftS)), name: (r.account && top.get(r.account)) || null });
  }
  const byDay = days.results as { day: string; km: number }[];
  const kmToday = byDay.find((d) => d.day === today)?.km ?? 0;
  if (kmToday > 0) {
    const earlier = byDay.filter((d) => d.day !== today);
    items.push({ k: "today", km: Math.round(kmToday), record: earlier.length > 0 && earlier.every((d) => kmToday > d.km) });
  }
  for (const r of countries.results as { cc: string }[]) items.push({ k: "country", cc: r.cc });
  const comets = await probe(env).cometsToday();
  if (comets > 0) items.push({ k: "comets", n: comets });
  return { items, at: now };
}
