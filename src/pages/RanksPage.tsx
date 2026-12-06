import { yourTime } from "../game/format";
import { useUnits } from "../game/units";
import { NUDGES, ctaLabel, fillNudge, signInHref } from "../game/nudges";
import { useEffect, useState } from "react";
import type { Board, BoardResult, BoardRow } from "../../shared/boards";
import type { NameReportResult } from "../../shared/flags";
import { Flag } from "../components/Flag";
import { GameShell } from "../components/GameShell";
import { PixelIcon } from "../components/PixelIcon";
import { countryName } from "../game/countries";
import { int } from "../game/format";
import { useGame } from "../game/store";
import { Link } from "../router";
import { ShareNudge } from "../components/ShareNudge";
import { HiddenNote } from "../components/Standing";
import { flagEmoji } from "../../shared/share";
import { useDocumentTitle } from "./useDocumentTitle";
import "./RanksPage.css";

// /ranks: the leaderboards (1g, phase 8b). Km pushed today (UTC), players (signed in) and countries
// (everyone, for now). The server works out the top once a minute; this page asks again every minute.

const REFRESH_MS = 60_000;

async function fetchBoard(board: Board): Promise<BoardResult> {
  const res = await fetch(`/api/leaderboard?board=${board}`, { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) throw new Error(`leaderboard ${res.status}`);
  return res.json();
}

function rankClass(rank: number | null): string {
  if (rank === 1) return "ranks__rank ranks__rank--gold";
  if (rank !== null && rank <= 3) return "ranks__rank ranks__rank--top";
  return "ranks__rank";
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

/**
 * A row. Phase A2c: on the players board, signed-in crew can tap someone else's name to report it (decision: one report
 * per player per name, 10 a day). Nothing happens to the player: it goes to mission control's Flags queue.
 */
function Row({ row, board, reportable }: { row: BoardRow; board: Board; reportable: boolean }) {
  const units = useUnits();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<keyof typeof REPORT_TEXT | null>(null);
  const label = board === "countries" ? countryName(row.cc) : row.name;
  const report = async () => {
    setBusy(true);
    setSaid(await sendReport(row.name));
    setBusy(false);
  };
  return (
    <li className={open ? "ranks__row ranks__row--open" : "ranks__row"}>
      <span className={rankClass(row.rank)}>{row.rank ?? "–"}</span>
      <Flag cc={row.cc} label={countryName(row.cc)} />
      {reportable ? (
        <button type="button" className="ranks__name ranks__name-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {label}
        </button>
      ) : (
        <span className="ranks__name">{label}</span>
      )}
      <span className="ranks__km num">
                {units.dist(row.km)}
              </span>
      {open && (
        <div className="ranks__report">
          {said ? (
            <p className="ranks__report-said" role="status">
              {REPORT_TEXT[said]}
            </p>
          ) : (
            <>
              <span className="ranks__report-ask">Is this name rude or hurtful?</span>
              <button type="button" className="ranks__report-btn" disabled={busy} onClick={() => void report()}>
                {busy ? "Sending…" : "Report name"}
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

/** Share your place (phase S1): your rank on the players board, or your country's against the one just above it. */
function RankShare({ board, rank, cc, rows }: { board: Board; rank: number; cc: string | null; rows: BoardRow[] }) {
  if (board === "players") {
    return <ShareNudge moment="rank" fill={{ rank }} label={`Share: I'm #${int(rank)} today`} title="Share your rank" />;
  }
  const rival = rows.find((r) => r.rank === rank - 1);
  const country = countryName(cc);
  return (
    <ShareNudge
      moment="country"
      fill={{ rank, country, flag: flagEmoji(cc), rival: rival ? countryName(rival.cc) : "", rivalFlag: flagEmoji(rival?.cc) }}
      alt={rank === 1 || !rival}
      label={`Rally ${country}`}
      title={`Rally ${country} on the countries board`}
    />
  );
}

export function RanksPage() {
  useDocumentTitle("Leaderboards · OneSmallClick");
  const { player } = useGame();
  const units = useUnits();
  const [board, setBoard] = useState<Board>("players");
  const [data, setData] = useState<Partial<Record<Board, BoardResult>>>({});
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchBoard(board)
        .then((r) => {
          if (!alive) return;
          setData((d) => ({ ...d, [board]: r }));
          setError(false);
        })
        .catch(() => alive && setError(true));
    void load();
    const t = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [board]);

  const shown = data[board];
  const me = shown?.me ?? null;

  return (
    <GameShell tab="ranks">
      {({ wide }) => (
        <main className={wide ? "ranks ranks--wide" : "ranks"} aria-labelledby="ranks-title">
          <header className="ranks__head">
            <PixelIcon name="trophy" size={27} tone="orange" />
            <div>
              <h1 id="ranks-title" className="ranks__title">
                Leaderboards
              </h1>
              <p className="ranks__sub">Distance pushed today · resets {yourTime((Math.floor(Date.now() / 86_400_000) + 1) * 86_400_000)}</p>
            </div>
          </header>

          {/* Phase A2a: hidden players are told (decision 38: no shadow bans). */}
          {player.standing.hidden && <HiddenNote reason={player.standing.hidden.reason} signedIn={!!player.account} />}

          <div className="ranks__tabs" role="tablist" aria-label="Leaderboard">
            {(["players", "countries"] as const).map((b) => (
              <button
                key={b}
                type="button"
                role="tab"
                aria-selected={board === b}
                className={board === b ? "ranks__tab ranks__tab--on" : "ranks__tab"}
                onClick={() => setBoard(b)}
              >
                {b === "players" ? "Players" : "Countries"}
              </button>
            ))}
          </div>

          {!shown && !error && <p className="ranks__note">Loading…</p>}
          {error && !shown && <p className="ranks__note">We couldn't load the board. It tries again every minute.</p>}
          {shown && shown.rows.length === 0 && (
            <p className="ranks__note">
              {board === "players"
                ? "Nobody signed in has pushed yet today. Tap THRUST to be first."
                : "Nobody has pushed yet today."}
            </p>
          )}
          {shown && shown.rows.length > 0 && (
            <ol className="ranks__list" aria-label={board === "players" ? "Top players today" : "Top countries today"}>
              {shown.rows.map((r) => (
                <Row
                  key={`${r.rank}-${r.name}`}
                  row={r}
                  board={board}
                  reportable={board === "players" && shown.signedIn && r.name !== me?.name}
                />
              ))}
            </ol>
          )}
          {shown && board === "players" && shown.signedIn && shown.rows.some((r) => r.name !== me?.name) && (
            <p className="ranks__note">Tap a name to report it if it's rude or hurtful.</p>
          )}

          {shown && me && board === "players" && !shown.signedIn ? (
            // Phase G1: the ghost row, where a guest would rank if they signed in.
            <Link href={signInHref("ghost")} className="ranks__me ranks__me--ghost" aria-label="Sign in to claim your spot on the board">
              <span className="ranks__me-rank num">{shown.ghostRank ? `#${int(shown.ghostRank)}` : "–"}</span>
              <Flag cc={me.cc} label={countryName(me.cc)} />
              <span className="ranks__name">
                {me.name} (you)
                <span className="ranks__me-hint">
                  {shown.ghostRank ? fillNudge(NUDGES.ghost, { rank: int(shown.ghostRank) }) : NUDGES.ghostZero}
                </span>
              </span>
              <span className="ranks__km num">
                {units.dist(me.km)}
              </span>
            </Link>
          ) : shown && me && (
            <Link href="/profile" className="ranks__me" aria-label="Your row: open your profile">
              <span className="ranks__me-rank num">{me.rank === null ? "–" : `#${int(me.rank)}`}</span>
              <Flag cc={me.cc} label={countryName(me.cc)} />
              <span className="ranks__name">
                {board === "countries" ? `${countryName(me.cc)} (yours)` : `${me.name} (you)`}
              </span>
              <span className="ranks__km num">
                {units.dist(me.km)}
              </span>
            </Link>
          )}
          {shown && me && me.rank !== null && (board === "countries" ? me.cc !== null : shown.signedIn) && (
            <RankShare board={board} rank={me.rank} cc={me.cc} rows={shown.rows} />
          )}
          {shown && board === "players" && !shown.signedIn && (
            <p className="ranks__note">
              Only signed-in crew are on the Players board. <Link href={signInHref("ghost")}>{ctaLabel(player.emailSignIn)}</Link> to join it; your
              progress comes with you.
            </p>
          )}
          {shown && board === "countries" && !shown.signedIn && (
            // Phase G1 (prompt 91): the countries board counts signed-in crew only.
            <p className="ranks__note">
              {fillNudge(NUDGES.countries, { country: me?.cc ? countryName(me.cc) : "your country" })}{" "}
              <Link href={signInHref("countries")}>{ctaLabel(player.emailSignIn)}</Link>
            </p>
          )}
        </main>
      )}
    </GameShell>
  );
}
