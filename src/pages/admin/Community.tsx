import { useEffect, useState } from "react";
import type { AdminHome } from "../../../shared/adminHome";
import { FEEDBACK_KIND_NAMES, type FeedbackItem } from "../../../shared/feedback";
import type { AdminState } from "../../../shared/mission";
import type { StatsReport } from "../../../shared/stats";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { adminCall } from "./api";
import { ago } from "./bits";
import { DiscordCard } from "./Discord";
import { Accounts, LinkGrid } from "./Links";
import { adminHref } from "./pages";
import { Shares } from "./Reports";

// Prompt 394 (admin A, stage 2): everywhere the crew is, and what they're saying.

interface CommunityProps {
  state: AdminState | null;
  busy: boolean;
  spot: string | null;
  onTest: () => void;
  onRefresh: () => void;
  onFeedback: (v: FeedbackView) => void;
}
export interface FeedbackView {
  open: number;
  items: FeedbackItem[];
}

export function Community({ state, busy, spot, onTest, onRefresh, onFeedback }: CommunityProps) {
  const [stats, setStats] = useState<StatsReport | null>(null);
  const [home, setHome] = useState<AdminHome | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const failed = (e: Error) => setError(e.message);
    adminCall<StatsReport>("stats?range=30").then(setStats, failed);
    adminCall<AdminHome>("home").then(setHome, failed);
  }, []);
  return (
    <>
      {error && (
        <p className="admin__error" role="alert">
          Couldn't load everything: {error}
        </p>
      )}
      <div className="admin__cols admin__cols--first">
        <div className="admin__col">
          <Accounts stats={stats} />
          <Shares />
        </div>
        <div className="admin__col">
          {state && <DiscordCard state={state} busy={busy} spot={spot} onTest={onTest} onRefresh={onRefresh} />}
        </div>
        <div className="admin__col">
          <Feedback onView={onFeedback} />
          <Window as="section" className="admin__card" aria-labelledby="com-run">
            <h2 id="com-run" className="admin__h2">
              Running the game
            </h2>
            {home ? <LinkGrid links={home.links} /> : <p className="admin__note">Loading…</p>}
          </Window>
        </div>
      </div>
    </>
  );
}

/** Phase Q1a: "Report a bug or idea" items, newest first, each marked done by hand (deleted 90 days after). */
function Feedback({ onView }: { onView: (v: FeedbackView) => void }) {
  const [report, setReport] = useState<FeedbackView | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    setError("");
    try {
      const r = await adminCall<FeedbackView>("feedback");
      setReport(r);
      onView(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  const mark = async (id: number, done: boolean) => {
    try {
      await adminCall("feedback-done", { id, done });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const item = (f: FeedbackItem) => (
    <li key={f.id} className={f.doneAt ? "admin__fb admin__fb--done" : "admin__fb"}>
      <p className="admin__fb-head">
        <strong>{FEEDBACK_KIND_NAMES[f.kind]}</strong> · {ago(f.at)}
        {f.page ? ` · ${f.page}` : ""}
      </p>
      <p className="admin__fb-msg">{f.message}</p>
      {f.contact && (
        <p className="admin__note">
          Contact: {f.contact.name}
          {f.contact.email ? ` · ${f.contact.email}` : " · signed in with Google (no email stored)"}
        </p>
      )}
      {f.appellant && (
        <p className="admin__note">
          Appeal from{" "}
          {f.appellant.name ? <a href={adminHref("players", f.appellant.key)}>{f.appellant.name}</a> : "a deleted player"}
        </p>
      )}
      {f.info && <p className="admin__fb-info">{f.info}</p>}
      <PixelButton variant="outline" onClick={() => void mark(f.id, !f.doneAt)}>
        {f.doneAt ? `Done ${ago(f.doneAt)} · reopen` : "Mark done"}
      </PixelButton>
    </li>
  );
  const open = report?.items.filter((f) => !f.doneAt) ?? [];
  const done = report?.items.filter((f) => f.doneAt) ?? [];
  return (
    <Window as="section" tone={report?.open ? "orange" : "blue"} className="admin__card" aria-labelledby="admin-feedback">
      <h2 id="admin-feedback" className="admin__h2">
        Reports from players{report ? ` · ${report.open} new` : ""}
      </h2>
      <p className="admin__note">
        Bugs, ideas and appeals. Done ones are deleted after 90 days. An email shows only when a signed-in player ticked "contact me".
      </p>
      {report && open.length === 0 && <p className="admin__note">Nothing waiting.</p>}
      {open.length > 0 && <ul className="admin__feedback">{open.map(item)}</ul>}
      {done.length > 0 && (
        <details className="adm__done">
          <summary>Done lately ({done.length})</summary>
          <ul className="admin__feedback">{done.map(item)}</ul>
        </details>
      )}
      {error && <p className="admin__note">Couldn't load: {error}</p>}
      <div className="admin__row">
        <PixelButton variant="outline" onClick={() => void load()}>
          Refresh
        </PixelButton>
      </div>
    </Window>
  );
}
