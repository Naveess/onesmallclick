// Prompt 394 (admin A, stage 2): the admin's Overview and Community.
//   GET /api/admin/home          → AdminHome (the links, the dates coming up, the latest events)
//   GET /api/admin/discord-room  → DiscordRoom (members and who's online, from the invite's public counts)
// Both read only. The numbers on those pages come from worker/stats.ts, and a Discord post goes through worker/announce.ts.

import content from "../content/admin-home.json";
import { HAPPENED_MAX, inviteCode, roomCounts, type AdminHome, type DiscordRoom, type Happened } from "../shared/adminHome";
import { BETA_ENDS_MS } from "../shared/beta";
import { DISCORD_INVITE } from "../shared/community";
import { FEEDBACK_KIND_NAMES, type FeedbackKind } from "../shared/feedback";

const DAY_MS = 86_400_000;
const json = (body: unknown) => Response.json(body, { headers: { "Cache-Control": "no-store" } });

const LOG_NAMES: Record<string, string> = {
  launch: "Launch",
  milestone: "Milestone",
  arrival: "Arrival",
  burn_start: "Landing burn",
  goal: "Crew goal",
  vote_result: "Vote",
  branch_open: "Vote",
  branch_result: "Vote",
  leg_start: "New leg",
  signal_lost: "Signal",
  signal_restored: "Signal",
  close_save: "Signal",
  probe_idle: "Probe",
  probe_woken: "Probe",
};
/** What the admin log's short names mean, where the name alone doesn't say. */
const ADMIN_NAMES: Record<string, string> = {
  distance: "Moved the probe",
  signal: "Set the signal timer",
  clock: "Moved the clock",
  maintenance: "Changed maintenance",
  burn: "Started the burn",
  give: "Gave credits",
  goal: "Set the crew goal",
  reset: "Reset the mission",
  "leg-start": "Moved leg start",
  "close-vote": "Closed the vote",
  "comet-now": "Sent a comet",
  "fix-set": "Fixed a player",
  note: "Wrote a note",
  "mod-warn": "Warned",
  "mod-timeout": "Timed out",
  "mod-hide": "Hid",
  "mod-ban": "Banned",
  "mod-lift": "Lifted",
  "flag-dismiss": "Dismissed a flag",
  "flags-dismiss": "Dismissed flags",
  "flags-reopen": "Reopened flags",
  "flags-scan": "Checked for climbers",
  "sign-in-failed": "Failed sign-in",
  "feedback-done": "Marked a report",
  "discord-test": "Test post",
  "announce-banner": "Banner up",
  "announce-push": "Notification",
  "announce-discord": "Discord post",
  "announce-down": "Banner down",
  "msg-send": "Message sent",
  "msg-withdraw": "Message back",
  "remove-km": "Took km off",
  "remove-km-undo": "Gave km back",
};
/** "discord-test" → "Discord test". */
const words = (action: string) => {
  const s = action.replace(/[-_]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** The latest events of each kind, newest first. Names only, never an email. */
async function happened(env: Env): Promise<Happened[]> {
  const db = env.DB;
  const r = await db.batch<Record<string, unknown>>([
    db.prepare(`SELECT at, kind, title FROM log_entries ORDER BY id DESC LIMIT ?`).bind(HAPPENED_MAX),
    db
      .prepare(
        `SELECT d.created_at AS at, COALESCE(a.name, d.name) AS name, CASE WHEN a.id IS NULL THEN d.id ELSE 'a:' || a.id END AS key, s.source
         FROM (SELECT * FROM devices ORDER BY created_at DESC LIMIT ?) d
         LEFT JOIN accounts a ON a.id = d.account_id LEFT JOIN device_sources s ON s.device_id = d.id`,
      )
      .bind(HAPPENED_MAX),
    db.prepare(`SELECT created_at AS at, name, 'a:' || id AS key, google_sub IS NOT NULL AS google FROM accounts ORDER BY created_at DESC LIMIT ?`).bind(HAPPENED_MAX),
    db.prepare(`SELECT at, kind FROM feedback ORDER BY at DESC LIMIT ?`).bind(HAPPENED_MAX),
    db
      .prepare(
        `SELECT l.at, l.action, l.target AS key, l.reason,
           CASE WHEN l.target LIKE 'a:%' THEN (SELECT name FROM accounts WHERE id = substr(l.target, 3)) ELSE (SELECT name FROM devices WHERE id = l.target) END AS name
         FROM admin_log l WHERE l.action NOT IN ('sign-in', 'game-save') ORDER BY l.at DESC LIMIT ?`,
      )
      .bind(HAPPENED_MAX),
    db
      .prepare(`SELECT at, reason FROM snapshots WHERE kind = 'game' AND reason != 'hourly' AND reason NOT LIKE 'before %' ORDER BY at DESC LIMIT ?`)
      .bind(HAPPENED_MAX),
  ]);
  const n = (v: unknown) => Number(v ?? 0);
  const s = (v: unknown) => String(v ?? "");
  const out: Happened[] = [];
  for (const x of r[0].results) out.push({ at: n(x.at), missionClock: true, group: "mission", what: LOG_NAMES[s(x.kind)] ?? words(s(x.kind)), text: s(x.title) });
  for (const x of r[1].results) {
    const from = x.source && x.source !== "direct" ? (x.source === "crew" ? "came through a crew link" : x.source === "other" ? "came from another site" : `came from ${s(x.source)}`) : "came straight here";
    out.push({ at: n(x.at), group: "players", what: "New player", text: from, player: { key: s(x.key), name: s(x.name) } });
  }
  for (const x of r[2].results)
    out.push({ at: n(x.at), group: "players", what: "New account", text: x.google ? "signed in with Google" : "signed in by email", player: { key: s(x.key), name: s(x.name) } });
  for (const x of r[3].results) out.push({ at: n(x.at), group: "players", what: "Report", text: FEEDBACK_KIND_NAMES[x.kind as FeedbackKind] ?? "Other" });
  for (const x of r[4].results)
    out.push({
      at: n(x.at),
      group: "admin",
      what: ADMIN_NAMES[s(x.action)] ?? words(s(x.action)),
      text: s(x.reason).slice(0, 120) || "from the admin panel",
      ...(x.key && x.name ? { player: { key: s(x.key), name: s(x.name) } } : {}),
    });
  for (const x of r[5].results) out.push({ at: n(x.at), group: "admin", what: "Save state", text: s(x.reason) });
  return out.sort((a, b) => b.at - a.at);
}

const ROOM_FRESH_MS = 5 * 60_000;
const ROOM_KEY = "https://discord-room.invalid/v1";

/** Discord's own counts, asked at most every 5 minutes from each data centre. If it doesn't answer: the last ones, with their time. */
async function discordRoom(): Promise<DiscordRoom> {
  const cache = caches.default;
  const kept = await cache.match(ROOM_KEY).catch(() => undefined);
  const last = kept ? ((await kept.json().catch(() => null)) as DiscordRoom | null) : null;
  if (last?.at && Date.now() - last.at < ROOM_FRESH_MS) return last;
  const code = inviteCode(DISCORD_INVITE);
  try {
    if (!code) throw new Error("no invite code");
    const res = await fetch(`https://discord.com/api/v10/invites/${code}?with_counts=true`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const counts = roomCounts(await res.json());
    if (!counts) throw new Error("no counts in the answer");
    const room: DiscordRoom = { ...counts, at: Date.now() };
    await cache.put(ROOM_KEY, Response.json(room, { headers: { "Cache-Control": "public, max-age=604800" } })).catch(() => {});
    return room;
  } catch (err) {
    console.warn(JSON.stringify({ event: "discord-room-failed", error: String(err).slice(0, 160) }));
    return last ?? { members: null, online: null, at: null };
  }
}

/** The two routes, or null for anything else. Any signed-in admin. */
export async function adminHomePanel(request: Request, env: Env, action: string): Promise<Response | null> {
  if (request.method !== "GET") return null;
  if (action === "discord-room") return json(await discordRoom());
  if (action !== "home") return null;
  const now = Date.now();
  const home: AdminHome = {
    links: content.links,
    runbook: content.runbook,
    backups: content.backups,
    upcoming: content.upcoming
      .map((u) => ({ ...u, at: u.at === "launch" ? BETA_ENDS_MS : Date.parse(u.at) }))
      .filter((u) => u.at > now - DAY_MS)
      .sort((a, b) => a.at - b.at),
    happened: await happened(env),
  };
  return json(home);
}
