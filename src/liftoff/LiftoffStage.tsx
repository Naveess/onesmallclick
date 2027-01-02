import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LEVELS, emitThrust, useThrustTaps } from "../components/ThrustFx";
import { StreakHint } from "../components/ThrustFxViews";
import { useThrustInput } from "../components/useThrustInput";
import { sfx } from "../game/sound";
import { takeEffectPress, takeThrustTap } from "../game/tapRate";
import { useUnits } from "../game/units";
import { usePrefersReducedMotion } from "../theme";
import { Liftoff, type Mood } from "./engine";
import { BurnWords, SafeWords, type SafeInfo } from "./MoodWords";
import { useBurnSound, type BurnView } from "../components/LandingBurn";
import type { World } from "./sky";
import "./LiftoffStage.css";

// Liftoff (docs/plan.md "LO"; mock-ups design/mockups/mission-411 and -412): the Mission page's top screen. The sky, the
// probe and the turbine THRUST button are one picture (engine.ts); the words and the button itself are real HTML over it.
// Space stays dark in both themes, so the stage always wears the dark one.

interface LiftoffStageProps {
  wide: boolean;
  /** Waiting on a pilot flame, or circling the planet; safe mode and the burn say so themselves, below. */
  waiting?: "idle" | "orbit" | null;
  /** Safe mode: what it cost, and PING in the button's place. */
  safe?: (SafeInfo & { pinged: boolean; pinging: boolean; onPing: () => void }) | null;
  /** The landing burn, with its bar. */
  burn?: (BurnView & { online: number; destName: string }) | null;
  /** One line (or button) about what's going on, under the big number. */
  state?: ReactNode;
  /** The world below: Earth on the way out, Mars once it's the nearer one. */
  world: World;
  /** The big number, its label and the speed (HomeHero). */
  hero: ReactNode;
  /** Under the hero on desktop: the rates, the next milestone, hot engines. */
  more?: ReactNode;
  frozen: boolean;
  /** One counted tap; returns its km. */
  onThrust: () => number;
  /** What floats over the picture: the lucky comet and its bar. */
  children?: ReactNode;
}

export function LiftoffStage({ wide, waiting = null, safe = null, burn = null, state, world, hero, more, frozen, onThrust, children }: LiftoffStageProps) {
  const root = useRef<HTMLElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLCanvasElement>(null);
  const shaker = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const hub = useRef<HTMLSpanElement>(null);
  const pops = useRef<HTMLDivElement>(null);
  const engine = useRef<Liftoff | null>(null);
  const mood: Mood = safe ? "safe" : burn ? "burn" : (waiting ?? "fly");
  useBurnSound(burn);
  const calm = usePrefersReducedMotion();
  const units = useUnits();
  const wideRef = useRef(wide);
  wideRef.current = wide;

  // The engine, and its size: edge to edge, and down to the shop row (a phone) or the bottom of the window.
  useLayoutEffect(() => {
    const el = root.current!;
    const e = (engine.current = new Liftoff({ root: el, sky: sky.current!, top: top.current!, shaker: shaker.current!, button: button.current!, hub: hub.current!, pops: pops.current! }));
    e.onLayout = ({ x, y, r }) => {
      el.style.setProperty("--lift-x", `${x}px`);
      el.style.setProperty("--lift-y", `${y}px`);
      el.style.setProperty("--lift-r", `${r}px`);
    };
    let frame = 0;
    const fit = () => {
      frame = 0;
      const page = document.documentElement;
      const dock = document.querySelector<HTMLElement>(".dock");
      const docked = dock && getComputedStyle(dock).position === "fixed" ? dock.offsetHeight : 0;
      el.style.setProperty("--lift-w", `${page.clientWidth}px`);
      el.style.setProperty("--lift-above", `${Math.round(el.getBoundingClientRect().top + window.scrollY + docked)}px`);
      e.resize(el.clientWidth, el.clientHeight, wideRef.current, words.current!.offsetTop + words.current!.offsetHeight);
    };
    const soon = () => {
      frame ||= requestAnimationFrame(fit);
    };
    fit();
    const ro = new ResizeObserver(soon);
    for (const box of [el, words.current!, el.closest(".game__main") ?? document.body]) ro.observe(box);
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("resize", soon);
      e.destroy();
      engine.current = null;
    };
  }, [wide]);

  const canPing = safe !== null && !safe.pinged;
  const pinging = safe?.pinging ?? false;
  const down = burn ? Math.max(0, 1 - burn.leftS / 3600) : 0;
  useLayoutEffect(() => engine.current?.setGame({ world, mood, frozen, calm, canPing, pinging, down }), [world, mood, frozen, calm, canPing, pinging, down, wide]);
  useThrustTaps(
    () => {},
    () => engine.current?.endStreak(),
  );

  // The last counted tap's km, so a press past 15 a second shows effects only while taps are really counting (P1b).
  const lastKm = useRef(1);
  const press = (at: { clientX: number; clientY: number } | null) => {
    const box = root.current?.getBoundingClientRect();
    if (frozen || safe || !box || !takeEffectPress()) return;
    const counted = takeThrustTap();
    const km = counted ? onThrust() : 0;
    if (counted) lastKm.current = km;
    if (lastKm.current <= 0) return;
    const hubBox = button.current!.getBoundingClientRect();
    const tap = emitThrust({ x: at ? at.clientX : hubBox.left + hubBox.width / 2, y: at ? at.clientY : hubBox.top + hubBox.height / 2, km });
    if (counted) sfx("turbine", tap.streak);
    engine.current?.tap({
      at: at && { x: at.clientX - box.left, y: at.clientY - box.top },
      // The unit is on the chip and in the shop row; what flies off the wheel is just the number.
      pop: counted ? `+${units.fine(km).replace(/\s\S+$/, "")}` : null,
      streak: tap.streak,
      level: tap.level,
      levelUp: tap.levelUp,
    });
    if (tap.levelUp) {
      sfx("level", tap.level);
      sfx("shock");
    }
    if (counted && !calm) navigator.vibrate?.(tap.levelUp ? [18, 30, 40] : tap.level >= 3 ? 16 : 10);
  };

  const input = useThrustInput({ spaceKey: wide && !safe, touchDown: true, onPress: press, onKey: (down) => hold(down) });
  // The cap stays down while the thumb does, and ticks as it springs back.
  const held = useRef(false);
  const hold = (on: boolean) => {
    if (held.current === on) return;
    held.current = on;
    engine.current?.hold(on && !frozen);
    if (!on && !frozen && !safe) sfx("turbineUp");
  };
  const holdRef = useRef(hold);
  holdRef.current = hold;
  useEffect(() => {
    const up = () => holdRef.current(false);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
    };
  }, []);

  const verb = wide ? "click" : "tap";
  const hint =
    mood === "idle" ? `${verb} to wake` : mood === "orbit" ? (wide ? "click for credits" : "for credits") : mood === "burn" ? (wide ? "burn, burn, burn" : "burn, burn") : wide ? "click or space" : "tap to push";

  return (
    <section ref={root} id="thrust" tabIndex={-1} className={["lift", wide && "lift--wide", `lift--${mood}`, state && "lift--state"].filter(Boolean).join(" ")} aria-label={safe ? "Ping" : "Thrust"} data-theme="dark">
      <div ref={shaker} className="lift__picture" aria-hidden="true">
        <canvas ref={sky} className="lift__canvas" />
        <canvas ref={top} className="lift__canvas" />
      </div>
      <div ref={words} className="lift__words">
        {safe ? <SafeWords {...safe} /> : burn ? <BurnWords burn={burn} online={burn.online} destName={burn.destName} wide={wide} /> : hero}
        {state}
        {more}
      </div>
      {safe ? (
        <button
          key="ping"
          ref={button}
          type="button"
          className={canPing && !frozen ? "lift__button lift__button--ping" : "lift__button lift__button--ping lift__button--frozen"}
          aria-label={safe.pinged ? "Ping, used today" : pinging ? "Ping, sending" : "Ping, wake the probe"}
          disabled={!canPing || pinging}
          onClick={() => {
            engine.current?.call();
            if (!calm) navigator.vibrate?.(18);
            safe.onPing();
          }}
        >
          <span ref={hub} className="lift__hub">
            <span className="lift__word">PING</span>
            <span className="lift__hint">{safe.pinged ? "used today" : pinging ? "calling…" : frozen ? "paused" : wide ? "wake the probe" : "wake it up"}</span>
          </span>
        </button>
      ) : (
        <button
          key="thrust"
          ref={button}
          type="button"
          data-thrust=""
          className={frozen ? "lift__button lift__button--frozen" : "lift__button"}
          aria-label={frozen ? "Thrust, paused" : "Thrust"}
          disabled={frozen}
          onContextMenu={(e) => e.preventDefault()}
          {...input}
          onPointerDown={(e) => {
            input.onPointerDown(e);
            if (e.pointerType !== "mouse" || e.button === 0) hold(true);
          }}
        >
          <span ref={hub} className="lift__hub">
            <span className="lift__word">THRUST</span>
            <span className="lift__hint">{frozen ? "paused" : <StreakHint hint={hint} />}</span>
          </span>
        </button>
      )}
      <RunTotal />
      <div ref={pops} className="lift__pops" aria-hidden="true" />
      {children}
    </section>
  );
}

/** "+48 km": what this streak has added so far, beside the wheel. */
function RunTotal() {
  const units = useUnits();
  const [run, setRun] = useState({ km: 0, n: 0 });
  useThrustTaps(
    (tap) => setRun((r) => ({ km: tap.streak === 1 ? tap.km : r.km + tap.km, n: tap.streak })),
    () => setRun({ km: 0, n: 0 }),
  );
  if (run.n < LEVELS[0].at) return null;
  return <p className="lift__run num">+{units.dist(run.km)}</p>;
}
