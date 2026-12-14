// Phase H3 (decision 42): the mission news ticker. Real events only, from the server (GET /api/news); the app adds the
// current leg's facts and writes each line from content/news.json, in the player's KM | MI.

/** One line changes every this long (a line too long to fit stays up longer while it slides). */
export const NEWS_LINE_MS = 6_000;
/** How often an open page asks for fresh news (not while the tab is hidden). */
export const NEWS_REFRESH_MS = 120_000;
/** The edge keeps /api/news this long. */
export const NEWS_CACHE_S = 60;
/** How far back the news goes. */
export const NEWS_WINDOW_MS = 24 * 3_600_000;
/** A ping with less than this left counts as a save for the ticker (the signal's final hour). */
export const NEWS_SAVE_UNDER_S = 3_600;
/** Only players signed in and in today's top this many are named; everyone else is "a crew member". */
export const NEWS_NAMED_TOP = 10;

export type NewsItem =
  /** A mission log line (a milestone, a vote result, the signal restored...): its title, names already checked. */
  | { k: "log"; at: number; kind: string; text: string }
  /** A ping in the signal's final hour: seconds left, and who (null = not named). */
  | { k: "save"; at: number; leftS: number; name: string | null }
  /** Today's crew km so far (UTC), and whether it's the best day of this leg yet. */
  | { k: "today"; km: number; record: boolean }
  /** A country whose crew pushed for the first time today. */
  | { k: "country"; cc: string }
  /** Lucky comets caught today. */
  | { k: "comets"; n: number };

export interface NewsResult {
  items: NewsItem[];
  /** Server ms when it was put together. */
  at: number;
}
