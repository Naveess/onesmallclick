// Phase L1 (prompts 178-179): the landing page at / and its live numbers. Design group 4; docs/plan.md "L".
//
//   GET /              the landing page (public/landing.html, built by scripts/landing.mjs) for anyone who hasn't
//                      played; anyone with a device cookie goes straight to /play (a server redirect, so no flash).
//                      /?about always shows the landing; the game's own switches (?feedback, ?crew, ?ads) go to /play.
//   GET /landing       → / (the built file's own address)
//   GET /api/landing   { crew, dest, probe, toGoKm, arrivalAt, countries } real numbers only, cached 60 s at the edge.

import { readDevice } from "./device";
import { contentPage } from "./share";
import { topRows } from "./boards";

/** Query switches that belong to the game, so a link like /?feedback still opens it at /play. */
const GAME_PARAMS = ["feedback", "crew", "ads", "crash"];
const CACHE_S = 60;

export interface LandingStats {
  /** Players (accounts, or devices for guests) with km today, UTC. */
  crew: number;
  dest: string;
  probe: string;
  toGoKm: number;
  /** The arrival estimate at today's pace; null while it can't be given (paused, in orbit). */
  arrivalAt: number | null;
  /** Today's top countries (signed-in crew only, like /ranks). */
  countries: { cc: string; km: number }[];
}

function redirect(to: string): Response {
  return new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "no-store" } });
}

export async function home(request: Request, env: Env, url: URL): Promise<Response> {
  const q = url.searchParams;
  if (!q.has("about")) {
    if (GAME_PARAMS.some((k) => q.has(k))) return redirect(`/play${url.search}`);
    const played = env.DEVICE_SECRET ? await readDevice(request, env.DEVICE_SECRET) : null;
    if (played) return redirect(`/play${url.search}`);
  }
  const res = await contentPage(new Request(new URL("/landing", url), request), env, url);
  const headers = new Headers(res.headers);
  // Always ask again, so someone who has since played gets the redirect instead of a stored landing page.
  headers.set("Cache-Control", "no-cache");
  headers.set("Vary", "Cookie");
  return new Response(res.body, { status: res.status, headers });
}

export async function landingApi(env: Env, url: URL, stats: () => Promise<{ day: string; dest: string; probe: string; toGoKm: number; arrivalAt: number | null }>): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const key = new Request(new URL("/api/landing", url).toString(), { method: "GET" });
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    const s = await stats();
    const [crewRow, countries] = await Promise.all([
      env.DB.prepare(`SELECT COUNT(DISTINCT COALESCE(account_id, device_id)) AS n FROM daily_km WHERE day = ? AND km > 0`)
        .bind(s.day)
        .first<{ n: number }>(),
      topRows(env, "countries", s.day),
    ]);
    const body: LandingStats = {
      crew: crewRow?.n ?? 0,
      dest: s.dest,
      probe: s.probe,
      toGoKm: s.toGoKm,
      arrivalAt: s.arrivalAt,
      countries: countries.slice(0, 5).map((r) => ({ cc: r.cc ?? "", km: Math.round(r.km) })),
    };
    const res = Response.json(body, { headers: { "Cache-Control": `public, max-age=${CACHE_S}` } });
    await cache.put(key, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    console.log("landing stats failed", String(err).slice(0, 200));
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
