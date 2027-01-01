// Prompt 389: the Upgrades page (/upgrades, the hangar), in headless Chromium or Edge, against the local dev server.
//   npm run dev, then: node scripts/check-upgrades.mjs [url]      (needs ADMIN_KEY in .dev.vars; EDGE=<browser path>)
// A new guest: an empty hangar, "N taps to go" and no buying on credit; then, with km from the admin test control,
// buying (the credits, the level, the next price, the hangar's count), the promised effect against the real one, the
// handover (hidden until it's unlocked, two taps, patches), km and miles, and every way in: the tab, the dock, the Shop.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const BASE = process.argv[2] ?? "http://localhost:5173";
const KEY = readFileSync(new URL("../.dev.vars", import.meta.url), "utf8").match(/^ADMIN_KEY="?([^"\n]+)/m)?.[1];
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
const num = (s) => Number(String(s).replace(/[^\d.]/g, ""));
const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});
const open = async (path, viewport, store = {}) => {
  const ctx = await browser.newContext({ viewport, hasTouch: viewport.width < 900 });
  // The line to the probe, so a check can cut it.
  const line = { cut: false, ws: [] };
  await ctx.routeWebSocket(/\/api\//, (ws) => {
    if (line.cut) return ws.close();
    ws.connectToServer();
    line.ws.push(ws);
  });
  await ctx.addInitScript((s) => Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)), store);
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.errors = [];
  page.cut = () => {
    line.cut = true;
    for (const ws of line.ws) void ws.close();
  };
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.goto(BASE + path);
  await page.waitForFunction(() => document.querySelector(".gear, .dock, .shop") !== null);
  await page.waitForTimeout(1200);
  return page;
};
const give = (page, km) =>
  page.evaluate(
    async ([key, km]) =>
      (await fetch("/api/admin/give", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: JSON.stringify({ km }) })).status,
    [KEY, km],
  );
const card = (page, i) => page.locator(".gear").nth(i);
const read = (page, i) =>
  card(page, i).evaluate((el) => ({
    lit: el.classList.contains("is-lit"),
    price: el.querySelector(".gear__buy .num").textContent,
    small: el.querySelector(".gear__buy small")?.textContent ?? null,
    label: el.querySelector(".gear__buy").getAttribute("aria-label"),
    level: el.querySelector(".gear__count")?.textContent ?? "0",
    to: el.querySelector(".gear__change strong").textContent,
  }));
const credits = async (page) => num(await page.textContent(".hangar__credits .num"));
const buy = async (page, i) => {
  const was = (await read(page, i)).label;
  await card(page, i).locator("button").click();
  await page.waitForFunction(([i, was]) => document.querySelectorAll(".gear__buy")[i].getAttribute("aria-label") !== was, [i, was]);
};

const phone = async () => {
  const page = await open("/upgrades", { width: 390, height: 844 });
  check((await page.locator(".gear").count()) === 5 && (await page.locator(".hangar__gear").count()) === 0, "a new player: five cards and an empty hangar");
  check((await page.getAttribute(".tabbar__item[href^='/upgrades']", "aria-current")) === "page", "the Upgrades tab is the current page");
  let c = await read(page, 0);
  check(!c.lit && c.price === "150 cr" && c.small === "38 taps to go", `Cold-gas jets: ${c.price}, ${c.small}`);
  await card(page, 0).locator("button").click({ force: true });
  await page.waitForTimeout(500);
  check((await read(page, 0)).level === "0" && (await credits(page)) === 0, "pressing one you can't afford buys nothing");
  check((await page.locator(".shift__go").count()) === 0, "no handover button before it's unlocked");

  check((await give(page, 1000)) === 200, "1,000 km from the test control");
  await page.waitForFunction(() => document.querySelectorAll(".gear.is-lit").length === 3);
  check(true, "1,000 credits light the three you can afford");
  const promised = (await read(page, 0)).to;
  await buy(page, 0);
  c = await read(page, 0);
  check(c.level === "1" && c.price === "233 cr", `one Cold-gas jet owned, the next is ${c.price}`);
  check((await credits(page)) >= 850 && (await credits(page)) < 860, "150 credits spent");
  check((await page.textContent(".upg__group .num")) === promised, `it pushes the promised ${promised}`);
  check((await page.locator(".hangar__gear").count()) === 1 && (await page.textContent(".hangar__count")) === "1", "it's standing in the hangar");
  await page.waitForTimeout(700);
  check((await page.locator(".hangar__gear.is-new").count()) === 0, "its hop is over");
  const tap = (await read(page, 3)).to;
  await buy(page, 3);
  check((await page.locator(".upg__group .num").nth(1).textContent()) === tap && tap === "6 km", `Steady hands: every tap is the promised ${tap}`);
  c = await read(page, 4);
  const left = Math.ceil((4000 - (await credits(page))) / 6);
  check(Math.abs(num(c.small) - left) <= 1, `Crew chant: ${c.small} (by hand: ${left})`);
  // A keyboard keeps its place when the next one is too dear.
  await card(page, 3).locator("button").focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelectorAll(".gear__count").length >= 2 && !document.querySelectorAll(".gear")[3].classList.contains("is-lit"));
  check(await page.evaluate(() => document.activeElement === document.querySelectorAll(".gear__buy")[3]), "the keyboard stays on the button after buying the last you can afford");

  await give(page, 2_000_000);
  await page.waitForSelector(".shift__go");
  check((await page.textContent(".shift__go")) === "Hand over the shift", "2,000,000 km unlock the handover");
  await page.click(".shift__go");
  check(/Tap again/.test(await page.textContent(".shift__go")) && (await read(page, 0)).level === "1", "the first tap only asks");
  await page.waitForTimeout(5200);
  check((await page.textContent(".shift__go")) === "Hand over the shift", "it stops asking after 5 seconds");
  await page.click(".shift__go");
  await page.click(".shift__go");
  await page.waitForFunction(() => !document.querySelector(".shift__go"));
  check((await page.locator(".hangar__gear").count()) === 0 && (await credits(page)) < 5, "handed over: upgrades and credits are back to zero");
  check((await page.textContent(".shift__have")) === "You have 3 patches: +30% already", await page.textContent(".shift__have"));
  check((await page.locator(".shift__patches img:not(.is-locked)").count()) === 3 && (await page.locator(".shift__patches img").count()) === 6, "three patches earned, the next three greyed out");
  check(!page.errors.length, `no errors ${page.errors}`);
};

const waysIn = async () => {
  const p = await open("/play", { width: 390, height: 844 });
  await p.click(".dock__credits");
  await p.waitForSelector(".hangar");
  check(new URL(p.url()).pathname === "/upgrades", "the dock's credits open the page");
  await p.goBack();
  await p.waitForSelector(".dock");
  const b = await p.locator(".dock__chip").first().boundingBox();
  await p.mouse.move(b.x + 20, b.y + 20);
  await p.mouse.down();
  await p.waitForSelector(".hangar");
  await p.mouse.up();
  check(true, "holding a dock chip opens the page");
  await p.click(".tabbar__item[href^='/play']");
  await p.waitForSelector(".dock");
  await p.click(".tabbar__item[href^='/upgrades']");
  await p.waitForSelector(".hangar");
  check(!p.errors.length, `the tab opens the page, no errors ${p.errors}`);
  const d = await open("/play", { width: 1440, height: 900 }, { "osc-units": "mi" });
  await d.click(".shop__more");
  await d.waitForSelector(".hangar");
  check((await d.getAttribute(".game-nav__item[href^='/upgrades']", "aria-current")) === "page", "desktop: the Shop's link opens it and the tab lights up");
  const text = await d.textContent(".upg");
  check(/mi\/s/.test(text) && /1,242,742 mi/.test(text) && !/\d km/.test(text), "miles: every number on the page follows the choice");
  // No line to the probe: nothing can be bought, and the page says why.
  await give(d, 1000);
  await d.waitForSelector(".gear.is-lit");
  d.cut();
  await d.waitForSelector(".upg__note");
  check((await d.getAttribute(".gear.is-lit .gear__buy", "aria-disabled")) === "true", "no line to the probe: the page says it's reconnecting and nothing can be bought");
};

await Promise.all([phone(), waysIn()]);
await browser.close();
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
