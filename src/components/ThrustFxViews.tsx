import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../theme";
import { Heat, THRUST_FX, useThrustTaps } from "./ThrustFx";
import "./ThrustFx.css";

// The pieces of the prompt 190 previews (see ThrustFx.ts). Each canvas ticks at a stepped 12 fps, stops while off
// screen or in a hidden tab, and is left out (or drawn still) for reduced motion.

const FPS = 12;

/** Reads a CSS colour token once. */
function token(el: Element, name: string, fallback: string) {
  return getComputedStyle(el).getPropertyValue(name).trim() || fallback;
}

/** Runs `draw` at a stepped 12 fps while the canvas is on screen; `draw` can change every render. */
function useTicker(ref: React.RefObject<HTMLCanvasElement | null>, on: boolean, draw: (ctx: CanvasRenderingContext2D) => void) {
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !on) return;
    ctx.imageSmoothingEnabled = false;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    let raf = 0;
    let last = 0;
    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || ts - last < 1000 / FPS - 2) return;
      last = ts;
      drawRef.current(ctx);
    };
    drawRef.current(ctx);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [ref, on]);
}

/* ---------- Reactor ---------- */

/**
 * A live pixel core inside THRUST's face, drawn at half size and shown at 2× (chunky pixels). It idles as a slow
 * glow with eight turning spokes; every tap pulls sparks in from the rim, and fast tapping swells the core.
 * It stays in the upper face, behind the arrow, so the white THRUST and its hint keep their contrast.
 */
export function ReactorCore() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = usePrefersReducedMotion();
  const heat = useRef(new Heat());
  const sparks = useRef<{ a: number; r: number }[]>([]);
  const spin = useRef(0);
  const [size, setSize] = useState(0);
  // The face is the button less 8px a side; the canvas is half that, shown at 2×.
  useEffect(() => setSize(Math.floor(((ref.current?.parentElement?.offsetWidth ?? 168) - 16) / 2)), []);
  useThrustTaps(() => {
    heat.current.tap();
    for (let i = 0; i < 8; i++) sparks.current.push({ a: (i / 8) * Math.PI * 2 + Math.random() * 0.4, r: size * 0.5 });
  });
  useTicker(ref, size > 0 && !reduce, (ctx) => {
    const c = ref.current!;
    const pal = [1, 2, 3, 4].map((n) => token(c, `--thrust-${n}`, "#4a8fe0"));
    const hot = heat.current.cool();
    const w = size;
    const cx = w / 2;
    const cy = Math.round(w * 0.34);
    ctx.clearRect(0, 0, w, w);
    // The core: two stepped discs in the face's own highlight blues, swelling with heat; when hot, a ring of light
    // pixels flickers round it. Never lighter than --thrust-1 inside, so the white arrow stays readable on it.
    const rim = token(c, "--thrust-rim", "#b9e2ff");
    const r = 8 + Math.round(10 * hot);
    ctx.fillStyle = pal[1];
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal[0];
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    if (hot > 0.3) {
      ctx.fillStyle = rim;
      const n = 20;
      for (let k = 0; k < n; k++) {
        if ((k + Math.floor(spin.current * 4)) % 3 !== 0) continue;
        const a = (k / n) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * (r + 5)), Math.round(cy + Math.sin(a) * (r + 5)), 1, 1);
      }
    }
    // Eight spokes turning a step at a time, longer when hot.
    spin.current += 0.06 + 0.25 * hot;
    ctx.fillStyle = pal[0];
    for (let k = 0; k < 8; k++) {
      const a = spin.current + (k / 8) * Math.PI * 2;
      for (let d = r + 14; d < r + 18 + 10 * hot; d += 3) ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.9), 1, 1);
    }
    // Sparks from the rim into the core.
    const keep: { a: number; r: number }[] = [];
    for (const s of sparks.current) {
      s.r -= 4;
      if (s.r <= r) continue;
      ctx.fillStyle = s.r > w * 0.3 ? pal[1] : pal[0];
      ctx.fillRect(Math.round(cx + Math.cos(s.a) * s.r), Math.round(cy + Math.sin(s.a) * s.r), 2, 2);
      keep.push(s);
    }
    sparks.current = keep.slice(-48);
  });
  if (reduce) return null;
  return <canvas ref={ref} className="tfx-reactor" width={size || 1} height={size || 1} style={{ width: size * 2, height: size * 2 }} aria-hidden="true" />;
}

/* ---------- Uplink ---------- */

type Packet = { x0: number; y0: number; x1: number; y1: number; step: number; bend: number };
type Flash = { x: number; y: number; step: number };
/** A packet's flight in frames (at 20 fps: 0.4 s), and the flash where it lands. */
const PACKET_STEPS = 8;
const FLASH_STEPS = 3;

/** Where the flight view's engine is on screen (the probe's tail), or the top of the screen if it isn't showing. */
function engineOnScreen(fromX: number) {
  const p = document.querySelector(".flight__probe")?.getBoundingClientRect();
  if (!p || p.bottom < 0 || p.top > window.innerHeight) return { x: fromX, y: -12, hit: false };
  return { x: p.left + 12, y: p.top + p.height / 2, hit: true };
}

/**
 * A see-through canvas over the whole screen. Each tap launches a pixel packet from where you tapped to the probe's
 * engine in the flight view, on a slight arc, in stepped frames; it lands with a small flash. Runs only while
 * packets are in the air.
 */
export function UplinkOverlay() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = usePrefersReducedMotion();
  const packets = useRef<Packet[]>([]);
  const flashes = useRef<Flash[]>([]);
  const raf = useRef(0);
  const frame = () => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    if (c.width !== window.innerWidth || c.height !== window.innerHeight) {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    }
    ctx.clearRect(0, 0, c.width, c.height);
    const hi = token(c, "--thrust-rim", "#b9e2ff");
    const mid = token(c, "--thrust-1", "#4a8fe0");
    const lo = token(c, "--thrust-3", "#25599f");
    const warm = token(c, "--space-orange", "#ffb37a");
    const keep: Packet[] = [];
    for (const p of packets.current) {
      p.step += 1;
      if (p.step > PACKET_STEPS) {
        const end = engineOnScreen(p.x1);
        if (end.hit) flashes.current.push({ x: end.x, y: end.y, step: 0 });
        continue;
      }
      // The trail: three earlier positions, dimmer each.
      for (let t = 3; t >= 0; t--) {
        const k = Math.max(0, p.step - t * 0.6) / PACKET_STEPS;
        const x = p.x0 + (p.x1 - p.x0) * k + Math.sin(k * Math.PI) * p.bend;
        const y = p.y0 + (p.y1 - p.y0) * k;
        const sz = t === 0 ? 6 : t === 1 ? 4 : 2;
        ctx.fillStyle = t === 0 ? hi : t === 1 ? mid : lo;
        ctx.fillRect(Math.round(x - sz / 2), Math.round(y - sz / 2), sz, sz);
      }
      keep.push(p);
    }
    packets.current = keep;
    const keepF: Flash[] = [];
    for (const f of flashes.current) {
      if (f.step >= FLASH_STEPS) continue;
      const d = 3 + f.step * 4;
      ctx.fillStyle = f.step === 0 ? hi : warm;
      ctx.fillRect(Math.round(f.x - d), Math.round(f.y - 1), d * 2, 2);
      ctx.fillRect(Math.round(f.x - 1), Math.round(f.y - d), 2, d * 2);
      f.step += 1;
      keepF.push(f);
    }
    flashes.current = keepF;
    if (packets.current.length || flashes.current.length) raf.current = window.setTimeout(frame, 50);
    else raf.current = 0;
  };
  useThrustTaps((tap) => {
    if (reduce) return;
    const end = engineOnScreen(tap.x);
    if (packets.current.length < 24) {
      packets.current.push({ x0: tap.x, y0: tap.y - 20, x1: end.x, y1: end.y, step: 0, bend: (Math.random() - 0.5) * 60 });
    }
    if (!raf.current) raf.current = window.setTimeout(frame, 0);
  });
  useEffect(() => () => window.clearTimeout(raf.current), []);
  if (reduce) return null;
  return <canvas ref={ref} className="tfx-uplink" aria-hidden="true" />;
}

/** The dock's uplink strip: twelve pixel segments, and a light that runs along them with every packet sent. */
export function UplinkStrip() {
  const [n, setN] = useState(0);
  useThrustTaps(() => setN((v) => v + 1));
  return (
    <div className="tfx-strip" aria-hidden="true">
      <span className="tfx-strip__label">Uplink</span>
      <span className="tfx-strip__bar">
        {n > 0 && <span key={n} className="tfx-strip__run" />}
      </span>
      <span className="tfx-strip__count num">{n}</span>
    </div>
  );
}

/* ---------- Arcade ---------- */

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

type Runner = { t: number; dir: 1 | -1; left: number };

/**
 * Lights that chase round the box's border: each tap sends two from the top middle, one each way, to meet at the
 * bottom. Drawn on a canvas over the border; runs only while lights are moving.
 */
export function ArcadeChase() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = usePrefersReducedMotion();
  const runners = useRef<Runner[]>([]);
  const timer = useRef(0);
  const frame = () => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    const box = c?.parentElement;
    if (!c || !ctx || !box) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const hi = token(c, "--thrust-rim", "#b9e2ff");
    const mid = token(c, "--thrust-1", "#4a8fe0");
    const half = w + h; // half the way round
    const speed = Math.ceil(half / 10); // there in 10 frames
    const keep: Runner[] = [];
    for (const r of runners.current) {
      r.t += speed * r.dir;
      r.left -= speed;
      if (r.left <= 0) continue;
      // A 4px light with a fading 3-block tail, on the 4px border.
      for (let k = 0; k < 4; k++) {
        const p = onEdge(r.t - r.dir * k * 6, w, h);
        ctx.fillStyle = k === 0 ? hi : mid;
        const sz = k === 0 ? 4 : 2;
        ctx.fillRect(Math.min(w - sz, Math.max(0, Math.round(p.x - sz / 2))), Math.min(h - sz, Math.max(0, Math.round(p.y - sz / 2))), sz, sz);
      }
      keep.push(r);
    }
    runners.current = keep;
    timer.current = keep.length ? window.setTimeout(frame, 40) : 0;
  };
  useThrustTaps(() => {
    if (reduce) return;
    const box = ref.current?.parentElement;
    if (!box) return;
    const half = box.clientWidth + box.clientHeight;
    if (runners.current.length < 8) runners.current.push({ t: 0, dir: 1, left: half }, { t: 0, dir: -1, left: half });
    if (!timer.current) timer.current = window.setTimeout(frame, 0);
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (reduce) return null;
  return <canvas ref={ref} className="tfx-chase" aria-hidden="true" />;
}

/** Your taps in a row (each within 0.7 s of the last), shown from 3 up and gone a second after you stop. Display only. */
export function StreakCount() {
  const [n, setN] = useState(0);
  const last = useRef(0);
  const hide = useRef(0);
  useThrustTaps(() => {
    const now = performance.now();
    setN((v) => (now - last.current < 700 ? v + 1 : 1));
    last.current = now;
    window.clearTimeout(hide.current);
    hide.current = window.setTimeout(() => setN(0), 1200);
  });
  useEffect(() => () => window.clearTimeout(hide.current), []);
  if (n < 3) return null;
  return (
    <span key={n} className="tfx-streak" aria-hidden="true">
      Streak <span className="num">×{n}</span>
    </span>
  );
}

/* ---------- Reactor's throttle gauge ---------- */

const SEGMENTS = 12;

/** The crew's push against the top speed, as twelve stepped segments; your tap flashes the lit tip. */
export function ThrottleGauge({ share }: { share: number }) {
  const [n, setN] = useState(0);
  useThrustTaps(() => setN((v) => v + 1));
  const s = Math.max(0, Math.min(1, share));
  const lit = s > 0 ? Math.max(1, Math.ceil(s * SEGMENTS)) : 0;
  const pct = Math.round(s * 100);
  return (
    <div className="tfx-gauge" role="meter" aria-label="Crew throttle" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span className="tfx-gauge__label">Crew throttle</span>
      <span className="tfx-gauge__bar" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span
            key={i === lit - 1 ? `tip-${n}` : i}
            className={i < lit ? (i === lit - 1 && n > 0 ? "tfx-gauge__seg is-on is-tip" : "tfx-gauge__seg is-on") : "tfx-gauge__seg"}
          />
        ))}
      </span>
      <span className="tfx-gauge__pct num">{pct}%</span>
    </div>
  );
}

export { THRUST_FX };
