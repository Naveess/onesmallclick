import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../theme";
import { LEVELS, towardNext, useThrustTaps } from "./ThrustFx";
import "./ThrustFx.css";

// Prompt 191: arcade THRUST's pieces (the streak logic is in ThrustFx.ts). The canvases draw in stepped frames,
// run only while something is moving, and are left out for reduced motion; the streak readout stays, without motion.

/** Reads a CSS colour token. */
function token(el: Element, name: string, fallback: string) {
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback;
}

/** A frame loop on a timer (`ms` a frame) that keeps going while `frame` returns true and restarts on `kick`. */
function useStepLoop(ms: number, frame: () => boolean) {
  const timer = useRef(0);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return () => {
    if (timer.current) return;
    const run = () => {
      timer.current = frameRef.current() ? window.setTimeout(run, ms) : 0;
    };
    timer.current = window.setTimeout(run, 0);
  };
}

/* ---------- The dock box: lights round the border, and the streak meter ---------- */

/** A point `t` pixels clockwise round a w×h rectangle's edge, from its top middle. */
function onEdge(t: number, w: number, h: number) {
  const P = 2 * (w + h);
  let d = (((t + w / 2) % P) + P) % P;
  if (d < w) return { x: d, y: 0 };
  d -= w;
  if (d < h) return { x: w - 1, y: d };
  d -= h;
  if (d < w) return { x: w - 1 - d, y: h - 1 };
  return { x: 0, y: h - 1 - (d - w) };
}

type Runner = { t: number; dir: 1 | -1; left: number; speed: number };

/**
 * The box's border is the streak meter: it fills from the top middle both ways round, in dashes, as the streak nears
 * its next level, and drains when you stop. Each tap also sends two lights racing round it (faster at higher levels).
 * Reaching Boost, Overdrive or Max Q flashes the whole border and jolts the box. From Overdrive it all runs orange.
 */
export function DockLights() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = usePrefersReducedMotion();
  const s = useRef({ runners: [] as Runner[], shown: 0, target: 0, flash: 0, level: 0 });

  const frame = () => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    const box = c?.parentElement;
    if (!c || !ctx || !box) return false;
    const st = s.current;
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const hot = st.level >= 3;
    const lit = token(c, hot ? "--text-orange" : "--text-blue", hot ? "#ffb37a" : "#8ccfff");
    const head = token(c, hot ? "--text-orange-bright" : "--text-blue-bright", "#b9e2ff");
    const half = w + h;
    const dot = (t: number, sz: number) => {
      const p = onEdge(t, w, h);
      ctx.fillRect(Math.min(w - sz, Math.max(0, Math.round(p.x - sz / 2))), Math.min(h - sz, Math.max(0, Math.round(p.y - sz / 2))), sz, sz);
    };

    // The meter, or the level-up flash (the whole border, on and off).
    if (st.flash > 0) {
      if (st.flash % 2 === 0) {
        ctx.fillStyle = head;
        for (let t = 0; t < 2 * half; t += 2) dot(t, 3);
      }
      st.flash -= 1;
      if (st.flash === 0) st.shown = 0;
    } else {
      st.shown = st.shown < st.target ? Math.min(st.target, st.shown + 0.25) : Math.max(st.target, st.shown - 0.08);
      const len = Math.round(st.shown * half);
      ctx.fillStyle = lit;
      for (let t = 0; t < len; t += 2) {
        if (t % 8 >= 6) continue; // 6px dashes, like a segmented bar
        dot(t, 2);
        dot(-t, 2);
      }
      if (len > 0) {
        ctx.fillStyle = head;
        dot(len, 4);
        dot(-len, 4);
      }
    }

    // The racing lights, each a 4px head and a three-block tail.
    const keep: Runner[] = [];
    for (const r of st.runners) {
      r.t += r.speed * r.dir;
      r.left -= r.speed;
      if (r.left <= 0) continue;
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k === 0 ? head : lit;
        dot(r.t - r.dir * k * 6, k === 0 ? 4 : 2);
      }
      keep.push(r);
    }
    st.runners = keep;
    return keep.length > 0 || st.flash > 0 || st.shown !== st.target || st.shown > 0;
  };
  const kick = useStepLoop(40, frame);

  useThrustTaps(
    (tap) => {
      const box = ref.current?.parentElement;
      if (reduce || !box) return;
      const st = s.current;
      const half = box.clientWidth + box.clientHeight;
      st.level = tap.level;
      st.target = towardNext(tap.streak);
      // There in 10 frames, down to 6 at Max Q.
      const speed = Math.ceil(half / (10 - tap.level));
      if (st.runners.length < 12) st.runners.push({ t: 0, dir: 1, left: half, speed }, { t: 0, dir: -1, left: half, speed });
      if (tap.levelUp) {
        st.flash = 6;
        box.animate(
          [{ transform: "translate(0, 0)" }, { transform: "translate(-3px, 1px)" }, { transform: "translate(3px, -1px)" }, { transform: "translate(-2px, 0)" }, { transform: "translate(0, 0)" }],
          { duration: 240, easing: "steps(5, end)" },
        );
      }
      kick();
    },
    () => {
      s.current.target = 0;
      kick();
    },
  );
  if (reduce) return null;
  return <canvas ref={ref} className="tfx-chase" aria-hidden="true" />;
}

/* ---------- The button: shock waves, and the streak in place of the hint ---------- */

type Wave = { size: number; step: number; hot: boolean; big: boolean };
type Spark = { a: number; r: number; step: number };
const WAVE_STEPS = 5;

/** Draws an 8-sided outline (THRUST's shape) of side `size`, centred on (cx, cy), in `px` squares. */
function octagon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, px: number) {
  const h = size / 2;
  const c = h * 0.6; // the corners are cut at 30% of the side, like --octagon
  const pts = [
    [-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c],
  ];
  for (let i = 0; i < 8; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % 8];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / px));
    for (let k = 0; k < n; k++) {
      ctx.fillRect(Math.round(cx + x0 + ((x1 - x0) * k) / n - px / 2), Math.round(cy + y0 + ((y1 - y0) * k) / n - px / 2), px, px);
    }
  }
}

/**
 * Around THRUST: every tap sends an 8-sided shock wave out from the rim (orange from Overdrive), and reaching a level
 * sends a double wave and a ring of sparks. A canvas 24px bigger than the button's box on every side; taps pass through.
 */
export function ThrustWaves() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = usePrefersReducedMotion();
  const waves = useRef<Wave[]>([]);
  const sparks = useRef<Spark[]>([]);
  const kick = useStepLoop(45, () => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    const host = c?.parentElement;
    if (!c || !ctx || !host) return false;
    const w = host.offsetWidth + 48;
    if (c.width !== w) c.width = c.height = w;
    ctx.clearRect(0, 0, w, w);
    const cx = w / 2;
    const rim = token(c, "--thrust-rim", "#b9e2ff");
    const blue = token(c, "--thrust-1", "#4a8fe0");
    const orange = token(c, "--orange", "#ffb37a");
    const deep = token(c, "--orange-deep", "#e8894a");
    waves.current = waves.current.filter((v) => {
      if (v.step >= WAVE_STEPS) return false;
      ctx.fillStyle = v.step < 2 ? (v.hot ? orange : rim) : v.hot ? deep : blue;
      octagon(ctx, cx, cx, v.size + v.step * (v.big ? 10 : 7), v.big && v.step < 3 ? 3 : 2);
      v.step += 1;
      return true;
    });
    sparks.current = sparks.current.filter((p) => {
      if (p.step >= 6) return false;
      ctx.fillStyle = p.step % 2 ? deep : orange;
      const r = p.r + p.step * 7;
      ctx.fillRect(Math.round(cx + Math.cos(p.a) * r - 2), Math.round(cx + Math.sin(p.a) * r - 2), 4, 4);
      p.step += 1;
      return true;
    });
    return waves.current.length > 0 || sparks.current.length > 0;
  });
  useThrustTaps((tap) => {
    const button = ref.current?.parentElement?.querySelector<HTMLElement>(".thrust__button");
    if (reduce || !button) return;
    const size = button.offsetWidth;
    const hot = tap.level >= 3;
    if (waves.current.length < 8) waves.current.push({ size, step: 0, hot, big: false });
    if (tap.levelUp) {
      waves.current.push({ size: size + 4, step: 0, hot: true, big: true }, { size: size - 12, step: -1, hot: true, big: true });
      for (let i = 0; i < 16; i++) sparks.current.push({ a: (i / 16) * Math.PI * 2, r: size / 2 + 10, step: 0 });
    }
    kick();
  });
  if (reduce) return null;
  return <canvas ref={ref} className="tfx-waves" aria-hidden="true" />;
}

/**
 * THRUST's small line: the hint until a streak of 3, then the streak and its level ("Boost ×12"), back to the hint
 * once you stop. Blue for Streak and Boost, orange from Overdrive.
 */
export function StreakHint({ hint }: { hint: string }) {
  const [st, setSt] = useState({ n: 0, level: 0, up: false });
  useThrustTaps(
    (tap) => setSt({ n: tap.streak, level: tap.level, up: tap.levelUp }),
    () => setSt({ n: 0, level: 0, up: false }),
  );
  if (st.level === 0) return <>{hint}</>;
  return (
    <span key={st.up ? `up-${st.n}` : "streak"} className={`tfx-streak tfx-streak--l${st.level}${st.up ? " is-up" : ""}`}>
      {LEVELS[st.level - 1].name} <span className="num">×{st.n}</span>
    </span>
  );
}
