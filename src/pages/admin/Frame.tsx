import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { stopName } from "../../../shared/campaign";
import { arrivalAt, distanceAt, probeClock, type AdminState } from "../../../shared/mission";
import { MenuIcon } from "../../components/MenuIcon";
import { int } from "../../game/format";
import { ADMIN_PAGES, adminHref, type AdminPageId } from "./pages";
import "./Frame.css";

// Prompt 392 (admin A, stage 1): the frame around every admin page. A side menu (a Menu button on a phone), a live bar
// with the probe, and a player search that "/" jumps to. The pages themselves use the whole width.

export interface AdminCounts {
  /** Players (or networks) with an open flag, and bug reports and ideas not marked done. Null until loaded. */
  flags: number | null;
  reports: number | null;
}

const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function Count({ n, what }: { n: number | null; what: string }) {
  if (!n) return null;
  return (
    <span className="adm__count">
      {n > 99 ? "99+" : n}
      <span className="visually-hidden"> {what}</span>
    </span>
  );
}

/** The probe right now, on every page. The numbers move each second from the last answer; AdminPage asks again every 15 s. */
function LiveBar({ state, at, stale }: { state: AdminState | null; at: number; stale: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  if (!state) return <p className="adm__live-note">Asking the probe…</p>;
  const p = state.probe;
  const now = state.serverNow + (Date.now() - at);
  const frozen = !!p.maintenance;
  const arrived = p.arrivedAt !== null;
  const km = frozen || arrived ? p.distanceKm : distanceAt(p, now);
  const share = Math.min(100, (km / Math.max(1, p.routeKm)) * 100);
  const arrival = arrivalAt(p, km, now);
  const left = Math.max(0, (p.signalDeadline - (frozen ? p.maintenance!.since : probeClock(p, now))) / 1000);
  const mood = frozen ? "frozen for maintenance" : arrived ? "in orbit" : p.safeSince !== null ? "safe mode" : p.pausedSince !== null ? "paused" : p.burn ? "landing burn" : null;
  const votes = p.vote.options.reduce((n, o) => n + o.votes, 0);
  const goal = p.goal ? Math.floor((p.goal.km / Math.max(1, p.goal.targetKm)) * 100) : null;
  return (
    <dl className="adm__live">
      <div className="adm__live-trip">
        <dt>
          {stopName(p.fromStop)} to {stopName(p.stop)}
          {mood && <strong> · {mood}</strong>}
          {stale && <strong> · not updating</strong>}
        </dt>
        <dd>
          {int(km)} <span className="adm__of">of {int(p.routeKm)} km</span>
          <span className="adm__bar" aria-hidden="true">
            <i style={{ width: `${share}%` }} />
          </span>
        </dd>
      </div>
      <div className="adm__live-wide">
        <dt>Speed</dt>
        <dd>{(p.coastKmS + p.crewKmS).toFixed(1)} km/s</dd>
      </div>
      <div>
        <dt>{arrived ? "Arrived" : "Arrives"}</dt>
        <dd>
          {arrived ? (
            shortDay.format(p.arrivedAt!)
          ) : arrival === null ? (
            "on hold"
          ) : (
            <>
              {shortDay.format(arrival)}
              <span className="adm__live-more">, {clock.format(arrival)}</span>
            </>
          )}
        </dd>
      </div>
      <div className="adm__live-signal">
        <dt>Signal</dt>
        <dd>{p.safeSince !== null ? "lost" : left < 3600 ? `${Math.floor(left / 60)} min ${Math.floor(left % 60)} s` : `${Math.floor(left / 3600)} h ${Math.floor((left % 3600) / 60)} min`}</dd>
      </div>
      <div>
        <dt>
          Here<span className="adm__live-more"> now</span>
        </dt>
        <dd>
          {p.online}
          {p.idling > 0 && <span className="adm__of adm__live-more"> +{p.idling} idling</span>}
        </dd>
      </div>
      <div>
        <dt>
          <span className="adm__live-more">Crew </span>goal
        </dt>
        <dd>{goal === null ? "–" : `${goal}%`}</dd>
      </div>
      <div className="adm__live-xl">
        <dt>Vote</dt>
        <dd>
          {votes} {votes === 1 ? "vote" : "votes"}
        </dd>
      </div>
    </dl>
  );
}

interface FrameProps {
  page: AdminPageId;
  email: string;
  state: AdminState | null;
  /** When `state` came (this browser's clock), and whether the latest ask failed. */
  at: number;
  stale: boolean;
  counts: AdminCounts;
  onSignOut: () => void;
  onFind: (q: string) => void;
  children: ReactNode;
}

export function Frame({ page, email, state, at, stale, counts, onSignOut, onFind, children }: FrameProps) {
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const find = useRef<HTMLInputElement>(null);
  const here = ADMIN_PAGES.find((p) => p.id === page)!;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const on = e.target as HTMLElement | null;
      if (on?.closest("input, textarea, select, [contenteditable]")) return;
      const box = find.current;
      if (!box || box.offsetParent === null) return; // hidden on a phone: Players has its own search there
      e.preventDefault();
      box.focus();
      box.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const search = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    onFind(q.trim());
    setQ("");
    find.current?.blur();
  };
  const countOf = (id: AdminPageId) => (id === "flags" ? counts.flags : id === "community" ? counts.reports : null);

  return (
    <div className="adm">
      <a className="skip-link" href="#admin-main" onClick={(e) => (e.preventDefault(), document.getElementById("admin-main")?.focus())}>
        Skip to the page
      </a>
      <div className="adm__side">
        <div className="adm__brand">
          <p className="adm__name">Mission admin</p>
          <button type="button" className="adm__menu" aria-expanded={menu} aria-controls="admin-menu" onClick={() => setMenu(!menu)}>
            {menu ? "Close" : "Menu"}
            {!menu && <Count n={(counts.flags ?? 0) + (counts.reports ?? 0)} what="things to look at" />}
          </button>
        </div>
        <div id="admin-menu" className={menu ? "adm__drawer adm__drawer--open" : "adm__drawer"}>
          <nav aria-label="Admin pages">
            <ul className="adm__nav">
              {ADMIN_PAGES.map((p) => (
                <li key={p.id}>
                  <a href={adminHref(p.id)} className="adm__link" aria-current={p.id === page ? "page" : undefined} onClick={() => setMenu(false)}>
                    <MenuIcon name={p.icon} />
                    {p.name}
                    <Count n={countOf(p.id)} what="to look at" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="adm__me">
            <p className="adm__email">{email}</p>
            <a href="/play">Open the game</a>
            <button type="button" className="admin__link" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </div>
      <div className="adm__top">
        <LiveBar state={state} at={at} stale={stale} />
        <form className="adm__find" role="search" onSubmit={search}>
          <input
            ref={find}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && (setQ(""), e.currentTarget.blur())}
            placeholder="Find a player"
            aria-label="Find a player: name, email, id, crew code or country"
            aria-keyshortcuts="/"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd aria-hidden="true">/</kbd>
        </form>
      </div>
      <main id="admin-main" className="adm__page" tabIndex={-1}>
        <h1 className="adm__h1">{here.name}</h1>
        {children}
      </main>
    </div>
  );
}
