import "./Sky.css";

interface SkyProps {
  /** Fixed to the viewport (a full page) or filling its positioned parent (a panel). */
  fixed?: boolean;
  /** Safe mode (1f): the grey, dimmed sky. */
  safe?: boolean;
  /** The milestone moment's warmer sky (1e). */
  milestone?: boolean;
  /** The dusk sky of the arrival (1k) and the landing burn (1o). */
  arrival?: boolean;
  /** Phase H1 (home v3 rule 1): in the light theme, a plain warm background with no cloud layer, so text never sits on clouds. */
  plainLight?: boolean;
  /** E4b part 2c: a cosmetic sky (its id, e.g. "mars-dust"), shown when no other sky (safe, milestone, arrival) is. */
  look?: string | null;
}

/** The night sky (or the daylight one in the light theme). Purely decorative. */
export function Sky({ fixed = false, safe = false, milestone = false, arrival = false, plainLight = false, look = null }: SkyProps) {
  const cosmetic = look && !safe && !milestone && !arrival ? `sky--${look}` : null;
  // Prompt 347: these skies keep their own colours; the plain one takes the planet's (src/game/planetTheme.ts).
  const own = (safe || milestone || arrival || cosmetic) && "sky--own";
  const classes = ["sky", own, fixed && "sky--fixed", plainLight && "sky--plain-light", safe && "sky--safe", milestone && "sky--milestone", arrival && "sky--arrival", cosmetic]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={classes} aria-hidden="true">
      <div className="sky__nebula" />
      <div className="sky__stars sky__stars--far" />
      <div className="sky__stars sky__stars--near" />
    </div>
  );
}
