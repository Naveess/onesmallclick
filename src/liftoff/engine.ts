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
export const liftDebug = { mood: "fly", frames: 0, skies: 0, drawMs: [] as number[], every: 1, press: 0, rest: false, running: false, calm: false, ground: false };
if (typeof window !== "undefined") (window as unknown as { __oscLift: typeof liftDebug }).__oscLift = liftDebug;

const images: Record<string, HTMLImageElement> = {};
function image(src: string): HTMLImageElement {
  return (images[src] ??= Object.assign(new Image(), { src }));
}
/** What's going on, as far as the picture cares. Maintenance and a time-out (`frozen`) turn the wheel grey in any of them. */
export type Mood =
  /** Under way. */
  | "fly"
  /** Nobody's been here for hours: the probe waits on a pilot flame. */
  | "idle"
  /** The signal is lost: everything's cold, and PING has the button's place. */
  | "safe"
  /** Arrived: round and round the planet while the crew votes. */
  | "orbit"
  /** The last hour: down to the ground with the engine firing. */
  | "burn";

const PROBE = "/sprites/mission/probe-up.png";
const PROBE_SMALL = "/sprites/probe.png";
const PLANET = "/sprites/mars-rotating-sheet.png";
const PLANET_SMALL = "/sprites/mars-rotating-64-sheet.png";
/** Steps between safe mode's calls up to the probe. */
const CALL_EVERY = 46;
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
  private aside = 0;
  private readonly skyCtx: CanvasRenderingContext2D;
  private readonly topCtx: CanvasRenderingContext2D;
  private wheel: { c: HTMLCanvasElement; x: CanvasRenderingContext2D } | null = null;
  private night: HTMLCanvasElement | null = null; // the probe in shadow

  private world: World = "earth";
  private mood: Mood = "fly";
  private frozen = false;
  private calm = false;
  /** Safe mode: today's Ping is still to be had; and one is on its way. */
  private canPing = false;
  private pinging = false;
  /** 0..1, how near the ground is in the landing burn. */
  private down = 0;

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
  /** 0..1: the sun's gone down (safe mode). */
  private dim = 0;
  /** Where OSC-1 is on its way round, and how far apart safe mode's calls have got. */
  private round = 2.2;
  private calls: number[] = [];
  private bolts: { t: number; big: boolean; hot: boolean }[] = [];
  private waves: { t: number; big: boolean; hot: boolean }[] = [];
  /** In orbit: the planet's middle, radius, and its path round it. */
  private planet = { x: 0, y: 0, r: 46, rx: 80, ry: 20, tilt: 8, big: true };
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
    for (const src of [PROBE, MARS, PROBE_SMALL, PLANET, PLANET_SMALL]) if (!ready(image(src))) image(src).addEventListener("load", () => this.wake());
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
    // A phone with a lot to say (the burn, big text) gives the wheel less room, never less than a thumb needs.
    const r = wide ? clamp(Math.round(h * 0.186), 54, 84) : clamp(Math.min(Math.round(h * 0.185), (h - top - 60) >> 1), 42, 66);
    // In the middle, a little left of the Shop; with no room for the Shop, over to the right of the words.
    const cx = (this.cx = wide ? Math.round(w * (width < 1160 ? 0.61 : 0.489)) : Math.floor(w / 2));
    const cy = (this.cy = h - r - (wide ? 28 : 15));
    const ground = cy - r - (wide ? 14 : 6);
    // OSC-1's middle: standing over the ground at rest, closer to the fire at full speed.
    this.base = wide ? ground - 64 : Math.max(top + 38, ground - 52);
    this.full = wide ? ground - 46 : Math.max(this.base + 6, ground - 42);
    // A small phone with a lot to say: OSC-1 stands off to the side, so the wheel never covers it.
    this.aside = wide ? 0 : clamp((66 - (ground - top)) / 24) * Math.max(0, cx - 19 - 42);
    const gap = cy - r - (wide ? 30 : top);
    const big = wide || gap >= 78; // on a phone it sits behind the wheel a little, rather than small
    const R = big ? 47 : 23;
    const rx = Math.min(R * 2.1, w / 2 - 22);
    this.planet = { x: cx, y: Math.round(wide ? cy - r - gap / 2 - 6 : big ? top + Math.max(R + 4, gap / 2) : cy - r - gap / 2), r: R, rx, ry: R * 0.42, tilt: R * 0.22, big };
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
      planet: [this.planet.x, this.planet.y, R],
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

  /** What the game says: which world is below, what's going on, and whether THRUST is off. */
  setGame(g: { world: World; mood: Mood; frozen: boolean; calm: boolean; canPing: boolean; pinging: boolean; down: number }) {
    prepareSky(g.world, this.wake);
    const was = this.mood;
    const same = g.world === this.world && g.mood === was && g.frozen === this.frozen && g.calm === this.calm && g.canPing === this.canPing && g.pinging === this.pinging && Math.abs(g.down - this.down) < 0.004;
    if (same && this.pictures) return;
    this.world = g.world;
    this.mood = g.mood;
    this.frozen = g.frozen;
    this.canPing = g.canPing;
    this.pinging = g.pinging;
    this.down = g.down;
    this.calm = liftDebug.calm = g.calm;
    liftDebug.mood = g.mood;
    if (g.frozen || g.mood === "safe") this.endStreak();
    if (g.mood !== was) {
      if (this.pictures < 3) this.dim = this.dusk(); // it opened like this: no sunset to watch
      else if (was === "safe" && !g.frozen) this.ignite();
      if (g.mood === "safe") this.bolts = [];
    }
    this.wake();
  }

  private dusk = () => (this.mood === "safe" ? 1 : this.mood === "idle" ? 0.45 : 0);

  /** The signal's back: the engine catches, all at once. */
  private ignite() {
    if (this.calm) return;
    this.lastTap = performance.now();
    this.heat = 1;
    this.blast = 2;
    this.flash = 1;
    this.shake = 4;
    this.kick = 9;
    this.waves.push({ t: 0, big: true, hot: false });
    this.pulses.push(0);
    this.throwSparks(34, COOL_SPARKS, true, null);
  }

  /** PING went down in safe mode: one big call up to the probe. */
  call() {
    this.press = 1;
    this.speed = 0;
    this.stay = 2;
    this.flash = 1;
    this.lastTap = performance.now();
    if (!this.calm) {
      this.shake = 2;
      this.calls.push(0);
      this.waves.push({ t: 0, big: true, hot: true });
      this.throwSparks(18, HOT_SPARKS, true, null);
    }
    this.urgent = true;
    this.wake();
  }

  private throwSparks(n: number, colours: string[], rim: boolean, at: { x: number; y: number } | null) {
    const r = this.turbine.r;
    const hx = at ? at.x / this.scale : this.cx + (Math.random() - 0.5) * r * 0.7;
    const hy = at ? at.y / this.scale : this.cy + (Math.random() - 0.5) * r * 0.5;
    for (let i = 0; i < n && this.sparks.length < MAX_SPARKS; i++) {
      const a = -Math.PI * (0.08 + Math.random() * 0.84);
      const v = (this.wide ? 3.6 : 2.7) * (0.5 + Math.random()) * (rim ? 1.5 : 1);
      this.sparks.push({
        x: rim ? this.cx + Math.cos(a) * r : hx,
        y: rim ? this.cy + Math.sin(a) * r * 0.9 : hy,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * (rim ? 0.8 : 1.1),
        left: 7 + Math.floor(Math.random() * 9),
        c: colours[Math.floor(Math.random() * 4)],
        s: Math.random() < 0.3 ? 2 : 1,
      });
    }
  }

  tap(tap: LiftTap) {
    const { calm } = this;
    const up = tap.levelUp;
    const hot = tap.level >= 3 || this.mood === "burn";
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
      this.bolts.push({ t: 0, big: up, hot });
      this.waves.push({ t: 0, big: up, hot });
      if (this.waves.length > 6) this.waves.shift();
      this.throwSparks(up ? 34 : 8 + tap.level * 4, hot ? HOT_SPARKS : COOL_SPARKS, up, tap.at);
    }
    if (tap.pop) this.pop(tap.pop, hot);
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
    this.glow = this.level ? 0.25 + this.level * 0.15 : this.mood === "burn" && !this.frozen ? 0.4 : 0;
    this.dim = this.dusk();
    this.calls = [];
    this.waves = [];
    this.bolts = [];
    this.sparks = [];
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
    const { mood } = this;
    const burning = mood === "burn" && !this.frozen;
    this.glow += (Math.max(this.heat, burning ? 0.34 : 0) - this.glow) * 0.14;
    // Only on the way does the ground fall away: in the burn it's where we're going.
    this.away += ((mood !== "fly" ? 0 : this.level >= 3 ? 1 : this.level === 2 ? 0.5 : this.level ? 0.14 : 0) - this.away) * 0.055;
    this.dim += (this.dusk() - this.dim) * 0.05;
    if (!this.frozen && mood !== "idle") this.roll += 0.12 + this.glow * 1.5;
    if (!this.frozen) this.round += 0.011 + this.glow * 0.075;
    if (mood === "safe" && !this.frozen && this.canPing && this.t % (this.pinging ? 12 : CALL_EVERY) === 0) this.calls.push(0);
    this.calls = this.calls.map((v) => v + 0.045).filter((v) => v < 1);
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
    // The burn: embers off the engine's fire, streaming up past OSC-1.
    if (burning && this.sparks.length < MAX_SPARKS && Math.random() < 0.3 + this.glow * 0.5) {
      const side = Math.random() < 0.5 ? -1 : 1;
      this.sparks.push({ x: this.cx - (this.wide ? 0 : 19) + side * (10 + Math.random() * 34), y: this.cy - this.turbine.r - 4, vx: side * Math.random() * 0.6, vy: -4 - Math.random() * 4, left: 22, c: HOT_SPARKS[1 + Math.floor(Math.random() * 3)], s: 1 });
    }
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
    const { mood } = this;
    const hot = this.level >= 3 || mood === "burn";
    const m = this.away;
    const orbit = mood === "orbit";
    if (withSky) {
      if (orbit) this.sky.space({ glow: this.glow, t });
      else this.sky.draw({ world: this.world, glow: this.glow, away: m, sink: mood === "burn" ? (1 - this.down) * 0.42 : 0, dim: this.dim, flash: this.stay > 0 && mood !== "safe", t, roll: this.roll, fly: this.fly, spin: this.spin, pulses: this.pulses });
      this.skyCtx.putImageData(this.sky.px.image, 0, 0);
      liftDebug.skies++;
    }
    const x = this.topCtx;
    x.clearRect(0, 0, w, h);
    const r = this.turbine.r;
    let px: number;
    let py: number;
    if (orbit) [px, py] = this.circle(x);
    else {
      // The world ahead, at the far end.
      if (this.world === "earth" && ready(image(MARS))) x.drawImage(image(MARS), Math.round(this.sky.farX - 16 + (wide ? 0 : 36 * (1 - m))), Math.round(this.sky.farY - 16)); // on a phone it sits beside OSC-1, then ahead of it
      // OSC-1. With its engine off it drifts; in the burn it comes down with the ground.
      const off = mood === "safe" || this.frozen;
      const sway = Math.sin(t / 70);
      const drift = this.calm ? 0 : this.dim;
      px = (wide ? this.cx : this.cx - 19 * (1 - m) - this.aside) + sway * ((wide ? 26 : 10) * m + 5 * drift);
      py = mix(this.base - this.glow * 8, this.full, ease(m)) + Math.sin(t / 26) * 1.5 - this.kick - (mood === "burn" && wide ? (1 - this.down) * 24 : 0);
      const long = mood === "idle" && this.glow < 0.05 ? (wide ? 7 : 6) : mix((wide ? 22 : 16) + this.glow * (wide ? 80 : 52), wide ? 46 : 34, m) + (this.stay ? 6 : 0) + this.kick * 1.5;
      const fat = mood === "idle" && this.glow < 0.05 ? 3 : mix(wide ? 5.5 : 5, wide ? 8 : 7, m);
      this.probe(x, px, py, off ? 0 : long, fat, off ? 1 : (1 - this.glow) * 0.55, Math.cos(t / 70) * 0.16 * m + Math.sin(t / 90) * 0.3 * drift, hot);
      // Safe mode: one small light still blinks on the dish, and PING calls up to it.
      if (mood === "safe") {
        if (this.calm || (t >> 4) % 3 === 0) {
          x.fillStyle = "#ffb37a";
          x.fillRect(Math.round(px) - 1, Math.round(py) - 34, 3, 3);
        }
        for (const k of this.calm && this.canPing ? [0.3, 0.6] : this.calls) this.ripple(x, k, px, py + 22);
      }
    }

    // Bolts of power on their way up to it.
    for (const b of this.bolts) {
      const X = mix(this.cx, px, b.t);
      const Y = mix(this.cy - r, py + 20, b.t);
      const s = (b.big ? 8 : 5) + (wide ? 2 : 0);
      for (let i = 0; i < 6; i++) {
        x.fillStyle = i < 2 ? "#ffffff" : b.hot ? (i < 4 ? "#ffd9a8" : "#e8894a") : i < 4 ? "#b9e2ff" : "#4a8fe0";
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
      x.fillStyle = k < 0.35 ? "#ffffff" : v.hot ? (k < 0.7 ? "#ffb37a" : "#a8582a") : k < 0.7 ? "#8ccfff" : "#25599f";
      for (let i = 0; i < n; i++) {
        if (k > 0.5 && i % 3 === 0) continue;
        const A = (i / n) * Math.PI * 2;
        x.fillRect(Math.round(this.cx + Math.cos(A) * a), Math.round(this.cy + 4 + Math.sin(A) * b), size, size);
      }
    }

    // The turbine.
    const T = this.turbine;
    const pilot = mood === "idle" && this.glow < 0.05;
    if (pilot) T.pilot(wide ? 9 : 7, t >> 2);
    else if (t % 2 || this.pictures < 3 || this.calm) T.flicker((wide ? 8 : 6) + this.burn * (wide ? 30 : 20) + this.blast * (wide ? 22 : 15), t >> 1, this.calm);
    const lit = this.level >= LEVELS.length ? 12 : this.streak ? Math.max(1, Math.ceil(towardNext(this.streak) * 12)) : 0;
    T.draw({ press: this.press, flash: this.flash, turn: this.turn, lit, hot, cold: this.frozen || mood === "safe", ember: mood === "safe" && this.canPing && !this.frozen ? (this.calm ? 0.7 : this.pinging ? 1 : 0.5 + 0.5 * Math.sin(t / 9)) : null, glow: this.glow, flame: this.burn, t });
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

  /** Safe mode: a curve of light on its way from PING up to the probe. */
  private ripple(x: CanvasRenderingContext2D, k: number, toX: number, to: number) {
    const mid = mix(this.cx, toX, k);
    const from = this.cy - this.turbine.r - 2;
    const y = mix(from, to, k);
    const half = 9 + k * (this.wide ? 30 : 22);
    x.fillStyle = k < 0.25 ? "#ffd9a8" : k < 0.65 ? "#ffb37a" : "#a8582a";
    for (let i = -half; i <= half; i++) x.fillRect(Math.round(mid + i), Math.round(y + (i / half) ** 2 * half * 0.45), 1, 2);
  }

  /** In orbit: the planet turning, and OSC-1 going round behind it and back in front. Returns where OSC-1 is. */
  private circle(x: CanvasRenderingContext2D): [number, number] {
    const { planet: p, t } = this;
    const at = (a: number): [number, number] => [p.x + Math.cos(a) * p.rx, p.y + Math.sin(a) * p.ry - Math.cos(a) * p.tilt];
    const [px, py] = at(this.round);
    const front = Math.sin(this.round) > -0.05;
    const small = image(PROBE_SMALL);
    const ship = () => {
      // A trail of light behind it, then the probe, facing the way it's going.
      for (let i = 14 + this.glow * 26; i > 0; i--) {
        const [a, b] = at(this.round - 0.2 - i * 0.028);
        x.fillStyle = i < 5 ? "#eef3ff" : i < 14 ? "#8ccfff" : "#25599f";
        x.fillRect(Math.round(a), Math.round(b), i < 9 ? 2 : 1, i < 9 ? 2 : 1);
      }
      if (!ready(small)) return;
      x.save();
      x.translate(Math.round(px), Math.round(py));
      if (front) x.scale(-1, 1); // its engine is on the left of the art, and the near side runs right to left
      x.drawImage(small, -32, -20);
      x.restore();
    };
    const path = (near: boolean) => {
      const n = Math.round(p.rx * 1.1);
      for (let i = 0; i < n; i++) {
        const a = ((i + (near ? 0 : n)) / n) * Math.PI;
        const [X, Y] = at(a);
        if (i % 3 === 0) continue;
        x.fillStyle = near ? "#4a8fe0" : "#25599f";
        x.fillRect(Math.round(X), Math.round(Y), 1, 1);
      }
    };
    path(false);
    if (!front) ship();
    const disc = image(p.big ? PLANET : PLANET_SMALL);
    const size = p.big ? 128 : 64;
    // The art sits a little off the middle of its frame.
    if (ready(disc)) x.drawImage(disc, (this.calm ? 0 : Math.floor(t / 28) % 5) * size, 0, size, size, Math.round(p.x - size * 0.495), Math.round(p.y - size * 0.49), size, size);
    path(true);
    if (front) ship();
    return [px, py];
  }

  private probe(x: CanvasRenderingContext2D, px: number, py: number, len: number, width: number, dim: number, lean: number, hot: boolean) {
    const img = image(PROBE);
    px = Math.round(px);
    py = Math.round(py);
    if (len > 0) {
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
    const stamp = (art: CanvasImageSource) => {
      if (!k) x.drawImage(art, px - 40, py - 34);
      else for (let i = 0; i < 80; i += 4) x.drawImage(art, i, 0, 4, 64, px + i - 40, py - 34 + Math.round(((i - 38) / 40) * k), 4, 64);
    };
    stamp(img);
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
    stamp(this.night);
    x.globalAlpha = 1;
  }
}
