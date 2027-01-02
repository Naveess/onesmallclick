import { useId, useState } from "react";
import { LEVEL_INFO, type Announcement } from "../../shared/announce";
import { Window } from "./Window";
import "./BetaBanner.css";
import "./AnnounceBanner.css";

// Phase A2b-2: closing a banner hides that one on this device for good (a new banner still shows). The last few
// closed ids are kept.
const CLOSED_KEY = "osc.announceClosed";

export function closedAnnouncements(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLOSED_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x)) : [];
  } catch {
    return []; // storage blocked: show it
  }
}

function rememberClosed(id: number) {
  try {
    localStorage.setItem(CLOSED_KEY, JSON.stringify([id, ...closedAnnouncements().filter((x) => x !== id)].slice(0, 10)));
  } catch {
    // storage blocked: closed until the next reload
  }
}

/**
 * Mission control's announcement (phase A2b-2), in the Early Beta banner's place while it's up. One line on a phone
 * (the title), opening to the full text; × closes it on this device. GameShell decides when it shows (bannerShows):
 * not in safe mode, and never over THRUST in the signal's final 60 seconds.
 */
export function AnnounceBanner({ a, onClose, startOpen = false }: { a: Announcement; onClose: () => void; /** For the admin's preview. */ startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  const info = LEVEL_INFO[a.level];
  const close = () => {
    rememberClosed(a.id);
    onClose();
  };
  return (
    <Window as="aside" tone={info.tone} className={`beta announce announce--${info.tone}`} aria-labelledby={`${id}-title`}>
      <div className="beta__row">
        <p className={open ? "beta__line" : "beta__line announce__line--shut"}>
          <strong className="beta__label">{info.label}</strong> <span id={`${id}-title`}>{a.title}</span>
        </p>
        <button type="button" className="beta__more" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={`${id}-body`}>
          {open ? "Less" : "More"}
        </button>
        <button type="button" className="beta__close" onClick={close} aria-label="Close this announcement">
          ×
        </button>
      </div>
      {open && (
        <div id={`${id}-body`} className="beta__body">
          <p className="announce__text">{a.body}</p>
        </div>
      )}
    </Window>
  );
}
