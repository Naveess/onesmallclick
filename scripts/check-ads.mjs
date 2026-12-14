// Phase 9b (prompts 223-224): the ad slots and the privacy page, from the built pages (no server needed).
// Builds the content pages twice: as content/ads.json says (off until AdSense approves and Nav approves the wording),
// then with ADS_TEST=1 (as if on). Leaves public/ built as content/ads.json says.
// Run: node scripts/check-ads.mjs

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pub = (p) => join(root, "public", p);
const read = (p) => readFileSync(pub(p), "utf8");
const ads = JSON.parse(readFileSync(join(root, "content", "ads.json"), "utf8"));
const realOn = Boolean(ads.slot && ads.privacyApproved);

let pass = 0;
let fail = 0;
const check = (ok, what) => {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
};
const build = (on) =>
  execFileSync(process.execPath, [join(root, "scripts", "build-pages.mjs")], {
    cwd: root,
    env: { ...process.env, ADS_TEST: on ? "1" : "" },
    stdio: "pipe",
  });

const dirHtml = (d) => readdirSync(pub(d)).filter((f) => f.endsWith(".html")).map((f) => `${d}/${f}`);
const all = () => ["landing.html", "how-to-play.html", "privacy.html", "terms.html", "contact.html", ...dirHtml("milestones"), ...dirHtml("destinations")];
const isDraft = (p) => /<meta name="robots" content="noindex"/.test(read(p));
const hasScript = (p) => read(p).includes("pagead2.googlesyndication.com");
const slots = (p) => (read(p).match(/class="adsbygoogle/g) || []).length;
const noAds = ["privacy.html", "terms.html", "contact.html"];

// 1. Off (no test switch), unless ads.json already turns them on for real.
build(false);
if (realOn) {
  console.log("(content/ads.json has a slot and approved wording: ads are on for real, so the off checks are skipped)");
} else {
  check(all().every((p) => !hasScript(p) && slots(p) === 0), "ads off: no ad script and no slot on any page");
  check(all().every((p) => !read(p).includes("AD SLOT")), "ads off: no dashed AD SLOT placeholder on any page");
  check(read("privacy.html").includes("There are no ads, no analytics trackers and no Google scripts"), "ads off: privacy still says there are no ads");
  check(!read("privacy.html").includes('id="ads"'), "ads off: privacy has no Ads section");
}

// 2. On (ADS_TEST=1).
build(true);
const withAds = ["landing.html", "how-to-play.html", ...dirHtml("milestones"), ...dirHtml("destinations")].filter((p) => !isDraft(p));
const drafts = [...dirHtml("milestones"), ...dirHtml("destinations")].filter(isDraft);
check(withAds.length > 5, `ads on: ${withAds.length} pages should carry an ad`);
check(withAds.every((p) => hasScript(p) && slots(p) === 1), "ads on: landing, How to play and every approved milestone and destination page: the script and exactly one slot");
check(withAds.every((p) => read(p).includes(`data-ad-client="${ads.client}"`)), "ads on: every slot uses the publisher id from content/ads.json");
check(noAds.every((p) => !hasScript(p) && slots(p) === 0), "ads on: none on Privacy, Terms or Contact");
check(drafts.every((p) => !hasScript(p) && slots(p) === 0), `ads on: none on the ${drafts.length} draft (noindex) pages`);
const land = read("landing.html");
const at = (s) => land.indexOf(s);
check(at('id="land-faq"') > at('class="adsbygoogle') && at('class="adsbygoogle') > at('class="land-cta"'), "ads on: the landing's slot sits between Real space and Questions, after the first Start pushing");
const priv = read("privacy.html");
check(priv.includes('id="ads"') && priv.includes(ads.privacy.paragraphs[0].slice(0, 40)), "ads on: privacy has the Ads section");
check(!priv.includes("There are no ads") && priv.includes(ads.privacy.noTrackers.slice(0, 40)), "ads on: privacy's no-ads line is replaced");
check(!/Auto ads|enable_page_level_ads/.test(withAds.map(read).join("")), "ads on: no Auto ads switch in the pages");

// 3. The game itself never has ads (the React app's page and its built copy).
const game = [join(root, "index.html"), join(root, "dist", "client", "index.html")].filter(existsSync);
check(game.every((f) => !readFileSync(f, "utf8").includes("googlesyndication")), "the game (/play) has no ad script");

// Back to how content/ads.json says.
build(false);
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
