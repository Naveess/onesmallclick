import { useEffect, useState } from "react";
import type { DiscordRoom } from "../../../shared/adminHome";
import { ANNOUNCE_BODY_MAX, ANNOUNCE_TITLE_MAX, type AnnounceView } from "../../../shared/announce";
import { DISCORD_INVITE } from "../../../shared/community";
import type { AdminState } from "../../../shared/mission";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { Big, ago, int, useCopy } from "./bits";

// Prompt 394 (admin A, stage 2): Discord in the admin. Members and who's online (Discord's own public counts), what the
// bot posted, and writing a post, which goes the same way as an announcement with only Discord ticked (worker/announce.ts).

type Posted = AdminState["discord"]["recent"][number];
const state = (p: Posted) => (p.sentAt ? (p.note ?? "sent") : `waiting${p.note ? ` (${p.note})` : ""}`);
/** The bot's newest post Discord wouldn't take in the last day, if its latest one didn't get through. */
export function refusedPost(s: AdminState): Posted | null {
  const last = s.discord?.recent.find((p) => p.sentAt);
  return last && /refused|dropped|failed/.test(last.note ?? "") && Date.now() - last.at < 86_400_000 ? last : null;
}

export function useDiscordRoom(): DiscordRoom | null {
  const [room, setRoom] = useState<DiscordRoom | null>(null);
  useEffect(() => {
    adminCall<DiscordRoom>("discord-room").then(setRoom, () => setRoom({ members: null, online: null, at: null }));
  }, []);
  return room;
}

export function RoomCounts({ room }: { room: DiscordRoom | null }) {
  if (room && room.members === null) return <p className="admin__note">Discord isn't giving its numbers right now.</p>;
  return (
    <>
      <div className="stats__bigs">
        <Big n={room ? int(room.members!) : "…"} label="members" />
        <Big n={room ? int(room.online ?? 0) : "…"} label="online now" />
      </div>
      {room?.at && Date.now() - room.at > 15 * 60_000 && <p className="admin__note">As of {ago(room.at)}: Discord isn't answering right now.</p>}
    </>
  );
}

export function RoomButtons() {
  const [copied, copy] = useCopy();
  return (
    <div className="admin__row">
      <a className="pbtn pbtn--blue" href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer">
        Open Discord
      </a>
      <PixelButton variant="outline" onClick={() => copy(DISCORD_INVITE)}>
        {copied ? "Copied" : "Copy invite"}
      </PixelButton>
    </div>
  );
}

export function PostLines({ posts, full = false }: { posts: Posted[]; full?: boolean }) {
  return (
    <ul className="adm__list">
      {posts.map((p) => (
        <li key={p.id}>
          <p className="adm__need">{p.title}</p>
          {full && <p className="admin__note">{p.text}</p>}
          <p className="adm__small">
            {ago(p.at)} · {state(p)}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** A reminder that today's vote is closing, ready to post. */
function votePost(s: AdminState): { title: string; body: string } {
  const choices = s.probe.vote.options.map((o) => o.label.replace(/[.!]$/, ""));
  const end = `Vote in the game before ${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(s.probe.vote.closesAt)} UTC.`;
  const all = `${choices.join(", or ")}? ${end}`;
  return { title: "The crew vote closes soon", body: all.length <= ANNOUNCE_BODY_MAX ? all : `Have you picked today's route? ${end}` };
}

/** Write, look, then post. */
function WritePost({ start, webhook, onPosted, onClose }: { start: { title: string; body: string }; webhook: boolean; onPosted: () => void; onClose: () => void }) {
  const [title, setTitle] = useState(start.title);
  const [body, setBody] = useState(start.body);
  const [look, setLook] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const post = async () => {
    setBusy(true);
    setError("");
    try {
      await adminCall<AnnounceView>("announce-send", {
        title: title.trim(),
        body: body.trim(),
        level: "info",
        channels: { discord: true },
        discordTone: "blue",
        reason: "Discord post from Community",
      });
      onPosted();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };
  return (
    <form
      className="admin__fix adm__write"
      aria-label="Write a Discord post"
      onSubmit={(e) => {
        e.preventDefault();
        setLook(true);
      }}
    >
      {!look ? (
        <>
          <label className="admin__field">
            <span className="label">
              Title · {title.length} of {ANNOUNCE_TITLE_MAX}
            </span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={ANNOUNCE_TITLE_MAX} minLength={2} required autoFocus />
          </label>
          <label className="admin__field">
            <span className="label">
              Text · {body.length} of {ANNOUNCE_BODY_MAX}
            </span>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={ANNOUNCE_BODY_MAX} minLength={2} required />
          </label>
          <div className="admin__row">
            <PixelButton type="submit" disabled={title.trim().length < 2 || body.trim().length < 2}>
              See it first
            </PixelButton>
            <PixelButton variant="outline" onClick={onClose}>
              Cancel
            </PixelButton>
          </div>
        </>
      ) : (
        <>
          <h3 className="admin__h3">How it will look on Discord</h3>
          <div className="adm__embed">
            <p className="adm__small">OSC-1 Mission Control · bot</p>
            <p className="adm__need">{title.trim()}</p>
            <p>{body.trim()}</p>
          </div>
          <p className="admin__note">
            {webhook
              ? "It goes to the mission-log channel, for everyone there. The bot posts at most once a minute, so it can take a moment."
              : "No webhook is set here, so it's only listed below, not sent."}
          </p>
          <div className="admin__row">
            <PixelButton disabled={busy} onClick={() => void post()}>
              {busy ? "Posting…" : "Post it"}
            </PixelButton>
            <PixelButton variant="outline" disabled={busy} onClick={() => setLook(false)}>
              Change it
            </PixelButton>
          </div>
        </>
      )}
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** The Community page's card. `spot`: "write" or "write-vote" opens a post to fill in, or one about today's vote. */
export function DiscordCard({ state: s, busy, spot, onTest, onRefresh }: { state: AdminState; busy: boolean; spot: string | null; onTest: () => void; onRefresh: () => void }) {
  const room = useDiscordRoom();
  const [writing, setWriting] = useState<{ title: string; body: string } | null>(null);
  const [said, setSaid] = useState("");
  const [all, setAll] = useState(false);
  useEffect(() => {
    if (spot === "write") setWriting({ title: "", body: "" });
    if (spot === "write-vote") setWriting(votePost(s));
  }, [spot]);
  const d = s.discord;
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-discord">
      <h2 id="admin-discord" className="admin__h2">
        Discord
      </h2>
      <RoomCounts room={room} />
      <RoomButtons />
      {writing ? (
        <WritePost
          key={`${writing.title}|${writing.body}`}
          start={writing}
          webhook={d.webhook}
          onClose={() => setWriting(null)}
          onPosted={() => {
            setWriting(null);
            setSaid("Posted. It's in the list below.");
            onRefresh();
          }}
        />
      ) : (
        <div className="admin__row">
          <PixelButton variant="outline" onClick={() => (setSaid(""), setWriting({ title: "", body: "" }))}>
            Write a post
          </PixelButton>
          <PixelButton variant="outline" onClick={onTest} disabled={busy}>
            Send a test post
          </PixelButton>
        </div>
      )}
      {said && (
        <p className="admin__note" role="status">
          {said}
        </p>
      )}
      <h3 className="admin__h3">What the bot posted</h3>
      <p className="admin__note">
        {d.webhook ? "" : "No webhook is set, so posts are only listed here. "}
        Milestones, arrivals, the daily vote, the landing burn, the signal and the crew goal go to the mission-log channel by themselves, at most one
        post a minute.{d.pending ? ` ${d.pending} waiting.` : ""}
      </p>
      {d.recent.length === 0 ? <p className="admin__note">Nothing yet.</p> : <PostLines posts={all ? d.recent : d.recent.slice(0, 4)} full />}
      {d.recent.length > 4 && (
        <button type="button" className="admin__link adm__more" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show ${d.recent.length - 4} more`}
        </button>
      )}
    </Window>
  );
}
