import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ADMIN_TEXT_MAX,
  GAME_KM_MAX,
  GAME_RESTORE_PHRASE,
  PROBE_REWIND_MAX_MIN,
  PROBE_REWIND_PHRASE,
  compareGame,
  saveReason,
  summarizeGame,
  type AdminLogItem,
  type GameCompare,
  type GameKm,
  type GameStatesList,
  type SnapshotItem,
} from "../../../shared/admin";
import type { AdminHome } from "../../../shared/adminHome";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { dm, int, utc } from "./bits";
import { adminHref, goTo } from "./pages";
import { Split, useWide } from "./Split";

// The Save states page (phase A1c-1; by day, beside each other, from admin A stage 5, prompt 400). The game's save
// states on the left, a day at a time; the picked one against now, and going back to it (players untouched); and at the
// side the players' group files, the full backups, what was gone back to before, and the emergency rewind (closed until
// it's opened). Each save state has an address, /admin#saves/412. One player's own are on their page in Players.

type Filter = "other" | "hourly" | "all";
const FILTERS: [Filter, string][] = [
  ["other", "Daily and changes"],
  ["hourly", "Hourly"],
  ["all", "All"],
];

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const clock = (ms: number) => new Date(ms).toISOString().slice(11, 16);
const many = (n: number, one: string, more = `${one}s`) => `${int(n)} ${n === 1 ? one : more}`;
const short = (km: number) => (km >= 1e9 ? `${(km / 1e9).toFixed(2)}B` : km >= 1e5 ? `${(km / 1e6).toFixed(1)}M` : int(km));

/** "Today, 2 January", "Yesterday, 1 January", "Sunday, 27 December". */
function dayName(day: string): string {
  const at = Date.parse(`${day}T12:00:00Z`);
  const full = new Date(at).toLocaleString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  if (day === dayOf(Date.now())) return `Today, ${full}`;
  if (day === dayOf(Date.now() - 86_400_000)) return `Yesterday, ${full}`;
  return `${new Date(at).toLocaleString("en-GB", { weekday: "long", timeZone: "UTC" })}, ${full}`;
}

/** "3 new versions, 1 daily, 5 before a change". */
function whatKinds(list: SnapshotItem[]): string {
  const n = { version: 0, daily: 0, hourly: 0, before: 0, hand: 0 };
  for (const s of list)
    n[s.reason.startsWith("new version") ? "version" : s.reason === "daily" ? "daily" : s.reason === "hourly" ? "hourly" : s.reason.startsWith("before ") && saveReason(s.reason).toLowerCase() !== s.reason.toLowerCase() ? "before" : "hand"]++;
  return [n.version && many(n.version, "new version"), n.daily && "the daily one", n.before && `${int(n.before)} before a change`, n.hand && `${int(n.hand)} by hand`, n.hourly && `${int(n.hourly)} hourly`]
    .filter(Boolean)
    .join(", ");
}

export function SaveStatesTab({ spot, frozen }: { spot: string | null; frozen: boolean | null }) {
  const wide = useWide();
  const [data, setData] = useState<GameStatesList | null>(null);
  const [error, setError] = useState("");
  const load = () =>
    adminCall<GameStatesList>("game-states").then(
      (d) => {
        setData(d);
        setError("");
      },
      (err: Error) => setError(err.message),
    );
  useEffect(() => void load(), []);
  const [filter, setFilter] = useState<Filter>("other");

  const asked = spot && /^\d+$/.test(spot) ? Number(spot) : null;
  const shown = useMemo(() => (data?.game ?? []).filter((s) => filter === "all" || (s.reason === "hourly") === (filter === "hourly")), [data, filter]);
  // On a wide screen the newest in the list is shown beside it, without changing the address.
  const id = asked ?? (wide ? (shown[0]?.id ?? null) : null);

  if (!data) return error ? <p className="admin__error" role="alert">{error}</p> : <p className="admin__note">Loading…</p>;
  return (
    <>
      <p className="admin__lede">Copies of the game you can look at or go back to. Times are UTC.</p>
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
      <Split
        wide={wide}
        picked={asked === null ? null : String(asked)}
        label="The picked save state"
        list={<TheGame shown={shown} filter={filter} onFilter={setFilter} picked={id} asked={asked} onTaken={load} />}
        detail={
          <>
            {!wide && (
              <PixelButton variant="outline" className="adm__back" onClick={() => goTo("saves")}>
                ← Back to the list
              </PixelButton>
            )}
            {id === null ? (
              <Window as="section" className="admin__card">
                <p className="admin__note">Pick a save state to see what's changed since.</p>
              </Window>
            ) : (
              <ThenAndNow key={id} id={id} frozen={frozen} onRestored={load} />
            )}
          </>
        }
        side={
          <>
            <PlayersFiles groups={data.groups} />
            <Backups />
            {data.restores.length > 0 && <Restores list={data.restores} />}
            <ProbeRewind rewinds={data.rewinds} frozen={frozen} onDone={load} />
          </>
        }
      />
    </>
  );
}

// ---------- The game's, by day ----------

interface TheGameProps {
  shown: SnapshotItem[];
  filter: Filter;
  onFilter: (f: Filter) => void;
  picked: number | null;
  /** The one in the address: its day is open. */
  asked: number | null;
  onTaken: () => Promise<void>;
}

function TheGame({ shown, filter, onFilter, picked, asked, onTaken }: TheGameProps) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; wrong?: boolean } | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [older, setOlder] = useState(false);
  const [km, setKm] = useState<GameKm>({});
  const asking = useRef(new Set<number>());

  const days = useMemo(() => {
    const by = new Map<string, SnapshotItem[]>();
    for (const s of shown) by.set(dayOf(s.at), [...(by.get(dayOf(s.at)) ?? []), s]);
    return [...by];
  }, [shown]);
  const askedDay = days.find(([, list]) => list.some((s) => s.id === asked))?.[0];
  const isOpen = (day: string, i: number) => open[day] ?? (i === 0 || day === askedDay);
  const near = days.slice(0, 7);
  const rest = days.slice(7);
  const list = older || rest.some(([d]) => d === askedDay) ? days : near;

  // Where the probe was in each row on screen: it's only in the files, so they're read a day's worth at a time.
  const visible = list.flatMap(([day, items], i) => (isOpen(day, i) ? items : [])).map((s) => s.id);
  const wanted = visible.filter((id) => !(id in km)).join(",");
  useEffect(() => {
    const ids = wanted.split(",").filter(Boolean).map(Number).filter((id) => !asking.current.has(id));
    for (let i = 0; i < ids.length; i += GAME_KM_MAX) {
      const some = ids.slice(i, i + GAME_KM_MAX);
      some.forEach((id) => asking.current.add(id));
      adminCall<GameKm>(`game-km?ids=${some.join(",")}`).then(
        (v) => setKm((old) => ({ ...old, ...v })),
        () => some.forEach((id) => asking.current.delete(id)),
      );
    }
  }, [wanted]);

  const take = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSaid(null);
    try {
      await adminCall("game-save", { reason: note.trim() || "by hand" });
      setNote("");
      setSaid({ text: filter === "hourly" ? "Taken. It's under Daily and changes." : "Taken. It's at the top of the list." });
      await onTaken();
    } catch (err) {
      setSaid({ text: (err as Error).message, wrong: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Window as="section" className="admin__card" aria-labelledby="saves-game">
      <h2 id="saves-game" className="admin__h2">
        The game
      </h2>
      <form className="adm__search" onSubmit={(e) => void take(e)}>
        <label className="admin__field">
          <span className="label">A note (optional)</span>
          <input value={note} maxLength={ADMIN_TEXT_MAX} placeholder="before the rehearsal" onChange={(e) => setNote(e.target.value)} />
        </label>
        <PixelButton type="submit" disabled={busy}>
          {busy ? "Taking it…" : "Take one now"}
        </PixelButton>
      </form>
      {said && (
        <p className={said.wrong ? "admin__error" : "admin__note"} role={said.wrong ? "alert" : "status"}>
          {said.text}
        </p>
      )}
      <div className="adm__tabs" role="group" aria-label="Which save states">
        {FILTERS.map(([f, label]) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => onFilter(f)}>
            {label}
          </button>
        ))}
      </div>
      {days.length === 0 && <p className="admin__note">None yet.</p>}
      {list.map(([day, items], i) => {
        const on = isOpen(day, i);
        return (
          <section key={day} className="adm__day" aria-labelledby={`day-${day}`}>
            <div className="adm__head">
              <h3 id={`day-${day}`} className="adm__need">
                {dayName(day)}
              </h3>
              <button type="button" className="admin__link adm__tap" aria-expanded={on} aria-describedby={`day-${day}`} onClick={() => setOpen({ ...open, [day]: !on })}>
                {on ? "Hide" : "Show"}
              </button>
            </div>
            {on ? (
              <table className="adm__table adm__saves">
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Why</th>
                    <th scope="col" className="adm__n">
                      Distance, km
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((s) => (
                    <tr key={s.id} className={s.id === picked ? "adm__picked" : undefined} onClick={() => goTo("saves", String(s.id))}>
                      <td className="num">{clock(s.at)}</td>
                      <th scope="row">
                        <a className="admin__player" href={adminHref("saves", String(s.id))} aria-current={s.id === picked || undefined} onClick={(e) => e.stopPropagation()}>
                          {saveReason(s.reason)}
                        </a>
                      </th>
                      <td className="adm__n num">{km[s.id] ? short(km[s.id].km) : "…"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="adm__small">{whatKinds(items)}</p>
            )}
          </section>
        );
      })}
      {rest.length > 0 && list === near && (
        <button type="button" className="admin__link adm__more" onClick={() => setOlder(true)}>
          {many(rest.reduce((t, [, l]) => t + l.length, 0), "more save state")}, back to {dm(rest[rest.length - 1][0])}
        </button>
      )}
      <p className="adm__small">Hourly ones are kept for 7 days. The rest, taken daily, with each new version and before every change, for 90.</p>
    </Window>
  );
}

// ---------- One against now ----------

function ThenAndNow({ id, frozen, onRestored }: { id: number; frozen: boolean | null; onRestored: () => Promise<void> }) {
  const [data, setData] = useState<GameCompare | null>(null);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<number | null>(null);
  const compare = () =>
    adminCall<GameCompare>(`game-state?id=${id}`).then(
      (d) => {
        setData(d);
        setError("");
      },
      (err: Error) => setError(err.message),
    );
  useEffect(() => void compare(), []);

  const restore = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await adminCall<{ snapshot: number }>("game-restore", { snapshot: id, reason, confirm: typed });
      setUndo(r.snapshot);
      setTyped("");
      setReason("");
      await onRestored();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const lines = data ? compareGame(data.then, data.now) : [];
  const otherLeg = data && summarizeGame(data.then).missionId !== summarizeGame(data.now).missionId;
  const hour = (Date.now() - (data?.snapshot.at ?? 0)) / 3_600_000;
  return (
    <Window as="section" className="admin__card" aria-labelledby="saves-now">
      <div className="adm__head">
        <h2 id="saves-now" className="admin__h2">
          Then and now
        </h2>
        {data && (
          <button type="button" className="admin__link adm__tap" onClick={() => void compare()}>
            Compare again
          </button>
        )}
      </div>
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <p className="admin__note">Comparing…</p>}
      {data && (
        <>
          <p className="admin__note">
            {saveReason(data.snapshot.reason)}, {utc(data.snapshot.at)} ({hour < 1 ? "under an hour ago" : hour < 48 ? `${Math.floor(hour)} h ago` : `${Math.floor(hour / 24)} days ago`}), against the
            game right now.{data.snapshot.admin && ` Taken by ${data.snapshot.admin}.`}
          </p>
          <table className="adm__table adm__then">
            <thead>
              <tr>
                <th scope="col">
                  <span className="visually-hidden">What</span>
                </th>
                <th scope="col">Then</th>
                <th scope="col">Now</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.what} className={l.same ? "adm__same" : undefined}>
                  <th scope="row">{l.what}</th>
                  <td className="num">{l.then}</td>
                  <td className="num">{l.same ? "Same" : l.now}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {undo !== null ? (
            <p className="admin__note" role="status">
              The probe is back as it was then, and every open screen has reconnected. The save state from just before is <a href={adminHref("saves", String(undo))}>here</a>: going back to it
              undoes this.
            </p>
          ) : (
            <form className="admin__fix adm__fix--left" onSubmit={(e) => void restore(e)} aria-labelledby="saves-back">
              <h3 id="saves-back" className="admin__h2">
                Go back to it
              </h3>
              <p className="admin__note">
                The probe goes back to how it was. Players keep their credits, badges and km. A save state is taken first, so you can undo it.
              </p>
              {otherLeg && (
                <p className="admin__error">
                  That's a different mission. Going back doesn't change the database's record of legs (credits, crew lists, stamps), so read the runbook first.
                </p>
              )}
              {frozen === false && (
                <p className="admin__note">
                  The game is running. <a href={adminHref("game", "admin-maint")}>Freeze it first</a> so nothing changes while you work.
                </p>
              )}
              <label className="admin__field">
                <span className="label">Why (for the log)</span>
                <input value={reason} maxLength={ADMIN_TEXT_MAX} onChange={(e) => setReason(e.target.value)} required />
              </label>
              <label className="admin__field">
                <span className="label">
                  Type <strong>{GAME_RESTORE_PHRASE}</strong>
                </span>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
              </label>
              <PixelButton type="submit" variant="orange" disabled={busy || !reason.trim() || typed !== GAME_RESTORE_PHRASE}>
                {busy ? "Putting it back…" : "Put the probe back to then"}
              </PixelButton>
            </form>
          )}
        </>
      )}
    </Window>
  );
}

// ---------- At the side ----------

function PlayersFiles({ groups }: { groups: GameStatesList["groups"] }) {
  const [all, setAll] = useState(false);
  const shown = all ? groups : groups.slice(0, 6);
  return (
    <Window as="section" className="admin__card" aria-labelledby="saves-groups">
      <h2 id="saves-groups" className="admin__h2">
        Players' save states
      </h2>
      {groups.length === 0 ? (
        <p className="admin__note">None yet. The first is taken at 00:05.</p>
      ) : (
        <table className="adm__table">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Why</th>
              <th scope="col" className="adm__n">
                Players
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((g) => (
              <tr key={g.file}>
                <th scope="row">{dm(dayOf(g.at))}</th>
                <td>{g.reason[0].toUpperCase() + g.reason.slice(1)}</td>
                <td className="adm__n num">{int(g.players)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {groups.length > 6 && (
        <button type="button" className="admin__link adm__more" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${int(groups.length)}`}
        </button>
      )}
      <p className="admin__note">
        Everyone who played that day. To go back to one player's, <a href={adminHref("players")}>open the player</a>.
      </p>
    </Window>
  );
}

function Backups() {
  const [home, setHome] = useState<AdminHome | null>(null);
  useEffect(() => void adminCall<AdminHome>("home").then(setHome, () => undefined), []);
  return (
    <Window as="section" className="admin__card" aria-labelledby="saves-backups">
      <h2 id="saves-backups" className="admin__h2">
        Backups
      </h2>
      <p className="admin__note">
        {home ? `The newest full backup is from ${dm(home.backups.newest)}.` : "Full backups are in Drive."} They're made on the home computer, and they're the last thing to fall back on.
      </p>
      {home && (
        <div className="admin__row">
          <a className="pbtn pbtn--outline" href={home.backups.url} target="_blank" rel="noreferrer">
            Open Drive<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
          <a className="pbtn pbtn--outline" href={home.runbook} target="_blank" rel="noreferrer">
            Read the runbook<span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </div>
      )}
    </Window>
  );
}

function detailOf<T>(l: AdminLogItem): Partial<T> {
  try {
    return JSON.parse(l.detail ?? "{}") as Partial<T>;
  } catch {
    return {};
  }
}

function Restores({ list }: { list: AdminLogItem[] }) {
  const [all, setAll] = useState(false);
  return (
    <Window as="section" className="admin__card" aria-labelledby="saves-restores">
      <h2 id="saves-restores" className="admin__h2">
        Times you went back
      </h2>
      <ul className="adm__plain adm__went">
        {(all ? list : list.slice(0, 3)).map((l) => {
          const d = detailOf<{ fromAt: number; snapshot: number }>(l);
          return (
            <li key={l.id}>
              <p>
                {utc(l.at)}, back to {d.fromAt ? utc(d.fromAt) : "an older one"}
              </p>
              <p className="adm__small">
                {l.reason ? `"${l.reason}" · ` : ""}
                {l.admin}
              </p>
              {d.snapshot && (
                <a className="admin__link adm__tap adm__tap--line" href={adminHref("saves", String(d.snapshot))}>
                  See it from just before, to undo this
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {list.length > 3 && (
        <button type="button" className="admin__link adm__more" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${int(list.length)}`}
        </button>
      )}
    </Window>
  );
}

/** "2027-01-02T16:25" in UTC, for a date and time box. */
const inBox = (ms: number) => new Date(ms).toISOString().slice(0, 16);

/**
 * Phase A1c-2: the emergency rewind (point-in-time recovery). Everything in the Probe, players' progress too, back
 * to a minute in the last 30 days. Each rewind's undo is listed. docs/runbook.md says when to use it and what to do
 * with D1 alongside.
 */
function ProbeRewind({ rewinds, frozen, onDone }: { rewinds: GameStatesList["rewinds"]; frozen: boolean | null; onDone: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState(() => inBox(Date.now() - 3_600_000));
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [undo, setUndo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const at = Date.parse(`${to}:00Z`);
  const minutes = (Date.now() - at) / 60_000;
  const good = minutes >= 1 && minutes <= PROBE_REWIND_MAX_MIN;
  const go = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const r = await adminCall<{ undo: string; warning?: string }>("probe-rewind", { ...(undo ? { bookmark: undo } : { minutesAgo: minutes }), reason, confirm: typed });
      setMsg(r.warning ?? "Rewound. Every screen reconnects in a few seconds. Its undo is in the list below.");
      setTyped("");
      setReason("");
      setUndo(null);
      await onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Window as="section" tone="orange" className="admin__card" aria-labelledby="saves-rewind">
      <h2 id="saves-rewind" className="admin__h2">
        Emergency rewind
      </h2>
      <p className="admin__note">Everything in the probe, players' credits and upgrades too, back to any minute in the last 30 days. Only when a save state can't fix it.</p>
      <PixelButton variant={open ? "outline" : "orange"} aria-expanded={open} aria-describedby="saves-rewind" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Open"}
      </PixelButton>
      {open && (
        <form className="admin__fix adm__fix--left" aria-labelledby="saves-rewind" onSubmit={(e) => void go(e)}>
          <p className="admin__note">
            {frozen === false && (
              <>
                <a href={adminHref("game", "admin-maint")}>Freeze the game first.</a>{" "}
              </>
            )}
            Afterwards rewind the database to the same minute (the command is in the runbook), or today's km and pings won't match.
          </p>
          {undo ? (
            <p className="admin__note">
              Undoing a rewind: everything goes back to just before it.{" "}
              <button type="button" className="admin__link adm__tap" onClick={() => setUndo(null)}>
                Pick a time instead
              </button>
            </p>
          ) : (
            <>
              <label className="admin__field">
                <span className="label">Back to (UTC)</span>
                <input type="datetime-local" value={to} min={inBox(Date.now() - PROBE_REWIND_MAX_MIN * 60_000)} max={inBox(Date.now())} onChange={(e) => setTo(e.target.value)} required />
              </label>
              <div className="adm__tabs" role="group" aria-label="Back by">
                {(
                  [
                    [10, "10 min"],
                    [60, "1 hour"],
                    [360, "6 hours"],
                    [1440, "1 day"],
                  ] as const
                ).map(([m, label]) => (
                  <button key={m} type="button" onClick={() => setTo(inBox(Date.now() - m * 60_000))}>
                    {label}
                  </button>
                ))}
              </div>
              <p className={good ? "admin__note" : "admin__error"}>{good ? `That's ${many(Math.floor(minutes), "minute")} ago.` : "Pick a minute in the last 30 days."}</p>
            </>
          )}
          <label className="admin__field">
            <span className="label">Why (for the log)</span>
            <input value={reason} maxLength={ADMIN_TEXT_MAX} onChange={(e) => setReason(e.target.value)} required />
          </label>
          <label className="admin__field">
            <span className="label">
              Type <strong>{PROBE_REWIND_PHRASE}</strong>
            </span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} required />
          </label>
          <PixelButton type="submit" variant="orange" disabled={busy || typed !== PROBE_REWIND_PHRASE || !reason.trim() || (!undo && !good)}>
            {busy ? "Rewinding…" : undo ? "Undo that rewind" : "Rewind everything"}
          </PixelButton>
        </form>
      )}
      {msg && (
        <p className="admin__note" role="status">
          {msg}
        </p>
      )}
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
      {rewinds.length > 0 && (
        <ul className="adm__plain adm__went">
          {rewinds.map((l) => {
            const d = detailOf<{ to: number | null; undo: string; undoOf: boolean }>(l);
            return (
              <li key={l.id}>
                <p>
                  {utc(l.at)}, {d.undoOf ? "undid a rewind" : d.to ? `back to ${utc(d.to)}` : "a rewind"}
                </p>
                <p className="adm__small">
                  {l.reason ? `"${l.reason}" · ` : ""}
                  {l.admin}
                </p>
                {d.undo && (
                  <button
                    type="button"
                    className="admin__link adm__tap"
                    onClick={() => {
                      setUndo(d.undo!);
                      setOpen(true);
                    }}
                  >
                    Undo this one
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Window>
  );
}
