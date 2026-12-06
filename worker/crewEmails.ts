// Phase 8d-1 (prompt 159): crew emails' unsubscribe links, the email layout, and the /admin card.
//
//   POST /api/email/unsubscribe?t=…   one click, no sign-in: the mail app's Unsubscribe button (RFC 8058) and the
//                                     /unsubscribe page's button. Only ever turns crew emails off.
//   GET  /api/admin/crew-emails        who has opted in (counts only)
//   POST /api/admin/crew-email-test    the owner sends a sample crew email to their own address
//
// 8d-2 adds the halfway, landing burn and arrival emails, which use crewLayout() and unsubscribeLinks() from here and
// send through worker/email.ts.

import type { AdminWho } from "../shared/admin";
import type { CrewEmailsReport, CrewTestResult, UnsubscribeResult } from "../shared/crewEmails";
import { adminLog } from "./admin";
import { setEmailUpdates } from "./auth";
import { crewFrom, sendCrewEmail } from "./email";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const enc = new TextEncoder();

// ---------- Signed unsubscribe tokens ----------

function b64url(bytes: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(env: Env, accountId: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.DEVICE_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  // A label of its own, so this signature can never be mistaken for a device cookie's.
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(`crew-unsubscribe:${accountId}`)));
}

const ID_RE = /^[A-Za-z0-9_-]{6,64}$/;

/** The account's unsubscribe token: its id and a signature. It doesn't expire; it stops working when the account goes. */
export async function unsubscribeToken(env: Env, accountId: string): Promise<string> {
  return `${accountId}.${await sign(env, accountId)}`;
}

/** The account id from a valid token, or null. */
async function readToken(env: Env, token: string): Promise<string | null> {
  const [id, sig] = token.split(".");
  if (!id || !sig || !ID_RE.test(id) || sig.length > 100) return null;
  const want = await sign(env, id);
  // Constant-time enough: compare the full strings' bytes.
  if (want.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? id : null;
}

/** The page (for people) and the one-click address (for mail apps), both https on the site's own address. */
export async function unsubscribeLinks(env: Env, accountId: string): Promise<{ page: string; oneClick: string }> {
  const t = encodeURIComponent(await unsubscribeToken(env, accountId));
  return { page: `${env.SITE_URL}/unsubscribe?t=${t}`, oneClick: `${env.SITE_URL}/api/email/unsubscribe?t=${t}` };
}

/** "n•••@gmail.com": enough for the player to know which address, not enough to read off a screen. */
function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const [user, domain] = email.split("@");
  return `${user.slice(0, 1)}•••@${domain}`;
}

// ---------- The unsubscribe route ----------

/** POST /api/email/unsubscribe?t=…. No sign-in and no origin check: the token is the proof, and it can only switch emails off. */
export async function unsubscribeRoute(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Not found" }, 404);
  let token = url.searchParams.get("t") ?? "";
  if (!token) {
    const body = (await request.json().catch(() => ({}))) as { t?: unknown };
    token = typeof body.t === "string" ? body.t : "";
  }
  const id = token.length > 0 && token.length < 200 ? await readToken(env, token) : null;
  const row = id ? await env.DB.prepare(`SELECT email, email_updates FROM accounts WHERE id = ?`).bind(id).first<{ email: string | null; email_updates: number }>() : null;
  if (!id || !row) return json({ ok: false, reason: "invalid" } satisfies UnsubscribeResult, 400);
  if (row.email_updates === 1) await setEmailUpdates(env, id, false, "unsubscribe");
  return json({ ok: true, email: maskEmail(row.email) } satisfies UnsubscribeResult);
}

// ---------- The email layout (8d-1's test, and 8d-2's three emails) ----------

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface CrewContent {
  /** The heading inside the email. */
  title: string;
  /** Plain paragraphs (escaped; no HTML). */
  paragraphs: string[];
  button?: { label: string; href: string };
  /** The pixel header image, a path on the site (default: the game's link-preview image). */
  image?: string;
}

/** Plain text and simple HTML in the game's colours. No tracking pixels, no tracked links. */
export function crewLayout(env: Env, c: CrewContent, unsubscribePage: string): { text: string; html: string } {
  const foot = "You get this because you asked for OneSmallClick mission updates.";
  const text = [
    c.title,
    "",
    ...c.paragraphs.flatMap((p) => [p, ""]),
    ...(c.button ? [`${c.button.label}: ${c.button.href}`, ""] : []),
    "--",
    foot,
    `Stop these emails: ${unsubscribePage}`,
  ].join("\n");
  const img = `${env.SITE_URL}${c.image ?? "/share/default.png"}`;
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#0a1636">
<div style="max-width:560px;margin:0 auto;padding:16px;font-family:system-ui,sans-serif;line-height:1.5;color:#e8eefc;background:#0a1636">
<img src="${esc(img)}" width="560" alt="OneSmallClick" style="display:block;width:100%;height:auto;image-rendering:pixelated;border:2px solid #8ccfff">
<h1 style="font-size:22px;margin:20px 0 12px;color:#ffc27a">${esc(c.title)}</h1>
${c.paragraphs.map((p) => `<p style="margin:0 0 14px">${esc(p)}</p>`).join("\n")}
${
  c.button
    ? `<p style="margin:20px 0"><a href="${esc(c.button.href)}" style="display:inline-block;padding:12px 18px;background:#0a1636;color:#8ccfff;border:2px solid #8ccfff;text-decoration:none;font-weight:600">${esc(c.button.label)}</a></p>`
    : ""
}
<p style="margin:24px 0 0;font-size:13px;color:#9fb0d4">${esc(foot)} <a href="${esc(unsubscribePage)}" style="color:#8ccfff">Stop these emails</a>.</p>
</div></body></html>`;
  return { text, html };
}

// ---------- /admin ----------

async function report(env: Env): Promise<CrewEmailsReport> {
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS accounts,
            COALESCE(SUM(email_updates = 1), 0) AS optedIn,
            COALESCE(SUM(email_updates = 0 AND email_updates_asked_at IS NOT NULL AND COALESCE(email_updates_source, '') <> 'unsubscribe'), 0) AS saidNo,
            COALESCE(SUM(email_updates = 0 AND email_updates_asked_at IS NULL), 0) AS notAsked,
            COALESCE(SUM(email_updates = 0 AND email_updates_source = 'unsubscribe'), 0) AS unsubscribed
       FROM accounts WHERE email IS NOT NULL`,
  ).first<Omit<CrewEmailsReport, "from">>();
  return { accounts: 0, optedIn: 0, saidNo: 0, notAsked: 0, unsubscribed: 0, ...r, from: crewFrom(env) };
}

async function sendTest(env: Env, who: AdminWho): Promise<Response> {
  const acc = await env.DB.prepare(`SELECT id FROM accounts WHERE email = ?`).bind(who.email.toLowerCase()).first<{ id: string }>();
  const links = acc ? await unsubscribeLinks(env, acc.id) : { page: `${env.SITE_URL}/unsubscribe`, oneClick: `${env.SITE_URL}/api/email/unsubscribe` };
  const subject = "Test: a OneSmallClick crew email";
  const { text, html } = crewLayout(
    env,
    {
      title: "This is a test crew email",
      paragraphs: [
        "This is how crew emails look: the halfway email, the landing burn and the arrival round-up all use this layout.",
        acc
          ? "The link at the bottom is a real unsubscribe link for your game account: pressing it turns your crew emails off."
          : "You don't have a game account with this address, so the unsubscribe link at the bottom is only an example.",
      ],
      button: { label: "Back to the mission", href: `${env.SITE_URL}/play` },
    },
    links.page,
  );
  if (env.DEV_SIGN_IN_LINKS === "1") {
    // Local development: nothing is sent; show what would be (like the sign-in link's devLink).
    return json({ ok: true, to: who.email, preview: { subject, text, unsubscribe: links.page } } satisfies CrewTestResult);
  }
  const result = await sendCrewEmail(env, { to: who.email, subject, text, html, unsubscribe: links.oneClick });
  await adminLog(env, who.email, "crew-email-test", null, null, { ok: result.ok, why: result.ok ? null : result.why });
  if (!result.ok) {
    const error =
      result.why === "off"
        ? "The crew email sender isn't set up (CREW_EMAIL and CREW_FROM in wrangler.jsonc)."
        : result.why === "limit"
          ? "Cloudflare's sending limit was reached. Try again later."
          : `It didn't send: ${result.detail ?? "unknown error"}.`;
    return json({ ok: false, error } satisfies CrewTestResult, 502);
  }
  return json({ ok: true, to: who.email } satisfies CrewTestResult);
}

/** The /admin crew emails card's routes, or null for anything else. */
export async function crewEmailsPanel(request: Request, env: Env, action: string, who: AdminWho): Promise<Response | null> {
  if (action === "crew-emails" && request.method === "GET") return json(await report(env));
  if (action === "crew-email-test" && request.method === "POST") {
    if (who.role !== "owner") return json({ ok: false, error: "Only the owner can do that." } satisfies CrewTestResult, 403);
    return sendTest(env, who);
  }
  return null;
}
