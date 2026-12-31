import { yourTime } from "../game/format";
import { withMiles } from "../../shared/units";
import type { LogStats } from "../../shared/log";
import { landingPostcardOf, postcardBySlug } from "../../shared/postcards";
import { PostcardPhoto } from "../components/PostcardPhoto";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GameShell } from "../components/GameShell";
import { VoteCard } from "../components/GameCards";
import { MenuIcon, type MenuIconName } from "../components/MenuIcon";
import { PixelButton } from "../components/PixelButton";
import { castVote, useGame } from "../game/store";
import { Link } from "../router";
import { useDocumentTitle } from "./useDocumentTitle";
import "./LogPage.css";

// /log: the mission log (1h, redrawn day by day in prompt 344: log A). Everything the crew has decided and seen,
// newest first, grouped by day: the big moments as cards, the quiet ones (the probe idling, a day without votes)
// as one line. Entries come from GET /api/log; the open vote at the top comes from the live probe.

interface Entry {
  id: number;
  at: number;
  /** The day of its own leg (phase 8c: the log covers the whole tour). */
  day?: number | null;
  kind: string;
  title: string;
  body: string;
  data: {
    fact?: string;
    source?: string;
    slug?: string;
    postcard?: number;
    stop?: string;
    burn?: { ok: boolean } | null;
    /** A vote's result: how many voted, and the hours it moved the arrival by (minus: sooner). */
    total?: number;
    hours?: number;
    /** Who woke the probe. */
    by?: string;
  } | null;
}

type Filter = "all" | "votes" | "goals" | "milestones" | "signal";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "votes", label: "Votes" },
  { id: "goals", label: "Goals" },
  { id: "milestones", label: "Milestones" },
  { id: "signal", label: "Signal" },
];

interface Look {
  label: string;
  icon: MenuIconName;
  tone: "blue" | "orange";
  filter: Filter;
}

const LOOKS: Record<string, Look> = {
  vote_result: { label: "CREW VOTE", icon: "ballot", tone: "blue", filter: "votes" },
  branch_open: { label: "ROUTE VOTE", icon: "map", tone: "blue", filter: "votes" },
  branch_result: { label: "ROUTE VOTE", icon: "map", tone: "blue", filter: "votes" },
  signal_lost: { label: "SIGNAL", icon: "dish", tone: "orange", filter: "signal" },
  signal_restored: { label: "SIGNAL", icon: "dish", tone: "orange", filter: "signal" },
  close_save: { label: "SIGNAL", icon: "dish", tone: "orange", filter: "signal" },
  probe_idle: { label: "PROBE", icon: "probe", tone: "blue", filter: "signal" },
  probe_woken: { label: "PROBE", icon: "probe", tone: "blue", filter: "signal" },
  milestone: { label: "MILESTONE", icon: "star", tone: "orange", filter: "milestones" },
  arrival: { label: "ARRIVAL", icon: "trophy", tone: "orange", filter: "milestones" },
  leg_start: { label: "NEW LEG", icon: "rocket", tone: "blue", filter: "milestones" },
  burn_start: { label: "LANDING BURN", icon: "rocket", tone: "orange", filter: "milestones" },
  launch: { label: "LAUNCH", icon: "rocket", tone: "orange", filter: "milestones" },
  goal: { label: "CREW GOAL", icon: "star", tone: "orange", filter: "goals" },
};
const FALLBACK: Look = { label: "LOG", icon: "log", tone: "blue", filter: "all" };
const lookOf = (e: Entry) => LOOKS[e.kind] ?? FALLBACK;

/** The quiet entries, which share one line at the end of their day. */
const isQuiet = (e: Entry) => e.kind === "probe_idle" || e.kind === "probe_woken" || (e.kind === "vote_result" && e.data?.total === 0);

/** A day's quiet entries, as short sentences. An idle spell that ended the same day only says who ended it. */
function quietLines(entries: Entry[]): ReactNode[] {
  const lines: ReactNode[] = [];
  for (const e of entries) {
    if (e.kind === "probe_woken") {
      const span = /idle for ([^.]+)\./.exec(e.body)?.[1];
      const by = e.title.replace(/^Probe woken by /, "");
      lines.push(
        <>
          <b>{by === "a crew member" ? "A crew member" : by}</b> woke the probe{span ? ` after ${span}` : ""}
        </>,
      );
    }
  }
  const woken = lines.length > 0;
  if (!woken && entries.some((e) => e.kind === "probe_idle")) lines.push("The probe is asleep until someone taps");
  if (entries.some((e) => e.kind === "vote_result")) lines.push("No votes, so the probe held its course");
  return lines;
}

/** What an entry did, for the tag on its card: "2 hours sooner", "+10% credits". */
function effectOf(e: Entry): string | null {
  if (e.kind === "goal") return "+10% credits";
  const h = e.kind === "vote_result" ? e.data?.hours : undefined;
  if (typeof h !== "number" || h === 0 || !/Arrival/.test(e.body)) return null;
  const n = Math.round(Math.abs(h));
  return `${n < 1 ? "Under an hour" : `${n} hour${n === 1 ? "" : "s"}`} ${h < 0 ? "sooner" : "later"}`;
}

/** The card's heading: a vote's result without its "Crew chose:". */
function headingOf(e: Entry): string {
  const t = e.title.replace(/^Crew chose: /, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** The goal's entry explains its bonus every time; the tag says it, so the card keeps the first sentence. */
const bodyOf = (e: Entry) => (e.kind === "goal" ? e.body.replace(/ Everyone who pushed today.*$/, "") : e.body);

async function fetchLog(before?: number): Promise<{ entries: Entry[]; more: boolean; stats?: LogStats | null }> {
  const res = await fetch(`/api/log${before ? `?before=${before}` : ""}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`log ${res.status}`);
  return res.json();
}

/** "Burn hard, hold steady, or a detour for a photo" from today's three options. */
function optionsLine(labels: string[]): string {
  const short = labels.map((l) => {
    const head = l.split(":")[0].trim();
    return head.charAt(0).toLowerCase() + head.slice(1);
  });
  if (short.length < 2) return short.join("");
  const list = `${short.slice(0, -1).join(", ")}, or ${short[short.length - 1]}`;
  return list.charAt(0).toUpperCase() + list.slice(1);
}

/** With a filter on, older entries are fetched until there's about a screenful of matches. */
const ENOUGH = 6;

export function LogPage() {
  useDocumentTitle("Mission log · OneSmallClick");
  const { probe, player, view, connection } = useGame();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [stats, setStats] = useState<LogStats | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [voteOpen, setVoteOpen] = useState(false);
  const loaded = useRef(-1);
  const first = useRef(true);

  // Load on open, and again whenever the probe says there's a newer entry.
  useEffect(() => {
    if (loaded.current === probe.logId && entries) return;
    let gone = false;
    fetchLog()
      .then((page) => {
        if (gone) return;
        loaded.current = probe.logId;
        setError(false);
        setStats(page.stats ?? null);
        setEntries((old) => {
          const byId = new Map((old ?? []).map((e) => [e.id, e]));
          for (const e of page.entries) byId.set(e.id, e);
          return [...byId.values()].sort((a, b) => b.id - a.id);
        });
        if (loaded.current === -1 || first.current) setMore(page.more);
        first.current = false;
      })
      .catch(() => !gone && setError(true));
    return () => {
      gone = true;
    };
  }, [probe.logId]);

  const loadOlder = async () => {
    if (!entries?.length || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchLog(entries[entries.length - 1].id);
      setEntries([...entries, ...page.entries.filter((e) => !entries.some((x) => x.id === e.id))]);
      setMore(page.more);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  const matches = (entries ?? []).filter((e) => filter === "all" || lookOf(e).filter === filter);
  const short = filter !== "all" && matches.length < ENOUGH && more && !error && !loadingMore;
  useEffect(() => {
    if (short) void loadOlder();
  }, [short]); // eslint-disable-line react-hooks/exhaustive-deps

  // Newest first, one group per day of the leg.
  const days: { key: number; day: number; entries: Entry[] }[] = [];
  for (const e of matches) {
    const day = e.day ?? view.missionDayAt(e.at);
    const last = days[days.length - 1];
    if (last?.day === day) last.entries.push(e);
    else days.push({ key: e.id, day, entries: [e] });
  }

  const vote = probe.vote;
  const branch = vote.kind === "branch";
  const showVote = vote.options.length > 0 && (filter === "all" || filter === "votes");
  const held = player.standing.hold !== null && (player.standing.hold.until === null || player.standing.hold.until > Date.now());

  return (
    <GameShell tab="log">
      {({ wide }) => {
        const voteCard = showVote && (
          <>
            <article className="log__card log__card--vote">
              <MenuIcon name={branch ? "map" : "ballot"} big />
              <div className="log__text">
                <p className="log__kind">VOTE OPEN NOW</p>
                <h3 className="log__entry-title">{vote.question}</h3>
                <p className="log__body">
                  {optionsLine(vote.options.map((o) => o.label))}. Closes {yourTime(vote.closesAt)}.
                </p>
              </div>
              {branch ? (
                <Link href="/map" className="log__go">
                  Vote on the map
                </Link>
              ) : (
                <PixelButton className="log__vote-btn" variant={player.voteChoice === null ? "blue" : "outline"} aria-expanded={voteOpen} onClick={() => setVoteOpen((o) => !o)}>
                  {voteOpen ? "Close" : player.voteChoice === null ? "Vote" : "You voted"}
                </PixelButton>
              )}
            </article>
            {voteOpen && !branch && (
              <VoteCard
                wide={wide}
                question={vote.question}
                options={vote.options}
                total={view.voteTotal}
                mine={player.voteChoice}
                leftS={view.voteLeftS}
                closesAt={vote.closesAt}
                onVote={(i) => void castVote(i)}
                busy={player.voting || connection !== "live" || probe.maintenance !== null || held}
              />
            )}
          </>
        );
        const today = view.missionDay;
        const joined = showVote && days[0]?.day === today; // the open vote heads today's own group
        return (
          <main className={wide ? "log log--wide" : "log"} aria-labelledby="log-title">
            <header className="log__head">
              <div>
                <h1 id="log-title" className="log__title">
                  Mission log
                </h1>
                <p className="log__sub">Everything the crew has decided and seen</p>
              </div>
              <div className="log__filters" role="group" aria-label="Show">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" className="log__filter" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </header>

            <div className="log__cols">
              {stats && <CrewStats stats={stats} wide={wide} />}

              <div className="log__main">
                <ol className="log__days">
                  {voteCard && !joined && (
                    <Day n={today} today>
                      {voteCard}
                    </Day>
                  )}
                  {days.map((d, i) => {
                    const quiet = quietLines(d.entries.filter(isQuiet));
                    return (
                      <Day key={d.key} n={d.day} today={i === 0 && d.day === today}>
                        {i === 0 && joined && voteCard}
                        {d.entries
                          .filter((e) => !isQuiet(e))
                          .map((e) => (
                            <EntryCard key={e.id} e={e} />
                          ))}
                        {quiet.length > 0 && (
                          <div className="log__quiet">
                            <MenuIcon name="probe" />
                            <ul>
                              {quiet.map((line, k) => (
                                <li key={k}>{line}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </Day>
                    );
                  })}
                </ol>

                {entries === null && !error && <p className="log__note">Loading the log…</p>}
                {entries !== null && matches.length === 0 && !loadingMore && !error && (
                  <p className="log__note">
                    {filter === "all"
                      ? `Nothing else in the log yet. Today's vote result lands here at ${yourTime(vote.closesAt)}.`
                      : `No ${FILTERS.find((f) => f.id === filter)!.label.toLowerCase()} in the log yet.`}
                  </p>
                )}
                {error && (
                  <p className="log__note" role="alert">
                    Couldn't load the log. It will try again when something new happens.
                  </p>
                )}
                {more && (
                  <PixelButton variant="outline" onClick={() => void loadOlder()} disabled={loadingMore}>
                    {loadingMore ? "Loading…" : "Older entries"}
                  </PixelButton>
                )}
              </div>
            </div>
          </main>
        );
      }}
    </GameShell>
  );
}

/** One day of the leg: its number, then what happened. */
function Day({ n, today, children }: { n: number; today: boolean; children: ReactNode }) {
  return (
    <li className={today ? "log__day log__day--today" : "log__day"}>
      <h2 className="log__num">
        <span>DAY</span>
        <b className="num">
          {n}
          {today && <span className="visually-hidden"> (today)</span>}
        </b>
      </h2>
      <div className="log__stack">{children}</div>
    </li>
  );
}

function EntryCard({ e }: { e: Entry }) {
  const look = lookOf(e);
  const effect = effectOf(e);
  const photo = e.kind === "milestone" && e.data?.slug ? postcardBySlug(e.data.slug) : undefined;
  const burn = e.kind === "arrival" ? e.data?.burn : null;
  const landing = burn && e.data?.stop ? landingPostcardOf(e.data.stop) : undefined;
  return (
    <article className={`log__card log__card--${look.tone}`}>
      <MenuIcon name={look.icon} big />
      <div className="log__text">
        <p className="log__kind">{look.label}</p>
        <h3 className="log__entry-title">{withMiles(headingOf(e))}</h3>
        <p className="log__body">{withMiles(bodyOf(e))}</p>
        {e.data?.fact && (
          <p className="log__body">
            <span className="log__fact-label">FROM THE FLIGHT DECK</span> {withMiles(e.data.fact)}
          </p>
        )}
        {e.kind === "milestone" && e.data?.slug && (
          <a className="log__more" href={`/milestones/${e.data.slug}`}>
            Read more about this milestone
          </a>
        )}
      </div>
      {effect && <span className="log__effect">{effect}</span>}
      {photo && (
        <div className="log__postcard" aria-hidden="true">
          <div className="log__postcard-photo">
            <PostcardPhoto photo={photo} lazy credit={false} />
          </div>
        </div>
      )}
      {burn && (
        // The landing burn's postcard (E4b part 2b): a gold frame when the crew stuck the landing.
        <div className={burn.ok ? "log__postcard log__postcard--gold" : "log__postcard"} aria-hidden="true">
          <div className="log__postcard-photo">
            {landing && <PostcardPhoto photo={landing} lazy credit={false} />}
            <span className="log__postcard-label">{burn.ok ? "GOLD EDITION" : "TOUCHDOWN"}</span>
          </div>
        </div>
      )}
    </article>
  );
}

/** What the crew has done over the whole tour: a side panel on desktop, a row of three on phones. */
function CrewStats({ stats, wide }: { stats: LogStats; wide: boolean }) {
  const rows: { icon: MenuIconName; label: string; n: number }[] = [
    { icon: "ballot", label: wide ? "Votes decided" : "Votes", n: stats.votes },
    { icon: "star", label: wide ? "Crew goals reached" : "Goals", n: stats.goals },
    { icon: "map", label: wide ? "Milestones passed" : "Milestones", n: stats.milestones },
  ];
  if (wide) rows.push({ icon: "probe", label: "Times woken up", n: stats.woken });
  return (
    <aside className="log__side" aria-label="Crew stats">
      <section className="log__panel">
        {wide && <h2 className="log__panel-title">The crew so far</h2>}
        <ul className="log__stats">
          {rows.map((r) => (
            <li key={r.label}>
              <MenuIcon name={r.icon} />
              <span>{r.label}</span>
              <b className="num">{r.n}</b>
            </li>
          ))}
        </ul>
      </section>
      {wide && stats.wakers.length > 0 && (
        <section className="log__panel">
          <h2 className="log__panel-title">Who woke the probe</h2>
          <ul className="log__stats">
            {stats.wakers.map((w) => (
              <li key={w.name}>
                <MenuIcon name="helmet" />
                <span>{w.name}</span>
                <b className="num">{w.n}×</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
