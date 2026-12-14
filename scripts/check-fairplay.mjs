// Phase F1a (prompts 205-206): the daily taper, fresh engines each day. Checks the rules in shared/fairplay.ts, then
// on the local game: the first taps count in full, each step down (half, a quarter, a tenth) counts less for the
// crew (today's km, the crew goal) while credits and "You've clicked" stay full, and the next UTC day starts fresh.
// Uses local test data only: it moves the probe's clock and resets the mission at the end.
//   node scripts/check-fairplay.mjs [http://localhost:5173]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FULL_TAPS_PER_DAY, TAPER, sharedTaps, tapWorth, tapsToNextStep } from "../shared/fairplay.ts";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));

// ---------- The rules (decisions 53-54) ----------
check(FULL_TAPS_PER_DAY === 3000 && TAPER.map((b) => b.worth).join() === "1,0.5,0.25,0.1", "3,000 full taps, then half, a quarter, a tenth");
check(tapWorth(0) === 1 && tapWorth(2999) === 1 && tapWorth(3000) === 0.5 && tapWorth(5999) === 0.5, "worth: full to 2,999, half from 3,000");
check(tapWorth(6000) === 0.25 && tapWorth(11_999) === 0.25 && tapWorth(12_000) === 0.1 && tapWorth(1e9) === 0.1, "a quarter from 6,000, a tenth from 12,000, never zero");
check(sharedTaps(0, 10) === 10 && sharedTaps(2995, 10) === 7.5, "a batch across the first step splits (5 full + 5 half)");
check(sharedTaps(5990, 20) === 5 + 2.5 && sharedTaps(11_990, 20) === 2.5 + 1, "and across the later steps");
check(sharedTaps(0, 20_000) === 3000 + 1500 + 1500 + 800, "a whole 20,000-tap day counts as 6,800");
check(sharedTaps(100, 0) === 0 && sharedTaps(-5, 1) === 1, "no taps count nothing; a bad count starts at 0");
check(tapsToNextStep(0) === 3000 && tapsToNextStep(3500) === 2500 && tapsToNextStep(20_000) === Infinity, "taps left before the next step");

// ---------- A player ----------
function player() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const keep = (res) => {
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      jar.set(kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1));
    }
    return res;
  };
  const req = async (path, body) =>
    keep(await fetch(base + path, { method: body ? "POST" : "GET", headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json" }, body: body && JSON.stringify(body) }));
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

// ---------- On the game ----------
await admin("reset", {});
await admin("signal", { seconds: 40 * 3600 });
const a = player();
await a.req("/api/session");
const ws = await a.connect();
const cookie = a.cookie();
const per = ws.hello.me.tapKm;
check(per > 0, `connected; ${per} km a tap`);

/** 10 taps at `from` credited taps today: what changed for the player and for the crew. */
async function band(from) {
  if (from !== null) check((await admin("taps-today", { n: from }, cookie)).tapsToday === from, `taps today set to ${from.toLocaleString("en-GB")}`);
  const goal0 = (await admin("state")).probe.goal?.km ?? 0;
  await wait(1100); // the tap bucket refills
  const before = await ws.taps(0);
  const after = await ws.taps(10);
  const goal1 = (await admin("state")).probe.goal?.km ?? 0;
  return {
    taps: after.taps,
    km: after.km,
    credits: after.me.credits - before.me.credits,
    kmToday: after.kmToday - before.kmToday,
    tapsToday: after.tapsToday - before.tapsToday,
    goal: goal1 - goal0,
  };
}

const full = await band(null);
check(full.taps === 10 && full.km === 10 * per, `10 taps credited, ${full.km} km`);
check(near(full.kmToday, 10 * per) && near(full.goal, 10 * per), `fresh engines: today's km and the crew goal +${full.kmToday} (in full)`);
const creditRate = full.credits / full.km;
for (const [from, worth] of [[3000, 0.5], [6000, 0.25], [12_000, 0.1]]) {
  const r = await band(from);
  check(r.km === 10 * per && near(r.credits / r.km, creditRate) && r.tapsToday === 10, `from ${from.toLocaleString("en-GB")}: credits and You've clicked still in full (+${r.credits.toFixed(1)} credits, +10 clicks)`);
  check(near(r.kmToday, 10 * per * worth) && near(r.goal, 10 * per * worth), `  today's km and the crew goal count ${worth} (+${r.kmToday})`);
}

// The next UTC day: fresh engines.
await admin("taps-today", { n: 20_000 }, cookie);
const s = await admin("state");
const toMidnight = (Math.ceil((s.serverNow + 1) / 86_400_000) * 86_400_000 - s.serverNow) / 3_600_000;
await admin("clock", { hours: Math.ceil(toMidnight * 100) / 100 + 0.05 });
await admin("signal", { seconds: 40 * 3600 });
const next = await band(null);
check(next.tapsToday === 10 && near(next.kmToday, 10 * per), `after 00:00 UTC: taps count in full again (+${next.kmToday} km today)`);

ws.close();
await admin("reset", {});
console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
