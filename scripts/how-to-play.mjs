// How to play (/how-to-play) as a flight school (prompts 384-386, mock-up B): five numbered lessons down one path, each
// with its title, a line or two, then a control to try. It's only practice: nothing here talks to the game.
// Built by scripts/build-pages.mjs; every word is in content/how-to-play.json; styles in src/content/how-to-play.css.
// Without scripts the page still reads in full, only the controls do nothing.

import { SIGNAL_WINDOW_MS } from "../shared/balance.ts";
import { TAPER } from "../shared/fairplay.ts";
import { adSlot } from "./ads.mjs";
import { landHeader, menuIcon, sprite, startPushing, THEME_TOGGLE } from "./land-kit.mjs";

const PRACTICE_CREDITS = 1000;
/** Taps from Earth to Mars in lesson 1. */
const TRIP_TAPS = 20;
/** Where lesson 2's signal starts: low enough to want a Ping. */
const LOW_SIGNAL_S = 3 * 3600 + 12 * 60 + 45;

const gb = (n) => n.toLocaleString("en-GB");
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (all, k) => v[k] ?? all);
/** A distance that follows the reader's own KM | MI choice (the script at the end swaps it). */
const km = (n, unit = "km") => `<span data-km="${n}" data-unit="${unit}">${gb(n)} ${unit}</span>`;
const hms = (s) => [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");

/**
 * @param {object} o
 * @param {object} o.copy         content/how-to-play.json
 * @param {string} o.head         everything up to </head>
 * @param {object} o.beta         content/beta.json
 * @param {object} o.community    content/community.json
 * @param {object[]} o.milestones the Mars leg's six
 * @param {object[]} o.votes      every vote option and the Mars leg's detours
 * @param {(path: string) => string} o.read
 * @param {(s: unknown) => string} o.esc
 * @param {(name: string, size?: number) => string} o.icon
 * @param {string} o.footer
 */
export function howToPlayPage({ copy, head, beta, community, milestones, votes, read, esc, icon, footer }) {
  const L = copy.lessons;
  // The game's own numbers. upgrades.ts and mission.ts import other files without an extension, which plain Node
  // can't follow, so their numbers are read from the text; a changed name or shape stops the build here.
  const one = (file, re) => {
    const m = read(file).match(re);
    if (!m) throw new Error(`how-to-play: ${re} not found in ${file}`);
    return m;
  };
  const tapKm = Number(one("shared/mission.ts", /export const BASE_TAP_KM = (\d+);/)[1]);
  const growth = Number(one("shared/upgrades.ts", /Math\.pow\(([\d.]+), level\)/)[1]);
  const upgrade = (key) => {
    const [, name, effect, cost] = one("shared/upgrades.ts", new RegExp(`key: "${key}",.*name: "([^"]+)", effect: "([^"]+)", baseCost: (\\d+)`));
    const [, n, unit, rest] = effect.match(/^\+([\d.]+) (km(?:\/s)?)(.*)$/);
    return { key, name, n: Number(n), cost: Number(cost), effect: `+${km(Number(n), unit)}${esc(rest)}` };
  };
  const shop = [
    { ...upgrade("ion"), w: 26, h: 14 },
    { ...upgrade("hands"), w: 24, h: 17 },
  ];
  const options = L.vote.options.map((o) => {
    const v = votes.find((x) => x.id === o.id);
    if (!v) throw new Error(`how-to-play: no vote option "${o.id}"`);
    return { ...o, short: fill(o.short, { hours: Math.abs(v.hours) }), result: v.result };
  });
  const bars = L.engines.bars.map((b, i) => {
    const n = { n: gb(TAPER[i].taps) };
    return { ...b, when: fill(b.when, n), say: fill(b.say, n) };
  });
  const windowS = SIGNAL_WINDOW_MS / 1000;
  const pct = (s) => `${((s / windowS) * 100).toFixed(1)}%`;

  const say = (text) => `<p class="htp-say" aria-live="polite">${esc(text)}</p>`;
  const controls = {
    thrust: `${say(L.thrust.say)}
              <div class="htp-fly" style="--at:0" aria-hidden="true">
                <span class="htp-fly__earth"></span>
                <span class="htp-fly__lane"><span class="htp-fly__trail"></span><span class="htp-fly__probe"><span class="land-sheet land-sheet--probe"></span></span></span>
                <span class="htp-fly__mars"></span>
              </div>
              <div class="htp-tap">
                <button type="button" class="htp-oct htp-oct--thrust" id="htp-thrust"><span>THRUST</span></button>
                <p class="htp-count"><span><span id="htp-taps">0</span> taps</span><span>+<span id="htp-km" data-km="0" data-unit="km">0 km</span></span></p>
              </div>`,
    ping: `${say(L.ping.say)}
              <div class="htp-signal">
                ${menuIcon("dish", 4)}
                <span class="htp-clock" id="htp-clock" aria-hidden="true">${hms(LOW_SIGNAL_S)}</span>
                <button type="button" class="htp-oct htp-oct--ping" id="htp-ping"><span>PING</span></button>
              </div>
              <span class="htp-bar" aria-hidden="true"><span id="htp-bar" style="width:${pct(LOW_SIGNAL_S)}"></span></span>`,
    vote: `${say(L.vote.say)}
              <div class="htp-votes" role="group" aria-label="${esc(L.vote.say)}">
${options.map((o) => `                <button type="button" class="htp-vote" aria-pressed="false" data-say="${esc(o.result)}"><span>${esc(o.label)}</span><span class="htp-vote__what">${esc(o.short)}</span></button>`).join("\n")}
              </div>`,
    shop: `<div class="htp-shop__top">${say(L.shop.say)}<p class="htp-credits"><span id="htp-credits">${gb(PRACTICE_CREDITS)}</span> cr</p></div>
${shop
  .map(
    (u) => `              <div class="htp-item">
                <span class="htp-item__art" aria-hidden="true">${sprite(`fleet/${u.key}`, u.w, u.h, 2)}</span>
                <p class="htp-item__name">${esc(u.name)}<span>${u.effect}</span></p>
                <button type="button" class="htp-buy" data-buy="${u.key}" data-cost="${u.cost}" aria-label="Buy ${esc(u.name)} for ${gb(u.cost)} credits">${gb(u.cost)} cr</button>
              </div>`,
  )
  .join("\n")}`,
    engines: `${say(L.engines.say)}
              <div class="htp-heat" role="group" aria-label="${esc(L.engines.title)}">
${bars.map((b, i) => `                <button type="button" class="htp-heat__col htp-heat__col--${i + 1}" aria-pressed="false" data-say="${esc(b.say)}"><span class="htp-heat__bar">${esc(b.name)}</span><span class="htp-heat__when">${esc(b.when)}</span></button>`).join("\n")}
              </div>`,
  };
  const lesson = (key, i) => `          <li class="htp-lesson" data-lesson="${key}">
            <span class="htp-n" aria-hidden="true"><span>${i + 1}</span>${icon("check", 27)}</span>
            <h2 class="htp-lesson__title">${esc(L[key].title)}</h2>
            <div class="htp-lesson__words">
${L[key].text.map((t) => `              <p>${esc(fill(t, { full: gb(TAPER[0].taps) }))}</p>`).join("\n")}
            </div>
            <div class="htp-try">
              ${controls[key]}
            </div>
          </li>`;

  const links = {
    discord: `<a href="${esc(community.discordInvite)}" target="_blank" rel="noopener noreferrer">${esc(community.discordName)}</a>`,
    profile: '<a href="/profile#settings">your profile</a>',
  };
  const know = copy.know.items
    .map(
      (k) => `            <li class="htp-know__row">
              ${menuIcon(k.icon, 2)}
              <h3 class="htp-know__title">${esc(k.title)}</h3>
              <div class="htp-know__text">
                <p>${fill(esc(k.text), links)}</p>${
                  k.rewards ? `\n                <ul class="htp-rewards">${k.rewards.map(([n, what]) => `<li><span class="htp-rewards__n">${esc(n)}</span>${esc(what)}</li>`).join("")}</ul>` : ""
                }
              </div>
            </li>`,
    )
    .join("\n");
  const credits = [...new Set(milestones.map((m) => m.postcard?.credit).filter(Boolean))].join(", ");
  // The early-access box, until launch: content/beta.json's own words, less its closing thank-you.
  const early =
    Date.now() < Date.parse(beta.endsAt)
      ? `
        <aside class="htp-early" aria-labelledby="beta-title">
          <h2 id="beta-title" class="htp-early__title">${sprite("badges/badge-early-beta", 32, 32)}${esc(beta.title)}</h2>
${beta.body.slice(0, 3).map((p) => `          <p>${esc(p)}</p>`).join("\n")}
          <a class="htp-early__cta" href="/sign-in">${esc(beta.signIn)}</a>
        </aside>
`
      : "";

  return `${head}
  <body class="land-body">
    ${landHeader("/how-to-play")}
    <main>
      <section class="htp-hero" aria-labelledby="page-title">
        <div class="land-hero__stars land-hero__stars--far" aria-hidden="true"></div>
        <div class="land-hero__stars htp-hero__near" aria-hidden="true"></div>
        <div class="htp-hero__in">
          <div class="htp-hero__words">
            <p class="htp-hero__label">${esc(copy.hero.label)}</p>
            <h1 id="page-title" class="htp-hero__title">${copy.hero.title.map(esc).join("<br />")}</h1>
            <p class="htp-hero__line">${esc(copy.hero.line)}</p>
            ${startPushing({ esc, icon }, copy.hero.cta)}
          </div>
          <div class="htp-crew" aria-hidden="true">${["bronze", "gold", "silver"].map((m) => sprite(`ranks/astro-${m}`, 64, 64, 1, `htp-crew__${m}`)).join("")}</div>
        </div>
      </section>

      <div class="land-page">
      <div class="land-main htp-main">
        <ol class="htp-path">
${Object.keys(controls).map(lesson).join("\n")}
        </ol>

        <section class="land-section" aria-labelledby="htp-know">
          <h2 id="htp-know" class="land-h2">${menuIcon("log", 2)}${esc(copy.know.title)}</h2>
          <ul class="htp-know">
${know}
          </ul>
        </section>

        <!-- Phase 9b's one ad slot (scripts/ads.mjs; empty until ads are on): far from THRUST and both Start pushing buttons. -->
${adSlot("ad-slot land-ad", "        ")}

        <section class="land-section" aria-labelledby="milestones-title">
          <h2 id="milestones-title" class="land-h2">${menuIcon("map", 2)}${esc(copy.milestones.title)}</h2>
          <p class="land-text">${esc(copy.milestones.text)}</p>
          <ol class="htp-road">
${milestones
  .map(
    (m) => `            <li><a class="htp-road__stop" href="/milestones/${m.slug}">${m.postcard ? `<img src="${esc(m.postcard.image)}" alt="" width="596" height="368" loading="lazy" decoding="async" />` : ""}<span class="htp-road__name">${esc(m.name)}</span><span class="htp-road__km">${km(m.km)}</span></a></li>`,
  )
  .join("\n")}
          </ol>
          <p class="htp-credit">Photos: ${esc(credits)}</p>
        </section>
${early}      </div>
      </div>

      <section class="land-end" aria-labelledby="land-end">
        <span class="land-end__probe" aria-hidden="true"><span class="land-sheet land-sheet--probe"></span></span>
        <h2 id="land-end" class="land-end__title">${esc(copy.end.title)}</h2>
        ${startPushing({ esc, icon }, copy.end.cta)}
      </section>
    </main>
    ${footer}
    <script>
      (function () {
        ${THEME_TOGGLE}

        // Distances follow the KM | MI choice made in the game (src/game/units.ts keeps it).
        var mi = false;
        try { mi = localStorage.getItem("osc-units") === "mi"; } catch (e) {}
        var dist = function (km, unit) {
          var n = mi ? km / 1.609344 : km;
          return n.toLocaleString("en-GB", { maximumFractionDigits: n < 100 ? 2 : 0 }) + " " + (mi ? unit.replace("km", "mi") : unit);
        };
        if (mi) document.querySelectorAll("[data-km]").forEach(function (el) { el.textContent = dist(+el.dataset.km, el.dataset.unit); });

        // The lessons: practice only, nothing is sent or kept.
        var $ = function (id) { return document.getElementById(id); };
        var gb = function (n) { return n.toLocaleString("en-GB"); };
        var T = ${JSON.stringify({
          pushed: L.thrust.pushed,
          arrived: L.thrust.arrived,
          pinged: fill(L.ping.done, { hours: windowS / 3600 }),
          again: L.ping.again,
          bought: L.shop.bought,
          short: L.shop.short,
        }).replace(/</g, "\\u003c")};
        // What happened, on the lesson's own line; its number turns into a tick.
        var tell = function (key, text, done) {
          var li = document.querySelector('[data-lesson="' + key + '"]');
          var p = li.querySelector(".htp-say");
          if (p.textContent !== text) p.textContent = text;
          if (done !== false) li.classList.add("is-done");
        };

        // 1. THRUST: each tap moves the probe on; after Mars the next tap starts from Earth again.
        var taps = 0, km = 0, tapKm = ${tapKm}, at = 0;
        var fly = document.querySelector(".htp-fly");
        $("htp-thrust").addEventListener("click", function () {
          taps++;
          km += tapKm;
          at = at === ${TRIP_TAPS} ? 1 : at + 1;
          fly.style.setProperty("--at", at / ${TRIP_TAPS});
          $("htp-taps").textContent = gb(taps);
          $("htp-km").textContent = dist(km, "km");
          tell("thrust", at === ${TRIP_TAPS} ? T.arrived : T.pushed.replace("{km}", dist(tapKm, "km")));
          var pop = document.createElement("span");
          pop.className = "htp-pop";
          pop.textContent = "+" + dist(tapKm, "km");
          fly.appendChild(pop);
          setTimeout(function () { pop.remove(); }, 700);
        });

        // As in the game: space taps it too while it's on screen and nothing else has the focus, and a held key is one tap.
        document.addEventListener("keydown", function (e) {
          var t = $("htp-thrust");
          if (e.target === t) { if (e.repeat) e.preventDefault(); return; }
          if (e.key !== " " || e.target !== document.body || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
          var r = t.getBoundingClientRect();
          if (r.top < 0 || r.bottom > innerHeight) return;
          e.preventDefault();
          if (!e.repeat) t.click();
        });

        // 2. PING: fills the signal. The clock really counts down, like the game's.
        var left = ${LOW_SIGNAL_S}, pinged = false;
        var two = function (n) { return (n < 10 ? "0" : "") + Math.floor(n); };
        var clock = function () {
          $("htp-clock").textContent = two(left / 3600) + ":" + two((left / 60) % 60) + ":" + two(left % 60);
          $("htp-bar").style.width = (left / ${windowS}) * 100 + "%";
        };
        setInterval(function () { if (left > 0) { left--; clock(); } }, 1000);
        $("htp-ping").addEventListener("click", function () {
          if (pinged) return tell("ping", T.again);
          pinged = true;
          left = ${windowS};
          clock();
          document.querySelector(".htp-bar").classList.add("is-full");
          tell("ping", T.pinged);
        });

        // 3 and 5: pick one of a group, and its line says what it does.
        ["vote", "engines"].forEach(function (key) {
          var all = document.querySelectorAll('[data-lesson="' + key + '"] [data-say]');
          all.forEach(function (el) {
            el.addEventListener("click", function () {
              all.forEach(function (o) { o.setAttribute("aria-pressed", String(o === el)); });
              tell(key, el.dataset.say);
            });
          });
        });

        // 4. The shop: the game's prices, each level dearer than the last. Steady hands makes lesson 1's THRUST stronger.
        var credits = ${PRACTICE_CREDITS};
        var buys = document.querySelectorAll("[data-buy]");
        buys.forEach(function (el) {
          var base = +el.dataset.cost, level = 0, cost = base;
          var name = el.getAttribute("aria-label").replace(/^Buy (.*) for .*$/, "$1");
          el.addEventListener("click", function () {
            if (credits < cost) return tell("shop", T.short, false);
            credits -= cost;
            level++;
            cost = Math.round(base * Math.pow(${growth}, level));
            el.dataset.cost = cost;
            el.textContent = gb(cost) + " cr";
            el.setAttribute("aria-label", "Buy " + name + " for " + gb(cost) + " credits");
            $("htp-credits").textContent = gb(credits);
            if (el.dataset.buy === "hands") tapKm += ${shop[1].n};
            buys.forEach(function (o) { o.setAttribute("aria-disabled", String(credits < +o.dataset.cost)); });
            tell("shop", T.bought[el.dataset.buy].replace("{km}", dist(tapKm, "km")));
          });
        });
      })();
    </script>
  </body>
</html>
`;
}
