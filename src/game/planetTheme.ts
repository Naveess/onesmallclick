// Prompt 347: puts the planet's colours (shared/planets.ts) on the page, as one <style> that overrides theme.css on the
// root. The store tells it where the probe is (setPlanet); the colours are only worked out again when the leg or the 2%
// step changes. /admin and /kit keep the site's own colours, and so do theme samples inside a page (data-theme).
//
// To look at a planet without waiting for the probe: add ?planet=jupiter to any page of the game, or
// ?planet=jupiter&at=40 for 40% of the way there. Only the colours change, only for you.
import { PLANET_TOKENS, planetCss, planetMix, previewPlace, type Place, type ThemeBase } from "../../shared/planets";
import { stop } from "../../shared/campaign";
import { syncThemeColour } from "../theme";
import { watchPath } from "../router";

let base: ThemeBase | null = null;
let style: HTMLStyleElement | null = null;
let where: Place | null = null;
let shown = "";
const preview = previewPlace(new URLSearchParams(window.location.search), (id) => stop(id)?.from);

/** theme.css's own colours, read once before anything overrides them. */
function readBase(mode: "dark" | "light"): Record<string, string> {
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

function apply() {
  if (!base || !style) return;
  const at = preview ?? where;
  const plain = /^\/(admin|kit)(\/|$)/.test(window.location.pathname);
  const key = at && !plain ? `${at.from}>${at.to}@${planetMix(at.progress)}` : "";
  if (key === shown) return;
  shown = key;
  style.textContent = key && at ? planetCss(base, at) : "";
  syncThemeColour();
}

/** Where the probe is, from each message about it (and the copy kept from the last visit, so there's no flash of blue). */
export function setPlanet(next: Place) {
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
