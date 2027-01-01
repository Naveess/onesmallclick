// Phase L1: the landing page at / (design group 4: 4a phone, 4b desktop). Built by scripts/build-pages.mjs into
// public/landing.html; the Worker serves it at / to anyone who hasn't played yet (worker/index.ts landing()).
// Every word is in content/landing.json. The live line and the countries rows come from /api/landing (real
// numbers only, cached for 60 seconds); if that fails they stay hidden. Styles: src/content/landing.css.

import { adHead, adSlot } from "./ads.mjs"; // phase 9b

/**
 * @param {object} o
 * @param {object} o.copy        content/landing.json
 * @param {object} o.beta        content/beta.json
 * @param {object} o.community   content/community.json
 * @param {object} o.postcard    the Mars leg's first milestone (its postcard is the "Real space" example)
 * @param {Record<string, number>} o.flags  src/game/flagIndex.json
 * @param {string} o.cssVersion
 * @param {(s: unknown) => string} o.esc
 * @param {(name: string, size?: number) => string} o.icon
 */
export function landingPage({ copy, beta, community, postcard, flags, cssVersion, esc, icon, site = "", destLinks = "", guideLinks = "" }) {
  const L = copy;
  const betaOpen = Date.now() < Date.parse(beta.endsAt);
  const social = (cls) =>
    community.links
      .map((l) => `<a class="${cls}" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="OneSmallClick on ${esc(l.name)} (opens in a new tab)">${esc(l.name)}</a>`)
      .join("\n          ");
  const fleet = [
    ["cold", "Cold-gas jets", 26, 12],
    ["ion", "Ion drive", 26, 14],
    ["sail", "Solar sail", 21, 28],
    ["hands", "Steady hands", 24, 17],
    ["chant", "Crew chant", 22, 16],
  ];
  // The Grand Tour's art: only sprites we have, at whole-number sizes. Mars is the 64px turning sheet's first frame.
  const tourArt = [
    `<span class="land-tour__mars" aria-hidden="true"></span>`,
    `<span class="land-tour__pair" aria-hidden="true"><img src="/sprites/ceres.png" alt="" width="37" height="37" /><span class="land-tour__or">or</span><img src="/sprites/vesta.png" alt="" width="56" height="44" /></span>`,
    `<img src="/sprites/jupiter.png" alt="" width="96" height="96" />`,
    `<img src="/sprites/saturn.png" alt="" width="128" height="80" />`,
    `<span class="land-tour__dots" aria-hidden="true"></span>`,
    `<img src="/sprites/heliopause-ring.png" alt="" width="48" height="48" />`,
  ];
  const thrustIcon = icon("up", 18).replace("<svg", '<svg class="land-cta__icon"');
  const startPushing = (label, id) =>
    `<a class="land-cta" href="/play"${id ? ` id="${id}"` : ""}>${thrustIcon}<span>${esc(label)}</span></a>`;

  // The live line's and the guest line's words, for the script (filled in only with real numbers).
  const scriptCopy = { live: L.hero.live, liveNoDate: L.hero.liveNoDate };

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
      <a class="land-head__brand" href="/?about">OneSmallClick</a>
      <div class="land-head__side">
        <button type="button" class="land-head__theme" id="theme-toggle" aria-label="Switch to light mode">${icon("star", 18)}</button>
        <a class="land-head__play" href="/play">Play</a>
      </div>
    </header>
    <main>
      <section class="land-hero" aria-labelledby="land-title">
        <div class="land-scene" role="img" aria-label="OSC-1 flying from Earth to Mars, pushed by the crew">
          <div class="land-scene__nebula"></div>
          <div class="land-scene__stars land-scene__stars--far"></div>
          <div class="land-scene__stars land-scene__stars--near"></div>
          <span class="land-scene__glow"></span>
          <svg class="land-scene__path land-scene__path--phone" viewBox="0 0 390 232" preserveAspectRatio="none" aria-hidden="true">
            <path class="land-scene__trail" d="M60 146 L 90 118 L 120 97 L 150 82 L 160 78" />
            <path class="land-scene__ahead" d="M197 69 L 230 66 L 262 69 L 295 77 L 318 86" />
          </svg>
          <svg class="land-scene__path land-scene__path--wide" viewBox="0 0 1440 640" preserveAspectRatio="none" aria-hidden="true">
            <path class="land-scene__trail" d="M206 372 L 300 300 L 400 228 L 500 176 L 590 146" />
            <path class="land-scene__ahead" d="M712 140 L 820 132 L 930 140 L 1040 168 L 1140 214" />
          </svg>
          <div class="land-scene__mars"></div>
          <div class="land-scene__earth"></div>
          <div class="land-scene__probe"><div class="land-scene__probe-sheet"></div></div>
          <span class="land-scene__tag land-scene__tag--probe">OSC-1</span>
          <span class="land-scene__tag land-scene__tag--earth">Earth</span>
          <span class="land-scene__tag land-scene__tag--mars">Mars</span>
        </div>
        <div class="land-panel">
          <h1 id="land-title" class="land-panel__title">OneSmallClick</h1>
          <p class="land-panel__line">${esc(L.hero.line)}</p>
          <p class="land-panel__sub">${esc(L.hero.sub)}</p>
          <div class="land-panel__ctas">
            ${startPushing(L.hero.cta, "start")}
            <a class="land-discord" href="${esc(community.discordInvite)}" target="_blank" rel="noopener noreferrer">${esc(L.hero.discord)}</a>
          </div>
          <p class="land-live" id="land-live" hidden><span class="land-live__dot" aria-hidden="true"></span><span id="land-live-text"></span></p>
        </div>
      </section>

      <div class="land-under">
        ${betaOpen ? `<p class="land-beta">Early access: sign in before ${esc(beta.launchShort)} for the ${esc(beta.badgeName)} badge</p>` : ""}
        <nav class="land-social" aria-label="OneSmallClick on social media">
          ${social("land-social__link")}
        </nav>
      </div>

      <div class="land-main">
        <section class="land-section" aria-labelledby="land-how">
          <h2 id="land-how" class="land-h2">${esc(L.how.title)}</h2>
          <ol class="land-steps">
${L.how.steps
  .map(
    (s, i) => `            <li class="land-card land-step">
              <div class="land-step__head">
                <span class="land-step__icon${s.orange ? " land-step__icon--orange" : ""}">${icon(s.icon, 27)}</span>
                <span class="land-step__n${s.orange ? " land-step__n--orange" : ""}">${i + 1}</span>
                <h3 class="land-step__title">${esc(s.title)}</h3>
              </div>
              <p class="land-text">${esc(s.text)}</p>
            </li>`,
  )
  .join("\n")}
          </ol>
        </section>

        <div class="land-pair">
          <section class="land-card land-section" aria-labelledby="land-mission">
            <h2 id="land-mission" class="land-h3">${esc(L.mission.title)}</h2>
            <p class="land-text">${esc(L.mission.text)}</p>
            <ul class="land-fleet">
${fleet.map(([k, name, w, h]) => `              <li><img src="/sprites/fleet/${k}.png" alt="" width="${w}" height="${h}" /><span>${esc(name)}</span></li>`).join("\n")}
            </ul>
            <p class="land-text land-text--small">${esc(L.mission.foot)}</p>
          </section>

          <section class="land-card land-section" aria-labelledby="land-countries" id="land-board">
            <h2 id="land-countries" class="land-h3">${esc(L.countries.title)}</h2>
            <p class="land-text">${esc(L.countries.text)}</p>
            <ol class="land-board" id="land-board-rows" aria-label="${esc(L.countries.label)}" hidden></ol>
            <p class="land-text land-text--small" id="land-board-empty" hidden>${esc(L.countries.empty)}</p>
          </section>
        </div>

        <section class="land-card land-section" aria-labelledby="land-tour">
          <h2 id="land-tour" class="land-h3">${esc(L.tour.title)}</h2>
          <p class="land-text">${esc(L.tour.text)}</p>
          <ol class="land-tour">
${L.tour.stops
  .map(
    (s, i) => `            <li class="land-tour__stop${i === 0 ? " land-tour__stop--first" : ""}"><span class="land-tour__art">${tourArt[i]}</span><span class="land-tour__name">${esc(s.name)}</span>${s.note ? `<span class="land-tour__note">${esc(s.note)}</span>` : ""}</li>`,
  )
  .join("\n")}
          </ol>
        </section>

        <div class="land-pair land-pair--space">
          <section class="land-card land-section" aria-labelledby="land-space">
            <h2 id="land-space" class="land-h3">${esc(L.space.title)}</h2>
            <p class="land-text">${esc(L.space.text)}</p>
            <a class="land-postcard" href="/milestones/${esc(postcard.slug)}">
              <figure class="postcard">
                <div class="postcard__photo">
                  <img class="postcard__img" src="${esc(postcard.postcard.image)}" alt="${esc(postcard.postcard.alt)}" width="596" height="368" loading="lazy" decoding="async" /><span class="postcard__credit">${esc(postcard.postcard.credit)}</span>
                </div>
                <figcaption class="postcard__caption"><span>${esc(postcard.name)}</span><span class="postcard__no num">POSTCARD ${String(postcard.n).padStart(2, "0")}</span></figcaption>
              </figure>
            </a>
          </section>

          <!-- Phase 9b's one ad slot (scripts/ads.mjs; empty until ads are on): between Real space and Questions, far from both Start pushing buttons. -->
${adSlot("ad-slot land-ad", "          ")}

          <section class="land-section" aria-labelledby="land-faq">
            <h2 id="land-faq" class="land-h2">${esc(L.faq.title)}</h2>
            <div class="land-faq">
${L.faq.items
  .map(
    (f) => `              <div class="land-faq__item">
                <h3 class="land-faq__q">${esc(f.q)}</h3>
                <p class="land-faq__a">${esc(f.a)}</p>
              </div>`,
  )
  .join("\n")}
            </div>
          </section>
        </div>

        <section class="land-end" aria-labelledby="land-end">
          <img class="land-end__probe" src="/sprites/probe.png" alt="" width="64" height="40" />
          <h2 id="land-end" class="land-end__title">${esc(L.end.title)}</h2>
          ${startPushing(L.end.cta)}
        </section>
      </div>
    </main>
    <footer class="land-foot">
      <nav class="land-social" aria-label="OneSmallClick on social media, again">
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

        // The live line and the countries board: real numbers from /api/landing, or nothing at all.
        var COPY = ${JSON.stringify(scriptCopy)};
        var FLAGS = ${JSON.stringify(flags)};
        var FLAG_ROWS = Math.ceil(Object.keys(FLAGS).length / 16);
        var gb = function (n) { return Math.round(n).toLocaleString("en-GB"); };
        var mi = false;
        try { mi = localStorage.getItem("osc-units") === "mi"; } catch (e) {}
        var dist = function (km) { return mi ? gb(km / 1.609344) + " mi" : gb(km) + " km"; };
        var names = null;
        try { names = new Intl.DisplayNames(["en-GB"], { type: "region" }); } catch (e) {}
        var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
        var fill = function (tpl, v) {
          return esc(tpl).replace(/\\{(\\w+)\\}/g, function (_, k) { return v[k] === undefined ? "" : '<span class="land-live__' + (k === "date" ? "date" : "num") + '">' + esc(v[k]) + "</span>"; });
        };
        fetch("/api/landing", { headers: { Accept: "application/json" } })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (d) {
            if (typeof d.crew === "number" && typeof d.toGoKm === "number" && d.dest) {
              var date = d.arrivalAt ? new Date(d.arrivalAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : null;
              var v = { crew: gb(d.crew), km: dist(d.toGoKm), dest: d.dest, date: date };
              document.getElementById("land-live-text").innerHTML = fill(date ? COPY.live : COPY.liveNoDate, v);
              document.getElementById("land-live").hidden = false;
            }
            if (Array.isArray(d.countries)) {
              var ol = document.getElementById("land-board-rows");
              if (!d.countries.length) { document.getElementById("land-board-empty").hidden = false; return; }
              ol.innerHTML = d.countries.slice(0, 5).map(function (c, i) {
                var cc = String(c.cc || "").toUpperCase();
                var name = (names && cc && names.of(cc)) || cc;
                var at = FLAGS[cc];
                var flag = at === undefined
                  ? '<span class="land-flag land-flag--code">' + esc(cc) + "</span>"
                  : '<span class="land-flag" aria-hidden="true" style="background-size:512px ' + FLAG_ROWS * 24 + "px;background-position:-" + (at % 16) * 32 + "px -" + Math.floor(at / 16) * 24 + 'px"></span>';
                return '<li class="land-board__row"><span class="land-board__rank">' + (i + 1) + "</span>" + flag + '<span class="land-board__name">' + esc(name) + '</span><span class="land-board__km">' + esc(dist(c.km)) + "</span></li>";
              }).join("");
              ol.hidden = false;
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
