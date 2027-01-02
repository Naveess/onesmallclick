import { useEffect, useState, type ReactNode } from "react";
import { ACTIVE_WINDOW_MS, STATS_RANGES, type DayTotals, type StatsReport } from "../../../shared/stats";
import type { PlayersReport } from "../../../shared/nudges";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { dm, int, pct } from "./bits";
import { Chart } from "./Chart";
import { adminHref } from "./pages";

// The Stats page: phase A3a's numbers (prompts 232-233), laid out again in prompt 398 (admin A, stage 4). The last 7, 30
// or 90 days as six big numbers and a grid of charts, each against the same number of days before; then who comes back,
// where players come from, and the totals. Counts and charts only, never a list of players (docs/plan.md "A3a",
// decisions 63-66).

/** "31% (17/55)"; a phone has room for the percentage only. */
const share = (of: string, n: string) => (
  <>
    {of}
    <span className="adm__frac"> ({n})</span>
  </>
);
const ratio = (x: { of: number; back: number }) => (x.of > 0 ? share(pct(x.back, x.of), `${x.back}/${x.of}`) : "–");
const country = new Intl.DisplayNames("en-GB", { type: "region" });
const countryName = (cc: string | null) => {
  if (!cc || !/^[A-Z]{2}$/.test(cc) || cc === "XX" || cc === "T1") return "Not known";
  return country.of(cc) ?? cc;
};
const ukHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", hourCycle: "h23" });
const hh = (i: number) => `${String(i).padStart(2, "0")}:00`;

type Measure = Exclude<keyof DayTotals, "day">;
const CHARTS: { key: Measure; title: string; tone?: "orange"; unit?: string }[] = [
  { key: "newPlayers", title: "New players" },
  { key: "active", title: "Players each day" },
  { key: "newAccounts", title: "New accounts", tone: "orange" },
  { key: "taps", title: "Taps" },
  { key: "km", title: "Km pushed", tone: "orange" },
  { key: "activeMinutes", title: "Active minutes" },
  { key: "shares", title: "Shares", tone: "orange" },
  { key: "linkOpens", title: "Crew-link opens" },
  { key: "recruits", title: "Recruits", tone: "orange" },
];

/** One of two or more, as a row of joined buttons. */
function Choice<T extends string | number>({ label, options, value, onPick }: { label: string; options: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="adm__tabs" role="group" aria-label={label}>
      {options.map(([v, name]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** The busiest hours: the range's taps (or active minutes) by hour of the day, in UK time or UTC. */
function Hours({ hours }: { hours: StatsReport["hours"] }) {
  const [zone, setZone] = useState<"uk" | "utc">("uk");
  const [what, setWhat] = useState<"taps" | "activeMinutes">("taps");
  const sums = new Array(24).fill(0) as number[];
  for (const h of hours) {
    const at = new Date(`${h.hour}:00:00Z`);
    sums[zone === "uk" ? Number(ukHour.format(at)) : at.getUTCHours()] += h[what];
  }
  const most = Math.max(...sums);
  return (
    <Chart id="stats-hours" title="Busiest hours" values={sums} labels={sums.map((_, i) => hh(i))} tone="orange" sum={most > 0 ? `most at ${hh(sums.indexOf(most))}` : "none yet"}>
      <div className="adm__row2">
        <Choice label="Which clock" options={[["uk", "UK"], ["utc", "UTC"]] as const} value={zone} onPick={setZone} />
        <Choice label="What to count" options={[["taps", "Taps"], ["activeMinutes", "Minutes"]] as const} value={what} onPick={setWhat} />
      </div>
    </Chart>
  );
}

const signed = (v: number, digits = 0) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("en-GB", { maximumFractionDigits: digits });

/** The six big numbers, each with what it was. `fair`: the days before are all ones the game was there for. */
function Bigs({ r, compare }: { r: StatsReport; compare: boolean }) {
  const b = compare ? r.before : undefined;
  const fair = !!b?.firstDay && b.firstDay <= b.from;
  const timed = !!b?.firstTimed && b.firstTimed <= b.from;
  const counts = (now: number, was: number | undefined) => was !== undefined && (fair && was > 0 ? `${now === was ? "same" : `${signed(Math.round(((now - was) / was) * 100))}%`} · was ${int(was)}` : `was ${int(was)}`);
  const inPct = (a: number, of: number) => (of > 0 ? Math.round((a / of) * 100) : null);
  const rate = inPct(r.players.newSignedIn, r.players.newPlayers);
  const rateWas = b ? inPct(b.newSignedIn, b.newPlayers) : null;
  const minutes = r.playTime.medianPerPlayerDay;
  const tile = (n: string, label: string, was: ReactNode) => (
    <li className="stats__big">
      <span className="stats__n">{n}</span>
      <span className="stats__l">{label}</span>
      {was && <span className="stats__l adm__before">{was}</span>}
    </li>
  );
  const diff = (now: number, was: number, digits: number, unit = "") => (now === was ? "same as before" : `${signed(now - was, digits)}${unit} · was ${was}`);
  return (
    <ul className="adm__today adm__plain">
      {tile(int(r.players.newPlayers), "new players", counts(r.players.newPlayers, b?.newPlayers))}
      {tile(int(r.players.newAccounts), "new accounts", counts(r.players.newAccounts, b?.newAccounts))}
      {tile(
        rate === null ? "–" : `${rate}%`,
        "of new players signed in",
        b && (rate === null || rateWas === null ? "none to compare" : fair ? (rate === rateWas ? "same as before" : `${signed(rate - rateWas)} points · was ${rateWas}%`) : `was ${rateWas}%`),
      )}
      {tile(int(r.activity.range), `players in ${r.range} days`, counts(r.activity.range, b?.players))}
      {tile(String(minutes), "minutes, a typical day", b && (timed ? diff(minutes, b.medianPerPlayerDay, 1) : b.firstTimed ? `counted from ${dm(b.firstTimed)}` : "not counted before"))}
      {tile(String(r.sharing.k), "recruits per player", b && (fair ? diff(r.sharing.k, b.k, 3) : `was ${b.k}`))}
    </ul>
  );
}

function Card({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Window as="section" className="admin__card" aria-labelledby={id}>
      <h2 id={id} className="admin__h2">
        {title}
      </h2>
      {children}
    </Window>
  );
}

const Facts = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="adm__facts adm__facts--one">
    {rows.map(([k, v]) => (
      <div key={k} className="adm__fact">
        <dt>{k}</dt>
        <dd>{v}</dd>
      </div>
    ))}
  </dl>
);

/** A table with its first column as the row's name; the others are numbers. */
function Numbers({ head, rows, label }: { head: string[]; rows: [string, ...ReactNode[]][]; label: string }) {
  return (
    <div className="stats__scroll" role="region" aria-label={label} tabIndex={0}>
      <table className="stats__table adm__sources">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest]) => (
            <tr key={first}>
              <th scope="row">{first}</th>
              {rest.map((v, i) => (
                <td key={i}>{typeof v === "number" ? int(v) : v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatsTab() {
  const [range, setRange] = useState<number>(30);
  const [compare, setCompare] = useState(true);
  const [r, setR] = useState<StatsReport | null>(null);
  const [all, setAll] = useState<PlayersReport | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let gone = false;
    setError("");
    const failed = (e: Error) => gone || setError(e.message);
    adminCall<StatsReport>(`stats?range=${range}&before=1`).then((x) => gone || setR(x), failed);
    adminCall<PlayersReport>("players").then((x) => gone || setAll(x), failed);
    return () => {
      gone = true;
    };
  }, [range]);

  const b = compare ? r?.before : undefined;
  const short = b && (!b.firstDay || b.firstDay > b.from);
  return (
    <>
      <div className="adm__bar2">
        <Choice label="How many days" options={STATS_RANGES.map((d) => [d, `${d} days`] as const)} value={range} onPick={setRange} />
        <div className="adm__tabs">
          <button type="button" aria-pressed={compare} onClick={() => setCompare(!compare)}>
            Compare with the {range} days before
          </button>
        </div>
        <a className="pbtn pbtn--outline" href={`/api/admin/stats-csv?range=${range}`} download>
          Download CSV
        </a>
      </div>
      {error && (
        <p className="admin__error" role="alert">
          Couldn't load: {error}
        </p>
      )}
      {!r && !error && <p className="admin__note">Loading…</p>}
      {r && (
        <div className={r.range === range ? undefined : "adm__waiting"} aria-busy={r.range !== range}>
          <p className="admin__note adm__legend">
            {b && (
              <>
                <span className="adm__key">
                  <i className="adm__key-now" aria-hidden="true" /> {dm(r.from)} to {dm(r.to)}
                </span>
                <span className="adm__key">
                  <i className="adm__key-was" aria-hidden="true" /> {dm(b.from)} to {dm(b.to)}, the {r.range} days before
                </span>
              </>
            )}
            {!b && (
              <span>
                {dm(r.from)} to {dm(r.to)}.
              </span>
            )}
            <span>Counts only, never who. Days are UTC, and today is still filling up.</span>
            {short && (
              <span>{b.firstDay && b.firstDay <= b.to ? `The game's numbers start on ${dm(b.firstDay)}, so the days before aren't a full ${r.range}.` : "There are no numbers from the days before."}</span>
            )}
          </p>
          <Bigs r={r} compare={compare} />
          <div className="adm__grid3">
            {CHARTS.map((c) => (
              <Chart
                key={c.key}
                id={`stats-${c.key.toLowerCase()}`}
                title={c.title}
                tone={c.tone}
                values={r.days.map((d) => d[c.key])}
                labels={r.days.map((d) => dm(d.day))}
                before={b && { values: b.days.map((d) => d[c.key]), labels: b.days.map((d) => dm(d.day)) }}
                sum={c.key === "active" ? `most ${int(Math.max(...r.days.map((d) => d.active)))}` : undefined}
              />
            ))}
            <Hours hours={r.hours} />
            <Card id="stats-ret" title="Who comes back">
              <p className="admin__note">Of the players who started in a week, how many played again exactly 1, 7 and 30 days later. A new week fills in as it gets old enough.</p>
              {r.retention.length === 0 ? (
                <p className="admin__note">No new players in these days.</p>
              ) : (
                <Numbers
                  label="Who comes back, by the week they started"
                  head={["Week of", "Players", "Next day", "A week on", "A month on"]}
                  rows={r.retention.map((c): [string, ...ReactNode[]] => [dm(c.week), c.players, ratio(c.d1), ratio(c.d7), ratio(c.d30)])}
                />
              )}
            </Card>
            <Card id="stats-where" title="Countries and devices">
              {r.other.countries.length > 0 && <Numbers label="New players by country" head={["Country", "New players"]} rows={r.other.countries.map((c): [string, ...ReactNode[]] => [countryName(c.cc), c.n])} />}
              <p className="admin__note">{r.other.kinds.map((k) => `${k.kind === "unknown" ? "not known" : k.kind} ${int(k.n)}`).join(" · ") || "No new players in these days."}</p>
            </Card>
          </div>
          <div className="adm__grid3 adm__grid3--last">
            <Card id="stats-src" title="Where players come from">
              <p className="admin__note">The first link a browser came from. "unknown" is a browser from before this was counted.</p>
              {r.sources.length === 0 ? (
                <p className="admin__note">No new players in these days.</p>
              ) : (
                <Numbers
                  label="Where players come from"
                  head={["Source", "New", "Signed in", "Next day", "A week on", "Taps"]}
                  rows={r.sources.map((s): [string, ...ReactNode[]] => [s.source, s.newPlayers, share(pct(s.signedIn, s.newPlayers), int(s.signedIn)), ratio(s.d1), ratio(s.d7), s.taps])}
                />
              )}
              {r.referrers.length > 0 && <p className="admin__note">"other" came from: {r.referrers.map((x) => `${x.host} ${int(x.n)}`).join(" · ")}</p>}
              <a className="admin__link adm__more" href={adminHref("community", "com-accounts")}>
                Links to post, that count who came
              </a>
            </Card>
            <Card id="stats-time" title="Play time and sharing">
              <Facts
                rows={[
                  ["Minutes per player per day, average", r.playTime.avgPerPlayerDay],
                  ["Minutes per player per day, middle", r.playTime.medianPerPlayerDay],
                  ["Hours played in all", int(r.playTime.totalMinutes / 60)],
                  ["Days played, adding up every player's", int(r.playTime.playerDays)],
                  ["New players through a crew link", int(r.sharing.arrived)],
                  ["Crew links made, ever", int(r.sharing.crewLinks)],
                  ...r.players.signupsByNudge.map((x): [string, ReactNode] => [`Signed up from ${x.source ? `"${x.source}"` : "the sign-in page"}`, int(x.n)]),
                ]}
              />
              <p className="admin__note">A player counts as active for {ACTIVE_WINDOW_MS / 60_000} minutes after each tap, buy or caught comet.</p>
            </Card>
            <Card id="stats-all" title="Right now">
              <Facts
                rows={[
                  ["Players today", int(r.activity.today)],
                  ["Players in 7 days", int(r.activity.week)],
                  ["Players in 30 days", int(r.activity.month)],
                  ...(all
                    ? ([
                        ["Accounts, ever", `${int(all.accounts.total)} (${int(all.accounts.day)} new in 24 h)`],
                        ["Browsers, ever", `${int(all.devices.total)} (${int(all.devices.newDay)} new in 24 h)`],
                        ["New players signed in, 7 days", `${int(all.conversion.signedIn)} of ${int(all.conversion.newPlayers)} (${pct(all.conversion.signedIn, all.conversion.newPlayers)})`],
                        ["New in 24 h, by country", all.newByCountry.map((x) => `${countryName(x.cc)} ${int(x.n)}`).join(", ") || "none"],
                      ] as [string, ReactNode][])
                    : []),
                  ["Browsers with alerts on", int(r.other.alerts)],
                  ["Accounts with crew emails on", int(r.other.crewEmails)],
                  ["Browsers that opened the installed app", int(r.other.installed)],
                ]}
              />
            </Card>
          </div>
          <details className="adm__done adm__daily">
            <summary>Day by day, in numbers</summary>
            <Numbers label="Every day's totals" head={["Day", ...CHARTS.map((c) => c.title)]} rows={[...r.days].reverse().map((d): [string, ...ReactNode[]] => [dm(d.day), ...CHARTS.map((c) => d[c.key])])} />
          </details>
        </div>
      )}
    </>
  );
}
