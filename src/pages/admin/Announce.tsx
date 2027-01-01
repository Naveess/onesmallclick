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

// Phase A2b-2 (prompts 165-166): "Announce to everyone", on the Messages tab (owner only). One title and one text, to
// any mix of the banner (with a start and an end), the push broadcast (browsers with News on, within the 3 a day) and a
// Discord post. The banner that's up can be taken down. Every send is logged.

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Error ${res.status}`);
  return data as T;
}

const n = (v: number) => v.toLocaleString("en-GB");
const when = (ms: number) => new Date(ms).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const LEVEL_NAMES: Record<AnnounceLevel, string> = { info: "Info (blue)", warning: "Warning (orange)", celebration: "Celebration (orange)" };

/** A datetime-local input's value for a time (local), and back. */
const toLocalInput = (ms: number) => {
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
};
const fromLocalInput = (v: string) => (v ? new Date(v).getTime() : NaN);

export function AnnounceCard() {
  const [v, setV] = useState<AnnounceView | null>(null);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    call<AnnounceView>("/api/admin/announce").then(setV, (e: Error) => (/owner/.test(e.message) ? setHidden(true) : setError(e.message)));
  }, []);
  if (hidden) return null;
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-announce">
      <h2 id="admin-announce" className="admin__h2">
        Announce to everyone
      </h2>
      <p className="admin__note">
        One title and one text, to any mix of: a banner across the top of the game, an alert to browsers with “News from mission control” on, and a post
        in the Discord channel.
      </p>
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
      {v && (
        <>
          <Current v={v} onDone={setV} />
          <Compose v={v} onSent={setV} />
          <h3 className="admin__h3">Sent recently</h3>
          <Recent items={v.recent} />
        </>
      )}
    </Window>
  );
}

/** The banner that's set, with Take it down. */
function Current({ v, onDone }: { v: AnnounceView; onDone: (v: AnnounceView) => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const b = v.banner;
  if (!b) return <p className="admin__note">No banner is up.</p>;
  const waiting = Date.now() < b.startsAt;
  const down = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onDone(await call<AnnounceView>("/api/admin/announce-down", { reason }));
      setReason("");
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };
  return (
    <form className="admin__fix admin__msg" onSubmit={down}>
      <span className="admin__msg-to">{waiting ? `Banner starts ${when(b.startsAt)}` : "Banner up now"}</span>
      <strong>
        {LEVEL_INFO[b.level].label}: {b.title}
      </strong>
      <span className="admin__mod-reason">“{b.body}”</span>
      <span>Until {when(b.endsAt)}</span>
      <label className="admin__field">
        <span className="label">Why take it down (for the log)</span>
        <input value={reason} maxLength={ADMIN_TEXT_MAX} onChange={(e) => setReason(e.target.value)} />
      </label>
      <PixelButton type="submit" variant="outline" disabled={busy || reason.trim().length < 3}>
        {busy ? "Taking it down…" : "Take it down now"}
      </PixelButton>
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function Compose({ v, onSent }: { v: AnnounceView; onSent: (v: AnnounceView) => void }) {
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
      onSent(await call<AnnounceView>("/api/admin/announce-send", req));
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
          Title ({title.length} of {ANNOUNCE_TITLE_MAX})
        </span>
        <input value={title} maxLength={ANNOUNCE_TITLE_MAX} onChange={(e) => setTitle(e.target.value)} required />
      </label>
      <label className="admin__field">
        <span className="label">
          Text ({body.length} of {bodyMax}
          {push ? ", what a phone shows in an alert" : ""})
        </span>
        <textarea value={body} maxLength={ANNOUNCE_BODY_MAX} rows={3} onChange={(e) => setBody(e.target.value)} required />
      </label>
      {body.length > bodyMax && <p className="admin__error">Too long for an alert: {body.length - bodyMax} characters over.</p>}
      {found && <p className="admin__error">That looks like it has {found} in it. Announcements go to everyone, so they can't carry anyone's details.</p>}

      <fieldset className="admin__fix">
        <legend className="label">Send to</legend>
        <label className="admin__check">
          <input type="checkbox" checked={banner} onChange={(e) => setBanner(e.target.checked)} />
          <span>The banner, at the top of every game page</span>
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
          <span>An alert to browsers with News on</span>
        </label>
        <p className="admin__note">
          {v.reach.available
            ? `${n(v.reach.newsOn)} browser${v.reach.newsOn === 1 ? " has" : "s have"} News on; ${n(v.reach.atLimit)} already had 3 alerts today and will be skipped. It counts toward each browser's 3 a day and goes out in batches over a few minutes.`
            : "Alerts aren't set up here (no VAPID key)."}
        </p>
        <label className="admin__check">
          <input type="checkbox" checked={discord} onChange={(e) => setDiscord(e.target.checked)} />
          <span>A post in the Discord channel</span>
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
                ? "Queued like the bot's own posts: at most one a minute. Its status shows in the Discord card on the Reports tab."
                : "No webhook here: the post is only listed in the Discord card on the Reports tab."}
            </p>
          </>
        )}
      </fieldset>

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

function Recent({ items }: { items: AdminAnnouncement[] }) {
  if (items.length === 0) return <p className="admin__note">No announcements yet.</p>;
  return (
    <ul className="admin__msgs">
      {items.map((a) => {
        const parts = [`${when(a.at)} · ${a.admin}`];
        if (a.channels.banner && a.startsAt !== null && a.endsAt !== null) {
          parts.push(`banner ${when(a.startsAt)} to ${when(a.endsAt)}${a.takenDownAt ? ` (taken down ${when(a.takenDownAt)})` : ""}`);
        }
        if (a.pushSent !== null) parts.push(`alert sent to ${n(a.pushSent)} browser${a.pushSent === 1 ? "" : "s"}`);
        if (a.discordTone) parts.push(`Discord (${a.discordTone})`);
        return (
          <li key={a.id} className="admin__msg">
            <span className="admin__msg-to">{LEVEL_INFO[a.level].label}</span>
            <strong>{a.title}</strong>
            <span className="admin__mod-reason">“{a.body}”</span>
            <span>{parts.join(" · ")}</span>
            <span className="admin__note">Why: {a.reason}</span>
          </li>
        );
      })}
    </ul>
  );
}
