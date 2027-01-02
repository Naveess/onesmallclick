// Liftoff's sky: the sunrise over the world you're leaving, which falls away into a tunnel of sunlight as the streak
// climbs. The mock-up (design/mockups/mission-411) worked out a dozen exponentials per pixel per frame and was three
// times too slow for an older phone. Here each pixel keeps its height, its angle and its distance from the sun as small
// numbers, and every frame only fills short tables for those numbers: a pixel is a few lookups and one dither.
import { DITHER, Pixels, TAU, clamp, colour, ease, hash, inSlices, noise, noiseField, ramp, type Ramp, type Slices } from "./paint";

export type World = "earth" | "mars";

const SKY: Record<World, Ramp> = {
  earth: ramp("02040b 04060f 05091a 081128 0a1636 0f2150 13305e 1c3a6e 2b5a8f 5aa4e0 8ccfff b9e2ff eef3ff ffd9a8 ffb37a e8894a"),
  mars: ramp("02040b 04060f 060a1c 0e111b 1e1630 2a1420 3a1e10 5a2c12 8a4620 a8582a e8894a ffb37a ffd9a8 eef3ff b9e2ff 8ccfff"),
};
const LAND: Record<World, Ramp> = {
  earth: ramp("02040b 04060f 05091a 060d24 081128 0b1838 13285a 1a3566 2b4c86 2b5a8f 5aa4e0 b9e2ff eef3ff"),
  mars: ramp("02040b 04060f 0a0a14 160c06 1f0f08 2a170b 3a1e10 5a2c12 8a4620 a8582a e8894a ffb37a ffd9a8"),
};
const WHITE = colour("#ffffff");
const PALE = colour("#eef3ff");
const WARM = colour("#ffd9a8");
const ORANGE = colour("#ffb37a");
const RUST = colour("#a8582a");
const BLUE = colour("#7fb0e6");
const DIM = colour("#3c5a8e");
const CITY = colour("#ffb37a");
const CITY_DIM = colour("#8a4620");

/** Distances are kept in quarter pixels. */
const Q = 4;
const EXP = Float32Array.from({ length: 1025 }, (_, i) => (i > 1020 ? 0 : Math.exp(-i / 128)));
const fall = (v: number) => (v >= 8 ? 0 : EXP[(v * 128) | 0]);

// ---------- The textures, made once and kept ----------

const TEX_W = 1024;
const TEX_H = 256;
/** Each world's ground once it's made; plain dark ground until then (a fraction of a second). */
const worlds: Record<World, Uint8Array> = { earth: new Uint8Array(0), mars: new Uint8Array(0) };

/** A world's ground, seen from orbit: how much light each spot throws back (0..127), and in the lowest bit a city. */
function* makeWorld(world: World): Slices<Uint8Array> {
  const w = TEX_W;
  const h = TEX_H;
  const earth = world === "earth";
  const H = yield* noiseField(w, h, (i) => i / 64, (j) => j / 64, 6, 16, 3);
  if (!earth) {
    const canyon = yield* noiseField(w, h, (i) => i / 64 + 0.4, (j) => (j / 64) * 1.3, 4, 16, 40);
    for (let k = 0; k < H.length; k++) {
      const r = 1 - Math.abs(2 * canyon[k] - 1);
      H[k] = H[k] * 0.75 + (r > 0.93 ? -(r - 0.93) * 3.2 : 0) + 0.1;
    }
    for (let n = 0; n < 230; n++) {
      if (n % 16 === 0) yield;
      const x = (hash(n, 1) * w) | 0;
      const y = (hash(n, 2) * h) | 0;
      const r = 2.5 + Math.pow(hash(n, 3), 5) * 26;
      const reach = (r * 1.4) | 0;
      const deep = Math.min(1, r / 9 + 0.3);
      for (let b = -reach; b <= reach; b++) {
        if (y + b < 0 || y + b >= h) continue;
        for (let a = -reach; a <= reach; a++) {
          const d = Math.hypot(a, b) / r;
          if (d < 1.4) H[(y + b) * w + ((x + a + w) % w)] += (d < 1 ? -0.16 * (1 - d * d) : (0.085 * (1.4 - d)) / 0.4) * deep;
        }
      }
    }
  }
  const cloud = earth ? yield* noiseField(w, h, (i) => i / 40, (j) => j / 22, 3, 0, 77) : null;
  const out = new Uint8Array(w * h);
  for (let j = 0, k = 0; j < h; j++) {
    if (j % 16 === 0) yield;
    const up = Math.max(0, j - 1) * w;
    const down = Math.min(h - 1, j + 1) * w;
    for (let i = 0; i < w; i++, k++) {
      let light = clamp(0.5 + (H[down + i] - H[up + i]) * (earth ? 5 : 9) + (H[j * w + ((i + 2) % w)] - H[k]) * 3, 0, 1.5);
      let city = 0;
      if (cloud) {
        const land = H[k] > 0.53;
        light = land ? light * 0.9 + 0.12 : 0.34 + (cloud[k] > 0.62 ? 0.7 : 0);
        if (land && hash(i, j, 5) > 0.74 && noise(i / 9, j / 9, 9) > 0.56) city = 1;
      }
      out[k] = (Math.min(127, Math.round(light * 84)) << 1) | city;
    }
  }
  return out;
}

const TUNNEL_SIZE = 512;
let walls = new Uint8Array(0);

/** The streaks of light the tunnel's walls are made of: 512 angles by 512 depths, both wrapping round. */
function* makeWalls(): Slices<Uint8Array> {
  const n = TUNNEL_SIZE;
  const v = (j: number) => ((j - 64) / n) * 6;
  const a = yield* noiseField(n, n + 64, (i) => (i / n) * 14, v, 4, 0, 1);
  // The same field half a turn on, so the seam at the back is never seen.
  const b = yield* noiseField(n, n + 64, (i) => ((i / n + 0.5) % 1) * 14 + 30, v, 4, 0, 1);
  const grain = yield* noiseField(n, n + 64, (i) => i / 2.2, (j) => ((j - 64) / n) * 11, 1, 0, 6);
  const at = (i: number, j: number) => {
    const k = (j + 64) * n + i;
    const near = Math.abs(i / n - 0.5);
    const g = grain[k];
    return a[k] * (0.5 - near) * 2 + b[k] * near * 2 + (g > 0.7 ? (g - 0.7) * 1.02 : 0);
  };
  const out = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) {
    if (j % 16 === 0) yield;
    const blend = j >= n - 64 ? (j - (n - 64)) / 64 : 0;
    for (let i = 0; i < n; i++) {
      const v = blend ? at(i, j) * (1 - blend) + at(i, j - n) * blend : at(i, j);
      out[j * n + i] = Math.round(clamp((v - 0.36) * 1.8) * 255);
    }
  }
  return out;
}

const asked = new Set<World | "walls">();
const waiting = new Set<() => void>();

/** Starts making what the sky needs, once, a few milliseconds at a time; `then` is told as each part is ready. */
export function prepareSky(world: World, then: () => void) {
  waiting.add(then);
  const tell = () => waiting.forEach((fn) => fn());
  if (!asked.has(world)) {
    asked.add(world);
    inSlices(makeWorld(world), (made) => {
      worlds[world] = made as Uint8Array<ArrayBuffer>;
      tell();
    });
  }
  if (!asked.has("walls")) {
    asked.add("walls");
    inSlices(makeWalls(), (made) => {
      walls = made as Uint8Array<ArrayBuffer>;
      tell();
    });
  }
}

/** A screen that's gone has nothing to repaint. */
export function forgetSky(then: () => void) {
  waiting.delete(then);
}

/** For the checks: whether this world's ground and the tunnel's walls are made. */
export const skyReady = (world: World) => worlds[world].length > 0 && walls.length > 0;

// ---------- The layout ----------

export interface SkyLayout {
  w: number;
  h: number;
  wide: boolean;
  /** The middle and top of the ground's curve, and its radius. */
  cx: number;
  top: number;
  radius: number;
  /** How many rows the ground falls at full speed. */
  drop: number;
  /** Where the sun comes up. */
  sunX: number;
  /** The tunnel's far end. */
  far: [number, number];
  /** Where the words sit: middle and half-size. It stays dark there so they always read. */
  words: [number, number, number, number];
  /** In orbit: the planet's middle and radius. */
  planet: [number, number, number];
}

/** What the sky shows this frame. */
export interface SkyState {
  world: World;
  /** 0..1: how hard you're pushing. */
  glow: number;
  /** 0..1: how far the ground has fallen away into the tunnel. */
  away: number;
  /** 0..1: how far below its usual place the ground still is, on the way down to it. */
  sink: number;
  /** 0..1: how far the sun has gone down (safe mode, and a little while the probe waits). */
  dim: number;
  /** A tap just landed. */
  flash: boolean;
  /** Steps of 33 ms since the start. */
  t: number;
  /** How far the ground has turned, and the tunnel has flown and spun. */
  roll: number;
  fly: number;
  spin: number;
  /** Rings of light running down the tunnel, one per tap: how deep each has got. */
  pulses: number[];
}

const PULSE = 1600;

export class Sky {
  readonly px: Pixels;
  /** Where the tunnel's far end was drawn last, for Mars. */
  farX = 0;
  farY = 0;
  private readonly alt: Int16Array; // quarter pixels above the ground; below it, negative
  private readonly ang: Uint16Array;
  private readonly sun: Uint16Array;
  private readonly tex: Uint32Array; // the ground texture's row, and column before it turns
  private readonly spanFrom: Int16Array;
  private readonly spanTo: Int16Array;
  private readonly wall: Uint32Array; // the tunnel texture's row and column
  private readonly depth: Uint16Array;
  private readonly bright: Uint8Array; // how near the tunnel's mouth
  private readonly dark: Float32Array;
  private readonly margin: number;
  private readonly span: number;
  private readonly sunY: number;
  private readonly stars: [number, number, number][];
  private readonly streaks: [number, number][];
  private readonly pulse = new Float32Array(PULSE + 64);
  // This frame's tables, one entry per quarter pixel.
  private readonly tAlt: Float32Array;
  private readonly tHaze: Float32Array;
  private readonly tFade: Float32Array;
  private readonly tAng: Float32Array;
  private readonly tGround: Float32Array;
  private readonly tSun: Float32Array;
  private readonly tDeep: Float32Array;
  private readonly tDeepHaze: Float32Array;
  private readonly tWall = new Float32Array(256);
  private readonly tRing = new Float32Array(256);
  private readonly tCore = new Float32Array(256);

  constructor(readonly at: SkyLayout) {
    const { w, h, wide, cx, top, radius: R, drop, sunX, far, words } = at;
    this.px = new Pixels(w, h);
    const rows = h + drop;
    const cy = top + R;
    const lean = (sunX - cx) / R;
    const sunAngle = Math.asin(lean);
    this.sunY = cy - Math.sqrt(1 - lean * lean) * R;
    const n = w * rows;
    this.alt = new Int16Array(n);
    this.ang = new Uint16Array(n);
    this.sun = new Uint16Array(n);
    this.tex = new Uint32Array(n);
    this.spanFrom = new Int16Array(rows);
    this.spanTo = new Int16Array(rows);
    let maxAlt = 0;
    let maxDeep = 0;
    let maxAng = 0;
    let maxSun = 0;
    for (let r = 0, k = 0; r < rows; r++) {
      const y = r - drop;
      let from = w;
      let to = w;
      for (let x = 0; x < w; x++, k++) {
        const dx = (x - cx) / R;
        const dy = (y - cy) / R;
        const d = Math.hypot(dx, dy);
        const a = (this.alt[k] = Math.round((d - 1) * R * Q));
        const g = (this.ang[k] = Math.round(Math.abs((Math.atan2(dx, -dy) - sunAngle) * R) * Q));
        const s = (this.sun[k] = Math.round(Math.hypot(x - sunX, (y - this.sunY) * 1.15) * Q));
        if (a > maxAlt) maxAlt = a;
        if (-a > maxDeep) maxDeep = -a;
        if (g > maxAng) maxAng = g;
        if (s > maxSun) maxSun = s;
        if (a < 0) {
          if (from === w) from = x;
          to = x + 1;
          const z = Math.sqrt(Math.max(0, 1 - d * d));
          const lat = Math.atan2(z, -dy);
          const lon = dx / Math.max(0.3, Math.sqrt(dy * dy + z * z));
          const u = (Math.round(lon * (wide ? 330 : 200)) + 4096) & (TEX_W - 1);
          this.tex[k] = (clamp(Math.round(lat * (wide ? 250 : 205)), 0, TEX_H - 1) << 10) | u;
        }
      }
      this.spanFrom[r] = from;
      this.spanTo[r] = from === w ? w : to;
    }
    this.tAlt = new Float32Array(maxAlt + 1);
    this.tHaze = new Float32Array(maxAlt + 1);
    this.tFade = new Float32Array(maxAlt + 1);
    this.tAng = new Float32Array(maxAng + 1);
    this.tGround = new Float32Array(maxAng + 1);
    this.tSun = new Float32Array(maxSun + 1);
    this.tDeep = new Float32Array(maxDeep + 1);
    this.tDeepHaze = new Float32Array(maxDeep + 1);

    // The tunnel: a margin round the screen lets its far end drift.
    const m = (this.margin = wide ? 14 : 8);
    const span = (this.span = w + m * 2);
    const N = span * (h + m * 2);
    this.wall = new Uint32Array(N);
    this.depth = new Uint16Array(N);
    this.bright = new Uint8Array(N);
    for (let y = 0, k = 0; y < h + m * 2; y++) {
      for (let x = 0; x < span; x++, k++) {
        const dx = x - m - far[0];
        const dy = (y - m - far[1]) * (wide ? 1.1 : 0.86);
        const r = Math.hypot(dx, dy) + 0.01;
        const z = Math.min(60000, ((wide ? 9000 : 4600) / r) * 1.6) | 0;
        const a = (((Math.atan2(dy, dx) / TAU + 0.5) * TUNNEL_SIZE) | 0) + (z >> 3);
        this.depth[k] = z;
        this.wall[k] = ((z & 511) << 9) | (a & 511);
        this.bright[k] = Math.round(clamp((r - (wide ? 22 : 13)) / (wide ? 330 : 190)) * 255);
      }
    }
    for (let i = 0; i < 256; i++) this.tCore[i] = Math.pow(1 - i / 255, 8);

    const dark = (this.dark = new Float32Array(w * h));
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k++) dark[k] = 1 - 0.9 * clamp(1.5 - Math.hypot((x - words[0]) / words[2], (y - words[1]) / words[3]) * 1.1);

    // Seeded, so a resize doesn't shuffle the stars.
    this.stars = Array.from({ length: Math.round((w * (top + drop)) / (wide ? 750 : 1000)) }, (_, i) => [(hash(i, 1, 90) * w) | 0, (hash(i, 2, 90) * (top + drop)) | 0, hash(i, 3, 90)]);
    this.streaks = Array.from({ length: wide ? 64 : 36 }, (_, i) => [hash(i, 4, 90) * TAU, hash(i, 5, 90)]);
  }

  /** Moves the streaks of light on by `steps`. */
  step(steps: number, glow: number) {
    for (const s of this.streaks) {
      s[1] += (0.005 + glow * 0.05) * steps;
      if (s[1] > 1) {
        s[1] = 0;
        s[0] = Math.random() * TAU;
      }
    }
  }

  draw(s: SkyState) {
    const { w, h, wide, drop } = this.at;
    const { px, alt, ang, sun, tex, wall, depth, bright, dark, pulse } = this;
    const d = px.d;
    const m = s.away;
    const day = 1 - s.dim;
    const g = (0.16 + s.glow * 0.84 + (s.flash ? 0.07 : 0) + Math.sin(s.t / 40) * 0.015) * (0.25 + day * 0.75);
    const sky = SKY[s.world];
    const land = LAND[s.world];
    const ground = worlds[s.world];
    const earth = s.world === "earth";
    const lift = Math.round(Math.min(1, ease(m) * 0.94 + s.sink) * drop);
    const driftX = Math.round(Math.sin(s.t / 70) * this.margin * 0.8 * m);
    const driftY = Math.round(Math.cos(s.t / 95) * this.margin * 0.6 * m);

    // ---- this frame's tables
    const ns = sky.n;
    const nl = land.n;
    const tall = 1 / ((wide ? 17 : 13) * (0.55 + g * 1.25));
    const spread = (wide ? 120 : 58) * (0.55 + g * 1.5);
    const halo = (wide ? 74 : 52) * (0.4 + g);
    const reach = (wide ? 44 : 30) * (0.35 + g * 1.2);
    const { tAlt, tHaze, tFade, tAng, tGround, tSun, tDeep, tDeepHaze, tWall, tRing, tCore } = this;
    const keep = (1 - m * 0.25) * ns * (0.3 + day * 0.7);
    for (let i = 0; i < tAlt.length; i++) {
      const e = i / Q;
      tAlt[i] = fall(e * tall) * 1.08 * keep;
      tHaze[i] = (fall(e / (wide ? 120 : 90)) * 0.13 + 0.03) * ns;
      tFade[i] = (1 - fall(e / 40) * 0.6) * m * ns;
    }
    for (let i = 0; i < tAng.length; i++) {
      tAng[i] = fall(i / Q / spread) * 0.92 + 0.16;
      tGround[i] = fall(i / Q / (spread * 1.25));
    }
    for (let i = 0; i < tSun.length; i++) tSun[i] = fall(i / Q / halo) * 0.62 * g * keep;
    for (let i = 0; i < tDeep.length; i++) {
      tDeep[i] = (fall(i / Q / reach) * 1.25 * nl) / 84;
      tDeepHaze[i] = ((fall(i / Q / (wide ? 150 : 105)) * 0.13 * (0.5 + g) + 0.012) * nl) / 84;
    }
    const tunnel = m > 0.02 && walls.length > 0;
    if (tunnel) {
      for (let i = 0; i < 256; i++) {
        tWall[i] = (0.26 + (i / 255) * 0.62) / 255;
        tRing[i] = 0.25 + (i / 255) * 0.6;
      }
      pulse.fill(0);
      // A ring is deepest at its front and trails off; further out it's stretched, so it's filled without gaps.
      for (const at of s.pulses) {
        const long = 46 * (1 + at / 260);
        for (let i = 0; i < long && at + i < PULSE; i++) pulse[(at + i) | 0] = Math.max(pulse[(at + i) | 0], (1 - i / long) * 0.55);
      }
    }
    const core = (0.95 - (earth ? 0.5 : 0)) * ns;
    const fly = s.fly | 0;
    const spin = s.spin | 0;
    const roll = s.roll | 0;
    const city = earth ? 0.5 + s.glow : 0;
    const cityReach = 1 / ((wide ? 230 : 180) * Q);
    const cityDark = 0.45 * nl;
    const skyC = sky.c;
    const landC = land.c;

    // ---- the pixels: each row is sky, then ground, then sky
    for (let y = 0, k = 0; y < h; y++) {
      const row = y - lift + drop;
      const base = row * w;
      const from = this.spanFrom[row];
      const to = this.spanTo[row];
      const bay = (y & 7) * 8;
      const tun = (y + this.margin + driftY) * this.span + this.margin + driftX;
      for (let x = 0; x < w; x++, k++) {
        const r = base + x;
        const b = DITHER[bay + (x & 7)];
        if (x >= from && x < to) {
          const deep = -alt[r];
          const t = tex[r];
          const v = ground[(t & 0x3fc00) | ((t + roll) & 1023)];
          const q = (tDeep[deep] * tGround[ang[r]] + tDeepHaze[deep]) * (v >> 1) + (deep < 7 ? (0.25 * tGround[ang[r]] + 0.1) * nl : 0);
          d[k] = v & 1 && city > 0 && deep > 20 && q < cityDark ? (b < city * (1 - deep * cityReach) ? CITY : CITY_DIM) : landC[(q + b) | 0];
        } else {
          const e = alt[r];
          let q = tAng[ang[r]] * tAlt[e] + tSun[sun[r]] + tHaze[e];
          if (tunnel) {
            const o = tun + x;
            const c = wall[o];
            const z = depth[o];
            const br = bright[o];
            const i = ((((c >> 9) + fly) & 511) << 9) | ((c + spin) & 511);
            q += tFade[e] * (dark[k] * (walls[i] * tWall[br] + (z < PULSE ? pulse[z] * tRing[br] : 0)) + tCore[br] * (core / ns));
          }
          d[k] = skyC[(q + b) | 0];
        }
      }
    }

    // ---- stars, streaks of light, and the sun on its way up
    const sx = this.at.sunX;
    const sy = this.sunY + lift;
    const near = (wide ? 150 : 90) * g + 24;
    for (const [a, b, size] of this.stars) {
      const y = b - drop + lift;
      if (size > m && y >= 0 && Math.hypot(a - sx, y - sy) > near && ((s.t >> 3) + a) % 9 && y < this.at.top + lift - 2) px.dot(a, y, size > 0.75 ? PALE : size > 0.4 ? BLUE : DIM);
    }
    this.farX = this.at.far[0] - driftX;
    this.farY = this.at.far[1] - driftY;
    if (m > 0.08) {
      for (const [a, q0] of this.streaks) {
        if ((a * 97) % 1 >= m) continue;
        const q = q0 * q0;
        const r0 = (wide ? 36 : 22) + q * (wide ? 440 : 270);
        const r1 = r0 + (3 + q * (wide ? 44 : 28)) * (1 + s.glow * 2.8);
        const c = Math.cos(a);
        const n = Math.sin(a);
        const X = this.farX + c * r1;
        const Y = this.farY + n * r1;
        if (Y >= this.at.top + lift - 6 || dark[(clamp(Y, 0, h - 1) | 0) * w + (clamp(X, 0, w - 1) | 0)] < 0.75) continue;
        px.line(this.farX + c * r0, this.farY + n * r0, X, Y, q > 0.3 ? PALE : q > 0.08 ? WARM : RUST);
      }
    }
    const r = (wide ? 10 : 7) * (0.35 + g * 1.05);
    const up = (wide ? 15 : 10) * (g - 0.3);
    const cut = Math.round(sy + 3);
    if (s.dim > 0.7) return; // the sun has set
    px.disc(sx, sy - up * 0.6, r + 2, WARM, cut);
    px.disc(sx, sy - up * 0.6, r, WHITE, cut);
    const ray = (wide ? 150 : 82) * g;
    for (let i = 0; i < ray; i++) {
      const q = 1 - i / ray;
      if (Math.random() >= q * 1.4) continue;
      const c = q > 0.55 ? WHITE : q > 0.3 ? WARM : ORANGE;
      px.dot(sx + i, sy - up * 0.5, c);
      px.dot(sx - i, sy - up * 0.5, c);
      if (i < ray * 0.5) px.dot(sx, sy - up * 0.5 - i, c);
    }
    if (!earth && m > 0.05) px.disc(this.farX, this.farY, 1 + m * (wide ? 4 : 3), WHITE);
  }

  private haze: Float32Array | null = null;

  /** In orbit: open space, lit round the planet, with the sun just over its shoulder. The planet itself is a sprite. */
  space(s: { glow: number; t: number }) {
    const { w, h, top, drop, wide, planet } = this.at;
    const [X, Y, R] = planet;
    const { px } = this;
    const sky = SKY.mars;
    // The haze never changes, so it's worked out once: a thin band of dust, and light falling away from the planet.
    if (!this.haze) {
      const a = (this.haze = new Float32Array(w * h * 2));
      for (let y = 0, k = 0; y < h; y++)
        for (let x = 0; x < w; x++, k++) {
          const band = fall(Math.abs((x - X) * 0.42 + (y - Y) * 0.9) / (wide ? 90 : 52));
          const q = band > 0.03 ? noise(x / 26, y / 20, 51) * 0.65 + noise(x / 9, y / 8, 52) * 0.35 : 0;
          a[k * 2] = (0.035 + band * q * 0.24) * sky.n * (0.35 + this.dark[k] * 0.65);
          a[k * 2 + 1] = fall(Math.max(0, Math.hypot(x - X + R * 0.25, y - Y + R * 0.25) - R) / (R * 0.55)) * 0.42 * sky.n * (0.15 + this.dark[k] * 0.85);
        }
    }
    const a = this.haze;
    const g = 0.55 + s.glow * 0.6 + Math.sin(s.t / 40) * 0.02;
    const c = sky.c;
    const last = c.length - 1;
    for (let y = 0, k = 0; y < h; y++) {
      const bay = (y & 7) * 8;
      for (let x = 0; x < w; x++, k++) px.d[k] = c[Math.min(last, (a[k * 2] + a[k * 2 + 1] * g + DITHER[bay + (x & 7)]) | 0)];
    }
    for (const [x, b, size] of this.stars) {
      const y = (b * h) / (top + drop);
      if (((s.t >> 3) + x) % 9) px.dot(x, y, size > 0.75 ? PALE : size > 0.4 ? BLUE : DIM);
    }
    // The sun, half behind the planet, and its flare.
    const sx = X - R * 0.72;
    const sy = Y - R * 0.72;
    const size = (wide ? 7 : 4) * (0.8 + s.glow * 0.5);
    px.disc(sx, sy, size + 2, WARM, h);
    px.disc(sx, sy, size, WHITE, h);
    const floor = wide ? 0 : this.at.words[1] / 0.48 + 2; // never up through the words
    const ray = R * (0.55 + s.glow * 0.7);
    for (let i = 0; i < ray; i++) {
      const q = 1 - i / ray;
      const t = q > 0.55 ? WHITE : q > 0.3 ? WARM : ORANGE;
      if (q < 0.45 && i & 1) continue;
      px.dot(sx + i, sy, t);
      px.dot(sx - i, sy, t);
      if (i < ray * 0.6) {
        if (sy - i > floor) px.dot(sx, sy - i, t);
        px.dot(sx, sy + i, t);
      }
    }
  }
}
