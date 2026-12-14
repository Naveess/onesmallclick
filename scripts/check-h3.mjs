// Phase H3 (prompts 213-214): the news ticker and the lucky comet (decisions 42-43). On the local game: the news has
// real events only and names only signed-in players in today's top 10; a comet (sent with the comet-now test control)
// can be caught once, in time, by its own player; a catch doubles tap km for 30 seconds (the daily taper still applies
// to the crew's side, credits get the doubled km), other tabs hear about it, auto-thrust isn't doubled, nothing comes in
// the signal's final minute, and a late or wrong catch is refused. Local test data only; resets the mission.
//   node scripts/check-h3.mjs [http://localhost:5173]
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COMET_BOOST, COMET_BOOST_MS, COMET_EVERY_MAX_MS, COMET_EVERY_MIN_MS, COMET_VISIBLE_MS, nextCometAfter } from "../shared/comet.ts";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX";
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;

function player() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const req = async (path, body) => {
    const res = await fetch(base + path, { method: body ? "POST" : "GET", headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      jar.set(kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1));
    }
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
  const connect = async () => {
    const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/probe`, { headers: { Cookie: cookie(), Origin: base } });
    const queue = [];
    const waiters = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      const i = waiters.findIndex((w) => w.t === m.t);
      if (i >= 0) waiters.splice(i, 1)[0].resolve(m);
      else queue.push(m);
    };
    await new Promise((res) => (ws.onopen = res));
    const next = (t, ms = 5000) => {
      const i = queue.findIndex((m) => m.t === t);
      if (i >= 0) return Promise.resolve(queue.splice(i, 1)[0]);
      return Promise.race([new Promise((resolve) => waiters.push({ t, resolve })), wait(ms).then(() => null)]);
    };
    let seq = 0;
    const hello = await next("hello");
    return {
      hello,
      next,
      taps: async (n) => {
        ws.send(JSON.stringify({ t: "taps", n, seq: ++seq }));
        return next("credited");
      },
      catch: async (id) => {
        ws.send(JSON.stringify({ t: "catch", id, seq: ++seq }));
        return next("lucky");
      },
      close: () => ws.close(),
    };
  };
  return { req, connect, cookie };
}
const admin = async (action, body, cookie) =>
  (
    await fetch(`${base}/api/admin/${action}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: body && JSON.stringify(body),
    })
  ).json();

// ---------- The rules ----------
check(COMET_BOOST === 2 && COMET_BOOST_MS === 30_000 && COMET_VISIBLE_MS === 8_000, "double tap power for 30 s; a comet crosses in 8 s");
const waits = Array.from({ length: 200 }, () => nextCometAfter());
check(waits.every((w) => w >= COMET_EVERY_MIN_MS && w < COMET_EVERY_MAX_MS) && nextCometAfter(0) === 20 * 60_000, "one comet every 20-40 minutes of active play");

await admin("reset", {});
await admin("signal", { seconds: 40 * 3600 });

// ---------- The news (decision 42) ----------
const run = Date.now().toString(36);
const s = player();
await s.req("/api/session");
const link = await s.req("/api/auth/email", { email: `h3-${run}@example.com`, token: TOKEN });
await s.req("/api/auth/confirm", { t: new URL(link.devLink).hash.slice(3) });
const me = await s.req("/api/session");
const found = await fetch(`${base}/api/admin/search?q=${encodeURIComponent(`h3-${run}@example.com`)}`, { headers: { Authorization: `Bearer ${KEY}` } }).then((x) => x.json());
const acct = (found.find((p) => p.email === `h3-${run}@example.com`)?.key ?? "").slice(2);
check(!!acct && !!me.account, `a signed-in player (${me.account?.name})`);
sql("DELETE FROM daily_km WHERE device_id LIKE 'h3-dev-%'"); // a run that stopped half-way leaves its row
const day = new Date().toISOString().slice(0, 10);
const mission = sql("SELECT MAX(id) AS id FROM missions")[0].id;
// The log's times are the game's clock, which other local checks move forward: write these as the newest lines.
const now = Math.max(Date.now(), sql("SELECT MAX(at) AS t FROM log_entries")[0].t ?? 0) + 10;
sql(`INSERT INTO daily_km (day, device_id, km, tap_km, account_id) VALUES ('${day}', 'h3-dev-${run}', 999999999999, 0, '${acct}') ON CONFLICT (day, device_id) DO UPDATE SET km = excluded.km`);
sql(`INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES (${mission}, ${now}, 'signal_restored', 'Signal restored by ${me.account.name}', 'x', '{\\"by\\":\\"${me.account.name}\\",\\"account\\":\\"${acct}\\"}')`);
sql(`INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES (${mission}, ${now - 1}, 'probe_woken', 'Probe woken by zz_guest_${run}', 'x', '{\\"by\\":\\"zz_guest_${run}\\",\\"device\\":\\"nobody-${run}\\"}')`);
sql(`INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES (${mission}, ${now - 2}, 'milestone', 'Milestone 9: check-h3 ${run}', 'x', '{}')`);
let news = await admin("news");
const texts = news.items.filter((i) => i.k === "log").map((i) => i.text);
check(texts.includes(`Signal restored by ${me.account.name}`), "a signed-in player in today's top 10 is named");
check(texts.includes("Probe woken by a crew member") && !texts.some((t) => t.includes(`zz_guest_${run}`)), "anyone else is 'a crew member'");
check(texts.includes(`Milestone 9: check-h3 ${run}`), "milestones come from the mission log");
const today = news.items.find((i) => i.k === "today");
check(!!today && today.km >= 999999999999, `today's crew km (${today?.km})`);
check(news.items.every((i) => ["log", "save", "today", "country", "comets"].includes(i.k)), "only real event kinds");
const pub = await fetch(`${base}/api/news`);
check(pub.ok && /max-age=60/.test(pub.headers.get("Cache-Control") ?? ""), "GET /api/news is public and cached for a minute");
sql(`DELETE FROM log_entries WHERE body = 'x' AND at >= ${now - 2}`);
sql(`DELETE FROM daily_km WHERE device_id = 'h3-dev-${run}'`);

// ---------- The lucky comet (decision 43) ----------
const a = player();
await a.req("/api/session");
const ws = await a.connect();
const other = await a.connect(); // a second tab
const cookie = a.cookie();
const per = ws.hello.me.tapKm;
const auto0 = ws.hello.me.autoKmS;
await ws.taps(1);

let r = await admin("comet-now", {}, cookie);
let comet = await ws.next("comet");
const seen = await other.next("comet", 2000);
check(seen?.id === comet?.id, "the test control shows it on each of the player's open tabs");
if (!comet) console.log("      comet-now said", JSON.stringify(r));
check(r.sent === true && !!comet?.id && Math.abs(comet.until - comet.now - COMET_VISIBLE_MS) < 1500, `comet-now sends a comet (${comet?.id}, gone in ${comet ? comet.until - comet.now : "?"} ms)`);
let l = await ws.catch("wrong-id");
check(l?.ok === false && l.until === 0, "a catch with the wrong id is refused");
await wait(1100);
let c = await ws.taps(10);
check(c.km === 10 * per, `no boost yet: 10 taps = ${c.km} km`);

l = await ws.catch(comet.id);
check(l?.ok === true && Math.abs(l.until - l.now - COMET_BOOST_MS) < 1500, `the right comet in time: boosted for ${l ? Math.round((l.until - l.now) / 1000) : "?"} s`);
const told = await other.next("lucky", 2000);
check(told?.ok === true && told.until === l.until, "the player's other tab hears about it");
l = await ws.catch(comet.id);
check(l?.ok === false, "the same comet can't be caught twice");

await wait(1100);
const goal0 = (await admin("state")).probe.goal?.km ?? 0;
const b0 = await ws.taps(0);
c = await ws.taps(10);
const goal1 = (await admin("state")).probe.goal?.km ?? 0;
check(c.taps === 10 && near(c.km, 10 * per * COMET_BOOST), `boosted: 10 taps = ${c.km} km (double), still 10 taps`);
check(near(c.kmToday - b0.kmToday, 10 * per * 2) && near(goal1 - goal0, 10 * per * 2), "the crew's side gets the doubled km too");
check(c.me.autoKmS === auto0, "auto-thrust isn't doubled");

// The daily taper still applies to the boosted taps (shared/fairplay.ts).
await admin("taps-today", { n: 3000 }, cookie);
await wait(1100);
const b1 = await ws.taps(0);
c = await ws.taps(10);
check(near(c.km, 10 * per * 2) && near(c.kmToday - b1.kmToday, 10 * per * 2 * 0.5), `past 3,000 taps: credits get ${c.km} km, the crew half of it (${c.kmToday - b1.kmToday})`);

// A late catch.
await admin("taps-today", { n: 0 }, cookie);
r = await admin("comet-now", {}, cookie);
comet = await ws.next("comet");
await other.next("comet", 2000);
await wait(COMET_VISIBLE_MS + 1500);
l = await ws.catch(comet.id);
check(l?.ok === false, "a catch after the comet has gone (plus a second's grace) is refused");

// The boost ends.
const left = (told.until - Date.now()) | 0;
await wait(Math.max(0, left + 2500));
await wait(1100);
c = await ws.taps(10);
check(near(c.km, 10 * per), `after 30 s: 10 taps = ${c.km} km again`);

// No comet in the signal's final minute.
await admin("signal", { seconds: 30 });
r = await admin("comet-now", {}, cookie);
check(r.blocked === true && r.sent === false, "no comet in the signal's final minute");
await admin("signal", { seconds: 40 * 3600 });
news = await admin("news");
const cm = news.items.find((i) => i.k === "comets");
check(!!cm && cm.n >= 1, `comets caught today go in the news (${cm?.n})`);

ws.close();
other.close();
await admin("reset", {});
console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
