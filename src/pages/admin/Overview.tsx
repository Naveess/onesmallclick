import { useEffect, useState, type ReactNode } from "react";
import { HAPPENED_GROUPS, type AdminHome, type AdminUpcoming, type Happened, type HappenedGroup } from "../../../shared/adminHome";
import { probeClock, type AdminState } from "../../../shared/mission";
import type { FlagsView } from "../../../shared/flags";
import type { DayTotals, StatsReport } from "../../../shared/stats";
import { MenuIcon, type MenuIconName } from "../../components/MenuIcon";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { DayBars, ago, int, pct } from "./bits";
import type { FeedbackView } from "./Community";
import { PostLines, RoomButtons, RoomCounts, refusedPost, useDiscordRoom } from "./Discord";
import { flaggedPlayers } from "./FlagsTab";
import type { AdminCounts } from "./Frame";
import { YourLinks } from "./Links";
import { adminHref } from "./pages";

// Prompt 394 (admin A, stage 2): the admin's first page. Today against yesterday, what needs mission control, what's
// coming up, the latest events, where players come from, Discord, and every link. Its numbers load again every 5 minutes
// while it's on screen; what needs you follows the live bar and the menu's counts.

const LOAD_EVERY_MS = 5 * 60_000;
const HOUR = 3_600_000;

interface OverviewProps {
  state: AdminState | null;
  counts: AdminCounts;
  flags: FlagsView | null;
  feedback: FeedbackView | null;
}

export function Overview({ state, counts, flags, feedback }: OverviewProps) {
  const [stats, setStats] = useState<StatsReport | null>(null);
  const [home, setHome] = useState<AdminHome | null>(null);
  const [error, setError] = useState("");
  const [at, setAt] = useState(0);
  const room = useDiscordRoom();
  useEffect(() => {
    let last = 0;
    const load = async () => {
      if (document.hidden || Date.now() - last < LOAD_EVERY_MS - 1000) return;
      last = Date.now();
      try {
        const [s, h] = await Promise.all([adminCall<StatsReport>("stats?range=30"), adminCall<AdminHome>("home")]);
        setStats(s);
        setHome(h);
        setAt(Date.now());
        setError("");
      } catch (err) {
        last = 0;
        setError(err instanceof Error ? err.message : String(err));
      }
    };
    void load();
    const t = window.setInterval(() => void load(), 30_000);
    const seen = () => void load();
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", seen);
    };
  }, []);
  return (
    <>
      <p className="admin__lede">
        {new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(Date.now())}. A day here runs midnight to midnight UTC.
        {at ? ` Numbers from ${clock.format(at)}.` : ""}
      </p>
      {error && (
        <p className="admin__error" role="alert">
          Couldn't load everything: {error}
        </p>
      )}
      <Today days={stats?.days ?? null} state={state} />
      <div className="admin__cols admin__cols--first">
        <div className="admin__col">
          <NeedsYou state={state} counts={counts} flags={flags} feedback={feedback} />
          <Window as="section" className="admin__card" aria-labelledby="ov-days">
            <h2 id="ov-days" className="admin__h2">
              Players each day
            </h2>
            {stats ? <DayBars days={stats.days} pick={(d) => d.active} label="Last 30 days" /> : <p className="admin__note">Loading…</p>}
            <a href={adminHref("stats")}>All stats</a>
          </Window>
          <WhatHappened items={home?.happened ?? null} clockOffsetMs={state?.clockOffsetMs ?? 0} />
        </div>
        <div className="admin__col">
          <ComingUp items={home?.upcoming ?? null} />
          <Sources stats={stats} />
          <Window as="section" className="admin__card" aria-labelledby="ov-discord">
            <h2 id="ov-discord" className="admin__h2">
              Discord
            </h2>
            <RoomCounts room={room} />
            {state && state.discord.recent.length > 0 && <PostLines posts={state.discord.recent.slice(0, 2)} />}
            <RoomButtons />
          </Window>
        </div>
        <div className="admin__col">
          <YourLinks links={home?.links ?? null} />
          <QuickActions />
        </div>
      </div>
    </>
  );
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** Today's totals so far, each with yesterday's whole day under it. */
function Today({ days, state }: { days: DayTotals[] | null; state: AdminState | null }) {
  const today = days?.[days.length - 1];
  const before = days?.[days.length - 2];
  const goal = state?.probe.goal;
  const tile = (pick: (d: DayTotals) => number, label: string, extra?: string) => (
    <div className="stats__big">
      <span className="stats__n num">{today ? int(pick(today)) : "…"}</span>
      <span className="stats__l">{label}</span>
      <span className="stats__l adm__before">{before ? `${int(pick(before))} yesterday` : ""}</span>
      {extra && <span className="stats__l adm__before">{extra}</span>}
    </div>
  );
  return (
    <section className="adm__today" aria-label="Today so far">
      {tile((d) => d.active, "players today")}
      {tile((d) => d.newPlayers, "new players")}
      {tile((d) => d.newAccounts, "new accounts")}
      {tile((d) => d.taps, "taps")}
      {tile((d) => d.km, goal ? `km pushed, goal ${int(goal.targetKm)}` : "km pushed")}
      {tile((d) => d.activeMinutes, "active minutes")}
    </section>
  );
}

interface Need {
  icon: MenuIconName;
  title: string;
  text: ReactNode;
  href: string;
  go: string;
}

const duration = (ms: number) => {
  const min = Math.max(0, Math.round(ms / 60_000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
};
const quote = (s: string) => `"${s.length > 90 ? `${s.slice(0, 88).trimEnd()}…` : s}"`;

function NeedsYou({ state, counts, flags, feedback }: OverviewProps) {
  const p = state?.probe;
  const needs: Need[] = [];
  if (state && p) {
    const now = state.serverNow;
    const left = p.signalDeadline - probeClock(p, now);
    const frozen = !!p.maintenance;
    if (frozen) needs.push({ icon: "probe", title: "The game is frozen", text: "Maintenance mode is on: nobody can play until you switch it off.", href: adminHref("game", "admin-maint"), go: "Open Game" });
    else if (p.safeSince !== null) needs.push({ icon: "dish", title: "The probe is in safe mode", text: "It needs a ping from someone in the crew.", href: "/play", go: "Play" });
    else if (p.pausedSince !== null) needs.push({ icon: "probe", title: "The probe is paused", text: "Nobody has pushed for a while. One tap wakes it.", href: "/play", go: "Play" });
    else if (p.arrivedAt === null && left < 6 * HOUR) needs.push({ icon: "dish", title: `The signal runs out in ${duration(left)}`, text: "Someone has to ping, or the probe drops into safe mode.", href: "/play", go: "Play" });
    const bad = refusedPost(state);
    if (bad) needs.push({ icon: "crew", title: "Discord didn't take the last post", text: `${bad.title}: ${bad.note}`, href: adminHref("community", "admin-discord"), go: "See it" });
  }
  if (counts.flags) {
    const byPlayer = new Map<string, { name: string; n: number; at: number }>();
    for (const f of flags?.open ?? []) {
      if (!f.playerKey) continue;
      const x = byPlayer.get(f.playerKey) ?? { name: f.nameNow ?? f.name ?? "A deleted player", n: 0, at: 0 };
      byPlayer.set(f.playerKey, { ...x, n: x.n + 1, at: Math.max(x.at, f.lastAt) });
    }
    const newest = [...byPlayer.values()].sort((a, b) => b.at - a.at)[0];
    const n = flags && flaggedPlayers(flags) === counts.flags ? flags.open.length : null;
    needs.push({
      icon: "dish",
      title: counts.flags === 1 ? "1 player flagged" : `${counts.flags} players flagged`,
      text: newest ? `${n ? `${n} ${n === 1 ? "flag" : "flags"}. ` : ""}Newest: ${newest.name}, ${ago(newest.at)}.` : "Look at the evidence, then dismiss it or act.",
      href: adminHref("flags"),
      go: "Look",
    });
  }
  const open = feedback?.items.filter((f) => !f.doneAt) ?? [];
  const appeals = open.filter((f) => f.kind === "appeal");
  if (appeals.length)
    needs.push({
      icon: "ballot",
      title: appeals.length === 1 ? "1 appeal waiting" : `${appeals.length} appeals waiting`,
      text: `${appeals[0].appellant?.name ?? "A player"}: ${quote(appeals[0].message)}`,
      href: adminHref("community", "admin-feedback"),
      go: "Answer",
    });
  const others = Math.max(0, (counts.reports ?? 0) - appeals.length);
  if (others) {
    const first = open.find((f) => f.kind !== "appeal");
    needs.push({
      icon: "mail",
      title: others === 1 ? "1 new report" : `${others} new reports`,
      text: first ? quote(first.message) : "Bugs and ideas from players.",
      href: adminHref("community", "admin-feedback"),
      go: "Read",
    });
  }
  if (state && p && !p.maintenance) {
    const votes = p.vote.options.reduce((n, o) => n + o.votes, 0);
    const left = p.vote.closesAt - state.serverNow;
    if (votes < 5 && left > 0 && left < 6 * HOUR)
      needs.push({
        icon: "star",
        title: `The crew vote has ${votes} ${votes === 1 ? "vote" : "votes"}`,
        text: `It closes in ${duration(left)}. Remind people on Discord?`,
        href: adminHref("community", "write-vote"),
        go: "Write it",
      });
  }
  const loading = !state || counts.flags === null || counts.reports === null;
  return (
    <Window as="section" tone={needs.length ? "orange" : "blue"} className="admin__card" aria-labelledby="ov-needs">
      <h2 id="ov-needs" className="admin__h2">
        Needs you
      </h2>
      {needs.length === 0 && <p className="admin__note">{loading ? "Checking…" : "Nothing right now."}</p>}
      {needs.length > 0 && (
        <ul className="adm__needs">
          {needs.map((n) => (
            <li key={n.title}>
              <MenuIcon name={n.icon} />
              <div>
                <p className="adm__need">{n.title}</p>
                <p className="admin__note">{n.text}</p>
              </div>
              <a className="pbtn pbtn--outline" href={n.href}>
                {n.go}
              </a>
            </li>
          ))}
        </ul>
      )}
    </Window>
  );
}

const STEPS_KEY = "osc-admin-steps";
const readSteps = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(STEPS_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

/** Whole days from today to `at`, by this computer's calendar. */
function daysTo(at: number): string {
  const day = (ms: number) => {
    const d = new Date(ms);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  };
  const n = day(at) - day(Date.now());
  return n <= 0 ? (at > Date.now() ? "today" : "now") : n === 1 ? "tomorrow" : `${n} days`;
}

function ComingUp({ items }: { items: AdminUpcoming[] | null }) {
  const [done, setDone] = useState(readSteps);
  const tick = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    try {
      localStorage.setItem(STEPS_KEY, JSON.stringify(next));
    } catch {
      // private mode: the ticks last until the page closes
    }
  };
  return (
    <Window as="section" className="admin__card" aria-labelledby="ov-next">
      <h2 id="ov-next" className="admin__h2">
        Coming up
      </h2>
      {!items && <p className="admin__note">Loading…</p>}
      {items?.length === 0 && <p className="admin__note">No dates set.</p>}
      {items?.map((u) => (
        <div key={u.id} className="adm__date">
          <div className="adm__date-head">
            <div>
              <p className="adm__need">{u.title}</p>
              <p className="adm__small">
                {new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(u.at)}, your time
              </p>
            </div>
            <p className="adm__days">{daysTo(u.at)}</p>
          </div>
          <p className="admin__note">{u.text}</p>
          {u.steps.map((s) => {
            const id = `${u.id}: ${s}`;
            return (
              <label key={id} className="admin__check">
                <input type="checkbox" checked={done.includes(id)} onChange={() => tick(id)} />
                {s}
              </label>
            );
          })}
        </div>
      ))}
      {!!items?.length && <p className="adm__small">Ticks are kept in this browser only.</p>}
    </Window>
  );
}

const SOURCE_NAMES: Record<string, string> = {
  direct: "Direct",
  other: "Other sites",
  crew: "Crew links",
  unknown: "Not known",
  discord: "Discord",
  reddit: "Reddit",
  tiktok: "TikTok",
  x: "X",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
};

function Sources({ stats }: { stats: StatsReport | null }) {
  const rows = stats?.sources.slice(0, 7) ?? [];
  return (
    <Window as="section" className="admin__card" aria-labelledby="ov-src">
      <h2 id="ov-src" className="admin__h2">
        Where new players come from · last 30 days
      </h2>
      {!stats && <p className="admin__note">Loading…</p>}
      {stats && rows.length === 0 && <p className="admin__note">No new players in the last 30 days.</p>}
      {rows.length > 0 && (
        <table className="stats__table adm__sources num">
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">New</th>
              <th scope="col">Signed in</th>
              <th scope="col">Next day</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.source}>
                <th scope="row">{SOURCE_NAMES[s.source] ?? s.source}</th>
                <td>{int(s.newPlayers)}</td>
                <td>{pct(s.signedIn, s.newPlayers)}</td>
                <td>{pct(s.d1.back, s.d1.of)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <a href={adminHref("stats", "stats-src")}>More about this</a>
    </Window>
  );
}

const GROUP_NAMES: Record<HappenedGroup, string> = { players: "Players", mission: "Mission", admin: "Admin" };

function WhatHappened({ items, clockOffsetMs }: { items: Happened[] | null; clockOffsetMs: number }) {
  const [group, setGroup] = useState<HappenedGroup | "all">("all");
  const [more, setMore] = useState(false);
  const real = (h: Happened) => (h.missionClock ? h.at - clockOffsetMs : h.at);
  const list = (items ?? []).filter((h) => group === "all" || h.group === group).sort((a, b) => real(b) - real(a));
  const today = new Date().toDateString();
  return (
    <Window as="section" className="admin__card" aria-labelledby="ov-log">
      <h2 id="ov-log" className="admin__h2">
        What's happened
      </h2>
      <div className="admin__row" role="group" aria-label="Show">
        {(["all", ...HAPPENED_GROUPS] as const).map((g) => (
          <PixelButton key={g} variant={group === g ? "blue" : "outline"} aria-pressed={group === g} onClick={() => setGroup(g)}>
            {g === "all" ? "All" : GROUP_NAMES[g]}
          </PixelButton>
        ))}
      </div>
      {!items && <p className="admin__note">Loading…</p>}
      {items && list.length === 0 && <p className="admin__note">Nothing yet.</p>}
      {list.length > 0 && (
        <ul className="adm__events">
          {list.slice(0, more ? 60 : 10).map((h, i) => {
            const d = new Date(real(h));
            return (
              <li key={i}>
                <time dateTime={d.toISOString()}>{d.toDateString() === today ? clock.format(d) : shortDay.format(d)}</time>
                <span className="adm__what">{h.what}</span>
                <span className="adm__event">
                  {h.player && <a href={adminHref("players", h.player.key)}>{h.player.name}</a>} {h.text}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > 10 && (
        <button type="button" className="admin__link adm__more" onClick={() => setMore(!more)}>
          {more ? "Show fewer" : "Show more"}
        </button>
      )}
    </Window>
  );
}

function QuickActions() {
  const [save, setSave] = useState<"" | "busy" | "done" | "failed">("");
  const take = async () => {
    setSave("busy");
    try {
      await adminCall("game-save", { reason: "by hand" });
      setSave("done");
    } catch {
      setSave("failed");
    }
  };
  return (
    <Window as="section" className="admin__card" aria-labelledby="ov-quick">
      <h2 id="ov-quick" className="admin__h2">
        Quick actions
      </h2>
      <div className="adm__quick">
        <a className="pbtn pbtn--outline" href={adminHref("messages", "admin-announce")}>
          Put a banner up
        </a>
        <a className="pbtn pbtn--outline" href={adminHref("messages", "admin-messages-tab")}>
          Message everyone
        </a>
        <a className="pbtn pbtn--outline" href={adminHref("community", "write")}>
          Write a Discord post
        </a>
        <PixelButton variant="outline" disabled={save === "busy"} onClick={() => void take()}>
          {save === "busy" ? "Taking it…" : "Take a save state"}
        </PixelButton>
        <a className="pbtn pbtn--orange" href={adminHref("game", "admin-maint")}>
          Freeze the game
        </a>
      </div>
      <p className="admin__note" role="status">
        {save === "done" ? "Save state taken. It's on the Save states page." : save === "failed" ? "That didn't work. Try it on the Save states page." : "Each opens where you do it. Only the save state happens straight away."}
      </p>
    </Window>
  );
}
