// Phase G2 (prompts 220-221): sharing on the home, on the local game. /api/crew-card gives a brand-new guest (no
// devices row yet: F1b) a working crew link, and the right recruits and their km; shares from the header, the card and
// the toast are each counted under their own moment; a crew link shared from them has a link preview and counts a
// visit; the next Crew Recruiter level; the words are all there. Local test data only.
//   node scripts/check-g2.mjs [http://localhost:5173]
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const COPY = JSON.parse(readFileSync(`${ROOT}/content/share.json`, "utf-8"));
const SHARE_TS = readFileSync(`${ROOT}/shared/share.ts`, "utf-8");
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;

function player() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const req = async (path, body, raw = false) => {
    await new Promise((r) => setTimeout(r, 50)); // a blocking D1 read above can leave a closed connection in the pool
    const res = await fetch(base + path, { method: body ? "POST" : "GET", headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";");
      jar.set(kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1));
    }
    if (raw) return res;
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
  const device = () => decodeURIComponent(jar.get("osc_device") ?? "").split(".")[0];
  return { req, device };
}

// ---------- The rules and words ----------
check(["header", "card", "nudge"].every((m) => SHARE_TS.includes(`  "${m}",`)), "three new share moments: header, card, nudge");
check(["header", "card", "nudge"].every((m) => /\{dest\}.*Join my crew:$/.test(COPY.moments[m]?.message ?? "") && COPY.moments[m].preview), "each has its message (ending before the crew link) and its preview");
check(/SHARE_NUDGE_TAPS = 200;/.test(SHARE_TS) && COPY.home.nudgeTitle === "Enjoying it? Bring a friend aboard", "the share toast after 200 taps in a day");
check(/RECRUITER_LEVELS = \[1, 5, 25\]/.test(SHARE_TS) && ["cardLabel", "cardText", "recruits", "next", "top", "rule", "invite"].every((k) => COPY.home[k]), "the card's words, and Crew Recruiter at 1, 5 and 25");

// ---------- A brand-new guest ----------
const g = player();
await g.req("/api/session");
const dev = g.device();
check(sql(`SELECT COUNT(*) AS n FROM devices WHERE id = '${dev}'`)[0].n === 0, "a new guest has no devices row yet (F1b)");
let card = await g.req("/api/crew-card");
check(card.status === 200 && /^[a-z0-9]{6}$/.test(card.code ?? "") && card.recruits === 0 && card.recruitKm === 0, `the card: a crew link (${card.code}), no recruits`);
const again = await g.req("/api/crew-card");
const link = await g.req("/api/crew-link");
check(again.code === card.code && link.code === card.code, "the same code every time, and the share sheets' code is the same");
check((await fetch(`${base}/api/crew-card`)).status === 401, "no device cookie: 401");
check((await fetch(`${base}/api/crew-card`, { headers: { Origin: "https://example.com", Cookie: "x=1" } })).status === 403, "another site: 403");

// ---------- Recruits and their km ----------
const day = new Date().toISOString().slice(0, 10);
const run = Date.now().toString(36);
for (const [i, km] of [
  [1, 120],
  [2, 30.4],
]) {
  sql(`INSERT INTO recruits (device_id, recruiter_key, moment, channel, arrived_at, status) VALUES ('g2-${run}-${i}', '${dev}', 'card', 'wa', ${Date.now()}, 'recruit')`);
  sql(`INSERT INTO daily_km (day, device_id, km, tap_km) VALUES ('${day}', 'g2-${run}-${i}', ${km}, ${km})`);
}
sql(`INSERT INTO recruits (device_id, recruiter_key, moment, channel, arrived_at, status) VALUES ('g2-${run}-3', '${dev}', 'card', 'x', ${Date.now()}, 'arrived')`);
card = await g.req("/api/crew-card");
check(card.recruits === 2 && card.recruitKm === 150, `2 recruits (one only arrived: not counted) who pushed 150 km: ${card.recruits}, ${card.recruitKm}`);

// ---------- Shares from each place are counted under their own moment ----------
const counted = (m, v) => sql(`SELECT COALESCE(SUM(shares), 0) AS n FROM share_counts WHERE day = '${day}' AND moment = '${m}' AND channel = '${v}'`)[0].n;
const before = { header: counted("header", "sheet"), card: counted("card", "wa"), nudge: counted("nudge", "copy") };
await g.req("/api/share", { m: "header", v: "sheet" });
await g.req("/api/share", { m: "card", v: "wa" });
await g.req("/api/share", { m: "nudge", v: "copy" });
check(counted("header", "sheet") === before.header + 1, "a share from the header counts as 'header'");
check(counted("card", "wa") === before.card + 1, "a share from the card counts as 'card'");
check(counted("nudge", "copy") === before.nudge + 1, "a share from the toast counts as 'nudge'");

// ---------- The link a friend opens ----------
const page = await fetch(`${base}/c/${card.code}?m=card&v=wa`);
const html = await page.text();
check(page.status === 200 && /<meta property="og:title" content="[^"]+invited you to the crew"/.test(html), "the card's crew link has its link preview");
const friend = player();
await friend.req("/api/session");
const visitsBefore = sql(`SELECT COALESCE(SUM(visits), 0) AS n FROM share_counts WHERE day = '${day}' AND moment = 'card'`)[0].n;
const seen = await friend.req(`/api/crew/${card.code}?m=card&v=wa`);
check(seen.status === 200 && sql(`SELECT COALESCE(SUM(visits), 0) AS n FROM share_counts WHERE day = '${day}' AND moment = 'card'`)[0].n === visitsBefore + 1, "a friend opening it counts a visit under 'card'");
check(sql(`SELECT moment FROM recruits WHERE device_id = '${friend.device()}'`)[0]?.moment === "card", "... and arrives as a possible recruit from the card");

sql(`DELETE FROM recruits WHERE device_id LIKE 'g2-${run}-%'`);
sql(`DELETE FROM daily_km WHERE device_id LIKE 'g2-${run}-%'`);
console.log(failures ? `\n${failures} FAILED` : "\nALL PASS");
process.exit(failures ? 1 : 0);
