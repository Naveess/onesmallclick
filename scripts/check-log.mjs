// Local check of prompt 344: the mission log's crew stats (GET /api/log). Votes with voters, goals, milestones, times
// woken, and who woke the probe most: signed-in crew only, by their name now, never anyone hidden; a cut-short line
// doesn't break it; no device or account id goes out. Uses local test rows only, and takes them out again.
//   node scripts/check-log.mjs [http://localhost:5173]
import { execFileSync } from "node:child_process";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
if (!/localhost|127\.0\.0\.1/.test(base)) throw new Error("Local only");
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const sql = (command) => execFileSync("npx", ["wrangler", "d1", "execute", "onesmallclick", "--local", "--json", "--command", command], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"], shell: process.platform === "win32" });
const get = async (q = "") => (await fetch(`${base}/api/log${q}`)).json();
const clean = `DELETE FROM log_entries WHERE title LIKE 'chk %'; DELETE FROM devices WHERE id LIKE 'chk-%'; DELETE FROM moderation WHERE player_key LIKE 'a:chk-%'; DELETE FROM accounts WHERE id LIKE 'chk-%'`;

const before = (await get()).stats;
check(!!before && typeof before.votes === "number" && Array.isArray(before.wakers), "the first page has the stats");
const now = Date.now();
const mission = `(SELECT MAX(id) FROM missions)`;
const row = (kind, data) => `(${mission}, ${now}, '${kind}', 'chk ${kind}', '', ${data === null ? "NULL" : `'${data}'`})`;
const woke = (d) => row("probe_woken", JSON.stringify({ by: "old_name", device: d }));
try {
  sql(`${clean};
    INSERT INTO accounts (id, name, created_at) VALUES ('chk-a', 'chk_otter', ${now}), ('chk-h', 'chk_hidden', ${now});
    INSERT INTO devices (id, name, account_id, created_at, last_seen) VALUES ${[[1, "'chk-a'"], [2, "'chk-a'"], [3, "'chk-h'"], [4, "NULL"]].map(([n, a]) => `('chk-${n}', 'chk', ${a}, ${now}, ${now})`).join(", ")};
    INSERT INTO moderation (player_key, kind, reason, at, admin) VALUES ('a:chk-h', 'hide', 'test', ${now}, 'test');
    INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES ${[
      row("vote_result", '{"total":3,"hours":-2}'), row("vote_result", '{"total":0}'), row("vote_result", '{"total":'), row("vote_result", null),
      row("goal", null), row("milestone", null), ...Array(40).fill(woke("chk-1")), woke("chk-2"), ...Array(60).fill(woke("chk-3")), woke("chk-4"), row("probe_woken", '{"dev'),
    ].join(", ")}`);
  const page = await get();
  const s = page.stats;
  check(!!s, "a cut-short line doesn't break the stats");
  check(s.votes - before.votes === 1, "only votes somebody voted in count");
  check(s.goals - before.goals === 1 && s.milestones - before.milestones === 1, "goals and milestones count");
  check(s.woken - before.woken === 103, "every wake counts");
  check(s.wakers[0]?.name === "chk_otter" && s.wakers[0].n === 41, "the top waker: both of their devices, by their name now");
  check(!s.wakers.some((w) => w.name === "chk_hidden"), "a hidden player isn't listed");
  check(!/chk-\d|"device"|"account"/.test(JSON.stringify(page)), "no device or account id goes out");
  check((await get(`?before=${page.entries.at(-1).id}`)).stats === undefined, "older pages leave the stats out");
} finally {
  sql(clean);
}
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
