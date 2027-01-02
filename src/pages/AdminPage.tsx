import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AdminWho } from "../../shared/admin";
import type { FlagsView } from "../../shared/flags";
import type { AdminState } from "../../shared/mission";
import { PixelButton } from "../components/PixelButton";
import { Sky } from "../components/Sky";
import { Window } from "../components/Window";
import { useDocumentTitle, useNoIndex } from "./useDocumentTitle";
import { AdminError, adminCall } from "./admin/api";
import { FlagsTab, flaggedPlayers } from "./admin/FlagsTab";
import { Frame, type AdminCounts } from "./admin/Frame";
import { Community, type FeedbackView } from "./admin/Community";
import { GameTab } from "./admin/GameTab";
import { MessagesTab } from "./admin/MessagesTab";
import { Overview } from "./admin/Overview";
import { ADMIN_PAGES, goTo, useAdminPlace, useSpot } from "./admin/pages";
import { PlayersTab } from "./admin/PlayersTab";
import { SaveStatesTab } from "./admin/SaveStatesTab";
import { StatsTab } from "./admin/StatsTab";
import "./AdminPage.css";

// /admin: the admin panel. Not linked anywhere, noindex.
// Phase A1a: signing in needs the game's Google sign-in (an allowlisted account) plus the admin key; the Worker then
// sets a 12-hour admin cookie, sent with every /api/admin call.
// Prompt 392 (admin A, stage 1): eight pages in one frame (admin/Frame.tsx), each with its own address (admin/pages.ts).
// This file signs in, asks the probe for its state (for the live bar and the Game page) and counts what's waiting.

const STATE_EVERY_MS = 15_000;
const COUNTS_EVERY_MS = 60_000;

export function AdminPage() {
  const place = useAdminPlace();
  // The signed-in admin's email ("" until signed in), and the sign-in form.
  const [key, setKey] = useState("");
  useDocumentTitle(key ? `${ADMIN_PAGES.find((p) => p.id === place.page)!.name} · Admin · OneSmallClick` : "Admin · OneSmallClick");
  useNoIndex();
  const [draftKey, setDraftKey] = useState("");
  const [checking, setChecking] = useState(true);
  const [game, setGame] = useState<{ email: string | null; google: boolean } | null>(null);
  const [live, setLive] = useState<{ state: AdminState; at: number } | null>(null);
  const [stale, setStale] = useState(false);
  const [counts, setCounts] = useState<AdminCounts>({ flags: null, reports: null });
  const [flags, setFlags] = useState<FlagsView | null>(null);
  const [feedback, setFeedback] = useState<FeedbackView | null>(null);
  const [find, setFind] = useState({ q: "", n: 0 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Each control counts up, so a live-bar answer asked for before it can't put the old numbers back.
  const turn = useRef(0);

  const showFeedback = (v: FeedbackView) => {
    setFeedback(v);
    setCounts((c) => ({ ...c, reports: v.open }));
  };
  const show = (state: AdminState) => {
    setLive({ state, at: Date.now() });
    setStale(false);
  };
  /** The admin session ended (12 hours, or signed out elsewhere): back to the sign-in form. */
  const ended = (err: unknown) => {
    if (!(err instanceof AdminError) || (err.status !== 401 && err.status !== 403)) return false;
    setKey("");
    setLive(null);
    setError("Your admin session has ended. Sign in again.");
    return true;
  };

  /** Runs a control and shows the probe as it is after it. Gives back what went wrong, or "". */
  const act = async (action: string, body?: object): Promise<string> => {
    turn.current++;
    setBusy(true);
    try {
      show(await adminCall<AdminState>(action, body));
      return "";
    } catch (err) {
      return ended(err) ? "Your admin session has ended. Sign in again." : err instanceof Error ? err.message : String(err);
    } finally {
      turn.current++;
      setBusy(false);
    }
  };
  const run = async (action: string, body?: object) => setError(await act(action, body));

  // An admin session already open? Otherwise, who is signed in to the game (for the sign-in form).
  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/admin/whoami", { cache: "no-store" });
        if (res.ok) {
          setKey(((await res.json()) as AdminWho).email);
        } else {
          const s = await (await fetch("/api/session", { cache: "no-store" })).json().catch(() => ({}));
          const a = (s as { account?: { email?: string | null; google?: boolean } | null }).account;
          setGame(a ? { email: a.email ?? null, google: !!a.google } : null);
        }
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  // The live bar and the counts: at sign-in, then while the page is on screen.
  useEffect(() => {
    if (!key) return;
    const askState = async () => {
      if (document.hidden) return;
      const mine = turn.current;
      try {
        const s = await adminCall<AdminState>("state");
        if (turn.current === mine) show(s);
      } catch (err) {
        if (!ended(err)) setStale(true);
      }
    };
    const askCounts = async () => {
      if (document.hidden) return;
      await Promise.allSettled([
        adminCall<FlagsView>("flags").then((v) => {
          setFlags(v);
          setCounts((c) => ({ ...c, flags: flaggedPlayers(v) }));
        }),
        adminCall<FeedbackView>("feedback").then(showFeedback),
      ]);
    };
    const both = () => (void askState(), void askCounts());
    both();
    const a = window.setInterval(() => void askState(), STATE_EVERY_MS);
    const b = window.setInterval(() => void askCounts(), COUNTS_EVERY_MS);
    document.addEventListener("visibilitychange", both);
    return () => {
      window.clearInterval(a);
      window.clearInterval(b);
      document.removeEventListener("visibilitychange", both);
    };
  }, [key]);
  useEffect(() => {
    setError("");
    if (place.page !== "players") setFind((f) => ({ ...f, q: "" })); // a search from the top box is for this visit only
  }, [place.page]);

  useSpot(place, !!key && !!live);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const who = await adminCall<AdminWho>("session", { key: draftKey });
      setDraftKey("");
      setKey(who.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    await fetch("/api/admin/signout", { method: "POST" }).catch(() => {});
    setKey("");
    setLive(null);
    setCounts({ flags: null, reports: null });
    setFlags(null);
    setFeedback(null);
  };

  if (checking || !key)
    return (
      <>
        <Sky fixed />
        <main className="admin">
          <h1 className="admin__title">Mission admin</h1>
          {checking ? (
            <p className="admin__lede">Checking…</p>
          ) : (
            <Window as="form" className="admin__card" onSubmit={signIn} aria-labelledby="admin-key-label">
              <h2 className="admin__h2">Sign in</h2>
              <p className="admin__note">
                {game?.email
                  ? `Signed in to the game as ${game.email}${game.google ? " (Google)" : " (email link: the panel needs Google)"}.`
                  : "First sign in to the game with your Google account, then come back here."}{" "}
                <a href="/sign-in">Game sign-in</a>
              </p>
              <label id="admin-key-label" className="admin__field">
                <span className="label">Admin key</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  required
                />
              </label>
              <PixelButton type="submit" disabled={busy || !draftKey}>
                Open
              </PixelButton>
              {error && (
                <p className="admin__error" role="alert">
                  {error}
                </p>
              )}
            </Window>
          )}
        </main>
      </>
    );

  const state = live?.state ?? null;
  return (
    <Frame
      page={place.page}
      email={key}
      state={state}
      at={live?.at ?? 0}
      stale={stale}
      counts={counts}
      onSignOut={() => void signOut()}
      onFind={(q) => {
        setFind((f) => ({ q, n: f.n + 1 }));
        goTo("players");
      }}
    >
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
      {place.page === "overview" && <Overview state={state} counts={counts} flags={flags} feedback={feedback} />}
      {place.page === "players" && <PlayersTab open={place.player} tab={place.tab} onOpen={(k, tab) => goTo("players", k, tab)} find={find} />}
      {place.page === "flags" && (
        <FlagsTab open={place.player} onOpen={(k) => goTo("flags", k)} onCount={(flags) => setCounts((c) => ({ ...c, flags }))} />
      )}
      {place.page === "stats" && <StatsTab />}
      {place.page === "messages" && <MessagesTab spot={place.spot} />}
      {place.page === "community" && (
        <Community
          state={state}
          busy={busy}
          spot={place.spot}
          onTest={() => void run("discord-test", {})}
          onRefresh={() => void run("state")}
          onFeedback={showFeedback}
        />
      )}
      {place.page === "game" && (
        <>
          <p className="admin__lede">What you change here happens to the real mission, for everyone. Times are UTC.</p>
          {state ? <GameTab state={state} busy={busy} act={act} /> : <p className="admin__note">Loading…</p>}
        </>
      )}
      {place.page === "saves" && <SaveStatesTab spot={place.spot} frozen={state ? !!state.probe.maintenance : null} />}
    </Frame>
  );
}
