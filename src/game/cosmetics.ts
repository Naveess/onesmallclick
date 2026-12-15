import { useSyncExternalStore } from "react";
import { NONE_IN_USE, SLOTS, WIRED, type CosmeticSlot, type CosmeticsInfo, type InUse } from "../../shared/cosmetics";

// E4b part 2c: what you own and have on. Kept in this browser too (osc-cosmetics), so the sky and trail are right from
// the first paint; the server (GET /api/cosmetics) has the final word, once a page load and after a pick or an arrival.

const STORAGE_KEY = "osc-cosmetics";

interface State {
  owned: string[];
  inUse: InUse;
  /** The tour's first Gold leg (its helpers own Gold foil). */
  firstGold: number | null;
  /** The server has answered this page load. */
  loaded: boolean;
}

function readSaved(): InUse {
  try {
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<InUse> | null;
    if (!v) return { ...NONE_IN_USE };
    const out = { ...NONE_IN_USE };
    for (const s of SLOTS) if (typeof v[s] === "string") out[s] = v[s]!;
    return out;
  } catch {
    return { ...NONE_IN_USE };
  }
}

let state: State = { owned: [], inUse: readSaved(), firstGold: null, loaded: false };
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

function set(next: State) {
  state = next;
  try {
    if (SLOTS.every((s) => next.inUse[s] === null)) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(next.inUse));
  } catch {
    // storage blocked: this page still has it
  }
  listeners.forEach((fn) => fn());
}

/** Ask the server again (a page load, an arrival, signing in). */
export function refreshCosmetics(): Promise<void> {
  loading = fetch("/api/cosmetics", { cache: "no-store", credentials: "same-origin" })
    .then((r) => (r.ok ? (r.json() as Promise<CosmeticsInfo>) : Promise.reject(new Error(String(r.status)))))
    .then((c) => set({ owned: c.owned, inUse: c.inUse, firstGold: c.firstGold ?? null, loaded: true }))
    .catch(() => {});
  return loading;
}

/** Put one on (null = the slot's default). Shows at once; the server keeps it for your other devices. */
export async function pickCosmetic(slot: CosmeticSlot, item: string | null): Promise<boolean> {
  const before = state;
  set({ ...state, inUse: { ...state.inUse, [slot]: item } });
  try {
    const r = await fetch("/api/cosmetics", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slot, item }),
    });
    if (!r.ok) throw new Error(String(r.status));
    const { inUse } = (await r.json()) as { inUse: InUse };
    set({ ...state, inUse });
    return true;
  } catch {
    set(before);
    return false;
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!loading) void refreshCosmetics();
  return () => listeners.delete(fn);
}

export function useCosmetics(): State {
  return useSyncExternalStore(subscribe, () => state);
}

/** What to show in a slot: the one you have on, if the game can draw it yet. */
export function shown(inUse: InUse, slot: CosmeticSlot): string | null {
  const id = inUse[slot];
  return id && WIRED.has(id) ? id : null;
}
