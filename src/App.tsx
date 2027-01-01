import { GamePage } from "./pages/GamePage";
import { AdminPage, KitPage, LogPage, MapPage, ProfilePage, RanksPage, UpgradesPage } from "./pages/lazyPages";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ConfirmPage, SignInPage, UnsubscribePage } from "./pages/SignInPage";
import { usePath } from "./router";

// The Worker serves index.html for every path (not_found_handling in wrangler.jsonc)
// and the app picks the page from the URL (see router.ts).
export function App() {
  const path = usePath();
  // A crew link (phase S1) is the game. A good one is already tidied to "/play" by game/share.ts; a mistyped one plays too.
  if (path.startsWith("/c/")) return <GamePage />;
  // AD1a: worker/notfound.ts APP_ROUTES lists these screens too, so other paths get a real 404; keep the two in step.
  switch (path) {
    // Phase L1: the game lives at /play; / is the landing page (the Worker serves it). main.tsx moves "/" to "/play".
    case "/play":
    case "/":
      return <GamePage />;
    case "/kit":
      return <KitPage />;
    case "/admin":
      return <AdminPage />;
    case "/log":
      return <LogPage />;
    case "/map":
      return <MapPage />;
    case "/upgrades":
      return <UpgradesPage />;
    case "/ranks":
      return <RanksPage />;
    case "/profile":
      return <ProfilePage />;
    case "/sign-in":
      return <SignInPage />;
    case "/sign-in/confirm":
      return <ConfirmPage />;
    case "/unsubscribe":
      return <UnsubscribePage />;
    default:
      return <NotFoundPage />;
  }
}
