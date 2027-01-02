// Liftoff's THRUST button, the turbine (picked 2 Jan 2027, design/mockups/mission-412): a raised cap in a wheel of twelve
// blades with fire round the rim. The blades light up as the streak fills, like a dial, and every tap knocks the wheel on
// one blade. Each pixel's distance and angle are worked out once; a frame only looks them up.
import { DITHER, Pixels, TAU, clamp, colour, ramp, shade, type Ramp } from "./paint";

const STEEL = ramp("04060f 0c2448 11305c 1a427c 25599f 3474c4 4a8fe0 5aa4e0 8ccfff b9e2ff eef3ff");
const GREY = ramp("04060f 090b13 121522 1a1f30 3c4560 4a5170 6f7ca0 8b98ba a8b6d6 c9d4ee eef3ff");
const GOLD = ramp("1a0d06 5a2c12 a8582a e8894a ffb37a ffd9a8 eef3ff");
const ICE = ramp("0a1636 13305e 25599f 5aa4e0 8ccfff b9e2ff eef3ff");
/** PING's own colours (theme.css --ping-*), for the cap in safe mode. */
const EMBER = ramp("04060f 1f0f08 3e1e0c 5a2c12 7c401c a2582a c8743e e8945a ffb37a ffd2ad fff4ea");
const EMBER_LIGHT = colour("#ffd2ad");
const EMBER_SHADE = colour("#e8945a");
const FIRE = ["#eef3ff", "#b9e2ff", "#8ccfff", "#4a8fe0", "#25599f"].map(colour);
const BLACK = colour("#04060f");
const RIM_LIGHT = colour("#b9e2ff");
const RIM_SHADE = colour("#4a8fe0");
const RIVET = colour("#8ccfff");
const RING_HOT = colour("#ffd9a8");
const GREY_LIGHT = colour("#8b98ba");

const BLADES = 12;
const FLAME_POINTS = 96;

export interface TurbineState {
  /** 1 pressed right down, 0 at rest, below 0 on the spring back. */
  press: number;
  /** 0..1, just after a tap. */
  flash: number;
  /** How many blades the wheel has turned. */
  turn: number;
  /** Lit blades, 0..12. */
  lit: number;
  /** From Overdrive everything burns orange. */
  hot: boolean;
  /** Paused, timed out or in safe mode: grey, no fire. */
  cold: boolean;
  /** Safe mode: the cap is PING, glowing orange in the cold wheel (0..1, how brightly); null is THRUST. */
  ember: number | null;
  glow: number;
  /** The flames' length, in art pixels. */
  flame: number;
  t: number;
}

export class Turbine {
  readonly px: Pixels;
  /** Half the picture's size: the wheel's middle sits at (half, half). */
  readonly half: number;
  /** How far the cap stands up from the wheel at rest. */
  readonly rise: number;
  private readonly capR: number;
  private readonly flames = new Float32Array(FLAME_POINTS + 1);
  private readonly fire: { k: Uint32Array; r: Float32Array; a: Float32Array };
  private readonly rim: { k: Uint32Array; q: Float32Array; c: Uint32Array; x: Uint8Array };
  private readonly blade: { k: Uint32Array; a: Float32Array; w: Float32Array; x: Uint8Array };
  private readonly ring: { k: Uint32Array; kind: Uint8Array; x: Uint8Array };

  constructor(
    readonly r: number,
    /** Room round the wheel for its flames. */
    pad: number,
  ) {
    const half = (this.half = r + pad);
    const size = half * 2 + 1;
    this.px = new Pixels(size, size);
    const s = r / 52;
    const ri = 43.5 * s;
    const rb = 34.6 * s;
    const rp = 32.6 * s;
    this.capR = 31 * s;
    this.rise = r > 64 ? 9 : 6.5;
    const rivet = r > 64 ? 2.6 : 1.9;
    const fire: [number, number, number][] = [];
    const rim: [number, number, number, number][] = [];
    const blade: [number, number, number, number][] = [];
    const ring: [number, number, number][] = [];
    for (let y = 0, k = 0; y < size; y++) {
      for (let x = 0; x < size; x++, k++) {
        const dx = x - half;
        const dy = y - half;
        const d = Math.hypot(dx, dy);
        const dither = (y & 7) * 8 + (x & 7);
        if (d >= r - 2 && d < half) fire.push([k, d - r, ((Math.atan2(dy, dx) / TAU + 1) % 1) * FLAME_POINTS]);
        if (d <= rb) ring.push([k, d > rp && d < rb - 0.9 ? 1 : d >= rb - 0.9 ? 2 : 0, dither]);
        else if (d <= ri) blade.push([k, ((Math.atan2(dx, -dy) / TAU + 1) % 1) * BLADES + 0.5, d > ri - 1.1 ? -1 : (d - rb) / (ri - rb), dither]);
        else if (d <= r) {
          // The rim: its outline, twelve rivets, and metal lit from the top left.
          const a = (((Math.atan2(dx, -dy) / TAU) * BLADES + BLADES + 0.5) % 1) - 0.5;
          const off = Math.hypot(((Math.abs(a) * TAU) / BLADES) * d, d - ((ri + r) / 2 - 0.3));
          let c = 0;
          let q = 0;
          if (d > r - 1.2) c = BLACK;
          else if (off < rivet) c = off > rivet - 0.9 ? BLACK : RIVET;
          else if (d < ri + 1.3) q = dy > 0 ? 0.62 : 0.3;
          else q = 0.44 + 0.15 * Math.cos(Math.atan2(dy, dx) + 2.3) + (d > r - 2.6 && dy < 0 ? 0.14 : 0);
          rim.push([k, q, c, dither]);
        }
      }
    }
    fire.sort((a, b) => a[1] - b[1]); // nearest first, so a short flame stops the loop early
    this.fire = { k: Uint32Array.from(fire, (p) => p[0]), r: Float32Array.from(fire, (p) => p[1]), a: Float32Array.from(fire, (p) => p[2]) };
    this.rim = { k: Uint32Array.from(rim, (p) => p[0]), q: Float32Array.from(rim, (p) => p[1]), c: Uint32Array.from(rim, (p) => p[2]), x: Uint8Array.from(rim, (p) => p[3]) };
    this.blade = { k: Uint32Array.from(blade, (p) => p[0]), a: Float32Array.from(blade, (p) => p[1]), w: Float32Array.from(blade, (p) => p[2]), x: Uint8Array.from(blade, (p) => p[3]) };
    this.ring = { k: Uint32Array.from(ring, (p) => p[0]), kind: Uint8Array.from(ring, (p) => p[1]), x: Uint8Array.from(ring, (p) => p[2]) };
  }

  /** New lengths for the tongues of flame. */
  flicker(len: number, t: number, still = false) {
    this.small = false;
    const f = this.flames;
    for (let i = 0; i < FLAME_POINTS; i++)
      f[i] = Math.max(2, still ? len * (0.42 + 0.2 * Math.sin(i * 0.98)) : len * (0.34 + 0.26 * Math.sin(i * 0.98 + t * 0.9) * Math.sin(i * 0.35 - t * 0.6) + 0.55 * Math.random() * Math.abs(Math.sin(i * 0.589 + t * 0.35))));
    f[FLAME_POINTS] = f[0];
  }

  /** The pilot light: a thin blue tongue at every rivet, each leaning and sinking a little in turn. */
  pilot(len: number, t: number) {
    const f = this.flames;
    const every = FLAME_POINTS / BLADES;
    for (let i = 0; i < FLAME_POINTS; i++) {
      const n = (i / every) | 0;
      const at = Math.abs((i % every) - every / 2);
      const tall = len * (0.72 + 0.28 * Math.sin(n * 2.4 + t * 0.8));
      f[i] = at === 0 ? tall : at === 1 ? tall * 0.34 : 0.01;
    }
    f[FLAME_POINTS] = f[0];
    this.small = true;
  }
  private small = false;

  draw(s: TurbineState) {
    const d = this.px.d;
    const metal: Ramp = s.cold ? GREY : STEEL;
    const glow: Ramp = s.cold ? GREY : s.hot ? GOLD : ICE;
    const ember = s.ember !== null;
    const F = s.flash;
    d.fill(0);

    // The fire.
    if (!s.cold) {
      const { k, r, a } = this.fire;
      const f = this.flames;
      let longest = 0;
      for (const v of f) if (v > longest) longest = v;
      for (let i = 0; i < k.length && r[i] <= longest; i++) {
        const at = a[i] | 0;
        const w = a[i] - at;
        let q = r[i] / (f[at] + (f[at + 1] - f[at]) * w);
        if (this.small) q = 0.3 + q * 0.7; // a pilot light is blue to its root
        if (q <= 1) d[k[i]] = FIRE[q < 0.24 ? 0 : q < 0.44 ? 1 : q < 0.64 ? 2 : q < 0.84 ? 3 : 4];
      }
    }

    // The rim.
    {
      const { k, q, c, x } = this.rim;
      const add = F * 0.12;
      for (let i = 0; i < k.length; i++) d[k[i]] = c[i] ? (s.cold && c[i] !== BLACK ? GREY_LIGHT : c[i]) : metal.c[(Math.min(1, q[i] + add) * metal.n + DITHER[x[i]]) | 0];
    }

    // The blades.
    {
      const { k, a, w, x } = this.blade;
      const edge = shade(glow, 0.3, 0, 0);
      for (let i = 0; i < k.length; i++) {
        if (w[i] < 0) {
          d[k[i]] = BLACK;
          continue;
        }
        const on = (a[i] | 0) % BLADES < s.lit;
        let u = a[i] - s.turn + (w[i] - 0.5) * 0.14;
        u -= Math.floor(u);
        if (u < 0.25 || u > 0.9) {
          d[k[i]] = on ? edge : BLACK;
          continue;
        }
        const v = (u - 0.25) / 0.65;
        const q = on ? (s.hot ? 0.5 : 0.46) + (v < 0.24 ? 0.16 : v < 0.62 ? 0.34 : 0.1) + F * 0.1 : (v < 0.24 ? 0.4 : v < 0.6 ? 0.5 : 0.27) - w[i] * 0.06 + F * 0.14;
        const m = on ? glow : metal;
        d[k[i]] = m.c[(Math.min(1, q) * m.n + DITHER[x[i]]) | 0];
      }
    }

    // The well under the cap, and the pale ring round it.
    {
      const { k, kind, x } = this.ring;
      const pale = ember ? shade(EMBER, 0.5 + s.ember! * 0.4, 0, 0) : s.cold ? GREY_LIGHT : s.hot ? RING_HOT : RIM_LIGHT;
      const well = ember ? EMBER : glow;
      const q = (0.06 + F * 0.8 + (s.ember ?? 0) * 0.3) * glow.n;
      for (let i = 0; i < k.length; i++) d[k[i]] = kind[i] === 1 ? pale : kind[i] === 2 ? BLACK : well.c[(Math.min(glow.n, q) + DITHER[x[i]]) | 0];
    }

    // The cap, standing up on its wall.
    const p = clamp(s.press, -0.35, 1);
    const up = this.rise * (1 - p);
    const R = this.capR * (1 - Math.max(0, p) * 0.05 + Math.max(0, -p) * 0.05);
    const half = this.half;
    const size = this.px.w;
    const cap = ember ? EMBER : metal;
    const light = ember ? EMBER_LIGHT : s.cold ? GREY_LIGHT : RIM_LIGHT;
    const dark = ember ? EMBER_SHADE : s.cold ? GREY.c[4] : RIM_SHADE;
    const down = ember ? -0.03 : s.cold ? 0.12 : 0;
    const lip = R - 2.4 * Math.max(1, (this.r / 52) * 0.8);
    const reach = Math.ceil(R);
    for (let dy = -reach - Math.ceil(up); dy <= reach; dy++) {
      const hy = dy + up;
      for (let dx = -reach; dx <= reach; dx++) {
        const rr = Math.sqrt(dx * dx + hy * hy);
        const X = half + dx;
        const Y = half + dy;
        const k = Y * size + X;
        if (rr <= R) {
          if (rr > R - 1.1) d[k] = BLACK;
          else if (rr > lip) d[k] = hy < 0 ? light : dark;
          else {
            const q = Math.sqrt((dx / R) ** 2 + ((hy / R + 0.3) * 0.96) ** 2);
            d[k] = shade(cap, (q < 0.26 ? 0.66 : q < 0.5 ? 0.57 : q < 0.74 ? 0.48 : q < 1 ? 0.38 : 0.29) + F * 0.13 + s.glow * 0.03 - down, X, Y);
          }
        } else if (hy > 0 && dy > -2 && dx * dx + Math.max(0, dy) ** 2 <= R * R) d[k] = Math.abs(dx) > R - 1 ? BLACK : shade(cap, 0.27 - Math.abs(dx / R) * 0.12, X, Y);
      }
    }
  }
}
