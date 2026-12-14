// Local check of phase A2c: the Flags queue, Report name and the name blocklist. Report a name (once each, not your own,
// signed in only), the flag and its count, dismiss (a dismissed name isn't reopened), a quick action closing a flag, the
// blocklist (check, the name picker, the name offers, Fixes › Name), the network flag, the fast-climb check, and the
// digest's flag count. The tap-cap flag needs real hours and the Turnstile one a failing bot check, so they aren't run here.
// Local only (dev sign-in links, the Bearer key; migration 0026 applied with --local):
//   node scripts/check-flags.mjs [http://localhost:5173]
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const vars = readFileSync(`${ROOT}/.dev.vars`, "utf-8");
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(vars)[1];
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX";
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const sql = (q) => execSync(`npx wrangler d1 execute onesmallclick --local --command "${q}"`, { cwd: ROOT, stdio: "ignore" });

function browser() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const req = async (path, body) => {
    const res = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      const name = kv.slice(0, kv.indexOf("="));
      const value = kv.slice(kv.indexOf("=") + 1);
      if (value) jar.set(name, value);
      else jar.delete(name);
    }
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
  return { req, cookie };
}
/** Opens the game's line with this browser's cookie, sends one tap and waits for it to be credited. */
async function tapOnce(cookie) {
  const ws = new WebSocket(`${base.replace(/^http/, "ws")}/api/probe`, { headers: { Cookie: cookie, Origin: base } });
  await new Promise((res) => (ws.onopen = res));
  await new Promise((res) => {
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === "hello") ws.send(JSON.stringify({ t: "taps", n: 1, seq: 1 }));
      if (m.t === "credited") res();
    };
    setTimeout(res, 5000);
  });
  ws.close();
}
const admin = async (action, body) => {
  const res = await fetch(`${base}/api/admin/${action}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Origin: base },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
async function signIn(email) {
  const b = browser();
  await b.req("/api/session");
  const r = await b.req("/api/auth/email", { email, token: TOKEN });
  await b.req("/api/auth/confirm", { t: new URL(r.devLink).hash.slice(3) });
  const s = await b.req("/api/session");
  // The session doesn't carry the account's id: find it by email in /admin.
  const found = await fetch(`${base}/api/admin/search?q=${encodeURIComponent(email)}`, { headers: { Authorization: `Bearer ${KEY}` } }).then((x) => x.json());
  const key = found.find((p) => p.email === email)?.key ?? "";
  return { ...b, account: { ...s.account, id: key.slice(2) } };
}

const run = Date.now().toString(36);
const A = await signIn(`flags-a-${run}@example.com`);
const B = await signIn(`flags-b-${run}@example.com`);
const C = await signIn(`flags-c-${run}@example.com`);
const D = await signIn(`flags-d-${run}@example.com`);
check(!!A.account && !!B.account, "four test accounts signed in");
const aName = A.account.name;
const aKey = `a:${A.account.id}`;

// ---------- Report name ----------
const guest = browser();
await guest.req("/api/session");
let r = await guest.req("/api/name-report", { name: aName });
check(r.status === 401 && r.reason === "signed-out", "a guest can't report a name");
r = await A.req("/api/name-report", { name: aName });
check(r.status === 400 && r.reason === "yourself", "you can't report your own name");
r = await B.req("/api/name-report", { name: "no_such_name_here" });
check(r.status === 404 && r.reason === "invalid", "a name nobody has is refused");
r = await B.req("/api/name-report", { name: aName });
check(r.ok === true, "B reports A's name");
r = await B.req("/api/name-report", { name: aName });
check(r.status === 409 && r.reason === "already", "B can't report the same name twice");
r = await C.req("/api/name-report", { name: aName });
check(r.ok === true, "C reports it too");

let v = await admin("flags");
let flag = v.open?.find((f) => f.kind === "name-report" && f.playerKey === aKey);
check(!!flag && flag.count === 2 && flag.evidence.reports === 2 && flag.name === aName, "one open flag for the name, with 2 reports");
const noKey = await fetch(`${base}/api/admin/flags`);
check(noKey.status === 401, "the Flags list needs an admin");

// A quick action closes the flag.
r = await admin("moderate", { key: aKey, kind: "warn", reason: "check-flags: a rude name", flagId: flag.id });
check(r.ok === true, "warn from the flag");
v = await admin("flags");
check(!v.open.some((f) => f.id === flag.id) && v.closed.some((f) => f.id === flag.id && f.action === "warn" && f.status === "acted"), "the warn closed the flag as acted");
// A closed name report isn't reopened for that name.
r = await D.req("/api/name-report", { name: aName });
check(r.ok === true, "D reports the same name after it was closed");
v = await admin("flags");
check(!v.open.some((f) => f.kind === "name-report" && f.playerKey === aKey), "…and it doesn't reopen");

// Dismiss.
const bName = B.account.name;
await C.req("/api/name-report", { name: bName });
v = await admin("flags");
flag = v.open.find((f) => f.kind === "name-report" && f.playerKey === `a:${B.account.id}`);
r = await admin("flag-dismiss", { id: flag?.id });
check(r.status === 200 && r.closed.some((f) => f.id === flag?.id && f.action === "dismiss"), "dismiss closes a flag");
r = await admin("flag-dismiss", { id: flag?.id });
check(r.status === 409, "dismissing it twice says it's closed");

// ---------- The blocklist ----------
const animal = A.account.name.split("_")[1];
r = await admin("blocklist-check?word=" + animal);
check(r.players?.some((p) => p.key === aKey) && r.generatorWords?.includes(animal), `the check finds A (${aName}) and warns "${animal}" is a generator word`);
r = await admin("blocklist", { word: "bad word!", add: true });
check(r.status === 400, "a word with a space or a symbol is refused");
r = await admin("blocklist", { word: animal, add: true });
check(r.blocklist?.some((b) => b.word === animal), `"${animal}" is on the blocklist`);
// Local dev runs the Worker in one isolate, so the cache is already clear. Name offers never carry it.
const E = await signIn(`flags-e-${run}@example.com`);
let clean = true;
for (let i = 0; i < 5; i++) {
  const o = await E.req("/api/auth/names");
  if (o.offers.some((n) => n.includes(animal))) clean = false;
}
check(clean, "name offers never contain a blocked word (5 tries)");
r = await E.req("/api/auth/name", { name: `orbit_${animal}` });
check(r.status === 400 && r.reason === "invalid", "the name picker refuses a blocked name");
r = await admin("fix", { key: `a:${E.account.id}`, reason: "check-flags", confirm: E.account.name, fix: { kind: "name", name: `zz_${animal}_test`, lock: false } });
check(r.status === 400 && /blocklist/.test(r.error ?? ""), "Fixes › Name refuses a blocked name");
r = await admin("blocklist", { word: animal, add: false });
check(!r.blocklist?.some((b) => b.word === animal), "removed from the blocklist");

// ---------- New players on one network (locally every request is the same network) ----------
sql("DELETE FROM flags WHERE kind = 'network'"); // a dismissed one stays quiet for a day: start clean (local only)
// Phase F1b (decision 58): a page load alone doesn't count; the first THRUST does.
await admin("signal", { seconds: 40 * 3600 });
for (let i = 0; i < 8; i++) {
  const b = browser();
  await b.req("/api/session");
  await tapOnce(b.cookie());
}
await new Promise((r) => setTimeout(r, 800));
v = await admin("flags");
const net = v.open.find((f) => f.kind === "network");
check(!!net && net.evidence.players.length >= 8 && net.playerKey === null, `8 new devices on one network today raise a network flag (${net?.evidence.players.length ?? 0} players)`);

// ---------- A new account climbing fast ----------
const day = new Date().toISOString().slice(0, 10);
const dev = `flags-dev-${run}`;
sql(`INSERT INTO daily_km (day, device_id, km, tap_km, account_id) VALUES ('${day}', '${dev}', 99999999, 0, '${D.account.id}')`);
r = await admin("flags-scan", {});
check(r.open?.some((f) => f.kind === "fast-climb" && f.playerKey === `a:${D.account.id}` && f.evidence.rank === 1), "a new account at #1 today is flagged");
sql(`DELETE FROM daily_km WHERE device_id = '${dev}'`);

// ---------- The digest counts new flags ----------
r = await admin("digest-test", {});
check(r.counts?.newFlags > 0 && /new flag/.test(r.preview?.text ?? ""), `the digest counts new flags (${r.counts?.newFlags} new, ${r.counts?.openFlags} open)`);

// Tidy: close this run's flags so the queue isn't full of test ones.
v = await admin("flags");
for (const f of v.open) await admin("flag-dismiss", { id: f.id });

console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
