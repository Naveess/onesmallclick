import { useEffect, useRef, useState } from "react";
import { GameShell } from "../components/GameShell";
import { ProbeArt } from "../components/ProbeArt";
import { buyLabel, FleetShip, FleetSprite } from "../components/Shop";
import { Window } from "../components/Window";
import { int } from "../game/format";
import { autoKmS, tapKm, type UpgradeKey } from "../../shared/upgrades";
import { PATCH_BONUS, PATCHES_PER_SHIFT, PRESTIGE_AT_KM } from "../../shared/upgrades";
import { creditsFor, offlineCapMs } from "../../shared/tech";
import { OFFLINE_CAP_MS } from "../../shared/upgrades";
import { sfx } from "../game/sound";
import { stopSprite, type StopSprite } from "../game/stopSprites";
import { buyUpgrade, handOver, useGame, type GameView } from "../game/store";
import { useUnits } from "../game/units";
import { STILLS } from "../sprites";
import { useDocumentTitle } from "./useDocumentTitle";
import "./UpgradesPage.css";

// /upgrades: the hangar (prompts 388-389, mock-up A), in place of the old pop-up sheet (1c). Your gear stands on the
// hangar floor, each upgrade is a card that says what the next one does and how far off it is, and handing over the
// shift shows its mission patches. Prices and effects are shared/upgrades.ts; the server checks every purchase.

type Item = GameView["upgrades"][number];

/** How long "Tap again" waits for the second tap. */
const CONFIRM_MS = 5_000;
/** The little hop a piece of gear makes when you buy one (UpgradesPage.css `hangar-hop`). */
const HOP_MS = 600;
/** Earned patches drawn one by one; past this, "+N more". */
const PATCHES_SHOWN = 6;

/** A price or a tap count that fits its card: 48,687 as it is, 2,345,678 as "2.35M" (the label reads it out in full). */
function short(n: number): string {
  if (n < 1_000_000) return int(n);
  const [by, unit] = n < 1e9 ? [1e6, "M"] : n < 1e12 ? [1e9, "B"] : [1e12, "T"];
  const v = Math.ceil((n / by) * 100) / 100; // up, so a price never looks a little cheaper than it is
  return `${v < 100 ? v.toFixed(2) : int(v)}${unit}`;
}

/** The planet through the bay door, at a whole-number scale. */
function planet(stop: string, wide: boolean): StopSprite | null {
  if (stop === "mars") return { src: "/sprites/mars-32.png", w: wide ? 96 : 64, h: wide ? 96 : 64 };
  const s = stopSprite(stop);
  if (!s) return null;
  const box = wide ? 128 : 96;
  const k = Math.max(1, Math.floor(Math.min(box / s.w, box / s.h)));
  return { src: s.src, w: s.w * k, h: s.h * k };
}

/** The scene: the probe and where it's going through the bay door, and everything you own on the floor. */
function Hangar({ view, stop, credits, wide }: { view: GameView; stop: string; credits: number; wide: boolean }) {
  const scale = wide ? 3 : 2;
  const world = planet(stop, wide);
  const owned = view.upgrades.filter((u) => u.level > 0);
  // A piece hops when its level goes up while you're here (not when the page opens).
  const before = useRef<Record<string, number> | null>(null);
  const [hop, setHop] = useState<UpgradeKey | null>(null);
  const levels = view.upgrades.map((u) => u.level).join();
  useEffect(() => {
    const was = before.current;
    before.current = Object.fromEntries(view.upgrades.map((u) => [u.def.key, u.level]));
    const up = was && view.upgrades.find((u) => u.level > was[u.def.key]);
    if (!up) return;
    setHop(up.def.key);
    const t = window.setTimeout(() => setHop(null), HOP_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels]);

  return (
    <div className="hangar">
      <div className="hangar__scene" aria-hidden="true">
        {world && <img className="hangar__world" src={world.src} alt="" width={world.w} height={world.h} />}
        <span className="hangar__probe">
          <ProbeArt id={view.probeId} scale={scale} />
        </span>
        <div className="hangar__floor">
          {owned.map((u, i) => (
            <span key={u.def.key} className={`hangar__gear${hop === u.def.key ? " is-new" : ""}`}>
              <FleetShip k={u.def.key} delay={`${(i * 0.23).toFixed(2)}s`} scale={scale} />
              <span className="hangar__count num">{u.level}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="hangar__head">
        <h1>Upgrades</h1>
        <p className="hangar__credits">
          <span className="num">{int(credits)}</span> credits
        </p>
      </div>
    </div>
  );
}

interface CardProps {
  u: Item;
  /** "27 km" and "31 km": what you have, and what you'd have with one more. */
  from: string;
  to: string;
  credits: number;
  /** Credits one tap earns, for "45 taps to go". */
  perTap: number;
  ready: boolean;
  buying: string | null;
}

function Card({ u, from, to, credits, perTap, ready, buying }: CardProps) {
  const can = u.affordable && ready && buying === null;
  const taps = Math.ceil(Math.max(0, u.cost - credits) / perTap);
  return (
    <li className={`gear${u.affordable ? " is-lit" : ""}`}>
      <span className="gear__well" aria-hidden="true">
        <FleetSprite k={u.def.key} scale={2} />
        {u.level > 0 && <span className="gear__count num">{u.level}</span>}
      </span>
      <div className="gear__text">
        <h3>{u.def.name}</h3>
        <p className="gear__change">
          <span className="visually-hidden">Now </span>
          {from}
          <span className="gear__to">
            <span className="gear__arrow" aria-hidden="true" />
            <span className="visually-hidden">, with the next one </span>
            <strong>{to}</strong>
          </span>
        </p>
        {!u.affordable && (
          <span className="gear__bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (credits / u.cost) * 100)}%` }} />
          </span>
        )}
      </div>
      {/* One button in both states, so a keyboard keeps its place when a purchase makes the next one too dear. */}
      <button
        type="button"
        className="gear__buy"
        aria-disabled={!can}
        aria-busy={buying === u.def.key}
        aria-label={buyLabel(u, ready)}
        onClick={() => (can ? buyUpgrade(u.def.key) : !u.affordable && sfx("nope"))}
      >
        <span className="num">{short(u.cost)} cr</span>
        {!u.affordable && (
          <small>
            {short(taps)} {taps === 1 ? "tap" : "taps"} to go
          </small>
        )}
      </button>
    </li>
  );
}

/** "Hand over the shift": a fresh start for patches. The button only appears once it's unlocked. */
function HandOver({ patches, kmSinceShift, ready, live, buying }: { patches: number; kmSinceShift: number; ready: boolean; live: boolean; buying: string | null }) {
  const units = useUnits();
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = window.setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => window.clearTimeout(t);
  }, [confirming]);
  const pct = Math.min(100, Math.floor((kmSinceShift / PRESTIGE_AT_KM) * 100));
  const each = Math.round(PATCH_BONUS * 100);
  const drawn = Math.min(patches, PATCHES_SHOWN);
  const patch = (key: string, locked: boolean) => (
    <img key={key} className={locked ? "is-locked" : undefined} src={STILLS.missionPatch.src} alt="" width={48} height={48} loading="lazy" />
  );
  return (
    <Window as="section" tone="orange" className="shift" aria-labelledby="shift-label">
      <h2 id="shift-label">Hand over the shift</h2>
      <p>
        Reset your upgrades and credits to earn {PATCHES_PER_SHIFT} mission patches. Each one makes you {each}% stronger, for good.
      </p>
      <div className="shift__patches" aria-hidden="true">
        {Array.from({ length: drawn }, (_, i) => patch(`p${i}`, false))}
        {patches > drawn && <span className="num">+{int(patches - drawn)}</span>}
        <span className="shift__next">{Array.from({ length: PATCHES_PER_SHIFT }, (_, i) => patch(`n${i}`, true))}</span>
      </div>
      <p className="shift__have">
        {patches > 0 ? `You have ${int(patches)} ${patches === 1 ? "patch" : "patches"}: +${int(patches * each)}% already` : "Your first three are waiting"}
      </p>
      <div className="shift__bar" role="progressbar" aria-label="Progress to your next handover" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="shift__km">
        <span>
          <strong className="num">{units.num(kmSinceShift)}</strong> of {units.dist(PRESTIGE_AT_KM)}
        </span>
        <strong className="num">{pct}%</strong>
      </p>
      {ready && (
        <button
          type="button"
          className="shift__go"
          disabled={!live || buying !== null}
          aria-busy={buying === "prestige"}
          onClick={() => {
            setConfirming(!confirming);
            if (confirming) handOver();
          }}
        >
          {confirming ? `Tap again: reset for ${PATCHES_PER_SHIFT} patches` : "Hand over the shift"}
        </button>
      )}
    </Window>
  );
}

export function UpgradesPage() {
  useDocumentTitle("Upgrades · OneSmallClick");
  const { player, probe, view, connection } = useGame();
  const units = useUnits();
  const live = connection === "live";
  const { levels, patches, credits, buying } = player;
  const perTap = creditsFor(view.tapKm, true, probe.tech);
  const awayH = offlineCapMs(OFFLINE_CAP_MS, probe.tech) / 3_600_000;
  const awayText = Number.isInteger(awayH) ? `${awayH} hours` : `${Math.floor(awayH)} h ${Math.round((awayH % 1) * 60)} min`;
  const cards = (group: "auto" | "tap") => (
    <ul className="upg__cards">
      {view.upgrades
        .filter((u) => u.def.group === group)
        .map((u) => {
          const next = { ...levels, [u.def.key]: u.level + 1 };
          const [from, to] =
            group === "auto"
              ? [units.speed(view.autoKmS).split(" ")[0], units.speed(autoKmS(next, patches))] // "1.46" → "1.48 km/s"
              : [units.fine(view.tapKm), units.fine(tapKm(next, patches))];
          return <Card key={u.def.key} u={u} from={from} to={to} credits={credits} perTap={perTap} ready={live} buying={buying} />;
        })}
    </ul>
  );

  return (
    <GameShell tab="upgrades">
      {({ wide }) => (
        <main className={`upg${wide ? " upg--wide" : ""}`}>
          <div className="upg__side">
            <Hangar view={view} stop={probe.stop} credits={credits} wide={wide} />
            {wide && <HandOver patches={patches} kmSinceShift={player.kmSinceShift} ready={view.prestigeReady} live={live} buying={buying} />}
          </div>
          <Window as="section" className="upg__list" aria-label="Upgrades to buy">
            <div className="upg__group">
              <h2>Pushes by itself</h2>
              <span className="num">{units.speed(view.autoKmS)}</span>
              <p>Even while you're away, for up to {awayText}</p>
            </div>
            {cards("auto")}
            <div className="upg__group">
              <h2>Every tap</h2>
              <span className="num">{units.fine(view.tapKm)}</span>
            </div>
            {cards("tap")}
            {!live && <p className="upg__note">Reconnecting to the probe. Purchases need the line back.</p>}
          </Window>
          {!wide && <HandOver patches={patches} kmSinceShift={player.kmSinceShift} ready={view.prestigeReady} live={live} buying={buying} />}
        </main>
      )}
    </GameShell>
  );
}
