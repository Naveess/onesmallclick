// E3: each leg's content, one file per stop and kind (content/milestones/, content/facts/, content/detours/).
// To add a leg, add its three files and one line for each below; `npm run check-leg <stop>` says what's missing.
// The app and the Worker both read these maps (Vite bundles the JSON), so no other code changes per leg.

import ceresDetoursRaw from "../content/detours/ceres.json";
import jupiterDetoursRaw from "../content/detours/jupiter.json";
import marsDetoursRaw from "../content/detours/mars.json";
import vestaDetoursRaw from "../content/detours/vesta.json";
import ceresFactsRaw from "../content/facts/ceres.json";
import jupiterFactsRaw from "../content/facts/jupiter.json";
import marsFactsRaw from "../content/facts/mars.json";
import vestaFactsRaw from "../content/facts/vesta.json";
import ceresMilestonesRaw from "../content/milestones/ceres.json";
import jupiterMilestonesRaw from "../content/milestones/jupiter.json";
import marsMilestonesRaw from "../content/milestones/mars.json";
import vestaMilestonesRaw from "../content/milestones/vesta.json";
import { milesInContent } from "./units";

// Phase M: every sentence a player reads gets its miles (shared/units.ts); source quotes stay as written.
const ceresDetours = milesInContent(ceresDetoursRaw);
const jupiterDetours = milesInContent(jupiterDetoursRaw);
const marsDetours = milesInContent(marsDetoursRaw);
const vestaDetours = milesInContent(vestaDetoursRaw);
const ceresFacts = milesInContent(ceresFactsRaw);
const jupiterFacts = milesInContent(jupiterFactsRaw);
const marsFacts = milesInContent(marsFactsRaw);
const vestaFacts = milesInContent(vestaFactsRaw);
const ceresMilestones = milesInContent(ceresMilestonesRaw);
const jupiterMilestones = milesInContent(jupiterMilestonesRaw);
const marsMilestones = milesInContent(marsMilestonesRaw);
const vestaMilestones = milesInContent(vestaMilestonesRaw);

/** A postcard's real NASA photo (prompts 95-97; shared/postcards.ts). */
export interface PostcardPhoto {
  nasaId: string;
  /** The cropped image in public/, e.g. /postcards/pia10368.jpg (596 x 368). */
  image: string;
  alt: string;
  /** The credit line, shown on the photo, as the caption gives it. */
  credit: string;
  /** Why we may use it (checked when it was picked). */
  licence: string;
  /** The photo's page in NASA's Image and Video Library. */
  source: string;
}

export interface MilestoneEntry {
  n: number;
  slug: string;
  name: string;
  /** Km from the start of the leg: one number, or one per start on a leg with two (J1: `{"ceres": …, "vesta": …}`). */
  km: number | Record<string, number>;
  title: string;
  fact: string;
  sub: string;
  /** The Halfway Crew badge's milestone on this leg. */
  halfway?: boolean;
  postcard?: PostcardPhoto;
}

export interface FactEntry {
  n: number;
  fact: string;
}

export interface DetourEntry {
  id: string;
  hours: number;
  label: string;
  result: string;
  fact: string;
  source: string;
}

/** Each leg's milestones, by the stop it flies to. */
export const LEG_MILESTONES: Record<string, MilestoneEntry[]> = {
  mars: marsMilestones.milestones,
  ceres: ceresMilestones.milestones,
  vesta: vestaMilestones.milestones,
  jupiter: jupiterMilestones.milestones,
};

/** Each stop's landing postcard photo (prompts 95-97). */
export const LEG_LANDING_POSTCARDS: Record<string, PostcardPhoto | undefined> = {
  mars: marsMilestones.landingPostcard,
  ceres: ceresMilestones.landingPostcard,
  vesta: vestaMilestones.landingPostcard,
  jupiter: undefined, // J2: the landing postcard is still to pick
};

/** Each destination's 30 facts (the Destination file). */
export const LEG_FACTS: Record<string, FactEntry[]> = {
  mars: marsFacts.facts,
  ceres: ceresFacts.facts,
  vesta: vestaFacts.facts,
  jupiter: jupiterFacts.facts,
};

/** Each leg's detours for the daily vote (the faster and steady options are shared: content/vote-options.json). */
export const LEG_DETOURS: Record<string, DetourEntry[]> = {
  mars: marsDetours.detours,
  ceres: ceresDetours.detours,
  vesta: vestaDetours.detours,
  jupiter: jupiterDetours.detours,
};
