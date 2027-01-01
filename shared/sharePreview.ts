// Which picture a crew link's preview shows (prompt 359). The Worker writes it into the page (worker/share.ts) and the
// share window shows the same one before you send it (src/components/ShareSheet.tsx), so the two can't disagree.

import { stop as campaignStop } from "./campaign";
import { LEG_FACTS } from "./content";
import { milestoneOf, parseMilestoneDetail } from "./milestones";
import { DETAIL_PATTERN, PREVIEW_IMAGES, previewImage, type Moment } from "./share";

/** The preview picture's path for a moment and its detail. `stopNow`: where the probe is heading. */
export function previewPath(moment: Moment, detail: string | null | undefined, stopNow: string): string {
  const d = detail && DETAIL_PATTERN.test(detail) ? detail : "";
  const fill: Record<string, string> = { stop: stopNow };
  if (moment === "milestone") {
    // "3" on the Mars leg, "ceres-3" on the others (E3).
    const at = parseMilestoneDetail(d);
    const m = at ? milestoneOf(at[0], at[1]) : undefined;
    if (m) fill.slug = m.slug;
  } else if (moment === "arrival" || moment === "branch") {
    if (campaignStop(d)) fill.stop = d;
  } else if (moment === "fact") {
    const [stop, n] = d.split("-");
    if (LEG_FACTS[stop]?.some((x) => String(x.n) === n)) fill.stop = stop;
  }
  const name = previewImage(moment, fill);
  return `/share/${(PREVIEW_IMAGES as readonly string[]).includes(name) ? name : "default"}.png`;
}
