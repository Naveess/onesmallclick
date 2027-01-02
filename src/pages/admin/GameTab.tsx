import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { GameStatesList } from "../../../shared/admin";
import type { AdminHome } from "../../../shared/adminHome";
import { BETA, BETA_ENDS_MS, LAUNCH_WIPE_PHRASE } from "../../../shared/beta";
import { BURN_TARGET_KM } from "../../../shared/burn";
import { stopName } from "../../../shared/campaign";
import { GOLD_DAYS, MEDAL_NAMES, SILVER_DAYS, medalFor } from "../../../shared/medals";
import { milestonesFor } from "../../../shared/milestones";
import { IDLE_PAUSE_MS, MAINTENANCE_MESSAGE, MAINTENANCE_MESSAGE_MAX, arrivalAt, crewSpeed, probeClock, type AdminState } from "../../../shared/mission";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { int } from "../../game/format";
import { adminCall } from "./api";
import { hoursMin, utc } from "./bits";
import { adminHref } from "./pages";

// The Game page (admin A, stage 5, prompt 400): the mission as it is on the left, what changes it in the middle (the
// flight, then today), and on the right maintenance mode, this browser's own tests and the danger zone, which is closed
// until it's opened. Every control that changes the mission for everyone says what it's about to do and asks once. The
// Worker takes a save state before each one (worker/gamesaves.ts), and the page links to it afterwards.

/** Typed out to reset the mission. Only this page asks for it; the launch wipe's phrase is checked by the Worker too. */
const RESET_PHRASE = "RESET THE MISSION";
const DAY_MS = 86_400_000;

type Act = (action: string, body?: object) => Promise<string>;

const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(/[,\s_]/g, "")));
const many = (n: number, one: string, more = `${one}s`) => `${int(n)} ${n === 1 ? one : more}`;
/** Rows written an hour since the probe started (storage is billed by rows written), from its counters. */
const perHour = (rows: number, state: AdminState) => int(Math.round(rows / Math.max(1 / 60, (Date.now() - state.rowsWritten.since) / 3_600_000)));

export function GameTab({ state, busy, act }: { state: AdminState; busy: boolean; act: Act }) {
  const p = state.probe;
  const inOrbit = p.arrivedAt !== null;
  const days = (state.serverNow - p.missionStartedAt) / DAY_MS;
  return (
    <div className="admin__cols admin__cols--game">
      <div className="admin__col">
        <Mission state={state} />
      </div>
      <div className="admin__col">
        <h2 className="adm__group">The flight</h2>
        <div className="admin__pairs">
          <Distance state={state} busy={busy} act={act} />
          <Control
            id="admin-clock"
            title="Clock"
            button="Move forward"
            busy={busy}
            fields={[{ name: "hours", label: "Hours to skip", start: "24", mode: "decimal" }]}
            check={({ hours }) =>
              hours > 0 && hours <= 8784
                ? `The game's clock jumps ahead ${hours} ${hours === 1 ? "hour" : "hours"}. The probe coasts through them, and the signal, the vote and the day move on too. It can't be set back, only undone from the save state.`
                : null
            }
            wrong="Between 0 and 8,784 hours."
            go={({ hours }) => act("clock", { hours })}
            undo="clock"
          >
            The probe coasts through the hours you skip. With nobody tapping and no auto-thrust here, it pauses after {IDLE_PAUSE_MS / 3_600_000} hours.
            {state.clockOffsetMs > 0 && <strong> Now {(state.clockOffsetMs / 3_600_000).toFixed(1)} h ahead of real time.</strong>}
          </Control>
          <Control
            id="admin-burn"
            title="Landing burn"
            button="Start the burn"
            busy={busy}
            off={!!p.burn || inOrbit}
            fields={[
              { name: "minutes", label: "Minutes to landing (1 to 60)", start: "60", mode: "decimal" },
              { name: "target", label: "Bar target, km", start: int(BURN_TARGET_KM) },
            ]}
            check={({ minutes, target }) =>
              minutes >= 1 && minutes <= 60 && target >= 1
                ? `The probe jumps to ${minutes === 1 ? "1 minute" : `${minutes} minutes`} from ${stopName(p.stop)} and the burn starts now. Everyone sees it, and it lands at about ${utc(state.serverNow + minutes * 60_000)}.`
                : null
            }
            wrong="1 to 60 minutes, and a target of 1 km or more."
            go={({ minutes, target }) => act("burn", { minutes, target })}
            undo="burn"
          >
            {p.burn
              ? `Burning now: ${int(p.burn.km)} of ${int(p.burn.target)} km, landing ${utc(p.burn.landAt)}.`
              : inOrbit
                ? "The probe has landed. The next leg starts after the vote."
                : "It starts by itself an hour from landing. This starts it now."}
          </Control>
          <Control
            id="admin-leg-start"
            title="Launch day"
            button="Set the launch"
            busy={busy}
            fields={[{ name: "days", label: "Days ago", start: days.toFixed(1), mode: "decimal" }]}
            check={({ days: d }) =>
              d >= 0 && d <= 400 ? `This leg will count as launched ${utc(state.serverNow - d * DAY_MS)}. Landing right now would earn ${MEDAL_NAMES[medalFor(d)]}.` : null
            }
            wrong="Between 0 and 400 days."
            go={({ days: d }) => act("leg-start", { days: d })}
            undo="leg-start"
          >
            For testing medals: Gold up to {GOLD_DAYS} days, Silver up to {SILVER_DAYS}, then Bronze.
          </Control>
        </div>
        <h2 className="adm__group">Today</h2>
        <div className="admin__pairs">
          <Control
            id="admin-signal"
            title="Signal"
            button="Set the timer"
            busy={busy}
            fields={[{ name: "seconds", label: "Seconds left", start: "70" }]}
            check={({ seconds }) =>
              seconds >= 0 && seconds <= 2_592_000
                ? seconds === 0
                  ? "The probe drops into safe mode now, for everyone, until somebody pings it."
                  : `The signal will run out in ${seconds < 3600 ? many(seconds, "second") : hoursMin(seconds * 1000)}.${p.safeSince !== null ? " It also ends safe mode, with no setback." : ""}`
                : null
            }
            wrong="Between 0 and 2,592,000 seconds (30 days)."
            go={({ seconds }) => act("signal", { seconds })}
            undo="signal"
          >
            70 shows the final-minute pulse ten seconds later. 0 is safe mode.
          </Control>
          <Control
            id="admin-goal"
            title="Crew goal"
            button="Set the target"
            busy={busy}
            fields={[{ name: "km", label: "Today's target, km", start: p.goal ? int(Math.round(p.goal.targetKm)) : "20,000" }]}
            check={({ km }) =>
              km >= 1
                ? `Today's target becomes ${int(km)} km.${p.goal && km <= p.goal.km ? " The crew is already past that, so everyone sees the goal reached." : ""}`
                : null
            }
            wrong="A number of km, 1 or more."
            go={({ km }) => act("goal", { km })}
            undo="goal"
          >
            {p.goal ? `${int(p.goal.km)} of ${int(p.goal.targetKm)} km today${p.goal.reachedAt ? `, reached ${utc(p.goal.reachedAt)}` : ""}.` : "Not set yet today."} Set by itself at 00:00,
            when the bonus is paid.
          </Control>
        </div>
        <Vote state={state} busy={busy} act={act} />
      </div>
      <div className="admin__col">
        <Maintenance state={state} busy={busy} act={act} />
        <MyBrowser busy={busy} act={act} />
        <Danger state={state} busy={busy} act={act} />
      </div>
    </div>
  );
}

// ---------- The mission as it is ----------

function Row({ what, children, small }: { what: string; children: ReactNode; small?: ReactNode }) {
  return (
    <div>
      <dt>{what}</dt>
      <dd className="num">
        {children}
        {small && <span className="adm__small">{small}</span>}
      </dd>
    </div>
  );
}

function Mission({ state }: { state: AdminState }) {
  const p = state.probe;
  const arrival = p.arrivedAt === null ? arrivalAt(p, p.distanceKm, state.serverNow) : null;
  const clockNow = p.maintenance ? p.maintenance.since : probeClock(p, state.serverNow);
  const signalLeft = Math.max(0, p.signalDeadline - clockNow);
  const raw = state.crewRawKmS + state.autoRawKmS;
  const days = (state.serverNow - p.missionStartedAt) / DAY_MS;
  const share = Math.min(100, (p.distanceKm / Math.max(1, p.routeKm)) * 100);
  const ahead = milestonesFor(p.stop, p.fromStop);
  const doing = p.maintenance ? "Frozen" : p.arrivedAt !== null ? "In orbit" : p.safeSince !== null ? "Safe mode" : p.burn ? "Landing burn" : p.pausedSince !== null ? "Paused" : "Flying";
  return (
    <Window as="section" className="admin__card adm__mission" aria-labelledby="admin-state">
      <div className="adm__head">
        <h2 id="admin-state" className="admin__h2">
          Mission {p.missionId} · {stopName(p.fromStop)} to {stopName(p.stop)}
        </h2>
        <p className="adm__small">{doing}</p>
      </div>
      <span className="adm__bar" role="img" aria-label={`${Math.floor(share)}% of the way`}>
        <i style={{ width: `${share}%` }} />
      </span>
      <dl className="adm__gauges">
        <Row what="Distance" small={`of ${int(p.routeKm)} km, ${Math.floor(share)}%`}>
          {int(p.distanceKm)} km
        </Row>
        <Row what="To go">{int(Math.ceil(Math.max(0, p.routeKm - p.distanceKm)))} km</Row>
        <Row what="Speed now" small={`${p.coastKmS} coasting + ${p.crewKmS.toFixed(2)} from the crew`}>
          {(p.coastKmS + p.crewKmS).toFixed(2)} km/s
        </Row>
        <Row what="Today's pace" small="over its last 24 hours of moving">
          {p.paceKmS.toFixed(2)} km/s
        </Row>
        <Row what="Arrives" small={arrival !== null ? `day ${Math.ceil((arrival - p.missionStartedAt) / DAY_MS)}, ${MEDAL_NAMES[medalFor((arrival - p.missionStartedAt) / DAY_MS)]}` : undefined}>
          {p.arrivedAt !== null ? `Landed ${utc(p.arrivedAt)}` : arrival === null ? "On hold" : utc(arrival)}
        </Row>
        <Row what="Launched" small={`${days.toFixed(1)} days ago`}>
          {utc(p.missionStartedAt)}
        </Row>
        <Row what="Milestones">
          {p.milestones.length} of {ahead.length}
        </Row>
      </dl>
      <h3 className="admin__h3">Signal and crew</h3>
      <dl className="adm__gauges">
        <Row what="Signal" small={p.safeSince !== null ? `since ${utc(p.safeSince)}, ${(state.setbackMs / 3_600_000).toFixed(1)} h of setback so far` : undefined}>
          {p.safeSince !== null ? "Safe mode" : `${hoursMin(signalLeft)} left`}
        </Row>
        <Row
          what="Idle pause"
          small={
            p.pausedSince !== null
              ? "one tap wakes it"
              : state.pausesAt === null
                ? p.arrivedAt !== null
                  ? undefined
                  : "someone's auto-thrust is connected"
                : `at ${utc(state.pausesAt)}, if nobody taps (last ${utc(state.lastActiveAt)})`
          }
        >
          {p.pausedSince !== null ? `Since ${utc(p.pausedSince)}` : state.pausesAt === null ? "Can't pause now" : `In ${hoursMin(Math.max(0, state.pausesAt - state.serverNow))}`}
        </Row>
        <Row what="Here now" small={`${many(p.idling, "player")} idling, ${many(state.sockets, "open screen")}`}>
          {int(p.online)}
        </Row>
        <Row what="Saved progress">{many(state.players, "player")}</Row>
        <Row what="Each crew km moves it" small="more for a small crew, less for a big one">
          {p.crewFactor.toFixed(2)} km
        </Row>
        <Row what="Crew push" small={`from ${raw.toFixed(2)}: taps ${state.crewRawKmS.toFixed(2)}, auto ${state.autoRawKmS.toFixed(2)}`}>
          {crewSpeed(raw).toFixed(2)} km/s
        </Row>
      </dl>
      <h3 className="admin__h3">The server</h3>
      <dl className="adm__gauges">
        <Row what="Game clock" small={state.clockOffsetMs > 0 ? `${(state.clockOffsetMs / 3_600_000).toFixed(1)} h ahead of real time` : undefined}>
          {utc(state.serverNow)}
        </Row>
        <Row what="Last saved">{state.lastSavedAt ? utc(state.lastSavedAt) : "Never"}</Row>
        <Row what="Last copied to the database">{state.lastD1FlushAt ? utc(state.lastD1FlushAt) : "Never"}</Row>
        <Row what="Rows written an hour" small="the probe, then the database">
          {perHour(state.rowsWritten.sqlite, state)} / {perHour(state.rowsWritten.d1, state)}
        </Row>
      </dl>
    </Window>
  );
}

// ---------- A control: fill it in, read what it will do, say yes ----------

interface Field {
  name: string;
  label: string;
  start: string;
  mode?: "numeric" | "decimal";
}

interface ControlProps {
  id: string;
  title: string;
  button: string;
  busy: boolean;
  /** It can't be used now (the text says why). */
  off?: boolean;
  fields: Field[];
  /** What it's about to do, or null when the numbers can't be used. */
  check: (v: Record<string, number>) => string | null;
  wrong: string;
  go: (v: Record<string, number>) => Promise<string>;
  /** The control's name in the save state taken before it. */
  undo: string;
  children: ReactNode;
}

function Control({ id, title, button, busy, off, fields, check, wrong, go, undo, children }: ControlProps) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.start])));
  const numbers = Object.fromEntries(fields.map((f) => [f.name, num(v[f.name])]));
  const ask = useAsk(() => go(numbers), undo);
  const will = check(numbers);
  return (
    <Window
      as="form"
      className="admin__card"
      aria-labelledby={id}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (will) ask.start();
        else ask.refuse(wrong);
      }}
    >
      <h3 id={id} className="admin__h2">
        {title}
      </h3>
      <p className="admin__note">{children}</p>
      {fields.map((f) => (
        <label key={f.name} className="admin__field">
          <span className="label">{f.label}</span>
          <input
            inputMode={f.mode ?? "numeric"}
            value={v[f.name]}
            onChange={(e) => {
              setV({ ...v, [f.name]: e.target.value });
              ask.cancel();
            }}
            disabled={off}
            required
          />
        </label>
      ))}
      <Ask ask={ask} will={will ?? wrong} yes={button} busy={busy}>
        <PixelButton type="submit" variant="outline" disabled={busy || off}>
          {button}
        </PixelButton>
      </Ask>
    </Window>
  );
}

type Step = { at: "idle" | "asking" } | { at: "done"; saved: number | null } | { at: "wrong"; text: string };

interface Asking {
  step: Step;
  start: () => void;
  cancel: () => void;
  refuse: (text: string) => void;
  yes: () => Promise<void>;
}

/** Asks once before a control runs, then says it's done, with the save state taken just before it. */
function useAsk(go: () => Promise<string>, undo: string): Asking {
  const [step, setStep] = useState<Step>({ at: "idle" });
  return {
    step,
    start: () => setStep({ at: "asking" }),
    cancel: () => setStep({ at: "idle" }),
    refuse: (text) => setStep({ at: "wrong", text }),
    yes: async () => {
      const began = Date.now();
      const wrong = await go();
      if (wrong) return setStep({ at: "wrong", text: wrong });
      const list = await adminCall<GameStatesList>("game-states").catch(() => null);
      // This browser's clock can be a little off the server's, so a minute's grace: the newest one is the right one.
      const saved = list?.game.find((s) => s.reason === `before ${undo}` && s.at > began - 60_000);
      setStep({ at: "done", saved: saved?.id ?? null });
    },
  };
}

function Ask({ ask, will, yes, busy, children }: { ask: Asking; will: string; yes: string; busy: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLDivElement>(null);
  const was = useRef(ask.step.at);
  const id = useId();
  useEffect(() => {
    if (ask.step.at === "asking") box.current?.focus();
    else if (was.current === "asking" && document.activeElement === document.body) button.current?.querySelector("button")?.focus();
    was.current = ask.step.at;
  }, [ask.step.at]);
  if (ask.step.at === "asking")
    return (
      <div className="adm__ask" ref={box} tabIndex={-1} role="group" aria-labelledby={id}>
        <p id={id}>{will}</p>
        <div className="admin__row">
          <PixelButton variant="orange" disabled={busy} onClick={() => void ask.yes()}>
            {busy ? "Working…" : `Yes, ${yes[0].toLowerCase()}${yes.slice(1)}`}
          </PixelButton>
          <PixelButton variant="outline" disabled={busy} onClick={ask.cancel}>
            Cancel
          </PixelButton>
        </div>
      </div>
    );
  return (
    <>
      <div ref={button} className="admin__row">
        {children}
      </div>
      {ask.step.at === "done" && (
        <p className="admin__note" role="status">
          Done.{" "}
          {ask.step.saved !== null && (
            <>
              A save state was taken first. <a href={adminHref("saves", String(ask.step.saved))}>Look at it, or go back to it</a>
            </>
          )}
        </p>
      )}
      {ask.step.at === "wrong" && (
        <p className="admin__error" role="alert">
          {ask.step.text}
        </p>
      )}
    </>
  );
}

function Distance({ state, busy, act }: { state: AdminState; busy: boolean; act: Act }) {
  const p = state.probe;
  const all = milestonesFor(p.stop, p.fromStop);
  return (
    <Control
      id="admin-distance"
      title="Distance"
      button="Set the distance"
      busy={busy}
      off={p.arrivedAt !== null}
      fields={[{ name: "km", label: "Km travelled", start: int(p.distanceKm) }]}
      check={({ km }) => {
        if (!(km >= 0)) return null;
        if (km >= p.routeKm) return `That's the whole way: the probe arrives at ${stopName(p.stop)} now, without a landing burn. The crew gets its medal and the next vote opens.`;
        const move = km - p.distanceKm;
        const reached = new Set(p.milestones.map((m) => m.n));
        const passed = all.filter((m) => m.km <= km && !reached.has(m.n)).length;
        return `The probe moves ${move < 0 ? "back" : "forward"} ${int(Math.abs(move))} km, to ${Math.floor((km / p.routeKm) * 100)}% of the way.${passed ? ` It passes ${many(passed, "milestone")}, and everyone sees ${passed === 1 ? "it" : "them"}.` : ""}`;
      }}
      wrong="A number of km, 0 or more."
      go={({ km }) => act("distance", { km })}
      undo="distance"
    >
      {p.arrivedAt !== null ? "The probe is in orbit. It moves again on the next leg." : `Moves the probe along the route. ${int(p.routeKm)} km is the whole way.`}
    </Control>
  );
}

function Vote({ state, busy, act }: { state: AdminState; busy: boolean; act: Act }) {
  const { vote } = state.probe;
  const total = vote.options.reduce((t, o) => t + o.votes, 0);
  const most = Math.max(0, ...vote.options.map((o) => o.votes));
  const ahead = vote.options.filter((o) => o.votes === most);
  const ask = useAsk(() => act("close-vote", {}), "close-vote");
  return (
    <Window as="section" className="admin__card" aria-labelledby="admin-vote">
      <div className="adm__head">
        <h3 id="admin-vote" className="admin__h2">
          Today's vote · round {vote.round}
        </h3>
        <p className="adm__small">
          {many(total, "vote")}, closes {utc(vote.closesAt)}
        </p>
      </div>
      <ul className="adm__plain adm__votes">
        {vote.options.map((o) => (
          <li key={o.id}>
            <span>{o.label}</span>
            <span className="adm__vote-n num">{int(o.votes)}</span>
            <span className="adm__bar" aria-hidden="true">
              <i style={{ width: `${total ? (o.votes / total) * 100 : 0}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <Ask
        ask={ask}
        yes="Close the vote now"
        busy={busy}
        will={`The vote closes now${ahead.length === 1 && total ? `, and "${ahead[0].label}" wins` : total ? " on a tie" : " with no votes"}. The result goes in the log, and a new round opens.`}
      >
        <PixelButton variant="outline" disabled={busy} onClick={ask.start}>
          Close the vote now
        </PixelButton>
      </Ask>
    </Window>
  );
}

// ---------- Maintenance mode ----------

function Maintenance({ state, busy, act }: { state: AdminState; busy: boolean; act: Act }) {
  const on = state.probe.maintenance;
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [said, setSaid] = useState<{ text: string; wrong?: boolean } | null>(null);
  return (
    <Window
      as="form"
      tone="orange"
      className="admin__card"
      aria-labelledby="admin-maint"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        const change = !!on && (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "message";
        setSaid(null);
        void act("maintenance", { on: !on || change, message, reason }).then((wrong) => {
          if (wrong) return setSaid({ text: wrong, wrong: true });
          setReason("");
          setSaid({ text: change ? "The banner says that now." : on ? "The game is running again." : "Frozen. Everyone sees the banner." });
        });
      }}
    >
      <h2 id="admin-maint" className="admin__h2">
        Maintenance: {on ? "ON, the game is frozen" : "off"}
      </h2>
      {on ? (
        <p className="admin__note">
          Since {utc(on.since)}. Everyone sees: "{on.message}" Unfreezing moves the signal, the vote and any landing burn later by however long it was frozen.
        </p>
      ) : (
        <p className="admin__note">
          Freezes the game for a fix: no taps, pings, votes, buying or signing in, and the clocks stop. A save state is taken first. It stays on through deploys and going back to a save
          state.
        </p>
      )}
      <label className="admin__field">
        <span className="label">Banner (blank: the usual one)</span>
        <input value={message} maxLength={MAINTENANCE_MESSAGE_MAX} placeholder={on?.message ?? MAINTENANCE_MESSAGE} onChange={(e) => setMessage(e.target.value)} />
      </label>
      <label className="admin__field">
        <span className="label">Why (for the log)</span>
        <input value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} />
      </label>
      <div className="admin__row">
        <PixelButton type="submit" variant={on ? undefined : "orange"} disabled={busy}>
          {on ? "Unfreeze the game" : "Freeze the game"}
        </PixelButton>
        {on && (
          <PixelButton type="submit" variant="outline" value="message" disabled={busy || !message.trim()}>
            Change the banner
          </PixelButton>
        )}
      </div>
      {said && (
        <p className={said.wrong ? "admin__error" : "admin__note"} role={said.wrong ? "alert" : "status"}>
          {said.text}
        </p>
      )}
    </Window>
  );
}

// ---------- This browser's own tests ----------

function MyBrowser({ busy, act }: { busy: boolean; act: Act }) {
  const [give, setGive] = useState("100,000");
  const [said, setSaid] = useState<{ text: string; wrong?: boolean } | null>(null);
  const after = (ok: string) => (wrong: string) => setSaid(wrong ? { text: wrong, wrong: true } : { text: ok });
  const comet = () =>
    adminCall<{ sent: boolean; blocked: boolean }>("comet-now", {}).then(
      (r) => setSaid({ text: r.sent ? "On its way, in your open game." : r.blocked ? "Not now: the game holds comets back at the moment (safe mode, a burn or maintenance)." : "Open the game in another tab first." }),
      (err: Error) => setSaid({ text: err.message, wrong: true }),
    );
  return (
    <Window
      as="form"
      className="admin__card"
      aria-labelledby="admin-give"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void act("give", { km: num(give) }).then(after(`You have ${int(num(give))} km more to spend.`));
      }}
    >
      <h2 id="admin-give" className="admin__h2">
        My browser only
      </h2>
      <p className="admin__note">For testing as a player. The shared probe doesn't move. 2,000,000 km unlocks handing over.</p>
      <label className="admin__field">
        <span className="label">Km to spend</span>
        <input inputMode="numeric" value={give} onChange={(e) => setGive(e.target.value)} required />
      </label>
      <div className="admin__row">
        <PixelButton type="submit" variant="outline" disabled={busy}>
          Give me km
        </PixelButton>
        <PixelButton variant="outline" disabled={busy} onClick={() => void act("clear-ping", {}).then(after("You can ping again today."))}>
          Ping again
        </PixelButton>
        <PixelButton variant="outline" disabled={busy} onClick={() => void act("clear-vote", {}).then(after("You can vote again in this round."))}>
          Vote again
        </PixelButton>
        <PixelButton variant="outline" disabled={busy} onClick={() => void comet()}>
          Send me a comet
        </PixelButton>
      </div>
      {said && (
        <p className={said.wrong ? "admin__error" : "admin__note"} role={said.wrong ? "alert" : "status"}>
          {said.text}
        </p>
      )}
    </Window>
  );
}

// ---------- The danger zone ----------

function Danger({ state, busy, act }: { state: AdminState; busy: boolean; act: Act }) {
  const next = state.probe.missionId + 1;
  const [backups, setBackups] = useState<AdminHome["backups"] | null>(null);
  const [backedUp, setBackedUp] = useState(false);
  const daysToLaunch = Math.ceil((BETA_ENDS_MS - Date.now()) / DAY_MS);
  return (
    <Window as="section" tone="orange" className="admin__card" aria-labelledby="admin-danger">
      <h2 id="admin-danger" className="admin__h2">
        Danger zone
      </h2>
      <p className="admin__note">Each one is closed until you open it, and asks you to type a phrase.</p>
      <Closed
        id="admin-reset"
        title="Reset the mission"
        about="A new mission from Earth. Players keep everything."
        phrase={RESET_PHRASE}
        button="Reset the mission"
        busy={busy}
        go={() => act("reset", {})}
        done={`Mission ${next} has started, at 0 km.`}
      >
        <p className="admin__note">
          Mission {state.probe.missionId} ends and mission {next} starts now: 0 km, the full route, a full signal, no milestones, a fresh vote and an empty mission log. Devices, pings, streaks,
          credits, upgrades and patches are all kept.
        </p>
      </Closed>
      <Closed
        id="admin-wipe"
        title="Launch wipe"
        about={`For launch day, ${BETA.launchLabel}. It can't be undone.`}
        phrase={LAUNCH_WIPE_PHRASE}
        button="Wipe and launch"
        busy={busy}
        ready={backedUp}
        onOpen={() => void adminCall<AdminHome>("home").then((h) => setBackups(h.backups), () => undefined)}
        go={() => act("launch-wipe", { confirm: LAUNCH_WIPE_PHRASE })}
        done="Wiped. The game has started fresh."
      >
        {daysToLaunch > 1 && <p className="admin__error">Launch day is still {daysToLaunch} days away.</p>}
        <p className="admin__note">
          <strong>Goes:</strong> credits, upgrades, patches, km and the leaderboards, pings and streaks, votes, the mission log, milestones, missions, stamps, medals, planet tech, every badge
          except Early Beta, recruits and share counts.
        </p>
        <p className="admin__note">
          <strong>Stays:</strong> accounts and their sign-ins, devices (names and countries), crew links and Early Beta badges.
        </p>
        <p className="admin__note">
          Everyone's open game reconnects to mission {next}, Earth to Mars.
          {backups && (
            <>
              {" "}
              The newest full backup is from {utc(Date.parse(backups.newest)).split(",")[0]} (<a href={backups.url} target="_blank" rel="noreferrer">Drive<span className="visually-hidden"> (opens in a new tab)</span></a>).
            </>
          )}
        </p>
        <label className="admin__check">
          <input type="checkbox" checked={backedUp} onChange={(e) => setBackedUp(e.target.checked)} />
          I've backed up the database just now
        </label>
      </Closed>
    </Window>
  );
}

interface ClosedProps {
  id: string;
  title: string;
  about: string;
  phrase: string;
  button: string;
  busy: boolean;
  /** Anything else that has to be true first. */
  ready?: boolean;
  onOpen?: () => void;
  go: () => Promise<string>;
  done: string;
  children: ReactNode;
}

function Closed({ id, title, about, phrase, button, busy, ready = true, onOpen, go, done, children }: ClosedProps) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [said, setSaid] = useState<{ text: string; wrong?: boolean } | null>(null);
  const toggle = () => {
    if (!open) {
      setSaid(null);
      onOpen?.();
    }
    setTyped("");
    setOpen(!open);
  };
  return (
    <div className="adm__closed">
      <div className="adm__closed-head">
        <div>
          <h3 id={id} className="adm__need">
            {title}
          </h3>
          <p className="admin__note">{about}</p>
        </div>
        <PixelButton variant={open ? "outline" : "orange"} aria-expanded={open} aria-describedby={id} onClick={toggle}>
          {open ? "Close" : "Open"}
        </PixelButton>
      </div>
      {open && (
        <form
          className="admin__fix adm__fix--left"
          aria-labelledby={id}
          onSubmit={(e) => {
            e.preventDefault();
            if (typed !== phrase || !ready) return;
            void go().then((wrong) => {
              setSaid(wrong ? { text: wrong, wrong: true } : { text: done });
              if (wrong) return;
              setTyped("");
              setOpen(false);
            });
          }}
        >
          {children}
          <label className="admin__field">
            <span className="label">
              Type <strong>{phrase}</strong>
            </span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
          </label>
          <PixelButton type="submit" variant="orange" disabled={busy || typed !== phrase || !ready}>
            {button}
          </PixelButton>
        </form>
      )}
      {said && (
        <p className={said.wrong ? "admin__error" : "admin__note"} role={said.wrong ? "alert" : "status"}>
          {said.text}
        </p>
      )}
    </div>
  );
}
