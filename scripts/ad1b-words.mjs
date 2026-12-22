// AD1b (prompt 307): writes docs/ad1b-words.md, every piece of AD1b wording still waiting for Nav's OK, as readers will
// see it (miles added), from the content files. Run `node scripts/ad1b-words.mjs` after changing any of them.
// Nav approves a part by saying so; Claude then sets its date: a leg's `moreApproved` (content/milestones/<stop>.json),
// a destination's `guideApproved` (content/facts/<stop>.json), or `approved` in content/tour.json, faq.json, about.json.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { milesInContent } from "../shared/units.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const json = (p) => milesInContent(JSON.parse(readFileSync(join(root, p), "utf8")));
const fairplay = JSON.parse(readFileSync(join(root, "content/fairplay.json"), "utf8"));
const status = (d) => (d ? `approved ${d}` : "**waiting for your OK**");
const words = (list) => list.join(" ").split(/\s+/).filter(Boolean).length;
const src = (list) => list.map((s) => `- [${s.label}](${s.url})`).join("\n");
const out = ["# AD1b wording for review", "", "Everything new in AD1b, as it will read on the site. Reply with what's OK (for example \"Mars milestones ok\", \"FAQ ok\") or what to change. Nothing here is live until you OK it. Preview it in place with `OSC_DRAFTS=1 npm run dev`.", ""];

for (const f of readdirSync(join(root, "content/milestones")).filter((x) => x.endsWith(".json"))) {
  const leg = json(`content/milestones/${f}`);
  if (!leg.milestones.some((m) => m.more)) continue;
  out.push(`## ${leg.stop[0].toUpperCase()}${leg.stop.slice(1)} milestones: ${status(leg.moreApproved)}`, "");
  for (const m of leg.milestones) {
    if (!m.more) continue;
    const total = words([m.fact, m.sub, ...m.page, ...m.more.flatMap((s) => s.p)]);
    out.push(`### ${m.n}. ${m.name} (/milestones/${m.slug}, ${total} words with what's live now)`, "");
    for (const s of m.more) out.push(`**${s.h}**`, "", ...s.p.flatMap((p) => [p, ""]));
    if (m.moreSources?.length) out.push("New sources:", "", src(m.moreSources), "");
  }
}
for (const f of readdirSync(join(root, "content/facts")).filter((x) => x.endsWith(".json"))) {
  const d = json(`content/facts/${f}`);
  if (!d.guide) continue;
  const g = d.guide;
  out.push(`## ${d.destination[0].toUpperCase()}${d.destination.slice(1)} guide (/destinations/${d.destination}): ${status(d.guideApproved)}`, "");
  out.push("**At a glance**", "", ...g.overview.flatMap((p) => [p, ""]), "**Getting there**", "", ...g.gettingThere.flatMap((p) => [p, ""]));
  out.push("**Missions that went there**", "", ...g.missions.map((m) => `- ${m.year} · [${m.name}](${m.source.url}): ${m.text}`), "");
  out.push("Then the leg's milestones and the 30 facts, as now.", "", "Sources:", "", src(g.sources), "");
}
const tour = json("content/tour.json");
out.push(`## The Grand Tour (/tour): ${status(tour.approved)}`, "", `Title: ${tour.title}`, "", `Search description: ${tour.description}`, "", ...tour.intro.flatMap((p) => [p, ""]));
for (const [id, t] of Object.entries(tour.stops)) out.push(`- **${id}** (with its mission number, probe and distance from the campaign): ${t}`);
out.push("", `After Mars: ${tour.vote}`, "", `At the end: ${tour.later}`, "");
const faq = json("content/faq.json");
out.push(`## FAQ (/faq): ${status(faq.approved)}`, "", `Title: ${faq.title}`, "", `Search description: ${faq.description}`, "");
for (const it of faq.items) out.push(`**${it.q}**${it.untilLaunch ? " (shown until launch day)" : ""}`, "", it.a === "{fairplay}" ? `${fairplay.howToText} *(How to play's approved wording)*` : it.a, "");
const about = json("content/about.json");
out.push(`## About (/about): ${status(about.approved)}`, "", "Drafted from what you've said (the brief's pitch, the early-access note's \"a side project made by one person\"). Rewrite anything in your own words, especially the why.", "", `Title: ${about.title}`, "", `Search description: ${about.description}`, "", ...about.paragraphs.flatMap((p) => [p, ""]));
writeFileSync(join(root, "docs/ad1b-words.md"), out.join("\n"));
console.log("ad1b-words: wrote docs/ad1b-words.md");
