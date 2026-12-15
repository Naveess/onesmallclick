// E4b part 2c: cosmetics.
//
//   GET  /api/cosmetics   → CosmeticsInfo: what you own and what you have on
//   POST /api/cosmetics   { slot, item } → put one on (item null = the default); only one you own
//
// You own a stop's cosmetics when you helped on the leg that arrived there this tour (mission_crew, the same rule as
// the passport stamps), plus any in cosmetics_extra. Gold foil (2c part 2) belongs to everyone who helped on the tour's
// first leg to arrive with Gold. The player is the account when signed in, else the device.

import { COSMETICS, FIRST_GOLD, NONE_IN_USE, SLOTS, cosmetic, type CosmeticPick, type CosmeticsInfo, type InUse } from "../shared/cosmetics";
import { readSession } from "./auth";
import { readDevice } from "./device";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return !origin || new URL(origin).host === new URL(request.url).host;
}

async function playerKey(request: Request, env: Env): Promise<string | null> {
  const deviceId = env.DEVICE_SECRET ? await readDevice(request, env.DEVICE_SECRET) : null;
  if (!deviceId) return null;
  const s = await readSession(request, env);
  return s ? `a:${s.account.id}` : deviceId;
}

const TOUR_START = `(SELECT MAX(id) FROM missions WHERE stop IS NULL OR stop = 'mars')`;

/** The tour's first leg to arrive with a Gold medal, or null. */
export async function firstGoldMission(env: Env): Promise<number | null> {
  const r = await env.DB.prepare(
    `SELECT MIN(id) AS id FROM missions WHERE medal = 'gold' AND arrived_at IS NOT NULL AND id >= ${TOUR_START}`,
  ).first<{ id: number | null }>();
  return r?.id ?? null;
}

/** Everything this player owns: their legs' stops' cosmetics this tour, and the extras. */
export async function ownedCosmetics(env: Env, key: string): Promise<string[]> {
  const db = env.DB;
  const [legs, extra] = await db.batch<{ id?: number; stop?: string | null; medal?: string | null; item?: string }>([
    db.prepare(
      `SELECT m.id, m.stop, m.medal FROM mission_crew c JOIN missions m ON m.id = c.mission_id
       WHERE c.player_key = ? AND m.arrived_at IS NOT NULL AND m.id >= ${TOUR_START}`,
    ).bind(key),
    db.prepare(`SELECT item FROM cosmetics_extra WHERE player_key = ?`).bind(key),
  ]);
  const stops = new Set(legs.results.map((r) => r.stop ?? "mars"));
  const owned = new Set(extra.results.map((r) => r.item!));
  for (const c of COSMETICS) if (c.stop && stops.has(c.stop)) owned.add(c.id);
  if (legs.results.some((r) => r.medal === "gold")) {
    const first = await firstGoldMission(env);
    if (first !== null && legs.results.some((r) => r.id === first)) owned.add(FIRST_GOLD);
  }
  return [...owned];
}

async function inUse(env: Env, key: string): Promise<InUse> {
  const row = await env.DB.prepare(`SELECT sky, trail, paint FROM cosmetics_in_use WHERE player_key = ?`)
    .bind(key)
    .first<InUse>();
  return row ? { sky: row.sky, trail: row.trail, paint: row.paint } : { ...NONE_IN_USE };
}

export async function cosmeticsRoute(request: Request, env: Env): Promise<Response> {
  const key = await playerKey(request, env);
  if (request.method === "GET") {
    if (!key) return json({ owned: [], inUse: NONE_IN_USE, firstGold: await firstGoldMission(env) } satisfies CosmeticsInfo);
    const [owned, on, firstGold] = await Promise.all([ownedCosmetics(env, key), inUse(env, key), firstGoldMission(env)]);
    // Something no longer owned (a reset, an account merge gone the other way) quietly shows the default.
    for (const slot of SLOTS) if (on[slot] && !owned.includes(on[slot]!)) on[slot] = null;
    return json({ owned, inUse: on, firstGold } satisfies CosmeticsInfo);
  }
  if (request.method !== "POST" || !sameOrigin(request)) return json({ error: "Not found" }, 404);
  if (!key) return json({ ok: false, reason: "no-device" }, 401);
  let pick: CosmeticPick;
  try {
    pick = (await request.json()) as CosmeticPick;
  } catch {
    return json({ ok: false, reason: "bad-request" }, 400);
  }
  if (!SLOTS.includes(pick?.slot)) return json({ ok: false, reason: "bad-slot" }, 400);
  if (pick.item !== null) {
    const c = cosmetic(pick.item);
    if (!c || c.slot !== pick.slot) return json({ ok: false, reason: "bad-item" }, 400);
    if (!(await ownedCosmetics(env, key)).includes(c.id)) return json({ ok: false, reason: "not-owned" }, 403);
  }
  const now = Date.now();
  // The slot is a fixed column name from SLOTS, never from the request text.
  const col = SLOTS[SLOTS.indexOf(pick.slot)];
  await env.DB.prepare(
    `INSERT INTO cosmetics_in_use (player_key, ${col}, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (player_key) DO UPDATE SET ${col} = excluded.${col}, updated_at = excluded.updated_at`,
  )
    .bind(key, pick.item, now)
    .run();
  return json({ ok: true, inUse: await inUse(env, key) });
}
