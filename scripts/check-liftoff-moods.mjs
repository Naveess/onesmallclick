// Liftoff (docs/plan.md "LO"), stage 2: the new Mission page in every mood of the game, in headless Chromium or Edge,
// against the local dev server. It RESETS THE LOCAL MISSION, so don't run it beside another check.
//   npm run dev, then: node scripts/check-liftoff-moods.mjs [url]   (ADMIN_KEY in .dev.vars; EDGE=<path>; SHOT=<folder>)
// Waiting (a pilot flame, and one tap wakes it), the signal's last minute, safe mode (PING in THRUST's place, and waking
// it in the same picture), the landing burn (its bar on the home, no screen to open) and orbit (the vote, and taps that
// still earn). In each: everything fits at five sizes and at the biggest text, the words read over the sky (7:1, or 4.5:1
// from 24px), it stands still with reduced motion, and a picture takes under 12 ms on a CPU four times slower.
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const admin = async (action, body = {}) => {
  const r = await fetch(`${BASE}/api/admin/${action}`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${action}: ${r.status} ${await r.text()}`);
  return r.json().catch(() => null);
};
const browser = await chromium.launch(process.env.EDGE ? { executablePath: process.env.EDGE } : {});
const errors = [];
const open = async (w, h, { text, ...more } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900, ...more });
  if (text) await ctx.addInitScript((t) => localStorage.setItem("osc-text-size", t), text);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${BASE}/play?look=liftoff&ads=off`);
  // The landing and the arrival have screens of their own first.
  for (let i = 0; i < 40 && !(await page.locator(".lift").count()); i++) {
    for (const name of ["See the arrival", "Keep flying", "Back to the mission"])
      await page
        .getByRole("button", { name, exact: true })
        .click({ timeout: 120 })
        .catch(() => {});
    await sleep(200);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => window.__oscLift?.frames > 3 && window.__oscLift.ground, null, { timeout: 15000 });
  await sleep(500);
  return page;
};
const lift = (p) => p.evaluate(() => ({ ...window.__oscLift, drawMs: undefined, taps: window.__oscTaps.taps }));
const text = (p, s) => p.evaluate((q) => document.querySelector(q)?.textContent.trim() ?? null, s);
const mood = (p, want, ms = 8000) =>
  p
    .waitForFunction((m) => window.__oscLift.mood === m, want, { timeout: ms })
    .then(
      () => true,
      () => false,
    );
const push = async (p) => {
  const b = await p.locator(".lift__button").boundingBox();
  await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
};

/** What every mood has to get right. */
async function looks(name, want) {
  const taps = want !== "safe" && want !== "idle"; // a tap would wake it
  const fit = (p) =>
    p.evaluate(() => {
      const box = (s) => document.querySelector(s)?.getBoundingClientRect();
      const b = box(".lift__button");
      const x = b.left + b.width / 2;
      const y = b.top + b.height / 2;
      const hits = (q) => q && q.width > 0 && Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)) < b.width / 2;
      const dock = document.querySelector(".dock");
      const floor = dock && getComputedStyle(dock).position === "fixed" ? dock.getBoundingClientRect().top : innerHeight - (box(".tabbar")?.height ?? 0);
      const words = [...document.querySelectorAll(".lift__words .hero > *, .lift__words .lift-say > *, .lift__words > :not(.hero, .lift-say)")].map((e) => e.getBoundingClientRect());
      const hub = box(".lift__hub");
      return {
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        size: Math.round(b.width),
        clear: Math.round(floor - b.bottom),
        words: words.some(hits),
        side: hits(box(".lift-row__shop")),
        over: Math.round(hub.width - b.width * 0.66),
        gap: Math.round(box(".lift").top - box(".game-head").bottom),
      };
    });
  const sizes = [
    [360, 740],
    [375, 667],
    [390, 844],
    [1280, 720],
    [1440, 900],
    [390, 844, "larger"],
    [375, 740, "larger"],
    [1000, 700, "larger"],
  ];
  const bad = [];
  for (let i = 0; i < sizes.length; i += 4)
    await Promise.all(
      sizes.slice(i, i + 4).map(async ([w, h, t]) => {
        const p = await open(w, h, { text: t, colorScheme: i ? "light" : "dark" });
        const r = await fit(p);
        if (r.sideways > 0 || r.size < (t ? 160 : 168) || r.clear < 0 || r.words || r.side || r.over > 4 || Math.abs(r.gap) > 1 || (await lift(p)).mood !== want)
          bad.push(`${w}×${h}${t ? " " + t : ""} ${JSON.stringify(r)}`);
        await p.context().close();
      }),
    );
  check(bad.length === 0, `${name}: fits at five sizes, and at the biggest text at three${bad.length ? "\n      " + bad.join("\n      ") : ""}`);

  {
    const p = await open(390, 844, { reducedMotion: "reduce" });
    await sleep(400);
    const a = (await lift(p)).frames;
    await sleep(1600);
    const b = (await lift(p)).frames;
    // The burn's clock and the ground move on a little; otherwise nothing is drawn.
    check(b - a <= (want === "burn" ? 2 : 0), `${name}: still with reduced motion (${b - a} pictures in 1.6 s)`);
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/calm-${want}.png` });
    await p.context().close();
  }

  // The words over the sky: the brightest 5% of what's right behind each.
  {
    const low = [];
    for (const [w, h] of [
      [390, 844],
      [1280, 720],
    ]) {
      const p = await open(w, h);
      const r = await p.evaluate(async (tap) => {
        const L = (r, g, b) => {
          const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const B = document.querySelector(".lift__button");
        const q = B.getBoundingClientRect();
        const [sky, top] = document.querySelectorAll(".lift__canvas");
        const o = sky.getBoundingClientRect();
        const k = o.width / sky.width;
        const worst = new Map();
        for (let i = 0; i < 42; i++) {
          if (tap) {
            const e = { bubbles: true, pointerType: "mouse", button: 0, clientX: q.x + q.width / 2, clientY: q.y + q.height / 2 };
            B.dispatchEvent(new PointerEvent("pointerdown", e));
            window.dispatchEvent(new PointerEvent("pointerup", e));
          }
          await new Promise((r) => setTimeout(r, 70));
          if (i % 6) continue;
          for (const el of document.querySelectorAll(".lift__words *")) {
            if (el.closest("button, .burn-bar, [aria-hidden]") || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
            const s = getComputedStyle(el);
            const a = el.getBoundingClientRect();
            if (a.width < 4) continue;
            const t = L(...s.color.match(/[\d.]+/g).map(Number));
            const l = [];
            for (const c of [sky, top]) {
              const d = c.getContext("2d").getImageData(((a.x - o.x) / k) | 0, ((a.y - o.y) / k) | 0, Math.max(1, (a.width / k) | 0), Math.max(1, (a.height / k) | 0)).data;
              for (let j = 0; j < d.length; j += 4) if (d[j + 3] > 200) l.push(L(d[j], d[j + 1], d[j + 2]));
            }
            l.sort((m, n) => m - n);
            const g = l[(l.length * 0.95) | 0];
            const size = parseFloat(s.fontSize);
            const need = size >= 24 ? 4.5 : 7;
            const ratio = (Math.max(t, g) + 0.05) / (Math.min(t, g) + 0.05);
            const key = `"${el.textContent.trim().slice(0, 22)}" ${Math.round(size)}px`;
            if (ratio < need && !(worst.get(key) < ratio)) worst.set(key, +ratio.toFixed(1));
          }
        }
        return [...worst].map((v) => v.join(" "));
      }, taps);
      low.push(...r.map((v) => `${w}: ${v}`));
      await p.context().close();
    }
    check(low.length === 0, `${name}: every word reads over the sky, flat out${low.length ? " · " + low.join(", ") : ""}`);
  }
  const p = await open(390, 844);
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const ms = await p.evaluate(async (tap) => {
    const b = document.querySelector(".lift__button");
    const q = b.getBoundingClientRect();
    const o = { bubbles: true, pointerType: "mouse", button: 0, clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 };
    for (let i = 0; i < 45; i++) {
      if (i === 15) window.__oscLift.drawMs.length = 0;
      if (tap) {
        b.dispatchEvent(new PointerEvent("pointerdown", o));
        window.dispatchEvent(new PointerEvent("pointerup", o));
      }
      await new Promise((r) => setTimeout(r, 80));
    }
    const a = [...window.__oscLift.drawMs].sort((x, y) => x - y);
    return a[a.length >> 1];
  }, taps);
  check(ms <= 12, `${name}: ${ms.toFixed(1)} ms a picture on a CPU four times slower (12 at most)`);
  await p.context().close();
}

const only = process.env.ONLY?.split(",");
const run = (name) => !only || only.includes(name);
await admin("reset");
await admin("signal", { seconds: 40 * 3600 });
await admin("distance", { km: 60e6 });

if (run("idle")) {
  await admin("clock", { hours: 9 });
  const p = await open(390, 844);
  check((await lift(p)).mood === "idle" && /waiting/.test(await text(p, ".lift__state")) && (await text(p, ".lift__hint")) === "tap to wake", "nobody's been here: the probe waits on its pilot light, and says so");
  await p.context().close();
  // (Opening the game is not a tap: it goes on waiting.)
  const q = await open(1280, 720);
  const before = await q.evaluate(() => document.querySelector(".lift__canvas"));
  await push(q);
  check((await mood(q, "fly")) && (await text(q, ".lift__state")) === null && before !== undefined, "one tap wakes it");
  await q.context().close();
  await admin("clock", { hours: 9 });
  await looks("waiting", "idle");
}

if (run("urgent")) {
  await admin("reset");
  await admin("distance", { km: 60e6 });
  const p = await open(375, 667);
  await push(p);
  await admin("signal", { seconds: 50 });
  await p.waitForSelector(".lift__state .lift__go", { timeout: 6000 }).catch(() => {});
  const r = await p.evaluate(() => {
    const g = document.querySelector(".lift__go");
    const b = document.querySelector(".lift__button").getBoundingClientRect();
    return g && [g.textContent, g.getBoundingClientRect().height, Math.round(b.top - document.querySelector(".lift__words").getBoundingClientRect().bottom)];
  });
  check(r && r[0] === "Ping now" && r[1] >= 44 && r[2] > 0, `the signal's last minute: "Ping now" is right there (${r?.[1]}px tall, ${r?.[2]}px above the wheel)`);
  await p.context().close();
}

if (run("safe")) {
  await admin("reset");
  await admin("distance", { km: 60e6 });
  await admin("signal", { seconds: 0 });
  await sleep(1500);
  await admin("clock", { hours: 3 });
  await looks("safe mode", "safe");
  const p = await open(1440, 900, { colorScheme: "light" });
  // The note and its button lie straight on dark space, in light mode too.
  const dim = await p.evaluate(
    () =>
      [...document.querySelectorAll(".lift-row__shop .safe__note, .lift-row__shop .pbtn")].filter((e) => {
        const [r, g, b] = getComputedStyle(e)
          .color.match(/[\d.]+/g)
          .map(Number);
        return r * 0.3 + g * 0.59 + b * 0.11 < 150;
      }).length,
  );
  check(dim === 0 && (await p.locator(".lift-row__shop .pbtn").count()) > 0, "light mode on desktop: the note and its button beside PING still read over space");
  const s = await p.evaluate(() => [document.querySelectorAll("[data-thrust]").length, document.querySelector(".lift__button").getAttribute("aria-label"), document.querySelector(".lift__words").innerText]);
  check(s[0] === 0 && s[1] === "Ping, wake the probe" && /Signal lost/.test(s[2]) && /HOUR/.test(s[2]), `safe mode: PING has THRUST's place, and it says what it cost (${s[2].replace(/\s+/g, " ").slice(0, 80)})`);
  const t = (await lift(p)).taps;
  await p.keyboard.press("Space");
  check((await lift(p)).taps === t, "and the space bar does nothing");
  await admin("maintenance", { on: true, message: "check", reason: "check-liftoff-moods" });
  await p.waitForSelector(".lift__button--ping.lift__button--frozen", { timeout: 8000 }).catch(() => {});
  check((await text(p, ".lift__hint")) === "paused", "safe mode in maintenance: PING is grey and says paused");
  await admin("maintenance", { on: false, reason: "check-liftoff-moods" });
  await p.waitForSelector(".lift__button--ping:not(.lift__button--frozen)", { timeout: 8000 });
  await p.evaluate(() => (document.querySelector(".lift__canvas").id = "same"));
  await push(p);
  check((await mood(p, "fly", 15000)) && (await p.locator("#same").count()) === 1 && (await p.locator("[data-thrust]").count()) === 1, "PING wakes it, in the same picture, and THRUST is back");
  await push(p);
  await sleep(200);
  check((await lift(p)).taps === t + 1, "and it works straight away");
  // The signal is lost again the same day.
  await admin("signal", { seconds: 0 });
  await mood(p, "safe");
  await sleep(300);
  check((await text(p, ".lift__hint")) === "used today" && (await p.locator(".lift__button").isDisabled()), "lost again the same day: PING says it's used today");
  await p.context().close();
}

if (run("burn")) {
  await admin("reset");
  await admin("signal", { seconds: 40 * 3600 });
  await admin("burn", { minutes: 60, target: 2000 });
  const p = await open(390, 844);
  const s = await p.evaluate(() => [document.querySelector(".lift__words").innerText, document.querySelectorAll(".burn-card").length]);
  check((await lift(p)).mood === "burn" && /landing burn/i.test(s[0]) && /00:5\d:\d\d/.test(s[0]) && s[1] === 0, "the landing burn is the home itself: its clock and bar over the same THRUST, with no screen to open");
  const km = () => p.evaluate(() => Number(document.querySelector(".lift .burn-bar").getAttribute("aria-valuenow")));
  const was = await km();
  for (let i = 0; i < 10; i++) {
    await push(p);
    await sleep(90);
  }
  await p.waitForFunction((v) => Number(document.querySelector(".lift .burn-bar").getAttribute("aria-valuenow")) >= v, was + 80, { timeout: 6000 }).catch(() => {});
  check((await km()) - was === 80, `ten taps of 4 km fill it by double (${(await km()) - was} km)`);
  check((await p.getByText("Call the crew in").count()) === 1, "and the crew can be called in from under it");
  await p.context().close();
  await looks("the landing burn", "burn");
}

if (run("orbit")) {
  await admin("reset");
  await admin("signal", { seconds: 40 * 3600 });
  await admin("burn", { minutes: 1, target: 50 });
  await admin("clock", { hours: 0.05 });
  await sleep(2500);
  const p = await open(390, 844);
  check((await lift(p)).mood === "orbit" && (await text(p, ".lift .hero__num")) === "Arrived", "arrived: it circles the planet");
  await p.locator(".lift__go").click();
  await sleep(900);
  const v = await p.evaluate(() => [document.getElementById("branch-label").getBoundingClientRect().top, innerHeight, document.activeElement?.className ?? ""]);
  check(v[0] > -400 && v[0] < v[1] && /branch__vote/.test(v[2]), "Vote now goes to the vote, with the keyboard on it");
  await p.evaluate(() => window.scrollTo(0, 0));
  await sleep(600);
  for (let i = 0; i < 5; i++) {
    await push(p);
    await sleep(90);
  }
  await p.waitForFunction(() => /\b(2[0-9])\b/.test(document.querySelector(".dock").innerText), null, { timeout: 6000 }).catch(() => {});
  check(/\b2[0-9]\b credits/.test((await p.locator(".dock").innerText()).replace(/\s+/g, " ")) && (await lift(p)).mood === "orbit", "taps still earn credits, and it stays in orbit");
  await p.context().close();
  await looks("in orbit", "orbit");
}

check(errors.length === 0, `no errors on any page${errors.length ? ": " + errors[0] : ""}`);
await admin("reset");
await browser.close();
console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
