import { SoundButton } from "./SoundSetting";
import { FeedbackButton } from "./Feedback";
import { GuestLine } from "./GuestLine";
import { useEffect, useState, type ReactNode } from "react";
import { buyUpgrade, dismissArrival, dismissMoment, dismissWelcome, handOver, isGuest, nudgeToast, useGame } from "../game/store";
import { LAUNCH, NUDGES, betaLine, ctaLabel, dismissedToday, fillNudge, signInHref, toastNudgeUsed, spendToastNudge } from "../game/nudges";
import { int } from "../game/format";
import { ArrivalScreen } from "./ArrivalScreen";
import { AnnounceBanner, closedAnnouncements } from "./AnnounceBanner";
import { bannerLive, bannerShows } from "../../shared/announce";
import { BetaBanner } from "./BetaBanner";
import { InboxButton } from "./Inbox";
import { InviteButton } from "./CrewCard";
import { HOME_SHARE, SHARE_NUDGE_PAUSE_MS, SHARE_NUDGE_TAPS } from "../../shared/share";
import { MaintenanceBanner } from "./MaintenanceBanner";
import { BanScreen, PausedBanner, WarningDialog } from "./Standing";
import { Link } from "../router";
import { SocialLinks } from "./SocialLinks";
import { STILLS } from "../sprites";
import { useTheme } from "../theme";
import { WIDE_QUERY, useMediaQuery } from "../useMediaQuery";
import { HereNow, SafeChip } from "./GameCards";
import { PixelIcon } from "./PixelIcon";
import { Sky } from "./Sky";
import { shown, useCosmetics } from "../game/cosmetics";
import { Toast } from "./Toast";
import { UpgradesSheet } from "./UpgradesSheet";
import { MilestoneMoment } from "./MilestoneMoment";
import { NewProbeReveal, useProbeReveal } from "./NewProbeReveal";
import { WelcomeBack } from "./WelcomeBack";
import "./GameShell.css";
import "./PixelButton.css";

export type GameTab = "mission" | "map" | "log" | "ranks" | "other";

interface GameShellProps {
  tab: GameTab;
  /** `notices` is the guest line and the banner when the page places them itself (the game home on a phone, so THRUST
   * stays above the fold); null when they're already shown under the header. */
  children: (ctx: { wide: boolean; openUpgrades: () => void; notices: ReactNode }) => ReactNode;
  /** The page's sky: "arrival" is the landing burn's dusk (1o, phase D). */
  sky?: "arrival";
}

/** The frame around every game page: sky, header, content, and on phones the tab bar. */
export function GameShell({ tab, children, sky }: GameShellProps) {
  const cosmetics = useCosmetics(); // E4b part 2c: your sky
  const wide = useMediaQuery(WIDE_QUERY);
  const [upgradesOpen, setUpgradesOpen] = useState(false);
  const { probe, player, view, toast, welcome, moment, arrival, connection, now, ready } = useGame();
  const safe = view.safe;
  const reveal = useProbeReveal(ready, view.probeId, probe.stop);
  const openUpgrades = () => setUpgradesOpen(true);
  const guest = isGuest(player); // prompt 287: from the first paint, so the guest chip and line don't push the page
  // Phase A2a: timed out or banned (until it runs out), and the oldest warning still to acknowledge.
  const hold = player.standing.hold && (player.standing.hold.until === null || player.standing.hold.until > Date.now()) ? player.standing.hold : null;
  const warning = hold?.kind === "ban" ? null : (player.standing.warnings[0] ?? null);
  // Phase A2b-2: mission control's announcement. While it's up (and not closed here) it has the Early Beta banner's
  // place; it hides in safe mode and in the signal's final 60 seconds, so THRUST stays where it is.
  const [annClosed, setAnnClosed] = useState(closedAnnouncements);
  const ann = probe.announcement;
  const realNow = Date.now();
  const annHere = bannerLive(ann, realNow) && !annClosed.includes(ann!.id);
  const annShows = bannerShows(ann, realNow, annClosed, { safe, urgent: !safe && view.signalLeftS <= 60 });

  // Phase G1: after real progress (an upgrade, a badge or 500 clicks), one toast a day asks a guest to sign in.
  // Never in safe mode, the signal's last minute, or over another screen or toast.
  const upgraded = Object.values(player.levels).some((l) => l > 0);
  const progressed = upgraded || player.badges.length > 0 || player.tapsAll >= 500;
  const quiet = !safe && view.signalLeftS > 60 && !welcome && !arrival && !moment && toast === null;
  useEffect(() => {
    if (!guest || !player.known || !progressed || !quiet || toastNudgeUsed() || dismissedToday("progress")) return;
    spendToastNudge();
    void fetch("/api/profile", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((p: { totalKm?: number } | null) => {
        const km = Math.max(p?.totalKm ?? 0, player.kmToday);
        nudgeToast({
          title: km >= 1 ? fillNudge(NUDGES.progressTitle, { km: int(km) }) : NUDGES.progressTitleNoKm,
          body: fillNudge(betaLine() ? NUDGES.progressBeta : NUDGES.progressBody, LAUNCH),
          action: { label: ctaLabel(player.emailSignIn), href: signInHref("progress") },
          nudge: "progress",
        });
      })
      .catch(() => {});
  }, [guest, player.known, progressed, quiet]);

  // Phase G2: after 200 taps in a day, one toast offers to share (anyone; the day's one toast nudge, shared with G1's).
  // Never during the landing burn either, and only once the tapping pauses (4 s), so it doesn't land over THRUST mid-tap.
  const tapsEnough = player.tapsToday >= SHARE_NUDGE_TAPS;
  useEffect(() => {
    if (!tapsEnough || !quiet || view.burn || toastNudgeUsed() || dismissedToday("share")) return;
    const t = window.setTimeout(() => {
      if (toastNudgeUsed()) return;
      spendToastNudge();
      nudgeToast({ title: HOME_SHARE.nudgeTitle, body: HOME_SHARE.nudgeBody, share: HOME_SHARE.nudgeButton, nudge: "share" });
    }, SHARE_NUDGE_PAUSE_MS);
    return () => window.clearTimeout(t);
  }, [tapsEnough, quiet, !!view.burn, player.tapsToday]);

  if (welcome) {
    return (
      <>
        <Sky fixed />
        <div className={wide ? "game game--wide" : "game"}>
          <div className="game__main">
            <WelcomeBack welcome={welcome} name={player.name} wide={wide} onClose={dismissWelcome} />
          </div>
        </div>
      </>
    );
  }

  if (arrival) {
    return (
      <>
        <Sky fixed arrival />
        <div className={wide ? "game game--wide" : "game"}>
          <div className="game__main">
            <ArrivalScreen arrival={arrival} wide={wide} onClose={dismissArrival} />
          </div>
        </div>
        <Toast toast={toast} wide={wide} />
      </>
    );
  }

  if (moment) {
    return (
      <>
        <Sky fixed milestone />
        <div className={wide ? "game game--wide" : "game"}>
          <div className="game__main">
            <MilestoneMoment
              reached={moment}
              stopId={moment.stop}
              fromStop={moment.missionId === probe.missionId ? probe.fromStop : undefined}
              wide={wide}
              missionDay={moment.missionId === probe.missionId ? view.missionDayAt(moment.at) : null}
              today={{
                missionDay: view.missionDay,
                destName: view.destName,
                progress: view.progress,
                kmToday: player.kmToday,
                arrivalAt: view.arrivalAt,
                now,
              }}
              onClose={dismissMoment}
            />
          </div>
        </div>
        <Toast toast={toast} wide={wide} />
      </>
    );
  }

  if (reveal.show) {
    return (
      <>
        <Sky fixed />
        <div className={wide ? "game game--wide" : "game"}>
          <div className="game__main">
            <NewProbeReveal probeId={view.probeId} beforeId={reveal.beforeId} stopId={probe.stop} wide={wide} onClose={reveal.done} />
          </div>
        </div>
      </>
    );
  }

  // The guest line and the banner. On the game home on a phone they go under the THRUST dock (the page places them):
  // above it they pushed THRUST behind the tab bar (Impeccable critique, prompt 185). Elsewhere they stay under the header.
  const notices = (
    <>
      {/* Phase L1 (4c): a guest's first visits to the game say what it is. */}
      {tab === "mission" && guest && !hold && !probe.maintenance && (
        <GuestLine probeTag={view.probeTag} destName={view.destName} online={probe.online} />
      )}

      {probe.maintenance ? (
        <MaintenanceBanner message={probe.maintenance.message} />
      ) : hold?.kind === "timeout" ? (
        <PausedBanner hold={hold} signedIn={!!player.account} />
      ) : hold ? null : annHere ? (
        annShows && <AnnounceBanner a={ann!} onClose={() => setAnnClosed(closedAnnouncements())} />
      ) : (
        <BetaBanner signedIn={!!player.account} hasBadge={player.badges.some((b) => b.id === "early-beta")} safe={safe} />
      )}
    </>
  );
  // Maintenance and a time-out say why THRUST is grey, so they stay at the top.
  const lowNotices = tab === "mission" && !wide && !probe.maintenance && hold?.kind !== "timeout";

  return (
    <>
      {tab === "mission" && (
        <a className="skip-link" href="#thrust">
          Skip to THRUST
        </a>
      )}
      <Sky fixed plainLight safe={safe} arrival={sky === "arrival" && !safe} look={shown(cosmetics.inUse, "sky")} />
      <div className={wide ? "game game--wide" : "game"}>
        <div className="game__main">
          <header className={["game-head", wide && "game-head--wide", safe && "game-head--safe"].filter(Boolean).join(" ")}>
            <div className="game-head__brand">
              <p className="game-head__title">
                <Link href="/play">OneSmallClick</Link>
              </p>
              {/* Prompt 337: on wide screens safe mode takes the probe line's place, so the bar never changes width. */}
              {wide && safe ? (
                <SafeChip />
              ) : (
                <p className="game-head__sub">
                  {/* Phase L1: "About", back to the landing page, which says what the game is (a plain link: it isn't part of
                      the app). On wide screens it's in the footer.
                      V1 (prompts 240-241): at 14px "Mission day 20 · About" no longer fits beside "here now" on a phone, so
                      there it's "Day 20 · About", kept together on the second line so About never takes a line of its own. */}
                  {wide ? (
                    <span className="nowrap">
                      {view.probeTag} · Day {view.missionDay}
                    </span>
                  ) : (
                    <>
                      <span className="nowrap">Probe {view.probeTag} ·</span>{" "}
                      <span className="nowrap">
                        Day {view.missionDay} ·{" "}
                        <a href="/?about" className="game-head__about">
                          About
                        </a>
                      </span>
                    </>
                  )}
                </p>
              )}
              {guest && !wide && (
                <Link href={signInHref("chip")} className="game-head__guest">
                  {/* Polish (prompt 299): it breaks as "Guest ·" / "Save progress", never before a lone "progress". */}
                  {NUDGES.chip.split(" · ").map((part, i, all) => (
                    <span key={i} className="game-head__guest-part">
                      {part}
                      {i < all.length - 1 ? " ·" : ""}
                    </span>
                  ))}
                </Link>
              )}
            </div>
            {wide ? (
              // Prompt 337: a solid full-width bar: the phone's five tabs, then the tools as icons, who's here, and you.
              <>
                <nav className="game-nav" aria-label="Game">
                  <Link href="/play" className="game-nav__item" aria-current={tab === "mission" ? "page" : undefined}>
                    <img src={STILLS.earthSmall.src} alt="" width={16} height={16} />
                    Mission
                  </Link>
                  <Link href="/map" className="game-nav__item" aria-current={tab === "map" ? "page" : undefined}>
                    <PixelIcon name="map" size={18} tone="blue" />
                    Map
                  </Link>
                  <button type="button" className="game-nav__item" onClick={openUpgrades} aria-haspopup="dialog">
                    <PixelIcon name="bolt" size={18} tone="blue" />
                    Upgrades
                  </button>
                  <Link href="/log" className="game-nav__item" aria-current={tab === "log" ? "page" : undefined}>
                    <PixelIcon name="log" size={18} tone="blue" />
                    Log
                  </Link>
                  <Link href="/ranks" className="game-nav__item" aria-current={tab === "ranks" ? "page" : undefined}>
                    <PixelIcon name="trophy" size={18} tone="blue" />
                    Ranks
                  </Link>
                </nav>
                <div className="game-tools">
                  {/* Phase G2: invite crew, from any page. */}
                  <InviteButton />
                  {/* Phase AU1: all sound on or off. */}
                  <SoundButton wide />
                  <ThemeLink icon />
                  <InboxButton unread={player.inbox} wide />
                </div>
                <HereNow online={probe.online} idling={probe.idling} wide />
                <Link
                  href={player.account ? "/profile" : signInHref("chip")}
                  className="pbtn pbtn--blue game-nav__signin"
                  aria-label={player.account ? `${player.name}, your profile` : undefined}
                  title={player.account ? "Your profile" : undefined}
                >
                  {player.account && <PixelIcon name="user" size={18} tone="blue" />}
                  {player.account ? (
                    <span className="game-nav__name">{player.name}</span>
                  ) : guest ? (
                    // "Guest · Save progress": narrow windows keep only the last part.
                    NUDGES.chipWide.split(" · ").map((part, i, all) => (
                      <span key={i} className={i < all.length - 1 ? "game-nav__guest" : undefined}>
                        {part}
                        {i < all.length - 1 ? " ·" : ""}
                      </span>
                    ))
                  ) : (
                    "Sign in"
                  )}
                </Link>
              </>
            ) : (
              <div className="game-head__side">
                {safe ? <SafeChip /> : <HereNow online={probe.online} idling={probe.idling} />}
                {/* Phase G2: no Invite crew here: at 375px it pushed the guest chip onto two lines and THRUST down (the card has it). */}
                {/* Prompt 274: the speaker over the envelope, so the row fits a 360px phone (side by side it ran 4px off a 375px screen). */}
                <div className="game-head__stack">
                  {/* Phase AU1: all sound on or off, always in reach. */}
                  <SoundButton />
                  {/* Phase A2b-1: messages from mission control. */}
                  <InboxButton unread={player.inbox} />
                </div>
                {/* Prompt 42: the profile, one tap away on phones (the name button does this on wide screens). */}
                <Link href="/profile" className="game-head__profile" aria-label="Your profile">
                  <PixelIcon name="user" size={18} tone="blue" />
                </Link>
              </div>
            )}
          </header>

          {!lowNotices && notices}

          {hold?.kind === "ban" ? (
            <BanScreen hold={hold} signedIn={!!player.account} />
          ) : (
            children({ wide, openUpgrades, notices: lowNotices ? notices : null })
          )}
          {warning && <WarningDialog warning={warning} />}

          {!wide ? (
            <footer className="game-foot">
              <Link href="/how-to-play">How to play</Link>
              <Link href="/log">Mission log</Link>
              <Link href="/profile">Profile</Link>
              <Link href="/sign-in">{player.account ? "Account" : "Sign in"}</Link>
              <ThemeLink />
              <FeedbackButton signedIn={player.account !== null} autoOpen />
              <SocialLinks />
              {/* Phase 9a: the legal pages, linked from every page. */}
              <span className="game-foot__legal">
                <Link href="/privacy">Privacy</Link>
                <Link href="/terms">Terms</Link>
                <Link href="/contact">Contact</Link>
              </span>
            </footer>
          ) : (
            <footer className="game-foot game-foot--wide">
              <Link href="/how-to-play">How to play</Link>
              <a href="/?about">About OneSmallClick</a>
              <FeedbackButton signedIn={player.account !== null} autoOpen />
              <SocialLinks />
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/contact">Contact</Link>
            </footer>
          )}
        </div>

        {!wide && (
          <nav className="tabbar" aria-label="Game">
            <Link href="/play" className="tabbar__item" aria-current={tab === "mission" ? "page" : undefined}>
              <img src={STILLS.earthSmall.src} alt="" width={16} height={16} />
              Mission
            </Link>
            <Link href="/map" className="tabbar__item" aria-current={tab === "map" ? "page" : undefined}>
              <PixelIcon name="map" size={18} tone={tab === "map" ? "blue" : "muted"} />
              Map
            </Link>
            <button type="button" className="tabbar__item" onClick={openUpgrades} aria-haspopup="dialog">
              <PixelIcon name="bolt" size={18} tone="muted" />
              Upgrades
            </button>
            <Link href="/log" className="tabbar__item" aria-current={tab === "log" ? "page" : undefined}>
              <PixelIcon name="log" size={18} tone={tab === "log" ? "blue" : "muted"} />
              Log
            </Link>
            <Link href="/ranks" className="tabbar__item" aria-current={tab === "ranks" ? "page" : undefined}>
              <PixelIcon name="trophy" size={18} tone={tab === "ranks" ? "blue" : "muted"} />
              Ranks
            </Link>
          </nav>
        )}
      </div>

      <Toast toast={toast} wide={wide} />

      <UpgradesSheet
        open={upgradesOpen}
        onClose={() => setUpgradesOpen(false)}
        player={player}
        live={connection === "live"}
        view={view}
        onBuy={buyUpgrade}
        onHandOver={handOver}
      />
    </>
  );
}

/** The theme switch: a quiet text link in the phone's footer, an icon button in the wide header (`icon`). */
function ThemeLink({ icon }: { icon?: boolean }) {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;
  return (
    <button type="button" className={icon ? "game-tools__btn" : undefined} onClick={toggle} aria-label={label} title={icon ? label : undefined}>
      {icon ? <PixelIcon name={next === "light" ? "sun" : "moon"} size={18} tone="blue" /> : next === "light" ? "Light mode" : "Dark mode"}
    </button>
  );
}
