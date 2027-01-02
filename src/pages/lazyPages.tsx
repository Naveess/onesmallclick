import { Suspense, lazy, type ComponentType } from "react";

// Prompts 293-294 (Impeccable optimize): pages a player doesn't need to open /play load as their own files, so the
// first download is smaller. /admin and /kit load only when opened. The other tabs (Upgrades, Map, Log, Ranks, Profile) are
// fetched quietly once the game has loaded (preloadTabs, from GamePage); once a page's file is here it renders at once,
// with no empty frame, because the wrapper below skips React.lazy's suspend after the preload.

type Page = ComponentType & { preload: () => Promise<unknown> };

function lazyPage(load: () => Promise<ComponentType>): Page {
  let ready: ComponentType | null = null;
  let loading: Promise<ComponentType> | null = null;
  const start = () =>
    (loading ??= load().then((c) => {
      ready = c;
      return c;
    }));
  const Lazy = lazy(() => start().then((c) => ({ default: c })));
  const page = () => {
    const Ready = ready;
    if (Ready) return <Ready />;
    return (
      <Suspense fallback={null}>
        <Lazy />
      </Suspense>
    );
  };
  page.preload = start;
  return page;
}

export const AdminPage = lazyPage(() => import("./AdminPage").then((m) => m.AdminPage));
export const KitPage = lazyPage(() => import("./KitPage").then((m) => m.KitPage));
export const MapPage = lazyPage(() => import("./MapPage").then((m) => m.MapPage));
export const LogPage = lazyPage(() => import("./LogPage").then((m) => m.LogPage));
export const RanksPage = lazyPage(() => import("./RanksPage").then((m) => m.RanksPage));
export const UpgradesPage = lazyPage(() => import("./UpgradesPage").then((m) => m.UpgradesPage));
export const ProfilePage = lazyPage(() => import("./ProfilePage").then((m) => m.ProfilePage));

/** Liftoff (docs/plan.md "LO"), while it's behind ?look=liftoff: GamePage shows the usual look until its file is here. */
export let LiftoffStage: typeof import("../liftoff/LiftoffStage").LiftoffStage;
export const loadLiftoff = () => import("../liftoff/LiftoffStage").then((m) => void (LiftoffStage = m.LiftoffStage));

let preloaded = false;

/** Fetch the other tabs' files in the background, once, when the browser is idle after the game has loaded. */
export function preloadTabs() {
  if (preloaded) return;
  preloaded = true;
  const go = () => {
    for (const p of [UpgradesPage, MapPage, LogPage, RanksPage, ProfilePage]) p.preload().catch(() => {});
  };
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
    .requestIdleCallback;
  if (idle) idle(go, { timeout: 4000 });
  else window.setTimeout(go, 2000);
}
