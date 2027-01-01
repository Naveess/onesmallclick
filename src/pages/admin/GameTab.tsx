import { useState, type FormEvent } from "react";
import { BETA, LAUNCH_WIPE_PHRASE } from "../../../shared/beta";
import { IDLE_PAUSE_MS, MAINTENANCE_MESSAGE, MAINTENANCE_MESSAGE_MAX, arrivalAt, crewSpeed, probeClock, type AdminState } from "../../../shared/mission";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { int } from "../../game/format";

// The Game page: the controls for the shared probe (in AdminPage.tsx until prompt 392). The mission on the left, what
// changes it in the middle, and on the right maintenance mode, this browser's own test, the reset and the launch wipe.

const when = (ms: number) => (ms ? new Date(ms).toISOString().replace("T", " ").slice(0, 19) + " UTC" : "never");
/** Rows written an hour since the probe started (storage is billed by rows written), from its counters. */
const perHour = (rows: number, state: AdminState) => {
  const hours = Math.max(1 / 60, (Date.now() - state.rowsWritten.since) / 3_600_000);
  return Math.round(rows / hours).toLocaleString("en-GB");
};

export function GameTab({ state, busy, run }: { state: AdminState; busy: boolean; run: (action: string, body?: object) => Promise<boolean> }) {
  const [km, setKm] = useState("");
  const [hours, setHours] = useState("24");
  const [legDays, setLegDays] = useState("24");
  const [burnMinutes, setBurnMinutes] = useState("60");
  const [wipeText, setWipeText] = useState("");
  const [burnTarget, setBurnTarget] = useState("2000000");
  const [seconds, setSeconds] = useState("70");
  const [give, setGive] = useState("100000");
  const [goalKm, setGoalKm] = useState("20000");
  const [maintMessage, setMaintMessage] = useState("");
  const [maintReason, setMaintReason] = useState("");

  const p = state.probe;
  const speed = p.coastKmS + p.crewKmS;
  const arrival = arrivalAt(p, p.distanceKm, state.serverNow);
  const signalLeftS = Math.max(0, (p.signalDeadline - probeClock(p, state.serverNow)) / 1000);
  const raw = state.crewRawKmS + state.autoRawKmS;
  const hm = (ms: number) => `${Math.floor(ms / 3_600_000)} h ${Math.floor((ms % 3_600_000) / 60_000)} min`;

  return (
    <div className="admin__cols admin__cols--game">
      <div className="admin__col">
        <Window as="section" className="admin__card" aria-labelledby="admin-state">
          <h2 id="admin-state" className="admin__h2">
            Mission {p.missionId} · {p.destination}
          </h2>
          <dl className="admin__stats">
            <div>
              <dt>Distance</dt>
              <dd className="num">
                {int(p.distanceKm)} / {int(p.routeKm)} km
              </dd>
            </div>
            <div>
              <dt>Speed now</dt>
              <dd className="num">
                {p.coastKmS} coasting + {p.crewKmS.toFixed(2)} crew = {speed.toFixed(2)} km/s
              </dd>
            </div>
            <div>
              <dt>Today's pace</dt>
              <dd className="num">{p.paceKmS.toFixed(2)} km/s (last 24 h of moving; the arrival date uses it)</dd>
            </div>
            <div>
              <dt>Arrival</dt>
              <dd className="num">{arrival === null ? "on hold (paused)" : when(arrival)}</dd>
            </div>
            <div>
              <dt>Idle pause</dt>
              <dd className="num">
                {p.pausedSince !== null
                  ? `PAUSED since ${when(p.pausedSince)}: one tap wakes it`
                  : state.pausesAt === null
                    ? "can't pause: auto-thrust is connected"
                    : `pauses ${when(state.pausesAt)} unless someone taps (last activity ${when(state.lastActiveAt)}, ${hm(
                        Math.max(0, state.pausesAt - state.serverNow),
                      )} left of ${IDLE_PAUSE_MS / 3_600_000} h)`}
              </dd>
            </div>
            <div>
              <dt>Signal</dt>
              <dd className="num">
                {p.safeSince !== null
                  ? `SAFE MODE since ${when(p.safeSince)} · setback so far ${(state.setbackMs / 3_600_000).toFixed(1)} h`
                  : `${Math.floor(signalLeftS / 3600)} h ${Math.floor((signalLeftS % 3600) / 60)} min ${Math.floor(signalLeftS % 60)} s left`}
              </dd>
            </div>
            <div>
              <dt>Crew push (self-balancing)</dt>
              <dd className="num">
                raw {raw.toFixed(2)} km/s (last hour's taps and catch-ups {state.crewRawKmS.toFixed(2)} + auto{" "}
                {state.autoRawKmS.toFixed(2)}) → moves the probe {crewSpeed(raw).toFixed(2)} km/s · each crew km moves it{" "}
                {p.crewFactor.toFixed(2)} km
              </dd>
            </div>
            <div>
              <dt>Devices here</dt>
              <dd className="num">
                {p.online} ({state.sockets} sockets) · {p.idling} idling · {state.players} with progress
              </dd>
            </div>
            <div>
              <dt>Server clock</dt>
              <dd className="num">
                {when(state.serverNow)}
                {state.clockOffsetMs > 0 && ` (+${(state.clockOffsetMs / 3_600_000).toFixed(1)} h)`}
              </dd>
            </div>
            <div>
              <dt>Mission started</dt>
              <dd className="num">{when(p.missionStartedAt)}</dd>
            </div>
            <div>
              <dt>Last saved / D1 flush</dt>
              <dd className="num">
                {when(state.lastSavedAt)} / {when(state.lastD1FlushAt)}
              </dd>
            </div>
            <div>
              <dt>Rows written an hour (probe / D1)</dt>
              <dd className="num">
                {perHour(state.rowsWritten.sqlite, state)} / {perHour(state.rowsWritten.d1, state)}
              </dd>
            </div>
          </dl>
          <div className="admin__row">
            <PixelButton variant="outline" onClick={() => void run("state")} disabled={busy}>
              Refresh
            </PixelButton>
          </div>
        </Window>
        <Window as="section" className="admin__card" aria-labelledby="admin-vote">
          <h2 id="admin-vote" className="admin__h2">
            Today's vote · round {p.vote.round}
          </h2>
          <ul className="admin__note">
            {p.vote.options.map((o) => (
              <li key={o.id}>
                {o.votes} · {o.label}
              </li>
            ))}
          </ul>
          <p className="admin__note">
            Closes {when(p.vote.closesAt)}. Closing now applies the winner's effect to the route, writes the result
            to the log and opens a new round.
          </p>
          <div className="admin__row">
            <PixelButton disabled={busy} onClick={() => void run("close-vote", {})}>
              Close today's vote now
            </PixelButton>
            <PixelButton variant="outline" disabled={busy} onClick={() => void run("clear-vote", {})}>
              Let this browser vote again
            </PixelButton>
          </div>
        </Window>
      </div>
      <div className="admin__col admin__pairs">
        <Window
          as="form"
          className="admin__card"
          aria-labelledby="admin-distance"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void run("distance", { km: Number(km.replace(/[,\s_]/g, "")) });
          }}
        >
          <h2 id="admin-distance" className="admin__h2">
            Set the distance
          </h2>
          <label className="admin__field">
            <span className="label">Km travelled</span>
            <input inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} placeholder="240000000" required />
          </label>
          <PixelButton type="submit" disabled={busy}>
            Set distance
          </PixelButton>
        </Window>
        <Window
          as="form"
          className="admin__card"
          aria-labelledby="admin-clock"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void run("clock", { hours: Number(hours) });
          }}
        >
          <h2 id="admin-clock" className="admin__h2">
            Move the clock forward
          </h2>
          <p className="admin__note">
            The probe coasts through the hours you skip. With no tap and no connected auto-thrust (close the game
            tabs, or have no auto-thrust) for 8 hours, it pauses part-way. Reset the mission to undo.
          </p>
          <label className="admin__field">
            <span className="label">Hours</span>
            <input inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} required />
          </label>
          <PixelButton type="submit" disabled={busy}>
            Move forward
          </PixelButton>
        </Window>
        <Window
          as="form"
          className="admin__card"
          aria-labelledby="admin-burn"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void run("burn", { minutes: Number(burnMinutes), target: Number(burnTarget) });
          }}
        >
          <h2 id="admin-burn" className="admin__h2">
            Start the landing burn now
          </h2>
          <p className="admin__note">
            {state.probe.burn
              ? `Burning: ${int(state.probe.burn.km)} of ${int(state.probe.burn.target)} km, landing ${when(state.probe.burn.landAt)}.`
              : "E4b part 2b. Moves the probe to this many minutes from arrival at today's pace and starts the burn (it starts by itself an hour out). On live this changes the real probe: everyone sees it and the leg lands."}
          </p>
          <label className="admin__field">
            <span className="label">Minutes to landing (1–60)</span>
            <input inputMode="decimal" value={burnMinutes} onChange={(e) => setBurnMinutes(e.target.value)} required />
          </label>
          <label className="admin__field">
            <span className="label">Bar target, km</span>
            <input inputMode="numeric" value={burnTarget} onChange={(e) => setBurnTarget(e.target.value)} required />
          </label>
          <PixelButton type="submit" disabled={busy || !!state.probe.burn || state.probe.arrivedAt !== null}>
            Start the burn
          </PixelButton>
        </Window>
        <Window
          as="form"
          className="admin__card"
          aria-labelledby="admin-goal"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void run("goal", { km: Number(goalKm.replace(/[,\s_]/g, "")) });
          }}
        >
          <h2 id="admin-goal" className="admin__h2">
            Crew goal today
          </h2>
          <p className="admin__note">
            {state.probe.goal
              ? `${state.probe.goal.day}: ${int(state.probe.goal.km)} of ${int(state.probe.goal.targetKm)} km${state.probe.goal.reachedAt ? `, reached ${when(state.probe.goal.reachedAt)}` : ""}.`
              : "Not set yet."}{" "}
            Phase Q1a. Set at 00:00 UTC to 1.2× the median of the last 7 days, at least 20,000 km. Setting a target
            un-reaches it, so a target under today's km shows the moment again. The bonus is paid at 00:00 UTC (to test
            it locally, move the clock forward 24 hours). On live, everyone sees the change.
          </p>
          <label className="admin__field">
            <span className="label">Today's target, km</span>
            <input inputMode="numeric" value={goalKm} onChange={(e) => setGoalKm(e.target.value)} required />
          </label>
          <PixelButton type="submit" disabled={busy}>
            Set the target
          </PixelButton>
        </Window>
        <Window
          as="form"
          className="admin__card"
          aria-labelledby="admin-leg-start"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void run("leg-start", { days: Number(legDays) });
          }}
        >
          <h2 id="admin-leg-start" className="admin__h2">
            Set when this leg launched
          </h2>
          <p className="admin__note">
            For testing medals (E4b): the leg launched this many days ago, so arriving now (set the distance to the
            end) earns that day's medal. Gold up to 25 days, Silver up to 30, Bronze after. Try 23.5, 27.5 and 32.5.
          </p>
          <label className="admin__field">
            <span className="label">Days ago</span>
            <input inputMode="decimal" value={legDays} onChange={(e) => setLegDays(e.target.value)} required />
          </label>
          <PixelButton type="submit" disabled={busy}>
            Set the launch
          </PixelButton>
        </Window>
        <Window
          as="form"
          className="admin__card"
          aria-labelledby="admin-signal"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void run("signal", { seconds: Number(seconds) });
          }}
        >
          <h2 id="admin-signal" className="admin__h2">
            Set the signal timer
          </h2>
          <p className="admin__note">
            Seconds until the signal runs out. 70 shows the final-minute pulse from 60; 0 drops the probe into safe
            mode now. A value above 0 also ends safe mode without a setback (a test override, not a ping).
          </p>
          <label className="admin__field">
            <span className="label">Seconds</span>
            <input inputMode="numeric" value={seconds} onChange={(e) => setSeconds(e.target.value)} required />
          </label>
          <div className="admin__row">
            <PixelButton type="submit" disabled={busy}>
              Set timer
            </PixelButton>
            <PixelButton variant="outline" disabled={busy} onClick={() => void run("clear-ping", {})}>
              Let this browser ping again today
            </PixelButton>
          </div>
        </Window>
      </div>
      <div className="admin__col">
        <Window
          as="form"
          tone="orange"
          className="admin__card"
          aria-labelledby="admin-maint"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            const on = !p.maintenance || (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "message";
            void run("maintenance", { on, message: maintMessage, reason: maintReason }).then((ok) => ok && setMaintReason(""));
          }}
        >
          <h2 id="admin-maint" className="admin__h2">
            Maintenance mode · {p.maintenance ? "ON" : "off"}
          </h2>
          {p.maintenance ? (
            <p className="admin__note">
              Frozen since {when(p.maintenance.since)}. Everyone sees: "{p.maintenance.message}" Taps, pings, votes,
              upgrades and signing in are paused; the probe stands still. Switching off moves the signal, the vote
              and any landing burn later by however long it was on.
            </p>
          ) : (
            <p className="admin__note">
              Freezes the game for a restore or a risky deploy: taps, pings, votes, upgrades and signing in stop, the
              probe stands still and everyone sees a banner. The signal, the vote and the burn don't count down. A game
              save state is taken first. It stays on through restarts, deploys and Restore the probe.
            </p>
          )}
          <label className="admin__field">
            <span className="label">Banner message (blank: the usual one)</span>
            <input
              value={maintMessage}
              maxLength={MAINTENANCE_MESSAGE_MAX}
              placeholder={p.maintenance?.message ?? MAINTENANCE_MESSAGE}
              onChange={(e) => setMaintMessage(e.target.value)}
            />
          </label>
          <label className="admin__field">
            <span className="label">Why (for the log)</span>
            <input value={maintReason} onChange={(e) => setMaintReason(e.target.value)} required minLength={3} />
          </label>
          <div className="admin__row">
            <PixelButton type="submit" variant={p.maintenance ? undefined : "orange"} disabled={busy}>
              {p.maintenance ? "Switch off: unfreeze the game" : "Switch on: freeze the game"}
            </PixelButton>
            {p.maintenance && (
              <PixelButton type="submit" variant="outline" value="message" disabled={busy}>
                Change the message
              </PixelButton>
            )}
          </div>
        </Window>
        <Window
          as="form"
          className="admin__card"
          aria-labelledby="admin-give"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void run("give", { km: Number(give.replace(/[,\s_]/g, "")) });
          }}
        >
          <h2 id="admin-give" className="admin__h2">
            Give this browser km
          </h2>
          <p className="admin__note">
            Adds credits and prestige progress to this browser's own idle game, as if it had pushed that far. The
            shared probe doesn't move. 2,000,000 unlocks the handover.
          </p>
          <label className="admin__field">
            <span className="label">Km</span>
            <input inputMode="numeric" value={give} onChange={(e) => setGive(e.target.value)} required />
          </label>
          <PixelButton type="submit" disabled={busy}>
            Give km
          </PixelButton>
        </Window>
        <Window as="section" tone="orange" className="admin__card" aria-labelledby="admin-reset">
          <h2 id="admin-reset" className="admin__h2">
            Reset mission (keep players)
          </h2>
          <p className="admin__note">
            The launch reset (decision 6). Starts mission {p.missionId + 1} now, on real time: 0 km, the full route,
            a full signal, no milestones, a fresh vote round and an empty mission log. Devices, pings, streaks,
            progress, credits, upgrades and patches are all kept.
          </p>
          <PixelButton
            variant="orange"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Reset mission (keep players)? Mission ${p.missionId} ends and mission ${p.missionId + 1} starts now at 0 km.`))
                void run("reset", {});
            }}
          >
            Reset mission (keep players)
          </PixelButton>
        </Window>
        <Window as="form" tone="orange" className="admin__card" aria-labelledby="admin-wipe" onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (wipeText !== LAUNCH_WIPE_PHRASE) return;
          if (!window.confirm("The launch wipe can't be undone. Have you backed up D1?")) return;
          void run("launch-wipe", { confirm: wipeText }).then((ok) => ok && setWipeText(""));
        }}>
          <h2 id="admin-wipe" className="admin__h2">
            Launch wipe (phase B2)
          </h2>
          <p className="admin__note">
            Launch day ({BETA.launchLabel}): the game starts fresh. <strong>Back up D1 first</strong> (docs/todo.md);
            this can't be undone. Everyone's open game reconnects to mission {p.missionId + 1}, Earth to Mars, on real time.
          </p>
          <ul className="admin__note">
            <li>Wiped: credits, upgrades, patches, km and the leaderboards, pings and streaks, votes, the mission log, milestones, missions, stamps, medals and planet tech, every badge except Early Beta, recruits, share counts.</li>
            <li>Kept: accounts and their sign-ins, devices (names and countries), crew links, Early Beta badges.</li>
          </ul>
          <label className="admin__field">
            <span className="label">Type {LAUNCH_WIPE_PHRASE} to confirm</span>
            <input value={wipeText} onChange={(e) => setWipeText(e.target.value)} autoComplete="off" spellCheck={false} />
          </label>
          <PixelButton type="submit" variant="orange" disabled={busy || wipeText !== LAUNCH_WIPE_PHRASE}>
            Wipe and launch
          </PixelButton>
        </Window>
      </div>
    </div>
  );
}
