// The campaign map's motion (prompts 361-362), checked with two players in two headless Edges.
// A: the first look flies the probe from the last stop to where it is, counting the % up; the next look doesn't.
// B: another player's taps send sparks that kick the engine; nobody tapping, nothing. D: a pick lights the way and
// locks on; a stop's dashes are left alone without one. Idle: the dashes stop and the map says so. Reduced motion:
// no flight, no kick, the way lit at once. Resets the LOCAL mission.
// Needs `npm run dev` running and ADMIN_KEY in .dev.vars.   node scripts/check-map.mjs [http://localhost:5173]
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
if (!/localhost|127\.0\.0\.1/.test(base)) throw new Error("Local only: this check resets the mission.");
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)/m.exec(readFileSync(new URL("../.dev.vars", import.meta.url), "utf8"))[1];

let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const admin = async (action, body) =>
  (
    await fetch(`${base}/api/admin/${action}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  ).json();

/** One player: its own Edge and profile, so its own device. */
async function player(path, { width = 1440, height = 900, reducedMotion = false } = {}) {
  const prof = mkdtempSync(join(tmpdir(), "osc-map-"));
  const port = 9400 + Math.floor(Math.random() * 500);
  const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", `--window-size=${width},${height}`, "about:blank"]);
  let targets;
  for (let i = 0; i < 60 && !targets?.some((t) => t.type === "page"); i++) {
    try {
      targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    } catch {}
    await wait(200);
  }
  const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    pending.get(m.id)?.(m.result ?? m.error);
    pending.delete(m.id);
  };
  const cdp = (method, params = {}) =>
    new Promise((r) => {
      pending.set(++id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const js = async (expression) => (await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  if (reducedMotion) await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  // Every % the title shows and every kick, from the first paint on.
  await cdp("Page.addScriptToEvaluateOnNewDocument", {
    source: `window.__pct = []; window.__kicks = 0; setInterval(() => {
      const p = /(\\d+)%/.exec(document.querySelector(".map__sub")?.textContent ?? "")?.[1];
      if (p !== undefined && window.__pct.at(-1) !== +p) window.__pct.push(+p);
      if (document.querySelector(".map__probe")?.hasAttribute("data-kick")) window.__kicks++;
    }, 40);`,
  });
  const open = async (to, settle = 3500) => {
    await cdp("Page.navigate", { url: base + to });
    await wait(settle);
  };
  await open(path);
  const close = () => {
    edge.kill();
    setTimeout(() => rmSync(prof, { recursive: true, force: true }), 1000);
  };
  return { cdp, js, open, errors, close };
}
/** How many pixels of a canvas (by its place among the chart's canvases) are in the path's bright blue, and its data. */
const LIT = `(() => { const c = document.querySelectorAll(".map__canvas"); const f = c[c.length - 1]; const d = f.getContext("2d").getImageData(0, 0, f.width, f.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; })()`;
const DASHES = `(() => { const c = document.querySelectorAll(".map__canvas"); return c[c.length - 2].toDataURL(); })()`;
const pick = (name) => `document.querySelector('.map__node[aria-label^="${name}"]').click()`;

await admin("reset", {});
await admin("distance", { km: 211_000_000 });
const [a, calm, phone] = await Promise.all([player("/map"), player("/map", { reducedMotion: true }), player("/map", { width: 390, height: 844 })]);

// A cold dev server starts the page late, and leaving before the landing flies it again (on purpose): wait for it.
for (const p of [a, phone]) for (let i = 0; i < 50 && !(await p.js(`localStorage.getItem("osc.mapSeen")`)); i++) await wait(200);

// A
for (const [p, where] of [
  [a, "desktop"],
  [phone, "phone"],
]) {
  const pct = await p.js("window.__pct");
  check(pct.length > 5 && pct[0] === 0 && pct.at(-1) >= 43 && pct.every((n, i) => !i || n > pct[i - 1]), `${where}: the first look flies there, counting up (${pct.join(" ")})`);
}
const calmPct = await calm.js("window.__pct");
check(calmPct.length <= 2 && calmPct.at(-1) >= 43, `reduced motion: no flight (${calmPct.join(" ")})`);
await a.open("/map");
const again = await a.js("window.__pct");
check(!again.some((n) => n > 0 && n < 43), `a second look: it's already there (${again.join(" ")})`);

// B
const k0 = await a.js("window.__kicks");
await wait(4000);
check((await a.js("window.__kicks")) === k0, "4 s with nobody tapping: no sparks, no kicks");
const b = await player("/play");
await b.js("document.getElementById('thrust')?.scrollIntoView({ block: 'center' })");
const t = await b.js(`(() => { const r = document.querySelector(".thrust__button").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
for (let i = 0; i < 40; i++) {
  for (const type of ["mousePressed", "mouseReleased"]) await b.cdp("Input.dispatchMouseEvent", { type, x: t[0], y: t[1], button: "left", clickCount: 1 });
  await wait(120);
}
await wait(1500);
check((await a.js("window.__kicks")) > k0, `another player's taps kick the engine (${(await a.js("window.__kicks")) - k0} looks)`);
check((await calm.js("window.__kicks")) === 0, "reduced motion: no kicks");
await wait(2500);

// D
check((await a.js(LIT)) === 0, "nothing picked and nobody tapping: nothing over the route");
await a.js(pick("Saturn"));
await calm.js(pick("Saturn"));
const atOnce = await calm.js(LIT);
await wait(1500);
const lit = await a.js(LIT);
check(lit > 500 && (await a.js("!!document.querySelector('.map__node--on .map__lock')")), `picking Saturn lights the way there and locks on (${lit} dots)`);
await a.js(pick("Jupiter"));
await wait(1500);
const nearer = await a.js(LIT);
check(nearer > 0 && nearer < lit, `Jupiter's way is shorter (${nearer} dots)`);
check(atOnce > 500 && Math.abs(atOnce - (await calm.js(LIT))) < 20, `reduced motion: lit at once (${atOnce} dots)`);
await phone.js(pick("Jupiter"));
await wait(1500);
check(
  await phone.js(`document.querySelector(".map__node--on .map__chip").getBoundingClientRect().bottom <= document.querySelector(".map__card").getBoundingClientRect().top`),
  "phone: the picked stop sits clear of its card",
);

// Idle
const d0 = await a.js(DASHES);
await wait(200);
check(d0 !== (await a.js(DASHES)), "the next leg's dashes run while the probe flies");
b.close();
await admin("clock", { hours: 9 });
await wait(2500);
const d1 = await a.js(DASHES);
await wait(500);
check((await a.js(`document.querySelector(".map__waiting")?.textContent`)) === "Probe idle" && d1 === (await a.js(DASHES)), "nobody for 8 hours: \"Probe idle\", and the dashes stop");
check((await a.js("document.documentElement.scrollWidth - innerWidth")) <= 0 && (await phone.js("document.documentElement.scrollWidth - innerWidth")) <= 0, "no sideways scroll");

const errors = [a, b, calm, phone].flatMap((p) => p.errors);
check(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(" | ")}` : ""}`);
for (const p of [a, calm, phone]) p.close();
await admin("reset", {});
console.log(failures ? `\n${failures} failed` : "\nAll passed");
setTimeout(() => process.exit(failures ? 1 : 0), 1500);
