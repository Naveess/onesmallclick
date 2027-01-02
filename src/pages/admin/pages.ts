import { useEffect, useState } from "react";
import type { MenuIconName } from "../../components/MenuIcon";

// Prompt 392: each admin page has its own address, in the part after # (which never reaches the server, so a player's
// key isn't in any request log): /admin is the Overview, /admin#flags the Flags page, /admin#players/a:12 one player,
// /admin#game/admin-maint one card on a page, /admin#saves/412 one save state.

export const ADMIN_PAGES = [
  { id: "overview", name: "Overview", icon: "earth" },
  { id: "players", name: "Players", icon: "helmet" },
  { id: "flags", name: "Flags", icon: "dish" },
  { id: "stats", name: "Stats", icon: "trophy" },
  { id: "messages", name: "Messages", icon: "mail" },
  { id: "community", name: "Community", icon: "crew" },
  { id: "game", name: "Game", icon: "probe" },
  { id: "saves", name: "Save states", icon: "log" },
] as const satisfies readonly { id: string; name: string; icon: MenuIconName }[];

export type AdminPageId = (typeof ADMIN_PAGES)[number]["id"];

export interface AdminPlace {
  page: AdminPageId;
  /** The player open on Players or Flags. */
  player: string | null;
  /** That player's tab on Players, as in /admin#players/a:12/fixes. */
  tab: string | null;
  /** On any other page: the card to jump to (its heading's id), as in /admin#game/admin-maint, or on Save states a save state's number. */
  spot: string | null;
}

export const adminHref = (page: AdminPageId, playerOrSpot?: string | null, tab?: string | null) =>
  `#${page}${playerOrSpot ? `/${encodeURIComponent(playerOrSpot)}${tab ? `/${tab}` : ""}` : ""}`;

function placeInUrl(): AdminPlace {
  const [id, ...rest] = window.location.hash.slice(1).split("/");
  const page = ADMIN_PAGES.find((p) => p.id === id)?.id ?? "overview";
  let player: string | null = null;
  if (page === "players" || page === "flags") {
    try {
      player = decodeURIComponent(rest[0] ?? "") || null;
    } catch {
      player = null;
    }
  }
  const spot = page !== "players" && page !== "flags" && (/^[a-z-]+$/.test(rest[0] ?? "") || (page === "saves" && /^\d{1,12}$/.test(rest[0] ?? ""))) ? rest[0] : null;
  const tab = page === "players" && player && /^[a-z]+$/.test(rest[1] ?? "") ? rest[1] : null;
  return { page, player, tab, spot };
}

export function goTo(page: AdminPageId, player?: string | null, tab?: string | null) {
  window.location.hash = adminHref(page, player, tab);
}

/** Where the address says we are. Links, goTo and the browser's Back all land here. */
export function useAdminPlace(): AdminPlace {
  const [place, setPlace] = useState(placeInUrl);
  useEffect(() => {
    let page = placeInUrl().page;
    const sync = () => {
      const next = placeInUrl();
      setPlace(next);
      if (next.page !== page) window.scrollTo(0, 0); // within Players and Flags, Split.tsx says where to
      page = next.page;
    };
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return place;
}

/** Brings the card in the address into view once it's on the page (most load their numbers first), and moves focus to it. */
export function useSpot({ page, spot }: AdminPlace, ready: boolean) {
  useEffect(() => {
    if (!spot || !ready || spot.startsWith("write") || /^\d/.test(spot)) return; // "write": the Discord card opens its form, which takes the focus; a number: the save state beside the list
    let tries = 0;
    const t = window.setInterval(() => {
      const heading = document.getElementById(spot);
      if (!heading && ++tries < 50) return;
      window.clearInterval(t);
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: "start" });
    }, 100);
    return () => window.clearInterval(t);
  }, [page, spot, ready]);
}
