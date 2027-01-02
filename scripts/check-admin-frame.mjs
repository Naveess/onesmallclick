// Prompt 392 (admin A, stage 1): the admin's frame, signed in, in headless Chromium or Edge, against the local dev server.
//   npm run dev, then: node scripts/check-admin-frame.mjs [url]      (needs .dev.vars as check-admin.mjs does; EDGE=<browser path>)
// The eight pages by the menu and by their addresses (reload and Back), a player's own address, the "/" search, the
// counts against the API, the live bar, the phone's Menu button, the session ending, no sideways scroll at five widths,
// and every page's text sizes and contrast in both themes (the same measure as check-visibility.mjs). Changes nothing.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const BASE = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const vars = readFileSync(`${ROOT}/.dev.vars`, "utf8");
const secret = (k) => new RegExp(`^${k}\\s*=\\s*"?([^",\\r\\n]+)`, "m").exec(vars)[1].trim();
const EMAIL = secret("ADMIN_EMAILS");
const visibility = readFileSync(`${ROOT}/scripts/check-visibility.mjs`, "utf8");
const MEASURE = new Function(`return \`${/const MEASURE = `([\s\S]*?)`;\n/.exec(visibility)[1]}\``)();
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
const PAGES = [
  ["overview", "Overview"],
  ["players", "Players"],
  ["flags", "Flags"],
  ["stats", "Stats"],
  ["messages", "Messages"],
  ["community", "Community"],
  ["game", "Game"],
  ["saves", "Save states"],
];

const sql = (q) => execSync(`npx wrangler d1 execute onesmallclick --local --command "${q}"`, { cwd: ROOT, stdio: "ignore" });
sql(`DELETE FROM network_caps WHERE kind = 'admin'; DELETE FROM login_tokens WHERE email = '${EMAIL}'`);
const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});

// ---------- Sign in, through the form ----------
const first = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await first.newPage();
page.setDefaultTimeout(10_000);
const errors = [];
const watch = (p) => p.on("pageerror", (e) => errors.push(e.message));
watch(page);
await page.goto(`${BASE}/admin`);
await page.evaluate(async (email) => {
  const post = (u, d) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).then((r) => r.json());
  await fetch("/api/session");
  const l = await post("/api/auth/email", { email, token: "XXXX.DUMMY.TOKEN.XXXX" });
  await post("/api/auth/confirm", { t: new URL(l.devLink).hash.slice(3) });
}, EMAIL);
await page.goto(`${BASE}/admin#flags`);
await page.reload();
const keyBox = page.locator('.admin input[type="password"]');
await keyBox.waitFor();
check((await page.locator(".adm").count()) === 0, "signed out: only the sign-in form, no frame");
await keyBox.fill(secret("ADMIN_KEY"));
await page.getByRole("button", { name: "Open" }).click();
const h1 = () => page.locator("h1").textContent();
await page.waitForSelector(".adm__live");
check((await h1()) === "Flags", "signing in opens the page in the address (#flags)");
const auth = await first.storageState();

// ---------- The menu, addresses and Back ----------
let ok = true;
for (const [id, name] of PAGES) {
  await page.locator(".adm__link", { hasText: name }).click();
  await page.waitForFunction((n) => document.querySelector("h1").textContent === n, name);
  const at = await page.evaluate(() => [location.hash, document.title, document.querySelector(".adm__link[aria-current]").textContent, document.querySelectorAll(".adm__link[aria-current]").length]);
  ok &&= at[0] === `#${id}` && at[1].startsWith(name) && at[2].startsWith(name) && at[3] === 1;
}
check(ok, "the menu opens all eight pages: the heading, the address, the title and the marked link agree");
await page.goBack();
await page.waitForFunction(() => document.querySelector("h1").textContent === "Game");
check(true, "Back goes to the page before");
await page.reload();
await page.waitForSelector("#admin-distance");
check((await h1()) === "Game", "a reload stays on the same page");

// ---------- Find a player ----------
const admin = (path) => page.evaluate((p) => fetch(`/api/admin/${p}`).then((r) => r.json()), path);
const newest = (await admin("search?list=newest"))[0];
await page.locator("h1").click();
await page.keyboard.press("/");
check((await page.evaluate(() => document.activeElement.getAttribute("placeholder"))) === "Find a player", '"/" jumps to the search box');
await page.keyboard.type(newest.name);
await page.keyboard.press("Enter");
await page.waitForSelector(".admin__player");
const found = await page.locator(".admin__player-name").allTextContents();
check((await h1()) === "Players" && found.every((t) => t.includes(newest.name)) && found.length > 0, "the search opens Players with the matches");
await page.locator(".admin__player").first().click();
await page.waitForSelector("#pl-name");
check((await page.evaluate(() => decodeURIComponent(location.hash))) === `#players/${newest.key}`, "a player has their own address");
await page.reload();
await page.waitForSelector("#pl-name");
check((await page.locator("#pl-name").textContent()).includes(newest.name), "and a reload keeps them open");
await page.getByRole("link", { name: "Fixes" }).click();
await page.waitForSelector("#pl-fixes");
await page.goBack();
await page.waitForFunction(() => !document.querySelector("#pl-fixes")?.offsetParent);
check((await page.evaluate(() => decodeURIComponent(location.hash))) === `#players/${newest.key}`, "a player's tab has an address too, and Back leaves it");
await page.locator(".adm__link", { hasText: "Messages" }).click();
await page.waitForLoadState("networkidle"); // the saved texts fill the box when they arrive
await page.locator(".adm__pane:not([hidden]) textarea").first().fill("a/b");
await page.locator(".adm__pane:not([hidden]) textarea").first().press("/");
check((await page.locator(".adm__pane:not([hidden]) textarea").first().inputValue()).replace("a/b", "") === "/", '"/" inside a text box is just a slash');
await page.locator(".adm__link", { hasText: "Players" }).click();
await page.waitForSelector(".adm__search");
check((await page.locator(".adm__search input").inputValue()) === "", "coming back to Players later starts with the list, not the old search");

// ---------- Counts and the live bar ----------
const flags = await admin("flags");
const people = new Set(flags.open.map((f) => f.playerKey ?? `flag ${f.id}`)).size;
const reports = (await admin("feedback")).open;
const badge = async (name) => Number((await page.locator(".adm__link", { hasText: name }).locator(".adm__count").allTextContents())[0]?.match(/\d+/)?.[0] ?? 0);
check((await badge("Flags")) === Math.min(people, 99) && (await badge("Community")) === Math.min(reports, 99), `the menu's counts match the API (${people} flagged, ${reports} reports)`);
const s = (await admin("state")).probe;
const bar = await page.locator(".adm__live").innerText();
const km = Number(/([\d,]+) of/.exec(bar)[1].replace(/,/g, ""));
check(Math.abs(km - s.distanceKm) < 2000 && bar.includes(`${Math.floor((s.goal.km / s.goal.targetKm) * 100)}%`), "the live bar's distance and crew goal match the probe");
await page.waitForTimeout(2200);
const later = Number(/([\d,]+) of/.exec(await page.locator(".adm__live").innerText())[1].replace(/,/g, ""));
check(s.pausedSince !== null || s.safeSince !== null || later > km, "the distance moves by itself");

// ---------- Losing the line, and the session ending ----------
await page.route("**/api/admin/state", (r) => r.abort());
await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
await page.waitForFunction(() => /not updating/.test(document.querySelector(".adm__live").textContent));
check(true, "no answer from the probe: the live bar says it isn't updating");
await page.unroute("**/api/admin/state");
await page.route("**/api/admin/state", (r) => r.fulfill({ status: 401, contentType: "application/json", body: '{"error":"Sign in."}' }));
await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
await page.waitForSelector("text=Your admin session has ended");
check((await page.locator(".adm").count()) === 0, "an ended session goes back to the sign-in form and says so");
await first.close();

// ---------- A phone ----------
const phone = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, storageState: auth });
const ph = await phone.newPage();
ph.setDefaultTimeout(10_000);
watch(ph);
await ph.goto(`${BASE}/admin`);
await ph.waitForSelector(".adm__live");
check(!(await ph.locator(".adm__nav").isVisible()), "on a phone the menu is folded away");
await ph.locator(".adm__menu").tap();
const short = await ph.evaluate(() => [...document.querySelectorAll(".adm__link, .adm__menu, .adm__me a, .adm__me button")].filter((e) => e.getBoundingClientRect().height < 44).length);
check((await ph.locator(".adm__menu").getAttribute("aria-expanded")) === "true" && short === 0, "Menu opens it, every row at least 44px tall");
await ph.locator(".adm__link", { hasText: "Stats" }).tap();
await ph.waitForFunction(() => document.querySelector("h1").textContent === "Stats");
check(!(await ph.locator(".adm__nav").isVisible()), "choosing a page closes it");
await phone.close();

// ---------- Every page: widths, text sizes and contrast ----------
const looks = [
  [320, "dark"],
  [375, "light"],
  [800, "dark"],
  [1100, "light"],
  [1440, "dark"],
  [1920, "light"],
];
const wide = [];
const bad = [];
const cramped = [];
const look = async ([width, theme]) => {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, storageState: auth });
  const p = await ctx.newPage();
  p.setDefaultTimeout(15_000);
  watch(p);
  await p.goto(`${BASE}/admin`);
  await p.waitForSelector(".adm__live");
  for (const id of [...PAGES.map((x) => x[0]), "messages/inbox", "messages/emails", `players/${encodeURIComponent(newest.key)}`, `players/${encodeURIComponent(newest.key)}/fixes`]) {
    await p.evaluate((h) => (location.hash = h), id);
    await p.waitForTimeout(900);
    if (id === "game" || id === "saves") {
      // With what's closed opened, and one control asking.
      const shut = p.getByRole("button", { name: "Open", exact: true });
      while (await shut.count()) await shut.first().click();
      if (id === "game") await p.getByRole("button", { name: "Set the timer" }).click();
      await p.waitForTimeout(300);
    }
    if (width === 1440 && ["players", "flags", "saves"].includes(id)) {
      const on = await p.evaluate(async () => {
        const at = (c) => document.querySelector(`.adm__split-${c}`)?.getBoundingClientRect();
        let worst = 0;
        for (let y = 0; y <= document.body.scrollHeight; y += 200) {
          scrollTo(0, y);
          await new Promise((ok) => requestAnimationFrame(ok));
          const [d, s] = [at("detail"), at("side")];
          if (d && s) worst = Math.max(worst, d.bottom - s.top);
        }
        scrollTo(0, 0);
        return worst;
      });
      if (on > 0) cramped.push(`${id} at ${width}: the picked one slides ${Math.round(on)}px over the cards below`);
    }
    const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) wide.push(`${id} at ${width}: ${over}px`);
    const live = await p.evaluate(() => new Set([...document.querySelectorAll(".adm__live > div")].filter((d) => d.offsetHeight).map((d) => d.offsetTop)).size + (document.querySelector(".adm__live").scrollWidth > document.querySelector(".adm__live").clientWidth ? 1 : 0));
    if (live !== 1) cramped.push(`${id} at ${width}`);
    const out = await p.evaluate(MEASURE);
    if (out.bad.length || out.low.length) bad.push(`${id} at ${width} ${theme}: ${JSON.stringify([...out.bad, ...out.low].slice(0, 4))}`);
    // Full width: the cards reach both edges of the page's own area.
    if (width >= 1440) {
      const gap = await p.evaluate(() => {
        const m = document.querySelector(".adm__page").getBoundingClientRect();
        const r = [...document.querySelectorAll(".adm__page .window")].map((w) => w.getBoundingClientRect());
        return Math.max(Math.min(...r.map((x) => x.left)) - m.left, m.right - Math.max(...r.map((x) => x.right)));
      });
      if (gap > 26) wide.push(`${id} at ${width}: ${Math.round(gap)}px unused at an edge`);
    }
  }
  await ctx.close();
};
await Promise.all(looks.slice(0, 3).map(look));
await Promise.all(looks.slice(3).map(look));
check(wide.length === 0, `every page, 320 to 1920: no sideways scroll, and the full width used on desktop${wide.length ? `: ${wide.join("; ")}` : ""}`);
check(cramped.length === 0, `the live bar stays on one line, and the picked one beside its list${cramped.length ? `: ${cramped.join("; ")}` : ""}`);
check(bad.length === 0, `text at least 14px (numbers alone 20px) and contrast 7:1 or 4.5:1${bad.length ? `:\n${bad.join("\n")}` : ""}`);
check(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);

await browser.close();
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
