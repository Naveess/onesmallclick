import { useSyncExternalStore } from "react";

// Phase AU1 (docs/plan.md "AU", decisions 72–76): the game's sound. Every effect is a few numbers played by a tiny
// synth on Web Audio, in the spirit of the old "sfxr" sounds (decision 74), and the cruise theme is composed here too
// (decision 73): no files, no licences. Rules: nothing plays before the first tap (browsers block it anyway); separate
// Sound and Music volumes and a mute, saved in this browser like the theme (decision 72: 60% and 40%, both on);
// "reduce motion" keeps sound but 30% quieter and with no low rumbles (decision 75); THRUST is soft, never stacks and
// plays at most every 80 ms; the music pauses with the tab hidden and fades out while the probe waits for a tap.
// AU2b: the theme has four moods (calm, busy, tense, celebration); see "The theme's moods" below.

export type SfxName =
  | "thrust"
  | "turbine"
  | "turbineUp"
  | "level"
  | "shock"
  | "heat"
  | "tick"
  | "buy"
  | "nope"
  | "prestige"
  | "welcome"
  | "ping"
  | "warn"
  | "safe"
  | "vote"
  | "voteClose"
  | "goal"
  | "message"
  | "coins"
  // AU2a: the big moments.
  | "fanfare"
  | "halfway"
  | "shutter"
  | "countdown"
  | "touchdown"
  | "roughLanding"
  | "arrival"
  | "medalGold"
  | "medalSilver"
  | "medalBronze"
  | "stamp"
  | "reveal"
  | "comet"
  | "caught";

/** AU2a: sounds that last while something is on screen (the landing burn's rumble, the lucky comet's hum). */
export type DroneName = "burn" | "boost";

// ---------- Settings ----------

export interface SoundSettings {
  /** 0–100. */
  sfx: number;
  /** 0–100. */
  music: number;
  muted: boolean;
}

// P1c (decision 78, replaces 72's "on after the first tap"): nothing plays until the player turns sound on with the
// speaker or in Profile › SOUND; their choice is remembered in this browser.
const DEFAULTS: SoundSettings = { sfx: 60, music: 40, muted: true };
const STORAGE_KEY = "osc-sound";
const clamp = (n: unknown, d: number) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : d);

function readSaved(): SoundSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const v = JSON.parse(raw) as Partial<SoundSettings>;
    return { sfx: clamp(v.sfx, DEFAULTS.sfx), music: clamp(v.music, DEFAULTS.music), muted: v.muted === true };
  } catch {
    return DEFAULTS;
  }
}

let settings: SoundSettings = readSaved();
const listeners = new Set<() => void>();

export function setSound(next: Partial<SoundSettings>) {
  settings = { ...settings, ...next, sfx: clamp(next.sfx ?? settings.sfx, settings.sfx), music: clamp(next.music ?? settings.music, settings.music) };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage blocked: it still applies to this page
  }
  changed();
}

function changed() {
  applyVolumes();
  syncMusic();
  syncDrones();
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useSound(): SoundSettings {
  return useSyncExternalStore(subscribe, () => settings);
}

// Another tab changed it.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      settings = readSaved();
      changed();
    }
  });
}

// ---------- The audio graph ----------

let ctx: AudioContext | null = null;
let master: GainNode;
let sfxBus: GainNode;
let musicBus: GainNode; // the Music volume
let musicFade: GainNode; // fades in and out
let soften: BiquadFilterNode; // the theme's low-pass (AU2b: opens up for the tense mood)
let unlocked = false;
let noise: AudioBuffer | null = null;
const pulses = new Map<number, PeriodicWave>();

const reduceQuery = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
const reduced = () => reduceQuery?.matches === true;

/** Test hook (scripts/check-sound.mjs): what has played, and the music's state. */
const debug = {
  unlocked: false,
  plays: {} as Record<string, number>,
  music: false,
  drones: {} as Record<string, number>,
  /** AU2b: the mood the theme is playing, and the one the game asks for (it switches at the next bar). */
  mood: "calm" as string,
  moodWant: "calm" as string,
};
if (typeof window !== "undefined") (window as unknown as { __oscSound: typeof debug }).__oscSound = debug;

function build(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // A gentle limiter so a few sounds at once never clip.
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 6;
  master = ctx.createGain();
  master.connect(limiter).connect(ctx.destination);
  sfxBus = ctx.createGain();
  sfxBus.connect(master);
  // The theme goes through a soft low-pass, so its square waves stay warm.
  soften = ctx.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 2600;
  musicFade = ctx.createGain();
  musicFade.gain.value = 0;
  musicBus = ctx.createGain();
  musicBus.connect(musicFade).connect(soften).connect(master);
  applyVolumes();
  return ctx;
}

/** A volume slider is heard on a curve (60% is clearly quieter than 100%, 10% still audible). */
const curve = (v: number) => Math.pow(v / 100, 1.6);

function applyVolumes() {
  if (!ctx) return;
  const soft = reduced() ? 0.7 : 1;
  const t = ctx.currentTime;
  sfxBus.gain.setTargetAtTime(settings.muted ? 0 : curve(settings.sfx) * soft, t, 0.02);
  musicBus.gain.setTargetAtTime(settings.muted ? 0 : curve(settings.music) * soft * 0.8, t, 0.05);
}

/** The first tap anywhere starts the audio (browsers only allow it then). Called once, from main.tsx. */
export function startSound() {
  const events = ["pointerdown", "pointerup", "touchend", "keydown", "click"] as const;
  const go = () => {
    const c = build();
    if (!c) return;
    if (c.state === "suspended") void c.resume();
    if (!unlocked) {
      unlocked = true;
      debug.unlocked = true;
      syncMusic();
    }
    if (c.state === "running") syncDrones();
    // Keep listening until the browser really lets it run (iOS needs a touchend, not a pointerdown).
    if (c.state === "running") events.forEach((e) => window.removeEventListener(e, go, true));
  };
  events.forEach((e) => window.addEventListener(e, go, true));
  document.addEventListener("visibilitychange", () => {
    if (!ctx || !unlocked) return;
    if (document.hidden) {
      syncMusic(); // stops the theme (with a short fade)
      syncDrones();
      window.setTimeout(() => document.hidden && ctx?.suspend(), 600);
    } else {
      void ctx.resume().then(syncDrones);
      syncMusic();
    }
  });
  reduceQuery?.addEventListener?.("change", () => {
    applyVolumes();
    syncDrones();
  });
}

/** Whether sound can play right now (unlocked, not muted). Cheap: the store asks before working anything out. */
export function soundOn(): boolean {
  return unlocked && !settings.muted && ctx !== null && ctx.state === "running";
}

// ---------- The synth ----------

interface Tone {
  /** Seconds after the sound starts. */
  at?: number;
  wave: OscillatorType | "noise" | "pulse";
  /** Hz (ignored for noise). */
  f: number;
  /** Slide to this Hz by the end. */
  f2?: number;
  dur: number;
  vol: number;
  attack?: number;
  /** "pad" holds the note and lets it go at the end; the default is a pluck that fades over its length. */
  env?: "pad";
  filter?: { type: BiquadFilterType; f: number; f2?: number; q?: number };
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

/** A pulse wave of this duty (0.25 = the classic thin NES square). */
function pulse(c: AudioContext, duty = 0.25): PeriodicWave {
  const have = pulses.get(duty);
  if (have) return have;
  const n = 32;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let i = 1; i < n; i++) real[i] = (2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty);
  const w = c.createPeriodicWave(real, imag);
  pulses.set(duty, w);
  return w;
}

function play(c: AudioContext, t: Tone, start: number, dest: AudioNode, pitch = 1) {
  const when = start + (t.at ?? 0);
  const end = when + t.dur;
  // Reduce motion: no low rumbles (decision 75).
  const lo = reduced() ? 140 : 20;
  const g = c.createGain();
  const attack = t.attack ?? 0.004;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(t.vol, when + attack);
  if (t.env === "pad") {
    g.gain.setTargetAtTime(t.vol * 0.6, when + attack, t.dur / 3);
    g.gain.setValueAtTime(t.vol * 0.6, Math.max(when + attack, end - 0.08));
    g.gain.linearRampToValueAtTime(0, end);
  } else {
    g.gain.exponentialRampToValueAtTime(0.0001, end);
  }
  let src: AudioScheduledSourceNode;
  if (t.wave === "noise") {
    const s = c.createBufferSource();
    s.buffer = noiseBuffer(c);
    s.loop = true;
    src = s;
    s.start(when, Math.random() * 0.8);
  } else {
    const o = c.createOscillator();
    if (t.wave === "pulse") o.setPeriodicWave(pulse(c));
    else o.type = t.wave;
    const f = Math.max(lo, t.f * pitch);
    o.frequency.setValueAtTime(f, when);
    if (t.f2) o.frequency.exponentialRampToValueAtTime(Math.max(lo, t.f2 * pitch), end);
    src = o;
    o.start(when);
  }
  const out: AudioNode = g;
  if (t.filter) {
    const fl = c.createBiquadFilter();
    fl.type = t.filter.type;
    fl.Q.value = t.filter.q ?? 1;
    fl.frequency.setValueAtTime(Math.max(lo, t.filter.f), when);
    if (t.filter.f2) fl.frequency.exponentialRampToValueAtTime(Math.max(lo, t.filter.f2), end);
    src.connect(fl).connect(g);
  } else src.connect(g);
  out.connect(dest);
  src.stop(end + 0.02);
  src.onended = () => {
    src.disconnect();
    out.disconnect();
  };
}

// ---------- The sounds ----------

const NOTE = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/** Each sound as a list of tones. `n` is the streak level for "level". Tune them on /kit#sound. */
const SFX: Record<SfxName, (n?: number) => Tone[]> = {
  // A soft puff: filtered noise and a little low thump.
  thrust: () => [
    { wave: "noise", f: 0, dur: 0.07, vol: 0.45, attack: 0.003, filter: { type: "bandpass", f: 1500, f2: 500, q: 1.1 } },
    { wave: "triangle", f: 190, f2: 95, dur: 0.06, vol: 0.22 },
  ],
  // Liftoff's turbine (prompt 414): a thud, a click of the wheel, a whoosh that brightens with the streak (`n`), and a
  // note that climbs a five-note scale as it goes.
  turbine: (n = 1) => {
    const s = Math.floor(Math.min(n, 50) / 3);
    const up = Math.pow(2, ([0, 2, 4, 7, 9][s % 5] + 12 * Math.floor(s / 5)) / 12);
    return [
      { wave: "sine", f: 155, f2: 44, dur: 0.18, vol: 0.7, attack: 0.002 },
      { wave: "noise", f: 0, dur: 0.03, vol: 0.42, attack: 0.001, filter: { type: "bandpass", f: 2700, q: 4 } },
      { wave: "noise", f: 0, dur: 0.17, vol: 0.34, filter: { type: "bandpass", f: 700 + Math.min(n, 50) * 26, q: 1.2 } },
      { at: 0.01, wave: "triangle", f: 262 * up, f2: 256 * up, dur: 0.16, vol: 0.08 },
      { at: 0.015, wave: "pulse", f: 523 * up, f2: 510 * up, dur: 0.09, vol: 0.03 },
    ];
  },
  // Its cap springing back up: a small tick.
  turbineUp: () => [{ wave: "noise", f: 0, dur: 0.022, vol: 0.14, attack: 0.001, filter: { type: "bandpass", f: 1500, q: 3 } }],
  // The streak's levels (Boost, Overdrive, Max Q): two notes, higher at each level.
  level: (n = 2) => {
    const base = NOTE(72 + (n - 2) * 4);
    return [
      { wave: "pulse", f: base, dur: 0.07, vol: 0.16 },
      { at: 0.07, wave: "pulse", f: base * 1.5, f2: base * 1.53, dur: 0.14, vol: 0.16 },
    ];
  },
  // The double shock wave at a level: a whoosh.
  shock: () => [{ wave: "noise", f: 0, dur: 0.34, vol: 0.3, attack: 0.03, filter: { type: "lowpass", f: 4200, f2: 300, q: 0.8 } }],
  // Engines running hot (fair play's taper steps down): a gentle sizzle.
  heat: () => [
    { wave: "noise", f: 0, dur: 0.45, vol: 0.1, attack: 0.06, filter: { type: "highpass", f: 5200, q: 0.7 } },
    { at: 0.18, wave: "noise", f: 0, dur: 0.35, vol: 0.07, attack: 0.04, filter: { type: "highpass", f: 6500, q: 0.7 } },
  ],
  // An upgrade you can now afford: a tiny tick.
  tick: () => [
    { wave: "pulse", f: 1760, dur: 0.035, vol: 0.1 },
    { at: 0.05, wave: "pulse", f: 2349, dur: 0.05, vol: 0.08 },
  ],
  // An upgrade bought: a two-note chime.
  buy: () => [
    { wave: "triangle", f: NOTE(76), dur: 0.09, vol: 0.3 },
    { at: 0.08, wave: "triangle", f: NOTE(83), dur: 0.2, vol: 0.3 },
    { at: 0.08, wave: "pulse", f: NOTE(95), dur: 0.12, vol: 0.04 },
  ],
  // Can't afford it: a soft "nope".
  nope: () => [
    { wave: "triangle", f: 233, f2: 196, dur: 0.1, vol: 0.28 },
    { at: 0.11, wave: "triangle", f: 175, dur: 0.13, vol: 0.28 },
  ],
  // Hand over the shift: a power-up.
  prestige: () => [
    ...[60, 64, 67, 72, 76, 79, 84].map((m, i) => ({ at: i * 0.055, wave: "pulse" as const, f: NOTE(m), dur: 0.1, vol: 0.12 })),
    { at: 0.4, wave: "triangle", f: NOTE(84), f2: NOTE(96), dur: 0.45, vol: 0.22 },
  ],
  // Welcome back: a coin tally.
  welcome: () => [
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ at: i * 0.06, wave: "pulse" as const, f: 1100 + i * 110, dur: 0.04, vol: 0.09 })),
    { at: 0.46, wave: "triangle", f: NOTE(83), dur: 0.08, vol: 0.26 },
    { at: 0.53, wave: "triangle", f: NOTE(88), dur: 0.32, vol: 0.26 },
  ],
  // Ping: a sonar ping and its echo.
  ping: () => [
    { wave: "sine", f: 1320, dur: 1.1, vol: 0.32, attack: 0.005 },
    { wave: "sine", f: 1980, dur: 0.25, vol: 0.06 },
    { at: 0.45, wave: "sine", f: 1320, dur: 0.7, vol: 0.1 },
  ],
  // The signal's last hour: three beeps.
  warn: () => [0, 0.18, 0.36].map((at) => ({ at, wave: "pulse" as const, f: 880, dur: 0.09, vol: 0.13 })),
  // Safe mode: a power-down whine.
  safe: () => [
    { wave: "sawtooth", f: 660, f2: 70, dur: 1.3, vol: 0.14, filter: { type: "lowpass", f: 2200, f2: 300 } },
    { wave: "pulse", f: 330, f2: 40, dur: 1.3, vol: 0.06 },
  ],
  // Vote cast: a click and a chime.
  vote: () => [
    { wave: "noise", f: 0, dur: 0.02, vol: 0.3, filter: { type: "highpass", f: 3000 } },
    { at: 0.05, wave: "triangle", f: NOTE(79), dur: 0.09, vol: 0.26 },
    { at: 0.13, wave: "triangle", f: NOTE(86), dur: 0.22, vol: 0.26 },
  ],
  // The vote closing (a new round): a short sting.
  voteClose: () => [
    { wave: "pulse", f: NOTE(72), dur: 0.1, vol: 0.13 },
    { at: 0.12, wave: "pulse", f: NOTE(67), dur: 0.1, vol: 0.13 },
    { at: 0.24, wave: "pulse", f: NOTE(76), dur: 0.3, vol: 0.13 },
    { at: 0.24, wave: "triangle", f: NOTE(64), dur: 0.3, vol: 0.18 },
  ],
  // The crew goal reached: a rising cheer.
  goal: () => [
    ...[72, 76, 79].map((m, i) => ({ at: i * 0.09, wave: "triangle" as const, f: NOTE(m), dur: 0.14, vol: 0.24 })),
    { at: 0.27, wave: "triangle", f: NOTE(84), dur: 0.55, vol: 0.24 },
    { at: 0.27, wave: "pulse", f: NOTE(88), dur: 0.5, vol: 0.08 },
    { at: 0.2, wave: "noise", f: 0, dur: 0.9, vol: 0.07, attack: 0.2, filter: { type: "bandpass", f: 1800, q: 0.6 } },
  ],
  // A message from mission control: a radio blip.
  message: () => [
    { wave: "noise", f: 0, dur: 0.12, vol: 0.05, filter: { type: "bandpass", f: 2600, q: 1.5 } },
    { at: 0.03, wave: "pulse", f: 1200, dur: 0.05, vol: 0.11 },
    { at: 0.11, wave: "pulse", f: 1600, dur: 0.07, vol: 0.11 },
  ],
  // A gift collected: coins.
  coins: () =>
    [0, 0.12, 0.24].flatMap((at) => [
      { at, wave: "triangle" as const, f: NOTE(83), dur: 0.07, vol: 0.24 },
      { at: at + 0.07, wave: "triangle" as const, f: NOTE(88), dur: 0.18, vol: 0.24 },
    ]),

  // ----- AU2a: the big moments -----
  // A milestone: a short fanfare under the fireworks (C, then a G-C rise, a held C major chord, a crackle).
  fanfare: () => [
    ...[
      [0, 67, 0.1],
      [0.12, 67, 0.08],
      [0.22, 72, 0.12],
      [0.36, 76, 0.12],
    ].map(([at, m, d]) => ({ at, wave: "pulse" as const, f: NOTE(m), dur: d, vol: 0.14 })),
    { at: 0.5, wave: "pulse", f: NOTE(79), dur: 0.7, vol: 0.13, env: "pad" },
    { at: 0.5, wave: "triangle", f: NOTE(72), dur: 0.7, vol: 0.22, env: "pad" },
    { at: 0.5, wave: "triangle", f: NOTE(48), dur: 0.7, vol: 0.26, env: "pad" },
    { at: 0.55, wave: "noise", f: 0, dur: 0.9, vol: 0.06, attack: 0.1, filter: { type: "highpass", f: 4000 } },
  ],
  // Halfway: the fanfare's bigger sister, a rise that turns over and lands on a held chord.
  halfway: () => [
    ...[60, 64, 67, 72, 67, 72, 76].map((m, i) => ({ at: i * 0.09, wave: "pulse" as const, f: NOTE(m), dur: 0.1, vol: 0.13 })),
    { at: 0.66, wave: "pulse", f: NOTE(79), dur: 1.1, vol: 0.12, env: "pad" },
    { at: 0.66, wave: "triangle", f: NOTE(76), dur: 1.1, vol: 0.2, env: "pad" },
    { at: 0.66, wave: "triangle", f: NOTE(48), dur: 1.1, vol: 0.26, env: "pad" },
    { at: 0.7, wave: "noise", f: 0, dur: 1.2, vol: 0.07, attack: 0.15, filter: { type: "bandpass", f: 1800, q: 0.6 } },
  ],
  // The postcard: a camera shutter (two clicks and a whirr).
  shutter: () => [
    { wave: "noise", f: 0, dur: 0.03, vol: 0.4, filter: { type: "bandpass", f: 3500, q: 1.2 } },
    { at: 0.06, wave: "noise", f: 0, dur: 0.05, vol: 0.32, filter: { type: "bandpass", f: 2200, q: 1.2 } },
    { at: 0.12, wave: "square", f: 300, f2: 420, dur: 0.16, vol: 0.03, filter: { type: "lowpass", f: 1400 } },
  ],
  // The landing burn's last ten seconds: one tick a second.
  countdown: () => [
    { wave: "pulse", f: 1046, dur: 0.06, vol: 0.12 },
    { wave: "noise", f: 0, dur: 0.02, vol: 0.12, filter: { type: "highpass", f: 5000 } },
  ],
  // Landing stuck: a thud and a cheer.
  touchdown: () => [
    { wave: "sine", f: 110, f2: 45, dur: 0.45, vol: 0.5 },
    { wave: "noise", f: 0, dur: 0.3, vol: 0.3, filter: { type: "lowpass", f: 900, f2: 150 } },
    ...[72, 76, 79, 84].map((m, i) => ({ at: 0.35 + i * 0.08, wave: "triangle" as const, f: NOTE(m), dur: 0.14, vol: 0.22 })),
    { at: 0.67, wave: "pulse", f: NOTE(88), dur: 0.6, vol: 0.08, env: "pad" as const },
    { at: 0.4, wave: "noise", f: 0, dur: 1.3, vol: 0.09, attack: 0.25, filter: { type: "bandpass", f: 1600, q: 0.5 } },
  ],
  // A rough landing (we still made it): the thud and two warm notes, never a "fail" sound.
  roughLanding: () => [
    { wave: "sine", f: 95, f2: 40, dur: 0.5, vol: 0.5 },
    { wave: "noise", f: 0, dur: 0.4, vol: 0.32, filter: { type: "lowpass", f: 700, f2: 120 } },
    { at: 0.45, wave: "triangle", f: NOTE(72), dur: 0.16, vol: 0.22 },
    { at: 0.6, wave: "triangle", f: NOTE(79), dur: 0.5, vol: 0.22, env: "pad" },
  ],
  // The arrival: a sting (a held suspended chord that resolves).
  arrival: () => [
    { wave: "triangle", f: NOTE(43), dur: 1.4, vol: 0.28, env: "pad" },
    { wave: "pulse", f: NOTE(67), dur: 0.5, vol: 0.09, env: "pad" },
    { wave: "pulse", f: NOTE(72), dur: 0.5, vol: 0.09, env: "pad" },
    { wave: "pulse", f: NOTE(74), dur: 0.5, vol: 0.07, env: "pad" },
    { at: 0.5, wave: "pulse", f: NOTE(71), dur: 0.9, vol: 0.09, env: "pad" },
    { at: 0.5, wave: "triangle", f: NOTE(79), dur: 0.9, vol: 0.18, env: "pad" },
    { at: 0.5, wave: "triangle", f: NOTE(86), dur: 0.9, vol: 0.12, env: "pad" },
  ],
  // The medals: Gold climbs highest and shines longest; Bronze is two warm notes.
  medalGold: () => [
    ...[72, 76, 79, 84].map((m, i) => ({ at: i * 0.07, wave: "pulse" as const, f: NOTE(m), dur: 0.09, vol: 0.12 })),
    { at: 0.28, wave: "triangle", f: NOTE(88), dur: 0.8, vol: 0.24, env: "pad" as const },
    ...[0, 1, 2, 3, 4].map((i) => ({ at: 0.34 + i * 0.09, wave: "sine" as const, f: 2637 + i * 220, dur: 0.12, vol: 0.05 })),
  ],
  medalSilver: () => [
    ...[69, 72, 76].map((m, i) => ({ at: i * 0.08, wave: "pulse" as const, f: NOTE(m), dur: 0.09, vol: 0.12 })),
    { at: 0.24, wave: "triangle", f: NOTE(81), dur: 0.6, vol: 0.22, env: "pad" as const },
    { at: 0.3, wave: "sine", f: 2349, dur: 0.15, vol: 0.04 },
  ],
  medalBronze: () => [
    { wave: "triangle", f: NOTE(67), dur: 0.12, vol: 0.24 },
    { at: 0.12, wave: "triangle", f: NOTE(72), dur: 0.5, vol: 0.24, env: "pad" },
  ],
  // The passport stamp: a rubber-stamp thunk.
  stamp: () => [
    { wave: "sine", f: 170, f2: 70, dur: 0.16, vol: 0.45 },
    { wave: "noise", f: 0, dur: 0.07, vol: 0.3, filter: { type: "lowpass", f: 1600, f2: 400 } },
    { at: 0.1, wave: "noise", f: 0, dur: 0.03, vol: 0.08, filter: { type: "bandpass", f: 2500 } },
  ],
  // The new probe reveal: a rising shimmer that lands on a bright chord.
  reveal: () => [
    { wave: "pulse", f: NOTE(60), f2: NOTE(84), dur: 0.7, vol: 0.06, attack: 0.3, env: "pad" },
    { wave: "noise", f: 0, dur: 0.75, vol: 0.06, attack: 0.5, filter: { type: "bandpass", f: 1500, f2: 6000, q: 2 } },
    { at: 0.7, wave: "triangle", f: NOTE(84), dur: 0.9, vol: 0.2, env: "pad" },
    { at: 0.7, wave: "pulse", f: NOTE(79), dur: 0.9, vol: 0.07, env: "pad" },
    { at: 0.7, wave: "triangle", f: NOTE(48), dur: 0.9, vol: 0.22, env: "pad" },
  ],
  // The lucky comet appears: a soft shimmer.
  comet: () =>
    [88, 91, 95, 100, 95, 91].map((m, i) => ({ at: i * 0.07, wave: "sine" as const, f: NOTE(m), dur: 0.2, vol: 0.06 })),
  // Caught it: a sparkle.
  caught: () => [
    ...[84, 88, 91, 96, 100].map((m, i) => ({ at: i * 0.045, wave: "pulse" as const, f: NOTE(m), dur: 0.08, vol: 0.09 })),
    { at: 0.22, wave: "triangle", f: NOTE(96), dur: 0.4, vol: 0.18 },
  ],
};

export const SFX_NAMES = Object.keys(SFX) as SfxName[];

const THRUST_GAP_MS = 80;
let lastThrust = 0;

/** Plays one sound (nothing if muted, not yet unlocked, or THRUST again within 80 ms). */
export function sfx(name: SfxName, n?: number) {
  if (!soundOn() || settings.sfx === 0) return;
  const c = ctx!;
  let pitch = 1;
  if (name === "thrust" || name === "turbine") {
    const now = performance.now();
    if (now - lastThrust < THRUST_GAP_MS) return;
    lastThrust = now;
    pitch = 0.94 + Math.random() * 0.12; // a slightly different puff each time
  }
  debug.plays[name] = (debug.plays[name] ?? 0) + 1;
  const start = c.currentTime + 0.005;
  for (const t of SFX[name](n)) play(c, t, start, sfxBus, pitch);
}

/** Plays a sound after a delay (a screen's sound after its entrance); returns the cancel for a useEffect. */
export function sfxAfter(name: SfxName, ms: number, n?: number): () => void {
  const t = window.setTimeout(() => sfx(name, n), ms);
  return () => window.clearTimeout(t);
}

// ---------- AU2a: drones (sounds that last while something is on screen) ----------

// The landing burn's rumble (louder and brighter as the bar fills) and the lucky comet's faint hum. Both are rumbles
// in decision 75's sense: none with reduced motion. They go through the Sound bus, so the mute and volume apply.
const droneWant: Record<DroneName, number> = { burn: 0, boost: 0 };
const drones: Partial<Record<DroneName, { out: GainNode; stop: () => void; set: (level: number) => void }>> = {};

function makeDrone(c: AudioContext, name: DroneName) {
  const out = c.createGain();
  out.gain.value = 0;
  out.connect(sfxBus);
  const sources: AudioScheduledSourceNode[] = [];
  let set: (level: number) => void;
  if (name === "burn") {
    const n = c.createBufferSource();
    n.buffer = noiseBuffer(c);
    n.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.7;
    const saw = c.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.value = 46;
    const sawLp = c.createBiquadFilter();
    sawLp.type = "lowpass";
    sawLp.frequency.value = 160;
    const sawGain = c.createGain();
    sawGain.gain.value = 0.5;
    n.connect(lp).connect(out);
    saw.connect(sawLp).connect(sawGain).connect(out);
    sources.push(n, saw);
    set = (level) => {
      const t = c.currentTime;
      lp.frequency.setTargetAtTime(180 + 700 * level, t, 0.4);
      saw.frequency.setTargetAtTime(46 + 14 * level, t, 0.4);
      out.gain.setTargetAtTime(0.1 + 0.22 * level, t, 0.4);
    };
  } else {
    // Two sines a little apart beat slowly against each other: a hum that shimmers.
    for (const f of [440, 441.6, 660]) {
      const o = c.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = c.createGain();
      g.gain.value = f === 660 ? 0.3 : 1;
      o.connect(g).connect(out);
      sources.push(o);
    }
    set = () => out.gain.setTargetAtTime(0.025, c.currentTime, 0.5);
  }
  sources.forEach((s) => s.start());
  const stop = () => {
    const t = c.currentTime;
    out.gain.cancelScheduledValues(t);
    out.gain.setValueAtTime(out.gain.value, t);
    out.gain.linearRampToValueAtTime(0, t + 0.6);
    sources.forEach((s) => s.stop(t + 0.65));
    window.setTimeout(() => out.disconnect(), 800);
  };
  return { out, stop, set };
}

function syncDrones() {
  const can = soundOn() && !reduced() && settings.sfx > 0 && !document.hidden;
  for (const name of ["burn", "boost"] as DroneName[]) {
    const level = droneWant[name];
    const d = drones[name];
    if (can && level > 0) {
      const live = d ?? (drones[name] = makeDrone(ctx!, name));
      live.set(Math.min(1, level));
    } else if (d) {
      d.stop();
      delete drones[name];
    }
    debug.drones[name] = drones[name] ? level : 0;
  }
}

/** Starts, changes (0–1, the burn's bar) or stops (0) a drone. Safe to call every render. */
export function setDrone(name: DroneName, level: number) {
  droneWant[name] = Math.max(0, level);
  syncDrones();
}

// ---------- AU2b: the theme's moods ----------

// The same theme in four moods (docs/plan.md "AU2b"), switched only at the start of a bar, never mid-phrase.
// The strongest wins: celebration, then tense, then busy, then calm.
export type Mood = "calm" | "busy" | "tense" | "celebrate";
export const MOODS: Mood[] = ["calm", "busy", "tense", "celebrate"];

/** Busy from 25 crew online; it only drops back below 20, so it doesn't flicker around 25. */
const BUSY_ON = 25;
const BUSY_OFF = 20;
/** The celebration plays once through: 8 bars (about 23 seconds). */
const JOY_STEPS = 64;
/** A celebration asked for while the music is off (muted, the tab hidden) is dropped after this. */
const JOY_WAIT_MS = 20_000;

let busy = false;
const tenseWhy = new Set<string>();
let joyUntil = 0; // performance.now() by which a celebration asked for must start
let joyStep = 0;
let preview: Mood | null = null; // /kit's mood buttons
let mood: Mood = "calm"; // what the theme is playing
const moodListeners = new Set<() => void>();

function wantMood(): Mood {
  if (mood === "celebrate" && joyStep < JOY_STEPS) return "celebrate";
  if (performance.now() < joyUntil) return "celebrate";
  if (preview && preview !== "celebrate") return preview;
  if (tenseWhy.size > 0) return "tense";
  return busy ? "busy" : "calm";
}

function moodInputs() {
  debug.moodWant = wantMood();
}

/** The store: how many crew are online (busy at 25 or more, calm again below 20). */
export function setCrewOnline(n: number) {
  if (!busy && n >= BUSY_ON) busy = true;
  else if (busy && n < BUSY_OFF) busy = false;
  moodInputs();
}

/** Tense while any reason holds: "signal" (its last minute), "burnEnd" (the burn's last 10 minutes), "burnScreen". */
export function setTense(why: string, on: boolean) {
  if (on === tenseWhy.has(why)) return;
  if (on) tenseWhy.add(why);
  else tenseWhy.delete(why);
  moodInputs();
}

/** The arrival: the celebration, once through from the next bar, then back to the mood before. */
export function celebrate() {
  if (mood === "celebrate") return;
  joyUntil = performance.now() + JOY_WAIT_MS;
  moodInputs();
}

/** /kit's mood buttons: hear one mood now (null: back to the game's). Celebration plays once, then calm. */
export function previewMood(m: Mood | null) {
  preview = m;
  if (m === "celebrate") celebrate();
  else if (m) {
    // Another mood ends a celebration that's playing.
    joyStep = JOY_STEPS;
    joyUntil = 0;
  }
  moodInputs();
}

function useMoodSub(fn: () => void) {
  moodListeners.add(fn);
  return () => moodListeners.delete(fn);
}

/** The mood the theme is playing (for /kit's buttons). */
export function useMusicMood(): Mood {
  return useSyncExternalStore(useMoodSub, () => mood);
}

/** At the start of a bar: switch to the mood the game asks for. */
function pickMood(at: number) {
  const next = wantMood();
  if (next === mood) return;
  if (mood === "celebrate" && preview === "celebrate") preview = null;
  if (next === "celebrate") {
    joyStep = 0;
    joyUntil = 0;
  }
  mood = next;
  // Tense opens the low-pass (a brighter, edgier sound); the celebration a little.
  soften.frequency.setTargetAtTime(next === "tense" ? 4000 : next === "celebrate" ? 3200 : 2600, at, 0.3);
  debug.mood = mood;
  moodInputs();
  moodListeners.forEach((fn) => fn());
}

// ---------- The cruise theme ----------

// 84 bpm, 16 bars of 4/4 in eighth notes (128 steps, about 46 seconds), looping without a gap. Two bars a chord:
// Am F C G | Am F Dm E. Bass on a triangle, a quiet pulse arpeggio, a soft hi-hat, and a slow melody from bar 5.
const STEP_S = 60 / 84 / 2;
const STEPS = 128;
const CHORDS: number[][] = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [48, 52, 55], // C
  [55, 59, 62], // G
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [50, 53, 57], // Dm
  [52, 56, 59], // E
];
// [beat from the loop's start, midi note, beats long]
const MELODY: [number, number, number][] = [
  [16, 76, 2], [18, 79, 2], [20, 76, 3], [23, 74, 1],
  [24, 74, 2], [26, 71, 2], [28, 74, 4],
  [32, 76, 2], [34, 72, 2], [36, 69, 3], [39, 72, 1],
  [40, 77, 2], [42, 76, 1], [43, 72, 1], [44, 69, 4],
  [48, 74, 2], [50, 77, 2], [52, 81, 3], [55, 77, 1],
  [56, 76, 2], [58, 80, 2], [60, 83, 2], [62, 76, 2],
];
const MELODY_AT = new Map(MELODY.map(([beat, m, len]) => [beat * 2, { m, len }]));
const ARP = [0, 1, 2, 3, 2, 1, 0, 1]; // chord tones, 3 = the root an octave up

// AU2b. Tense: Am Am F E, two bars each. Celebration: the theme in C major (C F G C) with its own bright tune.
const TENSE_CHORDS: number[][] = [
  [57, 60, 64], // Am
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [52, 56, 59], // E
];
const JOY_CHORDS: number[][] = [
  [60, 64, 67], // C
  [53, 57, 60], // F
  [55, 59, 62], // G
  [60, 64, 67], // C
];
const JOY_MELODY: [number, number, number][] = [
  [0, 72, 1], [1, 76, 1], [2, 79, 2], [4, 84, 2], [6, 79, 2],
  [8, 81, 2], [10, 77, 1], [11, 81, 1], [12, 84, 4],
  [16, 83, 2], [18, 79, 1], [19, 83, 1], [20, 86, 3], [23, 83, 1],
  [24, 84, 2], [26, 79, 2], [28, 84, 4],
];
const JOY_AT = new Map(JOY_MELODY.map(([beat, m, len]) => [beat * 2, { m, len }]));

const hat = (c: AudioContext, t: number, vol = 0.03) =>
  play(c, { wave: "noise", f: 0, dur: 0.04, vol, filter: { type: "highpass", f: 7000 } }, t, musicBus);
// A soft kick: a low drum, so none with reduced motion (decision 75).
const kick = (c: AudioContext, t: number) => {
  if (!reduced()) play(c, { wave: "sine", f: 130, f2: 48, dur: 0.18, vol: 0.42 }, t, musicBus);
};
const snare = (c: AudioContext, t: number) =>
  play(c, { wave: "noise", f: 0, dur: 0.1, vol: 0.07, filter: { type: "bandpass", f: 1900, q: 0.8 } }, t, musicBus);
const arpNote = (chord: number[], k: number) => (k === 3 ? chord[0] + 24 : chord[k] + 12);

function tenseStep(c: AudioContext, i: number, t: number) {
  const s = i % 8;
  const chord = TENSE_CHORDS[Math.floor(i / 16) % 4];
  // Bass pulsing on every half-beat, a little harder on the beat.
  play(c, { wave: "triangle", f: NOTE(chord[0] - 12), dur: STEP_S * 0.8, vol: s % 2 === 0 ? 0.3 : 0.22 }, t, musicBus);
  // A faster arpeggio: two notes a step. No melody.
  for (const half of [0, 1]) {
    const k = ARP[(s * 2 + half) % 8];
    play(c, { wave: "pulse", f: NOTE(arpNote(chord, k)), dur: STEP_S * 0.45, vol: 0.05 }, t + (half * STEP_S) / 2, musicBus);
  }
  if (s === 0 || s === 4) kick(c, t);
  if (s % 2 === 1) hat(c, t, 0.025);
}

function joyStepAt(c: AudioContext, j: number, t: number) {
  const s = j % 8;
  const chord = JOY_CHORDS[Math.floor(j / 16) % 4];
  const root = chord[0];
  if (s === 0) play(c, { wave: "triangle", f: NOTE(root - 12), dur: STEP_S * 3, vol: 0.3, env: "pad" }, t, musicBus);
  if (s === 3) play(c, { wave: "triangle", f: NOTE(root), dur: STEP_S, vol: 0.22 }, t, musicBus);
  if (s === 4) play(c, { wave: "triangle", f: NOTE(chord[2] - 12), dur: STEP_S * 4, vol: 0.28, env: "pad" }, t, musicBus);
  play(c, { wave: "pulse", f: NOTE(arpNote(chord, ARP[s])), dur: STEP_S * 0.9, vol: 0.055 }, t, musicBus);
  // A fuller beat: kick, snare and a hi-hat on every half-beat.
  if (s === 0 || s === 4) kick(c, t);
  if (s === 2 || s === 6) snare(c, t);
  hat(c, t, s % 2 === 0 ? 0.02 : 0.03);
  const note = JOY_AT.get(j);
  if (note) {
    play(c, { wave: "triangle", f: NOTE(note.m), dur: STEP_S * 2 * note.len, vol: 0.14, attack: 0.02, env: "pad" }, t, musicBus);
    play(c, { wave: "pulse", f: NOTE(note.m), dur: STEP_S * 2 * note.len, vol: 0.03, attack: 0.02, env: "pad" }, t, musicBus);
  }
}

let musicTimer: number | undefined;
let step = 0;
let nextAt = 0;
let probeWaiting = false;
let forced = false; // /kit's Play button

function scheduleStep(c: AudioContext, i: number, t: number) {
  if (mood === "tense") return tenseStep(c, i, t);
  if (mood === "celebrate") return joyStepAt(c, joyStep, t);
  const bar = Math.floor(i / 8);
  const s = i % 8;
  const chord = CHORDS[Math.floor(bar / 2)];
  const root = chord[0];
  // Bass: the root (held), its octave, then the fifth.
  if (s === 0) play(c, { wave: "triangle", f: NOTE(root - 12), dur: STEP_S * 3, vol: 0.3, env: "pad" }, t, musicBus);
  if (s === 3) play(c, { wave: "triangle", f: NOTE(root), dur: STEP_S, vol: 0.22 }, t, musicBus);
  if (s === 4) play(c, { wave: "triangle", f: NOTE(chord[2] - 12), dur: STEP_S * 4, vol: 0.28, env: "pad" }, t, musicBus);
  // Arpeggio, an octave up.
  const k = ARP[s];
  const m = k === 3 ? root + 24 : chord[k] + 12;
  play(c, { wave: "pulse", f: NOTE(m), dur: STEP_S * 0.9, vol: 0.05 }, t, musicBus);
  if (mood === "busy") {
    // AU2b busy: a quicker arpeggio (a second note between), a soft kick on beats 1 and 3, the hi-hat on every half-beat.
    const k2 = ARP[(s + 5) % 8];
    play(c, { wave: "pulse", f: NOTE(arpNote(chord, k2)), dur: STEP_S * 0.45, vol: 0.035 }, t + STEP_S / 2, musicBus);
    if (s === 0 || s === 4) kick(c, t);
    hat(c, t, s % 2 === 0 ? 0.02 : 0.03);
  } else if (s === 2 || s === 6) hat(c, t); // Hi-hat on the off-beats.
  // Melody.
  const note = MELODY_AT.get(i);
  if (note) play(c, { wave: "triangle", f: NOTE(note.m), dur: STEP_S * 2 * note.len, vol: 0.13, attack: 0.03, env: "pad" }, t, musicBus);
}

function runScheduler() {
  const c = ctx;
  if (!c) return;
  while (nextAt < c.currentTime + 0.3) {
    if (step % 8 === 0) pickMood(nextAt);
    scheduleStep(c, step, nextAt);
    if (mood === "celebrate") joyStep += 1;
    step = (step + 1) % STEPS;
    nextAt += STEP_S;
  }
}

function fadeMusic(to: number, seconds: number) {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicFade.gain.cancelScheduledValues(t);
  musicFade.gain.setValueAtTime(musicFade.gain.value, t);
  musicFade.gain.linearRampToValueAtTime(to, t + seconds);
}

/** The pages where the theme plays: the game, not /admin or /kit (unless /kit's Play button). */
const musicPage = () => !/^\/(admin|kit)/.test(window.location.pathname);

/** Starts, fades or stops the theme to match the settings, the tab and the probe. */
function syncMusic() {
  if (!ctx || !unlocked) return;
  const want =
    !settings.muted && settings.music > 0 && !document.hidden && (forced || (musicPage() && !probeWaiting));
  if (want && musicTimer === undefined) {
    nextAt = ctx.currentTime + 0.1;
    // Start on a bar, so the mood is picked straight away.
    step = (Math.ceil(step / 8) * 8) % STEPS;
    musicTimer = window.setInterval(runScheduler, 100);
    runScheduler();
    fadeMusic(1, 2.5);
    debug.music = true;
  } else if (!want && musicTimer !== undefined) {
    fadeMusic(0, probeWaiting ? 3 : 0.4);
    // A celebration cut short isn't finished later.
    if (mood === "celebrate") joyStep = JOY_STEPS;
    const t = musicTimer;
    musicTimer = undefined;
    debug.music = false;
    // Let the fade finish before the notes stop coming.
    window.setTimeout(() => window.clearInterval(t), probeWaiting ? 3100 : 500);
  }
}

/** The store says whether the probe is waiting for a tap (the idle pause): the theme fades out then. */
export function setProbeWaiting(waiting: boolean) {
  if (waiting === probeWaiting) return;
  probeWaiting = waiting;
  syncMusic();
}

/** /kit's sound board: play or stop the theme on any page. */
export function setThemeForced(on: boolean) {
  forced = on;
  syncMusic();
}

/** The app moved to another page (the theme stops on /admin and /kit). */
export function soundRouteChanged() {
  syncMusic();
}
