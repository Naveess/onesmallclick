import type { AdminState } from "../../../shared/mission";
import { Window } from "../../components/Window";
import type { AdminCounts } from "./Frame";
import { adminHref, type AdminPageId } from "./pages";
import { Players } from "./Reports";

// Prompt 392: the admin's first page. What's waiting for mission control, and the player counts. Stage 2 adds the rest
// (today against yesterday, what's coming up, links, the latest events).

interface Need {
  title: string;
  text: string;
  page: AdminPageId;
  go: string;
}

export function Overview({ state, counts }: { state: AdminState | null; counts: AdminCounts }) {
  const p = state?.probe;
  const needs: Need[] = [];
  if (p?.maintenance) needs.push({ title: "The game is frozen", text: "Maintenance mode is on: nobody can play until you switch it off.", page: "game", go: "Open Game" });
  if (p && p.safeSince !== null) needs.push({ title: "The probe is in safe mode", text: "It needs a ping from someone in the crew.", page: "game", go: "Open Game" });
  if (counts.flags) needs.push({ title: counts.flags === 1 ? "1 player flagged" : `${counts.flags} players flagged`, text: "Nothing has happened to anyone. Look at the evidence, then dismiss it or act.", page: "flags", go: "Look" });
  if (counts.reports) needs.push({ title: counts.reports === 1 ? "1 new report" : `${counts.reports} new reports`, text: "Bugs, ideas and appeals from players.", page: "community", go: "Read" });
  const loading = !state || counts.flags === null || counts.reports === null;
  return (
    <div className="admin__cols admin__cols--2">
      <Window as="section" tone={needs.length ? "orange" : "blue"} className="admin__card" aria-labelledby="ov-needs">
        <h2 id="ov-needs" className="admin__h2">
          Needs you
        </h2>
        {needs.length === 0 && <p className="admin__note">{loading ? "Checking…" : "Nothing right now."}</p>}
        {needs.length > 0 && (
          <ul className="adm__needs">
            {needs.map((n) => (
              <li key={n.title}>
                <div>
                  <p className="adm__need">{n.title}</p>
                  <p className="admin__note">{n.text}</p>
                </div>
                <a className="pbtn pbtn--outline" href={adminHref(n.page)}>
                  {n.go}
                </a>
              </li>
            ))}
          </ul>
        )}
      </Window>
      <Players />
    </div>
  );
}
