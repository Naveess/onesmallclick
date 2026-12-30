import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { CREW_TOP_KM_S } from "../../shared/balance";
import { arriveDate, hms, int, longDate } from "../game/format";
import { useUnits } from "../game/units";
import { UnitToggle } from "./UnitToggle";
import {
  EARTH_RADII,
  MARS_RADII,
  destinationArt,
  miniProbeArt,
  phobosArt,
  stepDown,
  stepUp,
} from "../game/flightArt";
import { nextStop, stop as campaignStop, stopName } from "../../shared/campaign";
import { fitStop, smallStop } from "../game/stopSprites";

/** The blue engine flame (PixelLab, 6 Dec; Nav picked blue, prompt 227): 4 frames of 27×14, nozzle at the right edge. */
const FLAME = { src: "/sprites/flight/flame-sheet.png", frameWidth: 27, frameHeight: 14, frames: 4 };
import type { Milestone } from "../game/rules";
import { usePrefersReducedMotion } from "../theme";
import { ProbeArt, probeHeight } from "./ProbeArt";
import { shown, useCosmetics } from "../game/cosmetics";
import { ThrustSky } from "./FlightFx";
import "./FlightView.css";
import "./FlightFx.css";

/** Milestones closer to Earth than this share of the route (the Moon's orbit, L2) would sit on Earth's
 * square on the route strip, so they get no tick there. The beacon still points at them. */
const TICK_MIN_SHARE = 0.02;
/** How long THRUST's boost lasts (the design's 240 ms). */
const BOOST_MS = 240;

export interface FlightHandle {
  /** THRUST was tapped for this many km: boost the probe and pop "+km". */
  boost(km: number): void;
}

interface FlightViewProps {
  wide?: boolean;
  /** The phone's Travelled · KM | MI · Next row under the picture. Home v3 (phase H1) shows those in the big number instead. */
  foot?: boolean;
  /** 0..1 along the route. */
  progress: number;
  distanceKm: number;
  routeKm: number;
  speedKmS: number;
  /** What the crew adds right now (taps and auto-thrust): drives the live sky's speed and crew pulses. */
  crewKmS: number;
  online: number;
  /** ?crew=handful: show the small-crew look whatever the pace. */
  handful: boolean;
  arrivalAt: number | null;
  milestones: Milestone[];
  nextMilestone: Milestone | null;
  toNextKm: number;
  /** Safe mode: engine off, the probe greyed out, drifting. */
  safe: boolean;
  /** The final 60 seconds of the signal. */
  urgent: boolean;
  signalLeftS: number;
  /** The idle pause: nobody is tapping, so the probe waits (decision 5). */
  paused: boolean;
  /** Maintenance mode (phase A1c-2): the probe is held by mission control, not idle. */
  frozen?: boolean;
  /** This leg of the Grand Tour (phase 8c): where it's heading and where it started. */
  stop?: string;
  fromStop?: string;
  /** In orbit at `stop`, waiting for the branch vote. */
  orbit?: boolean;
  /** The probe flying this leg (E2): its id and tag ("OSC-2"). */
  probeId?: string;
  probeTag?: string;
  /** A moon leg: the speed reads in km/h. */
  moonLeg?: boolean;
  /** The landing burn (E4b part 2b): seconds to landing and how full the bar is, or null. */
  burn?: { leftS: number; share: number } | null;
  handle?: Ref<FlightHandle>;
  /** E4b part 2c: the THRUST trail to draw (a cosmetic's id, or null for Blue sparks). Left out: the one you have on. */
  trail?: string | null;
}

/** E4b part 2c: how far a cosmetic trail's strip tucks under the engine flame's tail. */
const TRAIL_OVERLAP = 8;

/** Each trail's PixelLab strip in public/sprites/trails/ and its size (shown at 2×). The geyser plume is mirrored
 *  so its narrow end sits at the engine (prompt 317). */
const TRAIL_ART: Record<string, { file: string; w: number; h: number; flip?: boolean }> = {
  "red-dust": { file: "red-dust", w: 28, h: 13 },
  "crew-leader": { file: "crew-leader", w: 28, h: 13 },
  aurora: { file: "aurora", w: 28, h: 14 },
  "ring-dust": { file: "ring-dust", w: 28, h: 16 },
  geyser: { file: "geyser-plume", w: 21, h: 22, flip: true },
  "fairy-lights": { file: "fairy-light", w: 28, h: 12 },
};

/** Width of an element in whole pixels, kept up to date. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

const at = (left: number, top: number, extra?: CSSProperties): CSSProperties => ({ left, top, ...extra });

/**
 * The game home's flight view (design 1a/1b, "flight view", 19 Nov): side-on, the probe flies right
 * towards a growing Mars while Earth shrinks behind. The layout follows the design's flightVals().
 */
export function FlightView({
  wide = false,
  foot = true,
  progress,
  distanceKm,
  routeKm,
  speedKmS,
  crewKmS,
  online,
  handful,
  arrivalAt,
  milestones,
  nextMilestone,
  toNextKm,
  safe,
  urgent,
  signalLeftS,
  paused,
  frozen = false,
  stop = "mars",
  fromStop = "earth",
  orbit = false,
  handle,
  probeId = "pathfinder",
  probeTag = "OSC-1",
  moonLeg = false,
  burn = null,
  trail: trailProp,
}: FlightViewProps) {
  const cosmetics = useCosmetics();
  const [ref, measured] = useWidth<HTMLDivElement>();
  // P1a: the beacon label's real width (V1's font made the old 7px-a-character guess too small, so it ran off the edge).
  const beaconRef = useRef<HTMLSpanElement>(null);
  const [beaconW, setBeaconW] = useState(0);
  // P1a: the route strip's widest branch name, so "Ceres"/"Vesta" end inside the strip.
  const stripRef = useRef<HTMLDivElement>(null);
  const [branchW, setBranchW] = useState(0);
  const reduceMotion = usePrefersReducedMotion();
  const [boost, setBoost] = useState<{ km: number; n: number } | null>(null);
  // Every tap counts here too, for the live sky (FlightFx.tsx), which reacts to each one.
  const [tapN, setTapN] = useState(0);
  const boostTimer = useRef<number | undefined>(undefined);

  useImperativeHandle(handle, () => ({
    boost(km: number) {
      if (km <= 0) return;
      window.clearTimeout(boostTimer.current);
      setBoost((b) => ({ km, n: (b?.n ?? 0) + 1 }));
      setTapN((n) => n + 1);
      boostTimer.current = window.setTimeout(() => setBoost(null), BOOST_MS);
    },
  }));
  useEffect(() => () => window.clearTimeout(boostTimer.current), []);
  useLayoutEffect(() => {
    const w = beaconRef.current?.offsetWidth ?? 0;
    if (w && w !== beaconW) setBeaconW(w);
    let bw = 0;
    stripRef.current?.querySelectorAll<HTMLElement>(".flight__branch").forEach((e) => (bw = Math.max(bw, e.offsetWidth)));
    if (bw && bw !== branchW) setBranchW(bw);
  });

  const size = wide ? "wide" : "phone";
  const W = measured || (wide ? 1300 : 354);
  const H = wide ? 300 : 210;
  const f = Math.max(0, Math.min(1, progress));
  const boosting = boost !== null && !safe && !paused;
  const engineOn = !safe && !paused && !reduceMotion;

  // Mars grows and Earth shrinks, a fixed size at a time (whole pixels, never scaled).
  const mR0 = MARS_RADII[size][0];
  const mR = stepUp(MARS_RADII[size], (wide ? 14 : 9) + (wide ? 120 : 62) * Math.pow(f, 1.4));
  const eR = stepDown(EARTH_RADII[size], Math.max(3, (wide ? 40 : 24) - (wide ? 34 : 20) * Math.pow(f, 0.6)));
  const mS = mR * 2 + 2;
  const eS = eR * 2 + 2;
  // PixelLab stills (prompt 227) once they fit the drawn size at 1× or more; until then the drawn ball.
  const destSprite = fitStop(stop, mS);
  const fromSprite = fitStop(fromStop, eS);
  const cy = Math.round(H * (wide ? 0.48 : 0.5));
  const mx = Math.round(W - (wide ? 120 : 40) - mR * 0.2);
  const px = Math.round(W * ((wide ? 0.14 : 0.16) + (wide ? 0.46 : 0.42) * f));
  const shift = boosting ? 8 : 0;

  // The beacon: the next milestone, further ahead the further it is.
  const next = nextMilestone;
  const nextShare = next ? next.km / routeKm : 1;
  const prevShare = next ? (milestones.filter((m) => m.km < next.km).pop()?.km ?? 0) / routeKm : 0;
  const beaconLabel = next ? `NEXT · ${next.name.toUpperCase()}` : "";
  const bxRaw = next
    ? Math.round(px + 50 + Math.min(1, (nextShare - f) / Math.max(1e-9, nextShare - prevShare)) * Math.max(10, mx - mR - px - 120))
    : 0;
  // P1a: the beacon (light and pole) stays clear of the destination; its label sits under it, inside the window and
  // clear of the destination, sliding left of the pole if it must (below the probe's line, so it never meets the probe).
  const destHalfH = destSprite ? Math.ceil(destSprite.h / 2) : mR + 1;
  const destHalfW = destSprite ? Math.ceil(destSprite.w / 2) : mR + 1;
  const destLeft = mx - destHalfW;
  // The beacon's light sits just above the probe's line, its label beside it, in the band between the stops-ahead row
  // and the probe (under the line the crew line leaves too little room on a phone); the label flips to the light's
  // left when the destination is in the way.
  const BEACON_TOP = cy - 44; // the label's top; it is 19px tall and ends 6px above the probe's sprite
  const meetsDest = destHalfH > 44 - 22;
  const bx = Math.max(px + 40, Math.min(bxRaw, meetsDest ? destLeft - 10 : W - 12));
  const bw = beaconW || beaconLabel.length * 8 + 16;
  const labelRight = meetsDest ? destLeft - 6 : W - 8;
  const beaconLeft = bx + 8 + bw <= labelRight ? bx + 8 : Math.max(8, bx - 6 - bw);


  const trailLook = trailProp !== undefined ? trailProp : shown(cosmetics.inUse, "trail");
  const trail: { x: number; k: number }[] = [];
  for (let x = 8; x < px - 34; x += 8) trail.push({ x, k: x / Math.max(1, px - 34) });
  const ahead: number[] = [];
  for (let x = px + 40; x < mx - mR - 8; x += 12) ahead.push(x);

  // Where this leg goes, and what's beyond it (content/campaign.json): the two branches voted on at the
  // destination, or the one stop that follows it.
  const destName = stopName(stop);
  const fromName = stopName(fromStop);
  const beyond = campaignStop(stop)?.branchVote ?? (nextStop(stop) ? [nextStop(stop)!.id] : []);
  const fork = beyond.length === 2;
  const further = beyond[0] ? nextStop(beyond[0]) : undefined;
  const small = (id: string) => destinationArt(id, 7); // 16×16
  // P1a (Bobby's playtest): the stops ahead sit in one row along the top, each a label chip with its sprite beside it,
  // never on the art. The row hugs the top right; once the destination grows up into it, it moves left of it.
  const far = [
    ...(wide && further ? [{ id: further.id, label: further.name }] : []),
    ...(beyond[0] ? [{ id: beyond[0], label: fork ? `${stopName(beyond[0])}?` : stopName(beyond[0]) }] : []),
    ...(fork ? [{ id: beyond[1], label: `${stopName(beyond[1])}?` }] : []),
  ].map((b) => {
    const s = smallStop(b.id);
    return { ...b, img: s ? s.src : small(b.id), w: s ? s.w : 16, h: s ? s.h : 16 };
  });
  const FAR_TOP = wide ? 38 : 34; // just under the head line (30px, 34px wide)
  const FAR_H = 22; // a chip: 13px text, 1px padding, 2px border
  // Hidden while the destination has grown up into the row (the probe is nearly there; the strip still shows the fork).
  const farHidden = cy - destHalfH < FAR_TOP + FAR_H + 2;

  // The route strip along the bottom: Earth, the probe, Mars, then the fork to Ceres or Vesta.
  const SW = W - 24;
  // P1a: the branch names end inside the strip, and the destination's dot moves left if a long name needs the room.
  const xf = Math.min(Math.round(SW * (wide ? 0.9 : 0.875)), SW - (branchW || 64) - 2);
  const xm = Math.min(Math.round(SW * 0.78), xf - (fork ? 24 : 16));
  const xp = Math.round(f * xm);
  const xk = xm + 10;

  const pct = `${(f * 100).toFixed(2)}%`;
  const units = useUnits();
  const speed = units.probeSpeed(speedKmS, moonLeg);
  const fl = boosting ? 2 : 1; // the flame at 1×, or 2× while boosting

  // The live sky (prompts 187-188, FlightFx.tsx): a canvas over the sky above the route strip. It replaces the
  // old CSS star layers, streaks and crew sparks.
  const skyH = (wide ? 344 : 254) - 4 - 56;
  const moving = !safe && !paused;
  // ?crew=handful: the small-crew look, a slow sky and few pulses, whatever the pace.
  const crewShare = handful ? 0.03 : Math.max(0, Math.min(1, crewKmS / CREW_TOP_KM_S));

  const classes = ["flight", wide && "flight--wide", paused && "flight--still"]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={wide ? "flightview flightview--wide" : "flightview"} aria-label="Flight view">
      <div
        ref={ref}
        className={classes}
        role="img"
        aria-label={`Flight view: the probe is ${pct} of the way to ${destName}, moving at ${speed}${
          fork ? `; at ${destName} the crew votes ${stopName(beyond[0])} or ${stopName(beyond[1])}` : ""
        }`}
      >
        <ThrustSky
          w={W}
          h={skyH}
          px={px + shift}
          cy={cy}
          share={crewShare}
          online={online}
          tapN={tapN}
          moving={moving}
          still={reduceMotion}
        />
        {!reduceMotion && (
          <img
            className="flight__comet"
            src="/sprites/flight/comet.png"
            alt=""
            width={42}
            height={12}
            style={
              {
                left: W,
                top: wide ? 20 : 24,
                "--cx": wide ? "-900px" : "-420px",
                "--cy": wide ? "150px" : "90px",
              } as CSSProperties
            }
          />
        )}

        {far.length > 0 && !farHidden && (
          <div className="flight__far-row" style={{ top: FAR_TOP, right: 8 }}>
            {far.map((p) => (
              <span key={p.id} className="flight__far-item">
                <span className="flight__far-label">{p.label}</span>
                <img className="flight__far" src={p.img} alt="" width={p.w} height={p.h} />
              </span>
            ))}
          </div>
        )}

        <span className="flight__mars-glow" style={at(mx - mR - 12, cy - mR - 12, { width: mS + 22, height: mS + 22 })} />
        {destSprite ? (
          <img className="flight__planet" src={destSprite.src} alt="" width={destSprite.w} height={destSprite.h} style={at(mx - Math.round(destSprite.w / 2), cy - Math.round(destSprite.h / 2))} />
        ) : (
          <img className="flight__planet" src={destinationArt(stop, mR)} alt="" width={mS} height={mS} style={at(mx - mR - 1, cy - mR - 1)} />
        )}
        {stop === "mars" && f > 0.85 && (
          <img className="flight__phobos" src={phobosArt()} alt="" width={6} height={4} style={at(mx - mR - 14, cy - Math.round(mR * 0.7))} />
        )}
        {fromSprite ? (
          <img
            className="flight__planet flight__earth"
            src={fromSprite.src}
            alt=""
            width={fromSprite.w}
            height={fromSprite.h}
            style={at(-Math.round(eR * 0.9) + eR + 1 - Math.round(fromSprite.w / 2), cy + 26 - Math.round(fromSprite.h / 2))}
          />
        ) : (
          <img
            className="flight__planet flight__earth"
            src={destinationArt(fromStop, eR)}
            alt=""
            width={eS}
            height={eS}
            style={at(-Math.round(eR * 0.9), cy + 26 - eR - 1)}
          />
        )}

        {next && (
          <>
            <span className="flight__beacon-light" style={at(bx - 3, BEACON_TOP + 7)} />
            <span ref={beaconRef} className="flight__beacon-label" style={at(beaconLeft, BEACON_TOP)}>
              {beaconLabel}
            </span>
          </>
        )}

        {engineOn && probeId === "pathfinder" && (
          <div
            className="flight__flame"
            style={at(px - 18 - FLAME.frameWidth * fl + shift, cy - 1 - (FLAME.frameHeight / 2) * fl, { width: FLAME.frameWidth * fl, height: FLAME.frameHeight * fl })}
          >
            <img src={FLAME.src} alt="" width={FLAME.frameWidth * FLAME.frames * fl} height={FLAME.frameHeight * fl} />
          </div>
        )}

        {ahead.map((x) => (
          <span key={x} className="flight__ahead" style={at(x, cy)} />
        ))}
        {trail.map(({ x, k }, i) => (
          <span
            key={x}
            className={trailLook ? `flight__trail flight__trail--${trailLook}${i % 2 ? " flight__trail--alt" : ""}` : "flight__trail"}
            style={at(x, cy - 1, { width: k > 0.7 ? 3 : 2, height: k > 0.7 ? 3 : 2, opacity: +(0.25 + 0.75 * k).toFixed(2) })}
          />
        ))}
        {/* E4b part 2c: a cosmetic trail's PixelLab strip (28 px wide) at 2×, just behind the engine. */}
        {trailLook && TRAIL_ART[trailLook] && !safe && (() => {
          const t = TRAIL_ART[trailLook];
          return (
            <img
              className={["flight__trail-art", engineOn && "flight__trail-art--on", t.flip && "flight__trail-art--flip"].filter(Boolean).join(" ")}
              src={`/sprites/trails/${t.file}.png`}
              alt=""
              width={t.w * 2}
              height={t.h * 2}
              style={at(px - 18 - FLAME.frameWidth * fl + shift - t.w * 2 + TRAIL_OVERLAP, cy - t.h)}
            />
          );
        })()}

        <div
          className={safe ? "flight__probe flight__probe--off" : "flight__probe"}
          style={at(px - 32 + shift, cy - probeHeight(probeId) / 2)}
        >
          <ProbeArt id={probeId} engine={!(safe || paused)} boost={boosting} bob={!(safe || paused)} />
        </div>
        {boosting && !reduceMotion && (
          <span key={boost.n} className="flight__pop" style={at(px + 12, cy - 44)}>
            +{boost.km} km
          </span>
        )}

        <div className="flight__head">
          <span className="flight__id">
            {wide && <span className="flight__view">FLIGHT VIEW ·</span>}
            {probeTag}
            <span className="flight__pct">{pct}</span>
          </span>
          <span className="flight__speed">
            <span className="flight__chev" style={{ opacity: boosting ? 1 : 0.35 }}>
              ›››
            </span>
            {speed}
            {wide && (
              <>
                <span className="flight__eta-label">ETA</span>{" "}
                {arrivalAt === null ? (
                  "On hold"
                ) : (
                  <>
                    <span className="flight__eta-long">{longDate(arrivalAt)}</span>
                    <span className="flight__eta-short">{arriveDate(arrivalAt)}</span>
                  </>
                )}
              </>
            )}
          </span>
        </div>

        {safe ? (
          <div className="flight__chip flight__chip--safe">
            SAFE MODE · ENGINE OFF<span>Drifting. Ping to wake the probe.</span>
          </div>
        ) : burn ? (
          <div className="flight__chip flight__chip--burn">
            LANDING BURN <span className="flight__chip-num">{hms(burn.leftS)}</span> · {Math.floor(Math.min(1, burn.share) * 100)}%
          </div>
        ) : orbit ? (
          <div className="flight__chip flight__chip--idle">
            IN {destName.toUpperCase()} ORBIT<span>The crew is voting on where next.</span>
          </div>
        ) : urgent ? (
          <div className="flight__chip flight__chip--low">
            SIGNAL <span className="flight__chip-num">{hms(signalLeftS)}</span> · PING NOW
          </div>
        ) : paused ? (
          <div className="flight__chip flight__chip--idle">
            {frozen ? (
              <>
                PAUSED<span>For maintenance. Back soon.</span>
              </>
            ) : (
              <>
                PROBE IDLE<span>Tap THRUST to wake it.</span>
              </>
            )}
          </div>
        ) : null}

        <div className="flight__info">
          <span>
            <span className="flight__info-num">{int(online)}</span> crew pushing
          </span>
          <span>
            {destName} looks <span className="flight__info-num flight__info-num--orange">{(mR / mR0).toFixed(1)}×</span> bigger than at launch
          </span>
        </div>

        <div ref={stripRef} className="flight__strip">
          <div className="flight__route">
            <span className="flight__origin" />
            <span className="flight__rest" style={at(xp, 13, { width: Math.max(0, xm - xp) })} />
            <span className="flight__done" style={at(0, 12, { width: xp })} />
            {milestones
              .filter((m) => m.km / routeKm >= TICK_MIN_SHARE)
              .map((m) => (
                <span
                  key={m.n}
                  className={
                    m.km <= distanceKm ? "flight__tick flight__tick--passed" : m === next ? "flight__tick flight__tick--next" : "flight__tick"
                  }
                  style={at(Math.round((m.km / routeKm) * xm) - 1, 7)}
                />
              ))}
            <img className="flight__mini" src={miniProbeArt()} alt="" width={24} height={10} style={at(xp - 12, 9)} />
            <span className="flight__mars-dot" style={at(xm - 5, 9)} />
            {fork ? (
              <>
                <span className="flight__dash" style={at(xm + 5, 13, { width: xk - xm - 5 })} />
                <span className="flight__fork" style={at(xk, 2)} />
                <span className="flight__dash" style={at(xk, 2, { width: xf - xk })} />
                <span className="flight__dash" style={at(xk, 24, { width: xf - xk })} />
                {beyond.map((id, i) => (
                  <span key={id} className="flight__branch" style={at(xf, i === 0 ? -1 : 21)}>
                    <img src={destinationArt(id, 3)} alt="" width={8} height={8} />
                    {stopName(id)}
                  </span>
                ))}
              </>
            ) : beyond[0] ? (
              <>
                <span className="flight__dash" style={at(xm + 5, 13, { width: xf - xm - 5 })} />
                <span className="flight__branch" style={at(xf, 10)}>
                  <img src={destinationArt(beyond[0], 3)} alt="" width={8} height={8} />
                  {stopName(beyond[0])}
                </span>
              </>
            ) : null}
          </div>
          <span className="flight__strip-label">{fromName.toUpperCase()}</span>
          {/* Prompt 185: at 13px "CREW VOTE AT MARS" ran into the fork's names, which already say it (so does the
              view's label for screen readers). */}
          {!fork && <span className="flight__strip-label flight__strip-label--vote">{`ON TO ${destName.toUpperCase()}`}</span>}
        </div>
      </div>

      {!wide && foot && (
        <div className="flightview__foot">
          <div>
            <div className="flightview__foot-label">Travelled</div>
            <div className="num">
              {units.dist(distanceKm)}
            </div>
          </div>
          <UnitToggle className="flightview__units" />
          {next && (
            <div className="flightview__foot-next">
              <div className="flightview__foot-label">Next · {next.name}</div>
              <div className="num">
                {units.millions(toNextKm)}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
