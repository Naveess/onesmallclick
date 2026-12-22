// AD1b (prompt 307): checks the deeper pages. `node scripts/check-ad1b.mjs [base]`
// - The content: every drafted milestone has its three sections and at least 350 words on the page, every new source
//   is a NASA page, the destination guides, the tour, the FAQ and About are complete.
// - The built pages, twice: as deployed (drafts hidden, unapproved pages noindex and out of the sitemap and footers)
//   and with OSC_DRAFTS=1 (the drafts in place, each milestone page's prose at least 350 words). Ends on the normal build.
// - With a base URL (local dev or https://onesmallclick.io): /tour, /faq and /about answer 200 as pages, not the 404.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const base = process.argv[2]?.replace(/\/$/, "");
const json = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const html = (p) => readFileSync(join(root, "public", p), "utf8");
let fails = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) fails++;
};
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const isNasa = (u) => /^https:\/\/([a-z0-9-]+\.)*nasa\.gov\//.test(u);
const MIN_WORDS = 350;

// ---------- The content ----------
const legs = readdirSync(join(root, "content/milestones")).map((f) => json(`content/milestones/${f}`));
const drafted = legs.filter((l) => l.milestones.some((m) => m.more));
check(drafted.length > 0, `legs with deeper sections: ${drafted.map((l) => l.stop).join(", ")}`);
for (const leg of drafted) {
  for (const m of leg.milestones) {
    const ok3 = m.more?.length === 3 && m.more.every((s) => s.h && s.p?.length && s.p.every((p) => p.trim()));
    check(ok3, `${m.slug}: three sections, each with a heading and text`);
    const n = words([m.fact, m.sub, ...m.page, ...(m.more ?? []).flatMap((s) => s.p)].join(" "));
    check(n >= MIN_WORDS, `${m.slug}: ${n} words on the page (needs ${MIN_WORDS})`);
    const srcs = m.moreSources ?? [];
    check(srcs.every((s) => s.label && isNasa(s.url)), `${m.slug}: ${srcs.length} new sources, all NASA pages`);
    check(!srcs.some((s) => m.sources.some((o) => o.url === s.url)), `${m.slug}: no new source repeats an old one`);
  }
}
const dests = readdirSync(join(root, "content/facts")).map((f) => json(`content/facts/${f}`));
for (const d of dests.filter((x) => x.guide)) {
  const g = d.guide;
  check(g.overview?.length > 0 && g.gettingThere?.length > 0, `${d.destination} guide: overview and getting there`);
  check(g.missions?.length >= 5 && g.missions.every((m) => m.year && m.name && m.text && isNasa(m.source?.url ?? "")), `${d.destination} guide: ${g.missions?.length} missions, each with a year and a NASA page`);
  check(g.sources?.every((s) => isNasa(s.url)), `${d.destination} guide: sources are NASA pages`);
}
const tour = json("content/tour.json");
const faq = json("content/faq.json");
const about = json("content/about.json");
const campaign = json("content/campaign.json");
const tourIds = campaign.stops.filter((s) => legs.some((l) => l.stop === s.id && l.approved)).map((s) => s.id);
check(tour.title && tour.description && tour.intro?.length && tourIds.every((id) => tour.stops?.[id]), `tour: title, description, intro and a line for each stop (${tourIds.join(", ")})`);
check(faq.items?.length >= 8 && faq.items.every((it) => it.q?.endsWith("?") && it.a), `faq: ${faq.items?.length} questions, each with an answer`);
check(about.title && about.description && about.paragraphs?.length >= 3, "about: title, description and paragraphs");

// ---------- The built pages ----------
const build = (drafts) =>
  execFileSync(process.execPath, [join(root, "scripts/build-pages.mjs")], { cwd: root, env: { ...process.env, OSC_DRAFTS: drafts ? "1" : "" }, encoding: "utf8" });
const guides = [["tour", tour], ["faq", faq], ["about", about]];

function checkBuilt(drafts) {
  const tag = drafts ? "drafts build" : "deploy build";
  const sitemap = html("sitemap.xml");
  const howTo = html("how-to-play.html");
  for (const [name, c] of guides) {
    check(existsSync(join(root, "public", `${name}.html`)), `${tag}: /${name} is built`);
    const h = html(`${name}.html`);
    const listed = sitemap.includes(`/${name}</loc>`);
    const linked = howTo.includes(`href="/${name}"`);
    if (c.approved) {
      check(h.includes(`rel="canonical" href="https://onesmallclick.io/${name}"`) && listed && linked, `${tag}: /${name} approved: canonical, in the sitemap, in the footer`);
    } else {
      check(h.includes('name="robots" content="noindex"') && h.includes("DRAFT") && !listed, `${tag}: /${name} draft: noindex, marked DRAFT, not in the sitemap`);
      check(linked === drafts, `${tag}: /${name} ${drafts ? "is" : "isn't"} in the footer`);
    }
  }
  const ld = html("faq.html").match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  let parsed = null;
  try { parsed = JSON.parse(ld?.[1] ?? ""); } catch {}
  check(parsed?.["@type"] === "FAQPage" && parsed.mainEntity?.length >= 8, `${tag}: /faq has FAQPage data (${parsed?.mainEntity?.length ?? 0} questions)`);
  for (const leg of drafted) {
    const shown = Boolean(leg.moreApproved) || drafts;
    for (const m of leg.milestones) {
      const h = html(`milestones/${m.slug}.html`);
      const has = m.more.every((s) => h.includes(`>${s.h.replace(/'/g, "&#39;")}</h2>`));
      check(has === shown, `${tag}: /milestones/${m.slug} ${shown ? "shows" : "hides"} the new sections`);
      if (shown) {
        const prose = [...h.matchAll(/<section class="window (?:window--orange fact|prose)"[^>]*>(.*?)<\/section>/gs)].map((x) => text(x[1])).join(" ");
        const n = words(prose);
        check(n >= MIN_WORDS, `${tag}: /milestones/${m.slug} has ${n} words of writing`);
      }
      if (dests.some((d) => d.destination === leg.stop && d.approved)) check(h.includes(`href="/destinations/${leg.stop}"`), `${tag}: /milestones/${m.slug} links the ${leg.stop} guide`);
    }
  }
  for (const d of dests.filter((x) => x.guide)) {
    const shown = Boolean(d.guideApproved) || drafts;
    const h = html(`destinations/${d.destination}.html`);
    check(h.includes("Missions that went there") === shown, `${tag}: /destinations/${d.destination} ${shown ? "shows" : "hides"} the guide`);
    if (shown) check((h.match(/class="dest-fact__text"/g) ?? []).length === d.facts.length, `${tag}: /destinations/${d.destination} still has all ${d.facts.length} facts`);
  }
}

build(true);
checkBuilt(true);
build(false);
checkBuilt(false);

// ---------- The server ----------
if (base) {
  for (const p of ["/tour", "/faq", "/about"]) {
    const res = await fetch(base + p, { redirect: "manual" });
    const body = await res.text();
    check(res.status === 200 && body.includes('class="page__title"') && !body.includes("Lost in space"), `${base}${p}: 200, the page (not the game or the 404)`);
  }
}

console.log(fails ? `\n${fails} failed` : "\nAll passed");
process.exitCode = fails ? 1 : 0; // not process.exit(): on Windows it can trip a libuv assertion after fetch
