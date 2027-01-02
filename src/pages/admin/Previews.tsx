import { useState, type ReactNode } from "react";
import type { CrewPreviewResult } from "../../../shared/crewEmails";
import { AnnounceBanner } from "../../components/AnnounceBanner";
import { Message } from "../../components/Inbox";
import { Window } from "../../components/Window";
import type { AnnounceDraft } from "./Announce";
import type { MessageDraft } from "./Messages";

// Prompt 398 (admin A, stage 4): how what's being written will look where it goes. The banner and the inbox message are
// the game's own components, so they can't drift from the real ones; nothing in a preview can be pressed.

function Look({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Window as="section" className="admin__card" aria-labelledby="msg-look">
      <h2 id="msg-look" className="admin__h2">
        {title}
      </h2>
      {children}
    </Window>
  );
}

const Place = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="adm__look">
    <h3 className="stats__h3">{name}</h3>
    {children}
  </div>
);

export function AnnounceLook({ d }: { d: AnnounceDraft }) {
  const title = d.title.trim() || "Your title";
  const body = d.body.trim() || "Your text";
  const a = { id: 0, level: d.level, title, body, startsAt: 0, endsAt: 0 };
  const off = [!d.banner && "the banner", !d.push && "the phone alert", !d.discord && "the Discord post"].filter(Boolean);
  return (
    <Look title="How it will look">
      {d.banner && (
        <>
          <Place name="In the game, as it first shows">
            <div inert>
              <AnnounceBanner key={`shut${d.level}`} a={a} onClose={() => {}} />
            </div>
          </Place>
          <Place name="…and after More">
            <div inert>
              <AnnounceBanner key={`open${d.level}`} a={a} onClose={() => {}} startOpen />
            </div>
          </Place>
        </>
      )}
      {d.push && (
        <Place name="As a phone alert">
          <div className="adm__alert">
            <img src="/app/app-192.png" alt="" width="40" height="40" />
            <div>
              <p className="adm__small">OneSmallClick · now</p>
              <p className="adm__need">{title}</p>
              <p>{body}</p>
            </div>
          </div>
        </Place>
      )}
      {d.discord && (
        <Place name="On Discord">
          <div className={d.tone === "orange" ? "adm__embed adm__embed--orange" : "adm__embed"}>
            <p className="adm__small">OSC-1 Mission Control · bot</p>
            <p className="adm__need">{title}</p>
            <p>{body}</p>
          </div>
        </Place>
      )}
      {off.length > 0 && <p className="adm__small">Tick {off.join(" or ")} to see {off.length > 1 ? "those" : "that"} too.</p>}
    </Look>
  );
}

export function MessageLook({ d }: { d: MessageDraft }) {
  const [at] = useState(() => Date.now());
  const gift = d.gift && "credits" in d.gift && !d.gift.credits ? null : d.gift;
  return (
    <Look title="How it will look">
      <Place name={d.everyone ? "In every player's inbox" : d.to ? `In ${d.to}'s inbox` : "In their inbox"}>
        <ul className="inbox__list" inert>
          <Message
            m={{ id: 0, title: d.title.trim() || "Your title", body: d.body.trim() || "Your message", at, everyone: d.everyone, read: false, gift, collectedAt: null, giftClosed: false }}
          />
        </ul>
      </Place>
      <p className="adm__small">The envelope at the top of the game shows an orange count until they open it.</p>
    </Look>
  );
}

export function EmailLook({ out }: { out: CrewPreviewResult | null }) {
  return (
    <Look title="How it will look">
      {!out && <p className="admin__note">Loading…</p>}
      {out && !out.ok && (
        <p className="admin__error" role="alert">
          {out.error}
        </p>
      )}
      {out?.ok && (
        <>
          <p>
            <span className="adm__small">Subject</span>
            <br />
            {out.email.subject}
          </p>
          <iframe className="admin__mail" title="The email as it looks" sandbox="" srcDoc={out.email.html} />
          <details className="adm__done">
            <summary>The same in plain text</summary>
            <pre className="admin__pre">{out.email.text}</pre>
          </details>
        </>
      )}
    </Look>
  );
}
