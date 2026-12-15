// Local check of phase S3: crew rewards (decisions 67-71). A recruit becomes a rewarded recruit after signing in and
// playing on 2 UTC days; the recruiter gets credits, the new player a welcome boost, milestones unlock cosmetics.
//   node scripts/check-crew-rewards.mjs   (npm run dev must be running, with DEV_SIGN_IN_LINKS="1"; local test data only)
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
const sql = (q) => {
  const out = execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q.replace(/"/g, '\\"')}"`, { cwd: ROOT, encoding: "utf-8" });
  return JSON.parse(out)[0].results;
};

function browser(ip = `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`) {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const keep = (res) => {
    for (const c of res.headers.getSetCookie()) {
      const [kv, ...attrs] = c.split(";");
      const k = kv.slice(0, kv.indexOf("="));
      if (attrs.some((a) => /max-age=0/i.test(a.trim()))) jar.delete(k);
      else jar.set(k, kv.slice(kv.indexOf("=") + 1));
    }
    return res;
  };
  const req = async (path, body) =>
    keep(await fetch(base + path, { method: body ? "POST" : "GET", headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json", "CF-Connecting-IP": ip }, body: body && JSON.stringify(body) }));
  const get = async (path) => (await req(path)).json();
  const post = async (path, body = {}) => (await req(path, body)).json();
  const connect = async () => {
    const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/probe`, { headers: { Cookie: cookie(), Origin: base, "CF-Connecting-IP": ip } });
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
    const taps = async (n) => {
      ws.send(JSON.stringify({ t: "taps", n, seq: ++seq }));
      return next("credited");
    };
    /** Taps until this many have been credited (the bucket refills at 15 a second). */
    const tapTo = async (n) => {
      let got = 0;
      for (let i = 0; i < 20 && got < n; i++) {
        const c = await taps(Math.min(40, n - got));
        got += c?.taps ?? 0;
        if (got < n) await wait(1500);
      }
      return got;
    };
    return { ws, hello, next, taps, tapTo, close: () => ws.close() };
  };
  const device = () => jar.get("osc_device").split(".")[0];
  return { jar, get, post, connect, cookie, device };
}
const admin = async (action, body) =>
  (
    await fetch(`${base}/api/admin/${action}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    })
  ).json();
const reward = (dev) => sql(`SELECT reward FROM recruits WHERE device_id = '${dev}'`)[0]?.reward ?? null;
const status = (dev) => sql(`SELECT status FROM recruits WHERE device_id = '${dev}'`)[0]?.status ?? "none";
// Each ping first resets the signal (that also clears the 5-second "just saved" window).
const pingAs = async (X) => {
  await admin("signal", { seconds: 40 * 3600 });
  return X.post("/api/ping", { token: TOKEN });
};
const signIn = async (X, email) => {
  const s = await X.post("/api/auth/email", { email, token: TOKEN });
  await X.post("/api/auth/confirm", { t: new URL(s.devLink).hash.slice(3) });
};

await admin("reset", {}); // local test data only: a fresh mission, players kept

await admin("signal", { seconds: 200 * 3600 });
sql(`DELETE FROM recruits`);
sql(`DELETE FROM player_nets`);
sql(`DELETE FROM messages WHERE admin = 'crew rewards'`);
sql(`DELETE FROM flags WHERE kind = 'crew-network'`);
const stamp = Date.now();

// The recruiter, signed in, on their own network.
const R = browser("10.1.1.1");
await R.get("/api/session");
await signIn(R, `crew-r-${stamp}@example.com`);
await R.post("/api/auth/name", { name: (await R.get("/api/auth/names")).offers[0] });
const rKey = `a:${sql(`SELECT account_id FROM devices WHERE id = '${R.device()}'`)[0].account_id}`;
const { code } = await R.get("/api/crew-link");
check(/^[a-z0-9]{6}$/.test(code ?? ""), `the recruiter has a crew link (${code})`);
const inbox = async (X) => (await X.get("/api/inbox")).items ?? [];

/** A new player through R's link who taps 50 (an S2 recruit); signs in unless told not to. */
async function recruit(ip, signs = true, label = "n") {
  const X = browser(ip);
  await X.get("/api/session");
  await X.get(`/api/crew/${code}?m=invite&v=copy`);
  let ws = await X.connect();
  await wait(1100);
  await ws.tapTo(55);
  await wait(300);
  if (signs) {
    await signIn(X, `crew-${label}-${stamp}@example.com`);
    await X.post("/api/auth/name", { name: (await X.get("/api/auth/names")).offers[0] });
    // Signing in closes the guest's connection: play on as the account.
    ws.close();
    ws = await X.connect();
    await wait(1100);
  }
  return { X, ws };
}
/** Another day of play: the recruit's arrival and earlier days move a day back, then they tap today too. */
async function nextDay(rec) {
  await admin("crew-age", { device: rec.X.device(), days: 1 });
  await rec.ws.tapTo(10);
  await wait(300);
}

// --- 1. A recruit who signs in: the welcome boost, once; one day of play isn't enough ---
const A = await recruit("10.2.2.2", true, "a");
check(status(A.X.device()) === "recruit", "A is an S2 recruit (50 taps)");
let items = await inbox(A.X);
const welcome = items.find((m) => m.gift && "credits" in m.gift);
check(welcome && welcome.gift.credits === 2000, `A's welcome boost: ${welcome ? `${welcome.title}, ${welcome.gift.credits} credits` : "none"}`);
const got = welcome ? await A.X.post("/api/inbox/collect", { id: welcome.id }) : null;
check(got?.ok === true && got.credits === 2000, "A collects the welcome boost");
await signIn(A.X, `crew-a-${stamp}@example.com`);
check((await inbox(A.X)).filter((m) => m.gift).length === 1, "signing in again: no second welcome");
A.ws.close();
A.ws = await A.X.connect();
await wait(1100);
await admin("crew-rewards-now", {});
check(reward(A.X.device()) === null, "one day of play: not rewarded yet");

// --- 2. Some earlier rewards (older than a week), so A's is the 3rd: the Crew Leader trail ---
for (let i = 0; i < 2; i++)
  sql(`INSERT INTO recruits (device_id, recruiter_key, moment, channel, arrived_at, status, reward, rewarded_at) VALUES ('old-${stamp}-${i}', '${rKey}', 'invite', 'copy', ${stamp - 20 * 86_400_000}, 'recruit', 'rewarded', ${stamp - 10 * 86_400_000})`);
await R.get("/api/session"); // the recruiter is seen today (their network noted)
await nextDay(A);
await admin("crew-rewards-now", {});
check(reward(A.X.device()) === "rewarded", `two days of play, signed in, other network: ${reward(A.X.device())}`);
items = await inbox(R);
const thanks = items.find((m) => m.gift && "credits" in m.gift);
check(thanks && thanks.gift.credits >= 3000 && /joined your crew/.test(thanks.title), `the recruiter's gift: ${thanks ? `"${thanks.title}", ${thanks.gift.credits} credits` : "none"}`);
const c2 = thanks ? await R.post("/api/inbox/collect", { id: thanks.id }) : null;
check(c2?.ok === true && c2.credits === thanks.gift.credits, "the recruiter collects it");
check(items.some((m) => /Unlocked: Crew Leader trail/.test(m.title)), "3 rewarded: the milestone message");
let cos = await R.get("/api/cosmetics");
check(cos.owned.includes("crew-leader") && !cos.owned.includes("mission-control"), `3 rewarded: owns ${cos.owned.join(", ")}`);
const pick = await R.post("/api/cosmetics", { slot: "trail", item: "crew-leader" });
check(pick.ok === true && pick.inUse.trail === "crew-leader", "the recruiter puts on the Crew Leader trail");
const card = await R.get("/api/crew-card");
check(card.rewarded === 3, `the crew card counts ${card.rewarded} rewarded`);
const prof = await R.get("/api/profile");
check(prof.crewRewarded === 3, `the profile counts ${prof.crewRewarded} rewarded`);
await admin("crew-rewards-now", {});
check((await inbox(R)).filter((m) => m.gift).length === 1, "deciding again pays nothing twice");

// --- 3. A guest who plays two days but never signs in: no reward, no welcome ---
const G = await recruit("10.3.3.3", false, "g");
await nextDay(G);
await admin("crew-rewards-now", {});
check(reward(G.X.device()) === null && (await inbox(G.X)).length === 0, "a guest recruit: no reward and no welcome");

// --- 4. Same network as the recruiter: no reward, a flag ---
const S = await recruit("10.1.1.1", true, "s");
await R.get("/api/session");
await nextDay(S);
await admin("crew-rewards-now", {});
check(reward(S.X.device()) === "same-network", `same network: ${reward(S.X.device())}`);
check(sql(`SELECT COUNT(*) AS n FROM flags WHERE kind = 'crew-network'`)[0].n === 1, "a crew-network flag for mission control");
check((await inbox(R)).filter((m) => m.gift).length === 1, "no gift for it");

// --- 5. The weekly limit: 5 in the last 7 days, the next isn't rewarded ---
for (let i = 0; i < 5; i++)
  sql(`INSERT INTO recruits (device_id, recruiter_key, moment, channel, arrived_at, status, reward, rewarded_at) VALUES ('wk-${stamp}-${i}', '${rKey}', 'invite', 'copy', ${stamp - 3 * 86_400_000}, 'recruit', 'rewarded', ${stamp - 86_400_000})`);
const W = await recruit("10.4.4.4", true, "w");
await nextDay(W);
await admin("crew-rewards-now", {});
check(reward(W.X.device()) === "over-week", `the 6th in a week: ${reward(W.X.device())}`);
cos = await R.get("/api/cosmetics");
check(cos.owned.includes("mission-control") === false || card.rewarded >= 10, "no milestone from a recruit over the limit");

// --- 6. Ten rewarded: the Mission Control paint ---
sql(`DELETE FROM recruits WHERE device_id LIKE 'wk-${stamp}-%'`);
for (let i = 0; i < 6; i++)
  sql(`INSERT INTO recruits (device_id, recruiter_key, moment, channel, arrived_at, status, reward, rewarded_at) VALUES ('m-${stamp}-${i}', '${rKey}', 'invite', 'copy', ${stamp - 30 * 86_400_000}, 'recruit', 'rewarded', ${stamp - 20 * 86_400_000})`);
const T = await recruit("10.5.5.5", true, "t");
await nextDay(T);
await admin("crew-rewards-now", {});
cos = await R.get("/api/cosmetics");
check(reward(T.X.device()) === "rewarded" && cos.owned.includes("mission-control"), `10 rewarded: owns ${cos.owned.join(", ")}`);

for (const x of [A, G, S, W, T]) x.ws.close();
sql(`DELETE FROM recruits WHERE device_id LIKE 'old-${stamp}-%' OR device_id LIKE 'm-${stamp}-%'`);
await admin("reset", {});
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
