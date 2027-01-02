// Phase AU1 (docs/plan.md "AU", decisions 72–76): the sound's rules, checked in headless Edge on the local game.
// Nothing plays before the first tap, and from P1c (decision 78) not until the speaker turns sound on; fast tapping plays THRUST at most every
// 80 ms; the speaker button mutes everything and is remembered after a reload; the theme stops with the tab hidden and
// with Music at 0; /kit#sound has every sound. It reads window.__oscSound (src/game/sound.ts), not the speakers.
// Needs `npm run dev` running.   node scripts/check-sound.mjs [http://localhost:5173]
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
  // Headless Edge can report the page hidden (an idle or locked Windows session); the theme rightly stays off then.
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

// 1. Nothing before the first tap.
await open("/play" + LOOK);
await js("localStorage.removeItem('osc-sound'); location.reload()");
await wait(3500);
check((await js("window.__oscSound.unlocked")) === false, "before any tap the audio hasn't started");
check((await js("Object.keys(window.__oscSound.plays).length")) === 0 && (await js("window.__oscSound.music")) === false, "before any tap nothing has played, no theme");
check((await js("document.querySelector('.sound-btn')?.getAttribute('aria-label')")) === "Turn sound on", "the speaker button is in the phone header (P1c: sound off by default)");

// 2. P1c (decision 78): a THRUST tap plays nothing until the player turns sound on with the speaker.
await js("document.getElementById('thrust')?.scrollIntoView({ block: 'center' })");
await wait(300);
let t = await center("[data-thrust]");
check(!!t, "THRUST is on /play");
await tap(...t);
await wait(2500);
check((await plays(LOOK ? "turbine" : "thrust")) === 0 && (await js("window.__oscSound.music")) === false, "P1c: the first THRUST tap plays nothing and starts no theme");
await tap(...(await center(".sound-btn")));
await wait(2500);
check((await js("JSON.parse(localStorage.getItem('osc-sound')).muted")) === false, "the speaker turns sound on, and it's saved");
check((await js("window.__oscSound.unlocked")) === true && (await js("window.__oscSound.music")) === true, "turning sound on starts the audio and the cruise theme");
t = await center("[data-thrust]"); // the speaker's tap scrolled the page
await tap(...t);
await wait(500);
check((await plays(LOOK ? "turbine" : "thrust")) === 1, "then a tap plays THRUST once");

// 3. Fast tapping: at most one puff per 80 ms.
const before = await plays(LOOK ? "turbine" : "thrust");
const t0 = Date.now();
for (let i = 0; i < 30; i++) await tap(...t);
const ms = Date.now() - t0;
const fast = (await plays(LOOK ? "turbine" : "thrust")) - before;
check(fast >= 1 && fast <= Math.ceil(ms / 80) + 1, `30 fast taps in ${ms} ms play THRUST ${fast} times (at most ${Math.ceil(ms / 80) + 1})`);

// 4. The tab hidden: the theme stops; shown again: it comes back.
await js("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))");
await wait(300);
check((await js("window.__oscSound.music")) === false, "a hidden tab stops the theme");
await js("delete document.hidden; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))");
await wait(800);
check((await js("window.__oscSound.music")) === true, "showing the tab again brings the theme back");

// 4b. AU2a: the lucky comet (the admin test control sends one to this tab): its shimmer, the catch, the hum.
const sent = await js(`fetch("/api/admin/comet-now", { method: "POST", headers: { Authorization: "Bearer ${KEY}", "Content-Type": "application/json" }, body: "{}" }).then((r) => r.json())`);
await wait(1500);
check(sent?.sent === true && (await plays("comet")) === 1, "a lucky comet appearing plays its shimmer");
await js("document.querySelector('.lucky-comet')?.click()");
await wait(1500);
check((await plays("caught")) === 1, "catching it plays the sparkle");
check((await js("window.__oscSound.drones.boost")) > 0, "the double power hums while it lasts");

// 5. The speaker mutes everything, and it's remembered.
await tap(...(await center(".sound-btn")));
await wait(500);
check((await js("JSON.parse(localStorage.getItem('osc-sound')).muted")) === true, "the speaker button saves the mute");
check((await js("window.__oscSound.music")) === false, "muted: the theme stops");
await wait(200);
const mutedBefore = await plays(LOOK ? "turbine" : "thrust");
t = await center("[data-thrust]");
await tap(...t);
await wait(300);
check((await plays(LOOK ? "turbine" : "thrust")) === mutedBefore, "muted: THRUST is silent");
await open("/play" + LOOK);
check((await js("document.querySelector('.sound-btn')?.getAttribute('aria-label')")) === "Turn sound on", "the mute is still on after a reload");

// 6. The profile: unmute, then Music at 0 stops the theme.
await open("/profile#settings");
check((await js("!!document.getElementById('sound-sfx') && !!document.getElementById('sound-music')")) === true, "the profile has the Sound and Music sliders");
await tap(...(await center(".sound__mute .text-size__btn")));
await wait(1500);
check((await js("JSON.parse(localStorage.getItem('osc-sound')).muted")) === false, "the profile's On unmutes");
check((await js("window.__oscSound.music")) === true, "unmuted: the theme plays (on the profile too)");
await js(`(() => { const el = document.getElementById('sound-music'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '0'); el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
await wait(800);
check((await js("JSON.parse(localStorage.getItem('osc-sound')).music")) === 0, "the Music slider saves 0");
check((await js("window.__oscSound.music")) === false, "Music at 0 stops the theme");
// P1c: with nothing saved, sound is off; the board below needs it on.
await js(`localStorage.setItem("osc-sound", JSON.stringify({ sfx: 60, music: 40, muted: false }))`);

// 7. /kit#sound: every sound on the board, and each one plays.
await open("/kit#sound");
for (let i = 0; i < 20 && !(await js("!!document.querySelector('#sound h2')")); i++) await wait(500); // /kit loads on demand
await tap(...(await center("#sound h2")));
await wait(300);
check((await js("!document.querySelector('.sound-board__note')")) === true, "/kit#sound lists every sound in the game");
check((await js("window.__oscSound.music")) === false, "no theme on /kit until Play theme");
const n = await js("document.querySelectorAll('.sound-board__btn.pbtn--outline').length");
await js("[...document.querySelectorAll('.sound-board__btn.pbtn--outline')].forEach((b) => b.click())");
await wait(300);
const board = (label) => js(`[...document.querySelectorAll('.sound-board__btn')].find((b) => b.textContent.startsWith(${JSON.stringify(label)}))?.click()`);
await board("Turbine"); // on its own: it shares THRUST's 80 ms gap, so all at once only one of the two plays
await wait(200);
const heard = await js("Object.keys(window.__oscSound.plays).length");
check(n === 37 && heard === 33, `the board's ${n} buttons play all ${heard} sounds`);
await board("Play theme");
await wait(500);
check((await js("window.__oscSound.music")) === true, "Play theme plays it on /kit");
await board("Burn rumble");
await wait(200);
check((await js("window.__oscSound.drones.burn")) > 0, "the board plays the landing burn's rumble");
await board("Comet hum");
await wait(200);
check((await js("window.__oscSound.drones.burn === 0 && window.__oscSound.drones.boost > 0")) === true, "one drone at a time: the hum replaces the rumble");
await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await wait(200);
check((await js("window.__oscSound.drones.boost")) === 0, "reduce motion: no hum or rumble (decision 75)");
await cdp("Emulation.setEmulatedMedia", { features: [] });
await board("Stop comet hum");

// 8. AU2b: the theme's moods. Each switches at the next bar (a bar is ~2.9 s at 84 bpm).
const moodIs = async (want, ms) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if ((await js("window.__oscSound.mood")) === want) return true;
    await wait(250);
  }
  return false;
};
check(await moodIs("calm", 500), "the theme starts calm");
await board("Busy");
check(await moodIs("busy", 4000), "Busy: the theme switches to busy at the next bar");
await board("Tense");
check(await moodIs("tense", 4000), "Tense: the theme switches to tense");
await board("Celebration");
check(await moodIs("celebrate", 4000), "Celebration: the celebration plays");
check(await moodIs("calm", 30000), "the celebration plays once through (~23 s), then back to calm");
// The game's inputs, through the same module the app uses: the exact URL the page loaded (Vite may add ?t=).
const soundUrl = "performance.getEntriesByType('resource').map((e) => e.name).find((n) => n.includes('/src/game/sound.ts'))";
const want = (code) => js(`import(${soundUrl}).then((m) => { m.previewMood('calm'); m.previewMood(null); ${code}; return window.__oscSound.moodWant; })`);
check((await want("m.setCrewOnline(24)")) === "calm", "24 crew online: calm");
check((await want("m.setCrewOnline(25)")) === "busy", "25 crew online: busy");
check((await want("m.setCrewOnline(21)")) === "busy", "21 online: still busy (no flicker)");
check((await want("m.setCrewOnline(19)")) === "calm", "below 20: calm again");
check((await want("m.setCrewOnline(30); m.setTense('signal', true)")) === "tense", "the signal's last minute beats busy: tense");
check((await want("m.setTense('signal', false)")) === "busy", "the signal pinged: back to busy");
check((await want("m.setCrewOnline(0); m.celebrate(); m.setTense('burnScreen', true)")) === "celebrate", "the arrival's celebration beats tense");
await want("m.setTense('burnScreen', false)");

check(errors.length === 0, `no errors in the page${errors.length ? ": " + errors[0].split(String.fromCharCode(10))[0] : ""}`);

ws.close();
edge.kill();
await wait(500);
try {
  rmSync(prof, { recursive: true, force: true });
} catch {}
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
