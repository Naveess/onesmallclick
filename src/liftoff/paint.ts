// Liftoff (docs/plan.md "LO"): the painter both the sky and the turbine use. Everything is drawn in whole art pixels
// into a Uint32 buffer, shaded with palette ramps and an 8×8 ordered dither, so it stays 16-bit pixel art at any size.

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);

/** The 8×8 dither, 0..1, indexed by (y & 7) * 8 + (x & 7). */
export const DITHER = Float32Array.from(
  [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43,
    1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
  ],
  (v) => (v + 0.5) / 64,
);

/** "#rrggbb" or "rrggbb" as a canvas pixel (little-endian ABGR). */
export function colour(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  return ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16)) >>> 0;
}

/** Colours, dark to light. The last one repeats up to 64 entries, so a bright pixel never needs a bounds check. */
export interface Ramp {
  c: Uint32Array;
  /** The last real step. */
  n: number;
}
export function ramp(list: string): Ramp {
  const real = list.trim().split(/\s+/).map(colour);
  const c = new Uint32Array(64).fill(real[real.length - 1]);
  c.set(real);
  return { c, n: real.length - 1 };
}

/** The dithered colour at `q` (0..1) of a ramp. */
export const shade = (r: Ramp, q: number, x: number, y: number) =>
  r.c[((q < 0 ? 0 : q > 1 ? 1 : q) * r.n + DITHER[(y & 7) * 8 + (x & 7)]) | 0];

export function hash(x: number, y: number, z = 0): number {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise at one point. */
export function noise(x: number, y: number, seed = 0): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const f = ease(x - i);
  return mix(mix(hash(i, j, seed), hash(i + 1, j, seed), f), mix(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), f), ease(y - j));
}

/**
 * A whole w×h field of layered noise at once: each octave hashes its grid points a single time and blends between
 * them, which is many times quicker than asking for every pixel. `u(i)` and `v(j)` place the pixels; `wrap` is the
 * width, in cells, after which it repeats. A generator, so a slow phone can make it a few rows at a time.
 */
export function* noiseField(w: number, h: number, u: (i: number) => number, v: (j: number) => number, octaves: number, wrap = 0, seed = 0): Slices<Float32Array> {
  const out = new Float32Array(w * h);
  let total = 0;
  for (let o = 0, amp = 0.5, scale = 1; o < octaves; o++, amp *= 0.5, scale *= 2) {
    total += amp;
    const cell = new Int32Array(w);
    const part = new Float32Array(w);
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < w; i++) {
      const x = u(i) * scale;
      cell[i] = Math.floor(x);
      part[i] = ease(x - cell[i]);
      lo = Math.min(lo, cell[i]);
      hi = Math.max(hi, cell[i]);
    }
    const n = hi - lo + 2;
    const row = (y: number) => {
      const r = new Float32Array(n);
      for (let k = 0; k < n; k++) {
        const c = lo + k;
        const m = wrap * scale;
        r[k] = hash(m ? ((c % m) + m) % m : c, y, seed + o);
      }
      return r;
    };
    let at = NaN;
    let a = new Float32Array(n);
    let b = a;
    for (let j = 0, k = 0; j < h; j++) {
      const y = v(j) * scale;
      const yy = Math.floor(y);
      if (yy !== at) {
        a = yy === at + 1 ? b : row(yy);
        b = row(yy + 1);
        at = yy;
      }
      if (j % 16 === 0) yield;
      const g = ease(y - yy);
      for (let i = 0; i < w; i++, k++) {
        const c = cell[i] - lo;
        const f = part[i];
        const top = a[c] + (a[c + 1] - a[c]) * f;
        out[k] += amp * (top + (b[c] + (b[c + 1] - b[c]) * f - top) * g);
      }
    }
  }
  for (let k = 0; k < out.length; k++) out[k] /= total;
  return out;
}

/** Work that stops for breath: run it to the end with `finish`, or a slice at a time with `inSlices`. */
export type Slices<T> = Generator<void, T, void>;

/** Runs the work in slices of a few milliseconds, letting the page breathe in between. */
export function inSlices<T>(work: Slices<T>, done: (made: T) => void, ms = 6) {
  const go = () => {
    const until = performance.now() + ms;
    for (;;) {
      const r = work.next();
      if (r.done) return done(r.value);
      if (performance.now() > until) return void setTimeout(go, 4);
    }
  };
  go();
}

/** A pixel buffer that plain shapes can be stamped on. */
export class Pixels {
  readonly image: ImageData;
  readonly d: Uint32Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.image = new ImageData(w, h);
    this.d = new Uint32Array(this.image.data.buffer);
  }
  dot(x: number, y: number, c: number) {
    x |= 0;
    y |= 0;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  /** A filled circle, its rows from `cut` down left out. */
  disc(cx: number, cy: number, r: number, c: number, cut = this.h) {
    for (let y = Math.max(0, Math.round(cy - r)); y <= cy + r && y < cut; y++) {
      const half = Math.sqrt(Math.max(0, r * r - (y - cy) * (y - cy)));
      if (half > 0) for (let x = Math.round(cx - half); x < cx + half; x++) this.dot(x, y, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) | 0;
    if (n > 2000) return;
    for (let i = 0; i <= n; i++) this.dot(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c);
  }
}
