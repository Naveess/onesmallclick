// Phase 8d-1: crew emails (opt-in mission updates). The home card asks accounts from before 8d once (decision 25);
// the account page has the switch. New accounts answer on the name screen (src/pages/SignInPage.tsx).

import { useState } from "react";
import { CREW_EMAIL_TEXT as T } from "../../shared/crewEmails";
import { setCrewEmails, useGame } from "../game/store";
import { PixelButton } from "./PixelButton";
import { Window } from "./Window";
import "./Alerts.css";

/** The home card: "Want mission updates by email?" Shown once to a signed-in account that hasn't answered. */
export function CrewEmailsCard({ wide = false }: { wide?: boolean }) {
  const { player } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const acc = player.account;
  if (!acc?.emailUpdatesAsk || !acc.email) return null;

  const answer = async (yes: boolean) => {
    setBusy(true);
    setError("");
    const ok = await setCrewEmails(yes ? { on: true, source: "home-card" } : { dismiss: true });
    if (!ok) {
      setError("That didn't work. Please try again.");
      setBusy(false);
    }
  };

  return (
    <Window as="section" tone="blue" className={wide ? "alerts alerts--wide" : "alerts"} aria-labelledby="crew-emails-label">
      <h2 id="crew-emails-label" className="alerts__label">
        {T.cardLabel}
      </h2>
      <p className="alerts__text">{T.cardText}</p>
      <p className="alerts__small">They go to {acc.email}.</p>
      {error && (
        <p className="alerts__error" role="alert">
          {error}
        </p>
      )}
      <div className="alerts__buttons">
        <PixelButton onClick={() => void answer(true)} disabled={busy}>
          {T.cardYes}
        </PixelButton>
        <PixelButton variant="outline" onClick={() => void answer(false)} disabled={busy}>
          {T.cardNo}
        </PixelButton>
      </div>
    </Window>
  );
}

/** The account page's switch. */
export function CrewEmailsSwitch() {
  const { player } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const acc = player.account;
  if (!acc?.email) return null;
  const on = acc.emailUpdates === true;

  const flip = async (next: boolean) => {
    setBusy(true);
    setError("");
    if (!(await setCrewEmails({ on: next, source: "account" }))) setError("That didn't work. Please try again.");
    setBusy(false);
  };

  return (
    <Window className="signin__card">
      <h2 className="signin__label">{T.accountLabel}</h2>
      <p className="signin__small">{on ? T.accountOn : T.accountOff}</p>
      <label className="signin__check">
        <input type="checkbox" checked={on} disabled={busy} onChange={(e) => void flip(e.target.checked)} />
        {T.box}
      </label>
      {on && <p className="signin__small">They go to {acc.email}. Every email has a one-click link to stop them.</p>}
      {error && (
        <p className="signin__error" role="alert">
          {error}
        </p>
      )}
    </Window>
  );
}
