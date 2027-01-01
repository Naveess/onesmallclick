import { useEffect, useState, type FormEvent } from "react";
import { FLAG_LABEL, cleanWord, type BlockCheck, type FlagItem, type FlagsView } from "../../../shared/flags";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { Act } from "./Moderation";
import { Player } from "./PlayersTab";
import { NetworkCap } from "./Reports";

// Phase A2c (prompts 173-174): the Flags tab. Things the game noticed for mission control to look at: a name reported
// from the players board, taps at the cap for hours, many new players on one network, a new account climbing fast,
// failed bot checks. Nothing has happened to anyone: each flag has Dismiss, or a quick action (warn, time out, hide,
// ban; the same as the player page's Moderation card, logged and undoable there), which closes it. Open player shows
// their page here. Below: the name blocklist (owner), with a check of who has a name containing the word.

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Error ${res.status}`);
  return data as T;
}

const when = (ms: number) => new Date(ms).toISOString().replace("T", " ").slice(0, 16) + " UTC";
const n = (v: number) => v.toLocaleString("en-GB");
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** One line of evidence, by kind. */
function evidenceText(f: FlagItem): string {
  const e = f.evidence;
  switch (e.kind) {
    case "name-report":
      return `${e.reports} player${e.reports === 1 ? "" : "s"} reported the name “${f.name ?? "?"}”.`;
    case "tap-cap":
      return `${e.day}: at the tap cap for ${e.hours.length} hours (UTC ${e.hours.map(hh).join(", ")}). An autoclicker, or a very keen player.`;
    case "network":
      return `${e.day}: ${e.players.length} new devices or accounts from one network. A school, an office or a phone network can do this too.`;
    case "fast-climb":
      return `${e.day}: #${e.rank} on the players board with ${n(e.km)} km, ${e.ageHours} hours after the account was made.`;
    case "turnstile":
      return `${e.day}: ${e.fails} failed bot checks from one device.`;
    case "high-taps":
      return `${e.day}: ${n(e.taps)} credited taps in one UTC day. Their shared push was already tapered; an autoclicker, or a very long session.`;
    case "crew-network":
      return `${e.day}: their crewmate ${e.recruitName} played from the same network, so no crew reward was given. A household or a school can do this too; it can also be one person with two accounts.`;
    case "steady-rhythm":
      return `${e.day}: ${n(e.gaps)} taps in a row about ${e.meanMs} ms apart, varying by ${(e.spread * 100).toFixed(1)}%. People drift more than that; a macro doesn't. The timings come from the browser, so treat it as a hint.`;
  }
}

function who(f: FlagItem): string {
  if (!f.playerKey) return "";
  const now = f.nameNow ?? "deleted player";
  return f.name && f.name !== now ? `${now} (was ${f.name})` : now;
}

/** How many players (or networks) have an open flag: the menu's count. */
export function flaggedPlayers(v: FlagsView): number {
  return new Set(v.open.map((f) => f.playerKey ?? `flag ${f.id}`)).size;
}

/** `open`: the player open here, from the address. */
export function FlagsTab({ open, onOpen, onCount }: { open: string | null; onOpen: (key: string | null) => void; onCount: (players: number) => void }) {
  const [v, setV] = useState<FlagsView | null>(null);
  const [error, setError] = useState("");
  const load = () => call<FlagsView>("/api/admin/flags").then(setV, (e: Error) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);

  // Acting on the player's own page can close a flag too.
  useEffect(() => {
    if (!open && v) void load();
  }, [open]);
  useEffect(() => {
    if (v) onCount(flaggedPlayers(v));
  }, [v]);

  if (open) return <Player playerKey={open} onBack={() => onOpen(null)} onOpen={onOpen} />;

  return (
    <div className="admin__cols admin__cols--2 admin__cols--wide-left">
      <Window as="section" tone="orange" className="admin__card" aria-labelledby="flags-h">
        <h2 id="flags-h" className="admin__h2">
          Flags{v ? ` · ${v.open.length} open${v.open.length ? `, ${flaggedPlayers(v)} ${flaggedPlayers(v) === 1 ? "player" : "players"}` : ""}` : ""}
        </h2>
        <p className="admin__note">
          Things the game noticed. Nothing has happened to anyone: look at the evidence, then dismiss it or act. Acting
          closes the flag; the action itself is on the player's page, with Lift.
        </p>
        <PixelButton
          variant="outline"
          onClick={() => void call<FlagsView>("/api/admin/flags-scan", {}).then(setV, (e: Error) => setError(e.message))}
        >
          Check for fast climbers now
        </PixelButton>
        {error && <p className="admin__error" role="alert">{error}</p>}
        {v && v.open.length === 0 && <p className="admin__note">Nothing to look at.</p>}
        {v && v.open.length > 0 && (
          <ul className="admin__feedback admin__feedback--wide">
            {v.open.map((f) => (
              <FlagRow key={f.id} f={f} onOpen={onOpen} onChanged={(next) => (next ? setV(next) : void load())} />
            ))}
          </ul>
        )}
        {v && v.closed.length > 0 && (
          <details>
            <summary className="admin__link">Recently closed ({v.closed.length})</summary>
            <ul className="admin__feedback">
              {v.closed.map((f) => (
                <li key={f.id} className="admin__fb admin__fb--done">
                  <p className="admin__fb-head">
                    <strong>{FLAG_LABEL[f.kind]}</strong>
                    {f.playerKey ? ` · ${who(f)}` : ""} · {f.action === "dismiss" ? "dismissed" : f.action} {f.closedAt ? when(f.closedAt) : ""} by {f.closedBy}
                  </p>
                  <p className="admin__note">{evidenceText(f)}</p>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Window>
      <div className="admin__col">
        {v && <Blocklist v={v} onChanged={setV} onOpen={onOpen} />}
        <NetworkCap />
      </div>
    </div>
  );
}

function FlagRow({ f, onOpen, onChanged }: { f: FlagItem; onOpen: (key: string) => void; onChanged: (v?: FlagsView) => void }) {
  const [acting, setActing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dismiss = async () => {
    setBusy(true);
    setError("");
    try {
      onChanged(await call<FlagsView>("/api/admin/flag-dismiss", { id: f.id }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const e = f.evidence;
  return (
    <li className="admin__fb">
      <p className="admin__fb-head">
        <strong>{FLAG_LABEL[f.kind]}</strong>
        {f.playerKey ? ` · ${who(f)}` : ""} · {when(f.lastAt)}
        {f.firstAt !== f.lastAt ? ` (first ${when(f.firstAt)})` : ""}
      </p>
      <p className="admin__fb-msg">{evidenceText(f)}</p>
      {e.kind === "network" && (
        <ul className="admin__days">
          {e.players.map((p) => (
            <li key={p.key}>
              <button type="button" className="admin__link" onClick={() => onOpen(p.key)}>
                {p.name ?? p.key}
              </button>{" "}
              · {p.key.startsWith("a:") ? "account" : "guest"} · {when(p.at)}
            </li>
          ))}
        </ul>
      )}
      <div className="admin__row">
        {f.playerKey && (
          <PixelButton variant="outline" onClick={() => onOpen(f.playerKey!)}>
            Open player
          </PixelButton>
        )}
        {f.playerKey && f.nameNow && (
          <PixelButton variant="outline" onClick={() => setActing((a) => !a)}>
            {acting ? "Cancel" : "Act…"}
          </PixelButton>
        )}
        <PixelButton variant="outline" disabled={busy} onClick={() => void dismiss()}>
          Dismiss
        </PixelButton>
      </div>
      {f.kind === "name-report" && <p className="admin__note">A rude name: Open player › Fixes › Name gives three fresh ones. Add the word to the blocklist below too.</p>}
      {acting && f.playerKey && f.nameNow && (
        <Act target={{ key: f.playerKey, name: f.nameNow, account: f.playerKey.startsWith("a:") }} flagId={f.id} onDone={() => onChanged()} />
      )}
      {error && <p className="admin__error" role="alert">{error}</p>}
    </li>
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
    if (clean) void run(async () => setCheck(await call<BlockCheck>(`/api/admin/blocklist-check?word=${encodeURIComponent(clean)}`)));
  };
  const add = () =>
    run(async () => {
      onChanged(await call<FlagsView>("/api/admin/blocklist", { word: check!.word, add: true }));
      setWord("");
    });
  const remove = (w: string) => run(async () => onChanged(await call<FlagsView>("/api/admin/blocklist", { word: w, add: false })));

  return (
    <Window as="section" className="admin__card" aria-labelledby="block-h">
      <h2 id="block-h" className="admin__h2">
        Name blocklist · {v.blocklist.length}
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
