// Prompt 347: the planet colour themes (shared/planets.ts), worked out from src/styles/theme.css. No server or browser.
// Every stop on the tour has colours; every leg, every 2% of the way, in both themes: text against every sky and panel
// colour never drops under 7:1 (or 4.5:1) if it was over it, and never loses more than 3%; each leg starts exactly in
// the colours the last one ended in; the blue and orange of actions and signal are never touched.
//   node scripts/check-planets.mjs
import { readFileSync } from "node:fs";
import { PANEL_TOKENS, PLANET_PALETTES, PLANET_TOKENS, SKY_TOKENS, luminance, planetColours, planetCss, planetMix, previewPlace, themeBase } from "../shared/planets.ts";

const ROOT = new URL("..", import.meta.url);
const css = readFileSync(new URL("src/styles/theme.css", ROOT), "utf-8");
const stops = JSON.parse(readFileSync(new URL("content/campaign.json", ROOT), "utf-8")).stops;
const block = (theme) => {
  const from = css.indexOf(`[data-theme="${theme}"] {`);
  return Object.fromEntries([...css.slice(from, css.indexOf("\n}", from)).matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
};
const BASE = { dark: block("dark"), light: { ...block("dark"), ...block("light") } };
const TEXTS = ["--text", "--text-soft", "--text-muted", "--text-faint", "--text-dim", "--text-blue", "--text-blue-bright", "--text-orange"];
const BEHIND = [...SKY_TOKENS, ...PANEL_TOKENS.filter((n) => /window-(?!border|inset|muted-border)|sheet|tabbar|field|well|postcard|row-me/.test(n))];
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};

const needed = stops.filter((s) => s.kind !== "start" && s.kind !== "endless").map((s) => s.id);
check(needed.every((id) => PLANET_PALETTES[id]), `every stop has colours (${needed.length})`);
check(PLANET_TOKENS.every((n) => BASE.dark[n] && BASE.light[n]), `every changed colour exists in both themes (${PLANET_TOKENS.length})`);
check(!PLANET_TOKENS.some((n) => /^--(blue|orange|thrust|ping|space|text-blue|text-orange|medal)/.test(n)), "action blue, signal orange, THRUST, PING and the flight view are never changed");
check(planetMix(0) === 0 && planetMix(0.95) === 1 && planetMix(1) === 1 && planetMix(5) === 1, "nothing at the start, all there by 95%");

const legs = stops.flatMap((s) => (needed.includes(s.id) ? [s.from].flat().map((from) => [from, s.id]) : []));
let pairs = 0;
let worst = [1, ""];
const crossed = [];
const missing = [];
for (const mode of ["dark", "light"]) {
  const base = BASE[mode];
  for (const [from, to] of legs) {
    for (let step = 0; step <= 50; step++) {
      const now = { ...base, ...planetColours(base, mode, from, to, step / 50) };
      for (const n of PLANET_TOKENS) if (!/^#[0-9a-f]{6}$/i.test(now[n])) missing.push(`${n} ${from}>${to}`);
      for (const t of TEXTS) {
        for (const b of BEHIND) {
          const was = ratio(base[t], base[b]);
          const is = ratio(now[t], now[b]);
          pairs++;
          if (is / was < worst[0]) worst = [is / was, `${t} on ${b}, ${from} to ${to} at step ${step}, ${mode}: ${was.toFixed(2)} to ${is.toFixed(2)}`];
          for (const min of [7, 4.5]) if (was >= min && is < min - 0.005) crossed.push(`${t} on ${b}, ${from} to ${to} ${step * 2}%, ${mode}: ${was.toFixed(2)} to ${is.toFixed(2)}`);
        }
      }
    }
  }
}
check(missing.length === 0, `every colour is a real one${missing.length ? ": " + missing.slice(0, 5).join("; ") : ""}`);
check(crossed.length === 0, `no text falls under 7:1 or 4.5:1 (${pairs} pairs, ${legs.length} legs)${crossed.length ? ` ${crossed.length}: ` + crossed.slice(0, 8).join("; ") : ""}`);
check(worst[0] > 0.97, `contrast stays within 3% of today's (worst ${((1 - worst[0]) * 100).toFixed(1)}% less: ${worst[1]})`);

const joined = legs.every(([from, to]) => {
  if (from === "earth") return PLANET_TOKENS.every((n) => planetColours(BASE.dark, "dark", from, to, 0)[n] === BASE.dark[n]);
  const before = legs.find((l) => l[1] === from);
  const a = planetColours(BASE.dark, "dark", before[0], from, 1);
  const b = planetColours(BASE.dark, "dark", from, to, 0);
  return PLANET_TOKENS.every((n) => a[n] === b[n]);
});
check(joined, "each leg starts in the colours the last one ended in, and the first in today's blue");

const own = themeBase(css);
check(["dark", "light"].every((mode) => PLANET_TOKENS.every((n) => own[mode][n] === BASE[mode][n])), "the Worker reads the same colours out of theme.css");
check(planetCss(own, { from: "earth", to: "mars", progress: 0 }) === "", "no rules at all while the colours are the site's own");
check(planetCss(own, { from: "nowhere", to: "constructor", progress: 1 }) === "", "a made-up stop changes nothing");
const jupiter = planetCss(own, { from: "jupiter", to: "jupiter", progress: 1 });
check(jupiter.includes('[data-theme="light"]') && !/undefined|NaN|[<>]/.test(jupiter), `a stop's rules are whole (${jupiter.length} characters)`);
const ask = (q) => previewPlace(new URLSearchParams(q), (id) => stops.find((s) => s.id === id)?.from);
check(ask("planet=jupiter&at=40")?.progress === 0.4 && ask("planet=jupiter").from === "ceres" && ask("planet=toString") === null && ask("") === null, "?planet= takes real stops only");

console.log(failures ? `\n${failures} failed` : "\nAll passed");
process.exit(failures ? 1 : 0);
