// Liftoff's engine: one loop that flies the sky, springs the turbine and throws the sparks. React tells it what the game
// says (setGame, tap, endStreak); it never decides anything about the game itself.
//
// Kept light: about 30 pictures a second while you're pushing and 12 when nobody is; the sky, the costly part, drops to
// every second or third picture on a phone that can't keep up, while the button never does. Nothing runs off screen, in
// a hidden tab, or with reduced motion (a new still picture only when something changes).
import { LEVELS, towardNext } from "../components/ThrustFx";
import { clamp, ease, mix } from "./paint";
import { Sky, forgetSky, prepareSky, skyReady, type SkyLayout, type World } from "./sky";
import { Turbine } from "./turbine";

const STEP_MS = 33;
const IDLE_MS = 80;
/** This long after the last tap it settles to the idle rate. */
const SETTLE_MS = 2500;
const MAX_SPARKS = 150;
const MAX_POPS = 8;

const BLUE_FIRE: [string, number][] = [["#25599f", 1], ["#4a8fe0", 0.72], ["#8ccfff", 0.46], ["#eef3ff", 0.22]];
const HOT_FIRE: [string, number][] = [["#25599f", 1], ["#e8894a", 0.74], ["#ffb37a", 0.5], ["#eef3ff", 0.26]];
const HOT_SPARKS = ["#ffffff", "#ffd9a8", "#ffb37a", "#e8894a"];
const COOL_SPARKS = ["#ffffff", "#b9e2ff", "#8ccfff", "#4a8fe0"];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  c: string;
  s: number;
}

export interface LiftTap {
  /** Where it landed, in CSS pixels from the stage's corner; null for a key. */
  at: { x: number; y: number } | null;
  /** "+4", or null for a press past the 15 a second that count. */
  pop: string | null;
  streak: number;
  level: number;
  levelUp: boolean;
}

export interface LiftParts {
  root: HTMLElement;
  sky: HTMLCanvasElement;
  top: HTMLCanvasElement;
  /** The canvases' wrapper: it shakes. */
  shaker: HTMLElement;
  button: HTMLElement;
  hub: HTMLElement;
  pops: HTMLElement;
}

/** For the checks and the speed test (scripts/check-liftoff.mjs). */
export const liftDebug = { frames: 0, skies: 0, drawMs: [] as number[], every: 1, press: 0, rest: false, running: false, calm: false, ground: false };
if (typeof window !== "undefined") (window as unknown as { __oscLift: typeof liftDebug }).__oscLift = liftDebug;

const images: Record<string, HTMLImageElement> = {};
function image(src: string): HTMLImageElement {
  return (images[src] ??= Object.assign(new Image(), { src }));
}
const PROBE = "/sprites/mission/probe-up.png";
const MARS = "/sprites/mars-32.png";
const ready = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;

export class Liftoff {
  private sky!: Sky;
  private turbine!: Turbine;
  private w = 0;
  private h = 0;
  private wide = false;
  /** CSS pixels per art pixel. */
  private scale = 2;
  private cx = 0;
  private cy = 0;
  private base = 0;
  private full = 0;
  private readonly skyCtx: CanvasRenderingContext2D;
  private readonly topCtx: CanvasRenderingContext2D;
  private wheel: { c: HTMLCanvasElement; x: CanvasRenderingContext2D } | null = null;
  private night: HTMLCanvasElement | null = null; // the probe in shadow

  private world: World = "earth";
  private frozen = false;
  private calm = false;

  private t = 0;
  private streak = 0;
  private level = 0;
  private heat = 0;
  private glow = 0;
  private away = 0;
  private roll = 0;
  private fly = 0;
  private spin = 0;
  private pulses: number[] = [];
  private press = 0;
  private speed = 0;
  private stay = 0;
  private held = false;
  private flash = 0;
  private kick = 0;
  private shake = 0;
  private turn = 0;
  private turnTo = 0;
  private blast = 0;
  private burn = 0;
  private bolts: { t: number; big: boolean }[] = [];
  private waves: { t: number; big: boolean }[] = [];
  private sparks: Spark[] = [];

  private frame = 0;
  private last = 0;
  private lastTap = -1e9;
  private urgent = false;
  private seen = true;
  private dead = false;
  private pictures = 0;
  private cost = 0;
  private readonly watch: IntersectionObserver;
  private hubAt = "";
  private shakeAt = "";

  /** Called after a resize with the turbine's middle and radius, in CSS pixels. */
  onLayout: (at: { x: number; y: number; r: number }) => void = () => {};

  constructor(private readonly el: LiftParts) {
    this.skyCtx = el.sky.getContext("2d", { alpha: false })!;
    this.topCtx = el.top.getContext("2d")!;
    for (const src of [PROBE, MARS]) if (!ready(image(src))) image(src).addEventListener("load", () => this.wake());
    this.watch = new IntersectionObserver(([e]) => {
      this.seen = e.isIntersecting;
      this.wake();
    });
    this.watch.observe(el.root);
    document.addEventListener("visibilitychange", this.wake);
  }

  destroy() {
    this.dead = true;
    forgetSky(this.wake);
    cancelAnimationFrame(this.frame);
    this.watch.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
  }

  /** Fits everything to the stage's size in CSS pixels. `words` is the height the words take at the top of a phone. */
  resize(width: number, height: number, wide: boolean, words: number) {
    // Two screen pixels to an art pixel; more on very big windows, so there's never much more than a 1920 screen to paint.
    const scale = (this.scale = Math.max(2, Math.ceil(Math.sqrt((width * height) / 540_000))));
    const w = Math.ceil(width / scale);
    const h = Math.ceil(height / scale);
    const top = Math.ceil(words / scale);
    if (w === this.w && h === this.h && wide === this.wide && top === this.wordsAt) return;
    this.wordsAt = top;
    this.w = w;
    this.h = h;
    this.wide = wide;
    for (const c of [this.el.sky, this.el.top]) {
      c.width = w;
      c.height = h;
      c.style.width = `${w * scale}px`;
      c.style.height = `${h * scale}px`;
    }
    this.topCtx.imageSmoothingEnabled = false;
    const r = wide ? clamp(Math.round(h * 0.186), 54, 84) : clamp(Math.round(h * 0.185), 44, 66);
    const cx = (this.cx = wide ? Math.round(w * 0.489) : Math.floor(w / 2));
    const cy = (this.cy = h - r - (wide ? 28 : 15));
    const ground = cy - r - (wide ? 14 : 6);
    // OSC-1's middle: standing over the ground at rest, closer to the fire at full speed.
    this.base = wide ? ground - 64 : Math.max(top + 38, ground - 52);
    this.full = wide ? ground - 46 : Math.max(this.base + 6, ground - 42);
    const at: SkyLayout = {
      w,
      h,
      wide,
      cx,
      top: ground,
      radius: Math.round(wide ? Math.max(620, w * 0.86) : Math.max(330, w * 1.5)),
      drop: wide ? 110 : 84,
      sunX: cx + (wide ? 162 : 35),
      far: [cx, wide ? Math.max(40, ground - 140) : Math.max(top + 15, ground - 124)],
      words: wide ? [120, top * 0.55, 210, 80] : [w / 2, top * 0.48, 190, top],
    };
    this.sky = new Sky(at);
    if (this.turbine?.r !== r) {
      this.turbine = new Turbine(r, wide ? 60 : 42);
      const c = document.createElement("canvas");
      c.width = c.height = this.turbine.px.w;
      this.wheel = { c, x: c.getContext("2d")! };
    }
    this.pictures = 0;
    this.hubAt = "";
    this.onLayout({ x: cx * scale, y: cy * scale, r: r * scale });
    // Sizing a canvas wipes it: paint it again before the browser shows it, or the sky blinks black.
    cancelAnimationFrame(this.frame);
    this.run(performance.now());
  }
  private wordsAt = 0;

  /** What the game says: which world is below, and whether THRUST is off. */
  setGame(g: { world: World; frozen: boolean; calm: boolean }) {
    prepareSky(g.world, this.wake);
    if (g.world === this.world && g.frozen === this.frozen && g.calm === this.calm && this.pictures) return;
    this.world = g.world;
    this.frozen = g.frozen;
    this.calm = liftDebug.calm = g.calm;
    if (g.frozen) this.endStreak();
    this.wake();
  }

  tap(tap: LiftTap) {
    const { scale, wide, calm } = this;
    const up = tap.levelUp;
    const r = this.turbine.r;
    this.streak = tap.streak;
    this.level = tap.level;
    this.lastTap = performance.now();
    this.heat = Math.min(1, this.heat + 0.12);
    this.press = 1;
    this.speed = 0;
    this.stay = 2;
    this.flash = 1;
    this.turnTo += 1;
    this.blast = up ? 2 : 1;
    this.kick = Math.max(this.kick, up ? 7 : 3 + tap.level * 0.6);
    if (!calm) {
      this.shake = up ? 4 : tap.level >= 3 ? 2 : 1;
      this.pulses.push(0);
      if (this.pulses.length > 8) this.pulses.shift();
      this.bolts.push({ t: 0, big: up });
      this.waves.push({ t: 0, big: up });
      if (this.waves.length > 6) this.waves.shift();
      const colours = tap.level >= 3 ? HOT_SPARKS : COOL_SPARKS;
      const n = up ? 34 : 8 + tap.level * 4;
      const hx = tap.at ? tap.at.x / scale : this.cx + (Math.random() - 0.5) * r * 0.7;
      const hy = tap.at ? tap.at.y / scale : this.cy + (Math.random() - 0.5) * r * 0.5;
      for (let i = 0; i < n && this.sparks.length < MAX_SPARKS; i++) {
        const a = -Math.PI * (0.08 + Math.random() * 0.84);
        const v = (wide ? 3.6 : 2.7) * (0.5 + Math.random()) * (up ? 1.5 : 1);
        this.sparks.push({
          x: up ? this.cx + Math.cos(a) * r : hx,
          y: up ? this.cy + Math.sin(a) * r * 0.9 : hy,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * (up ? 0.8 : 1.1),
          left: 7 + Math.floor(Math.random() * 9),
          c: colours[Math.floor(Math.random() * 4)],
          s: Math.random() < 0.3 ? 2 : 1,
        });
      }
    }
    if (tap.pop) this.pop(tap.pop, tap.level >= 3);
    this.urgent = true;
    this.wake();
  }

  /** "+4", jumping off the top of the wheel. */
  private pop(text: string, hot: boolean) {
    const { scale } = this;
    const r = this.turbine.r;
    const e = document.createElement("b");
    e.className = hot ? "lift__pop lift__pop--hot" : "lift__pop";
    e.textContent = text;
    e.style.left = `${clamp(this.cx + (Math.random() - 0.5) * r * 1.7, 22, this.w - 26) * scale}px`;
    e.style.top = `${(this.cy - r * (0.72 + Math.random() * 0.2)) * scale}px`;
    e.onanimationend = () => e.remove();
    this.el.pops.append(e);
    if (this.el.pops.childElementCount > MAX_POPS) this.el.pops.firstElementChild?.remove();
  }

  /** The thumb, or the key, is still down: the cap stays down with it. */
  hold(on: boolean) {
    if (this.held === on) return;
    this.held = on;
    this.wake();
  }

  endStreak() {
    this.streak = 0;
    this.level = 0;
    this.wake();
  }

  private wake = () => {
    if (this.dead || this.frame) return;
    this.frame = requestAnimationFrame(this.run);
  };

  private run = (now: number) => {
    this.frame = 0;
    if (this.dead || !this.w || !this.seen || document.hidden) {
      liftDebug.running = false;
      return;
    }
    liftDebug.running = true;
    if (this.calm) {
      this.settle();
      this.draw(true);
      return;
    }
    const busy = now - this.lastTap < SETTLE_MS || this.held || this.glow > 0.08 || this.away > 0.03;
    const wait = busy ? STEP_MS : IDLE_MS;
    const since = now - this.last;
    if (since < wait - 4 && !this.urgent && this.pictures) {
      this.wake();
      return;
    }
    const steps = this.urgent ? 1 : clamp(Math.round(since / STEP_MS), 1, 4);
    this.urgent = false;
    this.last = now;
    for (let i = 0; i < steps; i++) this.step();
    this.pictures++;
    this.draw(!busy || this.pictures % liftDebug.every === 0 || this.pictures < 3);
    this.wake();
  };

  /** Reduced motion: no flight and no spring, just the picture for where things stand. */
  private settle() {
    this.glow = this.level ? 0.25 + this.level * 0.15 : 0;
    this.away = 0;
    this.press = this.held ? 1 : 0;
    this.flash = 0;
    this.kick = 0;
    this.blast = 0;
    this.turn = this.turnTo;
    this.burn = this.glow;
    this.pictures++;
  }

  private step() {
    this.t++;
    this.heat = Math.max(0, this.heat - 0.018);
    this.glow += (this.heat - this.glow) * 0.14;
    this.away += ((this.level >= 3 ? 1 : this.level === 2 ? 0.5 : this.level ? 0.14 : 0) - this.away) * 0.055;
    if (!this.frozen) this.roll += 0.12 + this.glow * 1.5;
    this.fly += 1.2 + this.glow * 10;
    this.spin += 0.12 + this.glow * 0.8;
    this.pulses = this.pulses.map((v) => v + (this.wide ? 26 : 20)).filter((v) => v < 1500);
    this.sky.step(1, this.glow);
    // The spring: down at once, held while the thumb is, then past its rest and back.
    if (this.stay > 0) this.stay--;
    else if (!this.held) {
      this.speed = (this.speed - this.press * 0.62) * 0.6;
      this.press += this.speed;
      if (Math.abs(this.press) < 0.02 && Math.abs(this.speed) < 0.02) this.press = this.speed = 0;
    }
    this.turn += (this.turnTo - this.turn) * 0.42;
    this.flash *= 0.62;
    this.kick *= 0.72;
    this.blast *= 0.74;
    this.burn += (Math.min(1, this.glow) - this.burn) * 0.12;
    if (this.shake) this.shake--;
    for (const b of this.bolts) b.t += 0.34;
    this.bolts = this.bolts.filter((b) => {
      if (b.t >= 1) this.kick = Math.max(this.kick, b.big ? 9 : 5); // it reaches the engine: OSC-1 jumps
      return b.t < 1;
    });
    for (const v of this.waves) v.t++;
    this.waves = this.waves.filter((v) => v.t < (v.big ? 13 : 8));
    for (const p of this.sparks) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.3;
      p.vx *= 0.97;
      p.left--;
    }
    this.sparks = this.sparks.filter((p) => p.left > 0);
  }

  private draw(withSky: boolean) {
    const from = performance.now();
    const { w, h, wide, t, scale } = this;
    const hot = this.level >= 3;
    const m = this.away;
    if (withSky) {
      this.sky.draw({ world: this.world, glow: this.glow, away: m, flash: this.stay > 0, t, roll: this.roll, fly: this.fly, spin: this.spin, pulses: this.pulses });
      this.skyCtx.putImageData(this.sky.px.image, 0, 0);
      liftDebug.skies++;
    }
    const x = this.topCtx;
    x.clearRect(0, 0, w, h);

    // The world ahead, at the far end.
    if (this.world === "earth" && ready(image(MARS))) x.drawImage(image(MARS), Math.round(this.sky.farX - 16 + (wide ? 0 : 36 * (1 - m))), Math.round(this.sky.farY - 16)); // on a phone it sits beside OSC-1, then ahead of it

    // OSC-1.
    const sway = Math.sin(t / 70);
    const px = (wide ? this.cx : this.cx - 19 * (1 - m)) + sway * (wide ? 26 : 10) * m;
    const py = mix(this.base - this.glow * 8, this.full, ease(m)) + Math.sin(t / 26) * 1.5 - this.kick;
    this.probe(x, px, py, mix((wide ? 22 : 16) + this.glow * (wide ? 80 : 52), wide ? 46 : 34, m) + (this.stay ? 6 : 0) + this.kick * 1.5, mix(wide ? 5.5 : 5, wide ? 8 : 7, m), (1 - this.glow) * 0.55, Math.cos(t / 70) * 0.16 * m, hot);

    // Bolts of power on their way up to it.
    const r = this.turbine.r;
    for (const b of this.bolts) {
      const X = mix(this.cx, px, b.t);
      const Y = mix(this.cy - r, py + 20, b.t);
      const s = (b.big ? 8 : 5) + (wide ? 2 : 0);
      for (let i = 0; i < 6; i++) {
        x.fillStyle = i < 2 ? "#ffffff" : hot ? (i < 4 ? "#ffd9a8" : "#e8894a") : i < 4 ? "#b9e2ff" : "#4a8fe0";
        const q = Math.max(1, s - i);
        x.fillRect(Math.round(X - q / 2), Math.round(Y + i * 4), q, 5);
      }
    }

    // The shock ring a tap sends out over the ground.
    for (const v of this.waves) {
      const k = v.t / (v.big ? 13 : 8);
      const a = r * (1.02 + k * (v.big ? 1.5 : 0.5));
      const b = r * (1.06 + k * (v.big ? 1.5 : 0.62));
      const n = Math.ceil(a * 3.4);
      const size = v.big ? 3 : 2;
      x.fillStyle = k < 0.35 ? "#ffffff" : hot ? (k < 0.7 ? "#ffb37a" : "#a8582a") : k < 0.7 ? "#8ccfff" : "#25599f";
      for (let i = 0; i < n; i++) {
        if (k > 0.5 && i % 3 === 0) continue;
        const A = (i / n) * Math.PI * 2;
        x.fillRect(Math.round(this.cx + Math.cos(A) * a), Math.round(this.cy + 4 + Math.sin(A) * b), size, size);
      }
    }

    // The turbine.
    const T = this.turbine;
    if (t % 2 || this.pictures < 3 || this.calm) T.flicker((wide ? 8 : 6) + this.burn * (wide ? 30 : 20) + this.blast * (wide ? 22 : 15), t >> 1, this.calm);
    const lit = this.level >= LEVELS.length ? 12 : this.streak ? Math.max(1, Math.ceil(towardNext(this.streak) * 12)) : 0;
    T.draw({ press: this.press, flash: this.flash, turn: this.turn, lit, hot, cold: this.frozen, glow: this.glow, flame: this.burn, t });
    const dip = Math.round(Math.max(-0.3, this.press) * (wide ? 4 : 3));
    if (this.wheel) {
      this.wheel.x.putImageData(T.px.image, 0, 0);
      x.drawImage(this.wheel.c, this.cx - T.half, this.cy - T.half + dip);
    }
    for (const p of this.sparks) {
      x.fillStyle = p.c;
      x.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }

    // The word rides on the cap, and the whole picture jolts.
    const rise = Math.round(T.rise * (1 - clamp(this.press, -0.35, 1)));
    const hub = `translate(-50%,-50%) translateY(${(dip - rise) * scale}px)`;
    if (hub !== this.hubAt) this.el.hub.style.transform = this.hubAt = hub;
    const jolt = this.shake ? (this.shake > 2 ? 2 : 1) * (t & 1 ? 1 : -1) : 0;
    const shake = jolt ? `translate(${t & 2 ? jolt : 0}px,${jolt * 2}px)` : "";
    if (shake !== this.shakeAt) this.el.shaker.style.transform = this.shakeAt = shake;

    // A slow phone: paint the sky less often, never the button. Judged on pictures that had a sky in them.
    const ms = performance.now() - from;
    if (withSky && !this.calm && this.pictures > 4) {
      this.cost += (ms - this.cost) * (this.cost ? 0.08 : 1);
      liftDebug.every = this.cost > 24 ? 3 : this.cost > 13 ? 2 : 1;
    }
    liftDebug.frames++;
    liftDebug.ground = skyReady(this.world);
    liftDebug.press = this.press;
    liftDebug.rest = this.press === 0;
    liftDebug.drawMs.push(ms);
    if (liftDebug.drawMs.length > 240) liftDebug.drawMs.shift();
  }

  private probe(x: CanvasRenderingContext2D, px: number, py: number, len: number, width: number, dim: number, lean: number, hot: boolean) {
    const img = image(PROBE);
    px = Math.round(px);
    py = Math.round(py);
    if (!this.frozen) {
      for (const [c, k] of hot ? HOT_FIRE : BLUE_FIRE) {
        x.fillStyle = c;
        const L = len * (0.5 + k * 0.5);
        for (let i = 0; i < L; i++) {
          const q = i / L;
          const half = width * k * (q < 0.16 ? 0.75 + q * 1.6 : 1 - Math.pow((q - 0.16) / 0.84, 1.3)) + (i & 4 && !this.calm ? Math.random() * 1.1 : 0);
          if (half > 0.4) x.fillRect(Math.round(px - half), py + 20 + i, Math.max(1, Math.round(half * 2)), 1);
        }
      }
    }
    if (!ready(img)) return;
    const k = Math.round(lean * 6);
    if (!k) x.drawImage(img, px - 40, py - 34);
    else for (let i = 0; i < 80; i += 4) x.drawImage(img, i, 0, 4, 64, px + i - 40, py - 34 + Math.round(((i - 38) / 40) * k), 4, 64);
    if (dim <= 0.02) return;
    if (!this.night) {
      const c = (this.night = document.createElement("canvas"));
      c.width = 80;
      c.height = 64;
      const q = c.getContext("2d")!;
      q.drawImage(img, 0, 0);
      q.globalCompositeOperation = "source-atop";
      q.fillStyle = "rgba(5,9,26,.6)";
      q.fillRect(0, 0, 80, 64);
    }
    x.globalAlpha = dim;
    x.drawImage(this.night, px - 40, py - 34);
    x.globalAlpha = 1;
  }
}
