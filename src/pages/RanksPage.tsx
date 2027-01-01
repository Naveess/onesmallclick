import { useEffect, useState, type ReactNode } from "react";
import { PERIODS, periodEnd, type Board, type BoardResult, type BoardRow, type Period } from "../../shared/boards";
import { betaOpen } from "../../shared/beta";
import type { NameReportResult } from "../../shared/flags";
import { flagEmoji } from "../../shared/share";
import { Flag } from "../components/Flag";
import { GameShell } from "../components/GameShell";
import { ShareNudge } from "../components/ShareNudge";
import { HiddenNote } from "../components/Standing";
import { Window } from "../components/Window";
import { countryName } from "../game/countries";
import { int } from "../game/format";
import { NUDGES, ctaLabel, fillNudge, signInHref } from "../game/nudges";
import { useGame } from "../game/store";
import { useUnits } from "../game/units";
import { Link } from "../router";
import { STILLS } from "../sprites";
import { useDocumentTitle } from "./useDocumentTitle";
import "./RanksPage.css";

// /ranks: the leaderboards (1g; redrawn as a podium in prompt 356). Distance pushed today, this week, this month or
// since launch (UTC), by player and by country, signed-in crew only. The top three stand on the podium, everyone else
// is in the list under your own place. The server works the boards out; this page asks again every minute.

const REFRESH_MS = 60_000;

/** Each period's words: the switch (wide and phone), mid-sentence, the share text, and the winner card. */
const WHEN: Record<Period, { tab: string; short: string; when: string; share: string; winner: string }> = {
  day: { tab: "Today", short: "Today", when: "today", share: "today's", winner: "Yesterday's winner" },
  week: { tab: "This week", short: "Week", when: "this week", share: "this week's", winner: "Last week's winner" },
  month: { tab: "This month", short: "Month", when: "this month", share: "this month's", winner: "Last month's winner" },
  all: { tab: "All time", short: "All time", when: "of all time", share: "the all-time", winner: "" },
};

async function fetchBoard(board: Board, period: Period): Promise<BoardResult> {
  const res = await fetch(`/api/leaderboard?board=${board}&period=${period}`, { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) throw new Error(`leaderboard ${res.status}`);
  return res.json();
}

/** "6 h 36 m", "2 d 6 h", "30 days": how long until the board starts again. */
function timeLeft(ms: number): string {
  const m = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(m / 60);
  if (h < 1) return `${m} m`;
  if (h < 24) return `${h} h ${m % 60} m`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} d ${h % 24} h` : `${d} days`;
}

/** What the board counts, and when it starts again. */
function subtitle(period: Period, unit: string): { what: string; resets: string | null } {
  const now = Date.now();
  const what = unit === "mi" ? "Miles pushed" : "Km pushed";
  const ends = periodEnd(period, now);
  if (ends === null) return betaOpen(now) ? { what: `${what} so far`, resets: "starts again at launch" } : { what: `${what} since launch`, resets: null };
  return { what: `${what} ${period === "week" ? "since Monday" : WHEN[period].when}`, resets: `resets in ${timeLeft(ends - now)}` };
}

/** A crew name that may break after an underscore, so long ones fit the podium on a phone. */
function breakable(name: string): ReactNode {
  return name.split("_").flatMap((part, i) => (i ? ["_", <wbr key={i} />, part] : [part]));
}

/** Phase A2c: what the Report name line says after sending. */
const REPORT_TEXT: Record<Extract<NameReportResult, { ok: false }>["reason"] | "sent" | "error", string> = {
  sent: "Thanks. Mission control will take a look.",
  already: "You've already reported this name. Mission control will take a look.",
  "too-many": "That's all the reports you can send today.",
  paused: "Your account is paused, so you can't report names just now.",
  "signed-out": "Sign in to report a name.",
  yourself: "That's your own name.",
  invalid: "That name isn't on the board any more.",
  "no-device": "We couldn't send that. Try again in a moment.",
  error: "We couldn't send that. Try again in a moment.",
};

async function sendReport(name: string): Promise<keyof typeof REPORT_TEXT> {
  try {
    const res = await fetch("/api/name-report", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const r = (await res.json()) as NameReportResult;
    return r.ok ? "sent" : r.reason;
  } catch {
    return "error";
  }
}

/** A distance on the board: in full, or from 10 million up "53M km" on a phone, where three have to sit side by side. */
function boardKm(units: ReturnType<typeof useUnits>, km: number, wide: boolean): string {
  return wide || km < 10_000_000 ? units.dist(km) : units.compact(km);
}

interface Names {
  /** What to call a row: the crew name, or the country's. */
  label: (r: BoardRow) => string;
  isMe: (r: BoardRow) => boolean;
  /** Phase A2c: signed-in crew can tap someone else's name to report it. */
  canReport: (r: BoardRow) => boolean;
  reporting: string | null;
  toggleReport: (name: string) => void;
}

/** A name on the board: plain, or a button that opens the Report name line. */
function Name({ row, names, children }: { row: BoardRow; names: Names; children?: ReactNode }) {
  const label = children ?? breakable(names.label(row));
  if (!names.canReport(row)) return <span className="ranks__name">{label}</span>;
  return (
    <button type="button" className="ranks__name ranks__name-btn" aria-expanded={names.reporting === row.name} onClick={() => names.toggleReport(row.name)}>
      {label}
    </button>
  );
}

/**
 * Phase A2c: report a rude name (one report per player per name, 10 a day). Nothing happens to the player: it goes to
 * mission control's Flags queue.
 */
function Report({ name }: { name: string }) {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<keyof typeof REPORT_TEXT | null>(null);
  const report = async () => {
    setBusy(true);
    setSaid(await sendReport(name));
    setBusy(false);
  };
  return (
    <div className="ranks__report">
      {said ? (
        <p role="status">{REPORT_TEXT[said]}</p>
      ) : (
        <>
          <span>Is “{name}” rude or hurtful?</span>
          <button type="button" className="ranks__report-btn" disabled={busy} onClick={() => void report()}>
            {busy ? "Sending…" : "Report name"}
          </button>
        </>
      )}
    </div>
  );
}

const STEPS = [
  { medal: "gold", still: STILLS.astroGold },
  { medal: "silver", still: STILLS.astroSilver },
  { medal: "bronze", still: STILLS.astroBronze },
] as const;

/** The top three. Places nobody has taken yet keep their step, with nobody on it. */
function Podium({ rows, board, wide, names, loading, label }: { rows: BoardRow[]; board: Board; wide: boolean; names: Names; loading: boolean; label: string }) {
  const units = useUnits();
  const reported = rows.slice(0, 3).find((r) => names.reporting === r.name);
  return (
    <section className="podium" aria-label={label}>
      <div className="podium__stars" />
      <ol className="podium__steps">
        {STEPS.map(({ medal, still }, i) => {
          const r = rows[i];
          const size = wide || i === 0 ? 128 : 64;
          return (
            <li key={medal} className={`podium__step podium__step--${medal}`}>
              <div className="podium__figure" aria-hidden="true">
                {r && (
                  <div className="podium__who">
                    {i === 0 && <img className="podium__crown" src={STILLS.crown.src} width={64} height={64} alt="" />}
                    {board === "countries" && (
                      <span className="podium__pole">
                        <Flag cc={r.cc} scale={wide ? 4 : 2} />
                      </span>
                    )}
                    <img className="podium__astro" src={still.src} width={size} height={size} alt="" />
                  </div>
                )}
                <div className="podium__block">
                  <span>{i + 1}</span>
                </div>
              </div>
              <div className="podium__label">
                {r ? (
                  <>
                    <Name row={r} names={names}>
                      {board === "players" && <Flag cc={r.cc} label={countryName(r.cc)} />}
                      <span>{breakable(names.label(r))}</span>
                    </Name>
                    <span className="podium__km num">{boardKm(units, r.km, wide)}</span>
                  </>
                ) : (
                  <span className="podium__open">{loading ? "…" : "Open spot"}</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {reported && <Report key={reported.name} name={reported.name} />}
    </section>
  );
}

/** Share your place (phase S1): your rank on the players board, or your country's against the one just above it. */
function RankShare({ shown, rank }: { shown: BoardResult; rank: number }) {
  const { share, when } = WHEN[shown.period];
  if (shown.board === "players") {
    return <ShareNudge moment="rank" fill={{ rank, when: share }} label={`Share: I'm #${int(rank)} ${when}`} title="Share your rank" variant="blue" />;
  }
  const cc = shown.me?.cc ?? null;
  const rival = shown.rows.find((r) => r.rank === rank - 1);
  const country = countryName(cc);
  return (
    <ShareNudge
      moment="country"
      fill={{ rank, country, when: share, flag: flagEmoji(cc), rival: rival ? countryName(rival.cc) : "", rivalFlag: flagEmoji(rival?.cc) }}
      alt={rank === 1 || !rival}
      label={`Rally ${country}`}
      title={`Rally ${country} on the countries board`}
      variant="blue"
    />
  );
}

/** Your own place: how far to the next one up, your place on all four boards, and sharing it (or signing in for it). */
function YourPlace({ shown, names, onPeriod }: { shown: BoardResult; names: Names; onPeriod: (p: Period) => void }) {
  const units = useUnits();
  const { player } = useGame();
  const { me, board, period, rows, signedIn } = shown;
  const { when } = WHEN[period];
  const guest = !signedIn;
  const players = board === "players";
  const signIn = (from: "ghost" | "countries") => (
    <Link href={signInHref(from)} className="pbtn pbtn--orange pbtn--block">
      {ctaLabel(player.emailSignIn)}
    </Link>
  );

  if (!me) {
    // No country known, or a browser that hasn't played yet.
    return (
      <Window as="section" tone="active" className="place" aria-label="Your place">
        <p className="place__line">
          {players ? NUDGES.ghostZero : guest ? fillNudge(NUDGES.countries, { country: "your country" }) : "Choose your country on your profile and your distance counts for it."}
        </p>
        {guest ? signIn(players ? "ghost" : "countries") : <Link href="/profile" className="pbtn pbtn--outline pbtn--block">Open your profile</Link>}
      </Window>
    );
  }

  // A guest's place is where they'd be.
  const rank = players && guest ? (shown.ghostRank ?? null) : me.rank;
  const others = rows.filter((r) => !names.isMe(r));
  // The next one up; past the end of the list, the last place on it.
  const above = rank === null || rank === 1 ? null : rank - 2 < rows.length ? rows[rank - 2] : rows[rows.length - 1];
  const second = rank === 1 ? others[0] : undefined;
  const portion = rank === 1 ? 1 : above ? Math.min(1, me.km / above.km) : 0;
  const yours = players ? "you" : "yours";

  let line: ReactNode;
  if (rank === null) line = players ? (guest ? NUDGES.ghostZero : `Tap THRUST to get on the board ${period === "all" ? "" : when}`.trim() + ".") : `${countryName(me.cc)} isn't on the board yet ${period === "all" ? "" : when}`.trim() + ".";
  else if (players && guest) line = fillNudge(NUDGES.ghost, { rank: int(rank), when });
  else if (above) line = <><strong>{units.dist(above.km - me.km)}</strong> behind {names.label(above)} for #{int(above.rank ?? rank - 1)}</>;
  else if (second) line = <>In the lead, <strong>{units.dist(me.km - second.km)}</strong> ahead of {names.label(second)}</>;
  else line = "In the lead, with nobody chasing yet.";

  return (
    <Window as="section" tone="active" className="place" aria-label={players ? "Your place" : "Your country's place"}>
      <div className="place__top">
        <span className="place__rank num">{rank === null ? "–" : `#${int(rank)}`}</span>
        <Flag cc={me.cc} label={players ? countryName(me.cc) : undefined} />
        {players ? (
          <Link href="/profile" className="place__name">{breakable(me.name || player.name)} <span>({yours})</span></Link>
        ) : (
          <span className="place__name">{countryName(me.cc)} <span>({yours})</span></span>
        )}
        <span className="place__km num">{units.dist(me.km)}</span>
      </div>
      <div className="place__bar" aria-hidden="true">
        <span style={{ width: `${portion * 100}%` }} />
      </div>
      <p className="place__line">{line}</p>
      <div className="place__all" role="group" aria-label="Your place on each board">
        {PERIODS.map((p) => {
          const at = shown.places[p];
          return (
            <button key={p} type="button" aria-pressed={p === period} onClick={() => onPeriod(p)}>
              <small>{WHEN[p].short}</small>
              <span className="num">{at === null ? "–" : `#${int(at)}`}</span>
            </button>
          );
        })}
      </div>
      {guest ? (
        <>
          {signIn(players ? "ghost" : "countries")}
          <p className="place__small">
            {players ? "Only signed-in crew are on the board. Your progress comes with you." : fillNudge(NUDGES.countries, { country: countryName(me.cc) })}
          </p>
        </>
      ) : (
        rank !== null && <RankShare shown={shown} rank={rank} />
      )}
    </Window>
  );
}

/** Everyone from 4th down, each bar measured against 4th. Short boards show the places still open. */
function TheRest({ shown, names, wide }: { shown: BoardResult; names: Names; wide: boolean }) {
  const units = useUnits();
  const rest = shown.rows.slice(3);
  const open = [4, 5, 6].slice(rest.length);
  const onBoard = shown.signedIn && shown.me !== null && shown.me.rank !== null;
  return (
    <Window as="section" className="rest" aria-labelledby="ranks-rest">
      <h2 id="ranks-rest">{rest.length ? "4th and below" : "Room on the board"}</h2>
      <ol start={4}>
        {rest.map((r) => (
          <li key={r.name} className={names.isMe(r) ? "rest__row rest__row--me" : "rest__row"}>
            <span className="rest__rank num">{r.rank}</span>
            <Flag cc={r.cc} label={shown.board === "players" ? countryName(r.cc) : undefined} />
            <Name row={r} names={names} />
            <span className="rest__km num">{boardKm(units, r.km, wide)}</span>
            <span className="rest__bar" aria-hidden="true">
              <span style={{ width: `${Math.max(1, (r.km / rest[0].km) * 100)}%` }} />
            </span>
            {names.reporting === r.name && <Report name={r.name} />}
          </li>
        ))}
        {open.map((n) => (
          <li key={n} className="rest__row rest__row--open">
            <span className="rest__rank num">{n}</span>
            <span className="rest__slot" />
            <span className="ranks__name">Open spot</span>
          </li>
        ))}
      </ol>
      {open.length > 0 && (
        <p>
          {shown.board === "countries"
            ? "Know someone in another country? They could put it on the board."
            : onBoard
              ? "Invite a friend and one of these could be theirs."
              : "Push the probe and one of these could be yours."}
        </p>
      )}
      {shown.board === "players" && shown.signedIn && shown.rows.some(names.canReport) && <p>Tap a name to report it if it's rude or hurtful.</p>}
    </Window>
  );
}

/** Who came first in the period that's just finished. */
function Winner({ shown, names }: { shown: BoardResult; names: Names }) {
  const units = useUnits();
  const { winner } = shown;
  if (!winner) return null;
  return (
    <Window as="section" tone="orange" className="winner" aria-labelledby="ranks-winner">
      <img src={STILLS.crown.src} width={64} height={64} alt="" />
      <div>
        <h2 id="ranks-winner">{WHEN[shown.period].winner}</h2>
        <p>
          <Flag cc={winner.cc} label={shown.board === "players" ? countryName(winner.cc) : undefined} />
          <span>
            {names.label(winner)}
            {names.isMe(winner) && ` (${shown.board === "players" ? "you" : "yours"})`}
          </span>
        </p>
        <span className="num">{units.dist(winner.km)}</span>
      </div>
    </Window>
  );
}

export function RanksPage() {
  useDocumentTitle("Leaderboards · OneSmallClick");
  const { player } = useGame();
  const units = useUnits();
  const [board, setBoard] = useState<Board>("players");
  const [period, setPeriod] = useState<Period>("day");
  const [data, setData] = useState<Record<string, BoardResult>>({});
  const [error, setError] = useState(false);
  const [reporting, setReporting] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setError(false);
    setReporting(null);
    const load = () =>
      fetchBoard(board, period)
        .then((r) => {
          if (!alive) return;
          setData((d) => ({ ...d, [`${board}|${period}`]: r }));
          setError(false);
        })
        .catch(() => alive && setError(true));
    void load();
    const t = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
    // `known`: a new browser gets its name (and its own row) from /api/session, which can land after the first load.
  }, [board, period, player.known, player.account?.name]);

  const shown = data[`${board}|${period}`];
  const me = shown?.me ?? null;
  const isMe = (r: BoardRow) => me !== null && (board === "countries" ? r.cc === me.cc : !!shown?.signedIn && r.name === me.name);
  const names: Names = {
    label: (r) => (board === "countries" ? countryName(r.cc) : r.name),
    isMe,
    canReport: (r) => board === "players" && !!shown?.signedIn && !isMe(r),
    reporting,
    toggleReport: (name) => setReporting((n) => (n === name ? null : name)),
  };
  const { when } = WHEN[period];
  const sub = subtitle(period, units.unit);

  return (
    <GameShell tab="ranks">
      {({ wide }) => (
        <main className={wide ? "ranks ranks--wide" : "ranks"} aria-labelledby="ranks-title">
          <header className="ranks__head">
            <img src={STILLS.trophy.src} width={64} height={64} alt="" />
            <div className="ranks__titles">
              <h1 id="ranks-title">Leaderboards</h1>
              <p>
                {sub.what}
                {sub.resets && <> · <span>{sub.resets}</span></>}
              </p>
            </div>
            <div className="ranks__switch" role="group" aria-label="Who">
              {(["players", "countries"] as const).map((b) => (
                <button key={b} type="button" aria-pressed={board === b} onClick={() => setBoard(b)}>
                  {b === "players" ? "Players" : "Countries"}
                </button>
              ))}
            </div>
            <div className="ranks__switch" role="group" aria-label="When">
              {PERIODS.map((p) => (
                <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)}>
                  {wide ? WHEN[p].tab : WHEN[p].short}
                </button>
              ))}
            </div>
          </header>

          {/* Phase A2a: hidden players are told (decision 38: no shadow bans). */}
          {player.standing.hidden && <HiddenNote reason={player.standing.hidden.reason} signedIn={!!player.account} />}

          <div className="ranks__board">
            <div className="ranks__left">
              <Podium
                rows={shown?.rows ?? []}
                board={board}
                wide={wide}
                names={names}
                loading={!shown && !error}
                label={`Top three ${board}${period === "all" ? "" : ` ${when}`}`}
              />
              {shown && <Winner shown={shown} names={names} />}
            </div>
            <div className="ranks__right">
              {error && !shown && (
                <Window tone="muted" role="status">
                  We couldn't load the board. It tries again every minute.
                </Window>
              )}
              {shown && <YourPlace shown={shown} names={names} onPeriod={setPeriod} />}
              {shown && <TheRest shown={shown} names={names} wide={wide} />}
            </div>
          </div>
        </main>
      )}
    </GameShell>
  );
}
