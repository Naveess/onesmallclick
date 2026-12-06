// Phase O1 (decision 51): one email a day to the game's own inbox when "Report a bug or idea" or an appeal has anything
// new. It carries counts and a link to /admin and nothing else: no message text, no player emails, no device ids.
//
//   scheduled() at 00:05 UTC → sendDigest(env)        only sends when something came in during the last 24 hours
//   POST /api/admin/digest-test  (owner)              sends one now, new items or not (a preview locally)
//
// "New" is the last 24 hours (the cron runs daily), so no marker is stored: if a run ever fails, that day's items are
// still counted in the "waiting" total the next day. Sent from the sign-in sender (the EMAIL binding) to DIGEST_TO.

import type { AdminWho } from "../shared/admin";
import { adminLog } from "./admin";
import { flagCounts } from "./flags";

const DAY_MS = 86_400_000;

export interface DigestCounts {
  /** Reports (bug, idea, other) received in the last 24 hours. */
  feedback: number;
  /** Appeals received in the last 24 hours. */
  appeals: number;
  /** Everything not yet marked done, new or old. */
  waiting: number;
  /** Phase A2c: flags opened in the last 24 hours, and all still open. */
  newFlags: number;
  openFlags: number;
}

export async function digestCounts(env: Env, now = Date.now()): Promise<DigestCounts> {
  const row = await env.DB.prepare(
    `SELECT
       COALESCE(SUM(CASE WHEN at >= ?1 AND kind <> 'appeal' THEN 1 ELSE 0 END), 0) AS feedback,
       COALESCE(SUM(CASE WHEN at >= ?1 AND kind = 'appeal' THEN 1 ELSE 0 END), 0) AS appeals,
       COALESCE(SUM(CASE WHEN done_at IS NULL THEN 1 ELSE 0 END), 0) AS waiting
     FROM feedback`,
  )
    .bind(now - DAY_MS)
    .first<{ feedback: number; appeals: number; waiting: number }>();
  return { ...(row ?? { feedback: 0, appeals: 0, waiting: 0 }), ...(await flagCounts(env, now)) };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The email's words. Counts and a link only. */
export function digestMessage(env: Env, c: DigestCounts): { subject: string; text: string; html: string } {
  const lines: string[] = [];
  if (c.feedback) lines.push(`${plural(c.feedback, "new report or idea", "new reports and ideas")}`);
  if (c.appeals) lines.push(`${plural(c.appeals, "new appeal", "new appeals")}`);
  if (c.newFlags) lines.push(`${plural(c.newFlags, "new flag", "new flags")} to look at (${c.openFlags} open)`);
  if (!lines.length) lines.push("Nothing new in the last 24 hours");
  const waiting = `${c.waiting} in total ${c.waiting === 1 ? "is" : "are"} still waiting to be marked done.`;
  const link = `${env.SITE_URL}/admin`;
  const total = c.feedback + c.appeals + c.newFlags;
  const subject = total ? `OneSmallClick: ${plural(total, "new message", "new messages")}${c.appeals ? " (includes an appeal)" : ""}` : "OneSmallClick: nothing new today";
  const text = [...lines, "", waiting, "", `Open mission control: ${link}`].join("\n");
  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#14244a">
${lines.map((l) => `<p style="margin:0 0 4px"><strong>${l}</strong></p>`).join("\n")}
<p style="color:#44557d">${waiting}</p>
<p><a href="${link}" style="display:inline-block;padding:12px 18px;background:#0a1636;color:#8ccfff;border:2px solid #8ccfff;text-decoration:none;font-weight:600">Open mission control</a></p>
</body></html>`;
  return { subject, text, html };
}

export type DigestResult = { ok: true; sent: boolean; counts: DigestCounts; preview?: { subject: string; text: string } } | { ok: false; error: string };

/** Sends today's digest. `force` sends it even when nothing is new (the admin test). Locally nothing is sent. */
export async function sendDigest(env: Env, opts: { force?: boolean; now?: number } = {}): Promise<DigestResult> {
  const counts = await digestCounts(env, opts.now);
  if (!opts.force && counts.feedback + counts.appeals + counts.newFlags === 0) return { ok: true, sent: false, counts };
  const msg = digestMessage(env, counts);
  if (env.DEV_SIGN_IN_LINKS === "1") return { ok: true, sent: false, counts, preview: { subject: msg.subject, text: msg.text } };
  const to = (env as unknown as { DIGEST_TO?: string }).DIGEST_TO;
  const from = (env as unknown as { EMAIL_FROM?: string }).EMAIL_FROM;
  const binding = (env as unknown as { EMAIL?: SendEmail }).EMAIL;
  if (!to || !from || !binding) return { ok: false, error: "The digest isn't set up (DIGEST_TO, EMAIL_FROM and the EMAIL binding in wrangler.jsonc)." };
  try {
    await binding.send({ from: { email: from, name: "OneSmallClick mission control" }, to, subject: msg.subject, text: msg.text, html: msg.html });
    return { ok: true, sent: true, counts };
  } catch (err) {
    console.error("digest email failed", err);
    return { ok: false, error: `It didn't send: ${String((err as { code?: string })?.code ?? (err as Error)?.message ?? err)}.` };
  }
}

/** The /admin route, or null for anything else. */
export async function digestPanel(request: Request, env: Env, action: string, who: AdminWho): Promise<Response | null> {
  if (action !== "digest-test" || request.method !== "POST") return null;
  const json = (b: unknown, status = 200) => Response.json(b, { status, headers: { "Cache-Control": "no-store" } });
  if (who.role !== "owner") return json({ ok: false, error: "Only the owner can do that." }, 403);
  const r = await sendDigest(env, { force: true });
  await adminLog(env, who.email, "digest-test", null, null, { ok: r.ok });
  return json(r, r.ok ? 200 : 502);
}
