import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ADMIN_TEXT_MAX, type HeldKind, type PlayerDetail } from "../../../shared/admin";
import { stopName } from "../../../shared/campaign";
import { UPGRADES } from "../../../shared/upgrades";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { countryName } from "../../game/countries";
import { AdminError, adminCall } from "./api";
import { Bars, Big, ago, dm, int } from "./bits";
import { Fixes, LogLine, SaveStates, type FixChoice } from "./Fixes";
import { PlayerMessages } from "./Messages";
import { Moderation } from "./Moderation";
import { adminHref } from "./pages";

// One player, beside the list on Players (phase A1a; prompt 396 gave it tabs, each with its own address). A tab stays as
// it was while you look at another, so a half-written message isn't lost. What a fix or an action did is said at the top,
// because the forms under it start again with the new numbers.

export const PLAYER_TABS = [
  { id: "summary", name: "Summary" },
  { id: "fixes", name: "Fixes" },
  { id: "moderation", name: "Moderation" },
  { id: "saves", name: "Save states" },
  { id: "messages", name: "Messages" },
  { id: "notes", name: "Notes" },
] as const;
type PlayerTab = (typeof PLAYER_TABS)[number]["id"];

const when = (ms: number | null) => (ms ? new Date(ms).toISOString().replace("T", " ").slice(0, 16) + " UTC" : "never");
const seen = (ms: number | null) => (ms ? ago(ms) : "never");
const mask = (email: string) => email.replace(/^(.)[^@]*(@.*)$/, "$1•••$2");
export const HELD_NAMES: Record<Exclude<HeldKind, null>, string> = { hide: "Hidden", timeout: "Timed out", ban: "Banned" };
export const signInName = (p: { kind: "account" | "guest"; google: boolean }) => (p.kind === "guest" ? "Guest" : p.google ? "Google" : "Email");

/** An email, masked until tapped (it's personal data: shown only when needed). */
function Email({ email }: { email: string }) {
  const [shown, setShown] = useState(false);
  return (
    <button type="button" className="admin__link adm__tap" onClick={() => setShown(!shown)} aria-label={shown ? "Hide email" : "Show email"}>
      {shown ? email : mask(email)}
    </button>
  );
}

/** One player's numbers, asked for again by `reload`. An answer for a player picked before this one is dropped. */
export function usePlayer(key: string | null) {
  const [p, setP] = useState<PlayerDetail | null>(null);
  const [error, setError] = useState("");
  const asked = useRef(0);
  const reload = useCallback(() => {
    const mine = ++asked.current;
    if (!key) return;
    adminCall<PlayerDetail>(`player?key=${encodeURIComponent(key)}`).then(
      (d) => mine === asked.current && (setP(d), setError("")),
      (e: Error) => {
        if (mine !== asked.current) return;
        setError(e.message);
        if (e instanceof AdminError && e.status === 404) setP(null); // merged away or deleted
      },
    );
  }, [key]);
  useEffect(() => {
    setP(null);
    setError("");
    reload();
    return () => void asked.current++;
  }, [reload]);
  return { p: p?.key === key ? p : null, setP, error, reload };
}

/** The last 30 days, oldest first, with the days they didn't play as zero. */
export function last30(days: PlayerDetail["days"]) {
  const by = new Map(days.map((d) => [d.day, d]));
  return Array.from({ length: 30 }, (_, i) => {
    const day = new Date(Date.now() - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return by.get(day) ?? { day, km: 0, taps: 0, pinged: false };
  });
}

/** The name with what kind of player they are, as on both pages. */
export function PlayerHead({ p, id, children }: { p: PlayerDetail; id: string; children?: ReactNode }) {
  const c = p.profile.country;
  return (
    <div className="adm__who">
      <h2 id={id} className="admin__h2">
        {p.profile.name}
      </h2>
      {c && (
        <span className="adm__tag" title={countryName(c)}>
          {c}
        </span>
      )}
      <span className="adm__tag adm__tag--blue">{signInName({ kind: p.kind, google: p.profile.google })}</span>
      {p.standing && <span className="adm__tag adm__tag--orange">{HELD_NAMES[p.standing]}</span>}
      {children}
    </div>
  );
}

interface PlayerProps {
  playerKey: string;
  tab: string | null;
  /** On a narrower screen: the way back to the list. */
  onBack?: () => void;
  onOpen: (key: string, tab?: string | null) => void;
  /** Something about them changed (the list may show it). */
  onChanged: () => void;
}

export function Player({ playerKey, tab, onBack, onOpen, onChanged }: PlayerProps) {
  const { p, setP, error, reload } = usePlayer(playerKey);
  const [said, setSaid] = useState("");
  const [gone, setGone] = useState(false);
  const [version, setVersion] = useState(0);
  const [fix, setFix] = useState<FixChoice>(tab === "rename" ? "name" : "set");
  const [gift, setGift] = useState(false);
  // "rename": Fixes, with Name picked (from a reported name on Flags).
  const at: PlayerTab = tab === "rename" ? "fixes" : (PLAYER_TABS.find((t) => t.id === tab)?.id ?? "summary");
  const [opened, setOpened] = useState<Set<PlayerTab>>(() => new Set([at]));
  useEffect(() => {
    setOpened((s) => (s.has(at) ? s : new Set(s).add(at)));
  }, [at]);

  const changed = (what = "") => {
    setSaid(what);
    setVersion((v) => v + 1);
    reload();
    onChanged();
  };
  const go = (to: PlayerTab) => onOpen(playerKey, to === "summary" ? null : to);
  const back = onBack && (
    <PixelButton variant="outline" className="adm__back" onClick={onBack}>
      ← Back to the list
    </PixelButton>
  );
  const status = said && (
    <p className="adm__said" role="status">
      {said}
    </p>
  );

  if (gone || !p)
    return (
      <>
        {back}
        <Window as="section" className="admin__card adm__player">
          {status}
          {gone ? (
            <p className="admin__note" role="status">
              The account was deleted. Its save state stays 90 days.
            </p>
          ) : error ? (
            <p className="admin__error">{error}</p>
          ) : (
            <p className="admin__note">Loading…</p>
          )}
        </Window>
      </>
    );

  const pane = (id: PlayerTab, content: () => ReactNode) =>
    (opened.has(id) || at === id) && (
      <div key={id} className="adm__pane" hidden={at !== id}>
        {content()}
      </div>
    );
  return (
    <>
      {back}
      <Window as="section" className="admin__card adm__player" aria-labelledby="pl-name">
        <PlayerHead p={p} id="pl-name">
          {p.openFlags > 0 && (
            <a className="adm__tag adm__tag--flag" href={adminHref("flags", p.key)}>
              {p.openFlags} {p.openFlags === 1 ? "flag" : "flags"}
            </a>
          )}
        </PlayerHead>
        <nav className="adm__tabs" aria-label={`About ${p.profile.name}`}>
          {PLAYER_TABS.map((t) => (
            <a key={t.id} href={adminHref("players", p.key, t.id === "summary" ? null : t.id)} aria-current={at === t.id ? "page" : undefined} onClick={() => setSaid("")}>
              {t.name}
              {t.id === "notes" && p.notes.length > 0 ? ` · ${p.notes.length}` : ""}
            </a>
          ))}
        </nav>
        {status}
        {error && <p className="admin__error">{error}</p>}
        {pane("summary", () => (
          <Summary
            p={p}
            onOpen={onOpen}
            onMessage={(credits) => (setGift(credits), go("messages"))}
            onRename={() => (setFix("name"), go("fixes"))}
            onModerate={() => go("moderation")}
          />
        ))}
        {pane("fixes", () => (
          <Fixes key={`${version}-${fix}`} p={p} start={fix} onChanged={changed} onGone={() => (setGone(true), onChanged())} />
        ))}
        {pane("moderation", () => (
          <Moderation key={version} p={p} onChanged={changed} />
        ))}
        {pane("saves", () => (
          <SaveStates key={version} p={p} onChanged={changed} />
        ))}
        {pane("messages", () => (
          <PlayerMessages key={String(gift)} p={p} credits={gift} />
        ))}
        {pane("notes", () => (
          <Notes p={p} onSaved={setP} onChanged={changed} />
        ))}
      </Window>
    </>
  );
}

interface SummaryProps {
  p: PlayerDetail;
  onOpen: (key: string) => void;
  onMessage: (credits: boolean) => void;
  onRename: () => void;
  onModerate: () => void;
}

function Summary({ p, onOpen, onMessage, onRename, onModerate }: SummaryProps) {
  const pr = p.profile;
  const days = last30(p.days);
  const busiest = days.reduce((m, d) => Math.max(m, d.taps), 0);
  const [by, setBy] = useState<"km" | "taps">("km");
  const fact = (name: string, value: ReactNode, wide = false) => (
    <div className={wide ? "adm__fact adm__fact--wide" : "adm__fact"}>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
  const from = pr.recruitedBy ? null : p.source;
  return (
    <>
      <div className="stats__bigs adm__bigs">
        <Big n={p.progress ? int(p.progress.credits) : "–"} label="credits" />
        <Big n={int(p.totals.km)} label="km, all time" />
        <Big n={int(p.totals.taps)} label="taps, all time" />
        <Big n={p.progress ? int(p.progress.patches) : "–"} label="patches" />
      </div>

      <div className="adm__row2">
        <PixelButton onClick={() => onMessage(false)}>Send a message</PixelButton>
        <PixelButton variant="outline" onClick={() => onMessage(true)}>
          Give credits
        </PixelButton>
        <PixelButton variant="outline" onClick={onRename}>
          Rename
        </PixelButton>
        <PixelButton variant="orange" onClick={onModerate}>
          Warn or hide…
        </PixelButton>
      </div>

      <div className="adm__days30">
        <div className="adm__tabs" role="group" aria-label="What the chart shows">
          <button type="button" aria-pressed={by === "km"} onClick={() => setBy("km")}>
            Km
          </button>
          <button type="button" aria-pressed={by === "taps"} onClick={() => setBy("taps")}>
            Taps
          </button>
        </div>
        <Bars label={`${by === "km" ? "Km" : "Taps"} a day, last 30 days`} values={days.map((d) => d[by])} labels={days.map((d) => dm(d.day))} />
        {busiest > 15 * 3600 * 2 && <p className="admin__error">Busiest day: {int(busiest)} taps, over 2 hours at the 15-a-second cap.</p>}
        {p.days.length > 0 && (
          <details className="adm__done">
            <summary>Day by day</summary>
            <div className="stats__scroll">
              <table className="stats__table adm__sources">
                <thead>
                  <tr>
                    <th scope="col">Day (UTC)</th>
                    <th scope="col">Km</th>
                    <th scope="col">Taps</th>
                    <th scope="col">Pinged</th>
                  </tr>
                </thead>
                <tbody>
                  {p.days.map((d) => (
                    <tr key={d.day}>
                      <th scope="row">{dm(d.day)}</th>
                      <td>{int(d.km)}</td>
                      <td>{int(d.taps)}</td>
                      <td>{d.pinged ? "yes" : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>

      <dl className="adm__facts">
        {fact("Joined", when(pr.createdAt).slice(0, 10))}
        {fact("Last seen", seen(pr.lastSeen))}
        {fact(
          "Came from",
          pr.recruitedBy ? (
            <>
              <button type="button" className="admin__link adm__tap" onClick={() => onOpen(pr.recruitedBy!.key)}>
                {pr.recruitedBy.name ?? pr.recruitedBy.key}
              </button>
              's crew link ({pr.recruitedBy.moment} via {pr.recruitedBy.channel})
            </>
          ) : from && from !== "direct" ? (
            from
          ) : from ? (
            "straight here"
          ) : (
            "not known"
          ),
        )}
        {pr.signupSource && fact("Signed up at", `the ${pr.signupSource} nudge`)}
        {pr.email && fact("Email", <Email email={pr.email} />)}
        {p.kind === "account" && pr.nameChosen === false && fact("Name", "not chosen yet")}
        {fact("Crew link", pr.crewCode ? `/c/${pr.crewCode}` : "none")}
        {fact("Recruits", `${pr.recruits.recruits} of ${pr.recruits.arrived} who arrived`)}
        {fact("Pings", int(p.totals.pings))}
        {fact("Votes", int(p.totals.votes))}
        {fact("Reports sent", int(p.totals.feedback))}
        {fact("Alerts", pr.alerts ? "on" : "off")}
        {pr.countryChangedAt && fact("Country changed", when(pr.countryChangedAt).slice(0, 10))}
        {fact(
          "Crew rewards",
          `${pr.recruits.rewarded}${pr.recruits.sameNetwork ? ` · ${pr.recruits.sameNetwork} on the same network` : ""}${pr.recruits.overWeek ? ` · ${pr.recruits.overWeek} over the weekly 5` : ""}`,
        )}
        {p.progress && fact("Upgrades", UPGRADES.map((u) => `${u.name} ${p.progress!.levels[u.key] ?? 0}`).join(" · "), true)}
        {p.progress && fact("Handovers", `${int(Math.floor(p.progress.patches / 3))} (3 patches each) · ${int(p.progress.kmSinceShift)} km toward the next, as of ${when(p.progress.savedAt)}`, true)}
        {fact("Badges", p.badges.length ? p.badges.map((b) => `${b.name} (${dm(when(b.at).slice(0, 10))})`).join(" · ") : "none yet", true)}
        {fact(
          "Legs flown",
          p.legs.length
            ? p.legs.map((l) => `${l.stop ? stopName(l.stop) : `mission ${l.missionId}`}${l.medal ? ` ${l.medal}` : ""}: ${int(l.km)} km`).join(" · ")
            : "none to arrival yet",
          true,
        )}
        {p.nameHistory.length > 0 &&
          fact("Names before", p.nameHistory.map((n) => `${n.oldName ?? "?"} → ${n.newName} (${when(n.at).slice(0, 10)}, ${n.by})`).join(" · "), true)}
        {fact(
          p.devices.length === 1 ? "Browser" : "Browsers",
          <>
            {p.devices.map((d) => (
              <span key={d.id} className="adm__device">
                <span className="admin__mono">{d.id.slice(0, 8)}</span> {d.name}
                {d.country ? ` · ${d.country}` : ""} · first {when(d.createdAt).slice(0, 10)} · last {seen(d.lastSeen)}
              </span>
            ))}
            {p.kind === "account" && (
              <span className="adm__device">
                {p.sessions.count} signed in{p.sessions.lastCreated ? `, the newest from ${when(p.sessions.lastCreated)}` : ""}
              </span>
            )}
          </>,
          true,
        )}
        {fact("Key", <span className="admin__mono">{p.key}</span>, true)}
      </dl>
    </>
  );
}

/** Private notes, and what admins have changed about them (with Undo). */
function Notes({ p, onSaved, onChanged }: { p: PlayerDetail; onSaved: (p: PlayerDetail) => void; onChanged: (what?: string) => void }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const add = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onSaved(await adminCall<PlayerDetail>("note", { key: p.key, text: note }));
      setNote("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <form className="admin__fix" onSubmit={add}>
        <label className="admin__field">
          <span className="label">Add a private note</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, ADMIN_TEXT_MAX))} rows={2} />
        </label>
        <PixelButton type="submit" disabled={busy || !note.trim()}>
          Save note
        </PixelButton>
        {error && <p className="admin__error" role="alert">{error}</p>}
      </form>
      {p.notes.length > 0 && (
        <ul className="adm__list">
          {p.notes.map((n) => (
            <li key={n.id}>
              <p className="admin__note">{n.text}</p>
              <p className="adm__small">
                {when(n.at)} · {n.admin}
              </p>
            </li>
          ))}
        </ul>
      )}
      <h3 className="admin__h3">What admins changed</h3>
      {p.log.length === 0 && <p className="admin__note">Nothing yet.</p>}
      {p.log.length > 0 && (
        <ul className="admin__days">
          {p.log.map((l) => (
            <LogLine key={l.id} l={l} name={p.profile.name} onChanged={() => onChanged("Undone. A save state was taken first.")} />
          ))}
        </ul>
      )}
    </>
  );
}
