// Phase 8d-2 (prompts 217-218): the three crew emails on the local game. Nothing is really sent locally: the Probe keeps
// what would have gone in its outbox (/api/admin/crew-email-outbox). Checks: past halfway, an opted-in player who pushed
// gets their numbers and one who didn't gets "not too late"; nobody gets it twice; someone who never opted in, or who
// unsubscribed, gets nothing; the landing burn skips a player with the game open; the arrival round-up has your part
// (or "if you missed out"), the top crew and the vote button; /admin's numbers and preview. Resets the mission.
//   node scripts/check-crew-sends.mjs [http://localhost:5173]
import { execSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const vars = readFileSync(`${ROOT}/.dev.vars`, "utf-8");
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(vars)[1];
const SECRET = /^DEVICE_SECRET\s*=\s*"?([^"\r\n]+)"?/m.exec(vars)[1];
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX";
const HALFWAY_KM = JSON.parse(readFileSync(`${ROOT}/content/milestones/mars.json`, "utf-8")).milestones.find((m) => m.halfway).km;
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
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
    await next("hello");
    return {
      taps: async (n) => {
        ws.send(JSON.stringify({ t: "taps", n, seq: ++seq }));
        return next("credited");
      },
      close: () => ws.close(),
    };
  };
  return { req, connect };
}
const admin = async (action, body) =>
  (
    await fetch(`${base}/api/admin/${action}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Origin: base },
      body: body && JSON.stringify(body),
    })
  ).json();

const run = Date.now().toString(36);
async function account(label, emailUpdates) {
  const p = player();
  await p.req("/api/session");
  p.email = `crew2-${label}-${run}@test.local`;
  const link = await p.req("/api/auth/email", { email: p.email, token: TOKEN });
  await p.req("/api/auth/confirm", { t: new URL(link.devLink).hash.slice(3) });
  const offers = await p.req("/api/auth/names");
  await p.req("/api/auth/name", { name: offers.offers[0], emailUpdates });
  const s = await p.req("/api/session");
  p.name = s.account.name;
  p.id = sql(`SELECT id FROM accounts WHERE email = '${p.email}'`)[0].id;
  return p;
}
/** Waits for the outbox to hold this account's email of this kind on this leg. */
async function mailFor(p, kind, mission, ms = 30_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const box = await admin("crew-email-outbox");
    const m = box.find((e) => e.accountId === p.id && e.kind === kind && e.missionId === mission);
    if (m) return m;
    await wait(1000);
  }
  return null;
}
const sends = (p, kind, mission) => sql(`SELECT status FROM email_sends WHERE account_id = '${p.id}' AND kind = '${kind}' AND mission_id = ${mission}`);

await admin("reset", {});
await admin("signal", { seconds: 40 * 3600 });
let st = await admin("state");
const mission = st.probe.missionId;
check(st.probe.stop === "mars", `a fresh leg to Mars (leg ${mission})`);

const A = await account("pusher", true);
const B = await account("missed", true);
const C = await account("never", false);
const D = await account("unsub", true);
const t = `${D.id}.${createHmac("sha256", SECRET).update(`crew-unsubscribe:${D.id}`).digest("base64url")}`;
check((await D.req(`/api/email/unsubscribe?t=${encodeURIComponent(t)}`, {})).ok === true, "D unsubscribes from the email's link");

const a = await A.connect();
const c1 = await a.taps(40);
await wait(1100);
const c2 = await a.taps(40);
check(!!c1 && !!c2, "A pushes");

// ---------- Halfway ----------
await admin("distance", { km: HALFWAY_KM + 1000 });
const hA = await mailFor(A, "halfway", mission);
const hB = await mailFor(B, "halfway", mission);
check(!!hA && /^Halfway to Mars/.test(hA.subject), `A gets the halfway email: "${hA?.subject}"`);
check(!!hA && /Your push this leg: [\d,]+ km \/ [\d,]+ mi, [1-9][\d,]* taps, 0 pings and 0 votes\./.test(hA.text), "A's own numbers, km and miles side by side");
check(!!hA && /That puts you in the top (1|5|10|25)% of the crew|top half/.test(hA.text), "A's place in the crew");
check(!!hA && /We're on pace for|on pace for Gold/.test(hA.text) && /Make the push: http/.test(hA.text), "the medal pace and the Make the push button");
check(!!hA && /Stop these emails: http.*\/unsubscribe\?t=/.test(hA.text), "an unsubscribe link at the bottom");
check(!!hB && /haven't pushed on this leg yet/.test(hB.text) && !/Your push this leg/.test(hB.text), "B (no taps yet) gets 'not too late' instead of zeros");
check(sends(C, "halfway", mission).length === 0, "C never opted in: nothing queued");
check(sends(D, "halfway", mission).length === 0, "D unsubscribed: nothing queued");
await admin("distance", { km: HALFWAY_KM + 5000 });
await wait(3000);
const halfRows = sql(`SELECT COUNT(*) AS n FROM email_sends WHERE kind = 'halfway' AND mission_id = ${mission} AND account_id = '${A.id}'`)[0].n;
const halfMails = (await admin("crew-email-outbox")).filter((e) => e.accountId === A.id && e.kind === "halfway" && e.missionId === mission).length;
check(halfRows === 1 && halfMails === 1, "past halfway again: nobody gets it twice");

// ---------- The landing burn ----------
await admin("burn", { minutes: 60 });
const bB = await mailFor(B, "burn", mission);
check(!!bB && /^The final burn has started: OSC-1 Pathfinder lands on Mars within the hour/.test(bB.subject), `B gets the burn email: "${bB?.subject}"`);
check(!!bB && /lands on Mars at \d\d:\d\d UTC/.test(bB.text) && /Join the burn: http/.test(bB.text), "the landing time and Join the burn");
check(JSON.stringify(sends(A, "burn", mission)) === JSON.stringify([{ status: "skipped" }]), "A has the game open: skipped");
check(!(await admin("crew-email-outbox")).some((e) => e.accountId === A.id && e.kind === "burn"), "... and gets no burn email");

// ---------- Arrival ----------
st = await admin("clock", { hours: 1.02 });
check(st.probe.lastArrival?.missionId === mission, "the probe lands");
const rA = await mailFor(A, "arrival", mission);
const rB = await mailFor(B, "arrival", mission);
check(!!rA && rA.subject === "We made it to Mars", `A gets the round-up: "${rA?.subject}"`);
check(!!rA && /Your part: [\d,]+ km \/ [\d,]+ mi and [1-9][\d,]* taps/.test(rA.text), "A's part of the leg");
check(!!rA && rA.text.includes("Top crew this leg") && rA.text.includes(`. ${A.name}: `), "the top crew, by name");
check(!!rA && /We earned (Gold|Silver|Bronze)/.test(rA.text) && /New planet tech for the whole crew: Martian dust filters/.test(rA.text), "the medal and the planet tech");
check(!!rA && /Vote now: Ceres or Vesta\?: http/.test(rA.text), "the vote button");
check(!!rB && rB.text.includes("If you missed out, don't worry, help us on the next journey!") && !rB.text.includes("Your part"), "B didn't help: the 'missed out' line");
a.close();

// ---------- /admin ----------
const rep = await admin("crew-email-sends");
const kinds = rep.rows.filter((r) => r.missionId === mission).map((r) => r.kind).sort();
check(JSON.stringify(kinds) === JSON.stringify(["arrival", "burn", "halfway"]) && rep.rows.every((r) => r.queued === 0), "/admin has all three moments, none still waiting");
const pv = await admin("crew-email-preview", { kind: "halfway", account: A.email });
check(pv.ok === true && /^Halfway to /.test(pv.email.subject) && pv.email.html.includes("<h1") && pv.email.to === A.email, "/admin preview for an account");
const pvBad = await admin("crew-email-preview", { kind: "nope" });
check(pvBad.ok === false, "/admin preview refuses an unknown email");

await admin("reset", {});
console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
