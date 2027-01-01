import { useEffect, useState } from "react";
import { BETA, BETA_ENDS_MS } from "../../../shared/beta";
import type { PlayersReport } from "../../../shared/nudges";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { int } from "../../game/format";

// The report cards, in AdminPage.tsx until prompt 392: the player totals on Stats, the network cap on Flags, Early Beta
// on Players, and sharing on Community. Feedback and Discord are in Community.tsx since prompt 394.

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
        Totals and the last 24 hours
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
