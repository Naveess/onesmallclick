// Phase V1 (docs/plan.md "V1", decision 60): the minimum text sizes, checked in a real browser on the local game.
// Every page at 375 (dark) and 1440 (light): no text under 14px except the flight view's own labels, no number that
// stands on its own under 20px (a number inside a sentence follows the text rule), no sideways scroll on a phone,
// and on /play at 375 × 812 THRUST's label clears the dock. From step 2b (decision 62) text contrast too: 7:1 under 16px,
// 4.5:1 otherwise, against the colour behind (a window's solid colour or gradient stops, else the sky's band). VIS_DUMP=1
// prints every low one. From E4b part 2c the game pages are checked again under each cosmetic sky. Needs `npm run dev` running and headless Edge
// (set EDGE if it isn't in the usual place).   node scripts/check-visibility.mjs [http://localhost:5173]
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// LOOK=liftoff checks only /play, on the new Mission page (docs/plan.md "LO").
const LOOK = process.env.LOOK ? `look=${process.env.LOOK}` : "";
const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(`${ROOT}/.dev.vars`, "utf-8"))[1];
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

const PAGES = LOOK ? ["/play"] : ["/play", "/?about", "/map", "/upgrades", "/ranks", "/profile", "/profile#locker", "/profile#settings", "/log", "/how-to-play", "/destinations/mars", "/privacy", "/admin", "/nonsense-page", "/tour", "/faq", "/about", "/milestones/halfway", "/journal"]; // AD1a: the 404 page too; AD1b: the new pages; AD1c: the journal (run the dev server with OSC_DRAFTS=1 to check the drafts too)
// [width, height, mobile, theme, text size (decision 61)]
const VIEWS = [
  [375, 812, true, "dark", "normal"],
  [1440, 900, false, "light", "normal"],
  [375, 812, true, "dark", "large"],
  [375, 812, true, "dark", "larger"],
];

let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// One headless Edge for the whole run.
const prof = mkdtempSync(join(tmpdir(), "osc-vis-"));
const port = 9400 + Math.floor(Math.random() * 500);
const edge = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "about:blank"]);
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
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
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

await cdp("Network.enable");
await cdp("Network.setCacheDisabled", { cacheDisabled: true });
await cdp("Network.setExtraHTTPHeaders", { headers: { Authorization: `Bearer ${KEY}` } });
await cdp("Page.enable");
if (LOOK) {
  // The look is kept for the tab, so every /play after this has it.
  await cdp("Page.navigate", { url: `${base}/play?${LOOK}` });
  await wait(3000);
}

// Runs in the page: every visible element that holds text directly, too small for its kind.
const MEASURE = `(() => {
  const bad = [];
  const low = [];
  const seen = new Set();
  const rgba = (c) => { const m = /rgba?\\(([\\d.]+),? ([\\d.]+),? ([\\d.]+)(?:,? \\/? ?([\\d.]+))?/.exec(c); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (f, b, a) => [0, 1, 2].map((i) => f[i] * a + b[i] * (1 - a));
  // The colours behind an element: the nearest ancestor with a solid colour or a gradient (each stop); null over a picture.
  const backdrop = (el) => {
    let under = [];
    for (let a = el; a; a = a.parentElement) {
      const s = getComputedStyle(a);
      const img = s.backgroundImage;
      // A thin painted line (the wide header's 2px divider) isn't a background.
      const thin = /(^|[^.\\d])[0-4]px/.test(s.backgroundSize);
      if (img && img !== "none" && !thin) {
        if (/url\\(/.test(img)) return null;
        const stops = (img.match(/rgba?\\([^)]*\\)/g) || []).map(rgba).filter((c) => c && c[3] > 0.9);
        if (stops.length) return stops;
      }
      const bg = rgba(s.backgroundColor);
      if (bg && bg[3] > 0.9) return [bg];
      if (bg && bg[3] > 0) under.push(bg);
    }
    // Nothing solid above it: the page's sky (a sibling layer, src/components/Sky.css) shows through. Take the
    // sky's colour bands that the text's own height covers.
    const sky = document.querySelector(".sky");
    if (sky) {
      const sr = sky.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      const top = (er.top - sr.top) / sr.height * 100, bottom = (er.bottom - sr.top) / sr.height * 100;
      const parts = [...getComputedStyle(sky).backgroundImage.matchAll(/(rgba?\\([^)]*\\))\\s*([-\\d.]+)%(?:\\s*([-\\d.]+)%)?/g)];
      const bands = parts.map((m) => [rgba(m[1]), +m[2], m[3] === undefined ? +m[2] : +m[3]]);
      const hit = bands.filter((b, i) => { const end = bands[i + 1] ? bands[i + 1][1] : 100; return b[1] < bottom && end > top; }).map((b) => b[0]);
      if (hit.length) return hit;
    }
    under = rgba(getComputedStyle(document.body).backgroundColor);
    return [under];
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode.textContent.trim();
    if (!t) continue;
    const el = walker.currentNode.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (!r.width || !r.height || cs.visibility === "hidden" || +cs.opacity === 0) continue;
    if (el.closest('[aria-hidden="true"], script, style, noscript')) continue;
    if (el.closest(".flight")) continue; // the flight view's own labels (decision 60)
    const size = parseFloat(cs.fontSize);
    // A number standing on its own: starts with a digit or #, and its parent holds nothing else.
    const isNum = /^[#\\d][\\d.,:%+\\-×x\\s]*(k|m|km|mi|cr|km\\/s|mph|h|s|d)?$/i.test(t);
    const parentText = (el.parentElement?.textContent ?? "").trim();
    const alone = isNum && parentText.length <= t.length + 1;
    const min = alone ? 20 : 14;
    // Contrast (decision 62): 7:1 under 16px, 4.5:1 from 16px, against the solid colour or the gradient stops behind.
    const fg = rgba(cs.color);
    let op = 1;
    for (let a = el; a; a = a.parentElement) op *= +getComputedStyle(a).opacity;
    const bgs = backdrop(el);
    // THRUST keeps its fixed colours, outlined by a dark shadow (agreed 2026-11-18); a disabled control isn't held to a
    // contrast minimum. The landing's Start pushing is checked since prompt 314 (its face went two steps darker).
    // .htp-oct: How to play's practice THRUST and PING, in the game's same fixed colours.
    const fixed = el.closest(".thrust, .lift__button, .htp-oct, :disabled, [aria-disabled='true']");
    if (fg && bgs && !fixed) {
      const need = size < 16 ? 7 : 4.5;
      const scored = bgs.map((b) => [ratio(mix(fg, b, fg[3] * op), b), b]).sort((x, y) => x[0] - y[0]);
      const worst = scored[0][0];
      const on = "rgb(" + scored[0][1].slice(0, 3).join(",") + ")" + (op < 1 ? " op" + op.toFixed(2) : "");
      if (worst < need - 0.005) low.push(worst.toFixed(2) + "<" + need + " " + size + "px " + cs.color.replace(/ /g, "") + " on " + on + " ." + (typeof el.className === "string" && el.className ? el.className.split(" ")[0] : el.tagName.toLowerCase()) + ' "' + t.slice(0, 24) + '"');
    }
    if (size < min) bad.push(size + "px " + (alone ? "number" : "text") + " ." + (typeof el.className === "string" && el.className ? el.className.split(" ")[0] : el.tagName.toLowerCase()) + ' "' + t.slice(0, 30) + '"');
  }
  const thrust = document.querySelector("[data-thrust]")?.getBoundingClientRect();
  const dock = document.querySelector(".dock")?.getBoundingClientRect();
  const head = document.querySelector(".game-head")?.getBoundingClientRect();
  return {
    bad,
    low,
    overflowX: document.documentElement.scrollWidth > innerWidth,
    thrustClear: thrust && dock ? Math.round(dock.top - thrust.top) : null,
    headH: head ? Math.round(head.height) : null,
    // How far the page must scroll to bring THRUST's label clear of the dock, and how far it can.
    scrollNeed: thrust && dock ? Math.max(0, Math.round(thrust.top + scrollY + 100 - dock.top)) : null,
    scrollMax: document.documentElement.scrollHeight - innerHeight,
  };
})()`;

for (const [w, h, mobile, theme, textSize] of VIEWS) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  // The text size lives in localStorage (src/game/textSize.ts): set it on the site's origin first.
  await cdp("Page.navigate", { url: base + "/privacy" });
  await wait(1500);
  await js(`localStorage.${textSize === "normal" ? 'removeItem("osc-text-size")' : `setItem("osc-text-size", "${textSize}")`}`);
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  for (const path of PAGES) {
    await cdp("Page.navigate", { url: base + path });
    await wait(5000);
    const r = await js(MEASURE);
    const at = textSize === "normal" ? `${w}` : `${w} (${textSize})`;
    if (!r) {
      check(false, `${path} at ${at}: page didn't load`);
      continue;
    }
    check(r.bad.length === 0, `${path} at ${at}: no text under 14px, no number under 20px${r.bad.length ? ": " + [...new Set(r.bad)].slice(0, 8).join("; ") : ""}`);
    if (process.env.VIS_DUMP) for (const l of r.low) console.log(`LOW	${theme}	${path}	${l}`);
    if (textSize === "normal") check(r.low.length === 0, `${path} at ${at} (${theme}): text contrast 7:1 under 16px, 4.5:1 otherwise${r.low.length ? ": " + [...new Set(r.low)].slice(0, 12).join("; ") : ""}`);
    if (mobile) check(!r.overflowX, `${path} at ${at}: no sideways scroll`);
    // THRUST's label sits about 90px below the button's top; the dock covers the rest of it on a phone.
    // The phone header was 104px before V1; "About" falling onto its own line made it 131 (prompt 240).
    if (path === "/play" && mobile && textSize === "normal") check(r.headH !== null && r.headH <= 110, `/play at ${w}: the header is no taller than before (${r.headH}px, at most 110)`);
    // Large and Larger push THRUST down: a short scroll must bring it into view (decision 61).
    if (path === "/play" && mobile && textSize !== "normal") check(r.scrollNeed !== null && r.scrollNeed <= r.scrollMax && r.scrollNeed <= 200, `/play at ${w} × ${h} (${textSize}): a scroll of ${r.scrollNeed}px brings THRUST clear of the dock (at most 200)`);
    if (path === "/play" && mobile && textSize === "normal") check(r.thrustClear !== null && r.thrustClear >= 100, `/play at ${w} × ${h}: THRUST's label clears the dock (${r.thrustClear}px, needs 100)`);
  }
}

// E4b part 2c: the cosmetic skies behind the game pages (each is drawn on the page's own sky, as if it were on).
const COSMETIC_SKIES = ["mars-dust", "signal-orange", "storm-bands", "salt-glow"];
const GAME_PAGES = LOOK ? ["/play"] : ["/play", "/map", "/upgrades", "/ranks", "/profile", "/log"];
for (const [w, h, mobile, theme] of [VIEWS[0], VIEWS[1]]) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await cdp("Page.navigate", { url: base + "/privacy" });
  await wait(1500);
  await js(`localStorage.removeItem("osc-text-size")`);
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  for (const look of COSMETIC_SKIES) {
    for (const path of GAME_PAGES) {
      await cdp("Page.navigate", { url: base + path });
      await wait(5000);
      await js(`document.querySelector(".sky")?.classList.add("sky--own", "sky--${look}"); true`);
      await wait(300);
      const r = await js(MEASURE);
      if (!r) {
        check(false, `${path} at ${w} (${look} sky): page didn't load`);
        continue;
      }
      if (process.env.VIS_DUMP) for (const l of r.low) console.log(`LOW	${theme}	${path} (${look})	${l}`);
      check(r.low.length === 0, `${path} at ${w} (${theme}, ${look} sky): text contrast${r.low.length ? ": " + [...new Set(r.low)].slice(0, 12).join("; ") : ""}`);
    }
  }
}

// Prompt 350: the plain HTML pages that follow the probe too (worker/planet.ts); the guides and milestone pages are
// always in their own planet's colours, so PAGES above already looks at those.
const FOLLOW_PAGES = LOOK ? [] : ["/?about", "/how-to-play", "/tour", "/faq", "/about", "/journal"];
// Prompt 347: the game pages in planet colours (?planet=, src/game/planetTheme.ts). scripts/check-planets.mjs checks every
// leg's colours by the numbers; this looks at real pages in one warm and one cool planet, halfway and there.
for (const [w, h, mobile, theme] of [VIEWS[0], VIEWS[1]]) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  for (const planet of ["planet=mars&at=50", "planet=uranus"]) {
    for (const path of [...GAME_PAGES, ...FOLLOW_PAGES]) {
      await cdp("Page.navigate", { url: `${base}${path}${path.includes("?") ? "&" : "?"}${planet}` });
      await wait(5000);
      const r = await js(MEASURE);
      const themed = await js(`!!document.getElementById("planet-theme")?.textContent`);
      if (process.env.VIS_DUMP && r) for (const l of r.low) console.log(`LOW	${theme}	${path} (${planet})	${l}`);
      check(!!r && themed && r.low.length === 0, `${path} at ${w} (${theme}, ${planet}): in the planet's colours, text contrast${r?.low.length ? ": " + [...new Set(r.low)].slice(0, 12).join("; ") : ""}`);
    }
  }
}

// P1a (Bobby's playtest, 16 Dec): in the flight view no label (the stops ahead, the beacon) overlaps a sprite or
// another label, and none is cut off by the view's edge. /kit#flight-labels shows the view at five points on the
// Mars and Ceres legs (phone layout, and the wide one from 1024); /play is checked as it stands.
const OVERLAPS = `(() => {
  const box = (e) => e.getBoundingClientRect();
  const hit = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  const out = [];
  let views = 0;
  for (const f of document.querySelectorAll(".flight")) {
    if (!f.offsetParent) continue;
    views++;
    const fr = box(f);
    const name = (e) => (e.textContent || e.className).trim().slice(0, 24);
    const labels = [...f.querySelectorAll(".flight__far-label, .flight__beacon-label, .flight__branch")].filter((e) => e.offsetParent);
    // The art, and the view's own text (the head line, the crew line, a status chip), which labels must not cover.
    const sprites = [...f.querySelectorAll(".flight__far, .flight__planet, .flight__phobos, .flight__probe, .flight__mars-dot, .flight__mini, .flight__head > *, .flight__info > *, .flight__chip")].filter((e) => e.offsetParent);
    labels.forEach((l, i) => {
      const a = box(l);
      if (a.left < fr.left - 0.5 || a.right > fr.right + 0.5 || a.top < fr.top - 0.5) out.push(name(l) + " cut off by the edge");
      for (const s of sprites) if (hit(a, box(s))) out.push(name(l) + " on " + (s.className.baseVal ?? s.className).split(" ")[0]);
      for (const m of labels.slice(i + 1)) if (hit(a, box(m))) out.push(name(l) + " on " + name(m));
    });
  }
  return { views, out };
})()`;
for (const [w, mobile, theme, ts] of LOOK ? [] : [[360, true, "light", "normal"], [375, true, "dark", "normal"], [390, true, "light", "larger"], [1024, false, "dark", "normal"], [1440, false, "light", "large"]]) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
  await cdp("Page.navigate", { url: base + "/privacy" });
  await wait(1200);
  await js(ts === "normal" ? `localStorage.removeItem("osc-text-size")` : `localStorage.setItem("osc-text-size", "${ts}")`);
  for (const path of ["/kit", "/play"]) {
    await cdp("Page.navigate", { url: base + path });
    await wait(path === "/kit" ? 4000 : 5000);
    const r = await js(OVERLAPS);
    check(!!r && r.views > 0 && r.out.length === 0, `${path} at ${w} (${theme}, ${ts}): flight view labels clear of the art and each other (${r?.views ?? 0} views)${r?.out.length ? ": " + [...new Set(r.out)].slice(0, 8).join("; ") : ""}`);
  }
}
await js(`localStorage.removeItem("osc-text-size")`);

edge.kill();
await wait(500);
try {
  rmSync(prof, { recursive: true, force: true });
} catch {}
console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
