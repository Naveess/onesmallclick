// Local check of J1: a leg with two starts. Jupiter's milestones give their km per start ({"ceres": …, "vesta": …}),
// and the game uses the start the crew actually flew from. Flies a local game Mars → Ceres → Jupiter and
// Mars → Vesta → Jupiter, and checks "halfway" (and every milestone) is reached at that start's km, not the other's,
// on the server (what's recorded) and on screen (the flight view's next milestone, in headless Edge).
// Needs `npm run dev` (http://localhost:5173) and content/milestones/jupiter.json listed in shared/content.ts.
// Resets the local mission at the start and at the end.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = (process.argv[2] ?? "http://localhost:5173").replace(/\/$/, "");
const KEY = /^ADMIN_KEY\s*=\s*"?([^"\r\n]+)"?/m.exec(readFileSync(new URL("../.dev.vars", import.meta.url), "utf-8"))[1];
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX";
const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const jupiter = JSON.parse(readFileSync(new URL("../content/milestones/jupiter.json", import.meta.url), "utf-8"));
const campaign = JSON.parse(readFileSync(new URL("../content/campaign.json", import.meta.url), "utf-8"));
const legKm = campaign.stops.find((s) => s.id === "jupiter").distanceKm;

let failures = 0;
const check = (ok, what) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
  if (!ok) failures++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const gb = new Intl.NumberFormat("en-GB");
const admin = async (action, body) =>
  (
    await fetch(`${base}/api/admin/${action}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    })
  ).json();

function player() {
  const jar = new Map();
  const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const req = async (path, body) => {
    const res = await fetch(base + path, { method: body ? "POST" : "GET", headers: { Cookie: cookie(), Origin: base, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) {
      const kv = c.split(";")[0];
      jar.set(kv.slice(0, kv.indexOf("=")), kv.slice(kv.indexOf("=") + 1));
    }
    return res.json();
  };
  return { get: (p) => req(p), post: (p, b = {}) => req(p, b) };
}

// ---------- Headless Edge: what the flight view says is next ----------
const profile = mkdtempSync(join(tmpdir(), "osc-j1-"));
const edge = spawn(EDGE, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--window-size=390,844", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const wsUrl = await new Promise((resolve, reject) => {
  let buf = "";
  edge.stderr.on("data", (d) => {
    buf += d;
    const m = /DevTools listening on (ws:\/\/\S+)/.exec(buf);
    if (m) resolve(m[1]);
  });
  setTimeout(() => reject(new Error("Edge didn't start")), 15000);
});
const port = new URL(wsUrl).port;
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
const cdp = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (cdp.onopen = r));
let msgId = 0;
const pending = new Map();
cdp.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) (pending.get(m.id)(m), pending.delete(m.id));
};
const send = (method, params = {}) => new Promise((r) => (pending.set(++msgId, r), cdp.send(JSON.stringify({ id: msgId, method, params }))));
const evaluate = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
/**
 * Loads /play and measures the flight view's route line: where the next milestone's tick is and where the probe's
 * marker is (px from the line's start), and how many ticks are passed. Closes any arrival screen or moment first.
 */
async function routeOnScreen() {
  await send("Page.navigate", { url: `${base}/play` });
  for (let i = 0; i < 40; i++) {
    await wait(500);
    const got = await evaluate(`(() => {
      const next = document.querySelector(".flight__tick--next");
      const mini = document.querySelector(".flight__mini");
      if (!next || !mini) {
        // The arrival screen, a milestone moment or the new probe's reveal may be up first: close it.
        const close = [...document.querySelectorAll("button")].find((b) => /^(Back to the mission|Keep flying|Take the controls)$/.test(b.innerText.trim()));
        if (close) close.click();
        return null;
      }
      return {
        tick: parseFloat(next.style.left) + 1,
        probe: parseFloat(mini.style.left) + 12,
        line: parseFloat(document.querySelector(".flight__mars-dot").style.left) + 5,
        passed: document.querySelectorAll(".flight__tick--passed").length,
      };
    })()`);
    // Wait for a laid-out line: the first render can come before its positions are set.
    if (got && [got.tick, got.probe, got.line, got.passed].every(Number.isFinite)) return got;
  }
  return { error: String(await evaluate("document.body.innerText")).replace(/\s+/g, " ").slice(0, 160) };
}

// ---------- One flight: Mars → `via` → Jupiter ----------
async function fly(via, option) {
  await admin("reset", {});
  await admin("signal", { seconds: 40 * 3600 });
  const voters = [player(), player()];
  for (const v of voters) await v.get("/api/session");
  await admin("distance", { km: 480_000_000 });
  await wait(1500);
  let st = await admin("state");
  for (const v of voters) {
    const r = await v.post("/api/vote", { token: TOKEN, round: st.probe.vote.round, option });
    if (!r.ok) throw new Error(`a branch vote was refused (${JSON.stringify(r)}); locally, the network's 50 votes a day may be used up`);
  }
  await admin("close-vote", {});
  await wait(800);
  st = await admin("state");
  check(st.probe.stop === via, `the crew chose ${via}: Mars → ${via}, ${gb.format(st.probe.routeKm)} km`);
  await admin("distance", { km: st.probe.routeKm });
  await wait(1500);
  st = await admin("state");
  check(st.probe.stop === "jupiter" && st.probe.fromStop === via && st.probe.routeKm === legKm[via], `arrived at ${via} and set off for Jupiter: ${gb.format(st.probe.routeKm)} km`);

  const kmOf = (m, f) => (typeof m.km === "number" ? m.km : m.km[f]);
  const half = jupiter.milestones.find((m) => m.halfway);
  const halfKm = kmOf(half, via);
  check(Math.abs(halfKm - legKm[via] / 2) <= legKm[via] * 0.01, `halfway from ${via} is ${gb.format(halfKm)} km, half of ${gb.format(legKm[via])}`);

  // Every milestone, in order: just short of it isn't reached; at it, it is.
  for (const m of jupiter.milestones) {
    const km = kmOf(m, via);
    await admin("distance", { km: km - 1000 });
    await wait(1200);
    st = await admin("state");
    const before = st.probe.milestones.some((r) => r.n === m.n);
    if (m.halfway) {
      // On screen the next tick should sit on the probe (1,000 km away); the other start's km would put it
      // tens of millions of km further on, about 8% of the line.
      const r = await routeOnScreen();
      check(
        !r.error && r.passed === m.n - 1 && Math.abs(r.tick - r.probe) <= 2,
        r.error ? `on screen from ${via}: the flight view's route line didn't show; the page says: ${r.error}` : `on screen from ${via}: ${r.passed} tick passed, the next (halfway) tick at ${r.tick}px and the probe at ${r.probe}px of ${r.line}px`,
      );
    }
    await admin("distance", { km: km + 1 });
    await wait(1200);
    st = await admin("state");
    const after = st.probe.milestones.some((r) => r.n === m.n);
    check(!before && after, `milestone ${m.n}${m.halfway ? " (halfway)" : ""} reached at ${gb.format(km)} km from ${via}, not before`);
  }

}

try {
  await fly("ceres", 0);
  await fly("vesta", 1);
  // From Vesta, Ceres's halfway km (182 million) is well short of halfway: check it isn't counted there.
  const half = jupiter.milestones.find((m) => m.halfway);
  if (typeof half.km === "object") {
    // A quick second flight to Vesta's leg, stopping at Ceres's halfway km.
    await admin("reset", {});
    await admin("signal", { seconds: 40 * 3600 });
    const voters = [player(), player()];
    for (const v of voters) await v.get("/api/session");
    await admin("distance", { km: 480_000_000 });
    await wait(1500);
    let st = await admin("state");
    for (const v of voters) {
      const r = await v.post("/api/vote", { token: TOKEN, round: st.probe.vote.round, option: 1 });
      if (!r.ok) throw new Error(`a branch vote was refused (${JSON.stringify(r)}); locally, the network's 50 votes a day may be used up`);
    }
    await admin("close-vote", {});
    await wait(800);
    st = await admin("state");
    await admin("distance", { km: st.probe.routeKm });
    await wait(1500);
    await admin("distance", { km: half.km.ceres + 1 });
    await wait(1200);
    st = await admin("state");
    check(st.probe.fromStop === "vesta" && !st.probe.milestones.some((r) => r.n === half.n), `from Vesta, Ceres's halfway km (${gb.format(half.km.ceres)}) doesn't count as halfway (leg ${st.probe.fromStop} → ${st.probe.stop}, at ${gb.format(Math.round(st.probe.distanceKm))} km, reached ${st.probe.milestones.map((r) => r.n).join(",") || "none"})`);
  }
} finally {
  await admin("reset", {});
  cdp.close();
  edge.kill();
  await wait(500);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
}

console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
process.exit(failures ? 1 : 0);
