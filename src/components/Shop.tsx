// Phase H2 (docs/plan.md "H", decision 44): the shop dock (phone), the Shop panel and Your fleet (desktop).
// The same upgrades, prices and per-leg names as the Upgrades page (store.ts derive()); the server checks every buy.
import { sfx } from "../game/sound";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { buyUpgrade, type useGame } from "../game/store";
import { int, shortNum } from "../game/format";
import { useUnits } from "../game/units";
import { Link, navigate } from "../router";
import type { UpgradeKey } from "../game/rules";
import { Window } from "./Window";
import { DockLights } from "./ThrustFxViews";
import "./Shop.css";

type View = ReturnType<typeof useGame>["view"];
type Item = View["upgrades"][number];

/** The PixelLab fleet sprites (6 Dec round), shown at 1×. Generic shapes: each leg renames the upgrades (E2). */
const FLEET_ART: Record<UpgradeKey, { src: string; w: number; h: number }> = {
  cold: { src: "/sprites/fleet/cold.png", w: 26, h: 12 },
  ion: { src: "/sprites/fleet/ion.png", w: 26, h: 14 },
  sail: { src: "/sprites/fleet/sail.png", w: 21, h: 28 },
  hands: { src: "/sprites/fleet/hands.png", w: 24, h: 17 },
  chant: { src: "/sprites/fleet/chant.png", w: 22, h: 16 },
};

/** Hold this long on a dock chip to open the Upgrades page. */
const LONG_PRESS_MS = 500;

interface ShopProps {
  items: Item[];
  credits: number;
  /** Connected, and no buy already waiting for the server. */
  ready: boolean;
  /** The upgrade being bought, while the server answers. */
  buying: string | null;
}

export function FleetSprite({ k, scale = 1 }: { k: UpgradeKey; scale?: number }) {
  const a = FLEET_ART[k];
  return <img src={a.src} alt="" width={a.w * scale} height={a.h * scale} draggable={false} />;
}

/** Your fleet's 4-frame loops (PixelLab, prompt 324). Frame 0 is the still sprite; `dx` is how far the sheet starts
    left of it (the megaphone leans out by 1px). Shown in Your fleet and the hangar: the Shop and dock keep the stills. */
const FLEET_ANIM: Record<UpgradeKey, { w: number; dx: number }> = {
  cold: { w: 29, dx: 0 },
  ion: { w: 26, dx: 0 },
  sail: { w: 21, dx: 0 },
  hands: { w: 24, dx: 0 },
  chant: { w: 24, dx: -1 },
};

export function FleetShip({ k, delay, scale = 1 }: { k: UpgradeKey; delay: string; scale?: number }) {
  const a = FLEET_ART[k];
  const { w, dx } = FLEET_ANIM[k];
  const sheet = {
    width: w * scale,
    height: a.h * scale,
    left: dx * scale,
    backgroundSize: `${4 * w * scale}px ${a.h * scale}px`,
    backgroundImage: `url("/sprites/fleet/${k}-sheet.png")`,
    animationDelay: delay,
    "--fleet-end": `${-4 * w * scale}px`,
  } as CSSProperties;
  return (
    <span className="fleet__ship" style={{ width: a.w * scale, height: a.h * scale, animationDelay: delay }}>
      <span className="fleet__frames" style={sheet} />
    </span>
  );
}

export function buyLabel(u: Item, ready: boolean): string {
  const base = `Buy ${u.def.name}, level ${u.level + 1}, for ${int(u.cost)} credits. You own ${u.level}.`;
  if (!u.affordable) return `${base} Not enough credits yet.`;
  return ready ? base : `${base} Waiting for the connection.`;
}

/** Long-press for the dock's chips: opens the Upgrades page, and the tap that follows doesn't buy. */
function useLongPress(onLong: () => void) {
  const timer = useRef(0);
  const fired = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const clear = () => window.clearTimeout(timer.current);
  useEffect(() => clear, []);
  return {
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0) return;
        fired.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        clear();
        timer.current = window.setTimeout(() => {
          fired.current = true;
          onLong();
        }, LONG_PRESS_MS);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (Math.abs(e.clientX - start.current.x) + Math.abs(e.clientY - start.current.y) > 10) clear();
      },
      onPointerUp: clear,
      onPointerCancel: clear,
      onPointerLeave: clear,
      // Android's long-press menu and iOS's callout would get in the way.
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
    /** True (once) when the click that ends a long-press arrives. */
    consume: () => {
      const f = fired.current;
      fired.current = false;
      return f;
    },
  };
}

function DockChip({ u, ready, buying }: { u: Item; ready: boolean; buying: string | null }) {
  const press = useLongPress(() => navigate("/upgrades" + window.location.search));
  const can = u.affordable && ready && buying === null;
  return (
    <button
      type="button"
      className={`dock__chip${u.affordable ? " is-lit" : ""}`}
      aria-disabled={!can}
      aria-busy={buying === u.def.key}
      aria-label={buyLabel(u, ready)}
      {...press.handlers}
      onClick={() => {
        if (press.consume()) return;
        if (!can) {
          if (!u.affordable) sfx("nope"); // phase AU1
          return;
        }
        buyUpgrade(u.def.key);
      }}
    >
      <span className="dock__well">
        <FleetSprite k={u.def.key} />
      </span>
      <span className="dock__price num">{shortNum(u.cost)}</span>
      <span className="dock__owned num">{u.level}</span>
    </button>
  );
}

/** The phone's dock (3a): per tap, auto and credits on top, then the five upgrades as chips.
 * Fixed above the tab bar on screens 700px tall or more (prompt 201); in the page under THRUST on shorter ones. */
export function ShopDock({ items, credits, ready, buying, rates, heat, lights = true }: ShopProps & { rates: ReactNode; heat?: ReactNode; /** Off in Liftoff: the turbine's blades are the streak meter. */ lights?: boolean }) {
  // The toast moves up over a fixed dock (Shop.css).
  useEffect(() => {
    document.documentElement.classList.add("has-dock");
    return () => document.documentElement.classList.remove("has-dock");
  }, []);
  return (
    <section className="dock" aria-label="Shop">
      {/* Prompt 191: the box's border is THRUST's streak meter. */}
      {lights && <DockLights />}
      {/* Phase F1a: the engine-heat strip, only once today's full-value taps are used. */}
      {heat}
      <div className="dock__top">
        {rates}
        <Link href="/upgrades" className="dock__credits" aria-label={`${int(credits)} credits: open all upgrades`}>
          <span className="num">{int(credits)}</span> credits
        </Link>
      </div>
      <div className="dock__chips">
        {items.map((u) => (
          <DockChip key={u.def.key} u={u} ready={ready} buying={buying} />
        ))}
      </div>
    </section>
  );
}

/** The Shop (3b's column; on a phone, a panel in the scroll): a row per upgrade, lit with a blue edge when affordable. */
export function ShopPanel({ items, credits, ready, buying, wide }: ShopProps & { wide: boolean }) {
  return (
    <Window as="section" className={`shop${wide ? " shop--wide" : ""}`} aria-labelledby="shop-label">
      <div className="shop__head">
        <h2 id="shop-label" className="shop__title">
          Shop
        </h2>
        <span className="shop__credits num">{int(credits)} cr</span>
      </div>
      {items.map((u) => {
        const can = u.affordable && ready && buying === null;
        return (
          <button
            key={u.def.key}
            type="button"
            className={`shop__row${u.affordable ? " is-lit" : ""}`}
            aria-disabled={!can}
            aria-busy={buying === u.def.key}
            aria-label={buyLabel(u, ready)}
            onClick={() => (can ? buyUpgrade(u.def.key) : !u.affordable && sfx("nope"))}
          >
            <span className="shop__well">
              <FleetSprite k={u.def.key} />
            </span>
            <span className="shop__text">
              <span className="shop__name">{u.def.name}</span>
              <span className="shop__effect">{u.def.effect}</span>
              <span className="shop__price num">{int(u.cost)} cr</span>
            </span>
            <span className="shop__owned num">{u.level}</span>
          </button>
        );
      })}
      <Link href="/upgrades" className="shop__more">
        Hand over the shift and patches
      </Link>
    </Window>
  );
}

/** Your fleet (3b, desktop only): a strip per upgrade where every one you own flies along. */
export function FleetPanel({ items }: { items: Item[] }) {
  const units = useUnits();
  // Up to 14 per strip (3b), fewer when the strip is narrower: each ship takes about 32px, "+N more" about 80.
  const [max, setMax] = useState(14);
  const rows = useRef<HTMLUListElement>(null);
  const none = items.every((u) => u.level === 0);
  useEffect(() => {
    const el = rows.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const strip = Math.max(0, el.clientWidth - 170 - 24 - 80);
      setMax(Math.max(1, Math.min(14, Math.floor(strip / 32))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [none]);
  const total = (u: Item): string => {
    switch (u.def.key) {
      case "cold":
        return `+${units.speed(0.02 * u.level)}`;
      case "ion":
        return `+${units.speed(0.08 * u.level)}`;
      case "sail":
        return `+${units.speed(0.3 * u.level)}`;
      case "hands":
        return `+${units.fine(2 * u.level)} per click`;
      case "chant":
        return `+${25 * u.level}% click power`;
    }
  };
  return (
    <Window as="section" className="fleet" aria-labelledby="fleet-label">
      <div className="fleet__head">
        <h2 id="fleet-label" className="fleet__title">
          Your fleet
        </h2>
        <span className="fleet__sub">Everything you've bought, working for the crew</span>
      </div>
      {none ? (
        // Polish (prompt 299, wording approved): one line until the first purchase, not five "Nothing yet" rows.
        <div className="fleet__strip fleet__none">
          <p>Nothing yet. What you buy in the Shop shows up here, working for the crew.</p>
        </div>
      ) : (
      <ul className="fleet__rows" ref={rows}>
        {items.map((u, i) => {
          const shown = Math.min(u.level, max);
          return (
            <li key={u.def.key} className="fleet__row">
              <div className="fleet__label">
                <span className="fleet__name">
                  {u.def.name} <span className="num fleet__count">×{u.level}</span>
                </span>
                <span className="fleet__total">{u.level > 0 ? total(u) : "Nothing yet"}</span>
              </div>
              <div className="fleet__strip" style={{ animationDuration: `${30 - i * 4}s` }} aria-hidden="true">
                {u.level === 0 ? (
                  <span className="fleet__empty">None yet · buy one in the shop</span>
                ) : (
                  <div className="fleet__ships">
                    {Array.from({ length: shown }, (_, j) => (
                      <FleetShip key={j} k={u.def.key} delay={`${(j * 0.23).toFixed(2)}s`} />
                    ))}
                    {u.level > shown && <span className="fleet__more num">+{u.level - shown} more</span>}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      )}
    </Window>
  );
}
