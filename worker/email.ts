// Sending the sign-in email: the only file that knows how (decision 14: Cloudflare Email Service).
// Switching to another service (Resend, say) means changing this file only.
//
// It needs, in production:
//   - a `send_email` binding named EMAIL in wrangler.jsonc ("send_email": [{ "name": "EMAIL" }]);
//   - EMAIL_FROM, the sender address on a domain onboarded in Email Service (e.g. signin@onesmallclick.io);
//   - Workers Paid.
// Until both are set, email sign-in says it isn't open yet (Google still works).

interface MailEnv {
  EMAIL?: SendEmail;
  EMAIL_FROM?: string;
  /** Phase 8d: crew emails, from their own sender (crew@onesmallclick.io), so updates can't hurt sign-in links. */
  CREW_EMAIL?: SendEmail;
  CREW_FROM?: string;
}

/** True once the sender is set up. */
export function emailReady(env: Env): boolean {
  const e = env as unknown as MailEnv;
  return !!e.EMAIL && !!e.EMAIL_FROM;
}

/** Emails a sign-in link. Resolves false if it couldn't be sent. */
export async function sendSignInLink(env: Env, to: string, link: string): Promise<boolean> {
  const e = env as unknown as MailEnv;
  if (!e.EMAIL || !e.EMAIL_FROM) return false;
  const text = [
    "Here's your link to sign in to OneSmallClick:",
    "",
    link,
    "",
    "It works once, for 15 minutes. Open it on the device you want to sign in on.",
    "If you didn't ask for this, ignore this email: nothing happens unless the link is used.",
  ].join("\n");
  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;line-height:1.5;color:#14244a">
<p>Here's your link to sign in to OneSmallClick:</p>
<p><a href="${link}" style="display:inline-block;padding:12px 18px;background:#0a1636;color:#8ccfff;border:2px solid #8ccfff;text-decoration:none;font-weight:600">Sign in to OneSmallClick</a></p>
<p>It works once, for 15 minutes. Open it on the device you want to sign in on.</p>
<p style="color:#44557d;font-size:14px">If you didn't ask for this, ignore this email: nothing happens unless the link is used.</p>
</body></html>`;
  try {
    await e.EMAIL.send({
      from: { email: e.EMAIL_FROM, name: "OneSmallClick" },
      to,
      subject: "Your OneSmallClick sign-in link",
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error("sign-in email failed", err);
    return false;
  }
}

// ---------- Phase 8d: crew emails ----------

/** The crew sender's address, or null until the binding and CREW_FROM are set. */
export function crewFrom(env: Env): string | null {
  const e = env as unknown as MailEnv;
  return e.CREW_EMAIL && e.CREW_FROM ? e.CREW_FROM : null;
}

export interface CrewMail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** The signed one-click unsubscribe address (https), for the List-Unsubscribe headers. */
  unsubscribe: string;
}

/** Why a crew email didn't go: "limit" means Cloudflare asked us to slow down or stop for the day (try later). */
export type CrewSendResult = { ok: true } | { ok: false; why: "off" | "limit" | "failed"; detail?: string };

/** Sends one crew email (one recipient: each has their own unsubscribe link). */
export async function sendCrewEmail(env: Env, mail: CrewMail): Promise<CrewSendResult> {
  const e = env as unknown as MailEnv;
  if (!e.CREW_EMAIL || !e.CREW_FROM) return { ok: false, why: "off" };
  try {
    await e.CREW_EMAIL.send({
      from: { email: e.CREW_FROM, name: "OneSmallClick mission control" },
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      // RFC 2369 and 8058: the mail app's own Unsubscribe button, one click, no sign-in.
      headers: {
        "List-Unsubscribe": `<${mail.unsubscribe}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    return { ok: true };
  } catch (err) {
    const detail = String((err as { code?: string; message?: string })?.code ?? (err as Error)?.message ?? err);
    console.error("crew email failed", detail);
    const limit = /RATE_LIMIT|DAILY_LIMIT/.test(detail);
    return { ok: false, why: limit ? "limit" : "failed", detail };
  }
}
