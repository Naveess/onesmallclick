import type { CSSProperties } from "react";
import { shown, useCosmetics } from "../game/cosmetics";
import type { BadgeId } from "../../shared/badges";
import { stopSprite } from "../game/stopSprites";
import { SPRITES, STILLS, badgeStill } from "../sprites";
import { ProbeArt } from "./ProbeArt";
import { Sky } from "./Sky";
import { Sprite } from "./Sprite";
import { StopImage } from "./StopImage";
import "./Cabin.css";

// Prompt 371: your cabin, at the top of the profile. The window shows the sky and the probe paint you have on, and the
// probe gets closer to its stop as the leg goes on. Your badges stand on the shelf, newest first, then the empty spots.
// All decoration: the page below says everything in words.

interface CabinProps {
  /** The stop the probe flies to (or orbits), the probe's id, and how far along it is (0..1). */
  stop: string;
  probeId: string;
  progress: number;
  /** Badges you have, newest first. */
  earned: BadgeId[];
  /** Badges still to earn: dark spots on the shelf. */
  missing: BadgeId[];
}

/** The most spots any width shows (two shelves of six); the CSS hides the rest on smaller screens. */
const SPOTS = 12;

export function Cabin({ stop, probeId, progress, earned, missing }: CabinProps) {
  const look = shown(useCosmetics().inUse, "sky");
  const spots = [...earned.map((id) => ({ id, on: true })), ...missing.map((id) => ({ id, on: false }))].slice(0, SPOTS);
  return (
    <div className="cabin" aria-hidden="true">
      <div className="cabin__wall" />
      <div className="cabin__window">
        {look && <Sky look={look} />}
        {/* A whole per cent at a time, so the probe steps along instead of sliding. */}
        <div className="cabin__flight" style={{ "--at": Math.round(Math.min(1, Math.max(0, progress)) * 100) / 100 } as CSSProperties}>
          <ProbeArt id={probeId} />
        </div>
        {/* Jupiter and Saturn are wider than the spot: they hang half out of the window's edge. */}
        <div className="cabin__stop" style={{ right: 8 - Math.max(0, (stopSprite(stop)?.w ?? 0) - 64) / 2 }}>
          {stop === "mars" ? <Sprite sprite={SPRITES.marsSmall} scale={1} /> : <StopImage stop={stop} box={Math.max(64, stopSprite(stop)?.w ?? 0)} />}
        </div>
      </div>
      <div className="cabin__shelf">
        {spots.map(({ id, on }) => (
          <span key={id} className={on ? "cabin__spot" : "cabin__spot cabin__spot--empty"}>
            <img src={badgeStill(id).src} alt="" width={64} height={64} />
          </span>
        ))}
      </div>
      <div className="cabin__floor" />
      <img className="cabin__crew" src={STILLS.astroGold.src} alt="" width={128} height={128} />
    </div>
  );
}
