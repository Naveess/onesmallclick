import { BurnBar, type BurnView } from "../components/LandingBurn";
import { LocalTime } from "../components/LocalTime";
import { ago, later } from "../components/SafeMode";
import { hms, int, longDate } from "../game/format";
import { useUnits } from "../game/units";

// What Liftoff says in place of the big distance when something else matters more: safe mode, and the landing burn.

export interface SafeInfo {
  quietS: number;
  /** Null while the date is on hold. */
  arrivalAt: number | null;
  arrivalBeforeAt: number | null;
  setbackMs: number;
}

export function SafeWords({ quietS, arrivalAt, arrivalBeforeAt, setbackMs }: SafeInfo) {
  return (
    <section className="lift-say" aria-labelledby="safe-lost-label">
      <h2 id="safe-lost-label" className="lift-say__label">
        Signal lost {ago(quietS)}. We now arrive
      </h2>
      <p className="lift-say__big lift-say__big--date">{arrivalAt === null ? "On hold" : longDate(arrivalAt)}</p>
      {setbackMs > 0 && arrivalBeforeAt !== null && (
        <p className="lift-say__was">
          {/* A few hours can land on the same day: then only the hours say anything. */}
          {(arrivalAt === null || longDate(arrivalBeforeAt) !== longDate(arrivalAt)) && <s>{longDate(arrivalBeforeAt)}</s>}
          <span className="lift-say__later">{later(setbackMs)}</span>
        </p>
      )}
    </section>
  );
}

export function BurnWords({ burn, online, destName, wide }: { burn: BurnView; online: number; destName: string; wide: boolean }) {
  const units = useUnits();
  return (
    <section className="lift-say" aria-labelledby="burn-label">
      <h2 id="burn-label" className="lift-say__label lift-say__label--hot">
        {burn.filled ? "Landing stuck · keep burning" : "Final hour · landing burn"}
      </h2>
      <p className="lift-say__big num" aria-label={`${Math.ceil(burn.leftS / 60)} minutes to landing on ${destName}`}>
        {hms(burn.leftS)}
      </p>
      <BurnBar burn={burn} />
      <p className="lift-say__row">
        <span>
          <span className="num">{units.num(burn.km)}</span> of {units.dist(burn.target)}
        </span>
        <span className="num">{Math.floor(Math.min(1, burn.share) * 100)}%</span>
      </p>
      {wide && (
        <>
          <p className="lift-say__row">
            <span>
              Lands at <LocalTime at={burn.landAt} />
            </span>
          </p>
          <p className="lift-say__row">
            <span>
              <span className="num">{int(online)}</span> here now · everyone's taps count double
            </span>
          </p>
        </>
      )}
    </section>
  );
}
