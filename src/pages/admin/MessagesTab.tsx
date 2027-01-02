import { useEffect, useState, type ReactNode } from "react";
import type { AnnounceView } from "../../../shared/announce";
import type { CrewEmailKind, CrewEmailsReport, CrewPreviewResult, CrewSendsReport, CrewTestResult } from "../../../shared/crewEmails";
import type { AdminMessagesView } from "../../../shared/messages";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { AnnounceForm, AnnounceMore, BannerNow, wentTo, type AnnounceDraft } from "./Announce";
import { AdminError, adminCall } from "./api";
import { Big, ago, int } from "./bits";
import { MessageForm, MessageMore, messageLine, type MessageDraft } from "./Messages";
import { adminHref } from "./pages";
import { AnnounceLook, EmailLook, MessageLook } from "./Previews";

// Prompt 398 (admin A, stage 4): the Messages page. Write on the left (an announcement, an inbox message, or the crew
// emails, each with its own address, /admin#messages/inbox), how it will look beside it, and everything that was sent in
// one list. What's half written stays while you look at another of the three.

type Tab = "announce" | "inbox" | "emails";
const TABS: { id: Tab; name: string }[] = [
  { id: "announce", name: "Announcement" },
  { id: "inbox", name: "Inbox message" },
  { id: "emails", name: "Crew emails" },
];
/** The addresses the Overview's buttons use are the headings' ids. */
const tabOf = (spot: string | null): Tab => (spot === "inbox" || spot === "admin-messages-tab" ? "inbox" : spot === "emails" ? "emails" : "announce");

const KIND_NAMES: Record<CrewEmailKind, string> = { halfway: "Halfway", burn: "Landing burn", arrival: "Arrival" };

export function MessagesTab({ spot }: { spot: string | null }) {
  /** "no": this admin isn't the owner, so there are no announcements to see or send. */
  const [news, setNews] = useState<AnnounceView | "no" | null>(null);
  const [inbox, setInbox] = useState<AdminMessagesView | null>(null);
  const [sends, setSends] = useState<CrewSendsReport | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<AnnounceDraft | null>(null);
  const [message, setMessage] = useState<MessageDraft | null>(null);
  const [email, setEmail] = useState<CrewPreviewResult | null>(null);
  useEffect(() => {
    const failed = (e: Error) => setError(e.message);
    adminCall<AnnounceView>("announce").then(setNews, (e: Error) => (e instanceof AdminError && e.status === 403 ? setNews("no") : failed(e)));
    adminCall<AdminMessagesView>("messages").then(setInbox, failed);
    adminCall<CrewSendsReport>("crew-email-sends").then(setSends, failed);
  }, []);
  const asked = tabOf(spot);
  const tab = asked === "announce" && news === "no" ? "inbox" : asked;
  const owner = news !== "no";

  return (
    <>
      {error && (
        <p className="admin__error" role="alert">
          Couldn't load everything: {error}
        </p>
      )}
      {news && news !== "no" && <BannerNow v={news} onDone={setNews} />}
      <div className="adm__msgs3">
        <Window as="section" className="admin__card" aria-labelledby={tab === "announce" ? "admin-announce" : "admin-messages-tab"}>
          <h2 id={tab === "announce" ? "admin-announce" : "admin-messages-tab"} className="admin__h2">
            Write
          </h2>
          <nav className="adm__tabs" aria-label="What to write">
            {TABS.filter((t) => owner || t.id !== "announce").map((t) => (
              <a key={t.id} href={adminHref("messages", t.id)} aria-current={t.id === tab ? "page" : undefined}>
                {t.name}
              </a>
            ))}
          </nav>
          <div className="adm__pane" hidden={tab !== "announce"}>
            <p className="admin__note">One title and one text, to everyone: a banner in the game, an alert, a Discord post, or any mix of them.</p>
            {news && news !== "no" ? <AnnounceForm v={news} onSent={setNews} onDraft={setDraft} /> : <p className="admin__note">Loading…</p>}
          </div>
          <div className="adm__pane" hidden={tab !== "inbox"}>
            {inbox ? <MessageForm player={null} v={inbox} onSent={setInbox} onDraft={setMessage} /> : <p className="admin__note">Loading…</p>}
          </div>
          {tab === "emails" && <Emails sends={sends} owner={owner} onLook={setEmail} />}
        </Window>
        <div className="adm__msgs3-look">
          {tab === "announce" && draft && <AnnounceLook d={draft} />}
          {tab === "inbox" && message && <MessageLook d={message} />}
          {tab === "emails" && <EmailLook out={email} />}
        </div>
        <div className="adm__msgs3-sent">
          <Sent news={news} inbox={inbox} sends={sends} onInbox={setInbox} />
        </div>
      </div>
    </>
  );
}

// ---------- Crew emails (phases 8d-1 and 8d-2) ----------

/** Who said yes, and any of the three emails as any account would get it. They go out by themselves. */
function Emails({ sends, owner, onLook }: { sends: CrewSendsReport | null; owner: boolean; onLook: (out: CrewPreviewResult | null) => void }) {
  const [r, setR] = useState<CrewEmailsReport | null>(null);
  const [kind, setKind] = useState<CrewEmailKind>("halfway");
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const [error, setError] = useState("");
  const [test, setTest] = useState<CrewTestResult | null>(null);
  useEffect(() => {
    adminCall<CrewEmailsReport>("crew-emails").then(setR, (e: Error) => setError(e.message));
  }, []);
  const go = async (send: boolean) => {
    setBusy(true);
    setSaid("");
    setError("");
    setTest(null);
    if (!send) onLook(null);
    try {
      const out = await adminCall<CrewPreviewResult>("crew-email-preview", { kind, account: account.trim() || undefined, send });
      onLook(out);
      if (out.ok && send) setSaid(out.sent ? `Sent to ${out.email.to}. Check the inbox and the spam folder.` : "Local: nothing was sent.");
    } catch (e) {
      // A refusal (no such account) is said where the email would be; a failed send is said here.
      if (send) setError((e as Error).message);
      else onLook({ ok: false, error: (e as Error).message });
    }
    setBusy(false);
  };
  useEffect(() => void go(false), [kind]);
  const plain = async () => {
    setBusy(true);
    setSaid("");
    setError("");
    setTest(null);
    try {
      setTest(await adminCall<CrewTestResult>("crew-email-test", {}));
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <div className="adm__pane">
      <div className="stats__bigs">
        <Big n={r ? int(r.optedIn) : "…"} label="said yes" />
        <Big n={r ? int(r.saidNo) : "…"} label="said no" />
        <Big n={r ? int(r.notAsked) : "…"} label="not asked yet" />
        <Big n={r ? int(r.unsubscribed) : "…"} label="unsubscribed" />
      </div>
      <p className="admin__note">
        {sends && !sends.approved
          ? "The wording (content/crew-emails.json) is a draft: nothing is sent until you approve it."
          : "These go out by themselves, to accounts that said yes: when the probe passes halfway, when the landing burn starts (not to anyone with the game open) and at arrival."}
        {r && ` From ${r.from ?? "crew@onesmallclick.io, which isn't set up here"}.`}
      </p>
      <form
        className="admin__fix"
        onSubmit={(e) => {
          e.preventDefault();
          void go(false);
        }}
      >
        <label className="admin__field">
          <span className="label">Which email</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as CrewEmailKind)}>
            {(Object.keys(KIND_NAMES) as CrewEmailKind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_NAMES[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="admin__field">
          <span className="label">As this account gets it (email, name or id; empty: yours)</span>
          <input value={account} maxLength={200} onChange={(e) => setAccount(e.target.value)} />
        </label>
        <div className="admin__row">
          <PixelButton type="submit" variant="outline" disabled={busy}>
            Show it
          </PixelButton>
          {owner && (
            <>
              <PixelButton disabled={busy} onClick={() => void go(true)}>
                Send it to me
              </PixelButton>
              <PixelButton variant="outline" disabled={busy} onClick={() => void plain()}>
                Send me a plain test
              </PixelButton>
            </>
          )}
        </div>
      </form>
      <p className="admin__note">It's the email as if the moment happened now. Its unsubscribe link is only an example, except in one sent to you.</p>
      {said && (
        <p className="adm__said" role="status">
          {said}
        </p>
      )}
      {test?.ok && (
        <p className="adm__said" role="status">
          {test.preview ? `Local: nothing was sent. It would go to ${test.to}: "${test.preview.subject}".` : `Sent to ${test.to}. Check the inbox and the spam folder.`}
        </p>
      )}
      {test?.ok && test.preview && <pre className="admin__pre">{test.preview.text}</pre>}
      {error && (
        <p className="admin__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------- Everything that was sent ----------

interface SentItem {
  key: string;
  at: number;
  title: string;
  line: string;
  /** What's true of it now, if it matters. */
  tag?: { text: string; tone?: "orange" };
  more: ReactNode;
}
const SHOWN = 8;
type Which = "all" | Tab;

function Sent({ news, inbox, sends, onInbox }: { news: AnnounceView | "no" | null; inbox: AdminMessagesView | null; sends: CrewSendsReport | null; onInbox: (v: AdminMessagesView) => void }) {
  const [which, setWhich] = useState<Which>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const now = Date.now();
  const lists: Record<Tab, SentItem[]> = {
    announce:
      news && news !== "no"
        ? news.recent.map((a) => {
            const live = a.channels.banner && !a.takenDownAt && a.endsAt !== null && now < a.endsAt;
            return {
              key: `a${a.id}`,
              at: a.at,
              title: a.title,
              line: wentTo(a) + (a.pushSent !== null ? ` · ${int(a.pushSent)} alerted` : ""),
              tag: live ? { text: now < (a.startsAt ?? 0) ? "Waiting" : "Up now", tone: "orange" } : a.takenDownAt ? { text: "Taken down" } : undefined,
              more: <AnnounceMore a={a} />,
            };
          })
        : [],
    inbox: (inbox?.messages ?? []).map((m) => ({
      key: `m${m.id}`,
      at: m.at,
      title: m.title,
      line: messageLine(m),
      tag: m.withdrawnAt ? { text: "Withdrawn" } : m.giftStoppedAt ? { text: "Gift stopped" } : undefined,
      more: <MessageMore m={m} tab onDone={onInbox} />,
    })),
    emails: (sends?.rows ?? []).map((s) => ({
      key: `e${s.missionId}${s.kind}`,
      at: s.firstAt,
      title: `${KIND_NAMES[s.kind]} email`,
      line: `Leg ${s.missionId} · ${int(s.sent)} sent${s.queued ? `, ${int(s.queued)} waiting` : ""}${s.failed ? `, ${int(s.failed)} failed` : ""}`,
      more: (
        <p>
          {int(s.sent)} sent, {int(s.queued)} waiting, {int(s.failed)} failed, {int(s.skipped)} skipped.{s.lastSentAt ? ` The last one went ${ago(s.lastSentAt)}.` : ""}
        </p>
      ),
    })),
  };
  const items = (which === "all" ? [...lists.announce, ...lists.inbox, ...lists.emails] : lists[which]).sort((a, b) => b.at - a.at);
  const some = all ? items : items.slice(0, SHOWN);
  const ready = news !== null && inbox !== null && sends !== null;
  return (
    <Window as="section" className="admin__card" aria-labelledby="msg-sent">
      <h2 id="msg-sent" className="admin__h2">
        Sent
      </h2>
      <div className="adm__tabs" role="group" aria-label="Which ones">
        {(
          [
            ["all", "All"],
            ["announce", "Announcements"],
            ["inbox", "Inbox"],
            ["emails", "Emails"],
          ] as [Which, string][]
        )
          .filter(([id]) => id !== "announce" || news !== "no")
          .map(([id, name]) => (
            <button key={id} type="button" aria-pressed={which === id} onClick={() => (setWhich(id), setAll(false))}>
              {name}
            </button>
          ))}
      </div>
      {items.length === 0 && <p className="admin__note">{ready ? "Nothing sent yet." : "Loading…"}</p>}
      <ul className="adm__flagged">
        {some.map((i) => (
          <li key={i.key} className="adm__sent">
            <button type="button" className="adm__sent-head" aria-expanded={open === i.key} onClick={() => setOpen(open === i.key ? null : i.key)}>
              <span className="adm__sent-title">
                <span className="adm__need">{i.title}</span>
                {i.tag && <span className={i.tag.tone ? "adm__tag adm__tag--orange" : "adm__tag"}>{i.tag.text}</span>}
              </span>
              <span className="adm__small">
                {i.line} · {ago(i.at)}
              </span>
            </button>
            {open === i.key && <div className="adm__sent-more">{i.more}</div>}
          </li>
        ))}
      </ul>
      {items.length > SHOWN && (
        <button type="button" className="admin__link adm__more" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show ${items.length - SHOWN} more`}
        </button>
      )}
      {items.length > 0 && <p className="adm__small">Open one to see it all, withdraw it, or undo its gift. Inbox messages are kept for 90 days.</p>}
    </Window>
  );
}
