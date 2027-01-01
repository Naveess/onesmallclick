// Prompt 347: puts the planet's colours (shared/planets.ts) on the page, as one <style> that overrides theme.css on the
// root. The store tells it where the probe is (setPlanet); the colours are only worked out again when the leg or the 2%
// step changes. /admin and /kit keep the site's own colours, and so do theme samples inside a page (data-theme).
//
// To look at a planet without waiting for the probe: add ?planet=jupiter to any page of the game, or
// ?planet=jupiter&at=40 for 40% of the way there. Only the colours change, only for you.
import { PLANET_PALETTES, PLANET_TOKENS, SKY_TOKENS, planetColours, planetMix, planetNebula } from "../../shared/planets";
import { stop } from "../../shared/campaign";
import { syncThemeColour } from "../theme";
import { watchPath } from "../router";

type Mode = "dark" | "light";
interface Where {
  from: string;
  to: string;
  /** 0..1 of the leg, 1 in orbit. */
  progress: number;
}

let base: Record<Mode, Record<string, string>> | null = null;
let style: HTMLStyleElement | null = null;
let where: Where | null = null;
let shown = "";
const preview = readPreview();

function readPreview(): Where | null {
  const q = new URLSearchParams(window.location.search);
  const to = q.get("planet");
  if (!to || (to !== "earth" && !(to in PLANET_PALETTES))) return null;
  const from = stop(to)?.from;
  const at = Number(q.get("at") ?? 100);
  return { from: (Array.isArray(from) ? from[0] : from) ?? "earth", to, progress: Number.isFinite(at) ? at / 100 : 1 };
}

/** theme.css's own colours, read once before anything overrides them. */
function readBase(mode: Mode): Record<string, string> {
  const el = document.createElement("div");
  el.dataset.theme = mode;
  document.body.append(el);
  const s = getComputedStyle(el);
  // The build shortens colours like #ffffff to #fff: write them out in full again.
  const full = (c: string) => c.replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3");
  const out = Object.fromEntries(PLANET_TOKENS.map((n) => [n, full(s.getPropertyValue(n).trim())]));
  el.remove();
  return out;
}

const list = (colours: Record<string, string>) => Object.entries(colours).map(([n, c]) => `${n}:${c}`).join(";");

function css({ from, to }: Where, mix: number): string {
  const own = (mode: Mode) => list(Object.fromEntries(SKY_TOKENS.map((n) => [n, base![mode][n]])));
  return (["dark", "light"] as const)
    .map((mode) => {
      const nebula = mode === "dark" ? `;--nebula-filter:${planetNebula(from, to, mix)}` : "";
      const root = `:root[data-theme="${mode}"]`;
      // .sky--own (Sky.tsx): a sky the player picked, and the safe, milestone and arrival skies, keep their own colours.
      return `${root}{${list(planetColours(base![mode], mode, from, to, mix))}${nebula}}${root} .sky--own{${own(mode)}${mode === "dark" ? ";--nebula-filter:none" : ""}}`;
    })
    .join("");
}

function apply() {
  if (!base || !style) return;
  const at = preview ?? where;
  const plain = /^\/(admin|kit)(\/|$)/.test(window.location.pathname);
  const mix = at ? planetMix(at.progress) : 0;
  const key = !at || plain || (mix === 0 && at.from === "earth") ? "" : `${at.from}>${at.to}@${mix}`;
  if (key === shown) return;
  shown = key;
  style.textContent = key && at ? css(at, mix) : "";
  syncThemeColour();
}

/** Where the probe is, from each message about it (and the copy kept from the last visit, so there's no flash of blue). */
export function setPlanet(next: Where) {
  where = next;
  apply();
}

/** Once, from main.tsx, after theme.css is in and before the first render. */
export function startPlanetTheme() {
  base = { dark: readBase("dark"), light: readBase("light") };
  style = document.createElement("style");
  style.id = "planet-theme";
  document.head.append(style);
  watchPath(apply);
  apply();
}
