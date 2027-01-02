// Phase F2 (docs/plan.md "F2"): the THRUST input fix, checked in headless Edge on the local game.
// A held Enter or Space on the focused THRUST button is one tap (the browser's key repeat does nothing); fast taps
// with the mouse and with keys never show more than MAX_TAPS_PER_S a second (window.__oscTaps, src/game/tapRate.ts),
// and the tap batches sent to the server never carry more. From P1b (decision 77) a real press past 15 a second still
// gets THRUST's effects (up to 25 a second), never a held key's repeats. Run check-fairplay.mjs and check-fairplay-flags.mjs too.
// Needs `npm run dev` running.   node scripts/check-f2.mjs [http://localhost:5173]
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

const prof = mkdtempSync(join(tmpdir(), "osc-f2-"));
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
const MAX = 15; // shared/mission.ts MAX_TAPS_PER_S
const FX = 25; // src/game/tapRate.ts MAX_EFFECT_PRESSES_PER_S (P1b)

await cdp("Page.enable");
await cdp("Runtime.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
// Record every tap batch the game sends (t: "taps"), with when it went.
await cdp("Page.addScriptToEvaluateOnNewDocument", {
  source: `window.__batches = []; const s = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { try { const m = JSON.parse(d); if (m.t === "taps") window.__batches.push({ n: m.n, at: performance.now() }); } catch {} return s.call(this, d); };`,
});
await cdp("Page.navigate", { url: base + "/play" + LOOK });
await cdp("Page.bringToFront");
await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
await wait(3500);
check((await js("typeof window.__oscTaps")) === "object", "the page has THRUST's tap counter");

await js("document.getElementById('thrust')?.scrollIntoView({ block: 'center' })");
await wait(300);
const t = await js(`(() => { const r = document.querySelector("[data-thrust]")?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`);
check(!!t, "THRUST is on /play");
const click = async () => {
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: t[0], y: t[1], button: "left", clickCount: 1 });
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: t[0], y: t[1], button: "left", clickCount: 1 });
};
const KEYS = {
  Enter: { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" },
  Space: { key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " },
};
const down = (k, autoRepeat = false) => cdp("Input.dispatchKeyEvent", { type: "keyDown", ...KEYS[k], unmodifiedText: KEYS[k].text, autoRepeat });
const up = (k) => cdp("Input.dispatchKeyEvent", { type: "keyUp", key: KEYS[k].key, code: KEYS[k].code, windowsVirtualKeyCode: KEYS[k].windowsVirtualKeyCode });
const taps = () => js("window.__oscTaps.taps");

// 1. A click leaves THRUST focused (as in the tester's video) and counts once.
let n0 = await taps();
await click();
await wait(1100);
check((await taps()) - n0 === 1, "a mouse click is one tap");
check((await js("document.activeElement?.hasAttribute('data-thrust')")) === true, "THRUST keeps focus after the click");

// 2. Holding Enter, then Space, for 10 seconds each (the key repeat at ~30 a second): one tap each.
for (const k of ["Enter", "Space"]) {
  await wait(1100);
  n0 = await taps();
  const r0 = await js("window.__oscTaps.refused");
  const e0 = await js("window.__oscTaps.effects");
  await down(k);
  const end = Date.now() + 10_000;
  let repeats = 0;
  while (Date.now() < end) {
    await down(k, true);
    repeats++;
    await wait(33);
  }
  await up(k);
  await wait(300);
  check((await taps()) - n0 === 1, `holding ${k} for 10 s (${repeats} repeats) is one tap (got ${(await taps()) - n0})`);
  check((await js("window.__oscTaps.refused")) === r0, `and the repeats don't even reach the limit`);
  check((await js("window.__oscTaps.effects")) - e0 === 1, `and get THRUST's effects once, not per repeat (P1b)`);
}

// The most taps (or effect presses) in any one second, from the times since `from`.
const worstSecond = async (from, list = "times") => {
  const times = (await js(`window.__oscTaps.${list}`)).filter((x) => x >= from);
  let worst = 0;
  for (let i = 0, j = 0; i < times.length; i++) {
    while (times[i] - times[j] >= 1000) j++;
    worst = Math.max(worst, i - j + 1);
  }
  return worst;
};

// 3. Very fast mouse clicks: never more than 15 a second on screen.
await wait(1100);
let from = await js("performance.now()");
n0 = await taps();
let r0 = await js("window.__oscTaps.refused");
let s0 = Date.now();
for (let i = 0; i < 150; i++) await click();
let ms = Date.now() - s0;
let shown = (await taps()) - n0;
let worst = await worstSecond(from);
check(worst <= MAX, `150 clicks in ${ms} ms: at most ${MAX} in any second on screen (worst ${worst}, ${shown} shown)`);
check(ms > 3000 || (await js("window.__oscTaps.refused")) > r0, "the clicks over the limit were refused");
const fxWorst = await worstSecond(from, "effectTimes");
check(fxWorst > MAX && fxWorst <= FX, `P1b: those clicks still showed THRUST's effects past ${MAX} a second, never over ${FX} (worst ${fxWorst})`);
check((await js("document.querySelectorAll('.thrust__popup:not(.thrust__popup--level), .lift__pop').length")) <= (LOOK ? 8 : 6), "and only counted taps made a \"+km\"");

// 4. Very fast key taps (Enter, each released): the same limit.
await wait(1100);
from = await js("performance.now()");
n0 = await taps();
s0 = Date.now();
for (let i = 0; i < 150; i++) {
  await down("Enter");
  await up("Enter");
}
ms = Date.now() - s0;
worst = await worstSecond(from);
check(worst <= MAX, `150 Enter taps in ${ms} ms: at most ${MAX} in any second (worst ${worst}, ${(await taps()) - n0} shown)`);
check((await taps()) - n0 >= Math.min(150, Math.floor(ms / 1000) * MAX) * 0.8 || ms < 1000, "fast key taps still count up to the limit (keybinds allowed)");

// 5. The batches sent to the server: never more than 15 taps a second either.
await wait(2500);
const batches = await js("window.__batches");
let bad = 0;
for (let i = 1; i < batches.length; i++) {
  const sec = (batches[i].at - batches[i - 1].at) / 1000;
  if (batches[i].n > Math.ceil(sec * MAX) + MAX) bad++;
}
const total = batches.reduce((a, b) => a + b.n, 0);
check(batches.length > 0, `the game sent ${batches.length} tap batches (${total} taps)`);
check(bad === 0, "no batch carries more than 15 taps a second");
check(total === (await taps()), `every tap on screen went to the server, and no more (${total} sent, ${await taps()} shown)`);

check(errors.length === 0, `no errors in the page${errors.length ? ": " + errors[0].split(String.fromCharCode(10))[0] : ""}`);

ws.close();
edge.kill();
await wait(500);
try {
  rmSync(prof, { recursive: true, force: true });
} catch {}
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
