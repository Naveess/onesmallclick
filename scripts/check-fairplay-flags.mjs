// Phase F1b (prompts 209-210): fair play's two flags and guests from their first tap (decisions 57-58). On the local
// game: a page load gives a cookie and a name but no devices row and no network count; the first THRUST writes exactly
// one row with that same name; a first vote or Ping does too; 10,000 credited taps in a UTC day raise "high-taps"; 300
// machine-steady tap gaps raise "steady-rhythm", a human-ish spread doesn't. Local test data only; resets the mission.
//   node scripts/check-fairplay-flags.mjs [http://localhost:5173]
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX"; // Turnstile's always-pass test token (local)
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
const rowsFor = (id) => sql(`SELECT name FROM devices WHERE id = '${id}'`);
const signupsFor = (id) => sql(`SELECT COUNT(*) AS n FROM net_signups WHERE player_key = '${id}'`)[0].n;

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
  const id = () => (jar.get("osc_device") ?? "").split(".")[0];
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
      taps: async (n, g) => {
        ws.send(JSON.stringify(g ? { t: "taps", n, seq: ++seq, g } : { t: "taps", n, seq: ++seq }));
        return next("credited");
      },
      close: () => ws.close(),
    };
  };
  return { req, connect, cookie, id };
}
const admin = async (action, body, cookie) =>
  (
    await fetch(`${base}/api/admin/${action}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: body && JSON.stringify(body),
    })
  ).json();
const openFlag = async (kind, key) => (await admin("flags")).open.find((f) => f.kind === kind && f.playerKey === key);

await admin("reset", {});
await admin("signal", { seconds: 40 * 3600 });

// ---------- Guests from their first tap (decision 58) ----------
const a = player();
const s1 = await a.req("/api/session");
const id = a.id();
check(/^[0-9a-f-]{36}$/.test(id), "a page load gives the browser a device cookie");
check(s1.crew === 0 && typeof s1.name === "string" && s1.name.includes("_"), `…and a name (${s1.name}), crew 0`);
check(rowsFor(id).length === 0 && signupsFor(id) === 0, "…but no devices row and no count toward the network");
const s2 = await a.req("/api/session");
check(s2.name === s1.name && s2.crew === 0 && rowsFor(id).length === 0, "a reload keeps the same name, still no row");
const ws = await a.connect();
check(rowsFor(id).length === 0, "opening the game's line alone writes nothing");
await ws.taps(0);
check(rowsFor(id).length === 0, "an empty tap batch writes nothing");
const c1 = await ws.taps(1);
await wait(500);
const rows = rowsFor(id);
check(c1.taps === 1 && rows.length === 1 && rows[0].name === s1.name, `the first credited THRUST writes one row, with the same name (${rows[0]?.name})`);
check(signupsFor(id) === 1, "…and counts it once toward the network");
await ws.taps(1);
await wait(300);
check(rowsFor(id).length === 1 && signupsFor(id) === 1, "more taps don't write it again");
const s3 = await a.req("/api/session");
check(s3.crew > 0 && s3.name === s1.name, `the next page load has a crew number (#${s3.crew}) and the same name`);

const v = player();
await v.req("/api/session");
const state = await admin("state");
const round = state.probe?.vote?.round ?? state.vote?.round;
const vr = await v.req("/api/vote", { token: TOKEN, round: round ?? "none", option: 0 });
check(rowsFor(v.id()).length === 1 && signupsFor(v.id()) === 1, `a first vote writes the row too (vote: ${vr.ok ? "counted" : vr.reason})`);

const pg = player();
await pg.req("/api/session");
const pr = await pg.req("/api/ping", { token: TOKEN });
if (pr.reason === "busy-network") console.log("SKIP  a first Ping writes the row (this network used today's local Ping cap)");
else check(rowsFor(pg.id()).length === 1, `a first Ping writes the row too (ping: ${pr.ok ? "counted" : pr.reason})`);

// ---------- Very high taps (decision 57) ----------
const cookie = a.cookie();
check(!(await openFlag("high-taps", id)), "no high-taps flag yet");
await admin("taps-today", { n: 9_995 }, cookie);
await wait(1100);
const c2 = await ws.taps(10);
await wait(800);
const high = await openFlag("high-taps", id);
check(c2.taps === 10 && !!high && high.evidence.taps >= 10_000, `crossing 10,000 credited taps today raises "high-taps" (${high?.evidence.taps})`);
await wait(1100);
await ws.taps(10);
await wait(500);
check((await admin("flags")).open.filter((f) => f.kind === "high-taps" && f.playerKey === id).length === 1, "…once (more taps don't raise another)");

// ---------- Machine-steady rhythm (decision 57) ----------
check(!(await openFlag("steady-rhythm", id)), "no steady-rhythm flag yet");
for (let i = 0; i < 14; i++) {
  await wait(150);
  await ws.taps(1, [20, 100 + (i % 2) * 0.5, 1, 0]); // 20 gaps ~100 ms apart, varying 1%
}
check(!(await openFlag("steady-rhythm", id)), "280 steady gaps: not yet");
await ws.taps(1, [20, 100, 1, 0]);
await wait(800);
const steady = await openFlag("steady-rhythm", id);
check(!!steady && steady.evidence.gaps >= 300 && steady.evidence.meanMs === 100, `300 steady gaps raise "steady-rhythm" (${steady?.evidence.gaps} gaps, ${steady?.evidence.meanMs} ms)`);

const h = player();
await h.req("/api/session");
const hw = await h.connect();
for (let i = 0; i < 20; i++) {
  await wait(120);
  await hw.taps(1, [20, 150, 150 * (i % 3 === 0 ? 0.02 : 0.08), 0]); // a person: mostly 8% spread
}
for (let i = 0; i < 20; i++) {
  await wait(120);
  await hw.taps(1, [20, 150, 2, i % 4 === 3 ? 1 : 0]); // steady, but a pause every 4th batch
}
for (let i = 0; i < 20; i++) {
  await wait(120);
  await hw.taps(1, [20, i % 2 ? 150 : 180, 2, 0]); // steady batches at different paces
}
await wait(800);
check(!(await openFlag("steady-rhythm", h.id())), "a human spread, pauses, or a changing pace never add up to 300");
await wait(120);
const bad = await hw.taps(1, [1e9, "x", null]);
check(bad?.taps === 1, "a malformed rhythm is ignored (the taps still count)");
hw.close();

ws.close();
await admin("reset", {});
console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
