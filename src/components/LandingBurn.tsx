import { useEffect } from "react";
import { LocalTime } from "./LocalTime";
import { setDrone, setTense, sfxAfter } from "../game/sound";
import { withMiles } from "../../shared/units";
import { useUnits } from "../game/units";
import { stopName } from "../../shared/campaign";
import { StopImage } from "./StopImage";
import { hms, int } from "../game/format";
import { SPRITES } from "../sprites";
import { PixelButton } from "./PixelButton";
import { ProbeArt } from "./ProbeArt";
import { ShareNudge } from "./ShareNudge";
import { Sprite } from "./Sprite";
import { ThrustButton } from "./ThrustButton";
import "./LandingBurn.css";

// The landing burn (E4b part 2b, design 1o): the final hour before arrival. The home card, the burn screen
// (a big THRUST and the bar), and the bar itself. The server fixes the landing time and counts the km.

/** The view's burn (src/game/store.ts). */
export interface BurnView {
  leftS: number;
  km: number;
  target: number;
  share: number;
  filled: boolean;
  landAt: number;
}

const SEGMENTS = 20;

/** The design's 20-block bar: full blocks gold, the one filling darker gold, the rest empty. */
export function BurnBar({ burn, size = "sm" }: { burn: BurnView; size?: "sm" | "lg" }) {
  const units = useUnits();
  const full = Math.floor(Math.min(1, burn.share) * SEGMENTS);
  return (
    <div
      className={`burn-bar burn-bar--${size}`}
      role="progressbar"
      aria-label="Landing burn progress"
      aria-valuemin={0}
      aria-valuemax={burn.target}
      aria-valuenow={Math.floor(burn.km)}
      aria-valuetext={units.of(burn.km, burn.target)}
    >
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span key={i} className={i < full ? "burn-bar__seg burn-bar__seg--on" : i === full ? "burn-bar__seg burn-bar__seg--now" : "burn-bar__seg"} />
      ))}
    </div>
  );
}

/** "FINAL HOUR · LANDING BURN" on the game home, with Join the burn. */
export function BurnCard({ burn, wide, onJoin }: { burn: BurnView; wide: boolean; onJoin: () => void }) {
  const units = useUnits();
  return (
    <section className={wide ? "burn-card burn-card--wide" : "burn-card"} aria-labelledby="burn-card-title">
      <div className="burn-card__top">
        <h2 id="burn-card-title" className="burn-card__label">
          {burn.filled ? "Landing stuck · keep burning" : "Final hour · landing burn"}
        </h2>
        <span className="burn-card__left num" aria-label={`${Math.ceil(burn.leftS / 60)} minutes to landing`}>
          {hms(burn.leftS)}
        </span>
      </div>
      <BurnBar burn={burn} />
      <div className="burn-card__bottom">
        <span className="burn-card__km">
          {units.of(burn.km, burn.target)} burned
        </span>
        <PixelButton variant="orange" className="burn-card__join" onClick={onJoin}>
          Join the burn
        </PixelButton>
      </div>
    </section>
  );
}

/** The burn's sound while it's on screen: a rumble that builds as the bar fills, a tick a second for the last ten (AU2a),
 * and the theme turned tense (AU2b). Nothing while `burn` is null. */
export function useBurnSound(burn: BurnView | null) {
  const on = burn !== null;
  const level = burn ? 0.15 + 0.85 * Math.min(1, burn.share) : 0;
  useEffect(() => setDrone("burn", level), [level]);
  useEffect(() => () => setDrone("burn", 0), []);
  useEffect(() => {
    if (!on) return;
    setTense("burnScreen", true);
    return () => setTense("burnScreen", false);
  }, [on]);
  const secs = burn ? Math.ceil(burn.leftS) : 0;
  useEffect(() => (secs > 0 && secs <= 10 ? sfxAfter("countdown", 0) : undefined), [secs]);
}

interface BurnScreenProps {
  burn: BurnView;
  wide: boolean;
  online: number;
  stop: string;
  probeId: string;
  probeTag: string;
  onThrust: () => number;
  onBack: () => void;
}

/**
 * The burn screen (1o): the destination close up, the countdown, the bar, and THRUST. Phones: one column under the
 * destination's lower half. Wide (1o desktop, phase D): the whole destination on the left, the rest on the right.
 */
export function BurnScreen({ burn, wide, online, stop, probeId, probeTag, onThrust, onBack }: BurnScreenProps) {
  const dest = stopName(stop);
  const units = useUnits();
  const pct = Math.floor(Math.min(1, burn.share) * 100);
  useBurnSound(burn);
  return (
    <main className={wide ? "burn burn--wide" : "burn"} aria-labelledby="burn-title">
      <div className="burn__art" aria-hidden="true">
        <div className="burn__planet">
          {stop === "mars" ? (
            <Sprite sprite={SPRITES.mars} scale={wide ? 4 : 2} />
          ) : (
            <StopImage stop={stop} box={wide ? 512 : 256} />
          )}
        </div>
        <div className="burn__probe">
          <ProbeArt id={probeId} />
        </div>
      </div>

      <div className="burn__panel">
        <header className="burn__head">
          <p className="burn__kick">{burn.filled ? "Landing stuck · keep burning" : "Final hour · landing burn"}</p>
          <p className="burn__left num" aria-label={`${Math.ceil(burn.leftS / 60)} minutes to landing on ${dest}`}>
            {hms(burn.leftS)}
          </p>
          <p className="burn__lands">
            Lands at <LocalTime at={burn.landAt} />
          </p>
          <h1 id="burn-title" className="burn__title">
            Landing burn: {withMiles(`${int(burn.target)} km`)} to stick the landing
          </h1>
        </header>

        <div className="burn__meter">
          <BurnBar burn={burn} size="lg" />
          <p className="burn__nums num">
            <span>
              <span className="burn__km">{units.num(burn.km)}</span> of {units.dist(burn.target)}
            </span>
            <span>{pct}%</span>
          </p>
        </div>

        <p className="burn__here">
          <span className="burn__dot" aria-hidden="true" />
          <span className="burn__online num">{int(online)}</span> here now · everyone's taps count double
        </p>

        <div className="burn__go">
          <div className="burn__thrust">
            <ThrustButton onThrust={onThrust} size="lg" hint="burn, burn, burn" spaceKey={wide} />
          </div>

          <p className="burn__note">
            {wide && "Click or press space. "}
            {burn.filled
              ? "The bar's full: the landing is stuck and the postcard is gold. Every km still counts for your own total."
              : "Stick it for a gold-framed postcard. Miss it and we still land, and the postcard is still yours."}
          </p>
        </div>

        <div className="burn__actions">
          <ShareNudge
            moment="burn"
            variant="orange"
            fill={{ probe: probeTag, dest }}
            label="Call the crew in"
            title="Share the landing burn"
          />
          <PixelButton variant="outline" block onClick={onBack}>
            Back to the mission
          </PixelButton>
        </div>
      </div>
    </main>
  );
}
