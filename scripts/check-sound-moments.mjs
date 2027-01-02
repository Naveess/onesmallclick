// Phase AU2a (docs/plan.md "AU"): the big moments' sounds in place, in headless Edge on the local game, driven by
// /admin's test controls: a milestone (shutter and fanfare), halfway, the landing burn (the rumble, the last ten
// seconds' ticks, the landing), the arrival sting, the medal and the stamp. RESETS the local mission (keep players).
// Needs `npm run dev` running.   node scripts/check-sound-moments.mjs [http://localhost:5173]
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(new URL("../.dev.vars", import.meta.url), "utf-8"))[1];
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

const prof = mkdtempSync(join(tmpdir(), "osc-sound-"));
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
const open = async (path) => {
  await cdp("Page.navigate", { url: base + path });
  // Headless Edge can report the page hidden (an idle or locked Windows session); the music rightly stays off then.
  await cdp("Page.bringToFront");
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  await wait(2500);
};
const center = (sel) => js(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: "center" }); const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; })()`);
const tap = async (x, y) => {
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
};
const plays = (name) => js(`window.__oscSound.plays[${JSON.stringify(name)}] ?? 0`);

await cdp("Page.enable");
await cdp("Runtime.enable");
await cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
const admin = (action, body) => js(`fetch("/api/admin/${action}", { method: "POST", headers: { Authorization: "Bearer ${KEY}", "Content-Type": "application/json" }, body: ${JSON.stringify(JSON.stringify(body))} }).then((r) => r.json())`);
const btn = (text) => js(`(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim().startsWith(${JSON.stringify(text)})); b?.click(); return !!b; })()`);
await open("/play" + LOOK);
// P1c (decision 78): sound is off until the player turns it on: this check turns it on first.
await js(`localStorage.setItem("osc-sound", JSON.stringify({ sfx: 60, music: 40, muted: false })); location.reload()`);
await wait(7000);
await tap(...(await center("[data-thrust]")));
await wait(500);
await admin("reset", {});
await wait(1500);
await admin("distance", { km: 384400 + 10 });
await wait(2500);
check((await plays("shutter")) === 1 && (await plays("fanfare")) === 1, `milestone: shutter ${await plays("shutter")}, fanfare ${await plays("fanfare")}`);
await btn("Keep flying");
await admin("distance", { km: 240000000 + 10 });
await wait(2500);
check((await plays("halfway")) === 1, `halfway milestone: halfway ${await plays("halfway")}, fanfare ${await plays("fanfare")}`);
await btn("Keep flying");
await wait(500);
await admin("burn", { minutes: 1, target: 50 });
await wait(2000);
await btn("Keep flying");
await wait(800);
await btn("Keep flying");
await wait(800);
// On Liftoff (LOOK=liftoff) the home is the burn screen, so there's nothing to open.
if (process.env.LOOK === "liftoff") check(await js("document.querySelector('.lift--burn') !== null"), "the burn is on the home");
else check(await btn("Join the burn"), "Join the burn button");
await wait(1500);
check((await js("window.__oscSound.drones.burn")) > 0, `burn rumble ${await js("window.__oscSound.drones.burn")}`);
// AU2b: the theme turns tense while the burn screen is open (from the next bar, ~2.9 s).
await wait(3500);
check((await js("window.__oscSound.mood")) === "tense", `burn screen: the theme is tense (${await js("window.__oscSound.mood")})`);
await admin("clock", { hours: 0.0125 });
for (let i = 0; i < 150 && (await plays("touchdown")) + (await plays("roughLanding")) === 0; i++) await wait(500);
await wait(1000);
check((await plays("countdown")) >= 5, `countdown ticks ${await plays("countdown")}`);
check((await plays("touchdown")) + (await plays("roughLanding")) === 1, "touchdown or rough landing");
if ((await plays("touchdown")) + (await plays("roughLanding")) !== 1) console.log("      the page shows:", (await js("document.body.innerText")).slice(0, 240).replace(/s+/g, " "));
check((await js("window.__oscSound.drones.burn")) === 0, "rumble stops at landing");
await js("document.querySelector('.landing__go')?.click()");
await wait(6000);
check((await plays("arrival")) === 1, "arrival sting");
check((await js("window.__oscSound.mood")) === "celebrate", `arrival: the theme celebrates (${await js("window.__oscSound.mood")})`);
check((await plays("medalGold")) + (await plays("medalSilver")) + (await plays("medalBronze")) === 1, "a medal sound");
check((await plays("stamp")) === 1, "stamp (helped)");
check(errors.length === 0, `no errors in the page${errors.length ? ": " + errors[0].split(String.fromCharCode(10))[0] : ""}`);
await admin("reset", {});
ws.close();
edge.kill();
await wait(500);
try {
  rmSync(prof, { recursive: true, force: true });
} catch {}
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
