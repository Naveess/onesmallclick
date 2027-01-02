// Prompt 400 (admin A, stage 5): the admin's Game and Save states, signed in, in headless Chromium or Edge, against the
// local dev server. It presses every control and RESETS THE LOCAL MISSION, so don't run it beside another check that
// flies the probe.
//   npm run dev, then: node scripts/check-admin-game.mjs [url]      (needs .dev.vars as check-admin.mjs does; EDGE=<browser path>)
// Game: each control says what it's about to do and asks once, does it, and links to the save state from just before;
// maintenance mode; this browser's own tests; the danger zone, closed until opened (the launch wipe is opened, never
// run). Save states: the list by day against the API and the files, then and now, going back and undoing it, a save
// state's own address, the emergency rewind's form (it only runs on Cloudflare), and a phone.
// Text sizes, contrast and widths are in check-admin-frame.mjs; what a restore does to the game is in check-game-saves.mjs.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const BASE = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const vars = readFileSync(`${ROOT}/.dev.vars`, "utf8");
const secret = (k) => new RegExp(`^${k}\\s*=\\s*"?([^",\\r\\n]+)`, "m").exec(vars)[1].trim();
const EMAIL = secret("ADMIN_EMAILS");
const mars = JSON.parse(readFileSync(`${ROOT}/content/milestones/mars.json`, "utf8"));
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
const int = (v) => Math.floor(v).toLocaleString("en-GB");
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
sql("DELETE FROM network_caps WHERE kind = 'admin'");
sql(`DELETE FROM login_tokens WHERE email = '${EMAIL}'`);

const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await ctx.newPage();
page.setDefaultTimeout(10_000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const sent = []; // every control the page really sends
page.on("request", (r) => r.method() === "POST" && r.url().includes("/api/admin/") && sent.push(r.url().split("/api/admin/")[1]));
const api = (path, body) =>
  page.evaluate(([p, b]) => fetch(`/api/admin/${p}`, b ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) } : {}).then((r) => r.json()), [path, body]);
try {
  // ---------- Sign in ----------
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
  const open = async (hash) => {
    await page.goto("about:blank");
    await page.goto(`${BASE}/admin#${hash}`);
    await page.waitForSelector(".adm__live");
  };
  const card = (id) => page.locator(`.window[aria-labelledby="${id}"]`);
  const probe = async () => (await api("state")).probe;

  // ---------- The danger zone: closed, a phrase, then the reset ----------
  await open("game");
  await card("admin-danger").waitFor();
  const was = (await probe()).missionId;
  const closed = (id) => page.locator(".adm__closed", { has: page.locator(`#${id}`) });
  check((await card("admin-danger").locator("input").count()) === 0 && (await card("admin-danger").getByRole("button", { name: "Open" }).count()) === 2, "the danger zone is closed: two Open buttons and nothing to fill in");
  await closed("admin-reset").getByRole("button", { name: "Open" }).click();
  const reset = closed("admin-reset").getByRole("button", { name: "Reset the mission" });
  check(await reset.isDisabled(), "the reset can't be pressed until its phrase is typed");
  await closed("admin-reset").getByRole("textbox").fill("RESET THE MISSION");
  await reset.click();
  await closed("admin-reset").getByRole("status").waitFor();
  let p = await probe();
  check(p.missionId === was + 1 && p.distanceKm < 10_000, `the reset starts mission ${p.missionId} at 0 km`);
  await page.getByText(`Mission ${p.missionId} · Earth to Mars`).waitFor();
  check((await closed("admin-reset").locator("input").count()) === 0, "…and closes again");
  await closed("admin-wipe").getByRole("button", { name: "Open" }).click();
  const wipe = closed("admin-wipe").getByRole("button", { name: "Wipe and launch" });
  await closed("admin-wipe").getByRole("textbox").fill("WIPE EVERYTHING");
  const phraseOnly = await wipe.isDisabled();
  await closed("admin-wipe").getByRole("checkbox").check();
  check(phraseOnly && (await wipe.isEnabled()), "the launch wipe needs its phrase and a yes to having backed up");
  await closed("admin-wipe").getByText("The newest full backup is from").waitFor();
  const wipeText = await closed("admin-wipe").innerText();
  const daysLeft = Math.ceil((Date.parse("2027-01-30T00:00:00Z") - Date.now()) / 86_400_000);
  check(daysLeft <= 1 || wipeText.includes(`Launch day is still ${daysLeft} days away`), "…and says how far off launch day is");
  await closed("admin-wipe").getByRole("button", { name: "Close" }).click();
  check(!sent.includes("launch-wipe"), "it isn't run here");

  // ---------- A control: what it will do, Cancel, Yes, and the save state ----------
  /** Fills a control in, presses its button, and gives back what it says it's about to do. */
  const ask = async (id, values, button) => {
    const c = card(id);
    for (const [label, v] of Object.entries(values)) await c.getByLabel(label).fill(v);
    await c.getByRole("button", { name: button, exact: true }).click();
    return c.locator(".adm__ask > p").innerText();
  };
  const yes = async (id) => {
    await card(id).getByRole("button", { name: /^Yes, / }).click();
    await card(id).getByRole("status").waitFor();
    return card(id).getByRole("link", { name: /go back to it/ }).getAttribute("href").catch(() => null);
  };
  const KM = 200_000_000;
  const passed = mars.milestones.filter((m) => m.km <= KM).length;
  const says = await ask("admin-distance", { "Km travelled": "200,000,000" }, "Set the distance");
  check(/forward 19\d,\d{3},\d{3} km|forward 200,000,000 km/.test(says) && says.includes("41% of the way") && says.includes(`passes ${passed} milestones`), `setting the distance says what it does first ("${says}")`);
  check(await page.evaluate(() => document.activeElement?.classList.contains("adm__ask")), "the question takes the focus");
  check(!sent.includes("distance") && (await probe()).distanceKm < 20_000, "nothing has happened yet");
  await card("admin-distance").getByRole("button", { name: "Cancel" }).click();
  check((await card("admin-distance").locator(".adm__ask").count()) === 0 && !sent.includes("distance"), "Cancel sends nothing");
  await ask("admin-distance", { "Km travelled": "200,000,000" }, "Set the distance");
  const before = await yes("admin-distance");
  p = await probe();
  check(Math.abs(p.distanceKm - KM) < 20_000 && p.milestones.length === passed, `Yes moves the probe (${int(p.distanceKm)} km, ${p.milestones.length} milestones)`);
  const newest = async (reason) => (await api("game-states")).game.find((s) => s.reason === reason);
  check(before === `#saves/${(await newest("before distance")).id}`, `…and links to the save state from just before (${before})`);
  await card("admin-state").getByText(`of ${int(p.routeKm)} km, 41%`).waitFor();
  check(true, "the mission on the left shows it");
  await card("admin-distance").getByLabel("Km travelled").fill("lots");
  await card("admin-distance").getByRole("button", { name: "Set the distance" }).click();
  check((await card("admin-distance").getByRole("alert").innerText()).includes("A number of km") && sent.filter((a) => a === "distance").length === 1, "a word for a number is refused here, and not sent");
  const far = await ask("admin-distance", { "Km travelled": "999,999,999" }, "Set the distance");
  check(far.includes("arrives at Mars now"), "the whole way says it arrives");
  await card("admin-distance").getByRole("button", { name: "Cancel" }).click();

  // ---------- Save states: that one against now, back to it, and undo ----------
  await open(before.slice(1));
  const then = card("saves-now");
  const row = async (what) => (await then.locator("tbody tr", { has: page.getByRole("rowheader", { name: what, exact: true }) }).locator("td").allInnerTexts()).join(" | ");
  await then.locator("tbody tr").first().waitFor();
  const km = await row("Distance");
  check(/^\d{1,2},?\d* km \| 200,0\d\d,\d{3} km$/.test(km) && (await row("Leg")) === "Earth to Mars | Same" && (await row("Milestones this leg")) === `0 | ${passed}`, `its address opens it, then and now (${km})`);
  check((await page.locator(".adm__saves .adm__picked").innerText()).includes("Before setting the distance"), "it's marked in the list, with its day open");
  check((await then.getByRole("link", { name: "Freeze it first" }).getAttribute("href")) === "#game/admin-maint", "while the game runs it offers to freeze it first");
  const back = then.getByRole("button", { name: "Put the probe back to then" });
  await then.getByLabel("Why").fill("check-admin-game");
  const noPhrase = await back.isDisabled();
  await then.getByLabel(/^Type/).fill("RESTORE THE PROBE");
  check(noPhrase && (await back.isEnabled()), "going back needs why and the phrase");
  await back.click();
  await then.getByRole("status").waitFor();
  p = await probe();
  check(p.distanceKm < 100_000 && p.milestones.length === 0, `the probe is back (${int(p.distanceKm)} km)`);
  const undo = await then.getByRole("status").getByRole("link").getAttribute("href");
  check(undo === `#saves/${(await newest("before restore")).id}`, "…with the save state that undoes it");
  await card("saves-restores").getByText("check-admin-game").first().waitFor();
  check((await card("saves-restores").getByRole("link").first().getAttribute("href")) === undo, "it's listed in Times you went back, with the same undo");
  await page.evaluate((h) => (location.hash = h), undo);
  await then.getByText("Before going back to a save state").waitFor();
  const undoKm = await row("Distance");
  check(/^200,0\d\d,\d{3} km \|/.test(undoKm), `the undo is the probe from before (${undoKm})`);

  // ---------- The list ----------
  await open("saves");
  await page.waitForSelector(".adm__saves");
  const api1 = await api("game-states");
  const day0 = new Date(api1.game.find((s) => s.reason !== "hourly").at).toISOString().slice(0, 10);
  const inDay = (d, hourly) => api1.game.filter((s) => new Date(s.at).toISOString().slice(0, 10) === d && (hourly === undefined || (s.reason === "hourly") === hourly));
  const rows = () => page.locator(".adm__day").first().locator("tbody tr").count();
  check((await rows()) === inDay(day0, false).length, `the newest day is open, with its ${inDay(day0, false).length} save states`);
  check((await page.locator(".adm__day table").count()) === 1, "the other days are closed");
  const top = inDay(day0, false).slice(0, 3);
  const kms = await api(`game-km?ids=${top.map((s) => s.id).join(",")},999999999,x`);
  const file = await api(`game-state?id=${top[0].id}`);
  check(Object.keys(kms).length === 3 && Math.round(kms[top[0].id].km) === Math.round(file.then.tables.mission.at(-1).distance_km), "where the probe was comes from each one's own file, and a number that isn't one is left out");
  await page.waitForFunction(() => ![...document.querySelectorAll(".adm__saves .adm__n")].some((e) => e.textContent === "…"));
  check(true, "every row has its distance");
  check((await page.locator(".adm__saves .adm__picked").count()) === 1 && !(await page.evaluate(() => location.hash)).includes("/"), "the newest is shown beside the list without changing the address");
  await page.getByRole("button", { name: "All", exact: true }).click();
  const dayAll = new Date(api1.game[0].at).toISOString().slice(0, 10);
  check((await rows()) === inDay(dayAll).length, `All has the hourly ones too (${inDay(dayAll).length})`);
  await page.getByRole("button", { name: "Daily and changes" }).click();
  const second = page.locator(".adm__day").nth(1);
  if (await second.count()) {
    const kinds = await second.locator(".adm__small").innerText();
    await second.getByRole("button", { name: "Show" }).click();
    check((await second.locator("tbody tr").count()) > 0 && /\d|daily/.test(kinds), `an older day says what's in it, and opens ("${kinds}")`);
  }
  await page.getByLabel("A note (optional)").fill("check-admin-game note");
  await page.getByRole("button", { name: "Take one now" }).click();
  await page.locator(".adm__saves tbody tr").first().getByText("check-admin-game note").waitFor();
  check((await api("game-states")).game[0].reason === "check-admin-game note", "Take one now keeps your note, at the top of the list");
  await open("saves/999999999");
  check((await card("saves-now").getByRole("alert").innerText()).includes("No such game save state"), "an address for one that's gone says so, beside the list");
  check((await page.locator(".adm__saves").count()) >= 1, "…and the list is still there");

  // ---------- The emergency rewind ----------
  const rewind = card("saves-rewind");
  check((await rewind.locator("input").count()) === 0, "the emergency rewind is closed until it's opened");
  await rewind.getByRole("button", { name: "Open" }).click();
  await rewind.getByRole("button", { name: "6 hours" }).click();
  check(/That's 36\d minutes ago/.test(await rewind.innerText()), "a time can be picked, and it says how long ago that is");
  const date = rewind.getByLabel("Back to (UTC)");
  await date.fill("2026-11-01T10:00");
  await rewind.getByLabel("Why").fill("check-admin-game");
  await rewind.getByLabel(/^Type/).fill("REWIND THE PROBE");
  const go = rewind.getByRole("button", { name: "Rewind everything" });
  check((await go.isDisabled()) && (await rewind.innerText()).includes("in the last 30 days"), "more than 30 days back is refused");
  await rewind.getByRole("button", { name: "10 min" }).click();
  check(await go.isEnabled(), "with a time, a reason and the phrase it can be pressed");
  if (BASE.includes("localhost")) {
    await go.click();
    check((await rewind.getByRole("alert").innerText()).includes("only works on Cloudflare"), "here it says it only works on Cloudflare");
  }

  // ---------- The other controls ----------
  await open("game");
  await card("admin-signal").waitFor();
  await ask("admin-signal", { "Seconds left": "7200" }, "Set the timer");
  await yes("admin-signal");
  p = await probe();
  check(Math.abs(p.signalDeadline - p.at - 7_200_000) < 60_000, "the signal timer: 2 hours left");
  check((await ask("admin-signal", { "Seconds left": "0" }, "Set the timer")).includes("safe mode now, for everyone"), "0 seconds says it's safe mode");
  await yes("admin-signal");
  check((await probe()).safeSince !== null, "…and it is");
  check((await ask("admin-signal", { "Seconds left": "86400" }, "Set the timer")).includes("ends safe mode"), "a longer time then says it ends safe mode");
  await yes("admin-signal");
  await ask("admin-goal", { "Today's target, km": "345,678" }, "Set the target");
  await yes("admin-goal");
  check((await probe()).goal.targetKm === 345_678, "the crew goal's target");
  const medal = await ask("admin-leg-start", { "Days ago": "27.5" }, "Set the launch");
  await yes("admin-leg-start");
  p = await probe();
  check(medal.includes("would earn Silver") && Math.abs((p.at - p.missionStartedAt) / 86_400_000 - 27.5) < 0.1, "the launch day, and the medal it would earn");
  const round = p.vote.round;
  await card("admin-vote").getByRole("button", { name: "Close the vote now" }).click();
  check((await card("admin-vote").locator(".adm__ask > p").innerText()).includes("with no votes"), "closing the vote says who wins, or that nobody voted");
  await yes("admin-vote");
  check((await probe()).vote.round !== round, "a new round opens");
  const offset = (await api("state")).clockOffsetMs;
  await ask("admin-clock", { "Hours to skip": "2" }, "Move forward");
  await yes("admin-clock");
  check((await api("state")).clockOffsetMs === offset + 7_200_000, "the clock moves 2 hours");
  await card("admin-state").getByText("2.0 h ahead of real time").waitFor();
  check((await ask("admin-burn", { "Minutes to landing": "45" }, "Start the burn")).includes("45 minutes from Mars"), "the landing burn says how far from Mars");
  await yes("admin-burn");
  p = await probe();
  check(!!p.burn && Math.abs(p.burn.landAt - p.at - 45 * 60_000) < 90_000 && p.burn.target === 2_000_000, "…and starts it, with the usual bar");
  await card("admin-burn").getByText("Burning now").waitFor();
  check(await card("admin-burn").getByRole("button", { name: "Start the burn" }).isDisabled(), "a second burn can't be started");

  // ---------- Maintenance mode ----------
  const maint = card("admin-maint");
  await maint.getByLabel("Banner").fill("Checking something");
  await maint.getByLabel("Why").fill("check-admin-game");
  await maint.getByRole("button", { name: "Freeze the game" }).click();
  await maint.getByText("ON, the game is frozen").waitFor();
  check((await probe()).maintenance?.message === "Checking something", "maintenance mode goes on, with the banner");
  await maint.getByLabel("Banner").fill("Nearly done");
  await maint.getByLabel("Why").fill("check-admin-game");
  await maint.getByRole("button", { name: "Change the banner" }).click();
  await maint.getByText('"Nearly done"').waitFor();
  check((await probe()).maintenance?.message === "Nearly done", "the banner can be changed while it's on");
  await page.evaluate((h) => (location.hash = h), "#saves");
  await card("saves-now").getByText("Go back to it").waitFor();
  check((await page.getByText("Freeze it first").count()) === 0, "Save states doesn't ask for a freeze while it's frozen");
  await page.evaluate((h) => (location.hash = h), "#game");
  await maint.getByLabel("Why").fill("check-admin-game");
  await maint.getByRole("button", { name: "Unfreeze the game" }).click();
  await maint.getByText("Maintenance: off").waitFor();
  check((await probe()).maintenance === null, "and it goes off");

  // ---------- My browser only ----------
  const mine = card("admin-give");
  const say = async (name, expect) => {
    await mine.getByRole("button", { name }).click();
    await mine.getByText(expect).waitFor();
  };
  await say("Give me km", "You have 100,000 km more to spend.");
  await say("Ping again", "You can ping again today.");
  await say("Vote again", "You can vote again in this round.");
  await say("Send me a comet", /Not now|Open the game/);
  check(true, "this browser's own tests each say what happened");

  // ---------- A phone ----------
  const phone = await ctx.newPage();
  phone.setDefaultTimeout(10_000);
  phone.on("pageerror", (e) => errors.push(e.message));
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.goto(`${BASE}/admin#saves`);
  const link = phone.locator(".adm__saves a").nth(1);
  await link.click();
  await phone.locator('[aria-labelledby="saves-now"] tbody tr').first().waitFor();
  check((await phone.locator(".adm__saves").count()) === 0, "on a phone the picked one takes the list's place");
  check(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "…with no sideways scroll");
  await phone.getByRole("button", { name: "← Back to the list" }).click();
  await phone.locator(".adm__saves").first().waitFor();
  check(true, "and Back to the list goes back");
  check(errors.length === 0, `no errors on the page${errors.length ? `: ${errors.join("; ")}` : ""}`);
} catch (err) {
  check(false, `stopped: ${err.message.split("\n").slice(0, 3).join(" ")}`);
} finally {
  // Leave the local game running and the mission fresh, whatever happened.
  await api("maintenance", { on: false, reason: "check-admin-game" }).catch(() => {});
  await api("reset", {}).catch(() => {});
  await browser.close();
}
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
