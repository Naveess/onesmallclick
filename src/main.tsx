import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Phase L1: the game is at /play. If the app is ever opened at / (an old installed app, local dev without the Worker), move it.
if (window.location.pathname === "/") window.history.replaceState(null, "", `/play${window.location.search}${window.location.hash}`);
// Phase S1: a crew link (/c/<code>) is read and the address tidied to "/play" before the first render.
import "./game/share";
import { App } from "./App";
import { CrashScreen, watchErrors } from "./components/CrashScreen";
import { startApp } from "./game/push";
import { startPlanetTheme } from "./game/planetTheme";
import { soundRouteChanged, startSound } from "./game/sound";
import { watchPath } from "./router";
import "./styles/fonts.css";
import "./styles/theme.css";
import "./styles/base.css";

watchErrors();
startPlanetTheme(); // prompt 347: the destination's colours, before the first render
startApp(); // the service worker and the install prompt (phase Q1b-2)
startSound(); // phase AU1: audio starts at the first tap
watchPath(soundRouteChanged);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CrashScreen>
      <App />
    </CrashScreen>
  </StrictMode>,
);
