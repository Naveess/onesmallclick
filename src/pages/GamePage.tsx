import { useEffect, useRef, useState } from "react";
import { LiftoffStage, loadLiftoff, preloadTabs } from "./lazyPages";
import { ClickCounter } from "../components/ClickCounter";
import { FlightView, type FlightHandle } from "../components/FlightView";
import { AdSlot, ArrivalEstimate, GoalCard, HomeHero, SignalCard, VoteCard } from "../components/GameCards";
import { Window } from "../components/Window";
import { GameShell } from "../components/GameShell";
import { SafeMode, SignalLost, WakeNote } from "../components/SafeMode";
import { ThrustButton } from "../components/ThrustButton";
import { LuckyBar, LuckyComet } from "../components/LuckyComet";
import { NewsTicker } from "../components/NewsTicker";
import { castVote, openArrival, ping, switches, thrust, useGame } from "../game/store";
import { BranchVote } from "../components/BranchVote";
import { DestinationFile } from "../components/DestinationFile";
import { InviteBanner } from "../components/InviteBanner";
import { BurnCard, BurnScreen } from "../components/LandingBurn";
import { ShareNudge } from "../components/ShareNudge";
import { milestonesFor } from "../../shared/milestones";
import { useUnits } from "../game/units";
import { AlertsCard } from "../components/Alerts";
import { CrewEmailsCard } from "../components/CrewEmails";
import { CrewCard } from "../components/CrewCard";
import { TodayMission, jumpTo } from "../components/TodayMission";
import { LocalTime } from "../components/LocalTime";
import { useDocumentTitle } from "./useDocumentTitle";
import { DockLights } from "../components/ThrustFxViews";
import { FleetPanel, ShopDock, ShopPanel } from "../components/Shop";
import { EngineHeat, useEngineHeatToast } from "../components/EngineHeat";
import { useMediaQuery } from "../useMediaQuery";
import "./GamePage.css";

/** The signal's "final hour": the ask-the-crew share shows under this many seconds left. */
const SIGNAL_ASK_S = 3600;

/** "/play": the game home, home v3 from phase H1 (3a phone, 3b desktop; 1a/1b for the states they don't show).
 * The shared probe is live from phase 4 (store.ts says what is still fake). */
export function GamePage() {
  useDocumentTitle("OneSmallClick · push one probe to Mars together");
  // Prompt 294: once the game is up, fetch the tabs' files in the background so they open at once.
  useEffect(preloadTabs, []);
  // Liftoff (docs/plan.md "LO"), behind ?look=liftoff: its file loads only when it's asked for.
  const [liftReady, setLiftReady] = useState(false);
  useEffect(() => {
    if (switches.liftoff) void loadLiftoff().then(() => setLiftReady(true));
  }, []);
  const { probe, player, view, connection, now, crewPulse } = useGame();
  const units = useUnits();
  // 3b's three columns start at 1440: the Shop heads the right column. Below that it follows Your fleet.
  const threeCols = useMediaQuery("(min-width: 1440px)");
  // Liftoff: the Shop sits beside the turbine when there's room for both; below that it follows Your fleet.
  const roomForShop = useMediaQuery("(min-width: 1160px)");
  const flight = useRef<FlightHandle>(null);
  // The landing burn screen (1o), opened from the home card's "Join the burn".
  const [burnOpen, setBurnOpen] = useState(false);
  // THRUST also boosts the probe in the flight view, with its "+km".
  // Maintenance mode (phase A1c-2): THRUST and the vote grey out (Ping and upgrades say so when pressed).
  const frozen = probe.maintenance !== null;
  // Phase A2a: this player is timed out (a ban shows the ban screen instead): THRUST and the vote grey out.
  const held = player.standing.hold !== null && (player.standing.hold.until === null || player.standing.hold.until > Date.now());
  // Phase F1a: a toast each time today's taps step down for the crew.
  useEngineHeatToast(player.tapsToday, now);
  const onThrust = () => {
    const km = thrust();
    flight.current?.boost(km);
    return km;
  };

  return (
    <GameShell tab="mission" sky={view.burn && burnOpen ? "arrival" : undefined}>
      {({ wide, notices }) => {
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
          milestones: milestonesFor(probe.stop, probe.fromStop),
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
        // Phase H3: the lucky comet crosses the flight view (the server sends it); its bar shows while the boost lasts.
        const flightBox = (
          <div className="home__flight">
            {track}
            {!frozen && !held && <LuckyComet comet={player.comet} now={now} />}
            {/* On a phone the boost's bar sits over the view's foot, so THRUST doesn't move while you tap. */}
            {!wide && <LuckyBar until={player.luckyUntil} now={now} over />}
          </div>
        );
        const luckyBar = wide && <LuckyBar until={player.luckyUntil} now={now} />;
        // Phase H3: the mission news ticker: under the banners on desktop, at the top of the scroll on a phone.
        const news = <NewsTicker stop={probe.stop} destName={view.destName} />;
        const invite = <InviteBanner known={player.known} destName={view.destName} />;
        // Liftoff: Earth to Mars, in every mood (stages 1 and 2). The other legs still show the look everyone has (stage 3).
        const lifted = switches.liftoff && liftReady && probe.stop === "mars";
        // The landing burn (E4b part 2b): the final hour before arrival. On Liftoff the home is the burn screen.
        if (view.burn && burnOpen && !lifted) {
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
        if (view.safe && !lifted) {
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
            pulse={crewPulse}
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
        // Phase H2: the shop (dock, Shop panel, Your fleet). The same props for each.
        const shop = {
          items: view.upgrades,
          credits: player.credits,
          ready: connection === "live",
          buying: player.buying,
        };
        // Per tap and auto: in the phone's dock, and under THRUST on desktop.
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

        if (lifted) {
          const { safe, burn } = view;
          const waiting = view.orbit ? "orbit" : view.paused ? "idle" : null;
          const next = !safe && !burn && !view.orbit && view.nextMilestone && (
            <p className="lift__next">
              <span>Next: {view.nextMilestone.name}</span>
              <span className="num">in {units.millions(view.toNextKm)}</span>
            </p>
          );
          const voted = player.voteChoice !== null;
          const line = frozen ? (
            "Paused for maintenance. Back soon."
          ) : view.orbit ? (
            <>
              <span>{voted ? "You've voted on where next" : wide ? "The crew is voting on where next" : "Where next? The crew votes"}</span>
              <button type="button" className={voted ? "pbtn pbtn--outline lift__go" : "pbtn pbtn--blue lift__go"} onClick={() => jumpTo("branch-label")}>
                {voted ? "See the vote" : "Vote now"}
              </button>
            </>
          ) : view.signalUrgent && !burn ? (
            <>
              <span>
                Signal lost in <span className="num">{Math.ceil(view.signalLeftS)}</span> s
              </span>
              <button type="button" className="pbtn pbtn--orange lift__go" disabled={player.pinging} onClick={() => void ping()}>
                {player.pinging ? "Pinging…" : "Ping now"}
              </button>
            </>
          ) : waiting ? (
            `The probe is waiting. One ${wide ? "click" : "tap"} wakes it.`
          ) : null;
          const stage = (
            <LiftoffStage
              key="stage"
              wide={wide}
              waiting={waiting}
              safe={
                safe
                  ? {
                      quietS: view.quietS,
                      arrivalAt: view.arrivalAt,
                      arrivalBeforeAt: view.arrivalBeforeAt,
                      setbackMs: view.setbackMs,
                      pinged: player.pingedToday,
                      pinging: player.pinging,
                      onPing: () => void ping(),
                    }
                  : null
              }
              burn={burn && { ...burn, online: probe.online, destName: view.destName }}
              state={!safe && line && <div className="lift__state">{line}</div>}
              world={view.progress < 0.5 ? "earth" : "mars"}
              hero={hero}
              more={
                wide &&
                !safe && (
                  <>
                    {next}
                    {rates}
                    <EngineHeat tapsToday={player.tapsToday} now={now} />
                  </>
                )
              }
              frozen={frozen || held}
              onThrust={thrust}
            >
              {!frozen && !held && !safe && <LuckyComet comet={player.comet} now={now} />}
              <LuckyBar until={player.luckyUntil} now={now} />
            </LiftoffStage>
          );
          // Safe mode has one job: what it costs, and waking the probe. The day's cards come back with the signal.
          const wake = safe && (
            // Beside the button it's over space, so it wears the dark theme like everything else there.
            <div className="lift-wake" data-theme={roomForShop ? "dark" : undefined}>
              {wide && <SignalLost />}
              <WakeNote pinged={player.pingedToday} />
              {!wide && <SignalLost />}
            </div>
          );
          // The burn: under the button, what's at stake, and calling the crew in.
          const callIn = burn && (
            <section className={wide ? "lift-call lift-call--wide" : "lift-call"} aria-label="Call the crew in">
              <p>
                {!wide && (
                  <>
                    Lands at <LocalTime at={burn.landAt} />. Everyone's taps count double.{" "}
                  </>
                )}
                {burn.filled
                  ? "The bar's full: the landing is stuck and the postcard is gold. Every km still counts for your own total."
                  : "Fill the bar for a gold-framed postcard. Miss it and we still land, and the postcard is still yours."}
              </p>
              <ShareNudge moment="burn" variant="orange" fill={{ probe: view.probeTag, dest: view.destName }} label="Call the crew in" title="Share the landing burn" />
            </section>
          );
          if (!wide) {
            return (
              <main className="home home--docked home--lift" aria-label="Mission">
                <h1 className="visually-hidden">OneSmallClick mission control</h1>
                {invite}
                {stage}
                {wake}
                {safe && notices}
                {!safe && (
                  <>
                    <ShopDock {...shop} rates={rates} heat={<EngineHeat tapsToday={player.tapsToday} now={now} short />} lights={false} />
                    {next}
                    {callIn}
                    {view.orbit && vote}
                    {news}
                    <EngineHeat tapsToday={player.tapsToday} now={now} />
                    {notices}
                    {today}
                    {signal}
                    {askPing}
                    {!view.orbit && vote}
                    <CrewCard />
                    {goal}
                    {arrival}
                    {clicks}
                    <ShopPanel {...shop} wide={false} />
                    {destFile}
                    <CrewEmailsCard />
                    <AlertsCard />
                    {switches.ads && <AdSlot width={320} height={50} />}
                  </>
                )}
              </main>
            );
          }
          return (
            <main className="home home--wide home--lift" aria-label="Mission">
              <h1 className="visually-hidden">OneSmallClick mission control</h1>
              {invite}
              <div className="lift-row">
                {stage}
                {roomForShop && <div className="lift-row__shop">{safe ? wake : <ShopPanel {...shop} wide />}</div>}
              </div>
              {safe && !roomForShop && wake}
              {callIn}
              {notices}
              {!safe && (
                <>
                  {news}
                  <div className="home__grid">
                    <div className="home__col home__col--mission">
                      {today}
                      {signal}
                      {askPing}
                      {arrival}
                    </div>
                    <div className="home__col home__col--middle">
                      <FleetPanel items={view.upgrades} />
                      {!roomForShop && <ShopPanel {...shop} wide />}
                      {clicks}
                      {goal}
                      {roomForShop && <CrewCard wide />}
                    </div>
                    <div className="home__col home__col--side">
                      {vote}
                      {!roomForShop && <CrewCard wide />}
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
                </>
              )}
            </main>
          );
        }

        if (!wide) {
          return (
            <main className="home home--docked" aria-label="Mission">
              <h1 className="visually-hidden">OneSmallClick mission control</h1>
              {invite}
              {burnCard}
              {hero}
              {flightBox}
              {luckyBar}
              <section id="thrust" tabIndex={-1} className="home__thrust" aria-label="Thrust">
                <ThrustButton frozen={frozen || held} onThrust={onThrust} size="home" />
              </section>
              {/* Phase H2: the shop dock (fixed above the tab bar on phones 700px tall or more). */}
              <ShopDock {...shop} rates={rates} heat={<EngineHeat tapsToday={player.tapsToday} now={now} short />} />
              {/* Phase H3: on a phone the ticker starts the scroll, so THRUST stays clear of the dock (Nav, prompt 214). */}
              {news}
              {/* Prompt 185: the guest line and the banner come here on a phone, so THRUST stays above the fold. */}
              <EngineHeat tapsToday={player.tapsToday} now={now} />
              {notices}
              {today}
              {signal}
              {askPing}
              {vote}
              {/* Phase G2: bring your crew (the share kit, your crew link and recruits), below the vote. */}
              <CrewCard />
              {goal}
              {arrival}
              {clicks}
              <ShopPanel {...shop} wide={false} />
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
            {notices}
            {news}
            <div className="home__grid">
              <div className="home__col home__col--mission">
                <Window as="section" id="thrust" tabIndex={-1} className="home__mission" aria-label="Thrust">
                  {hero}
                  <ThrustButton frozen={frozen || held} onThrust={onThrust} size="homeLg" hint="click to push" spaceKey />
                  <p className="home__hint">Click or press space</p>
                  <EngineHeat tapsToday={player.tapsToday} now={now} />
                  {rates}
                  <DockLights />
                </Window>
                {today}
                {signal}
                {askPing}
                {arrival}
              </div>
              <div className="home__col home__col--middle">
                {flightBox}
                {luckyBar}
                {/* Phase H2: Your fleet; on two columns the Shop follows it. */}
                <FleetPanel items={view.upgrades} />
                {!threeCols && <ShopPanel {...shop} wide />}
                {/* Prompt 185: moved from the Mission column, which ran to 1.5 screens while this one ended early. */}
                {clicks}
                {goal}
              </div>
              <div className="home__col home__col--side">
                {threeCols && <ShopPanel {...shop} wide />}
                {vote}
                <CrewCard wide />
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
  );
}
