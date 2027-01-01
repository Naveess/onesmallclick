// Prompts 346-347: a colour theme for each place the crew flies to. The sky and the panels take the destination's hue;
// light blue (action, the probe's path) and light orange (signal, celebration) never change, nor do THRUST, PING and the
// flight view. A leg starts in the colours of the stop it left and turns into the destination's as the probe gets there.
//
// Each colour keeps the brightness it has in src/styles/theme.css and only its hue and strength move, so contrast stays
// as it was. Pure maths, no browser: src/game/planetTheme.ts puts it on the page (worker/planet.ts for the plain HTML pages), scripts/check-planets.mjs checks it.

export interface PlanetPalette {
  /** Hue in OKLCH degrees (35 rust, 180 sea green, 262 the site's own blue). */
  hue: number;
  /** Times the strength (chroma) of the site's own colour. */
  strength: number;
  /** The nebula behind everything (a purple and blue picture): CSS filter amounts. */
  nebula: { turn: number; saturate: number; grey?: number; sepia?: number };
}

/** Approved by Nav (prompts 346-347), except the last six, chosen to match while building. Earth is the site's own blue. */
export const PLANET_PALETTES: Record<string, PlanetPalette> = {
  mars: { hue: 35, strength: 0.8, nebula: { turn: 130, saturate: 0.85 } },
  ceres: { hue: 240, strength: 0.28, nebula: { turn: 0, saturate: 1, grey: 0.75 } },
  vesta: { hue: 60, strength: 0.32, nebula: { turn: 0, saturate: 1, grey: 0.7, sepia: 0.35 } },
  jupiter: { hue: 52, strength: 0.62, nebula: { turn: 150, saturate: 0.75 } },
  europa: { hue: 226, strength: 0.75, nebula: { turn: -28, saturate: 0.75 } },
  saturn: { hue: 74, strength: 0.42, nebula: { turn: 155, saturate: 0.5 } },
  titan: { hue: 68, strength: 0.9, nebula: { turn: 150, saturate: 1 } },
  uranus: { hue: 180, strength: 0.85, nebula: { turn: -60, saturate: 0.9 } },
  neptune: { hue: 275, strength: 1.35, nebula: { turn: 10, saturate: 1.5 } },
  pluto: { hue: 15, strength: 0.5, nebula: { turn: 95, saturate: 0.6 } },
  ganymede: { hue: 40, strength: 0.26, nebula: { turn: 135, saturate: 0.35 } },
  enceladus: { hue: 210, strength: 0.42, nebula: { turn: -45, saturate: 0.45 } },
  miranda: { hue: 305, strength: 0.38, nebula: { turn: 25, saturate: 0.45 } },
  titania: { hue: 350, strength: 0.34, nebula: { turn: 75, saturate: 0.4 } },
  arrokoth: { hue: 24, strength: 0.95, nebula: { turn: 115, saturate: 1 } },
  heliopause: { hue: 300, strength: 1.05, nebula: { turn: 30, saturate: 1.1 } },
};

/** The names in theme.css that change. Text is listed apart: it may only ever gain contrast from rounding. */
export const SKY_TOKENS = ["--page", "--sky-1", "--sky-2", "--sky-3", "--sky-4", "--sky-5", "--sky-6"];
export const TEXT_TOKENS = ["--text-soft", "--text-muted", "--text-faint", "--text-dim"];
export const PANEL_TOKENS = [
  "--outline", "--line", "--line-dim", "--line-blue", "--dash", "--dash-solid",
  "--window-top", "--window-bottom", "--window-border", "--window-inset", "--window-active-top", "--window-active-bottom",
  "--window-muted-top", "--window-muted-border", "--window-muted-bottom",
  "--sheet-mid", "--tabbar", "--field", "--well", "--postcard-sky", "--row-me",
];
export const PLANET_TOKENS = [...SKY_TOKENS, ...PANEL_TOKENS, ...TEXT_TOKENS];

/** 0 = still the colours of the stop it left, 1 = fully the destination's: all there by 95% of the way, in 2% steps. */
export function planetMix(progress: number): number {
  return Math.round(Math.min(1, Math.max(0, ((progress || 0) - 0.03) / 0.92)) * 50) / 50;
}

// ---------- Colour maths (sRGB <-> OKLab, Björn Ottosson's matrices) ----------

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgb(hex: string): [number, number, number] {
  const at = (i: number) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255);
  return [at(1), at(3), at(5)];
}

/** WCAG relative luminance, what contrast is measured with. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

interface Lch {
  l: number;
  c: number;
  h: number;
}

function toLch(hex: string): Lch {
  const [r, g, b] = rgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

/** The nearest screen colour: if the strength asked for doesn't exist at this lightness, it's eased off until it does. */
function toHex({ l: L, c, h }: Lch): string {
  const cos = Math.cos((h * Math.PI) / 180);
  const sin = Math.sin((h * Math.PI) / 180);
  for (let C = c; ; C *= 0.96) {
    const a = C * cos;
    const b = C * sin;
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const out = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (C < 0.002 || out.every((v) => v >= -0.0005 && v <= 1.0005)) {
      return "#" + out.map((v) => Math.round(255 * toGamma(Math.min(1, Math.max(0, v)))).toString(16).padStart(2, "0")).join("");
    }
  }
}

/** This hue and strength at exactly the brightness of `like`. Rounding to a screen colour goes the way that adds contrast. */
function atBrightnessOf(like: string, c: number, h: number, roundUp: boolean): string {
  const want = luminance(like);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (luminance(toHex({ l: mid, c, h })) < want) lo = mid;
    else hi = mid;
  }
  // `lo` is just darker than wanted, `hi` the same or just lighter.
  return toHex({ l: roundUp ? hi : lo, c, h });
}

/** Hues as a line from 120 to 480, so a change never runs through green on its way (Mars arrives through violet). */
const unwrap = (h: number) => (h < 120 ? h + 360 : h);
const blend = (a: number, b: number, mix: number) => a + (b - a) * mix;

/** One colour of the theme, `mix` of the way from one stop's palette to the next's. */
function planetColour(hex: string, from: PlanetPalette | undefined, to: PlanetPalette | undefined, mix: number, roundUp: boolean): string {
  if ((mix <= 0 && !from) || (mix >= 1 && !to)) return hex;
  const own = toLch(hex);
  const ends = [from, to].map((p) => (p ? { c: own.c * p.strength, h: unwrap(p.hue) } : { c: own.c, h: unwrap(own.h) }));
  return atBrightnessOf(hex, blend(ends[0].c, ends[1].c, mix), blend(ends[0].h, ends[1].h, mix) % 360, roundUp);
}

/** Every changed colour for one theme ("dark" or "light"), from the theme's own colours. */
export function planetColours(base: Record<string, string>, mode: "dark" | "light", from: string, to: string, mix: number): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of PLANET_TOKENS) {
    const hex = base[name];
    if (!/^#[0-9a-f]{6}$/i.test(hex ?? "")) continue;
    // Dark theme: text rounds lighter and surfaces darker; the light theme is the other way round.
    const roundUp = TEXT_TOKENS.includes(name) === (mode === "dark");
    out[name] = planetColour(hex, PLANET_PALETTES[from], PLANET_PALETTES[to], mix, roundUp);
  }
  return out;
}

/** The nebula's CSS filter in the dark theme (the light theme's game pages have no nebula). */
export function planetNebula(from: string, to: string, mix: number): string {
  const [a, b] = [from, to].map((id) => ({ grey: 0, sepia: 0, ...(PLANET_PALETTES[id]?.nebula ?? { turn: 0, saturate: 1 }) }));
  const n = (k: "turn" | "saturate" | "grey" | "sepia") => +blend(a[k], b[k], mix).toFixed(2);
  return `grayscale(${n("grey")}) sepia(${n("sepia")}) hue-rotate(${n("turn")}deg) saturate(${n("saturate")})`;
}

// ---------- The stylesheet ----------

export interface Place {
  from: string;
  to: string;
  /** 0..1 of the leg, 1 in orbit. */
  progress: number;
}

export type ThemeBase = Record<"dark" | "light", Record<string, string>>;

/** The changing colours as src/styles/theme.css gives them, from its text. */
export function themeBase(css: string): ThemeBase {
  const read = (mode: string) => {
    const at = css.indexOf(`[data-theme="${mode}"] {`);
    const found = Object.fromEntries([...css.slice(at, css.indexOf("\n}", at)).matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]));
    return Object.fromEntries(PLANET_TOKENS.filter((n) => found[n]).map((n) => [n, found[n]]));
  };
  return { dark: read("dark"), light: read("light") };
}

/** The rules that put a place's colours over theme.css, on the root only; "" when they're the site's own. */
export function planetCss(base: ThemeBase, { from, to, progress }: Place): string {
  const mix = planetMix(progress);
  const known = (id: string) => Object.hasOwn(PLANET_PALETTES, id);
  if (mix === 0 ? !known(from) : !known(from) && !known(to)) return "";
  const list = (colours: Record<string, string>) => Object.entries(colours).map(([n, c]) => `${n}:${c}`).join(";");
  return (["dark", "light"] as const)
    .map((mode) => {
      const dark = mode === "dark";
      const root = `:root[data-theme="${mode}"]`;
      const own = list(Object.fromEntries(SKY_TOKENS.map((n) => [n, base[mode][n]])));
      // .sky--own (src/components/Sky.tsx): a sky the player picked, and the safe, milestone and arrival skies, keep their own colours.
      return `${root}{${list(planetColours(base[mode], mode, from, to, mix))}${dark ? `;--nebula-filter:${planetNebula(from, to, mix)}` : ""}}${root} .sky--own{${own}${dark ? ";--nebula-filter:none" : ""}}`;
    })
    .join("");
}

/** ?planet=jupiter, or ?planet=jupiter&at=40 for 40% of the way there: look at a stop's colours without waiting. */
export function previewPlace(q: URLSearchParams, fromOf: (id: string) => string | string[] | undefined): Place | null {
  const to = q.get("planet");
  if (!to || (to !== "earth" && !Object.hasOwn(PLANET_PALETTES, to))) return null;
  const from = fromOf(to);
  const at = Number(q.get("at") ?? 100);
  return { from: (Array.isArray(from) ? from[0] : from) ?? "earth", to, progress: Number.isFinite(at) ? at / 100 : 1 };
}
