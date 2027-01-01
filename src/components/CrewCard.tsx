import { useEffect, useState } from "react";
import { BADGE_INFO, RECRUITER_IDS } from "../../shared/badges";
import {
  CHANNEL_NAMES,
  HOME_SHARE,
  RECRUIT_TAPS,
  channelHref,
  crewUrl,
  nextRecruiter,
  shareMessage,
  type Channel,
  type CrewCardInfo,
} from "../../shared/share";
import { CREW_RULE, crewMissionLine } from "../../shared/crewRewards";
import { countShare, crewCard } from "../game/share";
import { useGame } from "../game/store";
import { useUnits } from "../game/units";
import { PixelButton } from "./PixelButton";
import { MenuIcon } from "./MenuIcon";
import { ShareIcon } from "./ShareIcon";
import { ShareSheet } from "./ShareSheet";
import { Window } from "./Window";
import "./Alerts.css";
import "./CrewCard.css";

// Phase G2 (prompts 220-221): sharing on the home. The Bring your crew card (your crew link with Copy, the apps and
// More for the full share kit as icon tiles like the share window's (prompt 369), your recruits and the next Crew Recruiter badge) and the header's Invite crew button.
// Every link is the player's crew link, counted under its own moment ("card", "header"; the toast's is "nudge").

const T = HOME_SHARE;
const APPS: Exclude<Channel, "sheet" | "copy">[] = ["wa", "x", "fb", "rd", "tg"];
const fill = (t: string, f: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(f[k] ?? `{${k}}`));
const int = (n: number) => n.toLocaleString("en-GB");

let cached: CrewCardInfo | null = null;

/** The home's Bring your crew card. */
export function CrewCard({ wide = false }: { wide?: boolean }) {
  const { view, player } = useGame();
  const units = useUnits();
  const [info, setInfo] = useState<CrewCardInfo | null>(cached);
  const [sheet, setSheet] = useState(false);
  const [status, setStatus] = useState("");
  // Asked once the session is known (a first visit gets its device cookie from /api/session first).
  useEffect(() => {
    if (!player.known) return;
    let alive = true;
    void crewCard().then((c) => {
      if (c) cached = c;
      if (alive && c) setInfo(c);
    });
    return () => {
      alive = false;
    };
  }, [player.known]);

  const origin = window.location.origin;
  const code = info?.code ?? null;
  const message = shareMessage("card", { dest: view.destName });
  const link = (channel: Channel) => (code ? crewUrl(origin, code, "card", channel) : `${origin}/`);
  const shown = code ? `${origin.replace(/^https?:\/\//, "")}/c/${code}` : "Making your crew link…";

  const copy = async () => {
    countShare("card", "copy");
    try {
      await navigator.clipboard.writeText(link("copy"));
      setStatus(T.copied);
    } catch {
      setStatus(`Your crew link: ${link("copy")}`);
    }
  };

  const recruits = info?.recruits ?? 0;
  const next = nextRecruiter(recruits);
  return (
    <Window as="section" tone="blue" className={wide ? "alerts alerts--wide crew-card" : "alerts crew-card"} aria-labelledby="crew-card-label">
      <h2 id="crew-card-label" className="alerts__label">
        {T.cardLabel}
      </h2>
      <p className="alerts__text">{T.cardText}</p>
      <div className="crew-card__link">
        <span className="crew-card__url num" aria-label="Your crew link">
          {shown}
        </span>
        <PixelButton variant="outline" disabled={!code} onClick={() => void copy()}>
          {T.copy}
        </PixelButton>
      </div>
      <div className="crew-card__apps">
        {APPS.map((c) =>
          code ? (
            <a
              key={c}
              className="share-kit__app"
              href={channelHref(c, link(c), message)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => countShare("card", c)}
            >
              <ShareIcon name={c} />
              {CHANNEL_NAMES[c]}
            </a>
          ) : (
            <span key={c} className="share-kit__app" aria-disabled="true">
              <ShareIcon name={c} />
              {CHANNEL_NAMES[c]}
            </span>
          ),
        )}
        <button type="button" className="share-kit__app" onClick={() => setSheet(true)} aria-haspopup="dialog">
          <ShareIcon name="more" />
          {T.more}
        </button>
      </div>
      <p className="alerts__small" aria-live="polite">
        {status ||
          (info
            ? `${recruits > 0 ? fill(T.recruits, { n: int(recruits), km: units.dist(info.recruitKm) }) : T.recruitsNone} ${
                next ? fill(T.next, { left: int(next.left), badge: BADGE_INFO[RECRUITER_IDS[next.level - 1]].name }) : T.top
              }`
            : "")}
      </p>
      <p className="alerts__small">{fill(T.rule, { taps: RECRUIT_TAPS })}</p>
      {info && <p className="alerts__small crew-card__mission">{crewMissionLine(info.rewarded ?? 0)}</p>}
      <p className="alerts__small">{CREW_RULE}</p>
      {sheet && <ShareSheet moment="card" text={message} title={T.inviteTitle} onClose={() => setSheet(false)} />}
    </Window>
  );
}

/** The header's Invite crew on wide screens (on a phone the header is full: the card has it there). */
export function InviteButton() {
  const { view } = useGame();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="game-tools__btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={T.invite} title={T.invite}>
        <MenuIcon name="crew" />
        <span className="game-tools__word">{T.invite}</span>
      </button>
      {open && (
        <ShareSheet moment="header" text={shareMessage("header", { dest: view.destName })} title={T.inviteTitle} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
