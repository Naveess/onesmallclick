import { ShareNudge } from "./ShareNudge";
import { useUnits } from "../game/units";
import { GOAL_BONUS_CAP, type CrewGoal } from "../../shared/goal";
import { LocalTime } from "./LocalTime";
import { KEEPER_DAYS, ROMAN, keeperLevel } from "../../shared/badges";
import { MEDAL_NAMES, type MedalPace } from "../../shared/medals";
import { MEDAL_H, MEDAL_W, medalArt } from "../game/rewardArt";
import { hms, int, longDate, minSec } from "../game/format";
import type { CrewPulse, VoteOption } from "../game/store";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PixelButton } from "./PixelButton";
import { PixelIcon } from "./PixelIcon";
import { UnitToggle } from "./UnitToggle";
import { Window } from "./Window";
import "./GameCards.css";

/* ---------- People here now ---------- */

export function HereNow({ online, idling, wide = false }: { online: number; idling: number | null; wide?: boolean }) {
  return (
    <div className={wide ? "here-now here-now--wide" : "here-now"}>
      <div className="here-now__chip">
        <span className="here-now__dot" aria-hidden="true" />
        <span className="here-now__count num">{int(online)}</span>
        <span className="here-now__word">here now</span>
      </div>
      {wide ? (
        // Prompt 290: on wide screens the line keeps its space (height and width, with a hidden sizer), so its arrival
        // about 1 s after first paint doesn't re-wrap the nav and push the page down.
        <div className="here-now__idling here-now__slot">
          <span className="here-now__sizer" aria-hidden="true">
            + 00,000 thrusters idling
          </span>
          {idling !== null && (
            <span>
              + {int(idling)} thruster{idling === 1 ? "" : "s"} idling
            </span>
          )}
        </div>
      ) : (
        idling !== null && (
          <div className="here-now__idling">
            + {int(idling)} thruster{idling === 1 ? "" : "s"} idling
          </div>
        )
      )}
    </div>
  );
}

/* ---------- Safe mode (1f header) ---------- */

export function SafeChip() {
  return (
    <div className="safe-chip">
      <span className="safe-chip__dot" aria-hidden="true" />
      <span className="safe-chip__word">Safe mode</span>
    </div>
  );
}

/* ---------- Home v3: the one big number (phase H1, design 3a/3b) ---------- */

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** Prompt 314: the arrival date without its year when it's under 300 days away (it can't be mistaken then), so
 * "21.00 km/s crew speed Arrive 13 Sept" stays on one line on a 375px phone and THRUST stays clear of the dock. */
const arriveDate = (at: number) => (at - Date.now() < 300 * 86_400_000 ? dayMonth : shortDate).format(new Date(at)); // dayMonth: with the medal box below

/**
 * "Distance to Mars" in VT323 46px (phone) or 48px (desktop), with the crew speed under it and, on a phone, the
 * arrival date. The KM | MI toggle sits next to it. In orbit it says so instead.
 */
export function HomeHero({
  destName,
  toGo,
  speed,
  arrivalAt,
  orbit,
  wide = false,
  pulse = null,
}: {
  destName: string;
  /** Already formatted in the player's unit ("297,593,600 km"). */
  toGo: string;
  speed: string;
  arrivalAt: number | null;
  orbit: boolean;
  wide?: boolean;
  /** Phase P1d (decision 79): the latest crew pulse; the number glows and "+N crew" shows when it's new. */
  pulse?: CrewPulse | null;
}) {
  const units = useUnits();
  const heroRef = useRef<HTMLElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  // Only a pulse that just happened shows (not the last one again when the page comes back).
  const fresh = pulse !== null && !orbit && performance.now() - pulse.at < 1_000;
  const [spot, setSpot] = useState<{ n: number; top: number; height: number; right: number } | null>(null);
  // "+N crew" sits at the right end of the first line with room for it: the crew speed's, the arrival date's or the
  // number's. With none (a narrow phone at a big text size), only the number glows. It never moves anything.
  useLayoutEffect(() => {
    const hero = heroRef.current;
    const tag = tagRef.current;
    if (!fresh || !hero || !tag) return;
    const box = hero.getBoundingClientRect();
    const need = tag.offsetWidth + 14;
    // Each line's text: the number's <p> is as wide as the hero, so its width is its text's; its height is its line's.
    const rectOf = (sel: string) => {
      const el = hero.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width <= 0) return null;
      if (sel !== ".hero__num" && sel !== ".hero__label") return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
      const text = document.createRange();
      text.selectNodeContents(el);
      const t = text.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: t.left, right: t.right };
    };
    const all = [".hero__num", ".hero__crew", ".hero__label", ".hero__arrive", ".hero__units"].map(rectOf);
    // Try the number's line, the crew speed's, the label's (beside KM | MI), then the date's: the first with a gap.
    for (const line of all.slice(0, 4)) {
      if (!line) continue;
      const items = all.filter((o) => o && o.top < line.bottom - 1 && o.bottom > line.top + 1).sort((x, y) => x!.left - y!.left);
      const textEnd = Math.max(...items.filter((o) => o !== all[4]).map((o) => o!.right));
      const stop = items.find((o) => o!.left >= textEnd)?.left ?? box.right;
      if (stop - textEnd >= need) {
        setSpot({ n: pulse.n, top: line.top - box.top, height: line.bottom - line.top, right: box.right - stop + (stop === box.right ? 2 : 8) });
        return;
      }
    }
    setSpot(null);
  }, [fresh, pulse?.n, pulse]);
  const show = fresh && spot?.n === pulse?.n;
  // A second after the pulse, draw again so it ends on time even when nothing else changes.
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!fresh) return;
    const timer = setTimeout(() => redraw((x) => x + 1), Math.max(0, 1_000 - (performance.now() - pulse.at)) + 20);
    return () => clearTimeout(timer);
  }, [fresh, pulse]);

  return (
    <section ref={heroRef} className={wide ? "hero hero--wide" : "hero"} aria-labelledby="hero-label">
      <div className="hero__top">
        <h2 id="hero-label" className="hero__label">
          {orbit ? `In orbit at ${destName}` : `Distance to ${destName}`}
        </h2>
        <UnitToggle className="hero__units" />
      </div>
      <p key={fresh ? `num-${pulse.n}` : "num"} className={fresh ? "hero__num hero__num--pulse num" : "hero__num num"}>
        {orbit ? "Arrived" : toGo}
      </p>
      <p className="hero__sub">
        <span className="hero__crew">
          <span className="hero__speed num">{speed}</span> crew speed
        </span>
        {!wide && !orbit && (
          <span className="hero__arrive">
            Arrive <span className="hero__date num">{arrivalAt === null ? "on hold" : arriveDate(arrivalAt)}</span>
          </span>
        )}
      </p>
      {fresh && (
        // Decorative (the number itself says how far): screen readers would hear it every second.
        <span
          key={`tag-${pulse.n}`}
          ref={tagRef}
          aria-hidden="true"
          className={show ? "hero__crew-tag hero__crew-tag--on num" : "hero__crew-tag num"}
          style={show && spot ? { top: spot.top, height: spot.height, right: spot.right } : undefined}
        >
          +{units.dist(pulse.km)} crew
        </span>
      )}
    </section>
  );
}

/* ---------- Live arrival estimate ---------- */

/** "We arrive at this pace on 16 February 2027", with your taps' share and the medal pace (3b's card).
 * `arrivalAt` is null while the probe is paused for lack of players (decision 5): the date is on hold. */
export function ArrivalEstimate({
  arrivalAt,
  savedS,
  orbit = null,
  pace = null,
  frozen = false,
}: {
  arrivalAt: number | null;
  savedS: number;
  /** In orbit (phase 8c): when we arrived, and a way back to the credits. */
  orbit?: { at: number; destName: string; onCredits: () => void } | null;
  /** The medal we're on pace for (E4b part 1); null hides the line. */
  pace?: MedalPace | null;
  /** Maintenance mode (phase A1c-2): the estimate is on hold because mission control paused the game. */
  frozen?: boolean;
}) {
  if (orbit) {
    return (
      <Window as="section" tone="orange" className="arrival" aria-labelledby="arrival-label">
        <h2 id="arrival-label" className="arrival__label">
          {orbit.destName} orbit reached. We arrived on
        </h2>
        <p className="arrival__date">{longDate(orbit.at)}</p>
        <button type="button" className="arrival__credits" onClick={orbit.onCredits}>
          Watch the credits again
        </button>
      </Window>
    );
  }
  return (
    <Window as="section" className="arrival" aria-labelledby="arrival-label">
      <h2 id="arrival-label" className="arrival__label">
        {frozen ? "Paused for maintenance" : arrivalAt === null ? "The probe is idle, so there's no date yet." : "We arrive at this pace on"}
      </h2>
      <p className="arrival__date">{arrivalAt === null ? "On hold" : longDate(arrivalAt)}</p>
      <p className="arrival__saved">
        <PixelIcon name="up" size={9} tone="blue" />
        {/* Prompt 185: no "0 min 0 s sooner" before your first tap. */}
        {savedS >= 1 ? `Your taps today: ${minSec(savedS)} sooner` : "Tap THRUST to bring this date closer"}
      </p>
      {pace && <MedalPaceLine pace={pace} />}
    </Window>
  );
}

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** The design's medal box: "Gold if we arrive by 14 Feb · on pace for Silver", a bar, and the days to go. */
function MedalPaceLine({ pace }: { pace: MedalPace }) {
  const { medal, target } = pace;
  // Prompt 185: "134.7 days to Silver" read like a countdown; it's the time the crew has to make up.
  const gap = medal === "gold" ? "top tier · hold it" : `${pace.gapDays.toFixed(1)} days to make up`;
  return (
    <div className="pace">
      <p className="pace__line">
        <img className="pace__medal" src={medalArt(medal)} alt="" width={MEDAL_W} height={MEDAL_H} />
        <span>
          <span className={`pace__name pace__name--${medal}`}>On pace for {MEDAL_NAMES[medal]}</span>
          {medal !== "gold" && <> · {MEDAL_NAMES[target]} if we arrive by {dayMonth.format(new Date(pace.targetBy))}</>}
        </span>
      </p>
      <div className="pace__row">
        <div className="pace__bar" aria-hidden="true">
          <div className={`pace__fill pace__fill--${target}`} style={{ width: `${Math.round(pace.bar * 100)}%` }} />
        </div>
        <span className="pace__gap num">{gap}</span>
      </div>
    </div>
  );
}

/* ---------- Keep the signal alive ---------- */

interface SignalCardProps {
  leftS: number;
  urgent: boolean;
  pinged: boolean;
  /** A ping is on its way (bot check, then the server). */
  pinging?: boolean;
  streakDays: number;
  onPing: () => void;
  wide?: boolean;
}

export function SignalCard({ leftS, urgent, pinged, pinging = false, streakDays, onPing, wide = false }: SignalCardProps) {
  const days = `${streakDays} day${streakDays === 1 ? "" : "s"}`;
  // Your Signal Keeper level from today's streak (phase 8b: 3 / 7 / 21 / 30 days).
  const level = keeperLevel(streakDays);
  const nextDays = level < KEEPER_DAYS.length ? KEEPER_DAYS[level] - streakDays : 0;
  // Before Signal Keeper I it's just a streak (prompt 40: "Signal Keeper I · 1 day to I" read as if you had it).
  const keeperName = level > 0 ? `Signal Keeper ${ROMAN[level - 1]}` : "Ping streak";
  const toNext = `${nextDays} day${nextDays === 1 ? "" : "s"} to ${level > 0 ? ROMAN[level] : "Signal Keeper I"}`;
  const keeperNote =
    level === KEEPER_DAYS.length ? `${streakDays}-day ping streak · top level` : `${streakDays}-day ping streak · ${toNext}`;
  const timer = (
    <div
      className={urgent ? "signal__timer signal__timer--urgent" : "signal__timer"}
      role="timer"
      aria-label="Signal time left"
    >
      {hms(leftS)}
      {leftS > 86_400 && (
        <span className="signal__when">
          runs out <LocalTime at={Math.round((Date.now() + leftS * 1000) / 60_000) * 60_000} utc={false} />
        </span>
      )}
    </div>
  );
  const pingIcon = <PixelIcon name={pinged ? "check" : "signal"} size={18} tone={urgent && !wide ? "orange" : "blue"} />;

  if (wide) {
    return (
      <Window as="section" className="signal signal--wide" aria-labelledby="signal-label">
        <h2 id="signal-label" className="signal__label">
          <PixelIcon name="signal" size={18} tone="orange" />
          Signal goes quiet in
        </h2>
        {timer}
        <p className="signal__note">If this hits zero the probe goes quiet. Anyone can reset it, once a day each.</p>
        <PixelButton className="signal__ping" onClick={onPing} disabled={pinged || pinging} icon={pingIcon}>
          {pinged ? "Pinged · next one tomorrow" : pinging ? "Pinging…" : "Ping · 1 left today"}
        </PixelButton>
        <div className="signal__badge">
          <PixelIcon name="star" size={18} tone="orange" />
          <div>
            <div className="signal__badge-name">{keeperName}</div>
            <div className="signal__badge-note">{keeperNote}</div>
          </div>
        </div>
      </Window>
    );
  }

  return (
    <Window as="section" className={urgent ? "signal signal--urgent" : "signal"} aria-labelledby="signal-label">
      <div className="signal__info">
        <h2 id="signal-label" className="signal__label">
          {urgent ? "Signal fading · Ping now" : "Signal goes quiet in"}
        </h2>
        {timer}
        <div className="signal__streak">
          <PixelIcon name="star" size={9} tone="orange" />
          {level > 0
            ? `${keeperName} · ${days}`
            : streakDays === 0
              ? "Ping today to start a streak"
              : `${days} streak · Keeper I at ${KEEPER_DAYS[0]}`}
        </div>
      </div>
      <PixelButton
        className="signal__ping"
        variant={urgent ? "orange" : "blue"}
        onClick={onPing}
        disabled={pinged || pinging}
        icon={pingIcon}
      >
        {pinged ? "Pinged" : pinging ? "Pinging…" : "Ping"}
      </PixelButton>
    </Window>
  );
}

/* ---------- Today's crew vote ---------- */

interface VoteCardProps {
  question: string;
  options: VoteOption[];
  total: number;
  mine: number | null;
  leftS: number;
  /** When the round closes (phase Q1a: shown in the player's own time). */
  closesAt?: number;
  onVote: (index: number) => void;
  /** A vote is on its way, or there's no line to the probe. */
  busy?: boolean;
  wide?: boolean;
}

export function VoteCard({ question, options, total, mine, leftS, closesAt, onVote, busy = false, wide = false }: VoteCardProps) {
  return (
    <Window as="section" className={wide ? "vote vote--wide" : "vote"} aria-labelledby="vote-label">
      <div className="vote__head">
        <h2 id="vote-label" className="vote__label">
          {wide && <PixelIcon name="check" size={18} tone="blue" />}
          Crew vote
        </h2>
        <span className="vote__left" aria-label={`Closes in ${hms(leftS)}`}>
          {wide ? hms(leftS) : `${hms(leftS)} left`}
        </span>
      </div>
      <p className="vote__question">{question}</p>
      <ul className="vote__options">
        {options.map((o, i) => {
          const pct = total > 0 ? Math.round((o.votes / total) * 100) : 0;
          const isMine = mine === i;
          return (
            <li key={o.id}>
              <button
                type="button"
                className={isMine ? "vote__option vote__option--mine" : "vote__option"}
                style={{
                  background: `linear-gradient(90deg, ${isMine ? "var(--vote-bar-picked)" : "var(--vote-bar)"} ${pct}%, transparent ${pct}%)`,
                }}
                onClick={() => onVote(i)}
                disabled={mine !== null || busy}
                aria-busy={busy && mine === null}
                aria-pressed={isMine}
              >
                <span className="vote__text">
                  <span>{o.label}</span>
                  {isMine && <span className="vote__mine">Your vote</span>}
                </span>
                <span className="vote__pct">{pct}%</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="vote__foot">
        {total === 0 ? "Be the first to vote today" : `${int(total)} vote${total === 1 ? "" : "s"}`} · result goes in the mission
        log
        {closesAt !== undefined && (
          <>
            <br />
            Closes <LocalTime at={closesAt} />
          </>
        )}
      </p>
    </Window>
  );
}

/* ---------- The daily crew goal (phase Q1a) ---------- */

/** "Crew goal today: 12,800 of 20,000 km, 64%": the crew's km today against the target set at 00:00 UTC. */
export function GoalCard({ goal, destName, wide = false }: { goal: CrewGoal; destName: string; wide?: boolean }) {
  const pct = Math.min(100, Math.floor((goal.km / Math.max(1, goal.targetKm)) * 100));
  const reached = goal.reachedAt !== null;
  // Prompt 185: past twice the goal the bar can't show it, so the number does ("8× goal").
  const times = Math.floor(goal.km / Math.max(1, goal.targetKm));
  const units = useUnits();
  return (
    <Window as="section" tone={reached ? "orange" : "blue"} className={wide ? "goal goal--wide" : "goal"} aria-labelledby="goal-label">
      <div className="goal__head">
        <h2 id="goal-label" className="goal__label">
          {wide && <PixelIcon name="trophy" size={18} tone="orange" />}
          {reached ? "Crew goal reached" : "Crew goal today"}
        </h2>
        <span className="goal__pct num">{times >= 2 ? `${times}× goal` : `${pct}%`}</span>
      </div>
      <div
        className="goal__bar"
        role="progressbar"
        aria-label="Crew goal today"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className={reached ? "goal__fill goal__fill--reached" : "goal__fill"} style={{ width: `${pct}%` }} />
      </div>
      <p className="goal__nums num">
        {units.of(goal.km, goal.targetKm)}
      </p>
      <p className="goal__note">
        {reached ? (
          <>
            Reached at <LocalTime at={goal.reachedAt!} utc={false} />. Everyone who pushed today gets 10% of their km
            today as credits (up to {int(GOAL_BONUS_CAP)}), paid at 00:00 UTC.
          </>
        ) : (
          <>Reach it together and everyone who pushed today gets 10% of their km today as credits (up to {int(GOAL_BONUS_CAP)}).</>
        )}
      </p>
      {reached && (
        <ShareNudge
          moment="goal"
          variant="orange"
          fill={{ target: goal.targetKm, dest: destName }}
          label="Share the goal"
          title="Share today's crew goal"
        />
      )}
    </Window>
  );
}

/* ---------- Ad slot placeholder ---------- */

export function AdSlot({ width, height, wide = false }: { width: number; height: number; wide?: boolean }) {
  return (
    <aside className={wide ? "ad-slot ad-slot--wide" : "ad-slot"} aria-label="Advertisement">
      <div className="ad-slot__label" aria-hidden="true">
        Advertisement
      </div>
      <div className="ad-slot__box" style={{ width, height }}>
        AD SLOT · {width}×{height}
      </div>
    </aside>
  );
}
