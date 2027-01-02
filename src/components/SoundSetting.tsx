import { useEffect, useState } from "react";
import { MenuIcon } from "./MenuIcon";
import {
  MOODS,
  SFX_NAMES,
  previewMood,
  setDrone,
  setSound,
  setThemeForced,
  sfx,
  useMusicMood,
  useSound,
  type DroneName,
  type Mood,
  type SfxName,
} from "../game/sound";
import "./TextSizeSetting.css";
import "./SoundSetting.css";

/**
 * Phase AU1: the speaker in the game's header: all sound on or off (decision 72: remembered in this browser).
 */
export function SoundButton() {
  const { muted } = useSound();
  const label = muted ? "Turn sound on" : "Mute sound";
  return (
    <button
      type="button"
      className="game-tools__btn sound-btn"
      aria-label={label}
      title={label}
      onClick={() => {
        setSound({ muted: !muted });
        // Unmuting says so with a tiny tick (the tap has just unlocked the audio).
        if (muted) window.setTimeout(() => sfx("tick"), 30);
      }}
    >
      <MenuIcon name={muted ? "soundOff" : "sound"} />
    </button>
  );
}

function Slider({ id, label, value, onChange, onDone }: { id: string; label: string; value: number; onChange: (v: number) => void; onDone?: () => void }) {
  return (
    <div className="sound__row">
      <label htmlFor={id} className="sound__label">
        {label}
      </label>
      <input
        id={id}
        className="sound__slider"
        type="range"
        min={0}
        max={100}
        step={10}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onDone}
        onKeyUp={onDone}
        aria-valuetext={`${value}%`}
      />
      <span className="sound__value num" aria-hidden="true">
        {value}%
      </span>
    </div>
  );
}

/** Phase AU1: Sound and Music volumes and the mute, on the profile. */
export function SoundSetting() {
  const s = useSound();
  return (
    <div className="sound">
      <div className="text-size sound__mute" role="group" aria-label="Sound">
        <button type="button" className={`text-size__btn${!s.muted ? " text-size__btn--on" : ""}`} aria-pressed={!s.muted} onClick={() => setSound({ muted: false })}>
          On
        </button>
        <button type="button" className={`text-size__btn${s.muted ? " text-size__btn--on" : ""}`} aria-pressed={s.muted} onClick={() => setSound({ muted: true })}>
          Muted
        </button>
      </div>
      <Slider id="sound-sfx" label="Sound effects" value={s.sfx} onChange={(v) => setSound({ sfx: v })} onDone={() => sfx("buy")} />
      <Slider id="sound-music" label="Music" value={s.music} onChange={(v) => setSound({ music: v })} />
    </div>
  );
}

const BOARD: { name: SfxName; label: string; n?: number }[] = [
  { name: "thrust", label: "THRUST" },
  { name: "turbine", label: "Turbine", n: 1 },
  { name: "turbine", label: "Turbine, Boost", n: 12 },
  { name: "turbine", label: "Turbine, Max Q", n: 50 },
  { name: "turbineUp", label: "Turbine springs back" },
  { name: "level", label: "Boost", n: 2 },
  { name: "level", label: "Overdrive", n: 3 },
  { name: "level", label: "Max Q", n: 4 },
  { name: "shock", label: "Shock wave" },
  { name: "heat", label: "Engines hot" },
  { name: "tick", label: "Can afford" },
  { name: "buy", label: "Upgrade bought" },
  { name: "nope", label: "Can't afford" },
  { name: "prestige", label: "Prestige" },
  { name: "welcome", label: "Welcome back" },
  { name: "ping", label: "Ping" },
  { name: "warn", label: "Final hour" },
  { name: "safe", label: "Safe mode" },
  { name: "vote", label: "Vote cast" },
  { name: "voteClose", label: "Vote closes" },
  { name: "goal", label: "Crew goal" },
  { name: "message", label: "Message" },
  { name: "coins", label: "Gift collected" },
  // AU2a
  { name: "fanfare", label: "Milestone" },
  { name: "halfway", label: "Halfway" },
  { name: "shutter", label: "Postcard" },
  { name: "countdown", label: "Burn countdown" },
  { name: "touchdown", label: "Touchdown" },
  { name: "roughLanding", label: "Rough landing" },
  { name: "arrival", label: "Arrival" },
  { name: "medalGold", label: "Gold medal" },
  { name: "medalSilver", label: "Silver medal" },
  { name: "medalBronze", label: "Bronze medal" },
  { name: "stamp", label: "Passport stamp" },
  { name: "reveal", label: "New probe" },
  { name: "comet", label: "Comet appears" },
  { name: "caught", label: "Comet caught" },
];

/** AU2b: the theme's moods, heard straight away on /kit (from the next bar). */
const MOOD_LABEL: Record<Mood, string> = { calm: "Calm", busy: "Busy", tense: "Tense", celebrate: "Celebration" };

/** Phase AU1: /kit#sound, every sound and the theme, for tuning by ear. */
export function SoundBoard() {
  const [theme, setTheme] = useState(false);
  const [drone, setDroneOn] = useState<DroneName | null>(null);
  // Leaving /kit stops a drone left on.
  useEffect(
    () => () => {
      ["burn", "boost"].forEach((d) => setDrone(d as DroneName, 0));
      previewMood(null);
    },
    [],
  );
  const s = useSound();
  const mood = useMusicMood();
  // Every sound in the game is on the board (a check that none is forgotten).
  const missing = SFX_NAMES.filter((n) => !BOARD.some((b) => b.name === n));
  return (
    <div className="sound-board">
      {s.muted && <p className="sound-board__note">Sound is muted on this device: unmute it below.</p>}
      <div className="sound-board__grid">
        {BOARD.map((b) => (
          <button key={b.label} type="button" className="pbtn pbtn--outline sound-board__btn" onClick={() => sfx(b.name, b.n)}>
            {b.label}
          </button>
        ))}
        <button
          type="button"
          className={`pbtn ${theme ? "pbtn--orange" : "pbtn--blue"} sound-board__btn`}
          aria-pressed={theme}
          onClick={() => {
            setThemeForced(!theme);
            setTheme(!theme);
            if (theme) previewMood(null);
          }}
        >
          {theme ? "Stop theme" : "Play theme"}
        </button>
        {MOODS.map((m) => (
          <button
            key={m}
            type="button"
            className={`pbtn ${theme && mood === m ? "pbtn--orange" : "pbtn--blue"} sound-board__btn`}
            aria-pressed={theme && mood === m}
            data-mood={m}
            onClick={() => {
              previewMood(m);
              setThemeForced(true);
              setTheme(true);
            }}
          >
            {MOOD_LABEL[m]}
          </button>
        ))}
        {([
          ["burn", "Burn rumble"],
          ["boost", "Comet hum"],
        ] as [DroneName, string][]).map(([d, label]) => (
          <button
            key={d}
            type="button"
            className={`pbtn ${drone === d ? "pbtn--orange" : "pbtn--blue"} sound-board__btn`}
            aria-pressed={drone === d}
            onClick={() => {
              const next = drone === d ? null : d;
              setDrone("burn", next === "burn" ? 0.8 : 0);
              setDrone("boost", next === "boost" ? 1 : 0);
              setDroneOn(next);
            }}
          >
            {drone === d ? `Stop ${label.toLowerCase()}` : label}
          </button>
        ))}
      </div>
      {missing.length > 0 && <p className="sound-board__note">Not on the board: {missing.join(", ")}</p>}
      <SoundSetting />
    </div>
  );
}
