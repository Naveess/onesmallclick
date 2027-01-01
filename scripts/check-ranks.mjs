// Local check of the ranks boards (prompt 356): what today, this week, this month and all time cover (checked on fixed
// dates), then the real /api/leaderboard against rows written into the local D1: the order, your place on all four,
// a guest's would-be place, the last winner, countries, a hidden player left out everywhere, and no ids going out.
// Uses test rows only, and takes them out again.
//   node scripts/check-ranks.mjs [http://localhost:5173]
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PERIODS, periodBefore, periodEnd, periodStart } from "../shared/boards.ts";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
if (!/localhost|127\.0\.0\.1/.test(base)) throw new Error("Local only");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- The periods, on fixed dates ----------
check(periodStart("week", "2027-01-01") === "2026-12-28", "Friday 1 January's week starts on Monday 28 December");
check(periodStart("week", "2027-01-04") === "2027-01-04" && periodStart("week", "2027-01-03") === "2026-12-28", "Monday starts a week, Sunday ends one");
check(same(periodBefore("week", "2027-01-04"), { from: "2026-12-28", to: "2027-01-03" }), "last week is Monday to Sunday");
check(same(periodBefore("month", "2027-03-15"), { from: "2027-02-01", to: "2027-02-28" }), "last month is the whole calendar month");
check(same(periodBefore("month", "2027-01-01"), { from: "2026-12-01", to: "2026-12-31" }), "January's last month is December");
check(same(periodBefore("day", "2027-03-01"), { from: "2027-02-28", to: "2027-02-28" }) && periodBefore("all", "2027-03-01") === null, "yesterday is one day; all time has no last one");
const at = Date.UTC(2026, 11, 31, 23, 30);
check(periodEnd("day", at) === Date.UTC(2027, 0, 1) && periodEnd("week", at) === Date.UTC(2027, 0, 4) && periodEnd("month", at) === Date.UTC(2027, 0, 1) && periodEnd("all", at) === null, "each board starts again on time");

// ---------- The API ----------
const sql = (command) =>
  JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "onesmallclick", "--local", "--json", "--command", command], { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"], shell: process.platform === "win32" }))[0].results;
const jar = new Map();
const req = async (path, body) => {
  const res = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), Origin: base, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  for (const c of res.headers.getSetCookie()) {
    const kv = c.split(";")[0];
    if (/max-age=0/i.test(c)) jar.delete(kv.slice(0, kv.indexOf("=")));
    else jar.set(kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1));
  }
  return res.json();
};
const board = (period, which = "players") => req(`/api/leaderboard?board=${which}&period=${period}`);
/** Hiding someone works the boards out again; that's how the check gets past their cache. */
const hide = async () => {
  const res = await fetch(`${base}/api/admin/moderate`, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ key: "a:chk-h", kind: "hide", reason: "check-ranks" }) });
  return res.ok;
};

const clean = `DELETE FROM daily_km WHERE device_id LIKE 'chk-%'; DELETE FROM devices WHERE id LIKE 'chk-%'; DELETE FROM moderation WHERE player_key LIKE 'a:chk-%'; DELETE FROM accounts WHERE id LIKE 'chk-%'`;
const day = (await board("day")).day;
const back = (n) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const now = Date.now();
// Far more km than anyone real, so the test rows are the top of every board. XK and AQ: no local player is from there.
const M = 1e12;
const PEOPLE = { a: ["chk_alpha", "XK"], b: ["chk_bravo", "AQ"], c: ["chk_charlie", "AQ"], h: ["chk_hidden", "XK"] };
const DAYS = [
  ["a", 0, 5], ["b", 0, 3], ["c", 0, 1], ["h", 0, 50],
  ["b", 1, 4], ["c", 1, 9], ["h", 1, 50],
  ["b", 3, 6], ["a", 8, 2], ["c", 9, 20], ["b", 35, 7], ["a", 40, 90], ["h", 40, 500],
];
/** What a board should say, worked out here from the same rows. */
const expected = (from, to, by = (p) => PEOPLE[p][0]) => {
  const sum = {};
  for (const [p, ago, km] of DAYS) if (p !== "h" && back(ago) >= from && back(ago) <= to) sum[by(p)] = (sum[by(p)] ?? 0) + km * M;
  return Object.entries(sum).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
};
const got = (rows) => rows.filter((r) => r.km >= M / 2).map((r) => [r.name, r.km]);

try {
  sql(`${clean};
    INSERT INTO accounts (id, name, country, created_at) VALUES ${Object.entries(PEOPLE).map(([id, [name, cc]]) => `('chk-${id}', '${name}', '${cc}', ${now})`).join(", ")};
    INSERT INTO daily_km (day, device_id, account_id, km, tap_km) VALUES ${DAYS.map(([p, ago, km]) => `('${back(ago)}', 'chk-${p}', 'chk-${p}', ${km * M}, 0)`).join(", ")}`);
  check(await hide(), "a hidden test player");
  for (const p of PERIODS) {
    const r = await board(p);
    check(same(got(r.rows), expected(periodStart(p, day), day)), `players, ${p}: ${got(r.rows).map(([n, km]) => `${n} ${km / M}`).join(", ")}`);
    check(r.period === p && r.rows.every((x, i) => x.rank === i + 1), `players, ${p}: places run 1, 2, 3`);
    const before = periodBefore(p, day);
    const won = before ? expected(before.from, before.to)[0] : undefined;
    check(won ? r.winner?.name === won[0] && r.winner.km === won[1] : r.winner === null || r.winner.km < M / 2, `players, ${p}: the last winner is ${won?.[0] ?? "nobody"}`);
    const c = await board(p, "countries");
    check(same(got(c.rows), expected(periodStart(p, day), day, (x) => PEOPLE[x][1])), `countries, ${p}: ${got(c.rows).map(([n, km]) => `${n} ${km / M}`).join(", ")}`);
    check(!/chk-|hidden/.test(JSON.stringify([r, c])), `${p}: no hidden player and no ids go out`);
  }
  check((await board("nonsense")).period === "day", "an unknown period is today");

  // ---------- A guest: where they'd be ----------
  await req("/api/session");
  const device = jar.get("osc_device").split(".")[0];
  sql(`INSERT INTO devices (id, name, country, created_at, last_seen) VALUES ('${device}', 'chk_guest', 'AQ', ${now}, ${now});
    INSERT INTO daily_km (day, device_id, km, tap_km) VALUES ('${day}', '${device}', ${4 * M}, 0), ('${back(40)}', '${device}', ${30 * M}, 0)`);
  let g = await board("day");
  const would = (p, km) => expected(periodStart(p, day), day).filter(([, x]) => x > km * M).length + 1;
  const want = { day: would("day", 4), week: would("week", 4), month: would("month", 4), all: would("all", 34) };
  check(g.ghostRank === want.day && g.me.rank === null && g.me.km === 4 * M, `a guest isn't on the board, but would be #${g.ghostRank}`);
  check(same(g.places, want), `…and on each board: ${JSON.stringify(g.places)}`);

  // ---------- Signed in: on it at once, then from the board itself ----------
  const s = await req("/api/auth/email", { email: `ranks${now}@example.com`, token: "XXXX.DUMMY.TOKEN.XXXX" });
  await req("/api/auth/confirm", { t: new URL(s.devLink).hash.slice(3) });
  const { offers } = await req("/api/auth/names");
  await req("/api/auth/name", { name: offers[0] });
  g = await board("day");
  check(g.signedIn && !g.ghostRank && g.me.name === offers[0] && g.me.rank === want.day, `signed in, before the board catches up: #${g.me.rank}`);
  await hide();
  g = await board("day");
  check(g.rows[g.me.rank - 1]?.name === offers[0] && g.me.rank === want.day && same(g.places, want), "…and after, your place and the list agree");
  const acct = sql(`SELECT id FROM accounts WHERE name = '${offers[0]}'`)[0].id;
  await req("/api/auth/delete", {});
  sql(`DELETE FROM daily_km WHERE device_id = '${device}' OR account_id = '${acct}'; DELETE FROM devices WHERE id = '${device}'`);
} finally {
  sql(clean);
}
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
