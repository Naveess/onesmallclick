// AD1c (prompt 312): the mission journal. Locally it writes two made-up days into the local D1 (a day with a milestone,
// the crew goal and a vote, and a quiet day with km only), checks /journal, the day page, the quiet day's 404, a post,
// the sitemap and that the shell isn't served, then deletes the made-up rows. Needs `npm run dev` running and
// JOURNAL_FROM="2026-01-01" in .dev.vars (day pages normally start on launch day).
//   node scripts/check-ad1c.mjs                       local (http://localhost:5173)
//   node scripts/check-ad1c.mjs https://onesmallclick.io   live: read-only (the list, the sitemap, the shell, a made-up day's 404)
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const KEEP = process.argv.includes("--keep"); // leave the made-up days in place, to look at them (run again without it to clean up)
const base = (process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "http://localhost:5173").replace(/\/$/, "");
const LOCAL = /localhost|127\.0\.0\.1/.test(base);
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const COPY = JSON.parse(readFileSync(`${ROOT}/content/journal.json`, "utf-8"));
let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const get = async (p) => {
  const r = await fetch(base + p, { redirect: "manual" });
  return { status: r.status, text: await r.text(), type: r.headers.get("content-type") ?? "" };
};
const sql = (q) => execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q.replace(/"/g, '\\"')}"`, { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] });

const BUSY = "2026-06-01";
const QUIET = "2026-06-02";
const MID = 9_999;
const at = (day, hh) => Date.parse(`${day}T${hh}:00Z`);

if (LOCAL) {
  if (!/^JOURNAL_FROM\s*=\s*"?2026-01-01/m.test(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))) {
    console.log('FAIL  .dev.vars needs JOURNAL_FROM="2026-01-01" (then restart npm run dev)');
    process.exit(1);
  }
  const clean = () =>
    sql(
      `DELETE FROM log_entries WHERE mission_id = ${MID}; DELETE FROM daily_km WHERE day IN ('${BUSY}', '${QUIET}') AND device_id LIKE 'ad1c-%'; DELETE FROM pings WHERE mission_id = ${MID}; DELETE FROM missions WHERE id = ${MID};`,
    );
  clean();
  sql(
    [
      `INSERT INTO missions (id, destination, route_km, started_at, stop) VALUES (${MID}, 'Mars', 1, ${at("2026-05-20", "00:00")}, 'mars')`,
      `INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES (${MID}, ${at(BUSY, "09:15")}, 'milestone', 'Milestone 1: Past the Moon', '384,400 km from Earth. A made-up check line.', '{"n":1,"slug":"past-the-moon","postcard":1}')`,
      `INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES (${MID}, ${at(BUSY, "18:40")}, 'goal', 'Crew goal reached', 'The crew reached the goal.', '{}')`,
      `INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES (${MID}, ${at(BUSY, "12:00")}, 'probe_idle', 'Probe idle', 'Not a moment.', '{}')`,
      `INSERT INTO log_entries (mission_id, at, kind, title, body, data) VALUES (${MID}, ${at(QUIET, "00:00")}, 'vote_result', 'Crew chose: check vote', '100% of 2 votes.', '{"round":"${BUSY}"}')`,
      `INSERT INTO daily_km (day, device_id, km, tap_km, taps) VALUES ('${BUSY}', 'ad1c-a', 1200, 1200, 300), ('${BUSY}', 'ad1c-b', 800, 800, 200), ('${QUIET}', 'ad1c-a', 500, 500, 100)`,
      `INSERT INTO pings (day, device_id, mission_id, at, seconds_left, tier) VALUES ('${BUSY}', 'ad1c-a', ${MID}, ${at(BUSY, "08:00")}, 100, 'blue')`,
    ].join("; "),
  );
  try {
    const hub = await get("/journal");
    check(hub.status === 200, "/journal answers 200");
    check(hub.text.includes(`href="/journal/${BUSY}"`), "the list links the day with moments");
    check(!hub.text.includes(`href="/journal/${QUIET}"`) && hub.text.includes("journal__row--quiet"), "the quiet day is one line, with no link");
    check(hub.text.includes(COPY.posts[0].slug), "the list shows Nav's post (drafts show locally)");
    check(hub.text.includes('class="page__head"') && hub.text.includes('class="page__foot"'), "the list has the content pages' header and footer");
    check(!hub.text.includes("__J_"), "no shell markers left");

    const day = await get(`/journal/${BUSY}`);
    check(day.status === 200, `/journal/${BUSY} answers 200`);
    check(day.text.includes("Milestone 1: Past the Moon") && day.text.includes("Crew goal reached"), "the day page shows its moments");
    check(!day.text.includes("Not a moment."), "idle lines stay out");
    check(day.text.includes('href="/milestones/past-the-moon"') && day.text.includes("/postcards/"), "the milestone links its page, with its postcard");
    check(day.text.includes("Crew chose: check vote"), "the day's vote (closed at 00:00 the next day) is on the day page");
    check(day.text.includes("2 crew pushed the probe 2,000 km") && day.text.includes("500 taps"), "the numbers are the day's real totals");
    check(day.text.includes("1 crew answered the daily Ping"), "the Pings are counted");
    check(day.text.includes("DAY 13 OF THE LEG TO MARS"), "the label gives the leg's day");
    check(!/ad1c-a|frosty|by [a-z]+_[a-z]+/.test(day.text), "no player names or ids");
    check(COPY.approved ? day.text.includes('rel="canonical"') : day.text.includes('content="noindex"'), COPY.approved ? "approved: canonical link" : "draft: noindex");

    check((await get(`/journal/${QUIET}`)).status === 404, "a quiet day has no page (404)");
    check((await get("/journal/2025-12-31")).status === 404, "a day before the first day is a 404");
    check((await get(`/journal/${new Date().toISOString().slice(0, 10)}`)).status === 404, "today has no page until it's over");
    const post = await get(`/journal/${COPY.posts[0].slug}`);
    check(post.status === 200 && post.text.includes(COPY.posts[0].title), "Nav's post has its page");
  } finally {
    if (!KEEP) clean();
  }
}

const sm = await get("/journal/sitemap.xml");
check(sm.status === 200 && sm.type.includes("xml") && sm.text.includes("<urlset"), "/journal/sitemap.xml is a sitemap");
check(COPY.approved ? sm.text.includes("/journal</loc>") : !sm.text.includes("<loc>"), COPY.approved ? "the sitemap lists /journal" : "the sitemap is empty until the wording is approved");
check((await get("/_journal")).status === 404 && (await get("/_journal.html")).status === 404, "the page shell isn't served");
check((await get("/journal/not-a-post")).status === 404, "an unknown post is a 404");
check((await get("/journal/2027-01-01")).status === 404, "a day before launch is a 404");
const robots = await get("/robots.txt");
check(robots.text.includes("/journal/sitemap.xml"), "robots.txt lists the journal's sitemap");
if (!LOCAL) {
  const hub = await get("/journal");
  check(hub.status === 200 && hub.text.includes(COPY.title), "/journal answers 200 live");
}

console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
