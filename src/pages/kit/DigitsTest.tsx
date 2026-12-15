import { useState } from "react";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import "./DigitsTest.css";

/* V1, decision 59: which pixel font reads best for numbers? Players say VT323's 2 and 5 look the
   same. This section of /kit (#digits) shows the digits, the pairs players mix up and real game
   numbers in each candidate, at the sizes the game uses. Nav picks on his phone. The trial fonts'
   files are in public/fonts/trial/ and only load on this page; the losers are removed afterwards. */

interface Candidate {
  id: string;
  name: string;
  family: string;
  /** The sizes where its pixels land on whole screen pixels. */
  sharp: number[];
  note: string;
}

const CANDIDATES: Candidate[] = [
  {
    id: "vt323",
    name: "VT323 (now)",
    family: '"VT323", monospace',
    sharp: [25, 50],
    note: "The font the game uses now. Its pixels are 12.5px at 100% size, so it's never quite sharp.",
  },
  {
    id: "pixelify",
    name: "Pixelify Sans",
    family: '"Pixelify Sans", monospace',
    sharp: [22, 33, 44],
    note:
      "Used for all the game's text now, so every number inside a sentence or label is set in it. Its 2 and 5 are both S-shaped, and its digits aren't all the same width.",
  },
  {
    id: "jersey",
    name: "Jersey 10",
    family: '"Trial Jersey 10", monospace',
    sharp: [28, 37, 56],
    note: "Tall, narrow, sporty digits. Sharpest at 37px and 56px.",
  },
  {
    id: "silkscreen",
    name: "Silkscreen",
    family: '"Trial Silkscreen", monospace',
    sharp: [16, 24, 32],
    note: "Small, square 8-pixel digits. Sharp at 16, 24 and 32px.",
  },
  {
    id: "pressstart",
    name: "Press Start 2P",
    family: '"Trial Press Start 2P", monospace',
    sharp: [16, 24, 32],
    note: "Classic arcade digits, very clear but wide. Sharp at 16, 24 and 32px.",
  },
];

/** The sizes the game sets numbers at today (from the stylesheets), smallest first. */
const GAME_SIZES = [14, 16, 18, 20, 22, 24, 28, 32];

const PAIRS = "25 52 · 69 96 · 17 71 · 38 83";
const SAMPLES = ["1,254,598 km", "52,250 cr", "05:22:52", "#25 · 2,552 taps"];

export function DigitsTest() {
  const [size, setSize] = useState(20);
  return (
    <section id="digits" className="digits" aria-labelledby="digits-title">
      <div className="digits__intro">
        <p className="label">V1 · decision 59</p>
        <h2 id="digits-title" className="digits__title">
          Number font test
        </h2>
        <p className="digits__lede">
          Players say the 2 and the 5 look the same. Which font makes 2/5, 6/9, 1/7 and 3/8 easiest to tell apart
          on your phone? Pick a size, compare, then tell Claude the name.
        </p>
      </div>

      <div className="digits__sizes" role="group" aria-label="Compare at size">
        {GAME_SIZES.map((s) => (
          <PixelButton
            key={s}
            variant={s === size ? "blue" : "outline"}
            aria-pressed={s === size}
            onClick={() => setSize(s)}
          >
            {s}px
          </PixelButton>
        ))}
      </div>

      <div className="digits__grid">
        {CANDIDATES.map((c) => (
          <Window key={c.id} className="digits__card">
            <h3 className="digits__name">{c.name}</h3>
            <div className="digits__sample" style={{ fontFamily: c.family, fontSize: size }}>
              <p>0123456789</p>
              <p className="digits__pairs">{PAIRS}</p>
              {SAMPLES.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </div>
          </Window>
        ))}
      </div>

      <h3 className="digits__subtitle">Each font at every size</h3>
      <p className="digits__lede">
        The game's sizes, then (marked ★) the sizes where the font's pixels land exactly on the screen's.
      </p>
      <div className="digits__grid">
        {CANDIDATES.map((c) => (
          <Window key={c.id} className="digits__card">
            <h3 className="digits__name">{c.name}</h3>
            <p className="digits__note">{c.note}</p>
            <ul className="digits__ladder" style={{ fontFamily: c.family }}>
              {[...GAME_SIZES.map((s) => [s, false] as const), ...c.sharp.map((s) => [s, true] as const)].map(
                ([s, sharp]) => (
                  <li key={`${s}${sharp}`}>
                    <span className="digits__px">
                      {sharp ? "★ " : ""}
                      {s}
                    </span>
                    <span style={{ fontSize: s }}>2525 0123456789</span>
                  </li>
                ),
              )}
            </ul>
          </Window>
        ))}
      </div>
    </section>
  );
}
