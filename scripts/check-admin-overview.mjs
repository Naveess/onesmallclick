// Prompt 394 (admin A, stage 2): the admin's Overview and Community, signed in, in headless Chromium or Edge, against the
// local dev server.
//   npm run dev, then: node scripts/check-admin-overview.mjs [url]      (needs .dev.vars as check-admin.mjs does; EDGE=<browser path>)
// The tiles and sources against the API, what "Needs you" says for each kind of trouble (with a made-up answer from the
// probe), the events, the ticks, every link and copy button, the quick actions, and writing a Discord post: seen first,
// posted once, and refused with an email in it. Leaves one Discord post (only listed locally), one save state and one
// report marked done. Text sizes, contrast and widths are in check-admin-frame.mjs.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { inviteCode, roomCounts } from "../shared/adminHome.ts";

const BASE = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const vars = readFileSync(`${ROOT}/.dev.vars`, "utf8");
const secret = (k) => new RegExp(`^${k}\\s*=\\s*"?([^",\\r\\n]+)`, "m").exec(vars)[1].trim();
const EMAIL = secret("ADMIN_EMAILS");
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)("playwright"));
} catch {
  console.error("This check needs Playwright (it's in the cloud sessions).");
  process.exit(1);
}
let fails = 0;
const check = (ok, what) => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
};
const int = (v) => Math.round(v).toLocaleString("en-GB");

// ---------- Without a browser ----------
check(JSON.stringify(roomCounts({ approximate_member_count: 7, approximate_presence_count: 0, guild: {} })) === '{"members":7,"online":0}', "Discord's answer gives members and online");
check(roomCounts({ message: "Unknown Invite", code: 10006 }) === null && roomCounts(null) === null, "an answer without counts gives nothing, not zero");
check(inviteCode("https://discord.gg/abc-1") === "abc-1" && inviteCode("https://example.com/abc") === null, "the invite's code comes from a Discord link only");
const shut = await Promise.all(["home", "discord-room"].map((a) => fetch(`${BASE}/api/admin/${a}`).then((r) => r.status)));
check(shut.every((s) => s === 401), `both new routes are shut when signed out (${shut.join(", ")})`);

// ---------- Sign in ----------
execSync(`npx wrangler d1 execute onesmallclick --local --command "DELETE FROM network_caps WHERE kind IN ('admin', 'feedback'); DELETE FROM login_tokens WHERE email = '${EMAIL}'"`, { cwd: ROOT, stdio: "ignore" });
const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
page.setDefaultTimeout(10_000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(`${BASE}/admin`);
const signedIn = await page.evaluate(
  async ([email, key]) => {
    const post = (u, d) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).then((r) => r.json());
    await fetch("/api/session");
    const l = await post("/api/auth/email", { email, token: "XXXX.DUMMY.TOKEN.XXXX" });
    await post("/api/auth/confirm", { t: new URL(l.devLink).hash.slice(3) });
    return post("/api/admin/session", { key });
  },
  [EMAIL, secret("ADMIN_KEY")],
);
if (signedIn.error) throw new Error(signedIn.error);
const api = (path, body) =>
  page.evaluate(([p, b]) => fetch(`/api/admin/${p}`, b ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) } : {}).then((r) => r.json()), [path, body]);
const open = async (hash) => {
  await page.goto("about:blank");
  await page.goto(`${BASE}/admin#${hash}`);
  await page.waitForSelector(".adm__live");
};
const card = (id) => page.locator(`section[aria-labelledby="${id}"]`);
const report = `check-admin-overview ${Date.now()}`;
const sent = await page.evaluate((message) => fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: "XXXX.DUMMY.TOKEN.XXXX", kind: "bug", message, page: "/play" }) }).then((r) => r.status), report);
check(sent === 200, `a player sends a bug report (${sent})`);

// ---------- Overview ----------
await page.route("**/api/admin/discord-room", (r) => r.fulfill({ json: { members: 1234, online: 56, at: Date.now() } }));
await open("overview");
await page.waitForFunction(() => document.querySelector(".adm__today .stats__n")?.textContent !== "…");
const stats = await api("stats?range=30");
const [before, today] = stats.days.slice(-2);
const tiles = await page.$$eval(".adm__today .stats__big", (els) => els.map((e) => [...e.children].map((c) => c.textContent)));
const keys = ["active", "newPlayers", "newAccounts", "taps", "km", "activeMinutes"];
// Today can still grow between the page's answer and ours (idle play), so today's may be a little behind.
check(keys.every((k, i) => tiles[i][0] === int(today[k]) || Number(tiles[i][0].replace(/,/g, "")) <= today[k]), `the six tiles match the stats: ${tiles.map((t) => t[0]).join(", ")}`);
check(keys.every((k, i) => tiles[i][2] === `${int(before[k])} yesterday`), "…each with all of yesterday under it");
const rows = await card("ov-src").locator("tbody tr").evaluateAll((els) => els.map((e) => [...e.children].map((c) => c.textContent)));
check(rows.length === Math.min(7, stats.sources.length) && rows.every((r, i) => r[1] === int(stats.sources[i].newPlayers)), "where new players come from matches the stats");
const aligned = await card("ov-src").locator("tr").evaluateAll((trs) => trs.slice(0, 2).map((tr) => [...tr.children].slice(1).map((c) => getComputedStyle(c).textAlign + Math.round(c.getBoundingClientRect().right))));
check(JSON.stringify(aligned[0]) === JSON.stringify(aligned[1]), "its numbers line up under their headings");
check((await card("ov-discord").textContent()).includes("1,234members56online now"), "Discord's members and online are shown");
const home = await api("home");
check(home.links.length === 8 && home.links.every((l) => l.url.startsWith("https://")), "eight places the game is run from, all https");
check(new Date(home.upcoming.find((u) => u.id === "rehearsal")?.at).toISOString() === "2027-01-16T19:00:00.000Z" || Date.now() > Date.parse("2027-01-17T19:00Z"), "the Mars rehearsal is on 16 January at 19:00 UK");
check(home.happened.length > 0 && !home.happened.some((h) => /@/.test(h.text + (h.player?.name ?? ""))), "the events have no email addresses");
const ext = await page.locator('.adm__page a[href^="http"]').evaluateAll((as) => as.map((a) => [a.textContent, a.target, a.rel]));
check(ext.length === 16 && ext.every((a) => a[1] === "_blank" && a[2].includes("noopener")), `all ${ext.length} outside links open in a new tab`);
const needs = await card("ov-needs").textContent();
check(needs.includes(report) && /\d+ new reports?/.test(needs), "the newest report is in Needs you, in its own words");
const tick = card("ov-next").locator("input").first();
await tick.check();
await open("overview");
await card("ov-next").locator("input").first().waitFor();
check(await tick.isChecked(), "a ticked step stays ticked after a reload");
await tick.uncheck();
await card("ov-log").getByRole("button", { name: "Mission" }).click();
const logged = await card("ov-log").locator(".adm__events li").count();
check(logged === Math.min(10, home.happened.filter((h) => h.group === "mission").length), `What's happened filters (${logged} mission events)`);

// ---------- Needs you, for each kind of trouble ----------
const real = await api("state");
const told = async (what, change) => {
  await page.route("**/api/admin/state", (r) => r.fulfill({ json: change(structuredClone(real)) }));
  await open("overview");
  const text = await card("ov-needs").textContent();
  await page.unroute("**/api/admin/state");
  return [what, text];
};
const calm = (s) => {
  Object.assign(s.probe, { safeSince: null, pausedSince: null, maintenance: null, arrivedAt: null, signalDeadline: s.serverNow + 30 * 3_600_000 });
  s.probe.vote.closesAt = s.serverNow + 20 * 3_600_000;
  s.discord.recent = [];
  return s;
};
const troubles = [
  await told("The probe is in safe mode", (s) => (calm(s), (s.probe.safeSince = s.serverNow - 1000), s)),
  await told("The signal runs out in 2 h 0 min", (s) => (calm(s), (s.probe.signalDeadline = s.serverNow + 7_200_000), s)),
  await told("The crew vote has", (s) => (calm(s), (s.probe.vote.closesAt = s.serverNow + 3_600_000), s.probe.vote.options.forEach((o) => (o.votes = 0)), s)),
  await told("Discord didn't take the last post", (s) => (calm(s), (s.discord.recent = [{ id: 1, at: Date.now() - 60_000, title: "T", text: "x", sentAt: Date.now(), note: "refused: HTTP 404" }]), s)),
];
for (const [what, text] of troubles) check(text.includes(what), `Needs you says: ${what}…`);
const [, quiet] = await told("", calm);
check(!/safe mode|signal runs|crew vote|Discord didn't/.test(quiet), "…and none of them when all is well");

// ---------- Quick actions ----------
await open("overview");
for (const [name, id] of [
  ["Put a banner up", "admin-announce"],
  ["Message everyone", "admin-messages-tab"],
  ["Freeze the game", "admin-maint"],
]) {
  await page.getByRole("link", { name }).click();
  await page.waitForFunction((i) => document.activeElement?.id === i, id);
  const top = await page.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id);
  check(top >= 60 && top < 1000, `"${name}" goes to that card (${Math.round(top)}px from the top)`);
  await page.goBack();
  await page.waitForFunction(() => document.querySelector("h1").textContent === "Overview");
}
const byHand = async () => (await api("home")).happened.filter((h) => h.what === "Save state" && h.text === "by hand").length;
const saves = await byHand();
await page.getByRole("button", { name: "Take a save state" }).click();
await page.getByText("Save state taken").waitFor();
const savesNow = await byHand();
check(savesNow === saves + 1 || savesNow === 20, `a save state is taken, and listed once in What's happened (${saves} → ${savesNow})`);

// ---------- Community ----------
await page.route("**/api/admin/discord-room", (r) => r.fulfill({ json: { members: null, online: null, at: null } }));
await open("community");
const accounts = card("com-accounts");
await accounts.getByRole("button", { name: "Copy the link for TikTok" }).click();
const clip = () => page.evaluate(() => navigator.clipboard.readText());
check((await clip()) === `${BASE}/?from=tiktok`, "TikTok's Copy link gives the address that counts TikTok");
await accounts.locator("input").fill("My Newsletter");
await accounts.getByRole("button", { name: "Copy this link" }).click();
const own = await clip();
check(/\/\?from=[a-z0-9-]+$/.test(own), `a link for somewhere else: ${own}`);
const tiktok = stats.sources.find((s) => s.source === "tiktok")?.newPlayers ?? 0;
check((await accounts.locator("li", { hasText: "TikTok" }).locator(".adm__num b").first().textContent()) === int(tiktok), "TikTok's new players match the stats");
const discord = card("admin-discord");
check((await discord.textContent()).includes("Discord isn't giving its numbers right now"), "when Discord doesn't answer, the card says so");

const posts = async () => (await api("state")).discord.recent.map((p) => p.title);
const title = `Check ${Date.now()}`;
await discord.getByRole("button", { name: "Write a post" }).click();
await discord.getByLabel(/^Title/).fill(title);
await discord.getByLabel(/^Text/).fill("write to someone@example.com");
await discord.getByRole("button", { name: "See it first" }).click();
check((await discord.locator(".adm__embed").textContent()).includes(title) && !(await posts()).includes(title), "a post is shown first, and nothing is sent yet");
await discord.getByRole("button", { name: "Post it" }).click();
await discord.getByRole("alert").waitFor();
check(!(await posts()).includes(title), `a post with an email address in it is refused: ${await discord.getByRole("alert").textContent()}`);
await discord.getByRole("button", { name: "Change it" }).click();
await discord.getByLabel(/^Text/).fill("Every tap counts.");
await discord.getByRole("button", { name: "See it first" }).click();
await discord.getByRole("button", { name: "Post it" }).click();
await discord.getByText("Posted. It's in the list below.").waitFor();
check((await posts()).filter((t) => t === title).length === 1, "…and a good one is posted, once");
await discord.locator(".adm__list", { hasText: title }).waitFor();
check(true, "…and is in the list");
await open("community/write-vote");
check((await discord.getByLabel(/^Title/).inputValue()) === "The crew vote closes soon", "the vote reminder opens ready to read through");

const reports = card("admin-feedback");
await reports.getByText(report).waitFor();
const count = () => page.evaluate(() => Number(/\d+/.exec(document.querySelector('.adm__link[href="#community"] .adm__count')?.textContent ?? "0")?.[0] ?? 0));
await page.waitForFunction(() => document.querySelector('.adm__link[href="#community"] .adm__count'));
const open1 = await count();
await reports.locator("li", { hasText: report }).getByRole("button").click();
await page.waitForFunction((n) => Number(/\d+/.exec(document.querySelector('.adm__link[href="#community"] .adm__count')?.textContent ?? "0")?.[0] ?? 0) === n, open1 - 1);
check(true, `marking a report done takes one off the menu's count (${open1} → ${open1 - 1})`);
await reports.locator("summary").click();
check(await reports.locator("details li", { hasText: report }).getByRole("button", { name: /reopen/ }).isVisible(), "…and it's under Done lately, to reopen");

// ---------- Moved, not lost ----------
await open("stats");
await page.getByRole("heading", { name: "Totals and the last 24 hours" }).waitFor();
check(true, "the old Players card's totals are on Stats");

check(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
await browser.close();
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
