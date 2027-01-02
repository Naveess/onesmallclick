import type { ReactNode } from "react";
import { SETBACK_HOURS_PER_QUIET_HOUR } from "../../shared/mission";
import { longDate } from "../game/format";
import { useUnit } from "../game/units";
import { PingButton } from "./PingButton";
import { ShareNudge } from "./ShareNudge";
import { Window } from "./Window";
import "./SafeMode.css";

interface SafeModeProps {
  /** The invite banner when someone arrived through a crew link (phase S1). */
  banner?: ReactNode;
  wide: boolean;
  quietS: number;
  /** Null while the probe is paused (the date is on hold). */
  arrivalAt: number | null;
  arrivalBeforeAt: number | null;
  setbackMs: number;
  /** The probe is paused for lack of players: the setback waits too. */
  paused: boolean;
  /** Maintenance mode (phase A1c-2). */
  frozen?: boolean;
  /** The flight view in its safe state (decided 2026-11-20, prompt 33: 1f uses the flight view). */
  flight: ReactNode;
  pinged: boolean;
  pinging: boolean;
  onPing: () => void;
}

/** "12 min ago", "3 hours ago", "2 days ago". */
export function ago(s: number): string {
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} min ago`;
  if (s < 2 * 86_400) {
    const h = Math.floor(s / 3600);
    return `${h} hour${h === 1 ? "" : "s"} ago`;
  }
  return `${Math.floor(s / 86_400)} days ago`;
}

/** "+5 DAYS", or hours while it's under two days. */
export function later(ms: number): string {
  const h = ms / 3_600_000;
  if (h < 48) {
    const n = Math.max(1, Math.round(h));
    return `+${n} HOUR${n === 1 ? "" : "S"}`;
  }
  return `+${Math.round(h / 24)} DAYS`;
}

/** The signal's timer at zero, and what a quiet hour costs (shared with Liftoff's safe mode). */
export function SignalLost() {
  return (
    <Window tone="muted" as="section" className="safe__signal" aria-labelledby="safe-signal-label">
      <div>
        <h2 id="safe-signal-label" className="safe__label">
          Signal
        </h2>
        <div className="safe__timer num" role="timer" aria-label="Signal time left 00:00:00">
          00:00:00
        </div>
      </div>
      <p className="safe__rule">Every quiet hour adds about {SETBACK_HOURS_PER_QUIET_HOUR} hours to the trip.</p>
    </Window>
  );
}

/** What one ping does, and asking the crew for it. */
export function WakeNote({ pinged }: { pinged: boolean }) {
  return (
    <>
      <p className="safe__note">
        {pinged
          ? "You've used today's ping. Nothing is lost: one ping from anyone else brings it back."
          : "Nothing is lost. The distance is safe. One ping from anyone brings it back. You have 1 left today."}
      </p>
      <ShareNudge moment="safe" label="Ask the crew to wake it" title="Ask the crew to wake the probe" />
    </>
  );
}

/** Safe mode (1f): the signal was lost. A setback, not game over; one ping from anyone wakes the probe. */
export function SafeMode({
  banner,
  wide,
  quietS,
  arrivalAt,
  arrivalBeforeAt,
  setbackMs,
  paused,
  frozen = false,
  flight,
  pinged,
  pinging,
  onPing,
}: SafeModeProps) {
  const unit = useUnit();
  return (
    <main className={wide ? "safe safe--wide" : "safe"} aria-label="Safe mode">
      <div className="safe__vignette" aria-hidden="true" />
      <h1 className="visually-hidden">Safe mode: the probe has lost its signal</h1>
      {banner}

      <section className="safe__lost" aria-labelledby="safe-lost-label">
        <h2 id="safe-lost-label" className="safe__label">
          Signal lost {ago(quietS)}
        </h2>
        <p className="safe__lede">The probe has gone quiet. We now arrive</p>
        <p className="safe__date">{arrivalAt === null ? "On hold" : longDate(arrivalAt)}</p>
        {setbackMs > 0 && arrivalBeforeAt !== null && (
          <p className="safe__was">
            <s className="safe__old">{longDate(arrivalBeforeAt)}</s>
            <span className="safe__later">{later(setbackMs)}</span>
          </p>
        )}
      </section>

      <div className="safe__flight">
        {flight}
        <p className="safe__foot">
          <span>{frozen ? "Paused for maintenance" : paused ? "Probe idle · waiting for the crew" : "Coasting · thrusters asleep"}</span>
          <span className="num">0 {unit}/s from crew</span>
        </p>
      </div>

      <SignalLost />

      <section className="safe__wake" aria-label="Wake the probe">
        <PingButton onPing={onPing} disabled={pinged || pinging} hint={pinging ? "pinging…" : "wake the probe"} />
        <WakeNote pinged={pinged} />
      </section>
    </main>
  );
}
