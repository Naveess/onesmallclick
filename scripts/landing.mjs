// Phase L1, redrawn as a title screen in prompt 375: the landing page at /. Built by scripts/build-pages.mjs into
// public/landing.html; the Worker serves it at / to anyone who hasn't played yet (worker/index.ts landing()).
// Every word is in content/landing.json. The three live numbers and the countries podium come from /api/landing
// (real numbers only, cached for 60 seconds); if that fails the numbers stay hidden and the podium stays empty. Styles: src/content/landing.css.

import { adHead, adSlot } from "./ads.mjs"; // phase 9b

/**
 * @param {object} o
 * @param {object} o.copy        content/landing.json
 * @param {object} o.beta        content/beta.json
 * @param {object} o.community   content/community.json
 * @param {object[]} o.postcards three of the Mars leg's milestones (their postcards are the "Real space" examples; phones show one)
 * @param {Record<string, number>} o.flags  src/game/flagIndex.json
 * @param {string} o.cssVersion
 * @param {(s: unknown) => string} o.esc
 * @param {(name: string, size?: number) => string} o.icon
 */
export function landingPage({ copy, beta, community, postcards, flags, cssVersion, esc, icon, site = "", destLinks = "", guideLinks = "" }) {
  const L = copy;
  const betaOpen = Date.now() < Date.parse(beta.endsAt);
  const social = (cls) =>
    community.links
      .map((l) => `<a class="${cls}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="OneSmallClick on ${esc(l.name)} (opens in a new tab)">${esc(l.name)}</a>`)
      .join("\n          ");
  // The menu's pixel icons (public/sprites/menu-icons-24.png, same order as src/components/MenuIcon.tsx).
  const MENU = ["earth", "map", "rocket", "log", "trophy", "crew", "sound", "soundOff", "sun", "moon", "mail", "helmet", "ballot", "dish", "probe", "star"];
  const menuIcon = (name, scale = 1, cls = "") => `<span class="land-mi land-mi--${scale}${cls && ` ${cls}`}" aria-hidden="true" style="background-position-x:${-24 * scale * MENU.indexOf(name)}px"></span>`;
  const sprite = (src, w, h, scale = 1, cls = "") => `<img${cls && ` class="${cls}"`} src="/sprites/${src}.png" alt="" width="${w * scale}" height="${h * scale}" />`;
  // The fleet's four-frame sheets, at 2x: file, name, one frame's size.
  const fleet = [
    ["cold", "Cold-gas jets", 29, 12],
    ["ion", "Ion drive", 26, 14],
    ["sail", "Solar sail", 21, 28],
    ["hands", "Steady hands", 24, 17],
    ["chant", "Crew chant", 24, 16],
  ];
  const badges = ["first-ping", "halfway", "clicks-3", "night-shift"];
  // The Grand Tour's sprites and how big each is drawn (whole-number scales only).
  const TOUR_ART = {
    ceres: [37, 37], vesta: [56, 44], jupiter: [96, 96], europa: [64, 64], ganymede: [56, 56], saturn: [128, 80], titan: [50, 50],
    enceladus: [37, 37], uranus: [38, 64], neptune: [37, 37, 2], pluto: [50, 50], heliopause: [38, 58],
  };
  const tourArt = (ids) => ids.map((id) => (id === "mars" ? '<span class="land-tour__mars"></span>' : sprite(id, ...TOUR_ART[id]))).join("");
  // What each of the three steps looks like, in the order of copy.how.steps. Decoration: the words below say it.
  const stepScenes = [
    `<span class="land-sc__trail"></span><span class="land-sc__probe"><span class="land-sheet land-sheet--probe"></span></span><span class="land-sc__pop">+1 click</span>${sprite("badges/badge-clicks-1", 32, 32, 2, "land-sc__tap")}`,
    `${menuIcon("dish", 4, "land-sc__dish")}<span class="land-sc__wave"></span><span class="land-sc__wave"></span><span class="land-sc__wave"></span>${sprite("probe", 64, 40, 1, "land-sc__far")}<span class="land-sc__signal"><span></span></span>`,
    `${sprite("ceres", 37, 37, 2, "land-sc__pick")}${sprite("stamps/branch", 32, 32, 2)}${sprite("vesta", 56, 44, 2, "land-sc__pick")}`,
  ];
  const medals = ["gold", "silver", "bronze"];
  const thrustIcon = icon("up", 18).replace("<svg", '<svg class="land-cta__icon"');
  const startPushing = (label, id) =>
    `<a class="land-cta" href="/play"${id ? ` id="${id}"` : ""}>${thrustIcon}<span>${esc(label)}</span></a>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${esc(L.title)}</title>
    <meta name="description" content="${esc(L.description)}" />${L.approved ? "" : '\n    <meta name="robots" content="noindex" />'}
    <link rel="canonical" href="${site}/" />
    <meta name="theme-color" content="#0e1a40" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="OneSmallClick" />
    <meta property="og:title" content="${esc(L.title)}" />
    <meta property="og:description" content="${esc(L.description)}" />
    <meta property="og:url" content="/" />
    <meta property="og:image" content="/share/default.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="OneSmallClick, a pixel-art space game" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="/sprites/probe.png" type="image/png" />
    <link rel="icon" href="/app/app-192.png" type="image/png" sizes="192x192" />
    <link rel="apple-touch-icon" href="/app/apple-touch-180.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="preload" href="/fonts/pixelify-sans-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/jersey-10-digits.woff2" as="font" type="font/woff2" crossorigin />
    <script>
      (function () {
        // Phase A3a (decision 64): where this browser first came from (?from=, or the referring site's host), kept
        // until /play sends it with /api/session (src/game/source.ts reads the same key).
        try {
          if (!localStorage.getItem("osc-src")) {
            var r = "";
            try { r = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
            if (r === location.hostname) r = "";
            localStorage.setItem("osc-src", JSON.stringify({ f: new URLSearchParams(location.search).get("from") || "", r: r, c: 0 }));
          }
        } catch (e) {}
      })();
      (function () {
        var t = null;
        try { t = localStorage.getItem("osc-theme"); } catch (e) {}
        if (t !== "light" && t !== "dark") t = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
        document.documentElement.dataset.theme = t;
        try { var ts = localStorage.getItem("osc-text-size"); if (ts === "large" || ts === "larger") document.documentElement.dataset.textSize = ts; } catch (e) {} // V1: the text size (src/game/textSize.ts)
        if (t === "light") document.querySelector('meta[name="theme-color"]').setAttribute("content", "#b8dcff");
        // Prompt 195: the launch sequence (public/landing-intro.js) plays once a visit, never with reduced motion
        // or when the link points at a section; ?intro replays it. The page stays hidden until the overlay is up,
        // or for 3 seconds at most if the script never arrives.
        try {
          var replay = new URLSearchParams(location.search).has("intro");
          var seen = sessionStorage.getItem("osc-intro") === "1";
          if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && !location.hash && (replay || !seen)) {
            sessionStorage.setItem("osc-intro", "1");
            document.documentElement.dataset.intro = "1";
            window.setTimeout(function () { delete document.documentElement.dataset.intro; }, 3000);
          }
        } catch (e) {}
      })();
    </script>
    <style>
      html { background: #05091a; }
      html[data-theme="light"] { background: #fff0e2; }
      html[data-intro] { background: #05091a; }
      html[data-intro] body > * { visibility: hidden; }
    </style>
    <link rel="stylesheet" href="/content.css?v=${cssVersion}" />${adHead()}
  </head>
  <body class="land-body">
    <header class="land-head">
      <a class="land-head__brand" href="/?about"><span class="land-head__probe" aria-hidden="true"></span>OneSmallClick</a>
      <nav class="land-head__nav" aria-label="About the game">
        <a href="/how-to-play">${menuIcon("log")}How to play</a>
        <a href="/tour">${menuIcon("map")}Grand Tour</a>
        <a href="/faq">${menuIcon("star")}FAQ</a>
      </nav>
      <div class="land-head__side">
        <button type="button" class="land-head__theme" id="theme-toggle" aria-label="Switch to light mode">${menuIcon("sun", 1, "land-head__sun")}${menuIcon("moon", 1, "land-head__moon")}</button>
        <a class="land-head__play" href="/play">Play</a>
      </div>
    </header>
    <main>
      <section class="land-hero" aria-labelledby="land-title">
        <div class="land-hero__stars land-hero__stars--far" aria-hidden="true"></div>
        <div class="land-hero__stars" aria-hidden="true"></div>
        <h1 id="land-title" class="land-hero__title"><span>OneSmall</span><span>Click</span></h1>
        <p class="land-hero__line">${esc(L.hero.line)}</p>
        <div class="land-sky" role="img" aria-label="An astronaut on Earth waves off OSC-1, on its way to Mars">
          <svg class="land-sky__path" viewBox="0 0 1000 280" preserveAspectRatio="none" aria-hidden="true">
            <path class="land-sky__trail" d="M190 205 Q 250 70 425 58" />
            <path class="land-sky__ahead" d="M575 52 Q 690 50 770 78" />
          </svg>
          <span class="land-sky__mars"></span>
          <span class="land-sky__probe"><span class="land-sheet land-sheet--probe"></span></span>
        </div>
        <div class="land-ground">
          ${sprite("ranks/astro-gold", 64, 64, 2, "land-ground__astro")}
          ${startPushing(L.hero.cta, "start")}
          <p class="land-ground__free">${esc(L.hero.free)}</p>
          <div class="land-stats-room">
            <dl class="land-stats" id="land-live" hidden>
              <div><dt>${esc(L.hero.crew)}</dt><dd id="land-crew"></dd></div>
              <div><dt>${esc(L.hero.toGo)}</dt><dd id="land-togo"></dd></div>
              <div id="land-date-box"><dt>${esc(L.hero.arriving)}</dt><dd id="land-date" class="land-stats__date"></dd></div>
            </dl>
          </div>
        </div>
      </section>

      <div class="land-page">
      <div class="land-main">
        ${betaOpen ? `<p class="land-beta">${sprite("badges/badge-early-beta", 32, 32)}<span>Early access: sign in before ${esc(beta.launchShort)} for the ${esc(beta.badgeName)} badge</span></p>` : ""}
        <section class="land-section" aria-labelledby="land-how">
          <h2 id="land-how" class="land-h2">${menuIcon("rocket", 2)}${esc(L.how.title)}</h2>
          <ol class="land-steps">
${L.how.steps
  .map(
    (s, i) => `            <li class="land-card land-step">
              <div class="land-sc land-sc--${i + 1}" aria-hidden="true">${stepScenes[i]}</div>
              <div class="land-step__words">
                <h3 class="land-step__title"><span class="land-step__n${s.orange ? " land-step__n--orange" : ""}">${i + 1}</span>${esc(s.title)}</h3>
                <p class="land-text">${esc(s.text)}</p>
              </div>
            </li>`,
  )
  .join("\n")}
          </ol>
        </section>

        <section class="land-section" aria-labelledby="land-tour">
          <h2 id="land-tour" class="land-h2">${menuIcon("map", 2)}${esc(L.tour.title)}</h2>
          <p class="land-text">${esc(L.tour.text)}</p>
          <ol class="land-tour">
${L.tour.stops.map((s) => `            <li class="land-tour__stop" data-stop="${esc(s.name)}"><span class="land-tour__art${s.art.length > 1 ? " land-tour__art--two" : ""}" aria-hidden="true">${tourArt(s.art)}</span><span>${esc(s.name)}</span></li>`).join("\n")}
          </ol>
        </section>

        <div class="land-pair">
          <section class="land-card land-section" aria-labelledby="land-countries" id="land-board">
            <h2 id="land-countries" class="land-h3">${menuIcon("trophy")}${esc(L.countries.title)}</h2>
            <p class="land-text">${esc(L.countries.text)}</p>
            <p class="land-text" id="land-board-empty" hidden>${esc(L.countries.empty)}</p>
            <div class="land-podium">
              <ol class="land-podium__steps" id="land-podium" aria-label="${esc(L.countries.label)}">
${medals.map((m, i) => `                <li class="land-podium__step land-podium__step--${m}">${sprite(`ranks/astro-${m}`, 64, 64)}<div class="land-podium__block"><span class="land-podium__n">${i + 1}</span></div></li>`).join("\n")}
              </ol>
            </div>
            <ol class="land-board" id="land-board-rows" start="4" aria-label="${esc(L.countries.label)}, fourth and fifth" hidden></ol>
          </section>

          <section class="land-card land-section" aria-labelledby="land-mission">
            <h2 id="land-mission" class="land-h3">${menuIcon("star")}${esc(L.mission.title)}</h2>
            <p class="land-text">${esc(L.mission.text)}</p>
            <ul class="land-fleet">
${fleet.map(([k, name, w, h]) => `              <li><span class="land-fleet__art" aria-hidden="true"><span class="land-sheet" style="--frames:4;--dur:1s;--sheet-w:${w * 8}px;width:${w * 2}px;height:${h * 2}px;background-image:url(/sprites/fleet/${k}-sheet.png);background-size:${w * 8}px ${h * 2}px"></span></span>${esc(name)}</li>`).join("\n")}
            </ul>
            <div class="land-badges" aria-hidden="true">${badges.map((b) => sprite(`badges/badge-${b}`, 32, 32, 2)).join("")}</div>
            <p class="land-text">${esc(L.mission.foot)}</p>
          </section>
        </div>

        <section class="land-section" aria-labelledby="land-space">
          <h2 id="land-space" class="land-h2">${menuIcon("earth", 2)}${esc(L.space.title)}</h2>
          <p class="land-text">${esc(L.space.text)}</p>
          <div class="land-photos">
${postcards
  .map(
    (m) => `            <a class="land-postcard" href="/milestones/${esc(m.slug)}">
              <figure class="postcard">
                <div class="postcard__photo">
                  <img class="postcard__img" src="${esc(m.postcard.image)}" alt="${esc(m.postcard.alt)}" width="596" height="368" loading="lazy" decoding="async" /><span class="postcard__credit">${esc(m.postcard.credit)}</span>
                </div>
                <figcaption class="postcard__caption"><span>${esc(m.name)}</span><span class="postcard__no num">POSTCARD ${String(m.n).padStart(2, "0")}</span></figcaption>
              </figure>
            </a>`,
  )
  .join("\n")}
          </div>
        </section>

        <!-- Phase 9b's one ad slot (scripts/ads.mjs; empty until ads are on): between Real space and Questions, far from both Start pushing buttons. -->
${adSlot("ad-slot land-ad", "        ")}

        <section class="land-section" aria-labelledby="land-faq">
          <h2 id="land-faq" class="land-h2">${menuIcon("mail", 2)}${esc(L.faq.title)}</h2>
          <div class="land-faq">
${L.faq.items
  .map(
    (f) => `            <div class="land-faq__item">
              <h3 class="land-faq__q">${esc(f.q)}</h3>
              <p class="land-faq__a">${esc(f.a)}</p>
            </div>`,
  )
  .join("\n")}
          </div>
        </section>
      </div>
      </div>

      <section class="land-end" aria-labelledby="land-end">
        <span class="land-end__probe" aria-hidden="true"><span class="land-sheet land-sheet--probe"></span></span>
        <h2 id="land-end" class="land-end__title">${esc(L.end.title)}</h2>
        ${startPushing(L.end.cta)}
      </section>
    </main>
    <footer class="land-foot">
      <nav class="land-social" aria-label="OneSmallClick on social media">
        ${social("land-social__link")}
      </nav>
      <nav class="land-foot__links" aria-label="Site">
        <a href="/how-to-play">How to play</a>
        <a href="/log">Mission log</a>
        ${guideLinks}
        <span class="page__foot-dests"><span>Destinations:</span> ${destLinks}</span>
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/contact">Contact</a>
      </nav>
      <p class="land-foot__line">${esc(L.footerLine)}</p>
    </footer>
    <script>
      (function () {
        // The theme toggle (same key as the game: src/theme.ts).
        var b = document.getElementById("theme-toggle");
        var label = function () {
          b.setAttribute("aria-label", document.documentElement.dataset.theme === "light" ? "Switch to dark mode" : "Switch to light mode");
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

        // The live numbers and the countries podium: real numbers from /api/landing, or nothing at all.
        var FLAGS = ${JSON.stringify(flags)};
        var FLAG_ROWS = Math.ceil(Object.keys(FLAGS).length / 16);
        var $ = function (id) { return document.getElementById(id); };
        var gb = function (n) { return Math.round(n).toLocaleString("en-GB"); };
        var mi = false;
        try { mi = localStorage.getItem("osc-units") === "mi"; } catch (e) {}
        var dist = function (km) { return mi ? gb(km / 1.609344) + " mi" : gb(km) + " km"; };
        var names = null;
        try { names = new Intl.DisplayNames(["en-GB"], { type: "region" }); } catch (e) {}
        var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
        // One country: its flag, name and distance.
        var country = function (c, cls) {
          var cc = String(c.cc || "").toUpperCase();
          var name = (names && cc && names.of(cc)) || cc;
          var at = FLAGS[cc];
          var flag = at === undefined
            ? '<span class="land-flag land-flag--code">' + esc(cc) + "</span>"
            : '<span class="land-flag" aria-hidden="true" style="background-size:512px ' + FLAG_ROWS * 24 + "px;background-position:-" + (at % 16) * 32 + "px -" + Math.floor(at / 16) * 24 + 'px"></span>';
          return flag + '<span class="' + cls + '__name">' + esc(name) + '</span><span class="' + cls + '__km">' + esc(dist(c.km)) + "</span>";
        };
        fetch("/api/landing", { headers: { Accept: "application/json" } })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (d) {
            if (typeof d.crew === "number" && typeof d.toGoKm === "number" && d.dest) {
              $("land-crew").textContent = gb(d.crew);
              $("land-togo").textContent = dist(d.toGoKm);
              if (d.arrivalAt) $("land-date").textContent = new Date(d.arrivalAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
              else $("land-date-box").hidden = true;
              $("land-live").hidden = false;
              // Where the probe is heading, on the Grand Tour ("Ceres or Vesta" holds both).
              document.querySelectorAll("[data-stop]").forEach(function (li) {
                if (li.dataset.stop.split(" or ").indexOf(d.dest) >= 0) li.setAttribute("aria-current", "step");
              });
            }
            if (Array.isArray(d.countries)) {
              if (!d.countries.length) { $("land-board-empty").hidden = false; return; }
              var steps = $("land-podium").children;
              d.countries.slice(0, 3).forEach(function (c, i) { steps[i].lastElementChild.innerHTML = country(c, "land-podium"); });
              var rest = d.countries.slice(3, 5);
              if (!rest.length) return;
              $("land-board-rows").innerHTML = rest.map(function (c, i) {
                return '<li class="land-board__row"><span class="land-board__rank">' + (i + 4) + "</span>" + country(c, "land-board") + "</li>";
              }).join("");
              $("land-board-rows").hidden = false;
            }
          })
          .catch(function () {});

        // Prompt 195: the launch sequence loads only when the head script chose to play it.
        if (document.documentElement.dataset.intro) {
          var fx = document.createElement("script");
          fx.src = "/landing-intro.js?v=${cssVersion}";
          document.body.appendChild(fx);
        }
      })();
    </script>
  </body>
</html>
`;
}
