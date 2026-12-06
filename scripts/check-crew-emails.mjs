// Local check of phase 8d-1: crew emails' consent and unsubscribe. The name screen's box (off unless ticked), the
// home card for accounts from before 8d (asked once: yes, or "No thanks"), the account page's switch, the record of
// consent, one-click unsubscribe (no sign-in, a bad token refused), /admin's counts and test send (a preview locally),
// and deleting the account. Local only:
//   node scripts/check-crew-emails.mjs [http://localhost:5173]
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
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8" }))[0].results;

function browser() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const req = async (path, body, origin = base) => {
    const res = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { Cookie: cookie(), Origin: origin, "Content-Type": "application/json" },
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
  return { req };
}
const admin = async (action, body) => {
  const res = await fetch(`${base}/api/admin/${action}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Origin: base },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
const tag = Date.now().toString(36);
async function newAccount(label, emailUpdates) {
  const b = browser();
  await b.req("/api/session");
  const email = `crew-${label}-${tag}@test.local`;
  const r = await b.req("/api/auth/email", { email, token: TOKEN });
  await b.req("/api/auth/confirm", { t: new URL(r.devLink).hash.slice(3) });
  let s = await b.req("/api/session");
  b.id = sql(`SELECT id FROM accounts WHERE email = '${email}'`)[0].id;
  b.first = s.account;
  const offers = await b.req("/api/auth/names");
  const body = { name: offers.offers[0] };
  if (emailUpdates !== undefined) body.emailUpdates = emailUpdates;
  b.chose = await b.req("/api/auth/name", body);
  s = await b.req("/api/session");
  b.account = s.account;
  return b;
}
const token = (id) => `${id}.${createHmac("sha256", SECRET).update(`crew-unsubscribe:${id}`).digest("base64url")}`;
const row = (id) => sql(`SELECT email_updates, email_updates_source, email_updates_asked_at FROM accounts WHERE id = '${id}'`)[0];
const consent = (id) => sql(`SELECT updates, source FROM email_consent WHERE account_id = '${id}' ORDER BY at`);

// --- The name screen ---
const yes = await newAccount("yes", true);
check(yes.first.nameChosen === false && yes.first.emailUpdatesAsk === false, "before the name screen: not asked on the home (the name screen asks)");
check(yes.chose.ok === true, "name chosen with the box ticked");
check(yes.account.emailUpdates === true && yes.account.emailUpdatesAsk === false, "ticked: crew emails on, no home card");
check(row(yes.id).email_updates_source === "name-picker", "where: name-picker");
check(JSON.stringify(consent(yes.id)) === JSON.stringify([{ updates: 1, source: "name-picker" }]), "consent recorded: yes, name-picker");

const no = await newAccount("no", undefined);
check(no.account.emailUpdates === false && no.account.emailUpdatesAsk === false, "box left unticked: off, and not asked again on the home");
check(consent(no.id).length === 1 && consent(no.id)[0].updates === 0, "consent recorded: no, name-picker");

// --- An account from before 8d: the home card ---
const old = await newAccount("old", undefined);
sql(`UPDATE accounts SET email_updates = 0, email_updates_asked_at = NULL, email_updates_source = NULL WHERE id = '${old.id}'`);
let s = await old.req("/api/session");
check(s.account.emailUpdatesAsk === true && s.account.emailUpdates === false, "an account from before 8d is asked (home card)");
let r = await old.req("/api/auth/email-updates", { dismiss: true });
s = await old.req("/api/session");
check(r.ok === true && s.account.emailUpdatesAsk === false && s.account.emailUpdates === false, "No thanks: not asked again, still off");
sql(`UPDATE accounts SET email_updates_asked_at = NULL WHERE id = '${old.id}'`);
r = await old.req("/api/auth/email-updates", { on: true, source: "home-card" });
s = await old.req("/api/session");
check(r.ok === true && s.account.emailUpdates === true && s.account.emailUpdatesAsk === false, "Yes, email me: on, card gone");
check(row(old.id).email_updates_source === "home-card", "where: home-card");

// --- The account page's switch, and what it refuses ---
r = await old.req("/api/auth/email-updates", { on: false, source: "account" });
s = await old.req("/api/session");
check(r.ok === true && s.account.emailUpdates === false && row(old.id).email_updates_source === "account", "account page switch: off");
r = await old.req("/api/auth/email-updates", { on: true, source: "unsubscribe" });
check(r.status === 400, "a made-up source is refused");
r = await old.req("/api/auth/email-updates", { on: true, source: "account" }, "https://evil.example");
check(r.status === 404 && row(old.id).email_updates === 0, "another site can't switch it on");
const guest = browser();
await guest.req("/api/session");
r = await guest.req("/api/auth/email-updates", { on: true, source: "account" });
check(r.status === 401, "a guest can't");

// --- One-click unsubscribe ---
let res = await fetch(`${base}/api/email/unsubscribe?t=${encodeURIComponent(token(yes.id))}`, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: "List-Unsubscribe=One-Click",
});
let body = await res.json();
check(res.status === 200 && body.ok === true && /^c•••@test\.local$/.test(body.email), "mail app's one-click unsubscribe works, no sign-in, no origin");
check(row(yes.id).email_updates === 0 && row(yes.id).email_updates_source === "unsubscribe", "it's off, recorded as unsubscribe");
check(consent(yes.id).at(-1)?.source === "unsubscribe" && consent(yes.id).at(-1)?.updates === 0, "consent record shows the unsubscribe");
res = await fetch(`${base}/api/email/unsubscribe`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t: token(yes.id) }) });
body = await res.json();
check(res.status === 200 && body.ok === true && consent(yes.id).length === 2, "the page's button (token in the body) works again without a second record");
res = await fetch(`${base}/api/email/unsubscribe?t=${encodeURIComponent(`${no.id}.${token(yes.id).split(".")[1]}`)}`, { method: "POST" });
check(res.status === 400, "someone else's signature on your id is refused");
res = await fetch(`${base}/api/email/unsubscribe?t=nonsense`, { method: "POST" });
check(res.status === 400, "a made-up token is refused");
res = await fetch(`${base}/api/email/unsubscribe?t=${encodeURIComponent(token(no.id))}`);
check(res.status === 404, "a GET (a mail scanner opening the link) changes nothing");
res = await fetch(`${base}/unsubscribe?t=${encodeURIComponent(token(no.id))}`);
check(res.status === 200 && (await res.text()).includes('id="root"'), "the /unsubscribe page loads (the app)");

// --- /admin ---
const rep = await admin("crew-emails");
check(rep.status === 200 && rep.accounts >= 3 && rep.optedIn >= 0 && rep.from === "crew@onesmallclick.io", "/admin counts, and the sender is set");
check(rep.optedIn + rep.saidNo + rep.notAsked + rep.unsubscribed === rep.accounts, "the four counts add up to the accounts");
const t = await admin("crew-email-test", {});
check(t.status === 200 && t.ok === true && t.preview?.subject && t.preview.text.includes("/unsubscribe"), "test send: a preview locally, with an unsubscribe link");
const bad = await fetch(`${base}/api/admin/crew-emails`);
check(bad.status === 401 || bad.status === 403 || bad.status === 404, "the admin route refuses anyone not signed in");

// --- Deleting the account ---
r = await old.req("/api/auth/delete", {});
check(r.ok === true && sql(`SELECT COUNT(*) AS n FROM email_consent WHERE account_id = '${old.id}'`)[0].n === 0, "deleting the account deletes its consent record");
res = await fetch(`${base}/api/email/unsubscribe?t=${encodeURIComponent(token(old.id))}`, { method: "POST" });
check(res.status === 400, "a deleted account's unsubscribe link stops working");

console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
