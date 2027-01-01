// The OneSmallClick Worker. Static files (the React app, sprites, fonts) are served
// before this runs; only /api/* reaches it, plus from phase S1 the crew links and content pages
// that get link previews (see run_worker_first in wrangler.jsonc).
//
//   GET  /api/health          { ok: true }
//   GET  /api/session         sets the signed device cookie if needed; returns SessionInfo (name, crew number, account)
//                             (phase A3a: ?src=&ref=&kind=&app=1, where the browser first came from, noted once)
//   /api/auth/*               sign-in, names, country, sign-out, delete account (worker/auth.ts)
//   GET  /api/probe           WebSocket to the shared Probe (needs the device cookie)
//   POST /api/ping            { token } (Turnstile) → today's Ping for this device (or account, signed in)
//   POST /api/vote            { token, round, option } (Turnstile) → this device's (or account's) vote in today's round
//   GET  /api/log             ?before=<id> → the current mission's log, newest first (30 at a time)
//   GET  /api/news            phase H3: the news ticker's real events from the last 24 hours (edge-cached 60 s)
//   GET  /api/leaderboard     ?board=players|countries → today's top km and your row (worker/boards.ts)
//   GET  /api/credits         ?mission=<id> → the mission credits for an arrived leg (phase 8c)
//   GET  /api/tour            the legs flown so far and which you helped on (E1, the campaign map)
//   GET  /api/profile         this browser's player: name, country, total km, pings in the last 30 days
//   GET, POST /api/cosmetics  what you own and have on; put one on (E4b part 2c, worker/cosmetics.ts)
//   POST /api/report          { message, stack, component, path } → a crash in the app, written to the Workers Logs (phase 9a)
//   POST /api/feedback        { token, kind, message, contact, page, info } (Turnstile) → "Report a bug or idea" (phase Q1a, worker/feedback.ts)
//   POST /api/moderation/ack  { id } → the player tapped OK on a warning (phase A2a, worker/moderation.ts)
//   GET  /api/inbox, POST /api/inbox/read, POST /api/inbox/collect → messages from mission control (phase A2b-1, worker/messages.ts)
//   /api/push/*, POST /api/notice   opt-in notifications: subscribe, switches, test, and what to show (phase Q1b-2, worker/push.ts)
//   GET  /api/crew-link, POST /api/share, GET /api/crew/<code>   crew links and share counts (phase S1, worker/share.ts)
//   GET  /api/crew-card       the home's Bring your crew card: your code, recruits and their km (phase G2)
//   GET  /                    the landing page, or /play for anyone who has played (phase L1, worker/landing.ts)
//   GET  /api/landing         the landing page's live numbers, cached 60 s (phase L1)
//   GET  /c/<code>            the game with that crew link's link preview (phase S1; run_worker_first in wrangler.jsonc)
//   GET  /milestones/*, /destinations/*, /how-to-play, /tour, /faq, /about   content pages with absolute preview links (phase S1)
//   GET  /journal, /journal/<day or post>, /journal/sitemap.xml   the mission journal, live from D1 (AD1c, worker/journal.ts)
//   GET  /api/admin/state       } /admin's test controls, behind
//   POST /api/admin/distance    }   Authorization: Bearer <ADMIN_KEY>
//   POST /api/admin/clock       }
//   POST /api/admin/leg-start   }   (E4b: the current leg launched { days } ago, for testing medals)
//   POST /api/admin/burn        }   (E4b part 2b: start the landing burn now { minutes, target })
//   POST /api/admin/goal        }   (phase Q1a: today's crew goal target { km })
//   POST /api/admin/discord-test }  (phase Q1b-1: queue a test post for the Discord channel)
//   POST /api/admin/signal      }
//   POST /api/admin/clear-ping  }   (lets the admin's own device ping again today)
//   POST /api/admin/give        }   (gives the admin's own device km: credits and prestige progress)
//   POST /api/admin/taps-today  }   (phase F1a: sets the admin's own credited taps today { n }, to test the daily taper)
//   POST /api/admin/comet-now   }   (phase H3: a lucky comet for the admin's own open tab now)
//   POST /api/admin/crew-rewards-now } (phase S3: decide the crew rewards now, as the hourly cron does)
//   POST /api/admin/crew-age    }   (phase S3, checks: a recruit's arrival and play days { device, days } earlier)
//   GET  /api/admin/news        }   (phase H3: the ticker's items, uncached)
//   POST /api/admin/close-vote  }   (closes today's vote now; its effect applies)
//   POST /api/admin/clear-vote  }   (lets the admin's own device vote again)
//   POST /api/admin/reset       }   (Reset mission (keep players): decision 6, the launch reset)
//   POST /api/admin/launch-wipe }   (phase B2: the launch wipe, { confirm: "WIPE EVERYTHING" }; back up D1 first)
//   GET  /api/admin/networks    }   (phase 9a: today's busiest networks against the per-network cap)
//   GET  /api/admin/shares      }   (phase S1: shares and crew-link visits, last 7 days)
//   GET  /api/admin/beta        }   (prompts 82-83: the accounts with the Early Beta badge)
//   GET  /api/admin/players     }   (phase G1: the Players card, counts only)
//   GET  /api/admin/feedback    }   (phase Q1a: bug reports and ideas)
//   POST /api/admin/feedback-done } (phase Q1a: { id, done } marks one done)

import { crewRewardsTick, notePlayerNet, prunePlayerNets } from "./crewRewards";
import { cosmeticsRoute } from "./cosmetics";
import { feedbackReport, markFeedback, sendFeedback } from "./feedback";
import { pushRoute } from "./push";
import { dailySaveStates, gameSaveNow } from "./savestates";
import { GAME_CONTROLS, gameSaveBefore } from "./gamesaves";
import { adminLog, adminPanel, adminWho } from "./admin";
import { dailyStats, noteSource } from "./stats";
import type { SessionInfo } from "../shared/account";
import { LAST_SEEN_EVERY_MS, type PingResult } from "../shared/mission";
import type { VoteResult } from "../shared/votes";
import type { LogStats } from "../shared/log";
import { accountInfo, auth, readSession, renewSession } from "./auth";
import { emailReady } from "./email";
import { unsubscribeRoute } from "./crewEmails";
import { LAUNCH_WIPE_PHRASE } from "../shared/beta";
import { BURN_TARGET_KM } from "../shared/burn";
import { betaReport, credits, leaderboard, playersReport, profile, tour } from "./boards";
import { capCheck, capCount, capReport } from "./caps";
import { deviceCookie, readDevice } from "./device";
import { contentPage, countShare, crewCard, crewInfo, crewLink, crewPage, shareReport } from "./share";
import { HIDDEN_ACCOUNTS, ackWarning, heldNow, pruneModeration, standingFor } from "./moderation";
import { inboxRoute, pruneMessages, unreadCount } from "./messages";
import { pruneAnnouncements } from "./announce";
import { sendDigest } from "./digest";
import { home as landingHome, landingApi } from "./landing";
import { notFoundPage, pageOr404 } from "./notfound";
import { journalRoute } from "./journal";
import { buildNews, newsRoute } from "./news";
import { checkFastClimbers, ensureDevice, guestName, noteTurnstileFail, pendingDevice, pruneFlags, reportName } from "./flags";

export { Probe } from "./probe";

const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200, headers: HeadersInit = {}, cookies: string[] = []) {
  const res = Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
  for (const c of cookies) res.headers.append("Set-Cookie", c);
  return res;
}

function probe(env: Env) {
  return env.PROBE.get(env.PROBE.idFromName("mission"));
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Prompt 148: pages on the old workers.dev address and on www go to onesmallclick.io (SITE_URL). The API is left
    // alone, so a tab still open on the old address keeps working until it reloads (a 301 would turn its POSTs into GETs).
    const home = new URL(env.SITE_URL);
    if (
      url.host !== home.host &&
      (url.hostname.endsWith(".workers.dev") || url.hostname === `www.${home.hostname}`) &&
      !path.startsWith("/api/") &&
      (request.method === "GET" || request.method === "HEAD")
    ) {
      return Response.redirect(`${home.origin}${path}${url.search}`, 301);
    }

    // Phase S1: pages the Worker sees first, for their link previews (run_worker_first in wrangler.jsonc).
    // Phase L1: / is the landing page for new visitors; the game is at /play.
    if (path === "/" && (request.method === "GET" || request.method === "HEAD")) return landingHome(request, env, url);
    if (path === "/landing" || path === "/landing.html") return Response.redirect(`${url.origin}/`, 301);
    if (path === "/api/landing" && request.method === "GET") return landingApi(env, url, () => probe(env).landingStats());
    if (path.startsWith("/c/") && request.method === "GET") return crewPage(request, env, url);
    // AD1c (prompt 312): the mission journal, made live from D1 (worker/journal.ts); its page shell is never served.
    if (path === "/journal" || path === "/journal/" || path.startsWith("/journal/") || path.startsWith("/_journal")) {
      const page = path.startsWith("/_journal") ? null : await journalRoute(request, env, url, ctx);
      return page ?? notFoundPage(request, env);
    }
    // AD1a: a missing milestone or destination gets the 404 page (worker/notfound.ts) instead of the game.
    if (/^\/(milestones|destinations)\/|^\/(how-to-play|tour|faq|about)\/?$/.test(path)) {
      const missing = await pageOr404(request, env, path, await env.ASSETS.fetch(request));
      return missing.status === 404 ? missing : contentPage(request, env, url);
    }

    if (path === "/api/health") return json({ ok: true });
    if (path === "/api/session" && request.method === "GET") return session(request, env);
    if (path === "/api/probe") return connect(request, env, url);
    if (path === "/api/ping" && request.method === "POST") return ping(request, env);
    if (path === "/api/vote" && request.method === "POST") return vote(request, env);
    if (path === "/api/log" && request.method === "GET") return missionLog(env, url);
    if (path === "/api/news" && request.method === "GET") return newsRoute(request, env, ctx); // phase H3: the ticker
    if (path === "/api/leaderboard" && request.method === "GET") return leaderboard(request, env, url, await probe(env).boardDay());
    if (path === "/api/credits" && request.method === "GET") return credits(env, url);
    if (path === "/api/tour" && request.method === "GET") return tour(request, env);
    if (path === "/api/cosmetics") return cosmeticsRoute(request, env); // E4b part 2c
    if (path === "/api/profile" && request.method === "GET") return profile(request, env, await probe(env).boardDay());
    if (path === "/api/report" && request.method === "POST") return crashReport(request, url);
    if (path === "/api/feedback" && request.method === "POST") return sendFeedback(request, env, turnstileOk);
    if (path === "/api/moderation/ack" && request.method === "POST") return ackWarning(request, env);
    if (path === "/api/name-report" && request.method === "POST") return reportName(request, env); // phase A2c
    if (path === "/api/inbox" || path.startsWith("/api/inbox/")) return inboxRoute(request, env, path.slice("/api/inbox".length).replace(/^\//, ""));
    if (path === "/api/notice" && request.method === "POST") return pushRoute(request, env, "notice");
    if (path.startsWith("/api/push/")) return pushRoute(request, env, path.slice("/api/push/".length));
    if (path === "/api/crew-link" && request.method === "GET") return crewLink(request, env);
    if (path === "/api/crew-card" && request.method === "GET") return crewCard(request, env); // phase G2
    if (path === "/api/share" && request.method === "POST") return countShare(request, env);
    if (path.startsWith("/api/crew/") && request.method === "GET") return crewInfo(request, env, path.slice("/api/crew/".length), url);
    if (path.startsWith("/api/auth/")) return auth(request, env, path.slice("/api/auth/".length), url);
    if (path === "/api/email/unsubscribe") return unsubscribeRoute(request, env, url); // phase 8d: one click, no sign-in
    if (path.startsWith("/api/admin/")) return admin(request, env, path.slice("/api/admin/".length));

    // Prompt 148: every other page reaches the Worker now (run_worker_first "/*"); the static files answer it,
    // with the single-page app's index.html for the game's screens; AD1a: any other unknown path gets a real 404.
    if (!path.startsWith("/api/")) return pageOr404(request, env, path, await env.ASSETS.fetch(request));
    return json({ error: "Not found" }, 404);
  },

  // The save states' crons (wrangler.jsonc triggers.crons). 00:05 UTC: everyone who played yesterday, one file (A1b-2),
  // and the game's daily one (A1c-1). Every hour: the game's hourly one (A1c-1, kept 7 days).
  async scheduled(controller, env, ctx) {
    if (controller.cron === "0 * * * *") {
      ctx.waitUntil(gameSaveNow(env, "hourly", "hourly", null).catch((err) => console.error("hourly game save state failed", err)));
      ctx.waitUntil(checkFastClimbers(env).catch((err) => console.error("fast-climb check failed", err))); // phase A2c
      ctx.waitUntil(crewRewardsTick(env).then((r) => console.log("crew rewards", JSON.stringify(r))).catch((err) => console.error("crew rewards failed", err))); // phase S3
      return;
    }
    ctx.waitUntil(
      dailySaveStates(env)
        .then((r) => console.log("daily save state", JSON.stringify(r)))
        .catch((err) => console.error("daily save state failed", err)),
    );
    ctx.waitUntil(gameSaveNow(env, "daily", "daily", null).catch((err) => console.error("daily game save state failed", err)));
    ctx.waitUntil(pruneModeration(env).catch((err) => console.error("moderation prune failed", err))); // phase A2a: kept 1 year
    ctx.waitUntil(pruneMessages(env).catch((err) => console.error("messages prune failed", err))); // phase A2b-1: kept 90 days
    ctx.waitUntil(pruneFlags(env).catch((err) => console.error("flags prune failed", err))); // phase A2c: a year; counts 7 days
    ctx.waitUntil(prunePlayerNets(env).catch((err) => console.error("player nets prune failed", err))); // phase S3: 21 days
    ctx.waitUntil(pruneAnnouncements(env).catch((err) => console.error("announcements prune failed", err))); // phase A2b-2: kept 90 days
    ctx.waitUntil(dailyStats(env).then((r) => console.log("daily stats", JSON.stringify(r))).catch((err) => console.error("daily stats failed", err))); // phase A3a
    ctx.waitUntil(sendDigest(env).then((r) => console.log("feedback digest", JSON.stringify(r.ok ? { sent: r.sent, counts: r.counts } : r))).catch((err) => console.error("feedback digest failed", err))); // phase O1: only when something is new
  },
} satisfies ExportedHandler<Env>;

/**
 * Makes sure this browser has a device id, and says who it is: the device's name and crew number, and the signed-in
 * account (renewing an old session as it goes). Phase F1b (decision 58): a page load alone doesn't make a player, so a
 * new browser gets its cookie and a name here, but its devices row (and its crew number) only at its first THRUST,
 * Ping, vote or sign-in. Until then the name comes from the device id (guestName), so it doesn't change, and crew is 0.
 */
async function session(request: Request, env: Env): Promise<Response> {
  if (!env.DEVICE_SECRET) return json({ error: "DEVICE_SECRET is not set" }, 503);
  const now = Date.now();
  const cookies: string[] = [];

  let id = await readDevice(request, env.DEVICE_SECRET);
  let row = id
    ? await env.DB.prepare(`SELECT rowid AS crew, name FROM devices WHERE id = ?`).bind(id).first<{ crew: number; name: string }>()
    : null;
  if (id && row) {
    // At most hourly: an unchanged row isn't a row written (storage is billed by those).
    await env.DB.prepare(`UPDATE devices SET last_seen = ? WHERE id = ? AND last_seen < ?`).bind(now, id, now - LAST_SEEN_EVERY_MS).run();
  } else {
    // A new browser (or a valid cookie whose row was wiped, or that never tapped): no row until it plays.
    if (!id) {
      id = crypto.randomUUID();
      cookies.push(await deviceCookie(id, env.DEVICE_SECRET));
    }
    row = { crew: 0, name: await guestName(env, id) };
  }

  // Phase A3a: where this browser came from (first touch) and whether it runs as the installed app, until stored.
  await noteSource(env, id, new URL(request.url), now).catch((err) => console.error("source not noted", err));

  const signedIn = await readSession(request, env);
  await notePlayerNet(env, request, id, signedIn?.account.id ?? null); // phase S3: only players in a crew reward
  if (signedIn) {
    const renewed = await renewSession(request, env, signedIn);
    if (renewed) cookies.push(renewed);
  }
  const body: SessionInfo = {
    name: signedIn?.account.name ?? row.name,
    crew: row.crew,
    account: signedIn ? accountInfo(signedIn.account) : null,
    emailSignIn: emailReady(env) || env.DEV_SIGN_IN_LINKS === "1",
    standing: (await standingFor(env, request, id, signedIn?.account.id ?? null)).standing,
    inbox: await unreadCount(env, id, signedIn?.account.id ?? null),
  };
  return json(body, 200, {}, cookies);
}

/** Hands the WebSocket to the Probe, with the device id from the signed cookie. */
async function connect(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.headers.get("Upgrade") !== "websocket") return json({ error: "Expected a WebSocket" }, 426);
  // Only our own pages may open the socket.
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== url.host) return json({ error: "Wrong origin" }, 403);
  if (!env.DEVICE_SECRET) return json({ error: "DEVICE_SECRET is not set" }, 503);

  const id = await readDevice(request, env.DEVICE_SECRET);
  if (!id) return json({ error: "No device; call /api/session first" }, 401);

  const headers = new Headers(request.headers);
  headers.set("X-Device-Id", id);
  // Signed in: the probe keeps this player's progress, pings and votes under the account.
  const signedIn = await readSession(request, env);
  headers.delete("X-Account-Id");
  if (signedIn) headers.set("X-Account-Id", signedIn.account.id);
  // Phase A2a: timed out or banned → the Probe credits nothing until then; and when the last hold ended.
  headers.delete("X-Hold-Until");
  headers.delete("X-Hold-Ended");
  const { standing, ended } = await standingFor(env, request, id, signedIn?.account.id ?? null);
  if (standing.hold) headers.set("X-Hold-Until", String(standing.hold.until ?? Number.MAX_SAFE_INTEGER));
  if (ended) headers.set("X-Hold-Ended", String(ended));
  // The player's time zone from Cloudflare's location, for the Night Shift badge (never from the browser).
  headers.delete("X-Timezone");
  const tz = (request.cf as IncomingRequestCfProperties | undefined)?.timezone;
  if (tz) headers.set("X-Timezone", tz);
  // Phase F1b: a guest with no row yet; the Probe writes it at the first credited tap (decision 58).
  headers.delete("X-Pending-Device");
  const pending = signedIn ? null : await pendingDevice(request, env, id);
  if (pending) headers.set("X-Pending-Device", JSON.stringify(pending));
  return probe(env).fetch(new Request(request.url, { headers }));
}

/** Checks the invisible Turnstile token with Cloudflare. */
async function turnstileOk(token: string, request: Request, env: Env, action: "ping" | "vote" | "feedback"): Promise<boolean> {
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", token);
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.append("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const out = (await res.json()) as { success?: boolean; action?: string };
    const ok = out.success === true && (!out.action || out.action === action);
    if (!ok) await noteTurnstileFail(request, env); // phase A2c: 5 in a day raise a flag
    return ok;
  } catch (err) {
    console.error("turnstile check failed", err);
    return false;
  }
}

/** Today's Ping for this device: bot check, then the Probe decides (once a day, first one wins). */
async function ping(request: Request, env: Env): Promise<Response> {
  const fail = (reason: Extract<PingResult, { ok: false }>["reason"], status: number) =>
    json({ ok: false, reason } satisfies PingResult, status);
  if (!env.DEVICE_SECRET || !env.TURNSTILE_SECRET) return fail("unavailable", 503);
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return fail("no-device", 403);

  const id = await readDevice(request, env.DEVICE_SECRET);
  if (!id) return fail("no-device", 401);
  const body = (await request.json().catch(() => ({}))) as { token?: unknown };
  const signedIn = await readSession(request, env);
  // Phase A2a: timed out or banned players can't ping.
  if (await heldNow(env, request, id, signedIn?.account.id ?? null)) return fail("paused", 403);
  // The per-network daily cap (phase 9a), before the bot check so a capped network doesn't cost a Turnstile call.
  const ticket = await capCheck(request, env, "ping");
  if (!ticket) return fail("busy-network", 429);
  if (typeof body.token !== "string" || body.token.length > 4096 || !(await turnstileOk(body.token, request, env, "ping"))) {
    return fail("bot-check", 403);
  }
  if (!signedIn) await ensureDevice(request, env, id); // phase F1b: a first Ping makes a guest a player
  const row = signedIn ? null : await env.DB.prepare(`SELECT name FROM devices WHERE id = ?`).bind(id).first<{ name: string }>();
  const name = signedIn?.account.name ?? row?.name ?? "a crew member";
  const result = await probe(env).ping(id, signedIn?.account.id ?? null, name);
  if (result.ok) await capCount(env, ticket);
  return json(result);
}

/** Today's vote for this device: bot check, then the Probe decides (once per round, while it's open). */
async function vote(request: Request, env: Env): Promise<Response> {
  const fail = (reason: Extract<VoteResult, { ok: false }>["reason"], status: number) =>
    json({ ok: false, reason } satisfies VoteResult, status);
  if (!env.DEVICE_SECRET || !env.TURNSTILE_SECRET) return fail("unavailable", 503);
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return fail("no-device", 403);

  const id = await readDevice(request, env.DEVICE_SECRET);
  if (!id) return fail("no-device", 401);
  const body = (await request.json().catch(() => ({}))) as { token?: unknown; round?: unknown; option?: unknown };
  if (typeof body.round !== "string" || body.round.length > 20 || !Number.isInteger(body.option)) return fail("closed", 400);
  const signedIn = await readSession(request, env);
  // Phase A2a: timed out or banned players can't vote.
  if (await heldNow(env, request, id, signedIn?.account.id ?? null)) return fail("paused", 403);
  const ticket = await capCheck(request, env, "vote");
  if (!ticket) return fail("busy-network", 429);
  if (typeof body.token !== "string" || body.token.length > 4096 || !(await turnstileOk(body.token, request, env, "vote"))) {
    return fail("bot-check", 403);
  }
  if (!signedIn) await ensureDevice(request, env, id); // phase F1b: a first vote makes a guest a player
  const result = await probe(env).castVote(id, signedIn?.account.id ?? null, body.round, body.option as number);
  if (result.ok) await capCount(env, ticket);
  return json(result);
}

/** A crash in the app (src/components/CrashScreen.tsx), logged for Workers Logs. Size-capped; nothing is stored. */
async function crashReport(request: Request, url: URL): Promise<Response> {
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== url.host) return new Response(null, { status: 403 });
  const text = (await request.text()).slice(0, 4000);
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    // keep it empty
  }
  const field = (k: string, n: number) => (typeof body[k] === "string" ? (body[k] as string).slice(0, n) : "");
  console.error(
    JSON.stringify({
      event: "app-crash",
      message: field("message", 300),
      path: field("path", 200),
      stack: field("stack", 1200),
      component: field("component", 600),
      ua: (request.headers.get("User-Agent") ?? "").slice(0, 200),
    }),
  );
  return new Response(null, { status: 204 });
}

const LOG_PAGE = 30;

/** The current mission's log, newest first. Public: everything in it is shared anyway. */
async function missionLog(env: Env, url: URL): Promise<Response> {
  const before = Number(url.searchParams.get("before"));
  const cursor = Number.isInteger(before) && before > 0 ? before : Number.MAX_SAFE_INTEGER;
  // The whole tour since the launch reset (phase 8c): every leg from the latest Earth → Mars start.
  // Each entry's day counts from its own leg's start, as the log shows it.
  const rows = await env.DB.prepare(
    `SELECT l.id, l.at, l.kind, l.title, l.body, l.data, m.started_at FROM log_entries l
     LEFT JOIN missions m ON m.id = l.mission_id
     WHERE l.mission_id >= (SELECT MAX(id) FROM missions WHERE stop IS NULL OR stop = 'mars') AND l.id < ?
     ORDER BY l.id DESC LIMIT ?`,
  )
    .bind(cursor, LOG_PAGE + 1)
    .all<{ id: number; at: number; kind: string; title: string; body: string; data: string | null; started_at: number | null }>();
  const list = rows.results.slice(0, LOG_PAGE).map((r) => {
    let data: unknown = null;
    try {
      data = r.data ? JSON.parse(r.data) : null;
    } catch {
      // keep null
    }
    const day = r.started_at === null ? null : Math.floor((r.at - r.started_at) / 86_400_000) + 1;
    if (data && typeof data === "object") {
      // Ids kept for the ticker's name rule (worker/news.ts); no page needs them.
      delete (data as Record<string, unknown>).device;
      delete (data as Record<string, unknown>).account;
    }
    return { id: r.id, at: r.at, day, kind: r.kind, title: r.title, body: r.body, data };
  });
  return json({
    entries: list,
    more: rows.results.length > LOG_PAGE,
    ...(cursor === Number.MAX_SAFE_INTEGER && {
      stats: await logStats(env).catch((err) => (console.error("log stats failed", err), null)), // the log itself still shows
    }),
  });
}

/** The log page's crew stats (prompt 344): counts over the whole tour, and who woke the probe most
 * (signed-in crew by their name now; never anyone hidden or banned). */
async function logStats(env: Env): Promise<LogStats> {
  const tour = `mission_id >= (SELECT MAX(id) FROM missions WHERE stop IS NULL OR stop = 'mars')`;
  const [counts, wakers] = await env.DB.batch([
    env.DB.prepare(
      `SELECT COUNT(CASE WHEN kind = 'vote_result' AND CASE WHEN json_valid(data) THEN json_extract(data, '$.total') END > 0 THEN 1 END) AS votes,
              COUNT(CASE WHEN kind = 'goal' THEN 1 END) AS goals,
              COUNT(CASE WHEN kind = 'milestone' THEN 1 END) AS milestones,
              COUNT(CASE WHEN kind = 'probe_woken' THEN 1 END) AS woken
       FROM log_entries WHERE ${tour}`,
    ),
    env.DB.prepare(
      `SELECT a.name AS name, COUNT(*) AS n FROM log_entries l
       JOIN devices d ON d.id = CASE WHEN json_valid(l.data) THEN json_extract(l.data, '$.device') END JOIN accounts a ON a.id = d.account_id
       WHERE l.kind = 'probe_woken' AND l.${tour} AND a.id NOT IN (${HIDDEN_ACCOUNTS})
       GROUP BY a.id ORDER BY n DESC, MAX(l.id) DESC LIMIT 3`,
    ).bind(Date.now()),
  ]);
  return { ...(counts.results[0] as Omit<LogStats, "wakers">), wakers: wakers.results as LogStats["wakers"] };
}

async function admin(request: Request, env: Env, action: string): Promise<Response> {
  if (!env.ADMIN_KEY) return json({ error: "ADMIN_KEY is not set" }, 503);
  // Phase A1a: an admin session (Google on the allowlist plus the key; worker/admin.ts). Locally the key alone too.
  if (request.method !== "GET") {
    const origin = request.headers.get("Origin");
    if (origin && new URL(origin).host !== new URL(request.url).host) return json({ error: "Wrong origin" }, 403);
  }
  const who = await adminWho(request, env);
  const panel = await adminPanel(request, env, action, who);
  if (panel) return panel;
  if (!who) return json({ error: "sign-in" }, 401);
  // Every test control that changes something is logged (who, what, with what).
  if (request.method === "POST") {
    const detail = await request
      .clone()
      .json()
      .catch(() => null);
    await adminLog(env, who.email, action, null, null, detail);
    // Phase A1c-1: a game save state before anything that changes the game.
    if (GAME_CONTROLS.has(action)) await gameSaveBefore(env, action, who.email);
  }

  const stub = probe(env);
  if (action === "state" && request.method === "GET") return json(await stub.adminState());
  if (action === "networks" && request.method === "GET") return json(await capReport(env));
  if (action === "shares" && request.method === "GET") return json(await shareReport(env));
  if (action === "beta" && request.method === "GET") return json(await betaReport(env));
  if (action === "players" && request.method === "GET") return json(await playersReport(env));
  if (action === "feedback" && request.method === "GET") return json(await feedbackReport(env));
  // Phase H3: the news ticker's items, built now (not the edge's cached copy), for checks.
  if (action === "news" && request.method === "GET") return json(await buildNews(env));
  if (request.method !== "POST") return json({ error: "Not found" }, 404);

  const body = (await request.json().catch(() => ({}))) as { km?: unknown; hours?: unknown; n?: unknown };
  if (action === "distance") {
    const km = Number(body.km);
    if (!Number.isFinite(km) || km < 0) return json({ error: "km must be a number, 0 or more" }, 400);
    return json(await stub.adminSetDistance(km));
  }
  if (action === "burn") {
    const b = body as { minutes?: unknown; target?: unknown };
    const minutes = b.minutes === undefined ? 60 : Number(b.minutes);
    const target = b.target === undefined ? BURN_TARGET_KM : Number(b.target);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 60) return json({ error: "minutes must be between 1 and 60" }, 400);
    if (!Number.isFinite(target) || target < 1 || target > 1e9) return json({ error: "target must be between 1 and 1,000,000,000 km" }, 400);
    return json(await stub.adminStartBurn(minutes, target));
  }
  if (action === "feedback-done") {
    const b = body as { id?: unknown; done?: unknown };
    if (!Number.isInteger(b.id)) return json({ error: "id must be a whole number" }, 400);
    return json(await markFeedback(env, b.id as number, b.done !== false));
  }
  if (action === "discord-test") return json(await stub.adminDiscordTest());
  if (action === "goal") {
    const km = Number((body as { km?: unknown }).km);
    if (!Number.isFinite(km) || km < 1 || km > 1e12) return json({ error: "km must be between 1 and 1,000,000,000,000" }, 400);
    return json(await stub.adminSetGoal(Math.round(km)));
  }
  // Phase S3, local checks: run the hourly crew rewards now, and age a recruit's arrival and play days by { days }.
  if (action === "crew-rewards-now") return json(await crewRewardsTick(env));
  if (action === "crew-age") {
    const b = body as { device?: unknown; days?: unknown };
    const days = Number(b.days);
    if (env.DEV_SIGN_IN_LINKS !== "1") return json({ error: "Local only" }, 403); // it rewrites a player's history
    if (typeof b.device !== "string" || !Number.isInteger(days) || days < 1 || days > 30) return json({ error: "device and days 1-30" }, 400);
    const ms = days * 86_400_000;
    await stub.flushNow();
    await env.DB.batch([
      env.DB.prepare(`UPDATE recruits SET arrived_at = arrived_at - ? WHERE device_id = ?`).bind(ms, b.device),
      env.DB.prepare(`UPDATE daily_km SET day = date(day, ?) WHERE device_id = ?`).bind(`-${days} days`, b.device),
    ]);
    return json({ ok: true });
  }
  if (action === "leg-start") {
    const days = Number((body as { days?: unknown }).days);
    if (!Number.isFinite(days) || days < 0 || days > 400) return json({ error: "days must be between 0 and 400" }, 400);
    return json(await stub.adminSetLegStart(days));
  }
  if (action === "clock") {
    const hours = Number(body.hours);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24 * 366) {
      return json({ error: "hours must be between 0 and 8784" }, 400);
    }
    return json(await stub.adminMoveClock(hours));
  }
  if (action === "signal") {
    const seconds = Number((body as { seconds?: unknown }).seconds);
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 30 * 86_400) {
      return json({ error: "seconds must be between 0 and 2592000" }, 400);
    }
    return json(await stub.adminSetSignal(seconds));
  }
  // These act on the admin's own browser: its device, or its account when signed in.
  const mine = async () => {
    const id = env.DEVICE_SECRET ? await readDevice(request, env.DEVICE_SECRET) : null;
    const signedIn = id ? await readSession(request, env) : null;
    return id ? { id, accountId: signedIn?.account.id ?? null } : null;
  };
  const noDevice = () => json({ error: "This browser has no device yet; open the game first" }, 400);
  if (action === "clear-ping") {
    const me = await mine();
    if (!me) return noDevice();
    return json(await stub.adminClearPing(me.id, me.accountId));
  }
  if (action === "give") {
    const me = await mine();
    if (!me) return noDevice();
    const km = Number(body.km);
    if (!Number.isFinite(km) || km <= 0 || km > 1e12) return json({ error: "km must be between 0 and 1,000,000,000,000" }, 400);
    return json(await stub.adminGive(me.id, me.accountId, km));
  }
  // Phase F1a test control: set the admin's own credited taps today, to try each step of the daily taper
  // without tapping thousands of times (scripts/check-fairplay.mjs). In memory only, until the next UTC day.
  if (action === "taps-today") {
    const me = await mine();
    if (!me) return noDevice();
    const n = Number(body.n);
    if (!Number.isInteger(n) || n < 0 || n > 1_000_000) return json({ error: "n must be a whole number up to 1,000,000" }, 400);
    return json(await stub.adminTapsToday(me.id, me.accountId, n));
  }
  // Phase H3: a lucky comet for the admin's own open tab now (unless safe mode, the burn... block it).
  if (action === "comet-now") {
    const me = await mine();
    if (!me) return noDevice();
    return json(await stub.adminCometNow(me.id, me.accountId));
  }
  if (action === "close-vote") return json(await stub.adminCloseVote());
  // Phase A1c-2: maintenance mode. Switching it on (or changing its message) or off; logged above, with a save state.
  if (action === "maintenance") {
    const b = body as { on?: unknown; message?: unknown; reason?: unknown };
    if (typeof b.on !== "boolean") return json({ error: "on must be true or false" }, 400);
    if (typeof b.reason !== "string" || b.reason.trim().length < 3) return json({ error: "Say why (a few words)" }, 400);
    return json(await stub.adminMaintenance(b.on, typeof b.message === "string" ? b.message : undefined));
  }
  if (action === "clear-vote") {
    const me = await mine();
    if (!me) return noDevice();
    return json(await stub.adminClearVote(me.id, me.accountId));
  }
  if (action === "reset") return json(await stub.adminResetMission());
  // Phase B2: the launch wipe. It can't be undone, so it needs the phrase typed out as well as the key.
  if (action === "launch-wipe") {
    if ((body as { confirm?: unknown }).confirm !== LAUNCH_WIPE_PHRASE) {
      return json({ error: `Type ${LAUNCH_WIPE_PHRASE} to confirm` }, 400);
    }
    return json(await stub.adminLaunchWipe());
  }
  return json({ error: "Not found" }, 404);
}
