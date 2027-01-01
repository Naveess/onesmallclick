import { useEffect, useState } from "react";
import { BETA, BETA_ENDS_MS } from "../../../shared/beta";
import { FEEDBACK_KIND_NAMES, type FeedbackItem } from "../../../shared/feedback";
import type { AdminState } from "../../../shared/mission";
import type { PlayersReport } from "../../../shared/nudges";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { int } from "../../game/format";
import { adminCall } from "./api";

// The report cards, in AdminPage.tsx until prompt 392: Players on the Overview, the network cap on Flags, Early Beta on
// Players, and the rest (feedback, Discord, sharing) on Community.

interface NetworkReport {
  cap: { ping: number; vote: number };
  networks: number;
  top: { net: string; pings: number; votes: number }[];
}

/** Today's busiest networks against the per-network cap (phase 9a). Hash prefixes only: no addresses. */
export function NetworkCap() {
  const [report, setReport] = useState<NetworkReport | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    setError("");
    try {
      const res = await fetch("/api/admin/networks", { cache: "no-store" });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      setReport((await res.json()) as NetworkReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  useEffect(() => {
    void load();
  }, []);
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-networks">
      <h2 id="admin-networks" className="admin__h2">
        Network cap · today
      </h2>
      <p className="admin__note">
        Each network (an IPv4 address or an IPv6 /64, stored only as a daily hash) gets {report?.cap.ping ?? "…"} pings and{" "}
        {report?.cap.vote ?? "…"} votes a day. Only ones that went through count. {report ? `${report.networks} networks so far today.` : ""}
      </p>
      {report && report.top.length > 0 && (
        <ul className="admin__note">
          {report.top.map((n) => (
            <li key={n.net} className="num">
              {n.net} · {n.pings} pings · {n.votes} votes
            </li>
          ))}
        </ul>
      )}
      {error && <p className="admin__note">Couldn't load: {error}</p>}
      <div className="admin__row">
        <PixelButton variant="outline" onClick={() => void load()}>
          Refresh
        </PixelButton>
      </div>
    </Window>
  );
}

interface ShareReport {
  since: string;
  crewLinks: number;
  rows: { day: string; moment: string; channel: string; shares: number; visits: number }[];
  /** Phase S2: the K-factor over the same 7 days (worker/share.ts shareReport). */
  k: {
    players: number;
    shares: number;
    visits: number;
    arrived: number;
    recruits: number;
    overCap: number;
    notCounted: number;
    waiting: number;
    i: number;
    c: number;
    k: number;
    medianCycleMs: number | null;
  };
}

/** "3 h 20 min", "12 min", "40 s": the cycle time. */
function cycle(ms: number | null): string {
  if (ms === null) return "none yet";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h} h ${m % 60} min` : `${Math.round(h / 24)} days`;
}

/** The K-factor over the last 7 days (phase S2): K = i × c. Above 1, each player brings in more than one. */
function KFactor({ k }: { k: ShareReport["k"] }) {
  return (
    <div className="admin__note">
      <p className="num" style={{ fontSize: 28, lineHeight: 1.1, color: k.k >= 1 ? "var(--text-orange)" : "var(--text-blue)" }}>
        K = {k.k.toFixed(2)}
      </p>
      <ul>
        <li className="num">
          i = {k.i.toFixed(2)} shares per active player ({k.shares} shares ÷ {k.players} players who pushed)
        </li>
        <li className="num">
          c = {k.c.toFixed(2)} recruits per share ({k.recruits} ÷ {k.shares})
        </li>
        <li className="num">
          {k.visits} link visits · {k.arrived} new players arrived · {k.recruits} played (recruits
          {k.overCap ? `, ${k.overCap} past a recruiter's 10 a day` : ""}) · {k.waiting} not yet · {k.notCounted} not counted (own
          account or an older one)
        </li>
        <li className="num">Cycle time (median, link opened to 50 taps or a Ping): {cycle(k.medianCycleMs)}</li>
      </ul>
    </div>
  );
}

/** Phase G1: the Players card. Counts only, never emails or device ids. */
export function Players() {
  const [report, setReport] = useState<PlayersReport | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    setError("");
    try {
      const res = await fetch("/api/admin/players", { cache: "no-store" });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      setReport((await res.json()) as PlayersReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const r = report;
  const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "–");
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-players">
      <h2 id="admin-players" className="admin__h2">
        Players
      </h2>
      {!r && !error && <p className="admin__note">…</p>}
      {r && (
        <ul className="admin__note">
          <li className="num">
            Accounts: {int(r.accounts.total)} · new {int(r.accounts.day)} in 24 h · {int(r.accounts.week)} in 7 days
          </li>
          <li className="num">
            Devices: {int(r.devices.total)} · new {int(r.devices.newDay)} in 24 h · active {int(r.devices.activeDay)} in 24 h
          </li>
          <li className="num">
            Guests to accounts (new players, last 7 days): {int(r.conversion.signedIn)} of {int(r.conversion.newPlayers)} signed in (
            {pct(r.conversion.signedIn, r.conversion.newPlayers)})
          </li>
          <li className="num">
            Today: {int(r.today.shares)} shares · {int(r.today.recruits)} recruits
          </li>
          <li className="num">
            Sign-ups by nudge: {r.signups.map((x) => `${x.source ?? "direct or older"} ${int(x.n)}`).join(" · ") || "none yet"}
          </li>
          <li className="num">
            New players by country (24 h): {r.newByCountry.map((x) => `${x.cc ?? "?"} ${int(x.n)}`).join(" · ") || "none"}
          </li>
          <li className="num">
            Players who pushed, by day: {r.pushed.map((x) => `${x.day.slice(5)} ${int(x.players)}`).join(" · ") || "none"}
          </li>
        </ul>
      )}
      {error && <p className="admin__note">Couldn't load: {error}</p>}
      <div className="admin__row">
        <PixelButton variant="outline" onClick={() => void load()}>
          Refresh
        </PixelButton>
      </div>
    </Window>
  );
}

interface BetaReport {
  accounts: number;
  players: { name: string; country: string | null; at: number }[];
}

/** Prompts 82-83: who has the Early Beta badge (accounts signed in before launch), oldest first. */
export function EarlyBeta() {
  const [report, setReport] = useState<BetaReport | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    setError("");
    try {
      const res = await fetch("/api/admin/beta", { cache: "no-store" });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      setReport((await res.json()) as BetaReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  useEffect(() => {
    void load();
  }, []);
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-beta">
      <h2 id="admin-beta" className="admin__h2">
        Early Beta · until {BETA.launchLabel}
      </h2>
      <p className="admin__note">
        {report ? `${int(report.players.length)} of ${int(report.accounts)} accounts have the Early Beta badge.` : "…"} Every
        account signed in before {new Date(BETA_ENDS_MS).toISOString().slice(0, 16).replace("T", " ")} UTC gets it (content/beta.json).
        Guests don't, until they sign in.
      </p>
      {report && report.players.length > 0 && (
        <ol className="admin__note">
          {report.players.map((p) => (
            <li key={p.name} className="num">
              {p.name} · {p.country ?? "–"} · {new Date(p.at).toISOString().slice(0, 10)}
            </li>
          ))}
        </ol>
      )}
      {error && <p className="admin__note">Couldn't load: {error}</p>}
      <div className="admin__row">
        <PixelButton variant="outline" onClick={() => void load()}>
          Refresh
        </PixelButton>
      </div>
    </Window>
  );
}

/** Shares and crew-link visits over the last 7 days (phase S1), and the K-factor (phase S2). Counters only. */
export function Shares() {
  const [report, setReport] = useState<ShareReport | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    setError("");
    try {
      const res = await fetch("/api/admin/shares", { cache: "no-store" });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      setReport((await res.json()) as ShareReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const total = (k: "shares" | "visits") => report?.rows.reduce((n, r) => n + r[k], 0) ?? 0;
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-shares">
      <h2 id="admin-shares" className="admin__h2">
        Sharing and K-factor · last 7 days
      </h2>
      {report?.k && <KFactor k={report.k} />}
      <p className="admin__note">
        {report
          ? `${total("shares")} shares, ${total("visits")} crew-link visits since ${report.since}. ${report.crewLinks} players have a crew link.`
          : "…"}{" "}
        A share is a share button pressed; a visit is a crew link opened in the game (not your own, not link-preview robots).
      </p>
      {report && report.rows.length > 0 && (
        <ul className="admin__note">
          {report.rows.map((r) => (
            <li key={`${r.day}-${r.moment}-${r.channel}`} className="num">
              {r.day} · {r.moment} · {r.channel} · {r.shares} shares · {r.visits} visits
            </li>
          ))}
        </ul>
      )}
      {error && <p className="admin__note">Couldn't load: {error}</p>}
      <div className="admin__row">
        <PixelButton variant="outline" onClick={() => void load()}>
          Refresh
        </PixelButton>
      </div>
    </Window>
  );
}

const when = (ms: number) => (ms ? new Date(ms).toISOString().replace("T", " ").slice(0, 19) + " UTC" : "never");

/** Phase Q1b-1: the Discord bot. A test post, and the latest posts with what happened to each. */
export function Discord({ state, busy, onTest }: { state: AdminState; busy: boolean; onTest: () => void }) {
  const d = state.discord;
  if (!d) return null;
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-discord">
      <h2 id="admin-discord" className="admin__h2">
        Discord bot · {d.webhook ? "webhook set" : "no webhook (posts are only listed here)"}
      </h2>
      <p className="admin__note">
        Posts the big moments to the mission-log channel: milestones, arrivals, the daily vote and its result, the landing
        burn, the signal's final hour, safe mode and saves, and the crew goal. At most one post a minute; several moments
        go together. {d.pending} waiting. "Send a test post" goes to the real channel straight away and shows what Discord
        answered (the newest line below).
      </p>
      {d.recent.length > 0 && (
        <ul className="admin__feedback">
          {d.recent.map((p) => (
            <li key={p.id} className="admin__fb">
              <p className="admin__fb-head">
                <strong>{p.title}</strong> · {when(p.at)} · {p.sentAt ? (p.note ?? "sent") : `waiting${p.note ? ` (${p.note})` : ""}`}
              </p>
              <p className="admin__fb-msg">{p.text}</p>
            </li>
          ))}
        </ul>
      )}
      <div className="admin__row">
        <PixelButton variant="outline" onClick={onTest} disabled={busy}>
          Send a test post
        </PixelButton>
      </div>
    </Window>
  );
}

/** Phase Q1a: "Report a bug or idea" items, newest first, each marked done by hand (deleted 90 days after). */
export function Feedback({ onOpen }: { onOpen: (open: number) => void }) {
  const [report, setReport] = useState<{ open: number; items: FeedbackItem[] } | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    setError("");
    try {
      const res = await fetch("/api/admin/feedback", { cache: "no-store" });
      if (!res.ok) throw new Error(`Error ${res.status}`);
      const r = (await res.json()) as { open: number; items: FeedbackItem[] };
      setReport(r);
      onOpen(r.open);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  const mark = async (id: number, done: boolean) => {
    try {
      await adminCall("feedback-done", { id, done });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  useEffect(() => {
    void load();
  }, []);
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-feedback">
      <h2 id="admin-feedback" className="admin__h2">
        Feedback{report ? ` · ${report.open} new` : ""}
      </h2>
      <p className="admin__note">
        Bug reports and ideas from "Report a bug or idea". Done items are deleted 90 days later. An email shows only when
        a signed-in player ticked "contact me".
      </p>
      {report && report.items.length === 0 && <p className="admin__note">Nothing yet.</p>}
      {report && report.items.length > 0 && (
        <ul className="admin__feedback">
          {report.items.map((f) => (
            <li key={f.id} className={f.doneAt ? "admin__fb admin__fb--done" : "admin__fb"}>
              <p className="admin__fb-head">
                <strong>{FEEDBACK_KIND_NAMES[f.kind]}</strong> · {when(f.at)}
                {f.page ? ` · ${f.page}` : ""}
              </p>
              <p className="admin__fb-msg">{f.message}</p>
              {f.contact && (
                <p className="admin__note">
                  Contact: {f.contact.name}
                  {f.contact.email ? ` · ${f.contact.email}` : " · signed in with Google (no email stored)"}
                </p>
              )}
              {f.appellant && (
                <p className="admin__note">
                  Appeal from {f.appellant.name ?? "a deleted player"} · <span className="admin__mono">{f.appellant.key}</span> (Players: search the name)
                </p>
              )}
              {f.info && <p className="admin__fb-info">{f.info}</p>}
              <PixelButton variant="outline" onClick={() => void mark(f.id, !f.doneAt)}>
                {f.doneAt ? `Done ${when(f.doneAt)} · reopen` : "Mark done"}
              </PixelButton>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="admin__note">Couldn't load: {error}</p>}
      <div className="admin__row">
        <PixelButton variant="outline" onClick={() => void load()}>
          Refresh
        </PixelButton>
      </div>
    </Window>
  );
}
