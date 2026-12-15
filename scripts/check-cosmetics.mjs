// Local check of E4b part 2c: cosmetics. Mars's sky and trail belong to whoever helped on the Mars leg; you can put on
// only what you own; the choice moves to the account on sign-in and goes with a deleted account.
// Run against `npm run dev` (with DEV_SIGN_IN_LINKS="1"): node scripts/check-cosmetics.mjs [base URL]. It resets the local mission.
import { readFileSync } from "node:fs";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(new URL("../.dev.vars", import.meta.url), "utf-8"))[1];
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX";
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function browser() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const keep = (res) => {
    for (const c of res.headers.getSetCookie()) {
      const kv = c.split(";")[0];
      const k = kv.slice(0, kv.indexOf("="));
      if (/max-age=0/i.test(c)) jar.delete(k);
      else jar.set(k, kv.slice(kv.indexOf("=") + 1));
    }
    return res;
  };
  const req = async (path, body, extra = {}) =>
    keep(
      await fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json", ...extra },
        body: body && JSON.stringify(body),
      }),
    );
  const get = async (path) => (await req(path)).json();
  const post = async (path, body = {}) => (await req(path, body)).json();
  const admin = async (action, body) => (await req(`/api/admin/${action}`, body, { Authorization: `Bearer ${KEY}` })).json();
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
    const next = (t, ms = 4000) => {
      const i = queue.findIndex((m) => m.t === t);
      if (i >= 0) return Promise.resolve(queue.splice(i, 1)[0]);
      return Promise.race([new Promise((resolve) => waiters.push({ t, resolve })), wait(ms).then(() => null)]);
    };
    let seq = 0;
    const hello = await next("hello");
    return {
      ws,
      hello,
      next,
      taps: async (n) => (ws.send(JSON.stringify({ t: "taps", n, seq: ++seq })), next("credited")),
      buy: async (key) => (ws.send(JSON.stringify({ t: "buy", key, seq: ++seq })), next("me")),
      close: () => ws.close(),
    };
  };
  return { jar, get, post, admin, connect };
}
const anon = browser();
const admin = anon.admin;
const pick = async (who, slot, item) => {
  const res = await fetch(base + "/api/cosmetics", {
    method: "POST",
    headers: { Cookie: [...who.jar].map(([k, v]) => `${k}=${v}`).join("; "), Origin: base, "Content-Type": "application/json" },
    body: JSON.stringify({ slot, item }),
  });
  return { status: res.status, body: await res.json() };
};

await admin("reset", {});
await admin("signal", { seconds: 200 * 3600 });

const A = browser(); // taps: owns Mars's two
await A.get("/api/session");
const B = browser(); // never taps
await B.get("/api/session");
const G = browser(); // taps as a guest, picks, then signs in
await G.get("/api/session");

let c = await A.get("/api/cosmetics");
check(c.owned.length === 0 && c.inUse.sky === null && c.inUse.trail === null, "before any arrival: nothing owned, the defaults on");
check((await pick(A, "sky", "mars-dust")).status === 403, "can't put on the Mars-dust sky before owning it");

const a = await A.connect();
const g = await G.connect();
await wait(1100);
await a.taps(10);
await g.taps(3);
await admin("leg-start", { days: 24 });
const st = await admin("state");
await admin("distance", { km: st.probe.routeKm });
await wait(2000);
check((await admin("state")).probe.stop === "mars", "arrived at Mars");

c = await A.get("/api/cosmetics");
check(c.owned.includes("mars-dust") && c.owned.includes("red-dust"), `A helped: owns ${c.owned.join(", ")}`);
check(c.owned.includes("gold-foil") && c.firstGold !== null, "a Gold arrival (day 24): A owns Gold foil, and firstGold names the leg");
c = await B.get("/api/cosmetics");
check(c.owned.length === 0 && c.firstGold !== null, "B didn't tap: owns nothing, Gold foil included");
check((await pick(B, "trail", "red-dust")).status === 403, "B can't put on the Red dust trail");

let r = await pick(A, "sky", "mars-dust");
check(r.status === 200 && r.body.inUse.sky === "mars-dust", "A puts on the Mars-dust sky");
r = await pick(A, "trail", "red-dust");
check(r.status === 200 && r.body.inUse.trail === "red-dust" && r.body.inUse.sky === "mars-dust", "A puts on the Red dust trail too (the sky stays)");
check((await pick(A, "sky", "red-dust")).status === 400, "a trail can't go in the sky slot");
check((await pick(A, "hat", "mars-dust")).status === 400, "no such slot");
check((await pick(B, "paint", "gold-foil")).status === 403, "B can't put on Gold foil");
r = await pick(A, "paint", "gold-foil");
check(r.status === 200 && r.body.inUse.paint === "gold-foil", "A puts on Gold foil");
check((await pick(A, "trail", "gold-foil")).status === 400, "a paint can't go in the trail slot");
r = await pick(A, "sky", null);
check(r.status === 200 && r.body.inUse.sky === null && r.body.inUse.trail === "red-dust", "A goes back to the night sky");
c = await A.get("/api/cosmetics");
check(c.inUse.sky === null && c.inUse.trail === "red-dust", "the server kept A's choices");

// The guest's choice moves to the account; deleting the account takes it away.
r = await pick(G, "trail", "red-dust");
check(r.status === 200, "G (a guest) puts on the Red dust trail");
const s = await G.post("/api/auth/email", { email: `cos${Date.now()}@example.com`, token: TOKEN });
await G.post("/api/auth/confirm", { t: new URL(s.devLink).hash.slice(3) });
await G.post("/api/auth/name", { name: (await G.get("/api/auth/names")).offers[0] });
await wait(800);
c = await G.get("/api/cosmetics");
check(c.owned.includes("red-dust") && c.inUse.trail === "red-dust", "G signed in: the account owns Mars's two and has the trail on");
check((await G.post("/api/auth/delete")).ok, "G deleted the account");
c = await G.get("/api/cosmetics");
check(c.owned.length === 0 && c.inUse.trail === null, "G, a fresh guest now, owns nothing and has the defaults");

// No device at all: the defaults, and no saving.
const none = await (await fetch(base + "/api/cosmetics")).json();
check(none.owned.length === 0 && none.inUse.sky === null, "no device: nothing owned");

a.close();
g.close();

// A Bronze arrival gives no Gold foil, and the reset took A's away.
await admin("reset", {});
await admin("signal", { seconds: 200 * 3600 });
const a2 = await A.connect();
await wait(1100);
await a2.taps(5);
await admin("leg-start", { days: 60 });
await admin("distance", { km: (await admin("state")).probe.routeKm });
await wait(2000);
c = await A.get("/api/cosmetics");
check(c.owned.includes("red-dust") && !c.owned.includes("gold-foil") && c.firstGold === null && c.inUse.paint === null,
  `a Bronze arrival (day 60): A owns ${c.owned.join(", ")}, no Gold foil, and the paint shows the default`);
a2.close();
await admin("reset", {});
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
