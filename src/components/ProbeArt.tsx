import { probeStill, SPRITES, STILLS } from "../sprites";
import { Sprite } from "./Sprite";
import { shown, useCosmetics } from "../game/cosmetics";
import { usePainted } from "../game/paint";
import "./Sprite.css";

interface ProbeArtProps {
  /** The probe id from content/campaign.json ("pathfinder", "ceres-hopper", …). */
  id: string;
  scale?: 1 | 2 | 3;
  /** Engine on: OSC-1 plays its thruster sheet; the new probes get the blue flame at their own nozzle (prompt 228). */
  engine?: boolean;
  /** The new probes' flame at 2× their scale (the flight view's lucky-comet boost). */
  boost?: boolean;
  bob?: boolean;
  label?: string;
  /** The probe paint (2c part 2): leave out for the one the player has on, null for none. */
  paint?: string | null;
}

/** The probe flying this leg (E2), wherever OSC-1 used to be hard-coded. */
/**
 * Where each new probe's blue flame attaches (prompt 228): the flame's right edge and middle, in the 64×64 still's
 * pixels. The flame (flight/flame-sheet.png, 4 frames of 27×14) points left, behind the probe. PixelLab couldn't
 * animate an engine onto the finished stills (prompt 227), so this places Nav's blue flame instead. The Titan
 * Glider has none: it glides, nose first the way the flame would point.
 */
const NOZZLE: Record<string, [number, number]> = {
  "ceres-hopper": [25, 24],
  "vesta-surveyor": [18, 30],
  "cliff-climber": [19, 33],
  "europa-lander": [20, 24],
  "ganymede-orbiter": [16, 30],
  "heart-lander": [20, 28],
  "long-voyager": [17, 30],
  "plume-diver": [14, 38],
  "snowman-flyby": [25, 23],
  "titania-lander": [17, 29],
};

/** Where any probe's flame attaches, OSC-1's too (the campaign map's engine kick, prompt 362). */
export function nozzleOf(id: string): [number, number] {
  return NOZZLE[id] ?? [14, 19];
}

/** True if this probe draws its own flame (the flight view then leaves out its OSC-1 one). */
export function hasOwnFlame(id: string): boolean {
  return id in NOZZLE;
}

export function ProbeArt({ id, scale = 1, engine = true, boost = false, bob = true, label, paint }: ProbeArtProps) {
  const mine = shown(useCosmetics().inUse, "paint");
  const p = paint === undefined ? mine : paint;
  const base = id === "pathfinder" ? STILLS.probe : probeStill(id);
  const stillSrc = usePainted(base.src, p);
  const sheetSrc = usePainted(SPRITES.thruster.src, id === "pathfinder" && engine ? p : null);
  // Gold foil catches the light now and then while the probe flies (not in a still picture or with reduced motion).
  const shine =
    p === "gold-foil" && bob && stillSrc !== base.src ? (
      <span className="probe-shine" aria-hidden="true" style={{ WebkitMaskImage: `url(${stillSrc})`, maskImage: `url(${stillSrc})` }} />
    ) : null;
  if (id === "pathfinder" && engine) {
    return (
      <Sprite
        sprite={{ ...SPRITES.thruster, src: sheetSrc }}
        scale={scale}
        bob={bob}
        label={label}
        still={{ ...STILLS.probe, src: stillSrc }}
        overlay={shine}
      />
    );
  }
  const still = { ...base, src: stillSrc };
  const flame = engine ? NOZZLE[id] : undefined;
  const f = boost ? 2 : 1;
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  return (
    <span
      className={["sprite", bob && "sprite--bob", flame && "sprite--flame"].filter(Boolean).join(" ")}
      style={{ width: still.width * scale, height: still.height * scale }}
      {...a11y}
    >
      {flame && (
        <span
          className="probe-flame"
          style={{ left: (flame[0] - 27 * f) * scale, top: (flame[1] - 7 * f) * scale, width: 27 * f * scale, height: 14 * f * scale }}
        >
          <img src="/sprites/flight/flame-sheet.png" alt="" width={108 * f * scale} height={14 * f * scale} />
        </span>
      )}
      <img className="sprite__still" src={still.src} alt="" width={still.width * scale} height={still.height * scale} />
      {shine}
    </span>
  );
}

/** The probe's height in px at 1× (OSC-1 is 64×40, the rest 64×64), for laying it out on a line. */
export function probeHeight(id: string): number {
  return id === "pathfinder" ? 40 : 64;
}
