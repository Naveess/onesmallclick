import { useEffect, useState } from "react";
import { SOURCE_LINKS, STATS_RANGES, type DayTotals, type StatsReport } from "../../../shared/stats";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";

// Phase A3a (prompts 232-233): the Stats tab. Sign-ups, activity, play time, retention, sharing and where players come
// from, for the last 7, 30 or 90 days, with the daily totals as CSV. Counts and charts only, never a list of players
// (docs/plan.md "A3a", decisions 63-66). Charts are plain SVG bars; no library.

const int = (v: number) => Math.round(v).toLocaleString("en-GB");
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");
const ratio = (x: { of: number; back: number }) => (x.of > 0 ? `${pct(x.back, x.of)} (${x.back}/${x.of})` : "–");
const dm = (day: string) => `${Number(day.slice(8))} ${new Date(`${day}T12:00:00Z`).toLocaleString("en-GB", { month: "short", timeZone: "UTC" })}`;

/** Bars, one per item, in the palette's blue (or orange), with the biggest value and the first and last labels. */
function Bars({ label, values, labels, tone = "blue", unit = "" }: { label: string; values: number[]; labels: string[]; tone?: "blue" | "orange"; unit?: string }) {
  const max = Math.max(1, ...values);
  const total = values.reduce((t, v) => t + v, 0);
  const w = 10;
  return (
    <figure className="stats__chart">
      <figcaption className="stats__cap">
        <span>{label}</span>
        <span className="num">
          total {int(total)}
          {unit} · most {int(Math.max(0, ...values))}
          {unit}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${values.length * w} 100`}
        preserveAspectRatio="none"
        className={`stats__svg stats__svg--${tone}`}
        role="img"
        aria-label={`${label}: ${values.map((v, i) => `${labels[i]} ${int(v)}`).join(", ")}`}
      >
        {values.map((v, i) => {
          const h = v > 0 ? Math.max(2, (v / max) * 100) : 0;
          return (
            <rect key={i} x={i * w + 1} y={100 - h} width={w - 2} height={h}>
              <title>{`${labels[i]}: ${int(v)}${unit}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="stats__axis num">
        <span>{labels[0]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </figure>
  );
}

function DayBars({ days, pick, label, tone, unit }: { days: DayTotals[]; pick: (d: DayTotals) => number; label: string; tone?: "blue" | "orange"; unit?: string }) {
  return <Bars label={label} values={days.map(pick)} labels={days.map((d) => dm(d.day))} tone={tone} unit={unit} />;
}

const ukHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", hourCycle: "h23" });

/** The busiest hours: the range's taps (or active minutes) by hour of the day, in UTC or UK time. */
function Hours({ hours }: { hours: StatsReport["hours"] }) {
  const [uk, setUk] = useState(true);
  const [what, setWhat] = useState<"taps" | "activeMinutes">("taps");
  const sums = new Array(24).fill(0) as number[];
  for (const h of hours) {
    const at = new Date(`${h.hour}:00:00Z`);
    const i = uk ? Number(ukHour.format(at)) : at.getUTCHours();
    sums[i] += h[what];
  }
  const busiest = sums.indexOf(Math.max(...sums));
  return (
    <div className="stats__block">
      <div className="admin__row">
        <PixelButton variant={uk ? "blue" : "outline"} onClick={() => setUk(true)}>
          UK time
        </PixelButton>
        <PixelButton variant={uk ? "outline" : "blue"} onClick={() => setUk(false)}>
          UTC
        </PixelButton>
        <PixelButton variant={what === "taps" ? "blue" : "outline"} onClick={() => setWhat("taps")}>
          Taps
        </PixelButton>
        <PixelButton variant={what === "taps" ? "outline" : "blue"} onClick={() => setWhat("activeMinutes")}>
          Active minutes
        </PixelButton>
      </div>
      <Bars
        label={`Busiest hours (${uk ? "UK time" : "UTC"})${sums[busiest] > 0 ? `: ${String(busiest).padStart(2, "0")}:00` : ""}`}
        values={sums}
        labels={sums.map((_, i) => `${String(i).padStart(2, "0")}:00`)}
        tone="orange"
      />
    </div>
  );
}

function Big({ n, label }: { n: string; label: string }) {
  return (
    <div className="stats__big">
      <span className="stats__n num">{n}</span>
      <span className="stats__l">{label}</span>
    </div>
  );
}

export function StatsTab() {
  const [range, setRange] = useState<number>(30);
  const [r, setR] = useState<StatsReport | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const load = async (to = range) => {
    setError("");
    try {
      const res = await fetch(`/api/admin/stats?range=${to}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error ?? `Error ${res.status}`);
      setR(data as StatsReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  useEffect(() => {
    void load(range);
  }, [range]);

  const copy = async (s: string) => {
    const link = `${location.origin}/?from=${s}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(s);
    } catch {
      setCopied("");
      window.prompt("Copy this link", link);
    }
  };

  return (
    <>
      <Window as="section" className="admin__card" aria-labelledby="stats-h">
        <h2 id="stats-h" className="admin__h2">
          Stats{r ? ` · ${dm(r.from)} to ${dm(r.to)}` : ""}
        </h2>
        <p className="admin__note">
          Counts only, never who. A player here is a browser (it keeps its id when it signs in). Days are UTC; today is
          still filling up.
        </p>
        <div className="admin__row" role="group" aria-label="Range">
          {STATS_RANGES.map((d) => (
            <PixelButton key={d} variant={range === d ? "blue" : "outline"} onClick={() => setRange(d)} aria-pressed={range === d}>
              {d} days
            </PixelButton>
          ))}
          <PixelButton variant="outline" onClick={() => void load()}>
            Refresh
          </PixelButton>
          <a className="admin__link stats__csv" href={`/api/admin/stats-csv?range=${range}`} download>
            Download the daily totals (CSV)
          </a>
        </div>
        {error && (
          <p className="admin__error" role="alert">
            Couldn't load: {error}
          </p>
        )}
        {!r && !error && <p className="admin__note">…</p>}
      </Window>

      {r && (
        <div className="admin__cols">
          <div className="admin__col">
            <Window as="section" className="admin__card" aria-labelledby="stats-players">
              <h2 id="stats-players" className="admin__h2">
                Players
              </h2>
              <div className="stats__bigs">
                <Big n={int(r.players.newPlayers)} label="new players (played at least once)" />
                <Big n={int(r.players.newAccounts)} label="new accounts" />
                <Big n={pct(r.players.newSignedIn, r.players.newPlayers)} label={`of new players signed in (${int(r.players.newSignedIn)})`} />
              </div>
              <DayBars days={r.days} pick={(d) => d.newPlayers} label="New players per day" />
              <DayBars days={r.days} pick={(d) => d.newAccounts} label="New accounts per day" tone="orange" />
              <p className="admin__note num">
                Sign-ups by nudge: {r.players.signupsByNudge.map((x) => `${x.source ?? "direct or the sign-in page"} ${int(x.n)}`).join(" · ") || "none yet"}
              </p>
            </Window>

            <Window as="section" className="admin__card" aria-labelledby="stats-time">
              <h2 id="stats-time" className="admin__h2">
                Play time
              </h2>
              <p className="admin__note">
                Active minutes: the 2 minutes after each tap, buy or caught comet (decision 63). Counted from this update on.
              </p>
              <div className="stats__bigs">
                <Big n={`${r.playTime.avgPerPlayerDay}`} label="average minutes per player per day" />
                <Big n={`${r.playTime.medianPerPlayerDay}`} label="median minutes per player per day" />
                <Big n={int(r.playTime.totalMinutes / 60)} label={`hours in all (${int(r.playTime.playerDays)} player-days)`} />
              </div>
              <DayBars days={r.days} pick={(d) => d.activeMinutes} label="Active minutes per day" unit=" min" />
            </Window>

            <Window as="section" className="admin__card" aria-labelledby="stats-ret">
              <h2 id="stats-ret" className="admin__h2">
                Retention
              </h2>
              <p className="admin__note">
                Of the players who started in a week, how many played again exactly 1, 7 and 30 days after their first day.
                Only players old enough to have come back count (so a new week fills in).
              </p>
              {r.retention.length === 0 ? (
                <p className="admin__note">No new players in this range.</p>
              ) : (
                <div className="stats__scroll">
                  <table className="stats__table num">
                    <thead>
                      <tr>
                        <th scope="col">Week of</th>
                        <th scope="col">Players</th>
                        <th scope="col">Day 1</th>
                        <th scope="col">Day 7</th>
                        <th scope="col">Day 30</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.retention.map((c) => (
                        <tr key={c.week}>
                          <th scope="row">{dm(c.week)}</th>
                          <td>{int(c.players)}</td>
                          <td>{ratio(c.d1)}</td>
                          <td>{ratio(c.d7)}</td>
                          <td>{ratio(c.d30)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Window>
          </div>
          <div className="admin__col">
            <Window as="section" className="admin__card" aria-labelledby="stats-activity">
              <h2 id="stats-activity" className="admin__h2">
                Activity
              </h2>
              <div className="stats__bigs">
                <Big n={int(r.activity.today)} label="players today" />
                <Big n={int(r.activity.week)} label="this week (7 days)" />
                <Big n={int(r.activity.month)} label="this month (30 days)" />
              </div>
              <DayBars days={r.days} pick={(d) => d.active} label="Players per day" />
              <DayBars days={r.days} pick={(d) => d.taps} label="Taps per day" />
              <DayBars days={r.days} pick={(d) => d.km} label="Km pushed per day" unit=" km" tone="orange" />
              <Hours hours={r.hours} />
            </Window>

            <Window as="section" className="admin__card" aria-labelledby="stats-other">
              <h2 id="stats-other" className="admin__h2">
                Other numbers
              </h2>
              <ul className="admin__note">
                <li className="num">Browsers with alerts on: {int(r.other.alerts)}</li>
                <li className="num">Accounts with crew emails on: {int(r.other.crewEmails)}</li>
                <li className="num">Browsers that opened the installed app: {int(r.other.installed)}</li>
                <li className="num">New players by device: {r.other.kinds.map((k) => `${k.kind} ${int(k.n)}`).join(" · ") || "none"}</li>
                <li className="num">New players by country: {r.other.countries.map((c) => `${c.cc ?? "?"} ${int(c.n)}`).join(" · ") || "none"}</li>
              </ul>
            </Window>
          </div>
          <div className="admin__col">
            <Window as="section" className="admin__card" aria-labelledby="stats-share">
              <h2 id="stats-share" className="admin__h2">
                Sharing and growth
              </h2>
              <div className="stats__bigs">
                <Big n={int(r.sharing.shares)} label="shares" />
                <Big n={int(r.sharing.linkOpens)} label="crew-link opens" />
                <Big n={int(r.sharing.arrived)} label="new players through a link" />
                <Big n={int(r.sharing.recruits)} label="recruits (played)" />
                <Big n={r.sharing.k.toFixed(3)} label="K (recruits per active player)" />
                <Big n={int(r.sharing.crewLinks)} label="crew links, ever" />
              </div>
              <DayBars days={r.days} pick={(d) => d.shares} label="Shares per day" tone="orange" />
              <DayBars days={r.days} pick={(d) => d.recruits} label="Recruits per day" />
            </Window>

            <Window as="section" className="admin__card" aria-labelledby="stats-src">
              <h2 id="stats-src" className="admin__h2">
                Where players come from
              </h2>
              <p className="admin__note">
                The first link a browser came from: <span className="admin__mono">?from=</span>, then a crew link, then the
                site that sent it, else direct. "unknown" is a browser from before this update.
              </p>
              {r.sources.length === 0 ? (
                <p className="admin__note">No new players in this range.</p>
              ) : (
                <div className="stats__scroll">
                  <table className="stats__table num">
                    <thead>
                      <tr>
                        <th scope="col">Source</th>
                        <th scope="col">New players</th>
                        <th scope="col">Signed in</th>
                        <th scope="col">Day 1</th>
                        <th scope="col">Day 7</th>
                        <th scope="col">Taps</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.sources.map((s) => (
                        <tr key={s.source}>
                          <th scope="row">{s.source}</th>
                          <td>{int(s.newPlayers)}</td>
                          <td>
                            {int(s.signedIn)} ({pct(s.signedIn, s.newPlayers)})
                          </td>
                          <td>{ratio(s.d1)}</td>
                          <td>{ratio(s.d7)}</td>
                          <td>{int(s.taps)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {r.referrers.length > 0 && (
                <p className="admin__note num">"other" came from: {r.referrers.map((x) => `${x.host} ${int(x.n)}`).join(" · ")}</p>
              )}
              <h3 className="stats__h3">Your source links</h3>
              <p className="admin__note">
                Put these in your bios and posts. Add <span className="admin__mono">?from=</span> to any game link too (for
                example a crew link), and any other word works (letters, digits and dashes).
              </p>
              <ul className="stats__links">
                {SOURCE_LINKS.map((s) => (
                  <li key={s}>
                    <span className="admin__mono">
                      {location.host}/?from={s}
                    </span>
                    <PixelButton variant="outline" onClick={() => void copy(s)}>
                      {copied === s ? "Copied" : "Copy"}
                    </PixelButton>
                  </li>
                ))}
              </ul>
            </Window>
          </div>
        </div>
      )}
    </>
  );
}
