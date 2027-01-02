import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { PLAYERS_SHOWN, PLAYERS_SHOWN_MORE, PLAYER_LISTS, type PlayerCounts, type PlayerList, type PlayerRow } from "../../../shared/admin";
import { BETA_ENDS_MS } from "../../../shared/beta";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { ago, dm, int } from "./bits";
import { adminHref } from "./pages";
import { HELD_NAMES, Player, signInName } from "./Player";
import { Split, useWide } from "./Split";

// The Players page (phase A1a; a table with the picked player beside it since prompt 396): find anyone by a search or a
// list, then everything about them in Player.tsx. On a wide screen the first one in the list opens by itself, without
// going into the address, so a search for one name shows that player straight away.

interface PlayersProps {
  /** The player and the tab in the address. */
  open: string | null;
  tab: string | null;
  onOpen: (key: string | null, tab?: string | null) => void;
  /** A search from the frame's box. */
  find: { q: string; n: number };
}

type Shown = { q: string } | { list: PlayerList };

export function PlayersTab({ open, tab, onOpen, find }: PlayersProps) {
  const wide = useWide();
  const [q, setQ] = useState(find.q);
  const [shown, setShown] = useState<Shown>(find.q ? { q: find.q } : { list: "active" });
  const [more, setMore] = useState(false);
  const [rows, setRows] = useState<PlayerRow[] | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [counts, setCounts] = useState<PlayerCounts | null>(null);
  const [error, setError] = useState("");
  const asked = useRef(0);

  const load = async (what: Shown, all: boolean, quiet = false) => {
    const mine = ++asked.current;
    setShown(what);
    setMore(all);
    setError("");
    if (!quiet) setRows(null);
    try {
      const r = await adminCall<PlayerRow[]>(`search?${"q" in what ? `q=${encodeURIComponent(what.q)}` : `list=${what.list}`}${all ? "&more=1" : ""}`);
      if (mine !== asked.current) return;
      setRows(r);
      if (!quiet) setPreview(r[0]?.key ?? null);
    } catch (err) {
      if (mine !== asked.current) return;
      setError((err as Error).message);
      if (!quiet) setRows([]);
    }
  };
  const count = () => void adminCall<PlayerCounts>("player-counts").then(setCounts, () => {});
  useEffect(count, []);
  useEffect(() => {
    if (find.q) setQ(find.q);
    void load(find.q ? { q: find.q } : shown, false);
  }, [find.n]);

  /** Another list or search: the player picked before isn't in the way of its first one. */
  const look = (what: Shown) => {
    if (open) onOpen(null);
    void load(what, false);
  };
  const search = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) look({ q: q.trim() });
  };
  const list = "list" in shown ? shown.list : null;
  const picked = open ?? (wide ? preview : null);

  return (
    <Split
      wide={wide}
      picked={picked}
      label="The picked player"
      list={
        <Window as="section" className="admin__card adm__table-card" aria-labelledby="admin-players-tab">
          <div className="adm__head">
            <h2 id="admin-players-tab" className="admin__h2">
              Find a player
            </h2>
            {counts && (
              <p className="adm__small">
                {int(counts.accounts)} {counts.accounts === 1 ? "account" : "accounts"} · {int(counts.guests)} {counts.guests === 1 ? "guest" : "guests"}
              </p>
            )}
          </div>
          <form className="adm__search" onSubmit={search}>
            <label className="admin__field">
              <span className="label">Name, email, account or device id, crew code, or country (GB)</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" spellCheck={false} />
            </label>
            <PixelButton type="submit" disabled={!q.trim()}>
              Search
            </PixelButton>
          </form>
          <div className="adm__tabs" role="group" aria-label="Lists">
            {PLAYER_LISTS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={list === l.id}
                onClick={() => {
                  setQ("");
                  look({ list: l.id });
                }}
              >
                {l.label}
              </button>
            ))}
          </div>
          {list === "beta" && counts && (
            <p className="admin__note">
              {int(counts.beta)} of {int(counts.accounts)} accounts have the Early Beta badge. Every account signed in before{" "}
              {new Date(BETA_ENDS_MS).toISOString().slice(0, 16).replace("T", " ")} UTC gets it; guests don't, until they sign in.
            </p>
          )}
          {list === "changed" && <p className="admin__note">Anyone an admin has changed or written a note about, the latest first.</p>}
          {list === "held" && <p className="admin__note">Hidden from the boards, timed out or banned now. Warnings aren't listed.</p>}
          {error && (
            <p className="admin__error" role="alert">
              {error}
            </p>
          )}
          {rows === null ? (
            <p className="admin__note">Loading…</p>
          ) : rows.length === 0 ? (
            !error && <p className="admin__note">{"q" in shown ? `Nobody found for “${shown.q}”.` : list === "active" || list === "top" ? "Nobody has played yet today." : "Nobody here."}</p>
          ) : (
            <>
              <Table rows={rows} picked={picked} by={list === "top" ? "km" : "taps"} onOpen={onOpen} />
              <div className="admin__row">
                {!more && rows.length >= PLAYERS_SHOWN && (
                  <PixelButton variant="outline" onClick={() => void load(shown, true, true)}>
                    Show up to {PLAYERS_SHOWN_MORE}
                  </PixelButton>
                )}
                <PixelButton variant="outline" onClick={() => download(rows, "q" in shown ? "search" : shown.list)}>
                  Download this list
                </PixelButton>
              </div>
            </>
          )}
        </Window>
      }
      detail={
        picked ? (
          <Player
            key={picked}
            playerKey={picked}
            tab={open ? tab : null}
            onBack={wide ? undefined : () => onOpen(null)}
            onOpen={onOpen}
            onChanged={() => (void load(shown, more, true), count())}
          />
        ) : (
          <Window as="section" className="admin__card">
            <p className="admin__note">{rows === null ? "Loading…" : "Pick a player to see everything about them here."}</p>
          </Window>
        )
      }
    />
  );
}

/** `by`: the number a phone has room for. */
function Table({ rows, picked, by, onOpen }: { rows: PlayerRow[]; picked: string | null; by: "km" | "taps"; onOpen: (key: string) => void }) {
  const flag = (r: PlayerRow) => (
    <>
      <span className="adm__count">{r.flags}</span>
      <span className="visually-hidden"> open {r.flags === 1 ? "flag" : "flags"}</span>
    </>
  );
  // The whole row opens the player; the name is a real link, for the keyboard and for a new tab.
  const row = (e: MouseEvent, key: string) => {
    if (!(e.target as HTMLElement).closest("a")) onOpen(key);
  };
  return (
    <table className={`adm__table adm__table--${by}`}>
      <thead>
        <tr>
          <th scope="col">Player</th>
          <th scope="col" className="adm__roomy">
            Country
          </th>
          <th scope="col" className="adm__roomy">
            Sign-in
          </th>
          <th scope="col" className="adm__roomier">
            Joined
          </th>
          <th scope="col" className="adm__n adm__km">
            Km today
          </th>
          <th scope="col" className="adm__n adm__taps">
            Taps today
          </th>
          <th scope="col" className="adm__roomy">
            Seen
          </th>
          <th scope="col" className="adm__roomy">
            Flags
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className={r.key === picked ? "adm__picked" : undefined} onClick={(e) => row(e, r.key)}>
            <th scope="row">
              <a className="admin__player" href={adminHref("players", r.key)} aria-current={r.key === picked ? "true" : undefined}>
                <span className="admin__player-name">{r.name}</span>
              </a>
              {r.standing && <span className="adm__tag adm__tag--orange">{HELD_NAMES[r.standing]}</span>}
              {r.flags > 0 && <span className="adm__tight">{flag(r)}</span>}
              <span className="adm__small adm__tight adm__under">
                {[r.country, signInName(r).toLowerCase(), r.lastSeen ? ago(r.lastSeen) : "never seen"].filter(Boolean).join(" · ")}
              </span>
            </th>
            <td className="adm__roomy">{r.country ?? "–"}</td>
            <td className="adm__roomy">{signInName(r)}</td>
            <td className="adm__roomier">{dm(new Date(r.createdAt).toISOString().slice(0, 10))}</td>
            <td className="adm__n adm__km">{int(r.kmToday)}</td>
            <td className="adm__n adm__taps">{int(r.tapsToday)}</td>
            <td className="adm__roomy">{r.lastSeen ? ago(r.lastSeen) : "never"}</td>
            <td className="adm__roomy">{r.flags > 0 && flag(r)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The list on screen as a spreadsheet file, made in the browser. No emails. */
function download(rows: PlayerRow[], what: string) {
  const day = new Date().toISOString().slice(0, 10);
  const line = (v: (string | number | null)[]) => v.map((x) => x ?? "").join(",");
  const csv = [
    line(["name", "country", "sign_in", "joined", "last_seen", "km_today", "taps_today", "open_flags", "standing"]),
    ...rows.map((r) =>
      line([
        r.name,
        r.country,
        signInName(r).toLowerCase(),
        new Date(r.createdAt).toISOString(),
        r.lastSeen ? new Date(r.lastSeen).toISOString() : null,
        Math.round(r.kmToday),
        r.tapsToday,
        r.flags,
        r.standing,
      ]),
    ),
  ].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv + "\n"], { type: "text/csv" }));
  a.download = `players-${what}-${day}.csv`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
