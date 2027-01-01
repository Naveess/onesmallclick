// AD1c (prompt 312): the mission journal (docs/plan.md "AD1c"). Rendered live from D1, so a new day appears without a
// deploy, inside the page shell scripts/build-pages.mjs writes (public/_journal.html: the content pages' header, menu
// and footer). Every number comes from the game's own records; the moments are the mission log's own lines.
//   GET /journal               the list: day pages, quiet days as one line, Nav's posts, newest first
//   GET /journal/YYYY-MM-DD    a day with something to say (a milestone, the crew goal, a landing burn, an arrival,
//                              a new leg, a branch vote); any other day is a 404
//   GET /journal/<slug>        one of Nav's posts (content/journal.json)
//   GET /journal/sitemap.xml   the journal's sitemap (robots.txt lists it beside /sitemap.xml)
// Rules (Nav, prompt 312): day pages only from launch day, only finished UTC days, no player names, only counts.
// Until content/journal.json's wording is approved, the pages say DRAFT, are noindex and the sitemap is empty.

import copyRaw from "../content/journal.json";
import beta from "../content/beta.json";
import community from "../content/community.json";
import { stopName } from "../shared/campaign";
import { LEG_MILESTONES } from "../shared/content";
import { utcDay } from "../shared/mission";
import { withMiles } from "../shared/units";
import { withProbeStyle } from "./planet";

interface Post {
  date: string;
  slug: string;
  approved: string | null;
  title: string;
  description: string;
  paragraphs: string[];
}
const copy = copyRaw as typeof copyRaw & { approved: string | null; posts: Post[] };

/** The log's kinds that give a day its own page, and the order they read in. */
export const MOMENT_KINDS = ["launch", "leg_start", "milestone", "goal", "branch_open", "branch_result", "burn_start", "arrival"] as const;
/** Which moment leads a day's line in the list. */
const HEADLINE = ["arrival", "launch", "leg_start", "burn_start", "branch_result", "branch_open", "milestone", "goal"] as const;
const DAY_MS = 86_400_000;
const CACHE_S = 600;

const gb = new Intl.NumberFormat("en-GB");
const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
const kmText = (km: number) => withMiles(`${gb.format(Math.floor(km))} km`);

/** The first day with a page: launch day (content/beta.json), or JOURNAL_FROM in .dev.vars for local checks. */
function firstDay(env: Env): string {
  const own = (env as unknown as { JOURNAL_FROM?: string }).JOURNAL_FROM;
  return own && /^\d{4}-\d{2}-\d{2}$/.test(own) ? own : beta.endsAt.slice(0, 10);
}
const isLocal = (url: URL) => url.hostname === "localhost" || url.hostname === "127.0.0.1";
const postsFor = (url: URL) => copy.posts.filter((p) => p.approved || isLocal(url));

interface LogRow {
  at: number;
  kind: string;
  title: string;
  body: string | null;
  data: string | null;
}
interface DayTotals {
  km: number;
  taps: number;
  crew: number;
}

/** Every day from the first to yesterday that had km pushed or a moment, with its totals and moment count. */
async function dayList(env: Env, from: string, today: string) {
  const db = env.DB;
  const kinds = MOMENT_KINDS.map(() => "?").join(", ");
  const [totals, moments] = await db.batch<{ day: string; km?: number; crew?: number; n?: number; kinds?: string; titles?: string }>([
    db
      .prepare(
        `SELECT day, SUM(km) AS km, COUNT(DISTINCT CASE WHEN account_id IS NOT NULL THEN 'a:' || account_id ELSE device_id END) AS crew
         FROM daily_km WHERE day >= ? AND day < ? AND km > 0 GROUP BY day`,
      )
      .bind(from, today),
    db
      .prepare(
        `SELECT day, COUNT(*) AS n, group_concat(kind) AS kinds, group_concat(title, '|') AS titles FROM (
           SELECT strftime('%Y-%m-%d', at / 1000, 'unixepoch') AS day, kind, title FROM log_entries
           WHERE at >= ? AND at < ? AND kind IN (${kinds}) ORDER BY at, id
         ) GROUP BY day`,
      )
      .bind(dayMs(from), dayMs(today), ...MOMENT_KINDS),
  ]);
  const days = new Map<string, { km: number; crew: number; moments: number; kinds: string[]; titles: string[] }>();
  for (const r of totals.results) days.set(r.day, { km: r.km ?? 0, crew: r.crew ?? 0, moments: 0, kinds: [], titles: [] });
  for (const r of moments.results) {
    const d = days.get(r.day) ?? { km: 0, crew: 0, moments: 0, kinds: [], titles: [] };
    d.moments = r.n ?? 0;
    d.kinds = (r.kinds ?? "").split(",");
    d.titles = (r.titles ?? "").split("|");
    days.set(r.day, d);
  }
  return [...days.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

/** One day's records, or null if the day has no moment (so no page). */
async function dayRecords(env: Env, day: string) {
  const db = env.DB;
  const start = dayMs(day);
  const next = utcDay(start + DAY_MS);
  const kinds = MOMENT_KINDS.map(() => "?").join(", ");
  const [log, vote, totals, pings, mission] = await db.batch<Record<string, unknown>>([
    db
      .prepare(`SELECT at, kind, title, body, data FROM log_entries WHERE at >= ? AND at < ? AND kind IN (${kinds}) ORDER BY at, id`)
      .bind(start, start + DAY_MS, ...MOMENT_KINDS),
    // The day's vote closes at 00:00 UTC the next day, under its own round's date.
    db.prepare(`SELECT title, body FROM log_entries WHERE kind = 'vote_result' AND json_extract(data, '$.round') = ? ORDER BY id DESC LIMIT 1`).bind(day),
    db
      .prepare(
        `SELECT COALESCE(SUM(km), 0) AS km, COALESCE(SUM(taps), 0) AS taps,
                COUNT(DISTINCT CASE WHEN account_id IS NOT NULL THEN 'a:' || account_id ELSE device_id END) AS crew
         FROM daily_km WHERE day = ? AND km > 0`,
      )
      .bind(day),
    db.prepare(`SELECT COUNT(*) AS n FROM pings WHERE day = ?`).bind(day),
    db.prepare(`SELECT stop, started_at FROM missions WHERE started_at < ? ORDER BY started_at DESC LIMIT 1`).bind(start + DAY_MS),
  ]);
  const moments = log.results as unknown as LogRow[];
  if (moments.length === 0) return null;
  return {
    moments,
    vote: (vote.results[0] as { title: string; body: string | null } | undefined) ?? null,
    totals: (totals.results[0] as unknown as DayTotals | undefined) ?? { km: 0, taps: 0, crew: 0 },
    pings: Number((pings.results[0] as { n?: number } | undefined)?.n ?? 0),
    mission: (mission.results[0] as { stop: string | null; started_at: number } | undefined) ?? null,
    next,
  };
}

/** A milestone's postcard photo, by its page's slug. */
function postcardOf(slug: string) {
  for (const list of Object.values(LEG_MILESTONES)) {
    const m = list.find((x) => x.slug === slug);
    if (m) return m;
  }
  return null;
}

/** One line of the mission log as a journal entry; a milestone links to its page, with its postcard. */
function momentHtml(m: LogRow): string {
  const data = (() => {
    try {
      return JSON.parse(m.data ?? "{}") as { slug?: string };
    } catch {
      return {};
    }
  })();
  const time = new Date(m.at).toISOString().slice(11, 16);
  const ms = m.kind === "milestone" && data.slug ? postcardOf(data.slug) : null;
  const photo = ms?.postcard
    ? `\n          <img class="journal__photo" src="${esc(ms.postcard.image)}" alt="${esc(ms.postcard.alt)}" width="596" height="368" loading="lazy" />`
    : "";
  const link = ms ? `\n          <p><a href="/milestones/${esc(ms.slug)}">Read about ${esc(ms.name)}</a></p>` : "";
  return `        <li class="journal__moment">
          <p class="journal__time">${time} UTC</p>
          <h3 class="journal__h3">${esc(m.title)}</h3>${m.body ? `\n          <p>${esc(m.body)}</p>` : ""}${photo}${link}
        </li>`;
}

const draftNote = () => (copy.approved ? "" : `\n        <p class="page__note">DRAFT · waiting for approval. This page isn't indexed yet.</p>`);
const playCta = `      <a class="pbtn pbtn--blue pbtn--lg page__cta" href="/play">Push the probe</a>`;

/** The shell with this page's path, title, description and body. */
async function render(env: Env, url: URL, o: { path: string; title: string; description: string; body: string; noindex: boolean }): Promise<Response> {
  const shell = await (await env.ASSETS.fetch(new Request(new URL("/_journal", url)))).text();
  let html = shell
    .replaceAll("__J_PATH__", esc(o.path))
    .replaceAll("__J_TITLE__", esc(o.title))
    .replaceAll("__J_DESC__", esc(o.description))
    .replace("<!--J_BODY-->", o.body)
    // Link previews want full addresses (as worker/share.ts does for the other content pages).
    .replace(/(<meta property="og:(?:image|url)" content=")\//g, `$1${url.origin}/`);
  if (o.noindex) html = html.replace(/<link rel="canonical"[^>]*\/>/, '<meta name="robots" content="noindex" />');
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": isLocal(url) ? "no-store" : `public, max-age=${CACHE_S}` },
  });
}

async function hub(env: Env, url: URL, today: string): Promise<Response> {
  const from = firstDay(env);
  const days = today > from ? await dayList(env, from, today) : [];
  type Row = { date: string; html: string };
  const rows: Row[] = days.map(([day, d]) => {
    const when = esc(shortDate.format(dayMs(day)));
    if (d.moments > 0) {
      // The day's own log titles, the biggest moment first (HEADLINE order), then how many more.
      const ranked = d.titles
        .map((t, i) => ({ t, rank: HEADLINE.indexOf(d.kinds[i] as (typeof HEADLINE)[number]), i }))
        .sort((a, b) => a.rank - b.rank || a.i - b.i)
        .map((x) => x.t)
        .filter((t, i, all) => all.indexOf(t) === i);
      const what = ranked.slice(0, 2).join(" · ") + (ranked.length > 2 ? ` and ${ranked.length - 2} more` : "");
      return { date: day, html: `          <li class="journal__row"><span class="journal__date">${when}</span> <a href="/journal/${day}">${esc(what)}</a></li>` };
    }
    return { date: day, html: `          <li class="journal__row journal__row--quiet"><span class="journal__date">${when}</span> ${esc(fill(copy.quietLine, { crew: gb.format(d.crew), km: kmText(d.km) }))}</li>` };
  });
  for (const p of postsFor(url)) {
    const when = esc(shortDate.format(dayMs(p.date)));
    rows.push({ date: p.date, html: `          <li class="journal__row journal__row--post"><span class="journal__date">${when}</span> <a href="/journal/${esc(p.slug)}">${esc(p.title)}</a>${p.approved ? "" : " (draft)"}</li>` });
  }
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const body = `      <div>${draftNote()}
        <p class="page__label">JOURNAL</p>
        <h1 id="page-title" class="page__title">${esc(copy.title)}</h1>
      </div>
      <section class="window prose" aria-label="About the journal">
${copy.intro.map((p) => `        <p>${esc(p)}</p>`).join("\n")}${today <= from ? `\n        <p>${esc(copy.beforeLaunch)}</p>` : ""}
      </section>
      <section class="window journal" aria-labelledby="journal-list">
        <h2 id="journal-list" class="page__h2">Every entry</h2>
        <ul class="journal__list">
${rows.map((r) => r.html).join("\n")}
        </ul>
      </section>
${playCta}`;
  return render(env, url, { path: "/journal", title: `${copy.title} · OneSmallClick`, description: copy.description, body, noindex: !copy.approved });
}

async function dayPage(env: Env, url: URL, day: string, today: string): Promise<Response | null> {
  if (day < firstDay(env) || day >= today) return null;
  const r = await dayRecords(env, day);
  if (!r) return null;
  const date = longDate.format(dayMs(day));
  const leg = r.mission?.stop ? `Day ${Math.floor((dayMs(day) - dayMs(utcDay(r.mission.started_at))) / DAY_MS) + 1} of the leg to ${stopName(r.mission.stop)}` : null;
  const numbers = [
    fill(copy.dayLine, { crew: gb.format(r.totals.crew), km: kmText(r.totals.km), taps: gb.format(r.totals.taps) }),
    r.pings > 0 ? fill(copy.pingLine, { pings: gb.format(r.pings) }) : null,
  ].filter((x): x is string => !!x);
  const summary = r.moments.map((m) => m.title).join(", ");
  const body = `      <div>${draftNote()}
        <p class="page__label">JOURNAL${leg ? ` · ${esc(leg.toUpperCase())}` : ""}</p>
        <h1 id="page-title" class="page__title">${esc(date)}</h1>
      </div>
      <section class="window journal" aria-labelledby="journal-moments">
        <h2 id="journal-moments" class="page__h2">${esc(copy.momentsTitle)}</h2>
        <ol class="journal__moments">
${r.moments.map(momentHtml).join("\n")}
        </ol>
      </section>
      <section class="window prose" aria-labelledby="journal-numbers">
        <h2 id="journal-numbers" class="page__h2">${esc(copy.numbersTitle)}</h2>
${numbers.map((p) => `        <p>${esc(p)}</p>`).join("\n")}
      </section>${
        r.vote
          ? `
      <section class="window prose" aria-labelledby="journal-vote">
        <h2 id="journal-vote" class="page__h2">${esc(copy.voteTitle)}</h2>
        <p><strong>${esc(/[.!?]$/.test(r.vote.title) ? r.vote.title : `${r.vote.title}.`)}</strong>${r.vote.body ? ` ${esc(r.vote.body)}` : ""}</p>
      </section>`
          : ""
      }
      <p><a href="/journal">Every journal entry</a> · <a href="/tour">The Grand Tour</a></p>
${playCta}`;
  return render(env, url, {
    path: `/journal/${day}`,
    title: `${fill(copy.dayTitle, { date: shortDate.format(dayMs(day)) })} · OneSmallClick`,
    description: fill(copy.dayDescription, { date, summary }),
    body,
    noindex: !copy.approved,
  });
}

async function postPage(env: Env, url: URL, slug: string): Promise<Response | null> {
  const p = postsFor(url).find((x) => x.slug === slug);
  if (!p) return null;
  const linkify = (s: string) =>
    esc(s)
      .replace("support@onesmallclick.io", `<a href="mailto:support@onesmallclick.io">support@onesmallclick.io</a>`)
      .replace(/\bDiscord\b/, `<a href="${esc(community.discordInvite)}" rel="noopener noreferrer">Discord</a>`);
  const body = `      <div>${p.approved ? "" : `\n        <p class="page__note">DRAFT · waiting for approval. This post isn't live yet.</p>`}
        <p class="page__label">${esc(copy.postLabel)} · ${esc(longDate.format(dayMs(p.date)).toUpperCase())}</p>
        <h1 id="page-title" class="page__title">${esc(p.title)}</h1>
      </div>
      <section class="window prose" aria-label="${esc(p.title)}">
${p.paragraphs.map((x) => `        <p>${linkify(x)}</p>`).join("\n")}
      </section>
      <p><a href="/journal">Every journal entry</a></p>
${playCta}`;
  return render(env, url, { path: `/journal/${p.slug}`, title: `${p.title} · OneSmallClick`, description: p.description, body, noindex: !p.approved || !copy.approved });
}

async function sitemap(env: Env, url: URL, today: string): Promise<Response> {
  const site = env.SITE_URL.replace(/\/$/, "");
  const urls: [string, string][] = [];
  if (copy.approved) {
    const from = firstDay(env);
    const days = today > from ? await dayList(env, from, today) : [];
    const withPages = days.filter(([, d]) => d.moments > 0);
    const posts = copy.posts.filter((p) => p.approved);
    const newest = [withPages[0]?.[0], ...posts.map((p) => p.date), copy.approved].filter(Boolean).sort().pop()!;
    urls.push(["/journal", newest]);
    for (const p of posts) urls.push([`/journal/${p.slug}`, p.date]);
    for (const [day] of withPages) urls.push([`/journal/${day}`, day]);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([p, d]) => `  <url><loc>${site}${p}</loc><lastmod>${d}</lastmod></url>`).join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": isLocal(url) ? "no-store" : `public, max-age=${CACHE_S}` } });
}

/** /journal and everything under it; null means a 404 (the caller sends the 404 page). */
export async function journalRoute(request: Request, env: Env, url: URL, ctx: ExecutionContext): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const path = url.pathname.replace(/\/$/, "") || "/";
  const cache = isLocal(url) ? null : caches.default;
  // "plain": what's kept has no planet colours, they go on as the page goes out (a kept page would hold on to old ones,
  // or to somebody's ?planet= preview).
  const key = new Request(`${url.origin}${path}?plain`);
  const hit = cache ? await cache.match(key) : undefined;
  if (hit) return withProbeStyle(hit, env, url);
  const today = utcDay(Date.now());
  let res: Response | null = null;
  if (path === "/journal") res = await hub(env, url, today);
  else if (path === "/journal/sitemap.xml") res = await sitemap(env, url, today);
  else {
    const rest = path.slice("/journal/".length);
    if (/^\d{4}-\d{2}-\d{2}$/.test(rest)) res = await dayPage(env, url, rest, today);
    else if (/^[a-z0-9-]{1,80}$/.test(rest)) res = await postPage(env, url, rest);
  }
  if (res && cache) ctx.waitUntil(cache.put(key, res.clone()));
  return res && withProbeStyle(res, env, url);
}
