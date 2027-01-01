// Builds the plain HTML content pages (phase 7b) into public/, before Vite runs:
//   public/how-to-play.html            → /how-to-play        (the design's 1l)
//   public/milestones/<slug>.html      → /milestones/<slug>  (one fact page per milestone, every leg's from E3)
//   public/destinations/<stop>.html    → /destinations/<stop> (E4b part 1: a destination's 30 facts, one anchor each)
//   public/privacy.html, terms.html, contact.html → /privacy, /terms, /contact (8a; terms and contact from phase 9a)
//   public/landing.html                → / for new visitors (phase L1, scripts/landing.mjs; the Worker picks it)
//   public/tour.html, faq.html, about.html → /tour, /faq, /about (AD1b: content/tour.json, faq.json, about.json)
//   public/404.html, sitemap.xml       → the Worker's 404 page and /sitemap.xml (AD1a)
//   public/_journal.html               → the journal's page shell, filled in by worker/journal.ts (AD1c)
//   public/content.css                 → their stylesheet (the game's fonts, theme and kit, plus src/content/pages.css)
// The text is in the HTML itself, so search engines (and AdSense) can read it without running scripts.
// Content: content/milestones/<stop>.json, content/facts/<stop>.json and content/campaign.json. These outputs
// are generated, so they're git-ignored. A file Nav hasn't approved yet ("approved": null) still gets its pages,
// for checking, but they're marked noindex and say DRAFT (E3).
// Runs on `npm run dev` and `npm run build`. No dependencies: plain Node.

import { kmMi, milesInContent } from "../shared/units.ts";
import { landingPage } from "./landing.mjs";
import { ADS, ADS_ON, adHead, adSlot } from "./ads.mjs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const out = (p, text) => {
  const file = join(root, "public", p);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};

const jsonDir = (dir) =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith(".json"))
    // Phase M: every sentence a reader sees gets its miles (shared/units.ts); source quotes stay as written.
    .map((f) => milesInContent(JSON.parse(read(`${dir}/${f}`))));
const { stops, probes } = milesInContent(JSON.parse(read("content/campaign.json")));
const community = JSON.parse(read("content/community.json")); // the Discord invite (phase Q1b-1)
const crewRewards = JSON.parse(read("content/crew-rewards.json")); // phase S3
// Phase O1: every account as a text link in a new tab (Discord first), for the page footers.
const socialLinks = community.links.map((l) => `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${l.name}</a>`).join(" ");
// Every leg's milestones (E3), Mars first. `milestones` is the Mars leg's, for How to play.
const legs = jsonDir("content/milestones").sort((a, b) => (a.stop === "mars" ? -1 : b.stop === "mars" ? 1 : 0));
const milestones = legs.find((l) => l.stop === "mars").milestones;
// Every destination with its facts written.
const destinations = jsonDir("content/facts");
// AD1a (prompt 304): the site's own address, for canonical links and the sitemap (wrangler.jsonc SITE_URL).
const SITE = (read("wrangler.jsonc").match(/"SITE_URL":\s*"([^"]+)"/)?.[1] ?? "https://onesmallclick.io").replace(/\/$/, "");
// AD1a: every page's footer links each approved destination guide (crawlers reach them all from any page).
const destLinks = (cls = "") => destinations
  .filter((d) => d.approved)
  .sort((a, b) => stops.findIndex((s) => s.id === a.destination) - stops.findIndex((s) => s.id === b.destination)) // tour order
  .map((d) => `<a${cls ? ` class="${cls}"` : ""} href="/destinations/${d.destination}">${esc(nameOf(d.destination))}</a>`)
  .join(" ");
const stopOf = (id) => stops.find((s) => s.id === id);
const nameOf = (id) => stopOf(id)?.name ?? id;
/** The probe flying the leg to `id` ("OSC-2"), as shared/campaign.ts probeFor() picks it. */
const probeTagOf = (id) => {
  const s = stopOf(id);
  const from = Array.isArray(s?.from) ? s.from[0] : s?.from;
  const pid = s?.probe ?? stopOf(from)?.probe ?? "pathfinder";
  return (probes.find((p) => p.id === pid)?.name ?? "OSC-1").split(" ")[0];
};
const fromNameOf = (id) => {
  const f = stopOf(id)?.from;
  return Array.isArray(f) ? f.map(nameOf).join(" or ") : nameOf(f ?? "earth");
};
/** A milestone's distance for the pages: "1,000,000 km / …", or on a leg with two starts (J1) each start's, "… from Ceres · … from Vesta". */
const kmLine = (km, upper = false) =>
  typeof km === "number" ? kmMi(km) : Object.entries(km).map(([f, k]) => `${kmMi(k)} from ${upper ? nameOf(f).toUpperCase() : nameOf(f)}`).join(" · ");
const COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const DRAFT_NOTE = `<p class="page__note">DRAFT · waiting for approval. This page isn't indexed yet.</p>`;
// AD1b (prompt 307): `OSC_DRAFTS=1 npm run pages` (or `OSC_DRAFTS=1 npm run dev`) also shows the wording still waiting for
// Nav's OK, so he can read it in place. Never deploy with it: `npm run deploy` builds without it.
const SHOW_DRAFTS = process.env.OSC_DRAFTS === "1";
if (SHOW_DRAFTS && process.env.npm_lifecycle_event === "build") throw new Error("OSC_DRAFTS=1 is for reviewing only: unset it before npm run build or deploy");
const DRAFT_PART = `<p class="page__note">DRAFT · the sections below wait for approval and aren't live yet.</p>`;
// AD1b: the Grand Tour guide, the FAQ and About (one content file each, approved: the date Nav OKs it).
const tourCopy = JSON.parse(read("content/tour.json"));
const faqCopy = JSON.parse(read("content/faq.json"));
const aboutCopy = JSON.parse(read("content/about.json"));
// AD1c (prompt 312): the mission journal (worker/journal.ts renders it; this script writes only its page shell).
const journalCopy = JSON.parse(read("content/journal.json"));
const guidePages = [
  ["/tour", "Grand Tour", tourCopy, "content/tour.json"],
  ["/faq", "FAQ", faqCopy, "content/faq.json"],
  ["/about", "About", aboutCopy, "content/about.json"],
];
/** The footer links to the guide pages: only approved ones (all of them while reviewing drafts). */
const guideLinks = () =>
  guidePages
    .filter(([, , c]) => c.approved || SHOW_DRAFTS)
    .map(([href, label]) => `<a href="${href}">${label}</a>`)
    .concat(journalCopy.approved || SHOW_DRAFTS ? [`<a href="/journal">Journal</a>`] : [])
    .join("\n        ");
/** One titled window of plain paragraphs (AD1b's extra sections). */
const proseSection = (id, title, paras) => `      <section class="window prose" aria-labelledby="${id}">
        <h2 id="${id}" class="page__h2">${esc(title)}</h2>
${paras.map((p) => `        <p>${esc(p)}</p>`).join("\n")}
      </section>`;
const sourceItems = (list) => list.map((s) => `          <li><a href="${esc(s.url)}" rel="noopener">${esc(s.label)}</a></li>`).join("\n");
/** Each leg's postcard stamp (only Mars has one so far; the stamp icons come from PixelLab). */
const STAMP = { mars: "/sprites/mars-32.png" };
const gb = new Intl.NumberFormat("en-GB");
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// ---------- The stylesheet ----------

const css = [
  "src/styles/fonts.css",
  "src/styles/theme.css",
  "src/styles/base.css",
  "src/components/Window.css",
  "src/components/PixelButton.css",
  "src/components/Sky.css",
  "src/components/Postcard.css",
  "src/content/pages.css",
  "src/content/landing.css",
]
  .map((p) => `/* ${p} */\n${read(p)}`)
  .join("\n");
const cssVersion = createHash("sha256").update(css).digest("hex").slice(0, 10);

// ---------- Helpers ----------

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** A design icon (design/icons/*.svg, 9×9, currentColor) at a whole-number scale. */
const icon = (name, size = 18) =>
  read(`design/icons/${name}.svg`)
    .trim()
    .replace(/width="9" height="9"/, `width="${size}" height="${size}" aria-hidden="true" focusable="false"`);

/** The share row on pages people share (phase S1): plain links, filled in by a small script with this page's
 * own address, so they're right on workers.dev now and on onesmallclick.io later. Keep the links in step with
 * shared/share.ts channelHref(). Hidden until the script runs. */
function shareRow(text) {
  const apps = [
    ["wa", "WhatsApp"],
    ["x", "X"],
    ["fb", "Facebook"],
    ["rd", "Reddit"],
    ["tg", "Telegram"],
  ];
  return `      <section class="page-share" aria-labelledby="share-label" data-text="${esc(text)}" hidden>
        <h2 id="share-label" class="page__label">SHARE THIS PAGE</h2>
        <button type="button" class="pbtn pbtn--blue pbtn--block page-share__sheet" data-share="sheet" hidden>Share…</button>
        <div class="page-share__apps">
${apps.map(([v, label]) => `          <a class="pbtn pbtn--outline" data-share="${v}" target="_blank" rel="noopener noreferrer">${label}</a>`).join("\n")}
          <button type="button" class="pbtn pbtn--outline" data-share="copy">Copy link</button>
        </div>
        <p class="page-share__note" aria-live="polite"></p>
      </section>
      <script>
        (function () {
          var box = document.querySelector(".page-share");
          var url = location.origin + location.pathname;
          var text = box.getAttribute("data-text");
          var e = encodeURIComponent;
          var links = {
            wa: "https://wa.me/?text=" + e(text + " " + url),
            x: "https://x.com/intent/post?text=" + e(text) + "&url=" + e(url),
            fb: "https://www.facebook.com/sharer/sharer.php?u=" + e(url),
            rd: "https://www.reddit.com/submit?url=" + e(url) + "&title=" + e(text.slice(0, 280)),
            tg: "https://t.me/share/url?url=" + e(url) + "&text=" + e(text)
          };
          var count = function (v) {
            try {
              fetch("/api/share", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ m: "page", v: v }) }).catch(function () {});
            } catch (x) {}
          };
          var note = box.querySelector(".page-share__note");
          box.querySelectorAll("[data-share]").forEach(function (el) {
            var v = el.getAttribute("data-share");
            if (links[v]) el.href = links[v];
            el.addEventListener("click", function () {
              count(v);
              if (v === "copy") {
                navigator.clipboard.writeText(url).then(
                  function () { note.textContent = "Link copied. Paste it anywhere."; },
                  function () { note.textContent = "Couldn't copy. The link is " + url; }
                );
              } else if (v === "sheet") {
                navigator.share({ title: document.title, text: text, url: url }).catch(function () {});
              }
            });
          });
          if (navigator.share && matchMedia("(pointer: coarse)").matches) box.querySelector(".page-share__sheet").hidden = false;
          box.hidden = false;
        })();
      </script>`;
}

// `ads`: this page may carry the one ad slot (phase 9b; only How to play and the milestone and destination pages).
function page({ path, title, description, body, current, image = "default", share = null, noindex = false, ads = false }) {
  const nav = [
    ["/play", "Play"],
    ["/how-to-play", "How to play"],
    ["/log", "Mission log"],
  ]
    .map(([href, label]) => `<a href="${href}"${href === current ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("\n          ");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />${noindex ? '\n    <meta name="robots" content="noindex" />' : `\n    <link rel="canonical" href="${SITE}${esc(path)}" />`}
    <meta name="theme-color" content="#0e1a40" />
    <!-- Link previews (phase S1). The Worker makes these links absolute for the pages people share (worker/share.ts). -->
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="OneSmallClick" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${esc(path)}" />
    <meta property="og:image" content="/share/${esc(image)}.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="OneSmallClick, a pixel-art space game" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="/sprites/probe.png" type="image/png" />
    <link rel="icon" href="/app/app-192.png" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/app/apple-touch-180.png" />
    <link rel="preload" href="/fonts/pixelify-sans-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/jersey-10-digits.woff2" as="font" type="font/woff2" crossorigin />
    <!-- The saved theme, else the system setting (same key as the game: src/theme.ts). -->
    <script>
      (function () {
        var t = null;
        try { t = localStorage.getItem("osc-theme"); } catch (e) {}
        if (t !== "light" && t !== "dark") t = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
        document.documentElement.dataset.theme = t;
        try { var ts = localStorage.getItem("osc-text-size"); if (ts === "large" || ts === "larger") document.documentElement.dataset.textSize = ts; } catch (e) {} // V1: the text size (src/game/textSize.ts)
        if (t === "light") document.querySelector('meta[name="theme-color"]').setAttribute("content", "#b8dcff");
      })();
    </script>
    <style>
      html { background: #02040b; }
      html[data-theme="light"] { background: #e9eef7; }
    </style>
    <link rel="stylesheet" href="/content.css?v=${cssVersion}" />${ads ? adHead() : ""}
  </head>
  <body>
    <div class="sky sky--fixed" aria-hidden="true">
      <div class="sky__nebula"></div>
      <div class="sky__stars sky__stars--far"></div>
      <div class="sky__stars sky__stars--near"></div>
    </div>
    <div class="page" data-path="${esc(path)}">
      <header class="page__head">
        <a class="page__brand" href="/">OneSmallClick</a>
        <nav class="page__nav" aria-label="Site">
          ${nav}
          <button type="button" class="page__theme" id="theme-toggle">Light mode</button>
        </nav>
      </header>
      <main class="page__body" aria-labelledby="page-title">
${body}
${share ? shareRow(share) : ""}
      </main>${ads ? `\n${adSlot()}` : ""}
      <footer class="page__foot">
        <a href="/play">Play OneSmallClick</a>
        <a href="/how-to-play">How to play</a>
        <a href="/log">Mission log</a>
        ${guideLinks()}
        <span class="page__foot-dests"><span>Destinations:</span> ${destLinks()}</span>
        ${socialLinks}
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/contact">Contact</a>
      </footer>
    </div>
    <script>
      (function () {
        var b = document.getElementById("theme-toggle");
        var label = function () {
          b.textContent = document.documentElement.dataset.theme === "light" ? "Dark mode" : "Light mode";
          // The browser's own bar takes the top of the sky, in the planet's colours (prompt 350).
          document.querySelector('meta[name="theme-color"]').setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--sky-1").trim());
        };
        label();
        b.addEventListener("click", function () {
          var t = document.documentElement.dataset.theme === "light" ? "dark" : "light";
          document.documentElement.dataset.theme = t;
          try { localStorage.setItem("osc-theme", t); } catch (e) {}
          label();
        });
        // With no saved choice, follow the system setting live, as the game does.
        window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", function (e) {
          var saved = null;
          try { saved = localStorage.getItem("osc-theme"); } catch (x) {}
          if (saved === "light" || saved === "dark") return;
          document.documentElement.dataset.theme = e.matches ? "light" : "dark";
          label();
        });
      })();
    </script>
  </body>
</html>
`;
}

function milestoneList(list = milestones) {
  return `<ol class="milestones">
${list
  .map(
    (m) => `          <li><a href="/milestones/${m.slug}"><span class="milestones__n">${m.n}</span><span class="milestones__name">${esc(m.name)}</span><span class="milestones__km">${esc(kmLine(m.km))}</span></a></li>`,
  )
  .join("\n")}
        </ol>`;
}

// ---------- How to play (1l) ----------

const fairplay = JSON.parse(read("content/fairplay.json"));
const steps = [
  ["up", false, "Tap THRUST", "Every tap from every player pushes the same probe toward Mars."],
  ["signal", true, "Keep the signal alive", "If the timer hits zero the probe goes quiet. Anyone can Ping once a day to reset it."],
  ["check", false, "Vote the route", "One crew vote a day: faster, safer, or a detour for a postcard."],
  ["bolt", false, "Upgrade your thrusters", "They keep pushing while you're away, for up to 8 hours."],
  // Phase F1a: fresh engines each day (content/fairplay.json).
  ["up", false, fairplay.howToTitle, fairplay.howToText],
];

// The early-access note (prompts 82-83, content/beta.json), until launch. The pages are rebuilt on every deploy.
const beta = JSON.parse(read("content/beta.json"));
function betaNote() {
  if (Date.now() >= Date.parse(beta.endsAt)) return "";
  return `      <aside class="window beta-note" aria-labelledby="beta-title">
        <h2 id="beta-title" class="beta-note__title">${esc(beta.title)}</h2>
${beta.body.map((p) => `        <p class="page__note">${esc(p)}</p>`).join("\n")}
        <a class="pbtn pbtn--orange beta-note__cta" href="/sign-in">${esc(beta.signIn)}</a>
      </aside>`;
}

const howToPlay = page({
  ads: true,
  path: "/how-to-play",
  current: "/how-to-play",
  title: "How to play · OneSmallClick",
  description:
    "How OneSmallClick works: everyone taps THRUST to push one shared probe from Earth to Mars, keeps its signal alive with a daily Ping, and votes on the route.",
  body: `      <div>
        <p class="page__label">HOW TO PLAY</p>
        <h1 id="page-title" class="page__title">One probe.<br />Everyone's taps.</h1>
      </div>
      <ol class="steps">
${steps
  .map(
    ([ic, orange, title, text], i) => `        <li class="window step">
          <span class="step__icon${orange ? " step__icon--orange" : ""}">${icon(ic)}</span>
          <div>
            <h2 class="step__title"><span class="step__n${orange ? " step__n--orange" : ""}">${i + 1}</span> ${esc(title)}</h2>
            <p class="step__text">${esc(text)}</p>
          </div>
        </li>`,
  )
  .join("\n")}
      </ol>
${betaNote()}
      <p class="page__note">The big date on the home screen moves with all of us. More play, sooner arrival.</p>
      <p class="page__note">Every day the crew has a goal, set at 00:00 UTC from the last week's pace. Reach it together and everyone who pushed that day gets 10% of their km as credits.</p>
      <p class="page__note">${esc(crewRewards.howToPlay)}</p>
      <p class="page__note">Text too small? Your profile has a Text size setting: Normal, Large or Larger. It's kept on each device.</p>
      <p class="page__note">Sound is off until you turn it on with the speaker at the top of the game (or in your profile, which also has separate Sound effects and Music volumes). Your choice is kept on each device.</p>
      <p class="page__note">Chat with the rest of the crew, and follow the big moments (milestones, arrivals, the vote), on <a href="${community.discordInvite}" rel="noopener noreferrer">${community.discordName}</a>.</p>
      <p class="page__note">Find us on ${community.links.filter((l) => l.id !== "discord").map((l) => `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${l.name}</a>`).join(", ")}.</p>
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Start pushing</a>
      <section aria-labelledby="milestones-title">
        <h2 id="milestones-title" class="page__h2">Six milestones on the way</h2>
        <p class="page__note">Each one unlocks a postcard and a fact from the flight deck.</p>
        ${milestoneList()}
      </section>`,
});

// ---------- One fact page per milestone ----------

function factPage(leg, m, i) {
  const list = leg.milestones;
  const prev = list[i - 1];
  const next = list[i + 1];
  const card = String(m.n).padStart(2, "0");
  const dest = nameOf(leg.stop);
  const from = fromNameOf(leg.stop);
  const stamp = STAMP[leg.stop];
  const count = COUNT_WORDS[list.length] ?? String(list.length);
  // AD1b: the deeper sections and their sources, once Nav approves the leg's (moreApproved).
  const showMore = Boolean(m.more?.length) && Boolean(leg.moreApproved || SHOW_DRAFTS);
  const sources = showMore ? [...m.sources, ...(m.moreSources ?? [])] : m.sources;
  const guide = destinations.find((d) => d.destination === leg.stop && d.approved);
  return page({
    path: `/milestones/${m.slug}`,
    image: existsSync(join(root, "public", "share", `milestone-${m.slug}.png`)) ? `milestone-${m.slug}` : "default",
    share: `${/[.!?]$/.test(m.title) ? m.title : `${m.title}.`} The crew flying one probe to ${dest} got this far. Help push it on:`,
    title: `${m.name}: milestone ${m.n} of ${list.length} · OneSmallClick`,
    description: m.description,
    noindex: !leg.approved,
    ads: Boolean(leg.approved),
    body: `      <div>${leg.approved ? "" : `\n        ${DRAFT_NOTE}`}
        <p class="page__label page__label--orange">${leg.stop === "mars" ? "" : `${esc(from.toUpperCase())} → ${esc(dest.toUpperCase())} · `}MILESTONE ${m.n} OF ${list.length} · ${typeof m.km === "number" ? `${kmMi(m.km).toUpperCase()} FROM ${esc(from.toUpperCase())}` : esc(kmLine(m.km, true).toUpperCase())}</p>
        <h1 id="page-title" class="page__title">${esc(m.name)}</h1>
      </div>
      <section class="window window--orange fact" aria-labelledby="fact-label">
        <h2 id="fact-label" class="fact__label">FROM THE FLIGHT DECK</h2>
        <p>${esc(m.fact)}</p>
        <p>${esc(m.sub)}</p>
      </section>
      <figure class="postcard">
        <div class="postcard__photo">
          ${
            m.postcard
              ? `<img class="postcard__img" src="${esc(m.postcard.image)}" alt="${esc(m.postcard.alt)}" width="596" height="368" decoding="async" /><span class="postcard__credit">${esc(m.postcard.credit)}</span>`
              : `<p class="postcard__soon">Postcard photo coming soon</p>`
          }
          ${stamp ? `<div class="postcard__stamp" aria-hidden="true"><img src="${stamp}" alt="" width="32" height="32" /></div>` : ""}
        </div>
        <figcaption class="postcard__caption"><span>Wish you were here. — ${probeTagOf(leg.stop)}</span><span class="postcard__no num">POSTCARD ${card}</span></figcaption>
      </figure>
      <section class="window prose" aria-label="About this milestone">
${m.page.map((p) => `        <p>${esc(p)}</p>`).join("\n")}
      </section>${
  showMore
    ? `${leg.moreApproved ? "" : `\n      ${DRAFT_PART}`}\n${m.more.map((s, k) => proseSection(`more-${k}`, s.h, s.p)).join("\n")}`
    : ""
}
      <section class="sources" aria-labelledby="sources-title">
        <h2 id="sources-title">Sources</h2>
        <ul>
${sourceItems(sources)}${
  m.postcard ? `\n          <li><a href="${esc(m.postcard.source)}" rel="noopener">The postcard photo: ${esc(m.postcard.credit)}, NASA Image and Video Library</a></li>` : ""
}
        </ul>
      </section>
      <nav class="page__links" aria-label="Milestones">
        ${prev ? `<a href="/milestones/${prev.slug}">← ${prev.n}. ${esc(prev.name)}</a>` : "<span></span>"}
        ${next ? `<a href="/milestones/${next.slug}">${next.n}. ${esc(next.name)} →</a>` : "<span></span>"}
      </nav>${guide ? `\n      <p class="page__note"><a href="/destinations/${leg.stop}">The ${esc(dest)} guide →</a></p>` : ""}
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Help push the probe</a>
      <section aria-labelledby="milestones-title">
        <h2 id="milestones-title" class="page__h2">All ${count} milestones${leg.stop === "mars" ? "" : ` to ${esc(dest)}`}</h2>
        ${milestoneList(list)}
      </section>`,
  });
}

// ---------- One page per destination's facts (E4b part 1, prompts 49–50) ----------

/** The 32px icon each destination has (the Destination file card uses the same). */
const DEST_ICON = { mars: "/sprites/mars-32.png" };

function destinationPage(d) {
  const name = nameOf(d.destination);
  const total = d.facts.length;
  const iconSrc = DEST_ICON[d.destination];
  // AD1b: the guide above the facts (overview, getting there, missions, the leg's milestones), once Nav approves it.
  const g = d.guide && (d.guideApproved || SHOW_DRAFTS) ? d.guide : null;
  const leg = legs.find((l) => l.stop === d.destination && l.approved);
  const guideHtml = g
    ? `${d.guideApproved ? "" : `\n      ${DRAFT_PART}`}
${proseSection("guide-overview", `${name} at a glance`, g.overview)}
${proseSection("guide-getting-there", "Getting there", g.gettingThere)}
      <section class="window prose" aria-labelledby="guide-missions">
        <h2 id="guide-missions" class="page__h2">${esc(g.missionsTitle ?? "Missions that went there")}</h2>
        <ol class="dest-missions">
${g.missions
  .map((m) => `          <li><span class="dest-missions__year num">${m.year}</span> <span><a href="${esc(m.source.url)}" rel="noopener">${esc(m.name)}</a>: ${esc(m.text)}</span></li>`)
  .join("\n")}
        </ol>
      </section>${
        leg
          ? `
      <section aria-labelledby="guide-milestones">
        <h2 id="guide-milestones" class="page__h2">The milestones on the way</h2>
        ${milestoneList(leg.milestones)}
      </section>`
          : ""
      }
      <section class="sources" aria-labelledby="guide-sources">
        <h2 id="guide-sources">Sources for this guide</h2>
        <ul>
${sourceItems(g.sources)}
        </ul>
      </section>
      <h2 class="page__h2">${total} facts about ${esc(name)}</h2>`
    : "";
  return page({
    path: `/destinations/${d.destination}`,
    image: existsSync(join(root, "public", "share", `destination-${d.destination}.png`)) ? `destination-${d.destination}` : "default",
    share: `${total} facts about ${name}, from the crew flying one probe there:`,
    title: g ? `${name}: a guide and ${total} facts · OneSmallClick` : `${total} facts about ${name} · Destination file · OneSmallClick`,
    description: g
      ? `A guide to ${name}: what it's like, how long it takes to get there, the missions that went there, and ${total} facts checked against NASA.`
      : `${total} fun facts about ${name}, each checked against NASA, from OneSmallClick's Destination file: one a day while the crew flies there.`,
    noindex: !d.approved,
    ads: Boolean(d.approved),
    body: `      <div>${d.approved ? "" : `\n        ${DRAFT_NOTE}`}
        <p class="page__label page__label--orange dest-page__label">${iconSrc ? `<img src="${iconSrc}" alt="" width="32" height="32" />` : ""}DESTINATION FILE · ${esc(name.toUpperCase())}</p>
        <h1 id="page-title" class="page__title">${g ? `${esc(name)}: the guide` : `${total} facts about ${esc(name)}`}</h1>
      </div>${guideHtml}
      <p class="page__note">While the crew flies ${probeTagOf(d.destination)} to ${esc(name)}, the game home shows one of these each day, with a new one at 00:00 UTC. Every fact was checked against the NASA page linked under it on ${longDate.format(new Date(d.checked))}.</p>
      <ol class="dest-facts">
${d.facts
  .map(
    (f) => `        <li id="fact-${f.n}" class="window dest-fact">
          <p class="dest-fact__n num">Fact ${f.n} of ${total}</p>
          <p class="dest-fact__text">${esc(f.fact)}</p>
          <p class="dest-fact__source">Source: <a href="${esc(f.source.url)}" rel="noopener">${esc(f.source.label)}</a>, which says: “${esc(f.quote)}”</p>
        </li>`,
  )
  .join("\n")}
      </ol>
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Help push the probe</a>`,
  });
}

// ---------- Who runs the site (phase 9a, prompt 54) ----------

// The contact address moves to an @onesmallclick.io one after payday (docs/todo.md, "Payday").
const OPERATOR = { name: "websitesbynavee.co.uk", url: "https://websitesbynavee.co.uk" };
const CONTACT_EMAIL = "privacy@onesmallclick.io"; // Email Routing sends it to onesmallclick@gmail.com (O1; prompt 152 before)
const mailto = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;
const SUPPORT_EMAIL = "support@onesmallclick.io"; // phase O1: both go to the game's own inbox (Email Routing)
const supportMailto = `<a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>`;
const operatorLink = `<a href="${OPERATOR.url}" rel="noopener">${OPERATOR.name}</a>`;
const LEGAL_UPDATED = "15 December 2026"; // S3 (prompt 255): the crew-network flag added to the crew rules
// The privacy page: phase S1 (crew links and share counts), then phase A2a (moderation records, appeals).
// Phase 9b: once ads are on, the date Nav approved the ads wording (content/ads.json).
const PRIVACY_UPDATED =
  ADS_ON && ADS.privacyApproved
    ? new Date(`${ADS.privacyApproved}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : "15 December 2026";

/** A page of titled sections in windows (privacy, terms): paragraphs are trusted HTML; an optional third item is an anchor id. */
function sectionsHtml(id, sections) {
  return sections
    .map(
      ([title, paras, anchor], i) => `      <section class="window prose"${anchor ? ` id="${anchor}"` : ""} aria-labelledby="${id}-${i}">
        <h2 id="${id}-${i}" class="page__h2">${esc(title)}</h2>
${paras.map((p) => `        <p>${p}</p>`).join("\n")}
      </section>`,
    )
    .join("\n");
}

// ---------- Terms (phase 9a) ----------

const termsSections = [
  [
    "Who runs OneSmallClick",
    [
      `OneSmallClick is a free browser game run by ${operatorLink}. Questions, problems or anything else: ${mailto}, or see the <a href="/contact">contact page</a>.`,
      "By playing you agree to these terms. They're written to be read, not to trip anyone up.",
    ],
  ],
  [
    "The game",
    [
      "Everyone pushes the same probe. The mission, its route, the votes and the numbers behind them can change as we balance the game, and a mission can be reset or paused (for example once, at launch, when the test mission restarts and everyone keeps their progress).",
      "Credits, upgrades, badges, medals and names are part of the game only. They have no money value and can't be sold or swapped for anything.",
      "There's nothing to buy. We may show ads in marked slots on some pages; the <a href=\"/privacy\">privacy page</a> says what that means for your data.",
    ],
  ],
  [
    "Crew rules",
    [
      "Push with your own taps. No auto-clickers, bots, scripts or anything else that taps for you.",
      "One player, one account. Don't use extra accounts or devices to farm km, pings, votes or crew-link recruits.",
      "Be kind: in your name, on Discord and anywhere else you meet the crew.",
      "Don't attack, overload or try to break into the game or the people who play it.",
      "To keep this fair the game limits taps per second, checks pings and votes for bots, and caps pings and votes from one network each day.",
    ],
    "crew-rules",
  ],
  [
    "If the rules are broken",
    [
      "The game flags some things for mission control to look at: a name players have reported, taps at the cap for hours on end (an autoclicker), lots of new players from one network in a day, a brand-new account shooting up the board, repeated failed bot checks, and a crew reward where both players were on one network. A flag on its own does nothing to you.",
      "Mission control looks at what happened (nothing happens automatically) and may, depending on how serious it is:",
      "<strong>Warn you:</strong> a message you tap OK on next time you play. It stays on your record. <strong>Pause your account</strong> for 1, 3, 7 or 14 days: you can look around, but taps, auto-thrust, pings, votes, upgrades and shares don't count, and it ends by itself. <strong>Hide you from the leaderboards:</strong> you still play and help the probe, but your name is off the boards. <strong>Ban the account</strong> and its devices, until we lift it; for a short time (at most 7 days) the network it plays from too. <strong>Remove km</strong> earned by cheating from the leaderboards, and if needed from the probe.",
      "You're always told: the game shows what was done and why. There are no secret bans.",
    ],
  ],
  [
    "Appeals",
    [
      "If you think we got it wrong, use “Report a bug or idea” and pick <strong>Appeal</strong> (the paused and ban screens have a button for it), or ask on Discord. Say which decision and why. Every appeal is read, and a decision can be lifted or undone.",
    ],
  ],
  [
    "Your account",
    [
      "Signing in is optional. Crew names are generated, so nobody can pick an offensive one, and we keep a list of words no name may contain. If a name on the leaderboard looks rude or hurtful, tap it and pick <strong>Report name</strong>; mission control can change it. Keep your sign-in to yourself.",
      "You can delete your account at any time from the sign-in page. The km you pushed stay in the mission, without your name.",
    ],
  ],
  [
    "Age",
    [
      "Anyone can play as a guest. If you're under 13, ask a parent or guardian before you sign in. (Google accounts need you to be 13 or older in most countries anyway.)",
    ],
  ],
  [
    "Facts and content",
    [
      "Every fact in the game links to the source we checked it against. If you spot a mistake, please tell us and we'll fix it.",
      "The game's art, text and code belong to OneSmallClick, apart from the parts other people made and licensed: the fonts (Pixelify Sans and Jersey 10, SIL Open Font License) and the pixel flags (from flag-icons, MIT licence).",
    ],
  ],
  [
    "No guarantees",
    [
      "We run OneSmallClick as well as we can, but it's provided as it is: it may be down, slow or wrong at times, and progress can be lost if something breaks.",
      "As far as the law allows, we aren't responsible for losses from using it, or from not being able to. Nothing here takes away rights you have under UK consumer law.",
    ],
  ],
  [
    "Changes",
    [
      `If these terms change, this page changes too, with a new date. Last updated ${LEGAL_UPDATED}. These terms are under the law of England and Wales.`,
    ],
  ],
];

const terms = page({
  path: "/terms",
  current: "/terms",
  title: "Terms · OneSmallClick",
  description: "The terms for playing OneSmallClick: who runs it, playing fair, accounts, age, and what we can and can't promise.",
  body: `      <div>
        <p class="page__label">TERMS</p>
        <h1 id="page-title" class="page__title">Playing OneSmallClick</h1>
      </div>
      <p class="page__note">The short version: it's free, play fair, under-13s ask a parent before signing in, and things can change as we balance the game. Updated ${LEGAL_UPDATED}.</p>
${sectionsHtml("terms", termsSections)}
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Back to the mission</a>`,
});

// ---------- Contact (phase 9a) ----------

const contact = page({
  path: "/contact",
  current: "/contact",
  title: "Contact · OneSmallClick",
  description: "How to get in touch about OneSmallClick: support@onesmallclick.io for bugs, feedback and account help, privacy@onesmallclick.io for your data.",
  body: `      <div>
        <p class="page__label">CONTACT</p>
        <h1 id="page-title" class="page__title">Mission control</h1>
      </div>
      <section class="window prose" aria-labelledby="contact-0">
        <h2 id="contact-0" class="page__h2">Email</h2>
        <p><strong>${supportMailto}</strong>: feedback, complaints and help with your account.</p>
        <p><strong>${mailto}</strong>: your data (a copy of it, or deleting it) and privacy questions.</p>
        <p>OneSmallClick is run by ${operatorLink}. One person reads every message, so replies can take a few days.</p>
      </section>
      <section class="window prose" aria-labelledby="contact-1">
        <h2 id="contact-1" class="page__h2">Good things to write about</h2>
        <p>A bug: what you did, what happened, and your phone or browser.</p>
        <p>A fact that looks wrong: which one, and a source if you have it. Every fact links to the page we checked it against.</p>
        <p>Your data: a copy of it, or a question about it. To delete your account straight away, use the <a href="/sign-in">sign-in page</a>. More on the <a href="/privacy">privacy page</a>.</p>
        <p>Cheating you've spotted, ideas for the route, or anything else.</p>
        <p>Quicker for a bug or an idea: <a href="/play?feedback">Report a bug or idea</a> in the game, from the link at the bottom of every game page.</p>
      </section>
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Back to the mission</a>`,
});

// ---------- Privacy (phase 8a: sign-in starts storing email addresses) ----------

const privacySections = [
  [
    "Who runs OneSmallClick",
    [
      `OneSmallClick is run by ${operatorLink}, which decides what's collected and why (the “data controller”). For anything about your data, email ${mailto}.`,
    ],
  ],
  [
    "Playing as a guest",
    [
      "The first time you open the game, your browser gets a random device id in a cookie (osc_device). It's signed so nobody can fake it, and it holds nothing about you. It lasts up to 400 days.",
      "With it we keep your generated name (like orbit_otter), the country Cloudflare's network says you're visiting from (the country only, worked out once when the id is made), when you first and last played, and your game: the km and THRUST clicks you push each day, your pings and votes, your credits, upgrades and patches, the badges you earn, and the legs you helped on (your passport stamps), and the sky, THRUST trail and probe paint you picked. For the Night Shift badge, the game checks the time zone Cloudflare’s network gives for your connection while you tap; it isn’t stored.",
      "When you Ping or vote, the game counts how many pings and votes came from your network that day, so one person can't cast dozens from lots of devices (the limit is 50 of each). Your network address isn't stored: it's mixed with a secret and the date, and only that scrambled result is kept, for two days.",
      "To see how the game is doing, we also keep, for each device: how many minutes a day you actively play (the 2 minutes after each tap or purchase count), for 90 days; and, from your first visit, where you came from (a word from the link you opened, like ?from=tiktok, or the name of the site that sent you, like reddit.com, never the full address), whether it's a phone, tablet or computer, and whether you've opened the installed app. Only totals are ever looked at, never one player's.",
      "Your browser also keeps a few things for itself: your light or dark theme, text size and sound settings, the sky and trail you picked, a copy of the probe's position so the page opens fast, which milestone moments you've already seen, and where you first came from until the game has it.",
    ],
  ],
  [
    "Signing in",
    [
      "Signing in is optional. If you sign in with an email link, we keep your email address. If you sign in with Google, we keep your email address and Google's id for your account, and nothing else from Google: no name, no photo, no contacts.",
      "Your account also has its generated crew name and a country (detected when the account is made; you can change it once). A sign-in cookie (osc_session) keeps you signed in for up to 90 days; a short cookie (osc_oauth) lasts 10 minutes while you're away at Google.",
      "When you make an account, we note which of our sign-in links brought you (for example the leaderboard's), so we can tell which ones help; a short cookie (osc_from) carries that for up to an hour. Only counts are ever looked at.",
      "A sign-in link is stored only as a scrambled code (a hash), and it stops working after one use or 15 minutes.",
      "Anyone can play as a guest. If you're under 13, ask a parent or guardian before you sign in.",
    ],
  ],
  [
    "Sharing",
    [
      "The first time you share, you get a crew link (like /c/k7p2qx). Its code is random: it isn't your name or your email. Anyone who opens it sees your crew name, and the link preview shows the km you've pushed.",
      "We count shares and crew-link visits per day, by what was shared and where (WhatsApp, X and so on), as plain totals with nothing about who shared or who visited.",
      "When someone new starts playing through your crew link, we note that their device came through your link, so we can count your recruits. You see how many recruits you have and the km they've pushed, never who they are.",
      "Crew rewards: while a recruit is being checked for a crew reward (up to 14 days after they arrive), we keep, for them and for the player who brought them, a one-way code made from their network each day they play (the same kind as the daily ping and vote limits, changing every day; it can't be turned back into the address), for 21 days. If both played from the same network on the same day, there's no reward and mission control sees a flag. The rewards themselves are inbox gifts and cosmetics, kept with your game.",
      "The share buttons are plain links: no WhatsApp, X, Facebook, Reddit or Telegram scripts run on our pages. Those apps only see what you choose to send.",
    ],
  ],
  [
    "Feedback",
    [
      "When you use “Report a bug or idea”, we keep what you write, which kind it is (bug, idea or other), the page you sent it from, your screen size and your browser (its user agent), so we can fix the problem. Nothing else about you comes with it.",
      "If you're signed in and tick “contact me”, we keep a link to your account so we can reply to its email address. Deleting your account removes that link.",
      "Each report is kept until we've dealt with it, then deleted 90 days later. It uses Turnstile and the same per-network daily count as Ping and the vote (20 reports a day).",
      "An <strong>appeal</strong> is sent with who you are in the game (your account, or your device if you're a guest), even without “contact me”, so we can find your record.",
    ],
  ],
  [
    "Moderation records",
    [
      "If mission control warns, pauses, hides or bans a player (see the <a href=\"/terms#crew-rules\">crew rules</a>), we keep a record: what was done, the reason, when, until when, and when a warning was acknowledged. Records are kept for 1 year; a ban or hide that's still in force is kept while it is. Every action by mission control is also kept in an admin log for 1 year.",
      "A ban can also cover the network it's played from, for at most 7 days. We never keep network addresses: when a banned player next visits, we keep a one-way code made from their network (it can't be turned back into the address) until the network ban ends, so other devices on that network can be stopped too.",
    ],
  ],
  [
    "Flags and name reports",
    [
      "If you report a name from the leaderboard, we keep that your account reported it, and when, so each player reports a name only once (up to 10 reports a day). The player isn't told who reported them.",
      "The game also raises flags for mission control to look at (see the <a href=\"/terms#crew-rules\">crew rules</a>): what was noticed, the player it's about, and the evidence (for example the hours someone tapped at the cap). A flag does nothing by itself. Flags and name reports are kept for 1 year, like moderation records.",
      "To spot many new players from one network, we keep, for each new device or account, a one-way code made from its network that changes every day (the same kind we use for the daily ping and vote limits; it can't be turned back into the address), for 7 days. We also count failed bot checks per device per day, for 7 days.",
    ],
  ],
  [
    "Messages from mission control",
    [
      "Mission control can send messages to your in-game inbox (the envelope at the top of the game), to you or to all the crew. We keep each message, when you opened it, and whether you collected any gift it carried (credits or a badge), for 90 days, then delete them.",
      "Mission control can also post an announcement to everyone: a banner at the top of the game, an alert to browsers with “News from mission control” on, and a post in our Discord channel. Announcements carry no personal details. We keep each one for 90 days, then delete it. Closing a banner is remembered only on your device.",
    ],
  ],
  [
    "Crew emails (mission updates)",
    [
      "If you have an account, you can ask for mission updates by email: when the probe passes halfway, when its landing burn starts, and when it arrives, a few a month. It's off unless you tick the box (when you pick your name, on a card in the game, or on your account page). We keep whether you said yes or no, when, and where you said it, as our record of your choice, and which mission emails we've sent you, so nobody gets the same one twice.",
      "They're sent with Cloudflare's Email Service from crew@onesmallclick.io, separately from sign-in links. Every one has a link to stop them that works without signing in, and your mail app's own Unsubscribe button works too. You can also turn them off on your account page. There are no tracking pixels and no tracked links. Deleting your account deletes all of this.",
    ],
  ],
  [
    "Alerts and installing the app",
    [
      "If you turn on alerts, your browser gives us a push address: a web address from its own push service (Google's, Mozilla's, Microsoft's or Apple's). We keep it with a link to your device (and your account, if you're signed in), your four on/off switches, and how many alerts we sent you today, so we can send only the alerts you chose, at most 3 a day.",
      "An alert is sent through that push service, which sees that a notification was sent but not what it says: the text isn't sent with it. Your browser asks our server what to show.",
      "Turning alerts off, or deleting your account, deletes the address. We also delete it when the push service says your browser has gone. “Send me a test alert” works once an hour.",
      "Installing the game as an app adds an icon to your home screen. The game keeps one small page on your device, to show when you're offline, and nothing else.",
    ],
  ],
  [
    "Discord",
    [
      "We run a Discord server for the crew. A bot posts the big moments there: milestones, arrivals, the daily vote and its result, the landing burn, the signal's final hour, and the crew goal. A post can name the player who saved the signal, by their crew name, never an email.",
      "The invite link takes you to Discord, which has its own privacy policy. Nothing you do in the game is sent to Discord, and we don't know who you are on it.",
    ],
  ],
  [
    "What other players see",
    [
      "Your crew name, never your email. It can appear in the mission log (for example “Signal restored by orbit_otter”), and on the leaderboards (signed-in players only; the countries board counts everyone’s km by country, without names), and in the mission credits when they arrive.",
    ],
  ],
  [
    "Who else handles it",
    [
      "Cloudflare runs the whole site: the pages, the game server and the database. Its network handles your IP address to deliver the site, and the game server keeps short-lived logs for fixing problems.",
      "Alerts are delivered by your browser's own push service (for example Google's, Mozilla's, Microsoft's or Apple's), only if you turn them on.",
      "Ping, the daily vote, the email sign-in and the feedback form use Cloudflare Turnstile, an invisible check that you're not a bot. It runs in your browser and Cloudflare processes signals from it for that check only. See Cloudflare's <a href=\"https://www.cloudflare.com/turnstile-privacy-policy/\" rel=\"noopener\">Turnstile Privacy Addendum</a>.",
      "Sign-in emails are sent with Cloudflare's Email Service. Google sees that you signed in to OneSmallClick if you use “Continue with Google”.",
      "The database is backed up by Cloudflare, and as encrypted copies in our private Google Drive, in case something goes wrong with either. The copies are locked with a key only we hold, so Google can't read them, and each is deleted after 90 days. We also keep save states of each player's progress (taken each day you play, at big moments such as handing over the shift or a leg arriving, and before we fix anything on an account, so a mistake can be put right), stored with Cloudflare and deleted after 90 days.",
      ADS_ON
        ? ADS.privacy.noTrackers
        : "There are no ads, no analytics trackers and no Google scripts on our pages. We never sell your data and never post anything for you.",
    ],
  ],
  // Phase 9b: the Ads section, only once ads are on (content/ads.json).
  ...(ADS_ON ? [[ADS.privacy.title, ADS.privacy.paragraphs, "ads"]] : []),
  [
    "Your choices",
    [
      "Sign out at any time: your progress stays with your account, and the device carries on as a new guest.",
      "Delete your account from the sign-in page: your email, name, account progress, passport stamps and cosmetics are deleted straight away, and your name comes off the mission credits. Backups roll off on their own: Cloudflare's within 30 days, and our encrypted copies and save states within 90 days. The km you pushed stay in the mission without your name.",
      `For a copy of your data, or anything else about privacy, email ${mailto}.`,
    ],
  ],
];

const privacy = page({
  path: "/privacy",
  current: "/privacy",
  title: "Privacy · OneSmallClick",
  description: "What OneSmallClick stores about you, why, who else handles it, and how to delete it.",
  body: `      <div>
        <p class="page__label">PRIVACY</p>
        <h1 id="page-title" class="page__title">What we keep, and why</h1>
      </div>
      <p class="page__note">The short version: a random id for your device, your game, and your email only if you sign in. Updated ${PRIVACY_UPDATED}.</p>
${sectionsHtml("privacy", privacySections)}
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Back to the mission</a>`,
});

// ---------- AD1b (prompt 307): the Grand Tour guide, the FAQ and About ----------

const draftHead = (c) => (c.approved ? "" : `\n        ${DRAFT_NOTE}`);

/** The tour's stops: every stop whose leg's milestones are approved, in route order. */
const tourStops = stops.filter((s) => legs.some((l) => l.stop === s.id && l.approved));
const tour = page({
  path: "/tour",
  current: null,
  title: `${tourCopy.title} · OneSmallClick`,
  description: tourCopy.description,
  noindex: !tourCopy.approved,
  body: `      <div>${draftHead(tourCopy)}
        <p class="page__label">THE ROUTE</p>
        <h1 id="page-title" class="page__title">${esc(tourCopy.title)}</h1>
      </div>
      <section class="window prose" aria-label="About the Grand Tour">
${tourCopy.intro.map((p) => `        <p>${esc(p)}</p>`).join("\n")}
      </section>
      <ol class="tour">
${tourStops
  .map((s) => {
    const leg = legs.find((l) => l.stop === s.id);
    const hasGuide = destinations.some((d) => d.destination === s.id && d.approved);
    const km = typeof s.distanceKm === "number" ? `${kmMi(s.distanceKm)} from ${fromNameOf(s.id)}` : kmLine(s.distanceKm);
    return `        <li class="window tour__stop">
          <p class="page__label page__label--orange">MISSION ${s.mission} · ${esc(probeTagOf(s.id))} · ${esc(km.toUpperCase())}</p>
          <h2 class="page__h2">${hasGuide ? `<a href="/destinations/${s.id}">${esc(s.name)}</a>` : esc(s.name)}</h2>
          <p>${esc(tourCopy.stops[s.id] ?? "")}</p>
          <p><a href="/milestones/${leg.milestones[0].slug}">Its ${COUNT_WORDS[leg.milestones.length] ?? leg.milestones.length} milestones →</a></p>
        </li>${s.branchVote?.every((id) => tourStops.some((t) => t.id === id)) ? `\n        <li class="tour__vote"><p class="page__note">${esc(tourCopy.vote)}</p></li>` : ""}`;
  })
  .join("\n")}
      </ol>
      <p class="page__note">${esc(tourCopy.later)}</p>
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Join the crew</a>`,
});

const LAUNCHED = Date.now() >= Date.parse(beta.endsAt);
const faqItems = faqCopy.items
  .filter((it) => !(it.untilLaunch && LAUNCHED))
  .map((it) => ({ q: it.q, a: it.a.replace("{fairplay}", fairplay.howToText) }));
// FAQPage structured data, so search can show the answers (escaped for a <script> block).
const faqLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqItems.map((it) => ({ "@type": "Question", name: it.q, acceptedAnswer: { "@type": "Answer", text: it.a } })),
}).replace(/</g, "\\u003c");
const faq = page({
  path: "/faq",
  current: null,
  title: `${faqCopy.title} · OneSmallClick`,
  description: faqCopy.description,
  noindex: !faqCopy.approved,
  body: `      <div>${draftHead(faqCopy)}
        <p class="page__label">FAQ</p>
        <h1 id="page-title" class="page__title">${esc(faqCopy.title)}</h1>
      </div>
${faqItems.map((it, i) => proseSection(`faq-${i}`, it.q, [it.a])).join("\n")}
      <script type="application/ld+json">${faqLd}</script>
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Start pushing</a>`,
});

/** About's paragraphs, with the studio, the support address and Discord as links. */
const aboutPara = (p) =>
  esc(p)
    .replace("websitesbynavee.co.uk", operatorLink)
    .replace(SUPPORT_EMAIL, supportMailto)
    .replace(/\bDiscord\b/, `<a href="${community.discordInvite}" rel="noopener noreferrer">Discord</a>`);
const about = page({
  path: "/about",
  current: null,
  title: `${aboutCopy.title} · OneSmallClick`,
  description: aboutCopy.description,
  noindex: !aboutCopy.approved,
  body: `      <div>${draftHead(aboutCopy)}
        <p class="page__label">ABOUT</p>
        <h1 id="page-title" class="page__title">${esc(aboutCopy.title)}</h1>
      </div>
      <section class="window prose" aria-label="About OneSmallClick">
${aboutCopy.paragraphs.map((p) => `        <p>${aboutPara(p)}</p>`).join("\n")}
      </section>
      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Play OneSmallClick</a>`,
});

// AD1a (prompt 304): the page the Worker sends, with a 404 status, for an address that's neither a game screen nor a
// content page (worker/notfound.ts). Wording approved by Nav, prompt 304.
const notFound = page({
  path: "/404",
  current: null,
  title: "Lost in space · OneSmallClick",
  description: "There's nothing at this address.",
  noindex: true,
  body: `      <div>
        <p class="page__label">404</p>
        <h1 id="page-title" class="page__title">Lost in space</h1>
      </div>
      <p class="page__note">There's nothing at this address. The probe is still flying, though.</p>
      <p><a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Play</a> <a href="/how-to-play">How to play</a></p>`,
});

// AD1c (prompt 312): the journal's page shell. The Worker (worker/journal.ts) fills in the path, title, description and
// body for /journal, each day page and each of Nav's posts; the file itself is never served (it 404s).
const journalShell = page({
  path: "__J_PATH__",
  current: null,
  title: "__J_TITLE__",
  description: "__J_DESC__",
  body: "<!--J_BODY-->",
});

/** A source file's last commit day (YYYY-MM-DD), for the sitemap's lastmod; today if git can't say. */
const lastChanged = (file) => {
  try {
    const d = execFileSync("git", ["log", "-1", "--format=%cs", "--", file], { cwd: root, encoding: "utf8" }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  } catch {}
  return new Date().toISOString().slice(0, 10);
};
// AD1a: every page meant for search (no drafts, no noindex pages, not the game itself), with where its words come from.
const sitemapPages = [
  ["/", "content/landing.json"],
  ["/how-to-play", "scripts/build-pages.mjs"],
  ...destinations.filter((d) => d.approved).map((d) => [`/destinations/${d.destination}`, `content/facts/${d.destination}.json`]),
  ...legs.filter((l) => l.approved).flatMap((l) => l.milestones.map((m) => [`/milestones/${m.slug}`, `content/milestones/${l.stop}.json`])),
  ...guidePages.filter(([, , c]) => c.approved).map(([p, , , src]) => [p, src]), // AD1b
  ["/privacy", "scripts/build-pages.mjs"],
  ["/terms", "scripts/build-pages.mjs"],
  ["/contact", "scripts/build-pages.mjs"],
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPages.map(([p, src]) => `  <url><loc>${SITE}${p}</loc><lastmod>${lastChanged(src)}</lastmod></url>`).join("\n")}
</urlset>
`;

// ---------- Write ----------

rmSync(join(root, "public", "milestones"), { recursive: true, force: true });
rmSync(join(root, "public", "destinations"), { recursive: true, force: true });
out("content.css", css);
out("how-to-play.html", howToPlay);
out(
  "landing.html",
  landingPage({
    copy: JSON.parse(read("content/landing.json")),
    beta,
    community,
    postcards: [milestones[0], milestones.find((m) => m.halfway) ?? milestones[1], milestones.at(-1)],
    flags: JSON.parse(read("src/game/flagIndex.json")),
    cssVersion,
    esc,
    icon,
    site: SITE,
    destLinks: destLinks(),
    guideLinks: guideLinks(),
  }),
);
out("404.html", notFound);
out("tour.html", tour);
out("faq.html", faq);
out("about.html", about);
out("sitemap.xml", sitemap);
out("_journal.html", journalShell);
out("privacy.html", privacy);
out("terms.html", terms);
out("contact.html", contact);
legs.forEach((leg) => leg.milestones.forEach((m, i) => out(`milestones/${m.slug}.html`, factPage(leg, m, i))));
destinations.forEach((d) => out(`destinations/${d.destination}.html`, destinationPage(d)));
const pageCount = legs.reduce((n, l) => n + l.milestones.length, 0);
console.log(
  `build-pages: landing, how-to-play, privacy, terms, contact + ${pageCount} milestone pages (${legs.length} legs) + ${destinations.length} destination pages, tour, faq, about, the journal's shell${SHOW_DRAFTS ? " (WITH DRAFTS: don't deploy this build)" : ""}, 404, sitemap (${sitemapPages.length} pages), content.css ${cssVersion}`,
);
