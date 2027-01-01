// What the landing page (scripts/landing.mjs) and How to play (scripts/how-to-play.mjs) share, so the two always match:
// the header, the footer, the menu's pixel icons, sprites, Start pushing and the theme toggle. Styles: src/content/landing.css.

/** The menu's pixel icons (public/sprites/menu-icons-24.png, same order as src/components/MenuIcon.tsx). */
const MENU = ["earth", "map", "rocket", "log", "trophy", "crew", "sound", "soundOff", "sun", "moon", "mail", "helmet", "ballot", "dish", "probe", "star"];
export const menuIcon = (name, scale = 1, cls = "") =>
  `<span class="land-mi land-mi--${scale}${cls && ` ${cls}`}" aria-hidden="true" style="background-position-x:${-24 * scale * MENU.indexOf(name)}px"></span>`;

export const sprite = (src, w, h, scale = 1, cls = "") => `<img${cls && ` class="${cls}"`} src="/sprites/${src}.png" alt="" width="${w * scale}" height="${h * scale}" />`;

/** Start pushing, styled like THRUST. `icon` is build-pages' design icon helper. */
export const startPushing = ({ esc, icon }, label, id) =>
  `<a class="land-cta" href="/play"${id ? ` id="${id}"` : ""}>${icon("up", 18).replace("<svg", '<svg class="land-cta__icon"')}<span>${esc(label)}</span></a>`;

/** The header. `current`: this page's own link, if it's one of them. */
export function landHeader(current = "") {
  const links = [
    ["/how-to-play", "log", "How to play"],
    ["/tour", "map", "Grand Tour"],
    ["/faq", "star", "FAQ"],
  ];
  return `<header class="land-head">
      <a class="land-head__brand" href="/?about"><span class="land-head__probe" aria-hidden="true"></span>OneSmallClick</a>
      <nav class="land-head__nav" aria-label="About the game">
${links.map(([href, ic, label]) => `        <a href="${href}"${href === current ? ' aria-current="page"' : ""}>${menuIcon(ic)}${label}</a>`).join("\n")}
      </nav>
      <div class="land-head__side">
        <button type="button" class="land-head__theme" id="theme-toggle" aria-label="Switch to light mode">${menuIcon("sun", 1, "land-head__sun")}${menuIcon("moon", 1, "land-head__moon")}</button>
        <a class="land-head__play" href="/play">Play</a>
      </div>
    </header>`;
}

/** The footer: every social account, then every page. */
export function landFooter({ esc, community, guideLinks, destLinks, line }) {
  return `<footer class="land-foot">
      <nav class="land-social" aria-label="OneSmallClick on social media">
        ${community.links
          .map((l) => `<a class="land-social__link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" aria-label="OneSmallClick on ${esc(l.name)} (opens in a new tab)">${esc(l.name)}</a>`)
          .join("\n          ")}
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
      <p class="land-foot__line">${esc(line)}</p>
    </footer>`;
}

/** The theme toggle's script (goes inside the page's own function). */
export const THEME_TOGGLE = `// The theme toggle (same key as the game: src/theme.ts).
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
        });`;
