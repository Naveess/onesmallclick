import { withMiles } from "../../shared/units";
import { useUnits } from "../game/units";
import { DISCORD_INVITE, DISCORD_NAME } from "../../shared/community";
import { SocialLinks } from "../components/SocialLinks";
import { AlertsPanel } from "../components/Alerts";
import { TextSizeSetting } from "../components/TextSizeSetting";
import { SoundSetting } from "../components/SoundSetting";
import { CosmeticsPicker } from "../components/CosmeticsPicker";
import { CREW_RULE, crewMissionLine } from "../../shared/crewRewards";
import { LAUNCH, NUDGES, betaLine, ctaLabel, fillNudge, signInHref } from "../game/nudges";
import { Window } from "../components/Window";
import { useEffect, useState } from "react";
import { BADGE_INFO, KEEPER_IDS, RECRUITER_IDS, ROMAN, type BadgeId } from "../../shared/badges";
import { BETA, betaOpen } from "../../shared/beta";
import type { ProfileInfo, TourInfo } from "../../shared/boards";
import { CLICK_BADGES } from "../../shared/clicks";
import { RECRUITER_LEVELS } from "../../shared/share";
import { GameShell } from "../components/GameShell";
import { PassportStamp } from "../components/PassportStamp";
import { shareText } from "../components/MilestoneMoment";
import { ShareSheet } from "../components/ShareSheet";
import { PixelButton } from "../components/PixelButton";
import { PixelIcon, type IconTone } from "../components/PixelIcon";
import type { IconName } from "../components/iconPaths";
import { countryName } from "../game/countries";
import { int } from "../game/format";
import { useGame } from "../game/store";
import { Link } from "../router";
import { badgeStill } from "../sprites";
import { useDocumentTitle } from "./useDocumentTitle";
import "./ProfilePage.css";

// /profile: the profile (1j, phase 8b). Badges, distance, the 30-day ping grid and, from E4b part 2a, the
// passport (a stamp for each leg you pushed on) and, from E4b part 2c, the cosmetics.

async function fetchProfile(): Promise<ProfileInfo> {
  const res = await fetch("/api/profile", { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) throw new Error(`profile ${res.status}`);
  return res.json();
}

async function fetchTour(): Promise<TourInfo> {
  const res = await fetch("/api/tour", { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) throw new Error(`tour ${res.status}`);
  return res.json();
}

interface Tile {
  key: string;
  /** The badge whose medal the tile shows (PixelLab, 24 Nov). */
  badge: BadgeId;
  name: string;
  how: string;
  icon: IconName;
  tone: IconTone;
  on: boolean;
  /** Takes the whole row (Crew Recruiter). */
  wide?: boolean;
}

/**
 * The badge tiles, in the design's order. Signal Keeper is one tile showing your highest level
 * (or what Signal Keeper I needs). Icons are the design's 9×9 ones until the PixelLab sprites exist.
 */
function tiles(have: Set<BadgeId>, info: ProfileInfo | null): Tile[] {
  const keeper = [...KEEPER_IDS].reverse().find((id) => have.has(id));
  const keeperShown = keeper ?? KEEPER_IDS[0];
  // Crew Recruiter I–III (phase S2): one tile that steps up, like Signal Keeper, across the last row.
  const level = RECRUITER_IDS.filter((id) => have.has(id)).length;
  const recruiterShown = RECRUITER_IDS[Math.max(0, level - 1)];
  const n = info?.recruits ?? 0;
  const next = RECRUITER_LEVELS[level];
  const recruitHow =
    n === 0
      ? "Bring in a new player with your crew link: they count once they've played"
      : withMiles(`${int(n)} recruit${n === 1 ? "" : "s"} · they've pushed ${int(info?.recruitKm ?? 0)} km${next ? ` · next level at ${next}` : ""}`);
  const t = (id: BadgeId, icon: IconName, tone: IconTone): Tile => ({
    key: id,
    badge: id,
    name: BADGE_INFO[id].name,
    how: BADGE_INFO[id].how,
    icon,
    tone,
    on: have.has(id),
  });
  // Early Beta (prompts 82-83): across the top, while the beta is on or once you have it. Guests are told to sign in.
  const beta: Tile[] =
    have.has("early-beta") || betaOpen(Date.now())
      ? [{ ...t("early-beta", "star", "orange"), wide: true, how: have.has("early-beta") ? BADGE_INFO["early-beta"].how : BETA.badgeHowGuest }]
      : [];
  return [
    ...beta,
    { ...t(keeperShown, "signal", "orange"), key: "keeper", on: keeper !== undefined },
    t("first-ping", "star", "orange"),
    t("night-shift", "clock", "blue"),
    t("voter-30", "check", "blue"),
    t("halfway", "trophy", "orange"),
    t("patch", "star", "blue"),
    t("clicks-1", "up", "blue"),
    t("clicks-2", "up", "blue"),
    t("clicks-3", "up", "orange"),
    { ...t(recruiterShown, "user", "blue"), key: "recruiter", on: level > 0, how: recruitHow, wide: true },
  ];
}

export function ProfilePage() {
  useDocumentTitle("Profile · OneSmallClick");
  const { player, view, probe } = useGame();
  const units = useUnits();
  const [info, setInfo] = useState<ProfileInfo | null>(null);
  const [tour, setTour] = useState<TourInfo | null>(null);
  const [error, setError] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchProfile()
      .then((p) => alive && setInfo(p))
      .catch(() => alive && setError(true));
    fetchTour()
      .then((t) => alive && setTour(t))
      .catch(() => alive && setTour({ legs: [] }));
    return () => {
      alive = false;
    };
  }, []);

  const have = new Set(player.badges.map((b) => b.id));
  const shownTiles = tiles(have, info);
  const earned = shownTiles.filter((x) => x.on).length;
  const pinged = new Set(info?.pingDays ?? []);
  const keeperLevel = KEEPER_IDS.filter((id) => have.has(id)).length;
  const streak = player.pingStreakDays;
  const today = info?.days[info.days.length - 1];
  const stamps = tour?.legs.filter((l) => l.helped) ?? [];
  // The stop the probe is flying to: an empty slot until it arrives.
  const flyingTo = probe.arrivedAt === null ? probe.stop : null;

  return (
    <GameShell tab="other">
      {({ wide }) => (
        <main className={wide ? "profile profile--wide" : "profile"} aria-labelledby="profile-title">
          <header className="profile__head">
            <div className="profile__avatar">
              <PixelIcon name="user" size={36} tone="blue" />
            </div>
            <div>
              <h1 id="profile-title" className="profile__name">
                {info?.name || player.name}
              </h1>
              <p className="profile__sub">
                {info ? `Crew since day ${Math.max(1, view.missionDayAt(info.joinedAt))} · ${countryName(info.country)}` : " "}
              </p>
            </div>
          </header>

          {error && <p className="profile__note">We couldn't load your profile. Please reload the page.</p>}

          <div className="profile__stats">
            <div className="profile__stat">
              <div className="profile__stat-label">TOTAL PUSHED</div>
              <div className="profile__stat-value num profile__stat-value--blue">{info ? (info.totalKm < 1e6 ? units.dist(info.totalKm) : units.millions(info.totalKm)) : "…"}
              </div>
            </div>
            <div className="profile__stat">
              <div className="profile__stat-label">TODAY</div>
              <div className="profile__stat-value num">
                {units.dist(player.kmToday)}
              </div>
            </div>
            <div className="profile__stat">
              <div className="profile__stat-label">PINGS</div>
              <div className="profile__stat-value num profile__stat-value--orange">{info ? `${pinged.size} / 30` : "…"}</div>
            </div>
          </div>

          <section className="profile__section" aria-labelledby="badges-label">
            <h2 id="badges-label" className="profile__label">
              BADGES · {earned} OF {shownTiles.length}
            </h2>
            <ul className="profile__badges">
              {shownTiles.map((b) => (
                <li
                  key={b.key}
                  className={["profile__badge", b.on && "profile__badge--on", b.wide && "profile__badge--wide"].filter(Boolean).join(" ")}
                >
                  <img className="profile__badge-art" src={badgeStill(b.badge).src} alt="" width={32} height={32} />
                  <span className="profile__badge-name">{b.name}</span>
                  <span className="profile__badge-how">{b.how}</span>
                  <span className="visually-hidden">{b.on ? "Earned" : "Not earned yet"}</span>
                </li>
              ))}
            </ul>
            <p className="profile__note">
              Click badges count all your clicks: {CLICK_BADGES.map((c) => int(c.clicks)).join(", ")}. You've clicked{" "}
              {int(player.tapsAll)} times.
            </p>
          </section>

          <section className="profile__section" aria-labelledby="pings-label">
            <h2 id="pings-label" className="profile__label profile__label--row">
              <span>PING HISTORY · LAST 30 DAYS</span>
              <span className="profile__streak">
                {streak}-DAY STREAK{keeperLevel > 0 ? ` · KEEPER ${ROMAN[keeperLevel - 1]}` : ""}
              </span>
            </h2>
            <div className="profile__pings" role="img" aria-label={`Pinged on ${pinged.size} of the last 30 days`}>
              {(info?.days ?? Array.from({ length: 30 }, (_, i) => String(i))).map((d) => (
                <span
                  key={d}
                  className={[
                    "profile__ping",
                    pinged.has(d) && "profile__ping--on",
                    d === today && "profile__ping--today",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
              ))}
            </div>
            <div className="profile__legend">
              <span>
                <span className="profile__key profile__key--on" />
                Pinged
              </span>
              <span>
                <span className="profile__key" />
                Missed
              </span>
            </div>
          </section>

          <section className="profile__section" aria-labelledby="passport-label">
            <h2 id="passport-label" className="profile__label profile__label--row">
              <span>PASSPORT</span>
              <span>{tour ? `${stamps.length} STAMP${stamps.length === 1 ? "" : "S"}` : ""}</span>
            </h2>
            <ul className="profile__passport">
              {stamps.map((l) => (
                <li key={l.missionId}>
                  <PassportStamp stop={l.stop} leg={l} />
                </li>
              ))}
              {flyingTo && (
                <li>
                  <PassportStamp stop={flyingTo} />
                </li>
              )}
            </ul>
            <p className="profile__note">Stamps come in the medal colour of each leg you pushed on.</p>
          </section>

          {/* E4b part 2c: the cosmetics, tap to switch (1j). */}
          <section className="profile__section" aria-labelledby="cosmetics-label">
            <h2 id="cosmetics-label" className="profile__label">
              COSMETICS · TAP TO SWITCH
            </h2>
            <CosmeticsPicker probeId={view.probeId} />
            <p className="profile__note">Each stop the crew reaches unlocks one for everyone who pushed on the way there.</p>
            <p className="profile__note">{crewMissionLine(info?.crewRewarded ?? 0)}. {CREW_RULE}</p>
          </section>

          <div className="profile__actions">
            <PixelButton variant="blue" onClick={() => setSharing(true)} aria-haspopup="dialog">
              Share my mission card
            </PixelButton>
            <Link href="/sign-in" className="profile__account">
              {player.account ? "Account" : "Sign in"}
            </Link>
          </div>
          {sharing && (
            <ShareSheet
              moment="result"
              text={shareText({
                missionDay: view.missionDay,
                destName: view.destName,
                progress: view.progress,
                kmToday: player.kmToday,
                arrivalAt: view.arrivalAt,
                now: Date.now(),
                cc: info?.country ?? player.account?.country ?? null,
              })}
              title="Share your mission card"
              onClose={() => setSharing(false)}
            />
          )}
          {/* V1, decision 61: the text-size setting, saved in this browser. */}
          <section className="profile__section" aria-labelledby="text-size-label">
            <h2 id="text-size-label" className="profile__label">
              TEXT SIZE
            </h2>
            <TextSizeSetting />
            <p className="profile__note">Makes the game's text bigger on this device. The pictures stay the same size.</p>
          </section>
          {/* Phase AU1: sound, saved in this browser (decision 72). */}
          <section className="profile__section" aria-labelledby="sound-label">
            <h2 id="sound-label" className="profile__label">
              SOUND
            </h2>
            <SoundSetting />
            <p className="profile__note">Saved on this device. Nothing plays until you tap, and the speaker at the top mutes everything.</p>
          </section>
          <section className="profile__section" aria-labelledby="community-label">
            <h2 id="community-label" className="profile__label">
              COMMUNITY
            </h2>
            <p className="profile__note">
              Chat with the crew and follow the big moments on{" "}
              <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer">
                {DISCORD_NAME}
              </a>
              .
            </p>
            <p className="profile__note profile__social">
              Find us on <SocialLinks skip="discord" />
            </p>
          </section>
          <AlertsPanel />
          {player.known && !player.account && (
            // Phase G1: what signing in gives a guest.
            <Window as="section" tone="orange" className="profile__signin" aria-labelledby="profile-signin">
              <h2 id="profile-signin" className="profile__signin-title">
                {NUDGES.profileTitle}
              </h2>
              <ul className="profile__signin-list">
                {NUDGES.profileList.map((line) => (
                  <li key={line}>{line}</li>
                ))}
                {betaLine() && <li>{fillNudge(NUDGES.profileBeta, LAUNCH)}</li>}
              </ul>
              <Link href={signInHref("profile")} className="pbtn pbtn--orange profile__signin-go">
                {ctaLabel(player.emailSignIn)}
              </Link>
            </Window>
          )}
        </main>
      )}
    </GameShell>
  );
}
