// Phase A3a (decision 64): where this browser first came from, saved at its first visit (first touch) and sent with
// /api/session until the server has it. The landing page saves the same thing first (scripts/landing.mjs), so a visit
// to /?from=tiktok that then taps Start pushing still counts as tiktok. Only the referring site's host is kept.
// Also: phone, tablet or desktop (coarse), and whether it runs as the installed app (sent once).

const KEY = "osc-src";
const SENT = "osc-src-sent";
const APP_SENT = "osc-app-sent";

type Saved = { f: string; r: string; c: 0 | 1 };

function read(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    return v && typeof v.f === "string" && typeof v.r === "string" ? v : null;
  } catch {
    return null;
  }
}

function capture() {
  if (read()) return;
  let r = "";
  try {
    const h = document.referrer ? new URL(document.referrer).hostname : "";
    if (h && h !== location.hostname) r = h;
  } catch {
    // no referrer
  }
  const saved: Saved = { f: new URLSearchParams(location.search).get("from") ?? "", r, c: location.pathname.startsWith("/c/") ? 1 : 0 };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // private mode: nothing kept, nothing sent
  }
}
capture();

const standalone = () => window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

function kind(): string {
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  if (!coarse) return "desktop";
  return Math.min(screen.width, screen.height) < 600 ? "phone" : "tablet";
}

const flag = (k: string) => {
  try {
    return localStorage.getItem(k) === "1";
  } catch {
    return true; // can't remember sending, so don't send each time
  }
};

/** The query string for /api/session: the saved first touch (until sent) and app=1 (once). Empty when nothing's left. */
export function sourceQuery(): string {
  const q = new URLSearchParams();
  const s = read();
  if (s && !flag(SENT)) {
    q.set("src", s.f || (s.c ? "crew" : "direct"));
    if (s.r) q.set("ref", s.r);
    q.set("kind", kind());
  }
  if (standalone() && !flag(APP_SENT)) q.set("app", "1");
  const str = q.toString();
  return str ? `?${str}` : "";
}

/** After /api/session answered: the server has what was sent. */
export function sourceSent(query: string) {
  try {
    if (query.includes("src=")) localStorage.setItem(SENT, "1");
    if (query.includes("app=1")) localStorage.setItem(APP_SENT, "1");
  } catch {
    // nothing to remember
  }
}
