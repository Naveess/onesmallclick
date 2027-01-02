// Liftoff (docs/plan.md "LO"), stage 1: the new Mission page behind ?look=liftoff, in headless Chromium or Edge, against
// the local dev server.   npm run dev, then: node scripts/check-liftoff.mjs [url]   (ADMIN_KEY in .dev.vars; EDGE=<path>)
// The usual page is untouched without it; the turbine fits and stays clear of the words, the Shop and the dock at every
// size; a thumb counts once, as it lands; the cap stays down while it's held and springs past its rest; at most 15 taps a
// second count; the streak's km add up; it greys out in maintenance; nothing is drawn off screen or, with reduced motion,
// at rest; and a picture takes under 12 ms on a CPU four times slower. The key rules, the sound, text and contrast are
// in check-f2, check-sound and check-visibility, run with LOOK=liftoff.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const BASE = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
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
const admin = async (action, body) => (await fetch(`${BASE}/api/admin/${action}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` }, body: JSON.stringify(body) })).status;
const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});
const open = async (w, h, query = "?look=liftoff", more = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900, ...more });
  const page = await ctx.newPage();
  page.errors = [];
  page.files = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("request", (r) => page.files.push(r.url()));
  await page.goto(`${BASE}/play${query}`);
  await page.waitForSelector(query ? ".lift__button" : ".thrust__button", { timeout: 20000 });
  await page.waitForTimeout(1300);
  return page;
};
const lift = (page) => page.evaluate(() => ({ ...window.__oscLift, drawMs: undefined, taps: window.__oscTaps.taps, effects: window.__oscTaps.effects }));
const middle = (page) =>
  page.evaluate(() => {
    const r = document.querySelector("[data-thrust]").getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });

// ---- Without it, nothing changes.
{
  const p = await open(390, 844, "");
  check((await p.locator(".lift").count()) === 0 && !p.files.some((f) => /Liftoff/.test(f)), "without ?look=liftoff: the usual page, and Liftoff's file isn't even loaded");
  await p.context().close();
}

// ---- Every size.
const sizes = [
  [360, 740],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1000, 700],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
];
for (let i = 0; i < sizes.length; i += 3) {
  await Promise.all(
    sizes.slice(i, i + 3).map(async ([w, h]) => {
      const p = await open(w, h);
      const r = await p.evaluate(() => {
        const box = (s) => document.querySelector(s)?.getBoundingClientRect();
        const b = box("[data-thrust]");
        const stage = box(".lift");
        const words = [...document.querySelectorAll(".lift__words .hero > *, .lift__words > :not(.hero)")].map((e) => e.getBoundingClientRect());
        const x = b.left + b.width / 2;
        const y = b.top + b.height / 2;
        // A box touches the wheel if its nearest point is inside the circle.
        const hits = (q) => q && Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)) < b.width / 2;
        const dock = document.querySelector(".dock");
        const floor = dock && getComputedStyle(dock).position === "fixed" ? dock.getBoundingClientRect().top : innerHeight - (box(".tabbar")?.height ?? 0);
        const c = document.querySelector(".lift__canvas");
        return {
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          full: Math.round(stage.width) === document.documentElement.clientWidth && Math.round(stage.left) === 0,
          size: Math.round(b.width),
          clear: Math.round(floor - b.bottom),
          words: words.some(hits),
          shop: hits(box(".lift-row__shop")),
          top: document.elementFromPoint(x, y)?.closest("[data-thrust]") !== null,
          art: c.getBoundingClientRect().width / c.width,
        };
      });
      check(
        r.sideways <= 0 && r.full && r.size >= 170 && r.clear >= 0 && !r.words && !r.shop && r.top && Number.isInteger(r.art) && p.errors.length === 0,
        `${w} × ${h}: edge to edge, no sideways scroll, the wheel (${r.size}px) whole and ${r.clear}px clear of what's under it, off the words and the Shop, pixels at ${r.art}×${p.errors.length ? " · " + p.errors[0] : ""}`,
      );
      await p.context().close();
    }),
  );
}

// ---- The ground: each world's lights and craters, and the slipstream's walls, are made and painted.
for (const [world, km] of [
  ["Mars", 300_000_000],
  ["Earth", 30_000_000],
]) {
  await admin("distance", { km });
  const normal = await open(390, 844);
  const calm = await open(390, 844, "?look=liftoff", { reducedMotion: "reduce" });
  for (const [what, p] of [
    ["moving", normal],
    ["still", calm],
  ]) {
    await p.waitForFunction(() => window.__oscLift.ground, null, { timeout: 6000 }).catch(() => {});
    await p.waitForTimeout(300);
    // Earth's city lights are the only orange down there; Mars's craters are too dark to measure, so there it's the flag.
    const lights = await p.evaluate(() => {
      const c = document.querySelector(".lift__canvas");
      const d = c.getContext("2d").getImageData(0, c.height - 70, c.width, 70).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i + 2] < 140) n++;
      return n;
    });
    check((await lift(p)).ground && (world === "Mars" || lights > 40), `${world}'s ground is made and painted, ${what}${world === "Earth" ? ` (${lights} pixels of city lights)` : ""}`);
  }
  await normal.context().close();
  await calm.context().close();
}

// ---- A thumb.
{
  const p = await open(390, 844);
  const cdp = await p.context().newCDPSession(p);
  const [x, y] = await middle(p);
  const touch = (type, at = [x, y]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: at[0], y: at[1] }] });
  const t0 = (await lift(p)).taps;
  await touch("touchStart");
  await p.waitForTimeout(220);
  let s = await lift(p);
  check(s.taps === t0 + 1, "a thumb counts as it lands, before it lifts");
  check(s.press === 1, `the cap stays down while it's held (${s.press})`);
  await p.evaluate(() => {
    window.low = 0;
    const t = setInterval(() => (window.low = Math.min(window.low, window.__oscLift.press)), 8);
    setTimeout(() => clearInterval(t), 1200);
  });
  await touch("touchEnd");
  await p.waitForTimeout(1300);
  s = await lift(p);
  check(s.taps === t0 + 1, "and lifting it isn't a second tap");
  const low = await p.evaluate(() => window.low);
  check(low < -0.05 && s.rest, `it springs past its rest (${low.toFixed(2)}) and settles`);

  // A drag that starts on the wheel is a tap, not a scroll; beside it, it scrolls.
  check(
    (await p.evaluate(() => [getComputedStyle(document.querySelector("[data-thrust]")).touchAction, getComputedStyle(document.querySelector(".lift")).touchAction].join())) === "none,auto",
    "only the wheel itself keeps a drag from scrolling",
  );

  // Two thumbs, as fast as they go.
  const before = await lift(p);
  await p.evaluate(async () => {
    const b = document.querySelector("[data-thrust]");
    const q = b.getBoundingClientRect();
    for (let i = 0; i < 24; i++) {
      const o = { bubbles: true, pointerType: "touch", pointerId: 10 + (i % 2), clientX: q.left + q.width * (i % 2 ? 0.65 : 0.35), clientY: q.top + q.height / 2 };
      b.dispatchEvent(new PointerEvent("pointerdown", o));
      window.dispatchEvent(new PointerEvent("pointerup", o));
      await new Promise((r) => setTimeout(r, 30));
    }
  });
  const after = await lift(p);
  check(after.taps - before.taps <= 15 && after.taps - before.taps >= 12, `24 presses in under a second: ${after.taps - before.taps} count (15 at most)`);
  const sum = await p.evaluate(() => {
    const perTap = Number(document.querySelector(".dock .home__rates .num").textContent.replace(/[^\d.]/g, ""));
    return [Number(document.querySelector(".lift__run")?.textContent.replace(/[^\d.]/g, "")), perTap];
  });
  check(Math.abs(sum[0] - (after.taps - before.taps) * sum[1]) < 1, `the streak's total is what counted (${sum[0]} km = ${after.taps - before.taps} × ${sum[1]})`);
  check((await p.locator(".lift__hint").textContent()).includes("×"), "the streak shows on the cap");
  await p.waitForTimeout(900);
  check((await p.locator(".lift__run").count()) === 0 && (await p.locator(".lift__hint").textContent()) === "tap to push", "and clears when it ends");

  // Miles.
  await p.click(".lift .units__btn:not(.units__btn--on)");
  check(/ mi$/.test(await p.locator(".lift .hero__num").textContent()), "KM | MI works on it");

  // Off screen it stops; the daily job brings it back, with the keyboard on THRUST.
  await p.evaluate(() => window.scrollTo(0, 1800));
  await p.waitForTimeout(400);
  const f0 = (await lift(p)).frames;
  await p.waitForTimeout(700);
  check((await lift(p)).frames === f0, "scrolled away, nothing is drawn");
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(500);
  check((await lift(p)).frames > f0, "back in view, it flies again");
  check(p.errors.length === 0, `no errors${p.errors.length ? ": " + p.errors[0] : ""}`);

  // A new size repaints in the same step: never a black blink.
  const blank = await p.evaluate(async () => {
    const c = document.querySelector(".lift__canvas");
    const dark = () =>
      c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height)
        .data.every((v, i) => i % 4 === 3 || v === 0);
    const was = c.height;
    let black = 0;
    document.querySelector(".lift__words").style.paddingBottom = "24px"; // the words grow
    document.querySelector(".lift").style.height = "540px";
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
      if (dark()) black++;
    }
    document.querySelector(".lift__words").style.paddingBottom = document.querySelector(".lift").style.height = "";
    return [c.height !== was, black];
  });
  check(blank[0] && blank[1] === 0, `a new size never blinks black (${blank[1]} of 20 frames)`);

  // It's kept for the tab.
  await p.goto(`${BASE}/play`);
  await p.waitForSelector(".lift__button");
  check(true, "a reload without the address keeps it, in this tab");
  await p.goto(`${BASE}/play?look=classic`);
  await p.waitForSelector(".thrust__button");
  await p.waitForTimeout(800);
  check((await p.locator(".lift").count()) === 0, "?look=classic goes back");
  await p.context().close();
}

// ---- Reduced motion, and speed.
await Promise.all([
  (async () => {
    const p = await open(390, 844, "?look=liftoff", { reducedMotion: "reduce" });
    await p.waitForTimeout(600);
    const a = await lift(p);
    await p.waitForTimeout(900);
    const b = await lift(p);
    check(a.frames === b.frames && a.frames > 0, "reduced motion: one still picture at rest");
    await p.mouse.click(...(await middle(p)));
    await p.waitForTimeout(150);
    check((await lift(p)).frames > b.frames && (await p.locator(".lift__run").count()) === 0, "and a new one when you tap");
    await p.context().close();
  })(),
  (async () => {
    const p = await open(390, 844);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const once = () =>
      p.evaluate(async () => {
        const b = document.querySelector("[data-thrust]");
        const q = b.getBoundingClientRect();
        const o = { bubbles: true, pointerType: "mouse", button: 0, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 };
        for (let i = 0; i < 45; i++) {
          if (i === 15) window.__oscLift.drawMs.length = 0;
          b.dispatchEvent(new PointerEvent("pointerdown", o));
          window.dispatchEvent(new PointerEvent("pointerup", o));
          await new Promise((r) => setTimeout(r, 80));
        }
        const a = [...window.__oscLift.drawMs].sort((x, y) => x - y);
        return a[a.length >> 1];
      });
    // Another program on the computer only ever adds time, so a slow go gets two more tries.
    let ms = await once();
    for (let i = 0; i < 2 && ms > 12; i++) ms = Math.min(ms, await once());
    check(ms <= 12, `flat out on a CPU four times slower: ${ms.toFixed(1)} ms a picture (12 at most)`);
    await p.context().close();
  })(),
]);

// ---- Maintenance.
{
  const p = await open(390, 844);
  try {
    await admin("maintenance", { on: true, message: "check-liftoff", reason: "check-liftoff" });
    await p.waitForSelector(".lift__button--frozen", { timeout: 8000 });
    const r = await p.evaluate(() => {
      const b = document.querySelector("[data-thrust]");
      return [b.disabled, b.getAttribute("aria-label"), document.querySelector(".lift__hint").textContent];
    });
    check(r.join() === "true,Thrust, paused,paused", "maintenance: grey, and says it's paused");
    const t = (await lift(p)).taps;
    await p.mouse.click(...(await middle(p)));
    check((await lift(p)).taps === t, "and a press does nothing");
    if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  } finally {
    await admin("maintenance", { on: false, reason: "check-liftoff" });
  }
  await p.waitForSelector(".lift__button:not(.lift__button--frozen)", { timeout: 8000 });
  check(true, "and it's back when it ends");
  await p.context().close();
}

await browser.close();
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
