import { useState } from "react";
import type { AdminLink } from "../../../shared/adminHome";
import { DISCORD_INVITE, SOCIAL_LINKS } from "../../../shared/community";
import { cleanFrom, type StatsReport } from "../../../shared/stats";
import { PixelButton } from "../../components/PixelButton";
import { Window } from "../../components/Window";
import { int, pct, sourceLink, useCopy } from "./bits";

// Prompt 394: every place outside the game. The crew's accounts (content/community.json) are public; the places the
// game is run from come from the Worker, only to a signed-in admin (content/admin-home.json).

export function LinkGrid({ links }: { links: readonly AdminLink[] }) {
  return (
    <ul className="adm__links">
      {links.map((l) => (
        <li key={l.name}>
          <a className="pbtn pbtn--outline" href={l.url} target="_blank" rel="noopener noreferrer">
            {l.name}
            <span className="adm__small">open</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The Overview's card: both lists, and the invite to copy. */
export function YourLinks({ links }: { links: AdminLink[] | null }) {
  const [copied, copy] = useCopy();
  return (
    <Window as="section" className="admin__card" aria-labelledby="ov-links">
      <h2 id="ov-links" className="admin__h2">
        Your links
      </h2>
      <h3 className="stats__h3">Where the crew is</h3>
      <LinkGrid links={SOCIAL_LINKS} />
      <button type="button" className="pbtn pbtn--outline adm__wide" onClick={() => copy(DISCORD_INVITE)}>
        Discord invite
        <span className="adm__small">{copied ? "copied" : "copy"}</span>
      </button>
      <h3 className="stats__h3">Running the game</h3>
      {links ? <LinkGrid links={links} /> : <p className="admin__note">Loading…</p>}
    </Window>
  );
}

/** "@onesmallclick", "r/OneSmallClick", "discord.gg/…": the account as people see it. */
function handle(url: string): string {
  const u = new URL(url);
  if (u.pathname === "/profile.php") return "OneSmallClick";
  const path = u.pathname.replace(/^\/|\/$/g, "");
  if (u.hostname === "discord.gg") return `discord.gg/${path}`;
  return path.startsWith("r/") || path.startsWith("@") ? path : `@${path}`;
}

/** The Community page's card: each account, who came from it in the last 30 days, and the link to use in posts there. */
export function Accounts({ stats }: { stats: StatsReport | null }) {
  const [copied, copy] = useCopy();
  const [word, setWord] = useState("");
  const from = cleanFrom(word);
  return (
    <Window as="section" className="admin__card" aria-labelledby="com-accounts">
      <h2 id="com-accounts" className="admin__h2">
        Your accounts · last 30 days
      </h2>
      <p className="admin__note">"Copy link" gives the game's address to use in that account's posts and bio. It counts who came from there.</p>
      <ul className="adm__accounts">
        {SOCIAL_LINKS.map((l) => {
          const s = stats?.sources.find((x) => x.source === l.id);
          const link = sourceLink(l.id);
          return (
            <li key={l.id}>
              <div className="adm__account">
                <p className="adm__need">{l.name}</p>
                <p className="adm__small">{handle(l.url)}</p>
              </div>
              <p className="adm__num">
                <b>{stats ? int(s?.newPlayers ?? 0) : "…"}</b>
                <span>new players</span>
              </p>
              <p className="adm__num">
                <b>{stats && s ? pct(s.signedIn, s.newPlayers) : "–"}</b>
                <span>signed in</span>
              </p>
              <div className="admin__row">
                <a className="pbtn pbtn--outline" href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${l.name}`}>
                  Open
                </a>
                <PixelButton variant="outline" onClick={() => copy(link)} aria-label={`Copy the link for ${l.name}`}>
                  {copied === link ? "Copied" : "Copy link"}
                </PixelButton>
              </div>
            </li>
          );
        })}
      </ul>
      <form
        className="admin__fix"
        onSubmit={(e) => {
          e.preventDefault();
          if (from) copy(sourceLink(from));
        }}
      >
        <label className="admin__field">
          <span className="label">A link for somewhere else (a word, like "newsletter")</span>
          <input value={word} onChange={(e) => setWord(e.target.value)} maxLength={24} autoComplete="off" />
        </label>
        {from && <p className="admin__mono">{sourceLink(from)}</p>}
        <PixelButton type="submit" variant="outline" disabled={!from}>
          {from && copied === sourceLink(from) ? "Copied" : "Copy this link"}
        </PixelButton>
      </form>
    </Window>
  );
}
