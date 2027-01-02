// Phase P1d (docs/plan.md "P1d", decision 79): the crew pulse, checked with two players in two headless Edges.
// Player B's taps make player A's distance counter pulse (and "+N crew" show where it fits); A's own taps never
// pulse A's counter; pulses never come closer than a second; nothing pulses while nobody taps; with reduced motion
// the pulse is the calm one. Reads window.__oscPulses (src/game/store.ts).
// Needs `npm run dev` running.   node scripts/check-p1d.mjs [http://localhost:5173]
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// LOOK=liftoff runs it on the new Mission page (docs/plan.md "LO").
const LOOK = process.env.LOOK ? `?look=${process.env.LOOK}` : "";
const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** One player: its own Edge and profile, so its own device. */
async function player(name, { reducedMotion = false } = {}) {
  const prof = mkdtempSync(join(tmpdir(), `osc-p1d-${name}-`));
  const port = 9400 + Math.floor(Math.random() * 500);
  const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--window-size=390,844", "about:blank"]);
  let targets;
  for (let i = 0; i < 60 && !targets?.some((t) => t.type === "page"); i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    } catch {}
    await wait(300);
  }
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (pending.has(m.id)) {
      pending.get(m.id)(m.result ?? m.error);
      pending.delete(m.id);
    }
  };
  const cdp = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const js = async (expression) => (await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  if (reducedMotion) await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await cdp("Page.navigate", { url: base + "/play" + LOOK });
  await cdp("Page.bringToFront");
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  await wait(2000);
  for (let i = 0; i < 50 && !(await js("!!document.querySelector('[data-thrust]') && !!window.__oscPulses")); i++) await wait(300);
  await wait(1000);
  await js("document.getElementById('thrust')?.scrollIntoView({ block: 'center' })");
  await wait(300);
  const t = await js(`(() => { const r = document.querySelector("[data-thrust]")?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`);
  const click = async () => {
    await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: t[0], y: t[1], button: "left", clickCount: 1 });
    await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: t[0], y: t[1], button: "left", clickCount: 1 });
  };
  /** Taps THRUST about 8 times a second for `ms`. */
  const tapFor = async (ms) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      await click();
      await wait(120);
    }
  };
  const pulses = async () => (await js("JSON.stringify(window.__oscPulses ?? null)")) ?? "null";
  const close = () => {
    edge.kill();
    setTimeout(() => {
      try {
        rmSync(prof, { recursive: true, force: true });
      } catch {}
    }, 1500);
  };
  return { cdp, js, t, tapFor, pulses: async () => JSON.parse(await pulses()), errors, close };
}

const a = await player("a", { reducedMotion: false });
const b = await player("b", { reducedMotion: true });
check(!!a.t && !!b.t, "both players have THRUST on /play");
check(Array.isArray(await a.pulses()), "the page has the pulse log (window.__oscPulses)");

// 1. Nobody taps: nothing pulses (coasting and rounding never look like the crew).
await wait(1500);
let a0 = (await a.pulses()).length;
let b0 = (await b.pulses()).length;
await wait(6000);
check((await a.pulses()).length === a0 && (await b.pulses()).length === b0, "6 s with nobody tapping: no pulses on either screen");

// 2. B taps: A's counter pulses, at most once a second, with "+N crew" where it fits; B's own counter doesn't.
a0 = (await a.pulses()).length;
b0 = (await b.pulses()).length;
// Watch A's screen for the pulse classes while B taps.
await a.js(`window.__seen = { num: 0, tag: 0, tagRects: [] }; window.__watch = setInterval(() => {
  if (document.querySelector(".hero__num--pulse")) window.__seen.num++;
  const tag = document.querySelector(".hero__crew-tag--on");
  if (tag) { window.__seen.tag++; const h = document.querySelector(".hero").getBoundingClientRect(); const r = tag.getBoundingClientRect();
    const els = [...document.querySelectorAll(".hero__top > *, .hero__num, .hero__crew, .hero__arrive")];
    // Text boxes, not their blocks: the number's <p> is as wide as the hero, its digits aren't.
    const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(); const b = e.getBoundingClientRect(); return { left: t.left, right: t.right, top: b.top, bottom: b.bottom }; };
    const hits = els.filter((e) => { const o = box(e); return r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top; }).map((e) => e.className).join(" ");
    window.__seen.tagRects.push({ inside: r.left >= h.left - 0.5 && r.right <= h.right + 0.5, hits, text: tag.textContent }); }
}, 50);`);
await b.tapFor(7000);
await wait(2500);
await a.js("clearInterval(window.__watch)");
const aP = (await a.pulses()).slice(a0);
const bP = (await b.pulses()).slice(b0);
check(aP.length >= 3, `B tapped for 7 s: A's counter pulsed (${aP.length} times)`);
const gaps = aP.slice(1).map((p, i) => p.at - aP[i].at);
check(gaps.every((g) => g >= 990), `never more than once a second (closest ${gaps.length ? Math.round(Math.min(...gaps)) : "-"} ms)`);
check(aP.every((p) => p.km >= 1), `each pulse carries the crew's km (${aP.map((p) => Math.round(p.km)).join(", ")})`);
check(bP.length === 0, `B's own taps never pulse B's counter (${bP.length})`);
const seen = await a.js("window.__seen");
check(seen.num > 0, "A saw the number flash");
check(seen.tag > 0, `A saw "+N crew" (${seen.tagRects[0]?.text ?? "none"})`);
const bad = seen.tagRects.find((r) => !r.inside || r.hits);
check(!bad, `"+N crew" stays inside the hero and on top of nothing${bad ? ` (${JSON.stringify(bad)})` : ""}`);

// 3. A taps: B pulses (with the calm, reduced-motion pulse), A doesn't.
a0 = (await a.pulses()).length;
b0 = (await b.pulses()).length;
await b.js(`window.__anim = []; window.__watch = setInterval(() => { const n = document.querySelector(".hero__num--pulse"); if (n) { const s = getComputedStyle(n); window.__anim.push(s.animationName + " " + s.color); } }, 50);`);
await a.tapFor(5000);
await wait(2500);
await b.js("clearInterval(window.__watch)");
check((await a.pulses()).length === a0, "A's own taps never pulse A's counter");
check((await b.pulses()).length - b0 >= 2, `A tapped: B's counter pulsed (${(await b.pulses()).length - b0} times)`);
const anims = [...new Set(await b.js("window.__anim"))];
const blue = await b.js(`(() => { const e = document.createElement("span"); e.style.color = "var(--text-blue)"; document.querySelector(".hero__num").parentElement.append(e); const c = getComputedStyle(e).color; e.remove(); return c; })()`);
check(anims.length > 0 && anims.every((n) => n === `none ${blue}`), `with reduced motion the pulse is one colour change, no animation (${anims.join(", ") || "none seen"})`);

// 4. Quiet again: no pulses.
await wait(1500);
a0 = (await a.pulses()).length;
b0 = (await b.pulses()).length;
await wait(5000);
check((await a.pulses()).length === a0 && (await b.pulses()).length === b0, "quiet again: no pulses");

// Optional: SHOT=<file.png> saves A's hero with a real "+N crew" on it, for a look.
if (process.env.SHOT) {
  await a.js("scrollTo(0, 0)");
  const tapping = b.tapFor(6000);
  for (let i = 0; i < 600; i++) {
    if (await a.js(`!!document.querySelector(".hero__crew-tag--on")`)) {
      const r = await a.js(`(() => { const b = document.querySelector(".hero").getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
      const shot = await a.cdp("Page.captureScreenshot", { format: "png", clip: { x: r[0] - 8, y: r[1] - 8, width: r[2] + 16, height: r[3] + 16, scale: 2 } });
      (await import("node:fs")).writeFileSync(process.env.SHOT, Buffer.from(shot.data, "base64"));
      break;
    }
    await wait(10);
  }
  await tapping;
}

check(a.errors.length === 0 && b.errors.length === 0, `no errors in either page${a.errors.concat(b.errors).length ? ": " + a.errors.concat(b.errors).join(" | ") : ""}`);
a.close();
b.close();
console.log(failures ? `\n${failures} failed` : "\nAll passed");
setTimeout(() => process.exit(failures ? 1 : 0), 2000);
