// Prompt 398 (admin A, stage 4): the admin's Stats and Messages, signed in, in headless Chromium or Edge, against the
// local dev server.
//   npm run dev, then: node scripts/check-admin-messages.mjs [url]      (needs .dev.vars as check-admin.mjs does; EDGE=<browser path>)
// Stats: the big numbers, charts and comparison against the API and against what the table of players gives, each range,
// the clock and counting buttons, pointing at a day. Messages: each preview as it's typed, sending an announcement and
// taking its banner down, a message with a gift to one player and undoing it, the crew emails, the one Sent list, the
// old addresses, and a phone. It leaves one announcement (taken down), one withdrawn message and its log lines behind.
// Text sizes, contrast and widths are in check-admin-frame.mjs; who an alert reaches is in check-broadcast.mjs.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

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
const sql = (q) => JSON.parse(execSync(`npx wrangler d1 execute onesmallclick --local --json --command "${q}"`, { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
const run = Date.now().toString(36);
const dayAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

// ---------- Made-up players: one new in the last 7 days, two in the 7 before, one in the 30 before ----------
sql("DELETE FROM network_caps WHERE kind = 'admin'");
sql(`DELETE FROM login_tokens WHERE email = '${EMAIL}'`);
const made = [[`cam-${run}-1`, 2], [`cam-${run}-2`, 9], [`cam-${run}-3`, 9], [`cam-${run}-4`, 40]];
sql(`INSERT INTO daily_km (day, device_id, km, taps, active_ms) VALUES ${made.map(([id, n]) => `('${dayAgo(n)}', '${id}', 10, 4, 180000)`).join(", ")}`);

const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await ctx.newPage();
page.setDefaultTimeout(10_000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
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
  const api = (path) => page.evaluate((p) => fetch(`/api/admin/${p}`).then((r) => r.json()), path);
  const open = async (hash) => {
    await page.goto("about:blank");
    await page.goto(`${BASE}/admin#${hash}`);
    await page.waitForSelector(".adm__live");
  };
  const card = (id) => page.locator(`section[aria-labelledby="${id}"]`);

  // ---------- Stats ----------
  const plain = await api("stats?range=7");
  const r7 = await api("stats?range=7&before=1");
  check(plain.before === undefined && r7.before.days.length === 7 && r7.before.days.at(-1).day === dayAgo(7) && r7.before.from === dayAgo(13), "the days before come only when asked for, and end the day before the range starts");
  const first = sql(`SELECT SUM(d0 BETWEEN '${dayAgo(6)}' AND '${dayAgo(0)}') AS now, SUM(d0 BETWEEN '${dayAgo(13)}' AND '${dayAgo(7)}') AS was FROM (SELECT MIN(day) AS d0 FROM daily_km WHERE taps > 0 OR active_ms > 0 GROUP BY device_id)`)[0];
  check(r7.players.newPlayers === first.now && r7.before.newPlayers === first.was && first.was >= 2, `new players in the 7 days and the 7 before match the players' own first days (${first.now}, ${first.was})`);
  const sumOf = (days, k) => days.reduce((t, d) => t + d[k], 0);
  check(r7.before.newAccounts === sumOf(r7.before.days, "newAccounts") && r7.before.newPlayers === sumOf(r7.before.days, "newPlayers"), "…and the same numbers added up day by day");

  await open("stats");
  const tiles = () => page.$$eval(".adm__today .stats__big", (els) => els.map((e) => [...e.children].map((c) => c.textContent)));
  await page.waitForSelector(".adm__today .stats__n");
  const r30 = await api("stats?range=30&before=1");
  let t = await tiles();
  check(t.length === 6 && t[0][0] === int(r30.players.newPlayers) && t[1][0] === int(r30.players.newAccounts) && t[3][0] === int(r30.activity.range) && t[4][0] === String(r30.playTime.medianPerPlayerDay), `the big numbers are the last 30 days' (${t.map((x) => x[0]).join(", ")})`);
  check(t[0][2].includes(`was ${int(r30.before.newPlayers)}`) && t.every((x) => x.length === 3), `each says what it was (${t[0][2]})`);
  check((await page.locator(".adm__chart").count()) === 10 && (await page.locator("#stats-taps").locator("xpath=ancestor::section").locator(".stats__svg > rect").count()) === 30, "ten charts, a bar for each day");
  const was = await page.locator(".adm__plot-was").count();
  const wasWanted = ["newPlayers", "active", "newAccounts", "taps", "km", "activeMinutes", "shares", "linkOpens", "recruits"].reduce((n, k) => n + r30.before.days.filter((d) => d[k] > 0).length, 0);
  check(was === wasWanted && was > 0, `the days before are drawn on them (${was} marks)`);
  await page.getByRole("button", { name: /^Compare with/ }).click();
  t = await tiles();
  check((await page.locator(".adm__plot-was").count()) === 0 && t.every((x) => x.length === 2), "Compare turns both off");
  await page.getByRole("button", { name: "7 days", exact: true }).click();
  await page.waitForFunction((n) => document.querySelector(".adm__today .stats__n").textContent === n && !document.querySelector(".adm__waiting"), int(r7.players.newPlayers));
  const taps = page.locator("#stats-taps").locator("xpath=ancestor::section");
  check((await taps.locator(".stats__svg > rect").count()) === 7, "7 days shows 7");
  const box = await taps.locator("svg").boundingBox();
  await page.mouse.move(box.x + box.width * 0.99, box.y + 40);
  const said = taps.locator(".adm__head .adm__small");
  const [d, m] = [Number(dayAgo(0).slice(8)), dayAgo(0)];
  check(new RegExp(`^${d} .*: ${int((await api("stats?range=7")).days.at(-1).taps)}$`).test(await said.textContent()), `pointing at ${m}'s bar says its number (${await said.textContent()})`);
  await page.mouse.move(5, 5);
  check(/ · most /.test(await said.textContent()), "…and the total comes back");
  const hours = card("stats-hours");
  const label = () => hours.locator("svg").getAttribute("aria-label");
  const before = await label();
  await hours.getByRole("button", { name: "Minutes" }).click();
  check((await label()) !== before && (await hours.getByRole("button", { name: "Minutes" }).getAttribute("aria-pressed")) === "true", "the busiest hours count minutes too");
  check((await page.getByRole("link", { name: "Download CSV" }).getAttribute("href")) === "/api/admin/stats-csv?range=7", "the CSV is the range on screen");
  await page.getByText("Day by day, in numbers").click();
  check((await page.locator(".adm__daily tbody tr").count()) === 7, "every day's numbers are in a table too");
  const text = await page.locator("#admin-main").innerText();
  const kept = ["Where players come from", "Play time and sharing", "Hours played in all", "Crew links made, ever", "Accounts, ever", "New in 24 h, by country", "Browsers with alerts on", "Accounts with crew emails on", "Who comes back", "Countries and devices"];
  check(kept.every((k) => text.includes(k)), `nothing the old page had is lost${kept.filter((k) => !text.includes(k)).map((k) => `: no ${k}`)}`);
  await page.getByRole("link", { name: "Links to post, that count who came" }).click();
  await page.waitForFunction(() => document.activeElement?.id === "com-accounts");
  check(true, "the links that count who came are a press away, on Community");

  // ---------- Messages: an announcement ----------
  // Alerts need a key that isn't set locally, so the page is told they're on; nothing is sent to anyone.
  await page.route("**/api/admin/announce", async (route) => {
    const res = await route.fetch();
    const v = await res.json();
    await route.fulfill({ response: res, json: { ...v, reach: { ...v.reach, available: true } } });
  });
  await open("messages");
  const look = card("msg-look");
  const sent = card("msg-sent");
  const pane = page.locator(".adm__pane:not([hidden])");
  const title = `Check ${run}`;
  await pane.getByLabel(/^Title/).fill(title);
  await pane.getByLabel(/^Text/).fill("The probe flies on.");
  check((await look.locator(".announce").count()) === 2 && (await look.locator(".announce").first().innerText()).includes(title) && !(await look.locator(".announce").first().innerText()).includes("flies on") && (await look.locator(".announce").last().innerText()).includes("flies on"), "the banner shows as it will, shut and open");
  await pane.getByLabel("Discord post").check();
  await pane.getByLabel(/^Phone and browser alerts/).check();
  check((await look.locator(".adm__embed").innerText()).includes(title) && (await look.locator(".adm__alert").innerText()).includes("The probe flies on."), "…and the Discord post and the phone alert once they're ticked");
  await pane.getByLabel("Start from a template").selectOption("launch");
  check((await look.locator(".announce--orange").count()) === 2 && (await look.innerText()).includes("We've launched!"), "a template changes the previews too, colour and all");
  await pane.getByLabel("Start from a template").selectOption("");
  await pane.getByLabel(/^Phone and browser alerts/).uncheck();
  await pane.getByLabel("Level").selectOption("info");
  await pane.getByLabel(/^Title/).fill(title);
  await pane.getByLabel(/^Text/).fill("The probe flies on.");
  await page.getByRole("link", { name: "Inbox message" }).click();
  await look.getByText("In every player's inbox").waitFor();
  await page.getByRole("link", { name: "Announcement", exact: true }).click();
  await look.locator(".announce").first().waitFor();
  check((await pane.getByLabel(/^Title/).inputValue()) === title, "what's half written is still there after looking at another tab");
  await pane.getByLabel(/^Why/).fill("check-admin-messages");
  await pane.getByRole("button", { name: /^Send/ }).click();
  await page.locator("#admin-banner-up").waitFor();
  const row = sent.locator(".adm__sent", { hasText: title });
  check((await row.innerText()).includes("Up now") && (await row.innerText()).includes("Banner and Discord"), "sent: it's in the list, and the banner is across the top");
  const live = await page.evaluate(() => fetch("/api/admin/announce").then((r) => r.json()));
  check(live.banner?.title === title && live.recent[0].channels.discord && !live.recent[0].channels.push, "…as it was ticked");
  const up = card("admin-banner-up");
  await up.getByRole("button", { name: "Take it down…" }).click();
  check(await up.getByRole("button", { name: "Take it down now" }).isDisabled(), "taking it down needs a reason");
  await up.getByLabel(/^Why/).fill("check over");
  await up.getByRole("button", { name: "Take it down now" }).click();
  await row.getByText("Taken down").waitFor();
  check((await page.locator("#admin-banner-up").count()) === 0, "the banner is down");
  await row.locator(".adm__sent-head").click();
  check((await row.locator(".adm__sent-more").innerText()).includes("check-admin-messages"), "opening it says the rest, and why");

  // ---------- Messages: to one player, with a gift ----------
  await page.getByRole("link", { name: "Inbox message" }).click();
  await look.getByText("In every player's inbox").waitFor();
  check((await pane.getByRole("button", { name: /^Send/ }).isDisabled()) === true, "an empty message can't be sent");
  await pane.getByRole("button", { name: "One player" }).click();
  const me = (await page.evaluate(() => fetch("/api/session").then((r) => r.json()))).account?.name;
  await pane.locator("input").first().fill(EMAIL);
  await page.keyboard.press("Enter");
  await pane.locator(".admin__pick .admin__link").first().click();
  await look.getByText(/^In .+'s inbox$/).waitFor();
  const gift = `Gift ${run}`;
  await pane.getByLabel(/^Title/).fill(gift);
  await pane.getByLabel(/^Message/).fill("For the wait.");
  await pane.getByLabel(/^Gift/).selectOption("credits");
  await pane.getByLabel(/^Credits/).fill("250");
  check((await look.innerText()).includes("Gift: 250 credits") && (await look.innerText()).includes(gift), "the message shows as it will in their inbox, gift and all");
  await pane.getByLabel(/^Why/).fill("check-admin-messages");
  await pane.getByRole("button", { name: /^Send/ }).click();
  const gRow = sent.locator(".adm__sent", { hasText: gift });
  await gRow.waitFor();
  check((await gRow.innerText()).includes("250 credits") && (await gRow.innerText()).includes("not opened yet") && (!me || (await gRow.innerText()).includes(me)), "it's in the list: to whom, the gift, not opened yet");
  await gRow.locator(".adm__sent-head").click();
  await gRow.getByRole("button", { name: "Undo the gift" }).click();
  await gRow.getByLabel(/^Why/).fill("check over");
  await gRow.locator("form button").first().click();
  await gRow.locator(".adm__tag", { hasText: "Gift stopped" }).waitFor();
  check(true, "its gift can be undone from the list");
  await gRow.getByRole("button", { name: "Withdraw" }).click();
  await gRow.getByLabel(/^Why/).fill("check over");
  await gRow.locator("form button").first().click();
  await gRow.locator(".adm__tag", { hasText: "Withdrawn" }).waitFor();
  check((await api("messages")).messages.find((x) => x.title === gift).withdrawnAt > 0, "…and the message withdrawn");
  await sent.getByRole("button", { name: "Announcements" }).click();
  check((await sent.locator(".adm__sent", { hasText: gift }).count()) === 0 && (await row.count()) === 1, "the list can show one kind only");

  // ---------- Crew emails ----------
  await page.getByRole("link", { name: "Crew emails" }).click();
  const consent = await api("crew-emails");
  await page.waitForFunction((n) => document.querySelector(".adm__pane:not([hidden]) .stats__n")?.textContent === n, int(consent.optedIn));
  const mail = look.locator("iframe");
  await mail.waitFor();
  const subject = async () => /Subject\s+(.+)/.exec(await look.innerText())[1];
  const halfway = await subject();
  await pane.getByLabel("Which email").selectOption("arrival");
  await page.waitForFunction((s) => !document.querySelector('[aria-labelledby="msg-look"]').innerText.includes(s) && document.querySelector('[aria-labelledby="msg-look"] iframe'), halfway);
  check(halfway.length > 5 && (await mail.getAttribute("srcdoc")).includes("<"), `each crew email shows as it looks (${halfway}; ${await subject()})`);
  await pane.getByLabel(/^As this account/).fill("nobody-by-this-name");
  await pane.getByRole("button", { name: "Show it" }).click();
  await look.getByRole("alert").waitFor();
  check((await look.innerText()).includes("No account matches"), "an account that isn't there is said so");
  await pane.getByLabel(/^As this account/).fill("");
  await pane.getByRole("button", { name: "Send it to me" }).click();
  await pane.getByText("Local: nothing was sent.").waitFor();
  await pane.getByRole("button", { name: "Send me a plain test" }).click();
  await pane.locator(".admin__pre").waitFor();
  check(true, "both test sends still work (locally they only say what would go)");

  // ---------- Not the owner, and a phone ----------
  await page.unroute("**/api/admin/announce");
  await page.route("**/api/admin/announce", (route) => route.fulfill({ status: 403, json: { error: "Only the owner can do that." } }));
  await open("messages");
  await look.getByText("In every player's inbox").waitFor();
  check((await page.getByRole("link", { name: "Announcement", exact: true }).count()) === 0 && (await page.getByRole("alert").count()) === 0, "an admin who isn't the owner gets the inbox, without announcements");
  await page.unroute("**/api/admin/announce");
  await page.setViewportSize({ width: 375, height: 800 });
  await open("messages");
  await pane.getByRole("button", { name: "See how it will look" }).click();
  await page.waitForFunction(() => {
    const top = document.getElementById("msg-look").getBoundingClientRect().top;
    return top > 0 && top < 400;
  });
  check(true, "on a phone, a button by Send goes to the preview");
  check(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
} finally {
  sql(`DELETE FROM daily_km WHERE device_id LIKE 'cam-${run}-%'`);
  await browser.close();
}
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
