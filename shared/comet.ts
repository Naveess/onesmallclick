// Phase H3 (decision 43): the lucky comet. The server decides when one appears for each player, checks the catch,
// and doubles that player's tap power for a while. Every number is here, one line each, so it's easy to change.

/** Active play (tapping) between comets: a random time in this range, per player. */
export const COMET_EVERY_MIN_MS = 20 * 60_000;
export const COMET_EVERY_MAX_MS = 40 * 60_000;
/** A gap between tap batches longer than this isn't counted as active play. */
export const COMET_ACTIVE_GAP_MS = 10_000;
/** How long the comet takes to cross the flight view (it can be caught all that time). */
export const COMET_VISIBLE_MS = 8_000;
/** Extra time a catch is still accepted after the comet has gone, for a slow connection. */
export const COMET_GRACE_MS = 1_000;
/** What a catch gives: this long of tap power times `COMET_BOOST`. Auto-thrust isn't boosted; the tap cap still counts taps. */
export const COMET_BOOST_MS = 30_000;
export const COMET_BOOST = 2;
/** No comet when the signal has this little time left (the final countdown). */
export const COMET_NOT_IN_FINAL_S = 60;

/** A random wait (in active-play ms) before a player's next comet. */
export function nextCometAfter(random = Math.random()): number {
  return COMET_EVERY_MIN_MS + Math.floor(random * (COMET_EVERY_MAX_MS - COMET_EVERY_MIN_MS));
}
