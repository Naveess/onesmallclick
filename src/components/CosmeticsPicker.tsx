import { useState } from "react";
import { COSMETICS, DEFAULTS, PAINTS, SLOTS, WIRED, type Cosmetic, type CosmeticSlot } from "../../shared/cosmetics";
import { stopName } from "../../shared/campaign";
import { pickCosmetic, useCosmetics } from "../game/cosmetics";
import { ProbeArt } from "./ProbeArt";
import { Sky } from "./Sky";
import "./CosmeticsPicker.css";

// E4b part 2c: the profile's cosmetics (the design's 1j, "COSMETICS · TAP TO SWITCH"): each slot's default, the ones
// you've unlocked, and the ones still to come, locked, with where they come from. Tap one to put it on.

const LABELS: Record<CosmeticSlot, string> = { sky: "SKIES", trail: "THRUST TRAILS", paint: "PROBE PAINT" };

/** A small picture of one cosmetic (null = the slot's default). */
export function CosmeticPreview({ slot, id, probeId }: { slot: CosmeticSlot; id: string | null; probeId: string }) {
  if (slot === "sky") {
    return (
      <span className="cos__prev cos__prev--sky">
        <Sky look={id} />
      </span>
    );
  }
  if (slot === "trail") {
    return (
      <span className="cos__prev cos__prev--space">
        {id && WIRED.has(id) ? (
          <img src={`/sprites/trails/${id}.png`} alt="" width={56} height={26} />
        ) : (
          <span className="cos__dots" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={i > 2 ? "cos__dot cos__dot--big" : "cos__dot"} />
            ))}
          </span>
        )}
      </span>
    );
  }
  return (
    <span className="cos__prev cos__prev--space">
      {id === null || PAINTS[id] ? (
        <ProbeArt id={probeId} engine={false} bob={false} paint={id} />
      ) : (
        <span className="cos__unknown">?</span>
      )}
    </span>
  );
}

function where(c: Cosmetic): string {
  if (c.stop) return `ARRIVE AT ${stopName(c.stop).toUpperCase()}`;
  return c.crew ? `BRING ${c.crew} CREW` : "THE CREW'S FIRST GOLD";
}

export function CosmeticsPicker({ probeId }: { probeId: string }) {
  const { owned, inUse, loaded } = useCosmetics();
  const [failed, setFailed] = useState(false);
  const have = new Set(owned);

  const pick = (slot: CosmeticSlot, id: string | null) => {
    setFailed(false);
    void pickCosmetic(slot, id).then((ok) => setFailed(!ok));
  };

  return (
    <div className="cos">
      {SLOTS.map((slot) => {
        // Unlocked ones the game can draw, then the next few still locked (the paint slot's Gold foil among them).
        const mine = COSMETICS.filter((c) => c.slot === slot && have.has(c.id) && WIRED.has(c.id));
        const locked = COSMETICS.filter((c) => c.slot === slot && !have.has(c.id) && (WIRED.has(c.id) || c.stop === null)).slice(0, 2);
        return (
          <div key={slot} className="cos__group" role="group" aria-label={LABELS[slot]}>
            <p className="cos__label">{LABELS[slot]}</p>
            <div className="cos__grid">
              {[null, ...mine.map((c) => c.id)].map((id) => {
                const on = (inUse[slot] ?? null) === id;
                const name = id === null ? DEFAULTS[slot].name : COSMETICS.find((c) => c.id === id)!.name;
                return (
                  <button
                    key={id ?? "default"}
                    type="button"
                    className={on ? "cos__item cos__item--on" : "cos__item"}
                    aria-pressed={on}
                    onClick={() => !on && pick(slot, id)}
                  >
                    <CosmeticPreview slot={slot} id={id} probeId={probeId} />
                    <span className="cos__name">{name}</span>
                    <span className="cos__state">{on ? "IN USE ✓" : "TAP TO USE"}</span>
                  </button>
                );
              })}
              {locked.map((c) => (
                <div key={c.id} className="cos__item cos__item--locked">
                  <span className="cos__locked-art">
                    <CosmeticPreview slot={slot} id={c.id} probeId={probeId} />
                  </span>
                  <span className="cos__name">{c.name}</span>
                  <span className="cos__state">{where(c)}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {failed && <p className="cos__note">That didn't save. Check your connection and try again.</p>}
      {!loaded && owned.length === 0 && <p className="cos__note">Checking what you've unlocked…</p>}
    </div>
  );
}
