import { useEffect, useRef, useState, type ReactNode } from "react";
import { CHANNEL_NAMES, channelHref, crewUrl, previewTitle, type Channel, type Moment } from "../../shared/share";
import { previewPath } from "../../shared/sharePreview";
import { countShare, crewCode } from "../game/share";
import { useGame } from "../game/store";
import { PixelButton } from "./PixelButton";
import { ShareIcon } from "./ShareIcon";
import "./ShareSheet.css";

type Moments = Exclude<Moment, "page">;

interface ShareSheetProps {
  moment: Moments;
  /** What exactly was shared (a milestone's number, a stop, a badge, "mars-12" for a fact), for the link preview. */
  detail?: string;
  /** The message, before the crew link (content/share.json). */
  text: string;
  /** The dialog's heading, e.g. "Share this milestone". */
  title: string;
  /** A picture of its own to save, e.g. the fact's square card. */
  children?: ReactNode;
  /** The buttons under that picture, e.g. "Save image". */
  extra?: ReactNode;
  /** A line from the parent (e.g. the image is saving); otherwise the sheet's own. */
  note?: string | null;
  onClose: () => void;
}

const APPS: Exclude<Channel, "sheet" | "copy">[] = ["wa", "x", "fb", "rd", "tg"];

/** One share kit everywhere (phase S1, decision 28): what your friends will see (the message over the crew link's own
 * preview; prompt 359), the phone's own share sheet first, then WhatsApp, X, Facebook, Reddit, Telegram and Copy.
 * Plain links, no share SDKs. Every link is the sharer's crew link. A modal <dialog>. */
export function ShareSheet({ moment, detail, text, title, children, extra, note, onClose }: ShareSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState<string | null | undefined>(undefined); // undefined while asking
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { player, probe } = useGame();
  const native = typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    let alive = true;
    void crewCode().then((c) => alive && setCode(c));
    return () => {
      alive = false;
    };
  }, []);

  const origin = window.location.origin;
  // Without a code (offline, or no device yet) the link is the game itself: the share still works, uncounted as a crew link.
  const url = (channel: Channel) => (code ? crewUrl(origin, code, moment, channel, detail) : `${origin}/`);
  const ready = code !== undefined;

  const shareNative = async () => {
    countShare(moment, "sheet");
    try {
      await navigator.share({ title: "OneSmallClick", text, url: url("sheet") });
    } catch (err) {
      if ((err as DOMException)?.name !== "AbortError") setStatus("Your phone didn't open its share sheet. Try a button below.");
    }
  };

  const copy = async () => {
    countShare(moment, "copy");
    const all = `${text}\n${url("copy")}`;
    try {
      await navigator.clipboard.writeText(all);
      setCopied(true);
      setStatus("Copied the message and your crew link. Paste it anywhere.");
    } catch {
      setStatus(`Couldn't copy. Your crew link: ${url("copy")}`);
    }
  };

  return (
    <dialog
      ref={ref}
      className={children ? "share-sheet share-kit share-kit--card" : "share-sheet share-kit"}
      aria-labelledby="share-sheet-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close(); // a click on the backdrop
      }}
    >
      <div className="share-sheet__window share-kit__window">
        <header className="share-kit__head">
          <h2 id="share-sheet-title" className="share-kit__title">
            {title}
          </h2>
          <button type="button" className="share-kit__close" aria-label="Close" onClick={() => ref.current?.close()} autoFocus>
            ×
          </button>
        </header>
        <div className="share-kit__body">
          <section className="share-kit__see" aria-labelledby="share-kit-see">
            <h3 id="share-kit-see" className="share-kit__label">
              What your friends will see
            </h3>
            <div className="share-kit__post">
              <p className="share-kit__text">{text}</p>
              <div className="share-kit__link">
                <img src={code === null ? "/share/default.png" : previewPath(moment, detail, probe.stop)} alt="" width={1200} height={630} />
                <p className="share-kit__who">{code === null || !player.name ? "OneSmallClick" : previewTitle(player.name)}</p>
                <p className="share-kit__site">{window.location.host}</p>
              </div>
            </div>
          </section>
          <section className="share-kit__send" aria-label="Send it">
            {native ? (
              <PixelButton
                block
                className="share-kit__phone"
                disabled={!ready}
                onClick={() => void shareNative()}
                icon={<ShareIcon name="phone" />}
              >
                Share from my phone
              </PixelButton>
            ) : (
              <h3 className="share-kit__label">Send it with</h3>
            )}
            <div className="share-kit__apps">
              {APPS.map((c) =>
                ready ? (
                  <a
                    key={c}
                    className="share-kit__app"
                    href={channelHref(c, url(c), text)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => countShare(moment, c)}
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
              <button type="button" className="share-kit__app" disabled={!ready} onClick={() => void copy()}>
                <ShareIcon name="copy" />
                {copied ? "Copied" : CHANNEL_NAMES.copy}
              </button>
            </div>
            <p className="share-sheet__note" aria-live="polite">
              {note ?? status ?? "Friends who open your link land straight in the game."}
            </p>
          </section>
          {(children || extra) && (
            <section className="share-kit__card" aria-labelledby="share-kit-card">
              <h3 id="share-kit-card" className="share-kit__label">
                Or save it as a picture
              </h3>
              {children}
              {extra}
            </section>
          )}
        </div>
      </div>
    </dialog>
  );
}
