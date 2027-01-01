// Phase A3a (prompts 232-233): the /admin Stats tab, on the local game (decisions 63-66). Where a browser came from is
// kept once (first touch), cleaned, and mapped from the referring site; the installed app is noted; taps and buys add
// active time (2 minutes after each action, never double-counted) to daily_km and the hour's totals; the report
// counts new players, retention at day 1, 7 and 30, sources and play time; the CSV has one row a day; the daily cron
// keeps yesterday's totals in stats_daily; nobody but an admin can read it, and no player is listed.
// Local test data only.   node scripts/check-stats.mjs [http://localhost:5173]
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { cleanFrom, referrerHost, sourceOf } from "../shared/stats.ts";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
const admin = async (path, init = {}) => (await wait(50), fetch(`${base}/api/admin/${path}`, { ...init, headers: { Authorization: `Bearer ${KEY}`, Origin: base, "Content-Type": "application/json", ...(init.headers ?? {}) } }));

function player() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const req = async (path) => {
    await wait(50); // sql() blocks; let Node notice a keep-alive connection the server has closed since
    const res = await fetch(base + path, { headers: { Cookie: cookie(), Origin: base } });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      jar.set(kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1));
    }
    return res;
  };
  const device = () => decodeURIComponent(jar.get("osc_device") ?? "").split(".")[0];
  const connect = async () => {
    await wait(50);
    const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/probe`, { headers: { Cookie: cookie(), Origin: base } });
    const queue = [];
    ws.onmessage = (e) => queue.push(JSON.parse(e.data));
    await new Promise((res) => (ws.onopen = res));
    const next = async (t) => {
      for (let i = 0; i < 100; i++) {
        const k = queue.findIndex((m) => m.t === t);
        if (k >= 0) return queue.splice(k, 1)[0];
        await wait(50);
      }
      return null;
    };
    await next("hello");
    let seq = 0;
    return {
      taps: (n) => (ws.send(JSON.stringify({ t: "taps", n, seq: ++seq })), next("credited")),
      buy: (key) => (ws.send(JSON.stringify({ t: "buy", key, seq: ++seq })), next("me")),
      close: () => ws.close(),
    };
  };
  return { req, device, connect };
}

// ---------- The rules (shared/stats.ts) ----------
check(cleanFrom(" TikTok! ") === "tiktok" && cleanFrom("<>") === null && cleanFrom("a".repeat(40)).length === 24, "?from= is cleaned: lower case, letters, digits, dashes, 24 at most");
check(sourceOf("twitter", null, false) === "x" && sourceOf("reddit", "t.co", true) === "reddit", "?from= wins over a crew link and the referrer; twitter counts as x");
check(sourceOf(null, null, true) === "crew" && sourceOf(null, null, false) === "direct", "a crew link with no ?from= is crew; nothing at all is direct");
check(
  sourceOf(null, "old.reddit.com", false) === "reddit" && sourceOf(null, "t.co", false) === "x" && sourceOf(null, "l.instagram.com", false) === "instagram" && sourceOf(null, "youtu.be", false) === "youtube" && sourceOf(null, "l.facebook.com", false) === "facebook" && sourceOf(null, "fb.me", false) === "facebook" && sourceOf(null, "news.example.com", false) === "other",
  "referring sites map to sources; anything else is other",
);
check(referrerHost("https://www.reddit.com/r/x/comments/1?q=me", "onesmallclick.io") === "reddit.com" && referrerHost("https://onesmallclick.io/play", "onesmallclick.io") === null, "only the referrer's host is kept, and our own site isn't a referrer");

// ---------- First touch ----------
const run = Date.now().toString(36);
const a = player();
await a.req("/api/session?src=TikTok&kind=phone");
const devA = a.device();
let row = sql(`SELECT source, referrer, kind, installed FROM device_sources WHERE device_id = '${devA}'`)[0];
check(row?.source === "tiktok" && row.kind === "phone" && row.installed === 0, `a new browser from ?from=TikTok on a phone: ${JSON.stringify(row)}`);
await a.req("/api/session?src=reddit&kind=desktop");
row = sql(`SELECT source, kind FROM device_sources WHERE device_id = '${devA}'`)[0];
check(row.source === "tiktok" && row.kind === "phone", "first touch: a later ?from= doesn't change it");
await a.req("/api/session?app=1");
check(sql(`SELECT installed FROM device_sources WHERE device_id = '${devA}'`)[0].installed === 1, "opening the installed app is noted");
const b = player();
await b.req("/api/session?src=direct&ref=news.example.com&kind=nonsense");
row = sql(`SELECT source, referrer, kind FROM device_sources WHERE device_id = '${b.device()}'`)[0];
check(row?.source === "other" && row.referrer === "news.example.com" && row.kind === null, `an unknown referring site is other, with its host: ${JSON.stringify(row)}`);
const c = player();
await c.req("/api/session?src=direct&ref=www.reddit.com");
check(sql(`SELECT source FROM device_sources WHERE device_id = '${c.device()}'`)[0]?.source === "reddit", "reddit.com as the referrer is reddit");
const d = player();
await d.req("/api/session?src=crew");
check(sql(`SELECT source FROM device_sources WHERE device_id = '${d.device()}'`)[0]?.source === "crew", "a crew link is crew");
const e = player();
await e.req("/api/session");
check(sql(`SELECT COUNT(*) AS n FROM device_sources WHERE device_id = '${e.device()}'`)[0].n === 0, "nothing sent, nothing kept");

// ---------- Play time ----------
const day = new Date().toISOString().slice(0, 10);
const hour = new Date().toISOString().slice(0, 13);
const hourBefore = sql(`SELECT COALESCE(SUM(taps), 0) AS t, COALESCE(SUM(active_ms), 0) AS ms FROM hourly_activity WHERE hour = '${hour}'`)[0];
const ws = await a.connect();
await ws.taps(5);
await ws.taps(5);
await wait(1200);
await ws.taps(3);
await ws.buy("cold");
ws.close();
await wait(300);
// The daily save state flushes the Probe's queue to D1 first. `force`: without it, a second run on the same day skips it.
await admin("daily-save", { method: "POST", body: JSON.stringify({ force: true }) });
await wait(500);
row = sql(`SELECT taps, active_ms FROM daily_km WHERE day = '${day}' AND device_id = '${devA}'`)[0];
check(row && row.taps === 13, `13 taps reached daily_km: ${row?.taps}`);
check(row && row.active_ms >= 120_000 + 1000 && row.active_ms < 120_000 + 5000, `active time is the 2-minute windows joined, not 4 × 2 minutes: ${row?.active_ms} ms`);
const hourAfter = sql(`SELECT COALESCE(SUM(taps), 0) AS t, COALESCE(SUM(active_ms), 0) AS ms FROM hourly_activity WHERE hour = '${hour}'`)[0];
check(hourAfter.t - hourBefore.t >= 13 && hourAfter.ms - hourBefore.ms >= 120_000, `the hour's totals grew: +${hourAfter.t - hourBefore.t} taps, +${hourAfter.ms - hourBefore.ms} ms`);

// ---------- Retention and sources from made-up players ----------
const ago = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
const made = [
  // [id, source, days played (ago)]
  [`st-${run}-1`, "reddit", [20, 19, 13]], // back on day 1 and day 7
  [`st-${run}-2`, "reddit", [20]], // never back
  [`st-${run}-3`, "instagram", [10, 9]], // back on day 1, not 7
  [`st-${run}-4`, "instagram", [0]], // today: too new for any
];
for (const [id, src, days] of made) {
  sql(`INSERT INTO device_sources (device_id, source, kind, first_at) VALUES ('${id}', '${src}-${run}', 'desktop', ${Date.now()})`);
  for (const k of days) sql(`INSERT INTO daily_km (day, device_id, km, taps, active_ms) VALUES ('${ago(k)}', '${id}', 10, 4, 180000)`);
}
let res = await admin("stats?range=30");
const r = await res.json();
check(res.status === 200 && r.range === 30 && r.days.length === 30 && r.days.at(-1).day === day, "the report: 30 days, ending today");
const red = r.sources.find((s) => s.source === `reddit-${run}`);
const ins = r.sources.find((s) => s.source === `instagram-${run}`);
check(red?.newPlayers === 2 && red.d1.of === 2 && red.d1.back === 1 && red.d7.of === 2 && red.d7.back === 1 && red.taps === 16, `reddit: 2 new, 1 of 2 back on day 1 and day 7, 16 taps: ${JSON.stringify(red)}`);
check(ins?.newPlayers === 2 && ins.d1.of === 1 && ins.d1.back === 1 && ins.d7.of === 1 && ins.d7.back === 0, `instagram: today's player isn't counted for day 1 yet: ${JSON.stringify(ins)}`);
check(r.sources.some((s) => s.source === "tiktok" && s.newPlayers >= 1), "the TikTok browser that tapped is a new player from tiktok");
const cohort = r.retention.reduce((t, x) => t + x.players, 0);
check(cohort === r.players.newPlayers && cohort >= 5, `the retention weeks add up to the new players (${cohort})`);
check(r.days.find((x) => x.day === ago(20)).newPlayers >= 2, "new players per day counts a player on their first day");
check(r.playTime.playerDays > 0 && r.playTime.medianPerPlayerDay > 0 && r.playTime.totalMinutes > 0, `play time: median ${r.playTime.medianPerPlayerDay} min, ${r.playTime.playerDays} player-days`);
check(r.hours.some((h) => h.hour === hour && h.taps >= 13), "the busiest hours include this hour's taps");
check(r.referrers.every((x) => typeof x.host === "string" && typeof x.n === "number"), "other's referring sites are counts by host");
const text = JSON.stringify(r);
check(![devA, `st-${run}-1`].some((id) => text.includes(id)), "no device id anywhere in the report");
check((await admin("stats?range=7").then((x) => x.json())).days.length === 7 && (await admin("stats?range=999").then((x) => x.json())).range === 30, "7 days works; an odd range falls back to 30");

// ---------- The CSV ----------
res = await admin("stats-csv?range=7");
const csv = await res.text();
const lines = csv.trim().split("\n");
check(res.headers.get("content-type")?.startsWith("text/csv") && /attachment; filename="onesmallclick-daily-/.test(res.headers.get("content-disposition") ?? ""), "the CSV downloads as a file");
check(lines[0] === "day,newPlayers,newAccounts,active,taps,km,activeMinutes,shares,linkOpens,recruits" && lines.length === 8 && lines.at(-1).startsWith(day), "a header and one row per day, ending today");

// ---------- The daily cron keeps yesterday ----------
const old = ago(100);
sql(`INSERT INTO daily_km (day, device_id, km, taps, active_ms) VALUES ('${old}', 'st-${run}-old', 1, 1, 60000)`);
await fetch(`${base}/cdn-cgi/handler/scheduled?cron=${encodeURIComponent("5 0 * * *")}`);
await wait(3000);
const kept = sql(`SELECT data FROM stats_daily WHERE day = '${ago(1)}'`)[0];
check(kept && JSON.parse(kept.data).day === ago(1), "the daily cron keeps yesterday's totals in stats_daily");
check(sql(`SELECT active_ms FROM daily_km WHERE day = '${old}' AND device_id = 'st-${run}-old'`)[0].active_ms === 0, "a device's active time older than 90 days is cleared (its km stay)");

// ---------- Who can read it ----------
check((await fetch(`${base}/api/admin/stats`)).status === 401 && (await fetch(`${base}/api/admin/stats-csv`)).status === 401, "not signed in to /admin: 401");

// ---------- Tidy up ----------
sql(`DELETE FROM daily_km WHERE device_id LIKE 'st-${run}-%'`);
sql(`DELETE FROM device_sources WHERE device_id LIKE 'st-${run}-%'`);

console.log(`\n${failures === 0 ? "All" : "Not all"} checks passed (${failures} failed).`);
process.exit(failures ? 1 : 0);
