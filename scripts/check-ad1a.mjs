// AD1a (prompt 304): is the site findable? The sitemap, robots.txt, canonical links, ads.txt and real 404s.
//   node scripts/check-ad1a.mjs [http://localhost:5173 | https://onesmallclick.io]
// Every sitemap address (moved onto the base given) must load as HTML with a 200, carry no noindex and a canonical
// link to itself; every built content page that isn't noindex must be in the sitemap; made-up addresses get a 404
// with the "Lost in space" page; the game's screens and crew links still load. No dependencies: plain Node.

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
let fails = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) fails++;
};
const get = async (path, method = "GET") => {
  const r = await fetch(base + path, { method, redirect: "manual" });
  return { status: r.status, type: r.headers.get("content-type") ?? "", text: method === "GET" ? await r.text() : "" };
};

// robots.txt and ads.txt
const robots = await get("/robots.txt");
check(robots.status === 200 && /^Sitemap: https:\/\/onesmallclick\.io\/sitemap\.xml$/m.test(robots.text), "robots.txt has the Sitemap line");
check(/^Disallow: \/api\/$/m.test(robots.text), "robots.txt still keeps crawlers off /api/");
const ads = await get("/ads.txt");
check(ads.status === 200 && ads.type.includes("text/plain") && /pub-2495070274777193, DIRECT/.test(ads.text), "ads.txt serves the publisher line");

// The sitemap
const sm = await get("/sitemap.xml");
check(sm.status === 200 && sm.type.includes("xml"), `sitemap.xml is XML (${sm.status} ${sm.type})`);
const locs = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const mods = [...sm.text.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
check(locs.length >= 25 && mods.length === locs.length && mods.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)), `sitemap lists ${locs.length} pages, each with a lastmod`);
check(locs.every((l) => l.startsWith("https://onesmallclick.io/")), "every sitemap address is a full onesmallclick.io address");
check(new Set(locs).size === locs.length, "no address twice");
for (const loc of locs) {
  const path = new URL(loc).pathname;
  const r = await get(path);
  const noindex = /<meta name="robots" content="noindex"/.test(r.text);
  const canon = r.text.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  check(r.status === 200 && r.type.includes("text/html") && !noindex && canon === loc, `${path}: 200, indexable, canonical ${canon === loc ? "ok" : canon}`);
}

// Every built page meant for search is in the sitemap (and no draft or noindex one is).
const pub = join(root, "public");
const built = ["how-to-play", "privacy", "terms", "contact"].map((p) => [`/${p}`, `${p}.html`]);
for (const dir of ["milestones", "destinations"])
  if (existsSync(join(pub, dir))) for (const f of readdirSync(join(pub, dir))) built.push([`/${dir}/${f.replace(/\.html$/, "")}`, `${dir}/${f}`]);
for (const [path, file] of built) {
  const noindex = /<meta name="robots" content="noindex"/.test(readFileSync(join(pub, file), "utf8"));
  const listed = locs.includes(`https://onesmallclick.io${path}`);
  check(noindex ? !listed : listed, `${path} ${noindex ? "(noindex) left out" : "listed"}`);
}
check(locs.includes("https://onesmallclick.io/") && !locs.some((l) => /\/(play|kit|admin|404)$/.test(l)), "the landing is listed; the game, /kit, /admin and the 404 page aren't");

// The footer links every destination guide.
const hp = await get("/how-to-play");
const dests = readdirSync(join(root, "content/facts")).map((f) => f.replace(/\.json$/, ""));
check(dests.every((d) => hp.text.includes(`href="/destinations/${d}"`)), `How to play's footer links ${dests.join(", ")}`);

// Real 404s, and the game's screens still load.
for (const path of ["/nonsense-page", "/milestones/nope", "/destinations/pluto", "/play/extra"]) {
  const r = await get(path);
  check(r.status === 404 && r.text.includes("Lost in space") && /noindex/.test(r.text), `${path}: 404 with Lost in space`);
}
check((await get("/nonsense-page", "HEAD")).status === 404, "HEAD /nonsense-page: 404");
for (const path of ["/play", "/map", "/upgrades", "/ranks", "/profile", "/log", "/sign-in", "/kit", "/admin", "/unsubscribe", "/c/abc123"]) {
  const r = await get(path);
  check(r.status === 200 && r.text.includes('<div id="root">'), `${path}: the game, 200`);
}
check((await get("/play", "HEAD")).status === 200, "HEAD /play: 200");

console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exit(fails ? 1 : 0);
