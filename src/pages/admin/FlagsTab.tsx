import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { FULL_TAPS_PER_DAY } from "../../../shared/fairplay";
import { FLAG_SHORT, OLD_FLAG_DAYS, cleanWord, type BlockCheck, type FlagItem, type FlagKind, type FlagsView } from "../../../shared/flags";
import type { ModKind } from "../../../shared/moderation";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { Bars, ago, dm, int } from "./bits";
import { Act } from "./Moderation";
import { goTo } from "./pages";
import { PlayerHead, last30, usePlayer } from "./Player";
import { NetworkCap } from "./Reports";
import { Split, useWide } from "./Split";

// The Flags page (phase A2c; by player since prompt 396). Things the game noticed for mission control to look at: a name
// reported from the players board, taps at the cap for hours, many new players on one network, a new account climbing
// fast, failed bot checks. Nothing has happened to anyone. Pick a player to see every open flag they have, their taps,
// and what you can do: dismiss one or all (with Undo), or warn, hide, time out or ban (the same as the player's
// Moderation tab, logged and with Lift there), which closes the flags shown. At the side: shared networks, the name
// blocklist (owner), the network cap and what was closed lately.

const when = (ms: number) => new Date(ms).toISOString().replace("T", " ").slice(0, 16) + " UTC";
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const clock = (ms: number) => new Date(ms).toISOString().slice(11, 16);
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
const plural = (n: number, one: string, many = `${one}s`) => `${int(n)} ${n === 1 ? one : many}`;

/** What was noticed, by kind. */
function evidenceText(f: FlagItem): string {
  const e = f.evidence;
  switch (e.kind) {
    case "name-report":
      return `${plural(e.reports, "player")} reported the name “${f.name ?? "?"}”.`;
    case "tap-cap":
      return `At the tap cap for ${e.hours.length} hours (UTC ${e.hours.map(hh).join(", ")}).`;
    case "network":
      return `${e.players.length} new devices or accounts from one network.`;
    case "fast-climb":
      return `#${e.rank} on the players board with ${int(e.km)} km, ${e.ageHours} hours after the account was made.`;
    case "turnstile":
      return `${e.fails} failed bot checks from one device.`;
    case "high-taps":
      return `${int(e.taps)} credited taps in one day.`;
    case "crew-network":
      return `Their crewmate ${e.recruitName} played from the same network, so no crew reward was given.`;
    case "steady-rhythm":
      return `${int(e.gaps)} taps in a row about ${e.meanMs} ms apart, varying by ${(e.spread * 100).toFixed(1)}%.`;
  }
}

/** The day a flag is about (UTC). */
const flagDay = (f: FlagItem) => ("day" in f.evidence ? f.evidence.day : dayOf(f.lastAt));

/** What a player's flags could mean together, by the strongest one, and the innocent reason for it. */
function reading(flags: FlagItem[]): { title: string; text: string } {
  const has = (k: FlagKind) => flags.some((f) => f.kind === k);
  if (has("steady-rhythm"))
    return { title: "Could be an autoclicker", text: "People's tapping drifts more than this; a macro's doesn't. The timings come from the browser, so treat it as a hint." };
  if (has("tap-cap") || has("high-taps")) return { title: "A very long session, or an autoclicker", text: "A keen player can do this too. Look at their taps over the last 30 days." };
  if (has("name-report")) return { title: "Their name was reported", text: "If it's rude, give them a new one, then add the word to the blocked words." };
  if (has("turnstile")) return { title: "Failed bot checks", text: "Could be a bot. A strict browser or a bad connection can do this too." };
  if (has("crew-network")) return { title: "Could be one person with two accounts", text: "A household or a school shares a network too. No crew reward was given." };
  return { title: "New and climbing fast", text: "Often just a keen new player." };
}

interface Group {
  key: string;
  name: string;
  /** Newest first. */
  flags: FlagItem[];
}

/** The open flags by player, the newest flag's player first. */
function byPlayer(open: FlagItem[]): Group[] {
  const by = new Map<string, Group>();
  for (const f of open) {
    if (!f.playerKey) continue;
    const g = by.get(f.playerKey);
    if (g) g.flags.push(f);
    else by.set(f.playerKey, { key: f.playerKey, name: f.nameNow ?? "deleted player", flags: [f] });
  }
  return [...by.values()];
}

/** How many players (or networks) have an open flag: the menu's count. */
export function flaggedPlayers(v: FlagsView): number {
  return new Set(v.open.map((f) => f.playerKey ?? `flag ${f.id}`)).size;
}

interface FlagsProps {
  /** The player picked, from the address. */
  open: string | null;
  onOpen: (key: string | null) => void;
  onCount: (players: number) => void;
}

export function FlagsTab({ open, onOpen, onCount }: FlagsProps) {
  const wide = useWide();
  const [v, setV] = useState<FlagsView | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  /** What was just done, and the dismissed flags Undo would open again. */
  const [done, setDone] = useState<{ text: string; ids: number[] } | null>(null);
  const load = () => adminCall<FlagsView>("flags").then(setV, (e: Error) => setError(e.message));
  useEffect(() => void load(), []);
  useEffect(() => {
    if (v) onCount(flaggedPlayers(v));
  }, [v]);

  const groups = useMemo(() => byPlayer(v?.open ?? []), [v]);
  const networks = (v?.open ?? []).filter((f) => !f.playerKey);
  const old = (v?.open ?? []).filter((f) => f.lastAt < Date.now() - OLD_FLAG_DAYS * 86_400_000).map((f) => f.id);
  const picked = open ?? (wide ? (groups[0]?.key ?? null) : null);
  const group = groups.find((g) => g.key === picked) ?? null;

  const ask = async (action: string, body: object, said: { text: string; ids: number[] } | null) => {
    setBusy(true);
    setError("");
    try {
      const next = await adminCall<FlagsView>(action, body);
      setV(next);
      setDone(said);
      // The last of this player's flags is gone: on to the next one.
      if (open && !next.open.some((f) => f.playerKey === open)) onOpen(null);
    } catch (err) {
      setError((err as Error).message);
      void load();
    } finally {
      setBusy(false);
    }
  };
  const dismiss = (ids: number[], of: string) => void ask("flags-dismiss", { ids }, { text: `Dismissed ${plural(ids.length, "flag")}${of}.`, ids });
  const reopen = (ids: number[]) => void ask("flags-reopen", { ids }, { text: ids.length === 1 ? "The flag is open again." : "Those flags are open again.", ids: [] });

  const status = (
    <>
      {done && (
        <p className="adm__said" role="status">
          {done.text}{" "}
          {done.ids.length > 0 && (
            <button type="button" className="admin__link" disabled={busy} onClick={() => reopen(done.ids)}>
              Undo
            </button>
          )}
        </p>
      )}
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
    </>
  );

  const list = (
    <Window as="section" className="admin__card" aria-labelledby="flags-h">
      <div className="adm__head">
        <h2 id="flags-h" className="admin__h2">
          By player
        </h2>
        {v && v.open.length > 0 && (
          <p className="adm__small">
            {plural(v.open.length, "open flag")}, {plural(groups.length, "player")}
          </p>
        )}
      </div>
      <p className="admin__note">Things the game noticed. Nothing happens to anyone until you choose.</p>
      {status}
      {!v && !error && <p className="admin__note">Loading…</p>}
      {v && groups.length === 0 && <p className="admin__note">Nobody to look at.</p>}
      {groups.length > 0 && (
        <ul className="adm__flagged">
          {groups.map((g) => (
            <Flagged key={g.key} g={g} on={g.key === picked} onPick={() => onOpen(g.key)} />
          ))}
        </ul>
      )}
      <div className="admin__row">
        <PixelButton variant="outline" disabled={busy} onClick={() => void ask("flags-scan", {}, { text: "Checked today's board for new accounts climbing fast.", ids: [] })}>
          Check for fast climbers now
        </PixelButton>
        {old.length > 0 && (
          <PixelButton variant="outline" disabled={busy} onClick={() => dismiss(old, ` over ${OLD_FLAG_DAYS} days old`)}>
            Dismiss {int(old.length)} over {OLD_FLAG_DAYS} days old
          </PixelButton>
        )}
      </div>
    </Window>
  );

  const detail = (
    <>
      {!wide && (
        <PixelButton variant="outline" className="adm__back" onClick={() => onOpen(null)}>
          ← Back to the list
        </PixelButton>
      )}
      {group ? (
        <Evidence
          key={group.key}
          g={group}
          busy={busy}
          said={!wide && status}
          onDismiss={(ids) => dismiss(ids, ` for ${group.name}`)}
          onActed={(what) => {
            setDone({ text: what, ids: [] });
            void load();
            if (open) onOpen(null);
          }}
        />
      ) : (
        <Window as="section" className="admin__card">
          <p className="admin__note">
            {!v
              ? "Loading…"
              : open
                ? "This player has no open flags."
                : "Nothing to look at. New flags show here with what was noticed, the player's taps, and what you can do."}
          </p>
          {v && open && <PixelButton onClick={() => goTo("players", open)}>Open player</PixelButton>}
        </Window>
      )}
    </>
  );

  return (
    <Split
      wide={wide}
      picked={picked}
      label="The picked player's flags"
      list={list}
      detail={detail}
      side={
        v && (
          <>
            {networks.length > 0 && <Networks flags={networks} busy={busy} onDismiss={(id) => dismiss([id], " for a shared network")} />}
            <Blocklist v={v} onChanged={setV} onOpen={(key) => goTo("players", key)} />
            <NetworkCap />
            <Closed flags={v.closed} busy={busy} onReopen={(id) => reopen([id])} />
          </>
        )
      }
    />
  );
}

/** One flagged player in the list: how many flags, which kinds, and which of the last 30 days they're about. */
function Flagged({ g, on, onPick }: { g: Group; on: boolean; onPick: () => void }) {
  const kinds = new Map<FlagKind, number>();
  const days = new Map<string, number>();
  for (const f of g.flags) {
    kinds.set(f.kind, (kinds.get(f.kind) ?? 0) + 1);
    days.set(flagDay(f), (days.get(flagDay(f)) ?? 0) + 1);
  }
  const strip = last30([]).map((d) => days.get(d.day) ?? 0);
  const lit = strip.filter(Boolean).length;
  return (
    <li>
      <button type="button" className="adm__flag" aria-pressed={on} onClick={onPick}>
        <span className="adm__flag-head">
          <span className="adm__need">{g.name}</span>
          <span className="adm__count">{g.flags.length}</span>
          <span className="visually-hidden">{g.flags.length === 1 ? "flag" : "flags"}</span>
          <span className="adm__small">{ago(g.flags[0].lastAt)}</span>
        </span>
        <span className="adm__tags">
          {[...kinds].map(([k, n]) => (
            <span key={k} className="adm__tag">
              {FLAG_SHORT[k]}
              {n > 1 ? ` ×${n}` : ""}
            </span>
          ))}
        </span>
        <span className="adm__strip" role="img" aria-label={`Flagged on ${lit} of the last 30 days`}>
          {strip.map((n, i) => (
            <i key={i} className={n > 1 ? "adm__strip-2" : n ? "adm__strip-1" : undefined} />
          ))}
        </span>
      </button>
    </li>
  );
}

const ACTIONS: { kind: ModKind; label: string }[] = [
  { kind: "warn", label: "Warn" },
  { kind: "hide", label: "Hide from ranks" },
  { kind: "timeout", label: "Time out" },
  { kind: "ban", label: "Ban" },
];

interface EvidenceProps {
  g: Group;
  busy: boolean;
  /** On a narrower screen, where the list isn't there to say it: what was just done. */
  said: ReactNode;
  onDismiss: (ids: number[]) => void;
  onActed: (what: string) => void;
}

/** The picked player's open flags, their taps, and what to do. */
function Evidence({ g, busy, said, onDismiss, onActed }: EvidenceProps) {
  const { p, error: lost } = usePlayer(g.key);
  const [acting, setActing] = useState<ModKind | null>(null);
  const form = useRef<HTMLDivElement>(null);
  useEffect(() => {
    form.current?.scrollIntoView({ block: "nearest" });
  }, [acting]);
  const r = reading(g.flags);
  const gone = g.flags[0].nameNow === null;
  const ids = g.flags.map((f) => f.id);
  const days = p ? last30(p.days) : null;
  const tapping = g.flags.some((f) => ["tap-cap", "high-taps", "steady-rhythm", "fast-climb"].includes(f.kind));
  const renamed = g.flags.find((f) => f.name && f.nameNow && f.name !== f.nameNow);
  return (
    <Window as="section" className="admin__card adm__player" aria-labelledby="flag-name">
      {p ? (
        <PlayerHead p={p} id="flag-name" />
      ) : (
        <h2 id="flag-name" className="admin__h2">
          {g.name}
        </h2>
      )}
      {said}
      {renamed && <p className="adm__small">Called {renamed.name} when flagged.</p>}
      <div className="adm__reading">
        <p className="adm__need">{r.title}</p>
        <p className="admin__note">{r.text}</p>
      </div>
      <div className="adm__row2">
        <PixelButton disabled={busy} onClick={() => onDismiss(ids)}>
          {ids.length === 1 ? "Dismiss it" : `Dismiss all ${ids.length}`}
        </PixelButton>
        {!gone && (
          <>
            <PixelButton variant="outline" onClick={() => goTo("players", g.key)}>
              Open player
            </PixelButton>
            {ACTIONS.map((a) => (
              <PixelButton key={a.kind} variant={a.kind === "ban" ? "orange" : "outline"} aria-expanded={acting === a.kind} onClick={() => setActing(acting === a.kind ? null : a.kind)}>
                {a.label}…
              </PixelButton>
            ))}
            {g.flags.some((f) => f.kind === "name-report") && (
              <PixelButton variant="outline" onClick={() => goTo("players", g.key, "rename")}>
                New name…
              </PixelButton>
            )}
          </>
        )}
      </div>
      {acting && (
        <div className="adm__write" ref={form}>
          <p className="admin__note">This also closes {ids.length === 1 ? "the flag" : `all ${ids.length} flags`} below.</p>
          <Act
            key={acting}
            start={acting}
            target={{ key: g.key, name: g.name, account: g.key.startsWith("a:") }}
            flagIds={ids}
            onDone={(_, what) => onActed(what)}
          />
        </div>
      )}
      <table className="adm__table adm__evidence">
        <thead>
          <tr>
            <th scope="col">When (UTC)</th>
            <th scope="col">What was noticed</th>
            <th scope="col">
              <span className="visually-hidden">Dismiss</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {g.flags.map((f) => (
            <tr key={f.id}>
              <td>
                {dm(flagDay(f))}
                <span className="adm__small adm__under">{flagDay(f) === dayOf(f.lastAt) ? clock(f.lastAt) : `noted ${dm(dayOf(f.lastAt))}`}</span>
              </td>
              <td>
                {evidenceText(f)}
                {dayOf(f.firstAt) !== dayOf(f.lastAt) && <span className="adm__small adm__under">First noted {dm(dayOf(f.firstAt))}</span>}
              </td>
              <td>
                <button type="button" className="admin__link adm__tap" disabled={busy} onClick={() => onDismiss([f.id])}>
                  Dismiss
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {days && <Bars label="Their taps a day, last 30 days" values={days.map((d) => d.taps)} labels={days.map((d) => dm(d.day))} tone="orange" />}
      {!p && <p className="admin__note">{gone ? "This player's account is gone, so there's only dismissing left." : lost || "Loading their taps…"}</p>}
      {tapping && !gone && (
        <p className="admin__note">
          After {int(FULL_TAPS_PER_DAY)} taps in a day, each tap pushes the shared probe less and less. So the mission is protected already; this is about the boards.
        </p>
      )}
    </Window>
  );
}

/** Many new players on one network in a day. Nobody in particular is flagged by it. */
function Networks({ flags, busy, onDismiss }: { flags: FlagItem[]; busy: boolean; onDismiss: (id: number) => void }) {
  return (
    <Window as="section" tone="orange" className="admin__card" aria-labelledby="nets-h">
      <h2 id="nets-h" className="admin__h2">
        Shared networks · {flags.length}
      </h2>
      <p className="admin__note">Many new players from one network in a day. A school, an office or a phone network can do this too.</p>
      <ul className="adm__list">
        {flags.map((f) => (
          <li key={f.id}>
            <p>
              <strong>{dm(flagDay(f))}</strong> · {evidenceText(f)}
            </p>
            {f.evidence.kind === "network" && (
              <details className="adm__done">
                <summary>See who</summary>
                <ul className="adm__plain">
                  {f.evidence.players.map((p) => (
                    <li key={p.key}>
                      <button type="button" className="admin__link adm__tap" onClick={() => goTo("players", p.key)}>
                        {p.name ?? p.key}
                      </button>{" "}
                      <span className="adm__small">
                        {p.key.startsWith("a:") ? "account" : "guest"} · {clock(p.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <button type="button" className="admin__link adm__tap" disabled={busy} onClick={() => onDismiss(f.id)}>
              Dismiss
            </button>
          </li>
        ))}
      </ul>
    </Window>
  );
}

const CLOSED_AS: Record<string, string> = { dismiss: "dismissed", warn: "warned", timeout: "timed out", hide: "hidden", ban: "banned" };

/** The last 50 closed flags. A dismissed one can be opened again. */
function Closed({ flags, busy, onReopen }: { flags: FlagItem[]; busy: boolean; onReopen: (id: number) => void }) {
  const counts = new Map<string, number>();
  for (const f of flags) counts.set(CLOSED_AS[f.action ?? ""] ?? "closed", (counts.get(CLOSED_AS[f.action ?? ""] ?? "closed") ?? 0) + 1);
  return (
    <Window as="section" className="admin__card" aria-labelledby="closed-h">
      <h2 id="closed-h" className="admin__h2">
        Closed lately
      </h2>
      <p className="admin__note">
        {flags.length === 0 ? "None yet." : `The last ${flags.length}: ${[...counts].map(([as, n]) => `${n} ${as}`).join(", ")}.`}
      </p>
      {flags.length > 0 && (
        <details className="adm__done">
          <summary>Show them</summary>
          <ul className="adm__list">
            {flags.map((f) => (
              <li key={f.id}>
                <p>
                  <strong>{f.playerKey ? (f.nameNow ?? "deleted player") : "A shared network"}</strong> · {FLAG_SHORT[f.kind]} · {CLOSED_AS[f.action ?? ""] ?? "closed"}
                </p>
                <p className="adm__small">
                  {dm(flagDay(f))}: {evidenceText(f)}
                </p>
                <p className="adm__small">
                  Closed {f.closedAt ? when(f.closedAt) : ""} by {f.closedBy}
                </p>
                {f.status === "dismissed" && (
                  <button type="button" className="admin__link adm__tap" disabled={busy} onClick={() => onReopen(f.id)}>
                    Open again
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Window>
  );
}

function Blocklist({ v, onChanged, onOpen }: { v: FlagsView; onChanged: (v: FlagsView) => void; onOpen: (key: string) => void }) {
  const [word, setWord] = useState("");
  const [check, setCheck] = useState<BlockCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const clean = cleanWord(word);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const look = (e: FormEvent) => {
    e.preventDefault();
    if (clean) void run(async () => setCheck(await adminCall<BlockCheck>(`blocklist-check?word=${encodeURIComponent(clean)}`)));
  };
  const add = () =>
    run(async () => {
      onChanged(await adminCall<FlagsView>("blocklist", { word: check!.word, add: true }));
      setWord("");
    });
  const remove = (w: string) => run(async () => onChanged(await adminCall<FlagsView>("blocklist", { word: w, add: false })));

  return (
    <Window as="section" className="admin__card" aria-labelledby="block-h">
      <h2 id="block-h" className="admin__h2">
        Blocked name words · {v.blocklist.length}
      </h2>
      <p className="admin__note">
        No new name may contain these words, anywhere in it (so “bad” blocks “badger” too): not generated names, the
        name picker, or names typed in Fixes. Names players already have stay until you change them: Check lists them.
      </p>
      {v.blocklist.length > 0 && (
        <ul className="admin__days">
          {v.blocklist.map((b) => (
            <li key={b.word}>
              <strong className="admin__mono">{b.word}</strong> · {when(b.addedAt)} · {b.addedBy} ·{" "}
              <button type="button" className="admin__link" disabled={busy} onClick={() => void remove(b.word)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="admin__fix" onSubmit={look}>
        <label className="admin__field">
          <span className="label">Word (letters and digits)</span>
          <input
            value={word}
            maxLength={24}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => {
              setWord(e.target.value);
              setCheck(null);
            }}
          />
        </label>
        <PixelButton type="submit" variant="outline" disabled={busy || !clean}>
          Check
        </PixelButton>
      </form>
      {check && (
        <div className="admin__fix">
          {check.generatorWords.length > 0 && (
            <p className="admin__error">
              Careful: it's inside the generator's words {check.generatorWords.join(", ")}, so names with those can't be made any more.
            </p>
          )}
          {check.players.length === 0 ? (
            <p className="admin__note">Nobody has a name containing “{check.word}”.</p>
          ) : (
            <>
              <p className="admin__note">
                {check.players.length} player{check.players.length === 1 ? " has" : "s have"} a name containing “{check.word}”. Open each to give a
                new name (Fixes › Name):
              </p>
              <ul className="admin__days">
                {check.players.map((p) => (
                  <li key={p.key}>
                    <button type="button" className="admin__link" onClick={() => onOpen(p.key)}>
                      {p.name}
                    </button>{" "}
                    · {p.key.startsWith("a:") ? "account" : "guest"}
                  </li>
                ))}
              </ul>
            </>
          )}
          <PixelButton variant="orange" disabled={busy || v.blocklist.some((b) => b.word === check.word)} onClick={() => void add()}>
            {v.blocklist.some((b) => b.word === check.word) ? "Already blocked" : `Block “${check.word}”`}
          </PixelButton>
        </div>
      )}
      {error && <p className="admin__error" role="alert">{error}</p>}
    </Window>
  );
}
