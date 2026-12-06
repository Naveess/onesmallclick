import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { GOLD_DAYS, SILVER_DAYS } from "../../shared/medals";
import { longDate } from "../game/format";
import { ProbeArt, probeHeight } from "./ProbeArt";

// Prompt 187 (Impeccable overdrive): three ways to push the flight view further, to compare side by side.
// Preview only: ?flight=thrust | ghosts | mode7 on /play. Without it the flight view is unchanged.
//   thrust · Live thrust sky: a stepped canvas sky whose speed is the real crew km/s, puffs for the crew here now,
//            and a burst and a 1px jolt for your own tap.
//   ghosts · Medal-pace ghosts: Gold and Silver ghost probes beside OSC-1, and a route strip you can scrub by date.
//   mode7  · Chase cam: an SNES Mode-7 view from behind the probe, toggled from the panel.
// Every canvas draws at the panel's CSS pixel size (so a 2× screen doubles each pixel exactly), ticks at a
// stepped 12 fps, stops while off screen or in a hidden tab, and draws one still frame for reduced motion.

export type FlightFx = "thrust" | "ghosts" | "mode7" | null;

export const FLIGHT_FX: FlightFx = (() => {
  try {
    const v = new URLSearchParams(window.location.search).get("flight");
    return v === "thrust" || v === "ghosts" || v === "mode7" ? v : null;
  } catch {
    return null;
  }
})();

const FPS = 12;
const DAY_MS = 86_400_000;

/** The flight view's palette, read from the --space-* tokens (and the medal text colours) once per canvas. */
function palette(el: Element) {
  const s = getComputedStyle(el);
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return {
    s1: v("--space-1", "#0e1a40"),
    s2: v("--space-2", "#081128"),
    s3: v("--space-3", "#05091a"),
    dusk: v("--space-dusk", "#140b14"),
    line: v("--space-line", "#3c5a8e"),
    lineDim: v("--space-line-dim", "#1b2a55"),
    blue: v("--space-blue", "#8ccfff"),
    orange: v("--space-orange", "#ffb37a"),
    mars: v("--space-mars", "#c8743e"),
    text: v("--space-text", "#eef3ff"),
    muted: v("--space-text-muted", "#a8b6d6"),
    faint: v("--space-text-faint", "#8b98ba"),
    warm: v("--space-text-warm", "#ffd9a8"),
    strip: v("--space-strip", "#060a1c"),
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
function useStepCanvas(w: number, h: number, still: boolean, draw: (ctx: CanvasRenderingContext2D, frame: number, pal: Palette) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || w <= 0 || h <= 0) return;
    ctx.imageSmoothingEnabled = false;
    const pal = palette(canvas);
    let frame = 0;
    if (still) {
      drawRef.current(ctx, 0, pal);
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
      frame += 1;
      drawRef.current(ctx, frame, pal);
    };
    drawRef.current(ctx, 0, pal);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [w, h, still]);
  return ref;
}

/* =====================================================================================================
   1 · Live thrust sky
   ===================================================================================================== */

interface ThrustSkyProps {
  w: number;
  h: number;
  /** The probe's nose and the route's height, in panel pixels. */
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

interface Star {
  x: number;
  y: number;
  d: 0 | 1 | 2;
}
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  kind: "puff" | "burst";
}

export function ThrustSky({ w, h, px, cy, share, online, tapN, moving, still }: ThrustSkyProps) {
  const stars = useRef<Star[]>([]);
  const bits = useRef<Bit[]>([]);
  const seenTap = useRef(tapN);
  const puffDebt = useRef(0);

  // The star field: three depths, more far ones than near ones.
  if (stars.current.length === 0 && w > 0) {
    const r = rng(187);
    const n = Math.round((w * h) / 900);
    stars.current = Array.from({ length: n }, () => {
      const t = r();
      return { x: Math.floor(r() * w), y: Math.floor(r() * h), d: t < 0.55 ? 0 : t < 0.85 ? 1 : 2 } as Star;
    });
  }

  // A new tap: a burst of pixels off the nose, and the panel jolts a pixel (Web Animations, stepped).
  useEffect(() => {
    if (tapN === seenTap.current) return;
    seenTap.current = tapN;
    if (still) return;
    const r = Math.random;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + r() * 0.3;
      const sp = 3 + r() * 5;
      bits.current.push({ x: px + 6, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 6 + Math.floor(r() * 4), kind: "burst" });
    }
    ref.current?.parentElement?.animate(
      [{ transform: "translate(1px, -1px)" }, { transform: "translate(-1px, 1px)" }, { transform: "translate(0, 0)" }],
      { duration: 180, easing: "steps(3, end)" },
    );
  }, [tapN, still, px, cy]);

  // Space speed: still when the probe is still; then faster the harder the crew pushes.
  const v = moving ? 0.6 + 3.4 * Math.sqrt(Math.max(0, Math.min(1, share))) : 0;

  const ref = useStepCanvas(w, h, still, (ctx, _frame, pal) => {
    ctx.clearRect(0, 0, w, h);
    const depthSpeed = [0.25, 0.7, 1.6];
    const depthColor = [pal.faint, pal.muted, pal.text];
    for (const s of stars.current) {
      if (!still) {
        s.x -= depthSpeed[s.d] * v;
        if (s.x < -8) {
          s.x += w + 8;
          s.y = Math.floor(Math.random() * h);
        }
      }
      const x = Math.round(s.x);
      ctx.fillStyle = depthColor[s.d];
      if (s.d === 2) {
        // Near stars stretch into streaks as the crew speeds up.
        const len = 2 + Math.round(v * 2);
        ctx.fillRect(x, s.y, len, 1);
        ctx.fillRect(x, s.y, 1, 2);
      } else {
        ctx.fillRect(x, s.y, 1, 1);
      }
    }

    if (still) return;

    // Crew puffs: the crew here now, as exhaust behind the probe (a few a second, more with more crew).
    if (moving) {
      puffDebt.current += Math.min(24, 6 + 3 * Math.sqrt(Math.max(0, online))) / FPS;
      while (puffDebt.current >= 1) {
        puffDebt.current -= 1;
        bits.current.push({
          x: px - 46,
          y: cy - 4 + Math.floor(Math.random() * 9),
          vx: -(2 + Math.random() * 2) - v,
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
      if (b.kind === "burst") b.vx *= 0.82;
      if (b.kind === "burst") b.vy *= 0.82;
      const k = b.life / b.max;
      if (b.kind === "puff") {
        ctx.fillStyle = k < 0.25 ? pal.warm : k < 0.55 ? pal.orange : k < 0.8 ? pal.mars : pal.lineDim;
        const sz = k < 0.2 ? 4 : k < 0.5 ? 3 : k < 0.8 ? 2 : 1;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), sz, sz);
      } else {
        ctx.fillStyle = k < 0.3 ? pal.text : k < 0.65 ? pal.blue : pal.line;
        const sz = k < 0.3 ? 3 : k < 0.6 ? 2 : 1;
        ctx.fillRect(Math.round(b.x), Math.round(b.y), sz, sz);
      }
      next.push(b);
    }
    bits.current = next.length > 220 ? next.slice(-220) : next;
  });

  return <canvas ref={ref} className="flightfx flightfx--sky" width={w} height={h} aria-hidden="true" />;
}

/* =====================================================================================================
   2 · Medal-pace ghosts
   ===================================================================================================== */

/** Where a probe on a `days`-day pace would be now, as a share of the leg (same start, steady speed). */
export function ghostShare(f: number, legStartedAt: number, arrivalAt: number | null, days: number): number | null {
  if (arrivalAt === null || f <= 0) return null;
  const est = (arrivalAt - legStartedAt) / DAY_MS;
  if (est <= 0) return null;
  return Math.max(0, Math.min(1, (f * est) / days));
}

interface GhostsProps {
  f: number;
  legStartedAt: number;
  arrivalAt: number | null;
  /** The probe's x for a share of the leg (the flight view's own mapping). */
  xFor: (share: number) => number;
  cy: number;
  probeId: string;
}

export function PaceGhosts({ f, legStartedAt, arrivalAt, xFor, cy, probeId }: GhostsProps) {
  const ghosts = [
    { medal: "gold" as const, days: GOLD_DAYS, y: cy - 62 },
    { medal: "silver" as const, days: SILVER_DAYS, y: cy - 34 },
  ];
  const ph = probeHeight(probeId);
  return (
    <>
      {ghosts.map((g) => {
        const s = ghostShare(f, legStartedAt, arrivalAt, g.days);
        if (s === null) return null;
        const x = xFor(s);
        // How far ahead (+) or behind (−) of this ghost the crew is, in days of flying at today's pace.
        const est = arrivalAt === null ? 0 : (arrivalAt - legStartedAt) / DAY_MS;
        const lead = g.days - est;
        const ahead = lead >= 0;
        return (
          <div key={g.medal} className={`ghost ghost--${g.medal}`} style={{ left: x - 32, top: g.y - ph / 2 }}>
            <span className="ghost__art" aria-hidden="true">
              <ProbeArt id={probeId} engine={false} bob={false} />
            </span>
            <span className="ghost__tag">
              {g.medal === "gold" ? "GOLD" : "SILVER"}
              <span className="ghost__lead">
                {ahead ? "we lead by" : "leads by"} {Math.abs(lead).toFixed(1)}d
              </span>
            </span>
          </div>
        );
      })}
    </>
  );
}

interface ScrubProps {
  f: number;
  legStartedAt: number;
  arrivalAt: number | null;
  /** The strip's route width in pixels (the share 1 point, Mars). */
  xm: number;
  destName: string;
}

/** The route strip as a timeline: drag (or arrow keys) to see the date the probe passes that point at today's pace. */
export function RouteScrub({ f, legStartedAt, arrivalAt, xm, destName }: ScrubProps) {
  const [g, setG] = useState<number | null>(null);
  if (arrivalAt === null || xm <= 0) return null;
  const now = Date.now();
  const dateAt = (share: number) =>
    share <= f ? legStartedAt + (share / Math.max(1e-9, f)) * (now - legStartedAt) : now + ((share - f) / Math.max(1e-9, 1 - f)) * (arrivalAt - now);
  const fromPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setG(Math.max(0, Math.min(1, (e.clientX - r.left) / xm)));
  };
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const cur = g ?? f;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setG(Math.max(0, Math.min(1, cur + (e.key === "ArrowRight" ? 0.02 : -0.02))));
    } else if (e.key === "Escape") setG(null);
  };
  const show = g ?? f;
  const label = g === null ? "Drag along the route to see when we pass each point" : g >= 0.999 ? `${destName} on ${longDate(dateAt(1))}` : `${Math.round(g * 100)}% on ${longDate(dateAt(g))}`;
  return (
    <div
      className="scrub"
      style={{ width: xm }}
      role="slider"
      tabIndex={0}
      aria-label="Route timeline"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(show * 100)}
      aria-valuetext={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        fromPointer(e);
      }}
      onPointerMove={(e) => e.buttons && fromPointer(e)}
      onPointerUp={() => window.setTimeout(() => setG(null), 1600)}
      onKeyDown={onKey}
      onBlur={() => setG(null)}
    >
      {g !== null && (
        <>
          <span className="scrub__mark" style={{ left: Math.round(g * xm) - 1 }} />
          <span className={g > 0.6 ? "scrub__tip scrub__tip--left" : "scrub__tip"} style={{ left: Math.round(g * xm) }}>
            {label}
          </span>
        </>
      )}
    </div>
  );
}

/* =====================================================================================================
   3 · Mode-7 chase cam
   ===================================================================================================== */

interface ChaseCamProps {
  w: number;
  h: number;
  f: number;
  share: number;
  moving: boolean;
  still: boolean;
  tapN: number;
  /** The destination's art at a few sizes (destinationArt(stop, r)), and how big it is now. */
  planet: (r: number) => string;
  planetR: number;
  /** 0..1, how close the next milestone gate is (1 = here). */
  gate: number | null;
}

/** An image from a data URL, loaded once and kept. */
const imgCache = new Map<string, HTMLImageElement>();
function cachedImage(src: string) {
  let img = imgCache.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imgCache.set(src, img);
  }
  return img;
}

export function ChaseCam({ w, h, f, share, moving, still, tapN, planet, planetR, gate }: ChaseCamProps) {
  const scroll = useRef(0);
  const kick = useRef(0);
  const seenTap = useRef(tapN);
  useEffect(() => {
    if (tapN === seenTap.current) return;
    seenTap.current = tapN;
    kick.current = 4;
  }, [tapN]);
  const starsRef = useRef<{ x: number; y: number; c: number }[]>([]);
  const horizon = Math.round(h * 0.42);
  if (starsRef.current.length === 0 && w > 0) {
    const r = rng(7);
    starsRef.current = Array.from({ length: Math.round(w / 6) }, () => ({ x: Math.floor(r() * w), y: Math.floor(r() * (horizon - 4)), c: r() }));
  }
  const v = moving ? 0.05 + 0.35 * Math.sqrt(Math.max(0, Math.min(1, share))) : 0;

  const ref = useStepCanvas(w, h, still, (ctx, _frame, pal) => {
    const boostNow = kick.current > 0 ? 0.25 : 0;
    if (kick.current > 0) kick.current -= 1;
    if (!still) scroll.current += v + boostNow;

    // Sky: the panel's gradient, the stars, and the destination on the horizon at its real size.
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, pal.s3);
    sky.addColorStop(1, pal.dusk);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);
    for (const s of starsRef.current) {
      ctx.fillStyle = s.c > 0.8 ? pal.text : s.c > 0.4 ? pal.muted : pal.faint;
      ctx.fillRect(s.x, s.y, 1, 1);
    }
    const pr = Math.max(4, planetR);
    const img = cachedImage(planet(pr));
    if (img.complete) {
      const size = pr * 2 + 2;
      ctx.drawImage(img, Math.round(w / 2 - size / 2), Math.round(horizon - size * 0.62), size, size);
    }

    // The floor: Mode 7. Each scanline below the horizon samples a flat plane at depth z = camH / (y - horizon).
    const floorH = h - horizon;
    const imgData = ctx.createImageData(w, floorH);
    const data = imgData.data;
    const hex = (c: string) => {
      const n = parseInt(c.replace("#", ""), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const cDeep = hex(pal.s3);
    const cA = hex(pal.s2);
    const cB = hex(pal.s1);
    const cGrid = hex(pal.lineDim);
    const cLine = hex(pal.line);
    const cRoute = hex(pal.blue);
    const cGate = hex(pal.orange);
    const camH = 18;
    const gateZ = gate === null ? -1 : 2 + (1 - gate) * 60;
    for (let y = 1; y < floorH; y++) {
      const z = (camH * 24) / y; // depth along the route
      const scale = z / 24;
      const fog = Math.min(1, y / (floorH * 0.55));
      for (let x = 0; x < w; x++) {
        const u = (x - w / 2) * scale; // sideways
        const vv = z + scroll.current * 24;
        let c = (Math.floor(u / 16) + Math.floor(vv / 16)) & 1 ? cA : cB;
        const gu = Math.abs(u % 16) < 0.9 * scale + 0.4;
        const gv = Math.abs(vv % 16) < 0.9 * scale + 0.4;
        if (gu || gv) c = cGrid;
        if (Math.abs(u) < 0.9 * scale + 0.35) c = Math.floor(vv / 6) & 1 ? cRoute : cLine; // the route, dashed
        if (gateZ > 0 && Math.abs(z - gateZ) < 0.9 * scale + 0.5 && Math.abs(u) < 22) c = cGate;
        if (gateZ > 0 && Math.abs(u) > 21 && Math.abs(u) < 23 + scale && z < gateZ && z > gateZ - 6) c = cGate;
        // Ordered fog into the deep near the horizon, the design's 4×4 Bayer dither.
        const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] / 16;
        if (fog < bayer) c = cDeep;
        const i = (y * w + x) * 4;
        data[i] = c[0];
        data[i + 1] = c[1];
        data[i + 2] = c[2];
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, horizon);

    // The probe from behind, in 2×2 pixel blocks: body, panels, and the engine flaring with the crew (and your taps).
    ctx.save();
    ctx.translate(Math.round(w / 2), Math.round(h - 56));
    ctx.scale(2, 2);
    const bx = 0;
    const by = 0;
    ctx.fillStyle = pal.line;
    ctx.fillRect(bx - 22, by + 2, 14, 4);
    ctx.fillRect(bx + 8, by + 2, 14, 4);
    ctx.fillStyle = pal.blue;
    ctx.fillRect(bx - 22, by + 2, 14, 1);
    ctx.fillRect(bx + 8, by + 2, 14, 1);
    ctx.fillStyle = pal.muted;
    ctx.fillRect(bx - 8, by - 4, 16, 16);
    ctx.fillStyle = pal.text;
    ctx.fillRect(bx - 8, by - 4, 16, 2);
    ctx.fillStyle = pal.strip;
    ctx.fillRect(bx - 4, by + 6, 8, 6);
    if (moving || kick.current > 0) {
      const flick = still ? 0 : (Math.random() * 3) | 0;
      const fl = 3 + flick + (kick.current > 0 ? 4 : 0);
      ctx.fillStyle = pal.warm;
      ctx.fillRect(bx - 3, by + 8, 6, fl);
      ctx.fillStyle = pal.orange;
      ctx.fillRect(bx - 2, by + 8 + fl, 4, 2 + (flick & 1));
      ctx.fillStyle = pal.text;
      ctx.fillRect(bx - 1, by + 8, 2, Math.max(1, fl - 2));
    }
    ctx.restore();
  });
  void f;
  return <canvas ref={ref} className="flightfx flightfx--cam" width={w} height={h} aria-hidden="true" />;
}
