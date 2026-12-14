// Phase 9b (prompts 223-224): Google AdSense on the content pages and the landing page, from content/ads.json.
// Ads are on only when ads.json has both `slot` (the display ad unit from AdSense) and `privacyApproved`.
// Until then: no ad script, no slot markup, and the privacy page keeps its "no ads" line.
// Local test: ADS_TEST=1 npm run pages builds as if ads were on (a test slot number), for scripts/check-ads.mjs.
// Never in the game (/play), and never on Privacy, Terms, Contact or Lost signal: build-pages.mjs passes ads only
// to How to play, the milestone and destination pages, and the landing page.

import { readFileSync } from "node:fs";

export const ADS = JSON.parse(readFileSync(new URL("../content/ads.json", import.meta.url), "utf8"));
const TEST = process.env.ADS_TEST === "1";
export const ADS_ON = TEST || Boolean(ADS.slot && ADS.privacyApproved);
const slot = TEST ? "0000000000" : ADS.slot;

/** The one <script> for <head>: loads Google's ad and consent code. Empty while ads are off. */
export function adHead() {
  if (!ADS_ON) return "";
  return `\n    <!-- Phase 9b: Google AdSense (content/ads.json). Its consent message for the UK, EEA and Switzerland comes with it. -->\n    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS.client}" crossorigin="anonymous"></script>`;
}

/** One fixed ad slot (responsive display unit). `cls` is the wrapper's class. Empty while ads are off. */
export function adSlot(cls = "ad-slot", indent = "      ") {
  if (!ADS_ON) return "";
  return `${indent}<aside class="${cls}" aria-label="Advertisement">
${indent}  <div class="ad-slot__label" aria-hidden="true">${ADS.label}</div>
${indent}  <ins class="adsbygoogle ad-slot__unit" style="display:block" data-ad-client="${ADS.client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>
${indent}  <script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script>
${indent}</aside>`;
}
