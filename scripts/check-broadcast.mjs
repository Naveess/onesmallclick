// Local check of phase A2b-2: announcements from mission control. The banner (reaching an open screen over the socket
// at once, its start and end, one at a time, taken down; when a browser shows it), the fourth alert switch "News from
// mission control" (on for browsers that had alerts before it, old apps sending three switches, off means off), the
// push broadcast (each browser told that announcement's own words, the 3-a-day limit, how many it reached), the Discord
// post, the checks on what /admin sends (no emails or ids), and the admin log. Local only (needs DEV_SIGN_IN_LINKS=1):
//   node scripts/check-broadcast.mjs [http://localhost:5173]
import { createServer } from "node:http";
import { exec } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { bannerLive, bannerShows, personalData, ANNOUNCE_PUSH_BODY_MAX } from "../shared/announce.ts";
import { PUSH_MAX_PER_DAY } from "../shared/push.ts";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const admin = async (action, body) => {
  const res = await fetch(`${base}/api/admin/${action}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
// Not execSync: that freezes this script for seconds, and the server hangs up on its idle connections meanwhile.
const run = promisify(exec);
const sql = (q) => run(`npx wrangler d1 execute onesmallclick --local --command "${q}"`, { cwd: ROOT });
const sqlJson = async (q) => JSON.parse((await run(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT })).stdout)[0].results;

function browser() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const req = async (path, body) => {
    const res = await fetch(base + path, { method: body ? "POST" : "GET", headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      jar.set(kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1));
    }
    return { status: res.status, body: await res.json().catch(() => ({})) };
  };
  const connect = async () => {
    const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/probe`, { headers: { Cookie: cookie(), Origin: base } });
    const states = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === "hello" || m.t === "state") states.push(m.probe);
    };
    await new Promise((res) => (ws.onopen = res));
    /** Waits until a snapshot passes `test`, or gives up. */
    const until = async (test, ms = 4000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        const i = states.findIndex(test);
        if (i >= 0) return states.splice(0, i + 1)[i];
        await wait(100);
      }
      return null;
    };
    return { until, close: () => ws.close() };
  };
  return { req, connect };
}

// Without a key the game queues no alerts at all, which would look like the alerts being broken (prompt 402).
if (!(await (await fetch(`${base}/api/push/config`)).json()).available) {
  console.log("CAN'T CHECK  there's no push key in .dev.vars, so no alerts are sent here. Run: node scripts/make-vapid.mjs, then restart npm run dev.");
  process.exit(1);
}

// ---------- When a browser shows the banner (shared/announce.ts) ----------
const now = Date.now();
const a = { id: 7, level: "info", title: "T", body: "B", startsAt: now, endsAt: now + 3_600_000 };
const calm = { safe: false, urgent: false };
check(bannerShows(a, now + 1000, [], calm), "the banner shows between its start and end");
check(!bannerShows(a, now - 1000, [], calm) && !bannerLive(a, now - 1000), "…not before it starts");
check(!bannerShows(a, now + 3_600_000, [], calm) && !bannerLive(a, now + 3_600_000), "…and not from its end");
check(!bannerShows(a, now + 1000, [7], calm) && bannerShows(a, now + 1000, [6], calm), "closed on this device: gone; a different banner still shows");
check(!bannerShows(a, now + 1000, [], { safe: true, urgent: false }), "hidden in safe mode (the Ping matters more)");
check(!bannerShows(a, now + 1000, [], { safe: false, urgent: true }), "never over THRUST in the signal's final 60 seconds");
check(!bannerShows(null, now, [], calm), "no banner set: nothing");

// ---------- No personal details ----------
check(personalData("Write to nav@example.com") === "an email address", "an email address is caught");
check(personalData("device 3f2b8c1e-9a7d-4c2e-b1f0-123456789abc") === "an id", "a device id (UUID) is caught");
check(personalData("account a:Xk3PqR9z") === "an account key", "an account key is caught");
check(personalData("token AbC123dEf456GhI789jKl0") === "an id", "a long random token is caught");
check(personalData("The landing burn starts at 20:00 UTC! Congratulations, crew, on reaching Mars.") === null, "ordinary text (times, names, punctuation) passes");
check(personalData("internationalisation-counterrevolutionaries") === null, "a long ordinary word passes");

// ---------- Setting up: a stand-in push service and four browsers ----------
const hits = [];
const server = createServer((req, res) => {
  hits.push(req.url.split("/").pop());
  req.resume();
  res.writeHead(201);
  res.end();
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const ep = (id) => `http://127.0.0.1:${port}/push/${id}`;
const got = (id) => hits.filter((h) => h === id).length;

await admin("reset", {});
await sql("DELETE FROM network_caps WHERE kind = 'push'; DELETE FROM push_subscriptions; DELETE FROM announcements; DELETE FROM admin_log WHERE action LIKE 'announce%'");
await admin("announce-down", { reason: "check: clear" }); // any banner left from an earlier run
await wait(800);
const day = new Date((await admin("state")).serverNow).toISOString().slice(0, 10);

const p1 = browser(); // a new app: four switches
const p2 = browser(); // an app loaded before A2b-2: three switches
const p3 = browser(); // turns News off
const p4 = browser(); // will be at today's limit
for (const p of [p1, p2, p3, p4]) await p.req("/api/session");
let r = await p1.req("/api/push/subscribe", { endpoint: ep("p1"), prefs: { signal: true, burn: true, vote: true, news: true } });
check(r.body.on && r.body.prefs.news === true, "a new app turns alerts on: News is on with the other three");
r = await p2.req("/api/push/subscribe", { endpoint: ep("p2"), prefs: { signal: true, burn: false, vote: true } });
check(r.status === 200 && r.body.prefs.news === true && r.body.prefs.burn === false, "an older app sending three switches works, and gets News on");
r = await p3.req("/api/push/subscribe", { endpoint: ep("p3") });
r = await p3.req("/api/push/prefs", { endpoint: ep("p3"), prefs: { signal: true, burn: true, vote: true, news: false } });
check(r.body.prefs.news === false, "News can be switched off");
r = await p3.req("/api/push/prefs", { endpoint: ep("p3"), prefs: { signal: true, burn: true, vote: false } });
check(r.body.prefs.news === false && r.body.prefs.vote === false, "an older app saving its three switches leaves News as it was");
r = await p3.req("/api/push/prefs", { endpoint: ep("p3"), prefs: { signal: true, burn: true, vote: true, news: "yes" } });
check(r.status === 400, "a News switch that isn't true or false is refused");
await p4.req("/api/push/subscribe", { endpoint: ep("p4") });
await sql(`UPDATE push_subscriptions SET sent_day = '${day}', sent_today = ${PUSH_MAX_PER_DAY} WHERE endpoint = '${ep("p4")}'`);
// A browser that turned alerts on before migration 0025: its row has no News value of its own, so it takes the default.
await sql(`INSERT INTO push_subscriptions (endpoint, device_id, created_at, a_signal, a_burn, a_vote) VALUES ('${ep("old")}', 'check-old-device', 1, 1, 1, 1)`);
const old = (await sqlJson(`SELECT a_news FROM push_subscriptions WHERE endpoint = '${ep("old")}'`))[0];
check(old?.a_news === 1, "a browser that had alerts on before has News on, without being asked");

// ---------- What /admin can send ----------
const ok = { title: "Launch day", body: "OneSmallClick is open to everyone.", level: "celebration", reason: "check" };
const end = (h) => Date.now() + h * 3_600_000;
r = await admin("announce-send", { ...ok, channels: { banner: false, push: false, discord: false } });
check(r.status === 400, "nothing ticked: refused");
r = await admin("announce-send", { ...ok, body: "Ask nav@example.com", channels: { banner: true }, endsAt: end(1) });
check(r.status === 400 && /email/.test(r.error), "an email address in the text: refused");
r = await admin("announce-send", { ...ok, title: "For 3f2b8c1e-9a7d-4c2e-b1f0-123456789abc", channels: { discord: true } });
check(r.status === 400, "a device id in the title: refused");
r = await admin("announce-send", { ...ok, body: "x".repeat(ANNOUNCE_PUSH_BODY_MAX + 1), channels: { push: true } });
check(r.status === 400, `pushed text over ${ANNOUNCE_PUSH_BODY_MAX} characters (what a phone shows): refused`);
r = await admin("announce-send", { ...ok, body: "x".repeat(ANNOUNCE_PUSH_BODY_MAX + 1), channels: { banner: true }, endsAt: end(1) });
check(r.status === 200, "…but fine for a banner alone");
r = await admin("announce-send", { ...ok, channels: { banner: true }, endsAt: Date.now() - 1000 });
check(r.status === 400, "a banner that ends before it starts: refused");
r = await admin("announce-send", { ...ok, channels: { banner: true }, endsAt: end(24 * 8) });
check(r.status === 400, "a banner up for more than 7 days: refused");
r = await admin("announce-send", { ...ok, level: "shouting", channels: { discord: true } });
check(r.status === 400, "an unknown level: refused");
r = await admin("announce-send", { ...ok, reason: "", channels: { discord: true } });
check(r.status === 400, "no reason for the log: refused");

// ---------- The banner reaches an open screen at once ----------
const sock = await p1.connect();
r = await admin("announce-send", { ...ok, title: "Maintenance tonight", level: "warning", channels: { banner: true }, endsAt: end(2) });
const firstId = r.banner?.id;
check(r.status === 200 && r.banner?.title === "Maintenance tonight", "a banner is set");
let snap = await sock.until((p) => p.announcement?.id === firstId);
check(!!snap && snap.announcement.level === "warning" && snap.announcement.endsAt > Date.now(), "an open screen gets it over the socket straight away, with its level and end");
r = await admin("announce-send", { ...ok, title: "Second banner", level: "info", channels: { banner: true }, endsAt: end(1) });
snap = await sock.until((p) => p.announcement?.title === "Second banner");
check(!!snap, "one at a time: a new banner replaces the old on open screens");
const replaced = r.recent.find((x) => x.id === firstId);
check(!!replaced?.takenDownAt, "…and the old one is recorded as taken down");
r = await admin("announce-send", { ...ok, title: "Later on", channels: { banner: true }, startsAt: end(1), endsAt: end(3) });
snap = await sock.until((p) => p.announcement?.title === "Later on");
check(!!snap && snap.announcement.startsAt > Date.now() + 50 * 60_000 && !bannerLive(snap.announcement, Date.now()), "a banner set to start later reaches screens but isn't up until then");
r = await admin("announce-down", { reason: "check: take down" });
snap = await sock.until((p) => p.announcement === null || p.announcement === undefined);
check(r.status === 200 && r.banner === null && !!snap, "Take it down: gone from open screens at once");
r = await admin("announce-down", { reason: "check: again" });
check(r.status === 400, "taking down when there's no banner: refused");
sock.close();
const fresh = await p2.connect();
r = await admin("announce-send", { ...ok, title: "Still here", channels: { banner: true }, endsAt: end(1) });
const restarted = await p3.connect();
snap = await restarted.until((p) => p.announcement?.title === "Still here");
check(!!snap, "a screen that opens later gets the banner in its first update");
fresh.close();
restarted.close();
await admin("announce-down", { reason: "check: tidy" });

// ---------- The push broadcast ----------
hits.length = 0;
const before = await admin("announce");
check(before.reach.newsOn === 4 && before.reach.atLimit === 1, `/admin's estimate: 4 browsers with News on (1 at today's limit), got ${before.reach.newsOn} and ${before.reach.atLimit}`);
r = await admin("announce-send", { ...ok, title: "News: we've launched", body: "A fresh mission to Mars starts now.", channels: { push: true } });
const pushId = r.recent[0].id;
await wait(3000);
check(got("p1") === 1 && got("p2") === 1, "browsers with News on get the alert (the older app's too)");
check(got("old") === 1, "…and the browser from before the switch existed");
check(got("p3") === 0, "News switched off: nothing");
check(got("p4") === 0, `already had ${PUSH_MAX_PER_DAY} alerts today: skipped`);
let n = await p1.req("/api/notice", { endpoint: ep("p1") });
check(n.body.title === "News: we've launched" && n.body.body === "A fresh mission to Mars starts now." && n.body.tag === `osc-news-${pushId}`, "the browser asks what to show: that announcement's own words");
n = await p1.req("/api/notice", { endpoint: ep("p1") });
check(n.body.title === "OneSmallClick", "asked again: the general line (already shown)");
const counted = (await sqlJson(`SELECT sent_today FROM push_subscriptions WHERE endpoint = '${ep("p1")}'`))[0];
check(counted?.sent_today === 1, "it counts toward the browser's 3 a day");
r = await admin("announce");
check(r.recent.find((x) => x.id === pushId)?.pushSent === 3, "/admin shows how many it reached (3)");
// Two broadcasts close together: each browser shows the one it was sent last.
hits.length = 0;
await admin("announce-send", { ...ok, title: "Second news", body: "Another one.", channels: { push: true } });
await wait(3000);
n = await p2.req("/api/notice", { endpoint: ep("p2") });
check(n.body.title === "Second news", "a second broadcast shows its own words, not the first's");
// The browser's third alert today, then no more.
await admin("announce-send", { ...ok, title: "Third news", body: "A third.", channels: { push: true } });
await wait(3000);
hits.length = 0;
await admin("announce-send", { ...ok, title: "Fourth news", body: "Too many.", channels: { push: true } });
await wait(3000);
check(got("p1") === 0 && got("p2") === 0, `after ${PUSH_MAX_PER_DAY} alerts in a day, a 4th broadcast reaches nobody who's had 3`);

// ---------- The Discord post ----------
r = await admin("announce-send", { ...ok, title: "Discord only", body: "Hello, channel.", channels: { discord: true }, discordTone: "orange" });
await wait(1500);
const st = await admin("state");
const post = st.discord.recent.find((d) => d.title === "Discord only");
check(!!post && post.text === "Hello, channel.", "the post goes into the Discord queue (listed in /admin's Discord card)");
check(r.recent[0].discordTone === "orange", "…with the tone chosen");

// ---------- All three at once, and the log ----------
hits.length = 0;
await sql(`UPDATE push_subscriptions SET sent_today = 0`);
r = await admin("announce-send", { ...ok, title: "All three", body: "Banner, alert and post.", channels: { banner: true, push: true, discord: true }, endsAt: end(1) });
await wait(3000);
check(r.banner?.title === "All three" && got("p1") === 1 && (await admin("state")).discord.recent.some((d) => d.title === "All three"), "one send can go to all three places");
const log = await sqlJson(`SELECT action, reason FROM admin_log WHERE action LIKE 'announce%' ORDER BY id`);
const actions = new Set(log.map((l) => l.action));
check(["announce-banner", "announce-push", "announce-discord", "announce-down"].every((x) => actions.has(x)), "every send and take-down is in the admin log");
check(log.every((l) => l.reason && l.reason.length >= 3), "…each with its reason");
const leak = (await sqlJson(`SELECT COUNT(*) AS c FROM announcements WHERE title LIKE '%@%' OR body LIKE '%@%'`))[0].c;
check(leak === 0, "nothing with an email address was stored");

// ---------- Tidy up ----------
await admin("announce-down", { reason: "check: tidy" });
server.close();
await sql("DELETE FROM push_subscriptions; DELETE FROM announcements");
await admin("reset", {});
console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
