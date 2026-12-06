import { useRef, useState } from "react";
import { ClickCounter } from "../components/ClickCounter";
import { FlightView, type FlightHandle } from "../components/FlightView";
import { AdSlot, ArrivalEstimate, GoalCard, HomeHero, SignalCard, VoteCard } from "../components/GameCards";
import { Window } from "../components/Window";
import { GameShell } from "../components/GameShell";
import { SafeMode } from "../components/SafeMode";
import { PixelIcon } from "../components/PixelIcon";
import { ThrustButton } from "../components/ThrustButton";
import { castVote, openArrival, ping, switches, thrust, useGame } from "../game/store";
import { BranchVote } from "../components/BranchVote";
import { DestinationFile } from "../components/DestinationFile";
import { InviteBanner } from "../components/InviteBanner";
import { BurnCard, BurnScreen } from "../components/LandingBurn";
import { ShareNudge } from "../components/ShareNudge";
import { milestonesFor } from "../../shared/milestones";
import { int } from "../game/format";
import { useUnits } from "../game/units";
import { AlertsCard } from "../components/Alerts";
import { CrewEmailsCard } from "../components/CrewEmails";
import { TodayMission } from "../components/TodayMission";
import { useDocumentTitle } from "./useDocumentTitle";
import { ArcadeChase, THRUST_FX, ThrottleGauge, UplinkOverlay, UplinkStrip } from "../components/ThrustFxViews";
import { CREW_TOP_KM_S } from "../../shared/balance";
import "./GamePage.css";

/** The signal's "final hour": the ask-the-crew share shows under this many seconds left. */
const SIGNAL_ASK_S = 3600;

/** "/play": the game home, home v3 from phase H1 (3a phone, 3b desktop; 1a/1b for the states they don't show).
 * The shared probe is live from phase 4 (store.ts says what is still fake). */
export function GamePage() {
  useDocumentTitle("OneSmallClick · push one probe to Mars together");
  const { probe, player, view, connection } = useGame();
  const units = useUnits();
  const flight = useRef<FlightHandle>(null);
  // The landing burn screen (1o), opened from the home card's "Join the burn".
  const [burnOpen, setBurnOpen] = useState(false);
  // THRUST also boosts the probe in the flight view, with its "+km".
  // Maintenance mode (phase A1c-2): THRUST and the vote grey out (Ping and upgrades say so when pressed).
  const frozen = probe.maintenance !== null;
  // Phase A2a: this player is timed out (a ban shows the ban screen instead): THRUST and the vote grey out.
  const held = player.standing.hold !== null && (player.standing.hold.until === null || player.standing.hold.until > Date.now());
  const onThrust = () => {
    const km = thrust();
    flight.current?.boost(km);
    return km;
  };

  return (
    <>
    {THRUST_FX === "uplink" && <UplinkOverlay />}
    <GameShell tab="mission" sky={view.burn && burnOpen ? "arrival" : undefined}>
      {({ wide, openUpgrades, notices }) => {
        // The flight view replaces JourneyTrack (prompt 32); JourneyTrack.tsx stays until the flight view is approved.
        const flightProps = {
          progress: view.progress,
          distanceKm: probe.distanceKm,
          routeKm: probe.routeKm,
          speedKmS: view.speedKmS,
          crewKmS: probe.crewKmS,
          online: probe.online,
          handful: switches.handful,
          arrivalAt: view.arrivalAt,
          milestones: milestonesFor(probe.stop),
          nextMilestone: view.nextMilestone,
          toNextKm: view.toNextKm,
          safe: view.safe,
          urgent: view.signalUrgent,
          signalLeftS: view.signalLeftS,
          paused: view.paused,
          frozen,
          stop: probe.stop,
          fromStop: probe.fromStop,
          orbit: view.orbit,
          probeId: view.probeId,
          probeTag: view.probeTag,
          moonLeg: view.moonLeg,
          burn: view.burn,
        };
        const track = <FlightView handle={flight} wide={wide} foot={false} {...flightProps} />;
        const invite = <InviteBanner known={player.known} destName={view.destName} />;
        // The landing burn (E4b part 2b): the final hour before arrival.
        if (view.burn && burnOpen) {
          return (
            <>
            {notices}
            <BurnScreen
              burn={view.burn}
              wide={wide}
              online={probe.online}
              stop={probe.stop}
              probeId={view.probeId}
              probeTag={view.probeTag}
              onThrust={thrust}
              onBack={() => setBurnOpen(false)}
            />
            </>
          );
        }
        const burnCard = view.burn && <BurnCard burn={view.burn} wide={wide} onJoin={() => setBurnOpen(true)} />;
        if (view.safe) {
          return (
            <>
            {notices}
            <SafeMode
              banner={invite}
              wide={wide}
              quietS={view.quietS}
              arrivalAt={view.arrivalAt}
              arrivalBeforeAt={view.arrivalBeforeAt}
              setbackMs={view.setbackMs}
              paused={view.paused}
              frozen={frozen}
              flight={<FlightView {...flightProps} />}
              pinged={player.pingedToday}
              pinging={player.pinging}
              onPing={() => void ping()}
            />
            </>
          );
        }

        // The signal's final hour (phase S1): nobody has pinged today, so ask the crew. Urgent shares get answered fast.
        const askPing = !view.paused && view.signalLeftS < SIGNAL_ASK_S && (
          <ShareNudge moment="signal" variant="orange" label="Under an hour left · ask the crew to Ping" title="Ask the crew to Ping" />
        );
        const clicks = <ClickCounter today={player.tapsToday} all={player.tapsAll} />;
        // Home v3: the compact signal card ("Signal goes quiet in" and Ping) in both layouts.
        const signal = (
          <SignalCard
            leftS={view.signalLeftS}
            urgent={view.signalUrgent}
            pinged={player.pingedToday}
            pinging={player.pinging}
            streakDays={player.pingStreakDays}
            onPing={() => void ping()}
          />
        );
        // On arrival the daily vote gives way to the branch vote (phase 8c).
        const vote =
          probe.vote.kind === "branch" ? (
            <BranchVote
              at={probe.stop}
              options={probe.vote.options}
              total={view.voteTotal}
              mine={player.voteChoice}
              leftS={view.voteLeftS}
              closesAt={probe.vote.closesAt}
              onVote={(i) => void castVote(i)}
              busy={player.voting || connection !== "live" || frozen || held}
            />
          ) : (
          <VoteCard
            wide={wide}
            question={probe.vote.question}
            options={probe.vote.options}
            total={view.voteTotal}
            mine={player.voteChoice}
            leftS={view.voteLeftS}
            closesAt={probe.vote.closesAt}
            onVote={(i) => void castVote(i)}
            busy={player.voting || connection !== "live" || frozen || held}
          />
        );
        const orbit = view.orbit ? { at: probe.arrivedAt!, destName: view.destName, onCredits: openArrival } : null;
        // Phase Q1a: the daily crew goal.
        const goal = probe.goal && <GoalCard goal={probe.goal} destName={view.destName} />;
        // Today's fact about where we're going (E4b part 1), on legs whose stop has its facts.
        const destFile = view.fact && (
          <DestinationFile wide={wide} stop={probe.stop} destName={view.destName} fact={view.fact} leftS={view.factLeftS} />
        );

        const hero = (
          <HomeHero
            wide={wide}
            destName={view.destName}
            toGo={units.dist(view.toGoKm)}
            speed={units.probeSpeed(view.speedKmS, view.moonLeg)}
            arrivalAt={view.arrivalAt}
            orbit={view.orbit}
          />
        );
        // Prompt 185: the daily visit's three jobs, and "Done for today, crew" once they're done.
        const today = (
          <TodayMission
            wide={wide}
            tapsToday={player.tapsToday}
            pinged={player.pingedToday}
            voted={player.voteChoice !== null}
            voteId={probe.vote.kind === "branch" ? "branch-label" : "vote-label"}
          />
        );
        const arrival = <ArrivalEstimate arrivalAt={view.arrivalAt} savedS={view.savedS} orbit={orbit} pace={view.pace} frozen={frozen} />;
        // Per tap, auto and credits: on a phone a slim panel under THRUST, where H2's shop dock goes.
        const rates = (
          <div className="home__rates">
            <span>
              <span className="num">+{units.fine(view.tapKm)}</span> per {wide ? "click" : "tap"}
            </span>
            <span>
              <span className="num">+{units.speed(view.autoKmS)}</span> auto
            </span>
          </div>
        );

        // Prompt 190 previews (?thrust=…, ThrustFx.ts): what each adds to the dock box.
        const fx = THRUST_FX;
        const crewShare = Math.max(0, Math.min(1, probe.crewKmS / CREW_TOP_KM_S));
        const dockFx = fx === "uplink" ? <UplinkStrip /> : fx === "reactor" ? <ThrottleGauge share={crewShare} /> : null;

        if (!wide) {
          return (
            <main className="home" aria-label="Mission">
              <h1 className="visually-hidden">OneSmallClick mission control</h1>
              {invite}
              {burnCard}
              {hero}
              {track}
              <section id="thrust" tabIndex={-1} className="home__thrust" aria-label="Thrust">
                <ThrustButton frozen={frozen || held} onThrust={onThrust} size="home" />
              </section>
              <div className="home__dockline">
                {fx === "arcade" && <ArcadeChase />}
                {dockFx}
                <div className="home__dockrow">
                  {rates}
                  <span className="home__credits">
                    <span className="num">{int(player.credits)}</span> credits
                  </span>
                </div>
                <button type="button" className="home__afford" onClick={openUpgrades} aria-haspopup="dialog">
                  <PixelIcon name="bolt" size={18} tone="blue" />
                  {view.affordable > 0 ? `Upgrades · ${view.affordable} you can buy` : "Upgrades"}
                </button>
              </div>
              {/* Prompt 185: the guest line and the banner come here on a phone, so THRUST stays above the fold. */}
              {notices}
              {today}
              {signal}
              {askPing}
              {vote}
              {goal}
              {arrival}
              {clicks}
              {destFile}
              <CrewEmailsCard />
              <AlertsCard />
              {switches.ads && <AdSlot width={320} height={50} />}
            </main>
          );
        }

        return (
          <main className="home home--wide" aria-label="Mission">
            <h1 className="visually-hidden">OneSmallClick mission control</h1>
            {invite}
            {burnCard}
            <div className="home__grid">
              <div className="home__col home__col--mission">
                <Window as="section" id="thrust" tabIndex={-1} className="home__mission" aria-label="Thrust">
                  {hero}
                  <ThrustButton frozen={frozen || held} onThrust={onThrust} size="homeLg" hint="click to push" spaceKey />
                  <p className="home__hint">Click or press space</p>
                  {rates}
                  {dockFx}
                  {fx === "arcade" && <ArcadeChase />}
                </Window>
                {today}
                {signal}
                {askPing}
                {arrival}
              </div>
              <div className="home__col home__col--middle">
                {track}
                {/* Until H2 brings Your fleet and the Shop column, the upgrades open from here. */}
                <Window as="section" className="home__upgrades-card" aria-labelledby="upgrades-label">
                  <div className="home__upgrades-head">
                    <h2 id="upgrades-label" className="home__upgrades-title">
                      Upgrades
                    </h2>
                    <span className="home__credits num">{int(player.credits)} cr</span>
                  </div>
                  <p className="home__upgrades-text">
                    {view.affordable > 0
                      ? `You can buy ${view.affordable} upgrade${view.affordable === 1 ? "" : "s"} now. They keep pushing while you're away.`
                      : "Earn credits by pushing. Upgrades keep pushing while you're away."}
                  </p>
                  <button type="button" className="pbtn pbtn--blue home__upgrades-open" onClick={openUpgrades} aria-haspopup="dialog">
                    <PixelIcon name="bolt" size={18} tone="blue" />
                    Open upgrades
                  </button>
                </Window>
                {/* Prompt 185: moved from the Mission column, which ran to 1.5 screens while this one ended early. */}
                {clicks}
                {goal}
              </div>
              <div className="home__col home__col--side">
                {vote}
                {destFile}
                <CrewEmailsCard wide />
                <AlertsCard wide />
              </div>
            </div>
            {switches.ads && (
              <div className="home__ad">
                <AdSlot wide width={728} height={90} />
              </div>
            )}
          </main>
        );
      }}
    </GameShell>
    </>
  );
}
