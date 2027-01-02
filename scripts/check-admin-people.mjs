// Prompt 396 (admin A, stage 3): the admin's Players and Flags pages, signed in, in headless Chromium or Edge, against
// the local dev server only.
//   npm run dev, then: node scripts/check-admin-people.mjs      (needs .dev.vars as check-admin.mjs does; EDGE=<browser path>)
// Makes four players with flags, taps and one hide, then: the lists and their numbers, the player beside the table, the
// tabs, a half-written message kept, what a fix did being said, the flags by player, dismissing one, all and the old
// ones, Undo, a warning that closes all of a player's flags and nobody else's, the addresses, a phone's list and back,
// text sizes and contrast. Takes its players and flags away again at the end.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const BASE = "http://localhost:5173";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const vars = readFileSync(`${ROOT}/.dev.vars`, "utf8");
const secret = (k) => new RegExp(`^${k}\\s*=\\s*"?([^",\\r\\n]+)`, "m").exec(vars)[1].trim();
const EMAIL = secret("ADMIN_EMAILS");
const visibility = readFileSync(`${ROOT}/scripts/check-visibility.mjs`, "utf8");
const MEASURE = new Function(`return \`${/const MEASURE = `([\s\S]*?)`;\n/.exec(visibility)[1]}\``)();
const { chromium } = createRequire(import.meta.url)("playwright");
let fails = 0;
const check = (ok, what) => {
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
};
const sql = (q) => execFileSync("npx", ["wrangler", "d1", "execute", "onesmallclick", "--local", "--command", q], { cwd: ROOT, stdio: "ignore" });

// ---------- Four players ----------
const DAY = 86_400_000;
const now = Date.now();
const day = (ago) => new Date(now - ago * DAY).toISOString().slice(0, 10);
const KEY = (n) => `a:ppl-${n}`;
const NAMES = { a: "ppl_amber", b: "ppl_birch", c: "ppl_cedar" };
const wipe = ["DELETE FROM flags WHERE subject LIKE 'ppl-%'", ...["daily_km WHERE device_id", "devices WHERE id", "accounts WHERE id"].map((t) => `DELETE FROM ${t} LIKE 'ppl-%'`), ...["moderation", "badges", "snapshots", "admin_notes", "name_history", "progress"].map((t) => `DELETE FROM ${t} WHERE ${t === "progress" ? "device_id" : "player_key"} LIKE '%ppl-%'`), "DELETE FROM admin_log WHERE target LIKE '%ppl-%'"];
let made = 0;
const flag = (who, kind, ago, evidence) =>
  `INSERT INTO flags (kind, subject, player_key, name, evidence, first_at, last_at) VALUES ('${kind}', 'ppl-${++made}', ${who ? `'${KEY(who)}'` : "NULL"}, ${who ? `'${NAMES[who]}'` : "NULL"}, '${JSON.stringify({ kind, ...evidence })}', ${now - ago * DAY + made}, ${now - ago * DAY + made})`;
const steady = (ago) => ({ day: day(ago), gaps: 307, meanMs: 124, spread: 0.01 });
const before = `status = 'open' AND subject NOT LIKE 'ppl-%'`; // flags that were here already: set aside, and put back at the end
const seed = [
  ...wipe,
  `UPDATE flags SET status = 'aside' WHERE ${before}`,
  ...Object.entries(NAMES).map(([n, name]) => `INSERT INTO accounts (id, email, name, name_chosen, country, created_at) VALUES ('ppl-${n}', 'ppl-${n}@example.com', '${name}', 1, 'GB', ${now - 40 * DAY})`),
  `INSERT INTO devices (id, name, country, created_at, last_seen) VALUES ('ppl-guest', 'ppl_guest', 'FR', ${now}, ${now})`,
  `INSERT INTO daily_km (device_id, account_id, day, km, taps) VALUES ('ppl-da', 'ppl-a', '${day(0)}', 99000000, 9000), ('ppl-da', 'ppl-a', '${day(2)}', 1000, 50), ('ppl-db', 'ppl-b', '${day(0)}', 5, 99000)`,
  `INSERT INTO moderation (player_key, kind, reason, at, admin) VALUES ('${KEY("c")}', 'hide', 'check', ${now}, 'check')`,
  `INSERT INTO badges (player_key, badge, earned_at) VALUES ('${KEY("c")}', 'early-beta', ${now})`,
  flag("a", "steady-rhythm", 0, steady(0)),
  flag("a", "high-taps", 2, { day: day(2), taps: 12000 }),
  flag("a", "high-taps", 20, { day: day(20), taps: 11000 }),
  flag("b", "fast-climb", 1, { day: day(1), rank: 2, km: 500, ageHours: 9 }),
  flag("c", "name-report", 16, { reports: 2 }),
  flag(null, "network", 1, { day: day(1), players: [{ key: KEY("a"), name: NAMES.a, at: now }, { key: "ppl-guest", name: "ppl_guest", at: now }] }),
];
sql([...seed, `DELETE FROM network_caps WHERE kind = 'admin'`, `DELETE FROM login_tokens WHERE email = '${EMAIL}'`].join("; "));
const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});
const errors = [];
const open = async (path, width, more = {}) => {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: "dark", ...more });
  const p = await ctx.newPage();
  p.setDefaultTimeout(10_000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(BASE + path);
  return p;
};
try {
  const page = await open("/admin", 1920);
  const signed = await page.evaluate(
    async ([email, key]) => {
      const post = (u, d) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).then((r) => r.json());
      await fetch("/api/session");
      const l = await post("/api/auth/email", { email, token: "XXXX.DUMMY.TOKEN.XXXX" });
      await post("/api/auth/confirm", { t: new URL(l.devLink).hash.slice(3) });
      return post("/api/admin/session", { key });
    },
    [EMAIL, secret("ADMIN_KEY")],
  );
  check(!signed.error, "signed in");
  const auth = await page.context().storageState();
  const get = (path) => page.evaluate((p) => fetch(`/api/admin/${p}`).then((r) => r.json()), path);
  const post = (path, body) => page.evaluate(([p, b]) => fetch(`/api/admin/${p}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, body: await r.json() })), [path, body]);
  const hash = () => page.evaluate(() => decodeURIComponent(location.hash));
  const list = page.locator(".adm__split-list");
  const detail = page.locator(".adm__split-detail");
  const pane = detail.locator(".adm__pane:not([hidden])");
  const name = (n) => page.waitForFunction((x) => document.querySelector(".adm__split-detail .admin__h2")?.textContent === x, n);

  // ---------- Players ----------
  await page.goto(`${BASE}/admin#players`);
  await page.reload();
  await name(NAMES.b);
  const row = async (n) => (await list.locator("tbody tr", { hasText: n }).locator("th:visible, td:visible").allInnerTexts()).map((t) => t.trim());
  check((await hash()) === "#players", "the first in the list (most taps) is beside it, without changing the address");
  const a = await row(NAMES.a);
  check(a.includes("GB") && a.includes("Email") && a.includes("99,000,000") && a.includes("9,000") && a.at(-1).startsWith("3"), `a row has the country, sign-in, km, taps and open flags (${a.join(" | ")})`);
  await list.getByRole("button", { name: "Top km" }).click();
  await name(NAMES.a);
  check((await list.locator("tbody tr").first().innerText()).includes(NAMES.a), "Top km puts the furthest first, and shows them");
  await list.getByRole("button", { name: "Hidden or banned" }).click();
  await name(NAMES.c);
  check((await row(NAMES.c))[0].includes("Hidden") && (await get("search?list=held")).every((r) => r.standing), "Hidden or banned lists only those, and says which");
  await list.getByRole("button", { name: "Early Beta" }).click();
  await list.locator("tbody tr", { hasText: NAMES.c }).click();
  await name(NAMES.c);
  check((await hash()) === `#players/${KEY("c")}`, "clicking anywhere on a row opens that player, with their own address");
  const counts = await get("player-counts");
  check((await list.innerText()).includes(`${counts.beta} of ${counts.accounts} accounts have the Early Beta badge`), "Early Beta says how many have it");
  await list.locator(".adm__search input").fill("ppl_amber");
  await list.getByRole("button", { name: "Search" }).click();
  await name(NAMES.a);
  check((await list.locator("tbody tr").count()) === 1, "a search for one name shows that player straight away");
  const [file] = await Promise.all([page.waitForEvent("download"), list.getByRole("button", { name: "Download this list" }).click()]);
  const csv = readFileSync(await file.path(), "utf8");
  check(csv.split("\n")[1].startsWith("ppl_amber,GB,email,") && !csv.includes("@"), "the download has the list, and no emails");

  await detail.getByRole("link", { name: "Messages" }).click();
  check((await hash()) === `#players/${KEY("a")}/messages`, "a tab has its own address");
  await detail.locator("#pl-messages ~ form input").first().fill("Half written");
  await detail.getByRole("link", { name: "Summary" }).click();
  await detail.locator(".adm__bigs").waitFor();
  check((await detail.innerText()).includes("99,001,000") && (await detail.locator(".stats__svg rect").count()) === 30, "the summary has their totals and 30 days");
  await detail.getByRole("link", { name: "Messages" }).click();
  check((await detail.locator("#pl-messages ~ form input").first().inputValue()) === "Half written", "a half-written message is still there after another tab");
  await detail.getByRole("link", { name: "Summary" }).click();
  await detail.getByRole("button", { name: "Give credits" }).click();
  await detail.locator("#pl-messages").waitFor();
  check((await detail.locator("select").nth(1).inputValue()) === "credits", "Give credits opens a message with a credits gift");
  await detail.getByRole("link", { name: "Summary" }).click();
  await detail.getByRole("button", { name: "Rename" }).click();
  await detail.getByRole("button", { name: "Name", exact: true }).waitFor();
  check((await detail.getByRole("button", { name: "Name", exact: true }).getAttribute("aria-pressed")) === "true", "Rename opens the name fix");
  await detail.getByRole("button", { name: "Country" }).click();
  await pane.locator("form input").first().fill("FR");
  await pane.locator("form textarea").fill("check");
  await pane.locator('form button[type="submit"]').click();
  await detail.locator(".adm__said", { hasText: "Done." }).waitFor();
  await page.waitForFunction(() => document.querySelector(".adm__who .adm__tag").textContent === "FR" && /FR/.test(document.querySelector(".adm__picked").textContent));
  check(true, "a fix says what it did, and the player and the table both show it");
  await detail.getByRole("link", { name: "Notes" }).click();
  await detail.getByRole("button", { name: "Undo" }).waitFor();
  check((await detail.innerText()).includes("fix-country"), "Notes has the change, with Undo");
  await detail.getByRole("link", { name: "3 flags" }).click();
  await page.waitForFunction(() => document.querySelector("h1").textContent === "Flags");
  await name(NAMES.a);
  check((await hash()) === `#flags/${KEY("a")}`, "the flags tag goes to their flags");

  // ---------- Flags ----------
  const openFlags = async () => (await get("flags")).open;
  const order = await list.locator(".adm__flag .adm__need").allTextContents();
  check(order.join() === [NAMES.a, NAMES.b, NAMES.c].join(), `flags are by player, the newest first (${order})`);
  check((await page.locator(".adm__link", { hasText: "Flags" }).locator(".adm__count").textContent()).startsWith("4"), "the menu counts three players and a network");
  const text = await detail.innerText();
  check(/307 taps in a row/.test(text) && /12,000 credited taps/.test(text) && /11,000 credited taps/.test(text) && text.includes("autoclicker"), "the picked player's evidence is all there, with what it could mean");
  await detail.locator(".stats__svg").waitFor();
  check((await detail.locator(".stats__svg rect").count()) === 30, "and their taps over 30 days");
  await detail.getByRole("button", { name: "Dismiss", exact: true }).first().click();
  await list.locator(".adm__said", { hasText: "Dismissed 1 flag for ppl_amber." }).waitFor();
  check((await openFlags()).length === 5, "one flag dismissed by itself");
  await list.locator(".adm__said").getByRole("button", { name: "Undo" }).click();
  await list.locator(".adm__said", { hasText: "open again" }).waitFor();
  check((await openFlags()).length === 6, "Undo opens it again");
  await list.getByRole("button", { name: "Dismiss 2 over 14 days old" }).click();
  await list.locator(".adm__said", { hasText: "Dismissed 2 flags over 14 days old." }).waitFor();
  const left = await openFlags();
  check(left.length === 4 && left.every((f) => f.lastAt > now - 14 * DAY), "only the ones over 14 days old were dismissed");
  await list.locator(".adm__said").getByRole("button", { name: "Undo" }).click();
  await list.locator(".adm__said", { hasText: "open again" }).waitFor();
  await detail.getByRole("button", { name: "Dismiss all 3" }).click();
  await name(NAMES.b);
  check((await hash()) === "#flags" && (await openFlags()).every((f) => f.playerKey !== KEY("a")), "Dismiss all closes one player's flags and goes on to the next player");

  // A warning closes the flags shown for that player, and no one else's even if asked to.
  const theirs = (await openFlags()).find((f) => f.playerKey === KEY("c"));
  await detail.getByRole("button", { name: "Warn…" }).click();
  await detail.locator("form textarea").fill("Only a check");
  await detail.getByRole("button", { name: "Send the warning" }).click();
  await list.locator(".adm__said", { hasText: "Warned ppl_birch." }).waitFor();
  await name(NAMES.c);
  let v = await get("flags");
  check(v.open.length === 2 && v.closed.some((f) => f.playerKey === KEY("b") && f.action === "warn"), "a warning closes their flag as warned");
  await post("moderate", { key: KEY("b"), kind: "warn", reason: "check", flagIds: [theirs.id] });
  check((await openFlags()).some((f) => f.id === theirs.id), "an action on one player can't close another's flag");
  check((await post("flags-dismiss", { ids: ["x", 1.5] })).status === 400 && (await post("flags-dismiss", { ids: [999999999] })).status === 409, "bad or unknown flag ids are refused");

  const side = page.locator(".adm__split-side");
  await side.getByText("See who").click();
  check((await side.innerText()).includes("ppl_guest"), "a shared network lists its players");
  await side.getByText("Show them").click();
  await side.locator("li", { hasText: NAMES.a }).getByRole("button", { name: "Open again" }).first().click();
  await list.locator(".adm__flag", { hasText: NAMES.a }).waitFor();
  check(true, "a closed flag can be opened again from Closed lately");
  await list.locator(".adm__flag", { hasText: NAMES.c }).click();
  await detail.getByRole("button", { name: "New name…" }).click();
  await detail.getByRole("button", { name: "Name", exact: true }).waitFor();
  check((await hash()) === `#players/${KEY("c")}/rename`, "a reported name goes straight to the name fix");
  const stranger = await fetch(`${BASE}/api/admin/flags-dismiss`, { method: "POST", body: "{}" });
  check(stranger.status === 401 && (await fetch(`${BASE}/api/admin/player-counts`)).status === 401, "the new routes need an admin");
  await page.context().close();

  // ---------- A phone ----------
  const ph = await open("/admin#players", 375, { storageState: auth, hasTouch: true });
  await ph.locator(".admin__player").first().waitFor();
  check((await ph.locator(".adm__split-detail").count()) === 0, "a phone starts with just the list");
  await ph.getByRole("button", { name: "Newest" }).tap();
  await ph.locator("tbody tr").nth(12).waitFor();
  await ph.locator("tbody tr").nth(12).scrollIntoViewIfNeeded();
  const y = await ph.evaluate(() => scrollY);
  await ph.locator("tbody tr").nth(12).locator("td:visible").first().tap();
  await ph.locator("#pl-name").waitFor();
  check((await ph.evaluate(() => scrollY)) === 0 && (await ph.locator(".adm__table-card").count()) === 0, "tapping a row shows that player, from the top");
  await ph.getByRole("button", { name: "Back to the list" }).tap();
  await ph.locator("tbody tr").nth(12).waitFor();
  check(y > 200 && Math.abs((await ph.evaluate(() => scrollY)) - y) < 3, `and back is where the list was (${y})`);
  await ph.context().close();

  // ---------- Text sizes, contrast and widths, with flags on the page ----------
  const bad = [];
  const look = async ([width, colorScheme]) => {
    const p = await open("/admin#flags", width, { colorScheme, storageState: auth });
    for (const h of ["flags", `flags/${encodeURIComponent(KEY("c"))}`, "players", ...["", "/moderation", "/saves", "/messages", "/notes"].map((t) => `players/${encodeURIComponent(KEY("c"))}${t}`)]) {
      await p.evaluate((x) => (location.hash = x), h);
      await p.waitForTimeout(800);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const out = await p.evaluate(MEASURE);
      const small = await p.evaluate(() => [...document.querySelectorAll(".adm__split button, .adm__split a")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.slice(0, 30)));
      if (over > 0 || out.bad.length || out.low.length || (width < 500 && small.length)) bad.push(`${h} at ${width} ${colorScheme}: ${JSON.stringify([over, ...out.bad, ...out.low, ...small].slice(0, 5))}`);
    }
    await p.context().close();
  };
  await Promise.all([[320, "dark"], [375, "light"], [1300, "light"]].map(look));
  check(bad.length === 0, `text sizes, contrast, tap sizes and no sideways scroll${bad.length ? `:\n${bad.join("\n")}` : ""}`);
  check(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
} catch (err) {
  if (process.env.SHOT) await browser.contexts()[0].pages()[0].screenshot({ path: process.env.SHOT });
  check(false, `stopped: ${err.message.split("\n").slice(0, 3).join(" ")}${errors.length ? ` (page errors: ${errors.slice(0, 2).join(" | ")})` : ""}`);
} finally {
  await browser.close();
  sql([...wipe, `UPDATE flags SET status = 'open' WHERE status = 'aside'`].join("; "));
}
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
