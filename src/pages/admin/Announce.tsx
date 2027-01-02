import { useEffect, useState, type FormEvent } from "react";
import { ADMIN_TEXT_MAX } from "../../../shared/admin";
import {
  ANNOUNCE_BODY_MAX,
  ANNOUNCE_LEVELS,
  ANNOUNCE_PUSH_BODY_MAX,
  ANNOUNCE_TITLE_MAX,
  LEVEL_INFO,
  personalData,
  type AdminAnnouncement,
  type AnnounceLevel,
  type AnnounceSend,
  type AnnounceView,
} from "../../../shared/announce";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { adminHref } from "./pages";

// Phase A2b-2 (prompts 165-166): an announcement to everyone, on the Messages page (owner only). One title and one text,
// to any mix of the banner (with a start and an end), the push broadcast (browsers with News on, within the 3 a day) and
// a Discord post. The banner that's up can be taken down. Every send is logged. Prompt 398: the form says what's in it
// as it's written, so the page can show how it will look (Previews.tsx).

const n = (v: number) => v.toLocaleString("en-GB");
const when = (ms: number) => new Date(ms).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const LEVEL_NAMES: Record<AnnounceLevel, string> = { info: "Info (blue)", warning: "Warning (orange)", celebration: "Celebration (orange)" };

/** A datetime-local input's value for a time (local), and back. */
const toLocalInput = (ms: number) => {
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
};
const fromLocalInput = (v: string) => (v ? new Date(v).getTime() : NaN);

/** What the form holds, for the preview. */
export interface AnnounceDraft {
  title: string;
  body: string;
  level: AnnounceLevel;
  banner: boolean;
  push: boolean;
  discord: boolean;
  tone: "blue" | "orange";
}

/** The banner that's set, across the top of the page, with Take it down. */
export function BannerNow({ v, onDone }: { v: AnnounceView; onDone: (v: AnnounceView) => void }) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const b = v.banner;
  if (!b || Date.now() >= b.endsAt) return null;
  const down = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onDone(await adminCall<AnnounceView>("announce-down", { reason }));
      setReason("");
      setAsking(false);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };
  return (
    <Window as="section" tone="orange" className="admin__card adm__up" aria-labelledby="admin-banner-up">
      <div className="adm__up-row">
        <div>
          <h2 id="admin-banner-up" className="admin__h2">
            {Date.now() < b.startsAt ? `A banner is waiting: it starts ${when(b.startsAt)}` : "A banner is up now"}
          </h2>
          <p>
            <strong>{b.title}</strong> {b.body}
          </p>
          <p className="adm__small">Until {when(b.endsAt)}</p>
        </div>
        {!asking && (
          <PixelButton variant="orange" onClick={() => setAsking(true)}>
            Take it down…
          </PixelButton>
        )}
      </div>
      {asking && (
        <form className="admin__fix" onSubmit={down}>
          <label className="admin__field">
            <span className="label">Why take it down (for the log)</span>
            <input value={reason} maxLength={ADMIN_TEXT_MAX} onChange={(e) => setReason(e.target.value)} autoFocus />
          </label>
          <div className="admin__row">
            <PixelButton type="submit" variant="orange" disabled={busy || reason.trim().length < 3}>
              {busy ? "Taking it down…" : "Take it down now"}
            </PixelButton>
            <PixelButton variant="outline" disabled={busy} onClick={() => setAsking(false)}>
              Keep it up
            </PixelButton>
          </div>
        </form>
      )}
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
    </Window>
  );
}

export function AnnounceForm({ v, onSent, onDraft }: { v: AnnounceView; onSent: (v: AnnounceView) => void; onDraft: (d: AnnounceDraft) => void }) {
  const [template, setTemplate] = useState("");
  const [level, setLevel] = useState<AnnounceLevel>("info");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [banner, setBanner] = useState(true);
  const [push, setPush] = useState(false);
  const [discord, setDiscord] = useState(false);
  const [startLater, setStartLater] = useState(false);
  const [starts, setStarts] = useState(() => toLocalInput(Date.now() + 3_600_000));
  const [ends, setEnds] = useState(() => toLocalInput(Date.now() + 24 * 3_600_000));
  const [tone, setTone] = useState<"blue" | "orange">("blue");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => onDraft({ title, body, level, banner, push, discord, tone }), [title, body, level, banner, push, discord, tone]);

  const pick = (id: string) => {
    setTemplate(id);
    const t = v.templates.find((x) => x.id === id);
    if (!t) return;
    setLevel(t.level);
    setTitle(t.title);
    setBody(t.body);
    setTone(LEVEL_INFO[t.level].tone);
  };
  const bodyMax = push ? ANNOUNCE_PUSH_BODY_MAX : ANNOUNCE_BODY_MAX;
  const found = personalData(`${title}\n${body}`);
  const startMs = startLater ? fromLocalInput(starts) : Date.now();
  const endMs = fromLocalInput(ends);
  const timesOk = !banner || (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs);
  const ready =
    (banner || push || discord) &&
    title.trim().length >= 2 &&
    body.trim().length >= 2 &&
    body.trim().length <= bodyMax &&
    !found &&
    timesOk &&
    reason.trim().length >= 3;
  const where = [banner && "the banner", push && "an alert", discord && "Discord"].filter(Boolean).join(", ");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (push && !window.confirm(`Send an alert to about ${n(v.reach.newsOn - v.reach.atLimit)} browsers? It can't be taken back.`)) return;
    setBusy(true);
    setError("");
    setDone("");
    const req: AnnounceSend = {
      title,
      body,
      level,
      channels: { banner, push, discord },
      startsAt: banner && startLater ? startMs : null,
      endsAt: banner ? endMs : undefined,
      discordTone: tone,
      reason,
    };
    try {
      onSent(await adminCall<AnnounceView>("announce-send", req));
      setDone(`Sent: ${where}.`);
      setTemplate("");
      setTitle("");
      setBody("");
      setReason("");
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  return (
    <form className="admin__fix" onSubmit={submit}>
      <label className="admin__field">
        <span className="label">Start from a template</span>
        <select value={template} onChange={(e) => pick(e.target.value)}>
          <option value="">None (write your own)</option>
          {v.templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
      {!v.templatesApproved && <p className="admin__note">The templates' wording is a draft (content/announce.json) until you approve it.</p>}
      <label className="admin__field">
        <span className="label">Level</span>
        <select value={level} onChange={(e) => setLevel(e.target.value as AnnounceLevel)}>
          {ANNOUNCE_LEVELS.map((l) => (
            <option key={l} value={l}>
              {LEVEL_NAMES[l]}
            </option>
          ))}
        </select>
      </label>
      <label className="admin__field">
        <span className="label">
          Title · {title.length} of {ANNOUNCE_TITLE_MAX}
        </span>
        <input value={title} maxLength={ANNOUNCE_TITLE_MAX} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="admin__field">
        <span className="label">
          Text · {body.length} of {bodyMax}
          {push ? " (what a phone shows in an alert)" : ""}
        </span>
        <textarea value={body} maxLength={ANNOUNCE_BODY_MAX} rows={3} onChange={(e) => setBody(e.target.value)} required />
      </label>
      {body.length > bodyMax && <p className="admin__error">Too long for an alert: {body.length - bodyMax} characters over.</p>}
      {found && <p className="admin__error">That looks like it has {found} in it. Announcements go to everyone, so they can't carry anyone's details.</p>}

      <fieldset className="admin__fix">
        <legend className="label">Send to</legend>
        <label className="admin__check">
          <input type="checkbox" checked={banner} onChange={(e) => setBanner(e.target.checked)} />
          <span>Banner on every game page</span>
        </label>
        {banner && (
          <>
            <p className="admin__note">
              It replaces any banner that's up, and has the Early Beta banner's place while it's up. Players can close it. It hides in safe mode and
              in the signal's final 60 seconds.
            </p>
            <label className="admin__check">
              <input type="checkbox" checked={startLater} onChange={(e) => setStartLater(e.target.checked)} />
              <span>Start later (otherwise now)</span>
            </label>
            {startLater && (
              <label className="admin__field">
                <span className="label">Starts (your time)</span>
                <input type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} />
              </label>
            )}
            <label className="admin__field">
              <span className="label">Ends (your time; at most 7 days after it starts)</span>
              <input type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} />
            </label>
            {!timesOk && <p className="admin__error">The end has to be after the start.</p>}
          </>
        )}
        <label className="admin__check">
          <input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} disabled={!v.reach.available} />
          <span>
            Phone and browser alerts <span className="adm__small">{n(v.reach.newsOn)} with News on</span>
          </span>
        </label>
        <p className="admin__note">
          {v.reach.available
            ? `It counts toward each browser's 3 a day (${n(v.reach.atLimit)} already had 3 today and will be skipped), and goes out over a few minutes.`
            : "Alerts aren't set up here (no VAPID key)."}
        </p>
        <label className="admin__check">
          <input type="checkbox" checked={discord} onChange={(e) => setDiscord(e.target.checked)} />
          <span>
            Discord post <span className="adm__small">mission-log</span>
          </span>
        </label>
        {discord && (
          <>
            <label className="admin__field">
              <span className="label">Post colour</span>
              <select value={tone} onChange={(e) => setTone(e.target.value as "blue" | "orange")}>
                <option value="blue">Blue (news)</option>
                <option value="orange">Orange (signal, celebration)</option>
              </select>
            </label>
            <p className="admin__note">
              {v.discordSetUp
                ? "It goes to the mission-log channel, at most one post a minute. Community says when it's posted."
                : "No webhook is set here, so the post is only listed on Community, not sent."}
            </p>
          </>
        )}
      </fieldset>

      <button type="button" className="admin__link adm__tap adm__see" onClick={() => document.getElementById("msg-look")?.scrollIntoView({ block: "start" })}>
        See how it will look
      </button>
      <label className="admin__field">
        <span className="label">Why (for the log; players don't see this)</span>
        <input value={reason} maxLength={ADMIN_TEXT_MAX} onChange={(e) => setReason(e.target.value)} required />
      </label>
      <PixelButton type="submit" disabled={busy || !ready}>
        {busy ? "Sending…" : where ? `Send: ${where}` : "Tick where to send it"}
      </PixelButton>
      {done && (
        <p className="admin__note" role="status">
          {done}
        </p>
      )}
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Where an announcement went, in words: "Banner and Discord". */
export function wentTo(a: AdminAnnouncement): string {
  const to = [a.channels.banner && "banner", a.channels.push && "alert", a.channels.discord && "Discord"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1");
  return to.charAt(0).toUpperCase() + to.slice(1);
}

/** Everything about a sent announcement. */
export function AnnounceMore({ a }: { a: AdminAnnouncement }) {
  const parts = [`${when(a.at)} · ${a.admin}`];
  if (a.channels.banner && a.startsAt !== null && a.endsAt !== null) {
    parts.push(`banner ${when(a.startsAt)} to ${when(a.endsAt)}${a.takenDownAt ? ` (taken down ${when(a.takenDownAt)})` : ""}`);
  }
  if (a.pushSent !== null) parts.push(`alert sent to ${n(a.pushSent)} browser${a.pushSent === 1 ? "" : "s"}`);
  if (a.discordTone) parts.push(`Discord (${a.discordTone})`);
  return (
    <>
      <p className="admin__mod-reason">“{a.body}”</p>
      <p>{parts.join(" · ")}</p>
      <p>Why: {a.reason}</p>
      {a.channels.discord && (
        <a className="admin__link adm__more" href={adminHref("community", "admin-discord")}>
          What the bot posted
        </a>
      )}
    </>
  );
}
