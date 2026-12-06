import { useEffect, useRef } from "react";

// The flight view's live sky (prompt 187's "thrust" preview, made the default and pushed further in prompt 188).
// A stepped canvas behind the probe:
//   · three depths of stars whose speed is the crew's real push (crewKmS against the top speed);
//   · exhaust puffs behind the probe, more with more crew here now;
//   · crew pulses: blue packets that run along the trail into the engine, as often as the crew pushes;
//   · your tap: a burst off the nose, a stepped shock ring, and a 1px jolt of the panel;
//   · heat: tap fast and the sky runs hotter for you alone (faster stars, longer streaks, warp lines, a 2px jolt),
//     then cools within a couple of seconds. Only a picture: it changes nothing in the game.
// It draws at the panel's CSS pixel size (so a 2× screen doubles each pixel exactly), ticks at a stepped 12 fps,
// stops while off screen or in a hidden tab, and draws one still frame for reduced motion.

const FPS = 12;

/** The flight view's palette, read from the --space-* tokens once per canvas. */
function palette(el: Element) {
  const s = getComputedStyle(el);
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return {
    line: v("--space-line", "#3c5a8e"),
    lineDim: v("--space-line-dim", "#1b2a55"),
    blue: v("--space-blue", "#8ccfff"),
    orange: v("--space-orange", "#ffb37a"),
    mars: v("--space-mars", "#c8743e"),
    text: v("--space-text", "#eef3ff"),
    muted: v("--space-text-muted", "#a8b6d6"),
    faint: v("--space-text-faint", "#8b98ba"),
    warm: v("--space-text-warm", "#ffd9a8"),
  };
}
type Palette = ReturnType<typeof palette>;

/** A seeded random, so the star field is the same on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    s ^= s >>> 13;
    return (s >>> 0) / 4294967296;
  };
}

/**
 * Runs `draw` at a stepped FPS on a canvas the size of the panel's sky. Pauses off screen and in hidden tabs;
 * with `still` it draws one frame and stops. `draw` can change every render: the loop always calls the newest.
 */
function useStepCanvas(w: number, h: number, still: boolean, draw: (ctx: CanvasRenderingContext2D, pal: Palette) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || w <= 0 || h <= 0) return;
    ctx.imageSmoothingEnabled = false;
    const pal = palette(canvas);
    if (still) {
      drawRef.current(ctx, pal);
      return;
    }
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    let raf = 0;
    let last = 0;
    const loop = (ts: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || ts - last < 1000 / FPS - 2) return;
      last = ts;
      drawRef.current(ctx, pal);
    };
    drawRef.current(ctx, pal);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [w, h, still]);
  return ref;
}

interface ThrustSkyProps {
  w: number;
  h: number;
  /** The probe's centre and the route's height, in panel pixels (the probe art is 64px wide). */
  px: number;
  cy: number;
  /** 0..1: the crew's push against the top speed (crewKmS / CREW_TOP_KM_S). */
  share: number;
  online: number;
  /** Counts your taps (the flight view's boost); each new one fires a burst. */
  tapN: number;
  moving: boolean;
  still: boolean;
}

type Star = { x: number; y: number; d: 0 | 1 | 2 };
type Bit = { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: "puff" | "burst" };
type Ring = { x: number; y: number; life: number };
type Pulse = { x: number; y: number; sp: number };
type Warp = { x: number; y: number; len: number };

/** How much heat one tap adds and how much it loses a frame: about 5 taps a second holds it near full. */
const HEAT_TAP = 0.16;
const HEAT_COOL = 0.045;
/** The probe's engine and nose, from its centre (the 64px probe art). */
const ENGINE = 46;
const NOSE = 30;
/** The shock ring's radius on each of its frames. */
const RING_R = [8, 14, 20, 26, 31];

/** A pixel ring, squashed a little to sit in the wide panel; `size` pixels a point. */
function pixelRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, size: number) {
  const n = Math.max(8, Math.round((Math.PI * 2 * r) / (size + 2)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.75), size, size);
  }
}

export function ThrustSky({ w, h, px, cy, share, online, tapN, moving, still }: ThrustSkyProps) {
  const stars = useRef<Star[]>([]);
  const bits = useRef<Bit[]>([]);
  const rings = useRef<Ring[]>([]);
  const pulses = useRef<Pulse[]>([]);
  const warps = useRef<Warp[]>([]);
  const heat = useRef(0);
  const seenTap = useRef(tapN);
  const puffDebt = useRef(0);
  const pulseDebt = useRef(0);

  // The star field: three depths, more far ones than near ones.
  if (stars.current.length === 0 && w > 0) {
    const r = rng(187);
    const n = Math.round((w * h) / 900);
    stars.current = Array.from({ length: n }, () => {
      const t = r();
      return { x: Math.floor(r() * w), y: Math.floor(r() * h), d: t < 0.55 ? 0 : t < 0.85 ? 1 : 2 } as Star;
    });
  }

  // A new tap: heat, a burst off the nose, a shock ring, and the panel jolts (1px, or 2px when hot).
  useEffect(() => {
    if (tapN === seenTap.current) return;
    seenTap.current = tapN;
    if (still) return;
    heat.current = Math.min(1, heat.current + HEAT_TAP);
    const hot = heat.current;
    const r = Math.random;
    const n = 20 + Math.round(16 * hot);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.3;
      const sp = 3 + r() * (5 + 3 * hot);
      bits.current.push({ x: px + NOSE, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 6 + Math.floor(r() * 4), kind: "burst" });
    }
    rings.current.push({ x: px + NOSE, y: cy, life: 0 });
    const j = hot > 0.6 ? 2 : 1;
    ref.current?.parentElement?.animate(
      [{ transform: `translate(${j}px, -${j}px)` }, { transform: `translate(-${j}px, ${j}px)` }, { transform: "translate(0, 0)" }],
      { duration: 180, easing: "steps(3, end)" },
    );
  }, [tapN, still, px, cy]);

  // Space speed: still when the probe is still, faster the harder the crew pushes; your heat adds to it.
  const v = moving ? 0.6 + 3.4 * Math.sqrt(Math.max(0, Math.min(1, share))) : 0;

  const ref = useStepCanvas(w, h, still, (ctx, pal) => {
    ctx.clearRect(0, 0, w, h);
    const hot = heat.current;
    const vNow = v * (1 + hot) + 2 * hot;
    const depthSpeed = [0.25, 0.7, 1.6];
    const depthColor = [pal.faint, pal.muted, pal.text];
    for (const s of stars.current) {
      if (!still) {
        s.x -= depthSpeed[s.d] * vNow;
        if (s.x < -16) {
          s.x += w + 16;
          s.y = Math.floor(Math.random() * h);
        }
      }
      const x = Math.round(s.x);
      ctx.fillStyle = depthColor[s.d];
      if (s.d === 2) {
        // Near stars stretch into streaks as the sky speeds up.
        ctx.fillRect(x, s.y, 2 + Math.round(vNow * 2), 1);
        ctx.fillRect(x, s.y, 1, 2);
      } else if (s.d === 1 && hot > 0.35) {
        ctx.fillRect(x, s.y, 1 + Math.round(vNow), 1);
      } else {
        ctx.fillRect(x, s.y, 1, 1);
      }
    }
    if (still) return;
    // Warp lines when you run hot: long 1px lines rushing past.
    for (let k = hot > 0.5 ? Math.round(hot * 3) : 0; k > 0; k--) {
      const above = Math.random() < 0.5;
      // Clear of the head row (top 28px), the probe's row, and the crew line and beacon label low in the sky.
      const y = above ? 28 + Math.floor(Math.random() * Math.max(1, cy - 52)) : cy + 20 + Math.floor(Math.random() * Math.max(1, h - cy - 76));
      warps.current.push({ x: w + Math.random() * 40, y, len: 24 + Math.floor(Math.random() * 40) });
    }
    const keepWarps: Warp[] = [];
    for (const wl of warps.current) {
      wl.x -= 14 + 10 * hot;
      if (wl.x + wl.len < 0) continue;
      ctx.fillStyle = pal.line;
      ctx.fillRect(Math.round(wl.x), wl.y, wl.len, 1);
      ctx.fillStyle = pal.blue;
      ctx.fillRect(Math.round(wl.x), wl.y, 6, 1);
      keepWarps.push(wl);
    }
    warps.current = keepWarps.slice(-40);
    // Crew pulses: the crew's push as packets running up the trail into the engine, as often as they push.
    const engineX = px - ENGINE;
    if (moving && share > 0) {
      pulseDebt.current += (0.8 + 5 * Math.sqrt(Math.min(1, share))) / FPS;
      while (pulseDebt.current >= 1) {
        pulseDebt.current -= 1;
        pulses.current.push({ x: -4, y: cy - 1 + (Math.random() < 0.5 ? 0 : 1), sp: 7 + Math.random() * 5 });
      }
    }
    const keepPulses: Pulse[] = [];
    for (const p of pulses.current) {
      p.x += p.sp;
      if (p.x >= engineX) {
        // It reaches the engine: a flash of warm pixels where it lands.
        bits.current.push({ x: engineX, y: cy - 2, vx: -1, vy: -1, life: 0, max: 3, kind: "puff" });
        bits.current.push({ x: engineX, y: cy + 1, vx: -1, vy: 1, life: 0, max: 3, kind: "puff" });
        continue;
      }
      const x = Math.round(p.x);
      ctx.fillStyle = pal.line;
      ctx.fillRect(x - 8, p.y, 8, 1);
      ctx.fillStyle = pal.blue;
      ctx.fillRect(x, p.y - 1, 3, 3);
      ctx.fillStyle = pal.text;
      ctx.fillRect(x + 1, p.y, 1, 1);
      keepPulses.push(p);
    }
    pulses.current = keepPulses.slice(-30);
    // Your shock rings: a stepped pixel ring off the nose, white, then blue, then gone.
    const keepRings: Ring[] = [];
    for (const rg of rings.current) {
      if (rg.life >= RING_R.length) continue;
      ctx.fillStyle = rg.life < 2 ? pal.text : rg.life < 4 ? pal.blue : pal.line;
      pixelRing(ctx, rg.x, rg.y, RING_R[rg.life], rg.life < 2 ? 2 : 1);
      rg.life += 1;
      keepRings.push(rg);
    }
    rings.current = keepRings.slice(-6);
    // Exhaust puffs: the crew here now, a few a second, more with more crew and when you run hot.
    if (moving) {
      puffDebt.current += Math.min(30, 6 + 3 * Math.sqrt(Math.max(0, online)) + 12 * hot) / FPS;
      while (puffDebt.current >= 1) {
        puffDebt.current -= 1;
        bits.current.push({
          x: engineX,
          y: cy - 4 + Math.floor(Math.random() * 9),
          vx: -(2 + Math.random() * 2) - vNow,
          vy: (Math.random() - 0.5) * 0.6,
          life: 0,
          max: 9 + Math.floor(Math.random() * 5),
          kind: "puff",
        });
      }
    }

    const next: Bit[] = [];
    for (const b of bits.current) {
      b.life += 1;
      if (b.life > b.max) continue;
      b.x += b.vx;
      b.y += b.vy;
      const k = b.life / b.max;
      if (b.kind === "puff") {
        ctx.fillStyle = k < 0.25 ? pal.warm : k < 0.55 ? pal.orange : k < 0.8 ? pal.mars : pal.lineDim;
        const sz = k < 0.2 ? 4 : k < 0.5 ? 3 : k < 0.8 ? 2 : 1;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), sz, sz);
      } else {
        b.vx *= 0.82;
        b.vy *= 0.82;
        ctx.fillStyle = k < 0.3 ? pal.text : k < 0.65 ? pal.blue : pal.line;
        const sz = k < 0.3 ? 3 : k < 0.6 ? 2 : 1;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), sz, sz);
      }
      next.push(b);
    }
    bits.current = next.length > 260 ? next.slice(-260) : next;
    heat.current = Math.max(0, hot - HEAT_COOL);
  });

  return <canvas ref={ref} className="flightfx flightfx--sky" width={w} height={h} aria-hidden="true" />;
}
