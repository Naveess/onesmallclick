// AD1a (prompt 304): real 404s. The static assets answer an unknown path with the game's index.html (single-page-app
// mode), which used to go out as a 200: Google calls that a "soft 404", and every made-up address looked like a page.
// Now, when the answer for a path that isn't one of the game's screens is that index.html, the Worker sends the built
// 404 page (public/404.html, scripts/build-pages.mjs, "Lost in space") with a 404 status instead.

/** The game's own screens (src/App.tsx's switch; keep the two in step). Crew links (/c/...) are handled earlier. */
export const APP_ROUTES = new Set(["/play", "/kit", "/admin", "/log", "/map", "/upgrades", "/ranks", "/profile", "/sign-in", "/sign-in/confirm", "/unsubscribe"]);

/** The game's index.html carries its React mount point; no content page does. */
const SPA_MARK = '<div id="root">';

/** `res` as is, unless it's the game's index.html standing in for a missing page: then the 404 page, status 404. */
export async function pageOr404(request: Request, env: Env, path: string, res: Response): Promise<Response> {
  if (APP_ROUTES.has(path) || path.startsWith("/c/")) return res;
  if (request.method !== "GET" && request.method !== "HEAD") return res;
  if (!(res.headers.get("Content-Type") ?? "").includes("text/html")) return res;
  // A HEAD answer has no body to look at, so ask for the same path with GET.
  const look = request.method === "HEAD" ? await env.ASSETS.fetch(new Request(request.url, { method: "GET" })) : res.clone();
  if (!(await look.text()).includes(SPA_MARK)) return res;
  return notFoundPage(request, env);
}

/** The 404 page with a 404 status (AD1c: also for a journal day with no page). */
export async function notFoundPage(request: Request, env: Env): Promise<Response> {
  const page = await env.ASSETS.fetch(new Request(new URL("/404", request.url), { method: "GET" }));
  const headers = new Headers(page.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(request.method === "HEAD" ? null : page.body, { status: 404, headers });
}
