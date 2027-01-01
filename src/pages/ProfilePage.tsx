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
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BADGE_INFO, KEEPER_IDS, RECRUITER_IDS, ROMAN, type BadgeId } from "../../shared/badges";
import { BETA, betaOpen } from "../../shared/beta";
import type { BoardResult, ProfileInfo, TourInfo } from "../../shared/boards";
import { nextStop, stop as stopById } from "../../shared/campaign";
import { Cabin } from "../components/Cabin";
import { Flag } from "../components/Flag";
import { breakable } from "../components/breakable";
import { GameShell } from "../components/GameShell";
import { MenuIcon, type MenuIconName } from "../components/MenuIcon";
import { PassportStamp, StampAhead } from "../components/PassportStamp";
import { shareText } from "../components/MilestoneMoment";
import { ShareSheet } from "../components/ShareSheet";
import { PixelButton } from "../components/PixelButton";
import { badgeCount, nextBadges } from "../game/badgeGoals";
import { countryName } from "../game/countries";
import { int } from "../game/format";
import { useGame } from "../game/store";
import { Link } from "../router";
import { badgeStill } from "../sprites";
import { useDocumentTitle } from "./useDocumentTitle";
import "./ProfilePage.css";

// /profile: the profile (1j, phase 8b), redrawn in prompt 371 as your cabin over three tabs. Record: your numbers,
// badges, the next ones, the 30-day ping calendar and the passport (a stamp for each leg you pushed on). Locker: the
// cosmetics. Settings: text size, sound, alerts and the community links. A tab's address is /profile#locker.

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path, { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<T>;
}

const TABS = [
  { id: "record", name: "Record", icon: "log" },
  { id: "locker", name: "Locker", icon: "rocket" },
  { id: "settings", name: "Settings", icon: "helmet" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function tabInUrl(): Tab {
  return TABS.find((t) => `#${t.id}` === window.location.hash)?.id ?? "record";
}

function useTab(): [Tab, (t: Tab) => void] {
  const [tab, setTab] = useState(tabInUrl);
  useEffect(() => {
    const sync = () => setTab(tabInUrl());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return [
    tab,
    (t) => {
      const { pathname, search } = window.location;
      window.history.replaceState(null, "", `${pathname}${search}${t === "record" ? "" : `#${t}`}`);
      setTab(t);
    },
  ];
}

function Tabs({ tab, onPick }: { tab: Tab; onPick: (t: Tab) => void }) {
  const list = useRef<HTMLDivElement>(null);
  // The arrow keys, Home and End move between tabs, as screen readers expect.
  const onKey = (e: KeyboardEvent) => {
    const at = TABS.findIndex((t) => t.id === tab);
    const to = { ArrowRight: (at + 1) % TABS.length, ArrowLeft: (at + TABS.length - 1) % TABS.length, Home: 0, End: TABS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    onPick(TABS[to].id);
    list.current?.querySelectorAll("button")[to]?.focus();
  };
  return (
    <div className="profile__tabs" role="tablist" aria-label="Your profile" ref={list} onKeyDown={onKey}>
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`tab-${t.id}`}
          className={t.id === tab ? "profile__tab profile__tab--on" : "profile__tab"}
          aria-selected={t.id === tab}
          aria-controls={`panel-${t.id}`}
          tabIndex={t.id === tab ? 0 : -1}
          onClick={() => onPick(t.id)}
        >
          <MenuIcon name={t.icon} />
          {t.name}
        </button>
      ))}
    </div>
  );
}

/** One of the page's windows: an icon, a title and a short orange note on the right. */
function Panel({ id, icon, title, note, className, children }: { id: string; icon: MenuIconName; title: string; note?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <Window as="section" className={["profile__panel", className].filter(Boolean).join(" ")} aria-labelledby={`${id}-label`}>
      <div className="profile__panel-head">
        <MenuIcon name={icon} />
        <h2 id={`${id}-label`}>{title}</h2>
        {note && <span className="profile__panel-note">{note}</span>}
      </div>
      {children}
    </Window>
  );
}

function Bar({ have, need }: { have: number; need: number }) {
  return (
    <span className="profile__bar" aria-hidden="true">
      <span style={{ width: `${Math.floor((have / need) * 100)}%` }} />
    </span>
  );
}

/** A distance short enough for its tile: "341,008 km", "4.05M km", "13.79B km". */
function tileKm(km: number, u: ReturnType<typeof useUnits>): string {
  if (km < 1e6) return u.dist(km);
  return km < 1e9 ? u.millions(km) : u.millions(km / 1000).replace("M", "B");
}

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** The stops after `id`, in the tour's order; two together where the crew votes between them. */
function stopsAhead(id: string, most: number): string[][] {
  const out: string[][] = [];
  let at = id;
  while (out.length < most) {
    const vote = stopById(at)?.branchVote;
    const next = vote ?? [nextStop(at)?.id].filter((x) => x !== undefined);
    if (next.length === 0) break;
    out.push(next);
    at = next[0];
  }
  return out;
}

interface Tile {
  key: string;
  /** The badge whose medal the tile shows (PixelLab, 24 Nov). */
  badge: BadgeId;
  name: string;
  how: string;
  on: boolean;
}

/** The badge tiles. Signal Keeper and Crew Recruiter are one tile each, showing your highest level (or the first). */
function tiles(have: Set<BadgeId>): Tile[] {
  const top = (ids: BadgeId[]) => [...ids].reverse().find((id) => have.has(id)) ?? ids[0];
  const t = (id: BadgeId, key: string = id): Tile => ({ key, badge: id, name: BADGE_INFO[id].name, how: BADGE_INFO[id].how, on: have.has(id) });
  // Early Beta (prompts 82-83): first, while the beta is on or once you have it. Guests are told to sign in.
  const beta: Tile[] =
    have.has("early-beta") || betaOpen(Date.now())
      ? [{ ...t("early-beta"), how: have.has("early-beta") ? BADGE_INFO["early-beta"].how : BETA.badgeHowGuest }]
      : [];
  const all = [
    ...beta,
    t(top(KEEPER_IDS), "keeper"),
    t("first-ping"),
    t("night-shift"),
    t("halfway"),
    t("clicks-1"),
    t("clicks-2"),
    t("clicks-3"),
    t(top(RECRUITER_IDS), "recruiter"),
    t("voter-30"),
    t("patch"),
  ];
  // Yours first, then the ones still to earn.
  return [...all.filter((x) => x.on), ...all.filter((x) => !x.on)];
}

export function ProfilePage() {
  useDocumentTitle("Profile · OneSmallClick");
  const { player, view, probe } = useGame();
  const units = useUnits();
  const [tab, setTab] = useTab();
  const [info, setInfo] = useState<ProfileInfo | null>(null);
  const [tour, setTour] = useState<TourInfo | null>(null);
  const [board, setBoard] = useState<BoardResult | null>(null);
  const [error, setError] = useState(false);
  const [sharing, setSharing] = useState(false);

  // A first visit that lands here has no crew identity yet, so the server answers 401: ask again once it has one.
  const { known } = player;
  const loaded = info !== null;
  useEffect(() => {
    if (loaded) return;
    let alive = true;
    get<ProfileInfo>("/api/profile")
      .then((p) => {
        if (!alive) return;
        setInfo(p);
        setError(false);
      })
      .catch((e: Error) => alive && (known || e.message !== "401") && setError(true));
    return () => {
      alive = false;
    };
  }, [known, loaded]);

  useEffect(() => {
    let alive = true;
    get<TourInfo>("/api/tour")
      .then((t) => alive && setTour(t))
      .catch(() => alive && setTour({ legs: [] }));
    // Your place this week; the tile keeps its dots if it can't be had.
    get<BoardResult>("/api/leaderboard?board=players&period=week")
      .then((b) => alive && setBoard(b))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const have = new Set(player.badges.map((b) => b.id));
  const shownTiles = tiles(have);
  const earned = shownTiles.filter((x) => x.on);
  const newest = new Map(player.badges.map((b) => [b.id, b.at]));
  const counts = { clicks: player.tapsAll, streak: player.pingStreakDays, recruits: info?.recruits ?? 0 };
  const goals = nextBadges(have, counts, 3);
  const pinged = new Set(info?.pingDays ?? []);
  const keeperLevel = KEEPER_IDS.filter((id) => have.has(id)).length;
  const streak = player.pingStreakDays;
  const days = info?.days ?? Array.from({ length: 30 }, (_, i) => String(i));
  const today = info?.days[info.days.length - 1];
  const stamps = tour?.legs.filter((l) => l.helped) ?? [];
  // The stop the probe is flying to: an empty slot until it arrives.
  const flyingTo = probe.arrivedAt === null ? probe.stop : null;
  const guest = player.known && !player.account;
  const place = board?.places.week;
  const country = info ? info.country : (player.account?.country ?? null);

  const record = (wide: boolean) => (
    <>
      <div className="profile__stats">
        <div className="profile__stat">
          <span className="profile__stat-label">Total pushed</span>
          <span className="profile__stat-value num profile__stat-value--blue">
            {info ? tileKm(info.totalKm, units) : "…"}
          </span>
        </div>
        <div className="profile__stat">
          <span className="profile__stat-label">Today</span>
          <span className="profile__stat-value num">{tileKm(player.kmToday, units)}</span>
        </div>
        <div className="profile__stat">
          <span className="profile__stat-label">Clicks</span>
          <span className="profile__stat-value num">{int(player.tapsAll)}</span>
        </div>
        <div className="profile__stat">
          <span className="profile__stat-label">Pings</span>
          <span className="profile__stat-value num profile__stat-value--orange">{info ? `${pinged.size} / 30` : "…"}</span>
          <span className="profile__stat-label">last 30 days</span>
        </div>
        <Link href="/ranks" className="profile__stat">
          <span className="profile__stat-label">This week</span>
          <span className="profile__stat-value num profile__stat-value--orange">{place ? `#${int(place)}` : board ? "–" : "…"}</span>
          <span className="profile__stat-label">{board && !place ? "no pushes yet" : guest ? "if you sign in" : "in the world"}</span>
        </Link>
      </div>

      <div className="profile__cols">
        <Panel id="badges" icon="trophy" title="Badges" note={`${earned.length} of ${shownTiles.length}`}>
          <ul className="profile__badges">
            {shownTiles.map((b) => {
              const n = b.on ? null : badgeCount(b.badge, counts);
              return (
                <li key={b.key} className={b.on ? "profile__badge profile__badge--on" : "profile__badge"}>
                  <img className="profile__badge-art" src={badgeStill(b.badge).src} alt="" width={64} height={64} />
                  <span className="profile__badge-name">{b.name.replace(/ (?=I{1,2}$)/, "\u00a0")}</span>
                  <span className="profile__badge-how">{b.how}</span>
                  {n && n.have > 0 && <Bar {...n} />}
                  <span className="visually-hidden">{b.on ? "Earned" : "Not earned yet"}</span>
                </li>
              );
            })}
          </ul>
          {info && info.recruits > 0 && (
            <p className="profile__note">
              Your recruits: {int(info.recruits)} · they've pushed {units.dist(info.recruitKm)}
            </p>
          )}
        </Panel>

        <div className="profile__col">
          <Panel id="next" icon="star" title="Next badges">
            {goals.length === 0 ? (
              <p className="profile__note">You've earned every badge. Thank you for flying with us.</p>
            ) : (
              <ul className="profile__goals">
                {goals.map((g) => (
                  <li key={g.id} className="profile__goal">
                    <img className="profile__goal-art" src={badgeStill(g.id).src} alt="" width={64} height={64} />
                    <div className="profile__goal-text">
                      <span className="profile__goal-name">{g.name}</span>
                      {g.need !== undefined && g.have !== undefined && (
                        <span className="profile__goal-count num">
                          {int(g.have)} / {int(g.need)}
                        </span>
                      )}
                      <span className="profile__goal-todo">{g.todo}</span>
                      {g.need !== undefined && g.have !== undefined && <Bar have={g.have} need={g.need} />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            id="pings"
            icon="dish"
            title="Ping history"
            note={`${streak}-day streak${keeperLevel > 0 ? ` · Keeper ${ROMAN[keeperLevel - 1]}` : ""}`}
          >
            <div className="profile__pings" role="img" aria-label={`Pinged on ${pinged.size} of the last 30 days`}>
              {days.map((d) => (
                <span key={d} className={["profile__ping", pinged.has(d) && "profile__ping--on", d === today && "profile__ping--today"].filter(Boolean).join(" ")}>
                  {pinged.has(d) && <MenuIcon name="dish" />}
                </span>
              ))}
            </div>
            <p className="profile__ping-ends" aria-hidden="true">
              <span>{info ? dayFmt.format(new Date(`${info.days[0]}T00:00:00Z`)) : " "}</span>
              <span>Today</span>
            </p>
          </Panel>
        </div>

        <Panel id="passport" icon="map" title="Passport" note={!tour ? "" : stamps.length === 0 ? "No stamps yet" : `${stamps.length} stamp${stamps.length === 1 ? "" : "s"}`} className="profile__panel--full">
          <ul className="profile__passport">
            {stamps.map((l) => (
              <li key={l.missionId}>
                <PassportStamp stop={l.stop} leg={l} />
              </li>
            ))}
            {flyingTo && (
              <li>
                <PassportStamp stop={flyingTo} note={`${Math.floor(view.progress * 100)}% there`} />
              </li>
            )}
            {stopsAhead(probe.stop, Math.max(2, (wide ? 8 : 6) - stamps.length - (flyingTo ? 1 : 0))).map((ids) => (
              <li key={ids.join()}>
                <StampAhead stops={ids} />
              </li>
            ))}
          </ul>
          <p className="profile__note">A stamp for every stop you help the crew reach, in the leg's medal colour.</p>
        </Panel>
      </div>

      {guest && (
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
    </>
  );

  // E4b part 2c: the cosmetics, tap to switch (1j). The sky and the paint change in the cabin's window too.
  const locker = () => (
    <Panel id="cosmetics" icon="rocket" title="Your locker" note="Tap to switch">
      <CosmeticsPicker probeId={view.probeId} />
      <p className="profile__note">Each stop the crew reaches unlocks one for everyone who pushed on the way there.</p>
      <p className="profile__note">
        {crewMissionLine(info?.crewRewarded ?? 0)}. {CREW_RULE}
      </p>
    </Panel>
  );

  const settings = () => (
    <Panel id="settings" icon="helmet" title="Settings">
      <div className="profile__settings">
        <div className="profile__set">
          {/* V1, decision 61: the text-size setting, saved in this browser. */}
          <section className="profile__section" aria-labelledby="text-size-label">
            <h3 id="text-size-label" className="profile__label">
              Text size
            </h3>
            <TextSizeSetting />
            <p className="profile__note">Makes the game's text bigger on this device. The pictures stay the same size.</p>
          </section>
          <AlertsPanel />
        </div>
        <div className="profile__set">
          {/* Phase AU1: sound, saved in this browser (decision 72). */}
          <section className="profile__section" aria-labelledby="sound-label">
            <h3 id="sound-label" className="profile__label">
              Sound
            </h3>
            <SoundSetting />
            <p className="profile__note">Saved on this device. Nothing plays until you tap, and the speaker at the top mutes everything.</p>
          </section>
          <section className="profile__section" aria-labelledby="community-label">
            <h3 id="community-label" className="profile__label">
              Community
            </h3>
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
        </div>
      </div>
    </Panel>
  );

  return (
    <GameShell tab="other">
      {({ wide }) => (
        <main className={wide ? "profile profile--wide" : "profile"} aria-labelledby="profile-title">
          <Window as="header" className="profile__cabin">
            <Cabin
              stop={probe.stop}
              probeId={view.probeId}
              progress={probe.arrivedAt === null ? view.progress : 1}
              earned={earned.map((b) => b.badge).sort((a, b) => (newest.get(b) ?? 0) - (newest.get(a) ?? 0))}
              missing={shownTiles.filter((b) => !b.on).map((b) => b.badge)}
            />
            <div className="profile__head">
              <div className="profile__who">
                <h1 id="profile-title" className="profile__name">
                  {breakable(info?.name || player.name)}
                </h1>
                <p className="profile__sub">
                  {country && <Flag cc={country} />}
                  <span>{info ? `${info.country ? `${countryName(info.country)} · ` : ""}Crew since day ${Math.max(1, view.missionDayAt(info.joinedAt))}` : " "}</span>
                </p>
              </div>
              <div className="profile__actions">
                <PixelButton variant="blue" onClick={() => setSharing(true)} aria-haspopup="dialog">
                  Share my mission card
                </PixelButton>
                <Link href="/sign-in" className="pbtn pbtn--outline">
                  {player.account ? "Account" : "Sign in"}
                </Link>
              </div>
            </div>
          </Window>

          {error && <p className="profile__note">We couldn't load your profile. Please reload the page.</p>}

          <Tabs tab={tab} onPick={setTab} />
          <div id={`panel-${tab}`} className="profile__tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "record" ? record(wide) : tab === "locker" ? locker() : settings()}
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
        </main>
      )}
    </GameShell>
  );
}
