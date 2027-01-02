import { PixelIcon } from "./PixelIcon";
import { Window } from "./Window";
import { int } from "../game/format";
import "./TodayMission.css";

// Prompt 185 (Impeccable critique): the daily visit's three jobs in one place, under the THRUST dock, so a drop-in
// knows what's left and when they're done (PRODUCT.md "Respect the visit": a daily visit should feel complete in a
// minute). Push and Ping and the vote each jump to their own card; when all three are done the card says so.

interface TodayMissionProps {
  tapsToday: number;
  pinged: boolean;
  voted: boolean;
  /** The id of the signal card's and the vote card's headings, to jump to. */
  signalId?: string;
  voteId?: string;
  wide?: boolean;
}

/** Scroll to a card (by its heading's id) and put the keyboard on its first button. */
export function jumpTo(headingId: string) {
  const heading = document.getElementById(headingId);
  const card = heading?.closest("section") ?? heading;
  if (!card) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  card.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  const target = card.querySelector<HTMLElement>("button:not([disabled])");
  target?.focus({ preventScroll: true });
}

function jumpToThrust() {
  const thrust = document.getElementById("thrust");
  if (!thrust) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  thrust.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  thrust.querySelector<HTMLElement>("[data-thrust]")?.focus({ preventScroll: true });
}

export function TodayMission({ tapsToday, pinged, voted, signalId = "signal-label", voteId = "vote-label", wide = false }: TodayMissionProps) {
  const pushed = tapsToday > 0;
  const jobs = [
    {
      id: "push",
      done: pushed,
      todo: "Push THRUST",
      did: `Pushed · ${int(tapsToday)} tap${tapsToday === 1 ? "" : "s"}`,
      why: "Every tap moves the probe for everyone",
      go: jumpToThrust,
    },
    {
      id: "ping",
      done: pinged,
      todo: "Ping the probe",
      did: "Pinged · signal kept alive",
      why: "One Ping a day keeps the signal alive",
      go: () => jumpTo(signalId),
    },
    {
      id: "vote",
      done: voted,
      todo: "Vote on the route",
      did: "Voted · your say is in",
      why: "Today's crew vote changes the trip",
      go: () => jumpTo(voteId),
    },
  ];
  const left = jobs.filter((j) => !j.done).length;
  const allDone = left === 0;

  return (
    <Window
      as="section"
      tone={allDone ? "orange" : "blue"}
      className={["today", wide && "today--wide", allDone && "today--done"].filter(Boolean).join(" ")}
      aria-labelledby="today-label"
    >
      <div className="today__head">
        <h2 id="today-label" className="today__title">
          {allDone ? (
            <>
              <PixelIcon name="star" size={18} tone="orange" />
              Done for today, crew
            </>
          ) : (
            "Today's mission"
          )}
        </h2>
        <span className="today__count num" aria-label={`${3 - left} of 3 done`}>
          {3 - left}/3
        </span>
      </div>
      {allDone ? (
        <p className="today__done">Your taps are on the probe, the signal is safe and your vote is in. See you tomorrow.</p>
      ) : (
        <ul className="today__list">
          {jobs.map((j) => (
            <li key={j.id}>
              {j.done ? (
                <div className="today__job today__job--done">
                  <span className="today__box today__box--done" aria-hidden="true">
                    <PixelIcon name="check" size={18} tone="orange" />
                  </span>
                  <span className="today__text">
                    <span className="today__name">{j.did}</span>
                  </span>
                  <span className="visually-hidden">(done)</span>
                </div>
              ) : (
                <button type="button" className="today__job" onClick={j.go}>
                  <span className="today__box" aria-hidden="true" />
                  <span className="today__text">
                    <span className="today__name">{j.todo}</span>
                    <span className="today__why">{j.why}</span>
                  </span>
                  <PixelIcon name="up" size={18} tone="blue" className="today__go" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Window>
  );
}
