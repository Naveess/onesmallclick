// Prompt 350: planet colours on the plain HTML pages (shared/planets.ts; the game's own are src/game/planetTheme.ts).
// The Worker adds them to the page's <head> as it goes out, so they're there from the first paint, for everyone.
//   /destinations/<stop>, /milestones/<slug>             always that stop's full colours
//   /, /how-to-play, /tour, /faq, /about, /journal...    where the probe is now, as in the game
//   /privacy, /terms, /contact, the 404 and offline pages stay blue.
// ?planet=jupiter&at=40 previews a stop on the pages that follow the probe, as it does in the game.

import { waitUntil } from "cloudflare:workers";
import themeCss from "../src/styles/theme.css?raw";
import { stop } from "../shared/campaign";
import { LEG_MILESTONES } from "../shared/content";
import { planetCss, planetMix, previewPlace, themeBase, type Place } from "../shared/planets";

const CACHE_S = 300;
/** A page never waits longer than this for the probe: it goes out in blue instead. */
const WAIT_MS = 500;

let base: ReturnType<typeof themeBase> | null = null;
let last = { key: "", html: "" };

/** The <style> for a place, or "" for the site's own blue. The colours only move in 2% steps, so the last one is kept. */
function styleFor(at: Place | null): string {
  if (!at) return "";
  const key = `${at.from}>${at.to}@${planetMix(at.progress)}`;
  if (last.key !== key) {
    base ??= themeBase(themeCss);
    const css = planetCss(base, at);
    last = { key, html: css && `<style id="planet-theme">${css}</style>` };
  }
  return last.html;
}

/** Where the probe is: from the edge cache (5 minutes), else the Probe itself; null if it doesn't answer in time. */
async function probePlace(env: Env, url: URL): Promise<Place | null> {
  // The Worker answers every path first, so nobody can open this address; it's only the cache's name for it.
  const key = new Request(new URL("/api/_place", url).toString());
  try {
    const cache = (caches as unknown as { default: Cache }).default;
    const hit = await cache.match(key);
    if (hit) return await hit.json<Place>();
    const asked = env.PROBE.get(env.PROBE.idFromName("mission")).place();
    // Kept for the next page even when this one couldn't wait for it.
    const kept = asked.then((place) => cache.put(key, Response.json(place, { headers: { "Cache-Control": `public, max-age=${CACHE_S}` } })));
    waitUntil(kept.catch(() => {}));
    const place = await Promise.race([asked, new Promise<null>((done) => setTimeout(() => done(null), WAIT_MS))]);
    return place;
  } catch (err) {
    console.log("planet colours: no place", String(err).slice(0, 200));
    return null;
  }
}

/** The colours for a page that follows the probe. */
async function probeStyle(env: Env, url: URL): Promise<string> {
  return styleFor(previewPlace(url.searchParams, (id) => stop(id)?.from) ?? (await probePlace(env, url)));
}

/** The colours for any content page, by its address. */
export async function pageStyle(env: Env, url: URL): Promise<string> {
  const [, kind, name] = url.pathname.replace(/\.html$/, "").split("/");
  if (kind === "destinations") return styleFor({ from: name, to: name, progress: 1 });
  if (kind === "milestones") {
    const to = Object.keys(LEG_MILESTONES).find((id) => LEG_MILESTONES[id].some((m) => m.slug === name));
    return to ? styleFor({ from: to, to, progress: 1 }) : "";
  }
  return probeStyle(env, url);
}

/** A finished page that follows the probe (the journal's), coloured as it goes out. Browsers ask again each visit. */
export async function withProbeStyle(page: Response, env: Env, url: URL): Promise<Response> {
  if (!(page.headers.get("Content-Type") ?? "").includes("text/html")) return page;
  const res = new Response(page.body, page);
  res.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  const style = await probeStyle(env, url);
  return style ? new HTMLRewriter().on("head", { element: (el) => void el.append(style, { html: true }) }).transform(res) : res;
}
