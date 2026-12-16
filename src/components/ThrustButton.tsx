import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { usePrefersReducedMotion } from "../theme";
import { PixelIcon } from "./PixelIcon";
import { sfx } from "../game/sound";
import { takeEffectPress, takeThrustTap } from "../game/tapRate";
import { LEVELS, emitThrust, useThrustTaps, type ThrustTap } from "./ThrustFx";
import { StreakHint, ThrustWaves } from "./ThrustFxViews";
import "./ThrustButton.css";

interface ThrustButtonProps {
  /** Called on every tap; returns the km it added, for the "+km" popup. */
  onThrust: () => number;
  /** md: 184px button · lg: 240px (the landing burn, /kit) · home: 168px (3a phone) · homeLg: 212px (3b desktop). */
  size?: "md" | "lg" | "home" | "homeLg";
  /** Small line under THRUST. */
  hint?: string;
  /** Let the Space bar press THRUST from anywhere on the page (the wide layout). */
  spaceKey?: boolean;
  /** Maintenance mode (phase A1c-2): greyed out, and taps do nothing. */
  frozen?: boolean;
}

// Fast tapping could make hundreds of particles; cap what's on screen at once.
const MAX_PARTICLES = 60;
// At most this many "+km" popups at once; a new one replaces the oldest, so every tap shows its number.
const MAX_POPUPS = 6;
const PARTICLE_COLOURS = ["var(--text-blue)", "var(--text)", "var(--text-blue-bright)", "var(--text-orange)"];

/** The big THRUST button, with the design's particles and "+km" popup (both off with reduced motion). */
export function ThrustButton({ onThrust, size = "md", hint = "tap to push", spaceKey = false, frozen = false }: ThrustButtonProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const live = useRef({ particles: 0 });
  const popups = useRef<{ el: HTMLElement; anim: Animation }[]>([]);
  // True when a mouse press already fired THRUST, so the click that follows doesn't count twice.
  const mousePressed = useRef(false);
  const reduceMotion = usePrefersReducedMotion();
  // Prompt 191: arcade THRUST (streaks, shock waves, the deeper press) on the game home only, not the landing burn.
  const arcade = size === "home" || size === "homeLg";
  const level = useRef(0);
  useThrustTaps(
    () => {},
    () => {
      level.current = 0;
      if (hostRef.current) delete hostRef.current.dataset.level;
    },
  );

  /** at: where the tap landed, in the host's own pixels (phase H1: the "+km" pops up there); null = the middle (keyboard). */
  /** number: false for a press past the counted 15 a second (P1b): its sparks, but no "+km". */
  const burst = (km: number, at: { x: number; y: number } | null, tap: ThrustTap | null = null, number = true) => {
    const host = hostRef.current;
    if (!host || reduceMotion) return;
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    const x = at ? at.x : w / 2;
    const y = at ? at.y : h / 2;

    // Pixel sparks fly up from where you tapped (design: 650–1000 ms, steps(9)). Home v3: a few, not ten.
    // Arcade: two more for each streak level.
    const sparks = (at ? 5 : 10) + (tap ? tap.level * 2 : 0);
    for (let i = 0; i < sparks && live.current.particles < MAX_PARTICLES; i++) {
      const p = document.createElement("span");
      const z = i % 3 ? 4 : 6;
      p.className = "thrust__particle";
      p.style.cssText = `left:${Math.round(x - z / 2 + (Math.random() - 0.5) * 24)}px;top:${Math.round(y - z / 2)}px;width:${z}px;height:${z}px;background:${PARTICLE_COLOURS[i % 4]}`;
      host.appendChild(p);
      live.current.particles++;
      const dx = Math.round((Math.random() - 0.5) * 120);
      const dy = -Math.round(110 + Math.random() * 120);
      p.animate(
        [
          { transform: "translate(0,0)", opacity: 1 },
          { transform: `translate(${dx}px,${dy}px)`, opacity: 0 },
        ],
        { duration: 650 + Math.random() * 350, easing: "steps(9)" },
      ).onfinish = () => {
        p.remove();
        live.current.particles--;
      };
    }

    // "+12 km" rises and fades (design: 800 ms, steps(8)).
    if (number && popups.current.length >= MAX_POPUPS) {
      const oldest = popups.current.shift();
      oldest?.anim.cancel();
      oldest?.el.remove();
    }
    if (number) {
      const t = document.createElement("span");
      t.className = "thrust__popup";
      t.textContent = `+${km} km`;
      t.style.left = `${Math.round(x)}px`;
      t.style.top = `${Math.round(y - 34)}px`;
      host.appendChild(t);
      const anim = t.animate(
        [
          { transform: "translate(-50%,0)", opacity: 1 },
          { transform: "translate(-50%,-40px)", opacity: 0 },
        ],
        { duration: 800, easing: "steps(8)" },
      );
      const entry = { el: t, anim };
      popups.current.push(entry);
      anim.onfinish = () => {
        t.remove();
        popups.current = popups.current.filter((x) => x !== entry);
      };
    }

    // Arcade: reaching Boost, Overdrive or Max Q pops the level's name above THRUST.
    if (tap?.levelUp) {
      const l = document.createElement("span");
      l.className = "thrust__popup thrust__popup--level";
      l.textContent = `${LEVELS[tap.level - 1].name}!`;
      l.style.left = "50%";
      l.style.top = "-6px";
      host.appendChild(l);
      l.animate(
        [
          { transform: "translate(-50%,8px) scale(1.5)", opacity: 1 },
          { transform: "translate(-50%,0) scale(1)", opacity: 1, offset: 0.3 },
          { transform: "translate(-50%,-30px) scale(1)", opacity: 0 },
        ],
        { duration: 1000, easing: "steps(10)" },
      ).onfinish = () => l.remove();
    }
  };

  // P1b: the last counted tap's km, so a press past 15 a second shows effects only while taps are really counting.
  const lastKm = useRef(1);
  const press = (at: { x: number; y: number } | null = null) => {
    if (frozen) return;
    // P1b (decision 77): every real press up to ~25 a second gets the effects; only MAX_TAPS_PER_S (15) a second
    // count (F2), and only those show a "+km", play the per-tap sound and buzz. The screen never claims a tap that
    // didn't count.
    if (!takeEffectPress()) return;
    const counted = takeThrustTap();
    const km = counted ? onThrust() : 0;
    if (counted) lastKm.current = km;
    if (km > 0) sfx("thrust"); // phase AU1: a soft puff, at most every 80 ms
    const host = hostRef.current;
    if (!counted && (lastKm.current <= 0 || !arcade || !host)) return;
    if (!arcade || km <= 0 || !host) {
      if (counted) burst(km, at);
      return;
    }
    // Arcade (prompt 191): count the streak and tell the dock and the waves, in viewport pixels.
    const r = host.getBoundingClientRect();
    const tap = emitThrust({ x: r.left + (at ? at.x : r.width / 2), y: r.top + (at ? at.y : r.height / 2), km });
    if (tap.level !== level.current) {
      level.current = tap.level;
      if (tap.level > 0) host.dataset.level = String(tap.level);
    }
    burst(km, at, tap, counted);
    if (tap.levelUp) {
      sfx("level", tap.level);
      sfx("shock");
    }
    if (!reduceMotion) {
      // A deeper stepped press, deeper again at each level.
      const d = 6 + tap.level;
      buttonRef.current?.animate(
        [{ transform: "translateY(0)" }, { transform: `translateY(${d}px) scale(${0.95 - tap.level * 0.005})` }, { transform: "translateY(2px) scale(0.98)" }, { transform: "translateY(0)" }],
        { duration: 200, easing: "steps(4, end)" },
      );
    }
    if (counted) navigator.vibrate?.(tap.levelUp ? [20, 40, 30] : 8);
  };
  const where = (e: { clientX: number; clientY: number }) => {
    const r = hostRef.current?.getBoundingClientRect();
    return r ? { x: e.clientX - r.left, y: e.clientY - r.top } : null;
  };

  // A mouse fires THRUST the moment it goes down, not on release, so the "+km" appears straight away.
  // Touch still fires on the click (on release), so a scroll that starts on THRUST doesn't count.
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    mousePressed.current = e.pointerType === "mouse" && e.button === 0;
    if (mousePressed.current) press(where(e));
  };
  // Phase F2: Enter and Space on the focused button are THRUST's own: one tap on the key going down, none on its
  // auto-repeat, and the next only after the key comes up. The browser's own click (Enter repeats ~30 a second) is
  // stopped by preventDefault.
  const keyDown = useRef(false);
  const isThrustKey = (e: ReactKeyboardEvent) => e.key === "Enter" || e.key === " " || e.code === "Space";
  const flash = () => {
    const b = buttonRef.current;
    if (!b) return;
    b.classList.add("is-pressed");
    window.setTimeout(() => b.classList.remove("is-pressed"), 90);
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!isThrustKey(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat || keyDown.current) return;
    keyDown.current = true;
    press(null);
    flash();
  };
  const onKeyUp = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!isThrustKey(e)) return;
    e.preventDefault(); // Space would otherwise click on release
    keyDown.current = false;
  };
  const onBlur = () => {
    keyDown.current = false;
  };
  // Other clicks with detail 0 (assistive tech) still count, within the same limit.
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail !== 0 && mousePressed.current) {
      mousePressed.current = false;
      return;
    }
    press(e.detail === 0 ? null : where(e));
  };

  // Space presses THRUST anywhere on the page, unless you're typing or on another control.
  // (On the THRUST button itself, its own onKeyDown handles Space and Enter.)
  const pressRef = useRef(press);
  pressRef.current = press;
  const flashRef = useRef(flash);
  flashRef.current = flash;
  useEffect(() => {
    if (!spaceKey) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, button, a, [contenteditable], dialog")) return;
      e.preventDefault(); // don't scroll the page
      pressRef.current();
      flashRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [spaceKey]);

  const lg = size === "lg" || size === "homeLg";
  return (
    <div ref={hostRef} className={["thrust", size === "lg" && "thrust--lg", size === "home" && "thrust--home", size === "homeLg" && "thrust--home-lg", frozen && "thrust--frozen"].filter(Boolean).join(" ")}>
      <div className="thrust__ring" aria-hidden="true" />
      <div className="thrust__focus" aria-hidden="true" />
      {arcade && <ThrustWaves />}
      <button ref={buttonRef} type="button" className="thrust__button" aria-label={frozen ? "Thrust, paused" : "Thrust"}
        disabled={frozen}
        onPointerDown={onPointerDown}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={onBlur}
      >
        <span className="thrust__gap" />
        <span className="thrust__face" />
        <span className="thrust__label">
          {/* Always the dark theme's white, like the rest of THRUST */}
          <span style={{ color: "var(--thrust-label)" }}>
            <PixelIcon name="up" size={lg ? 36 : 27} />
          </span>
          <span className="thrust__word">THRUST</span>
          <span className="thrust__hint">{frozen ? "paused" : arcade ? <StreakHint hint={hint} /> : hint}</span>
        </span>
      </button>
    </div>
  );
}
