# V1 visibility audit (prompt 236, 15 Dec 2026)

The "before" state for V1 (docs/plan.md, "V1: Visibility"). Measured locally on the dev server with headless Edge: every visible element that holds text, listed when its text is **under 14px**, or when it's a **number under 20px**. Measured at 375, 390 and 1440 wide, in both themes; the tables below merge 390 and 1440 (375 matched 390 on every page). Screenshots in `before/`: each page at 390 dark and 1440 light (cut to 128 colours to keep them small), plus the /kit number font test (`digits-*`).

## What it found

- **Nearly all small text is 13px Pixelify Sans:** labels, notes, links, the tab bar, the flight view's labels, the footer. 98 of the 145 groups below are 13px, 21 are 12px and 3 are 10px.
- **Numbers sit at 15–18px in VT323** (prices, owned counts, the crew goal, the vote timer, the flight speed, the fact number), and numbers inside sentences and labels are **13px Pixelify Sans**.
- **The 2 and the 5:** the /kit test (`before/digits-*.png`) shows the worst case isn't only VT323. **Pixelify Sans, the font for all text, draws 2 and 5 as near-identical S shapes**, so every number in a label or sentence ("1 more for Crew Recruit", "Thu 00:42 UTC", "25 km") has the problem too. Whatever font wins the test should also be used for digits inside Pixelify text (a `unicode-range` font for 0–9 only can do that without touching the letters).
- **No sideways scroll** on any page at 375 or 390. At 1440, /map still scrolls sideways (already on docs/todo.md).
- **Not covered automatically:** the shop sheet, dialogs (share kit, sign-in, inbox, welcome back), the landing burn and arrival screens, and /admin's other tabs. They use the same classes and sizes as the pages above. Step 2 checks them by hand.

## By page

### /play (game home)

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 13px | Pixelify Sans | text | `a` | How to play | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `alerts__label` | BRING YOUR CREW | 390, 1440 |
| 13px | Pixelify Sans | text | `alerts__small` | No recruits yet. 1 more for Crew Recruit | 390, 1440 |
| 13px | Pixelify Sans | text | `beta__label` | Early access | 390, 1440 |
| 13px | Pixelify Sans | text | `button` | Light mode | 390, 1440 |
| 13px | Pixelify Sans | number | `clicks__all` | 0 | 390, 1440 |
| 13px | Pixelify Sans | text | `clicks__badge` | Steady Finger | 390, 1440 |
| 13px | Pixelify Sans | text | `clicks__label` | You’ve clicked | 390, 1440 |
| 13px | Pixelify Sans | text | `clicks__when` | today | 390, 1440 |
| 13px | Pixelify Sans | text | `dest__label` | Destination file · | 390, 1440 |
| 13px | Pixelify Sans | text | `dest__next` | Next fact at | 390, 1440 |
| 13px | Pixelify Sans | text | `flight__beacon-label` | NEXT · PAST THE MOON | 390, 1440 |
| 13px | Pixelify Sans | text | `flight__branch` | Ceres | 390, 1440 |
| 13px | Pixelify Sans | text | `flight__eta-label` | ETA | 1440 |
| 13px | Pixelify Sans | text | `flight__far-label` | Ceres? | 390, 1440 |
| 13px | Pixelify Sans | text | `flight__id` | OSC-1 | 390, 1440 |
| 13px | Pixelify Sans | text | `flight__strip-label` | EARTH | 390, 1440 |
| 13px | Pixelify Sans | text | `game-head__about` | About | 390 |
| 13px | Pixelify Sans | text | `game-head__guest` | Guest · Save progress | 390 |
| 13px | Pixelify Sans | text | `game-head__sub` | · | 390, 1440 |
| 13px | Pixelify Sans | text | `goal__label` | Crew goal today | 390, 1440 |
| 13px | Pixelify Sans | text | `goal__note` | Reach it together and everyone who pushe | 390, 1440 |
| 13px | Pixelify Sans | text | `here-now__word` | here now | 390, 1440 |
| 13px | Pixelify Sans | text | `local-time` | Thu 00:42 UTC | 390, 1440 |
| 13px | Pixelify Sans | text | `nowrap` | Probe | 390, 1440 |
| 13px | Pixelify Sans | text | `signal__streak` | Ping today to start a streak | 390, 1440 |
| 13px | Pixelify Sans | text | `signal__when` | runs out | 390, 1440 |
| 13px | Pixelify Sans | text | `span` | crew pushing | 390, 1440 |
| 13px | Pixelify Sans | text | `tabbar__item` | Mission | 390 |
| 13px | Pixelify Sans | text | `thrust__hint` | tap to push | 390 |
| 13px | Pixelify Sans | text | `today__why` | Every tap moves the probe for everyone | 390, 1440 |
| 13px | Pixelify Sans | text | `vote__foot` | Be the first to vote today | 390, 1440 |
| 13px | Pixelify Sans | text | `vote__label` | Crew vote | 390, 1440 |
| 15px | VT323 | number | `dock__owned` | 0 | 390 |
| 15px | VT323 | number | `num` | 1,500 | 390, 1440 |
| 16px | VT323 | number | `pace__gap` | 234.6 days to make up | 390, 1440 |
| 16px | Pixelify Sans | number | `pbtn` | X | 390, 1440 |
| 17px | VT323 | number | `dock__price` | 150 | 390 |
| 17px | VT323 | number | `flight__info-num` | 4 | 390 |
| 18px | VT323 | number | `ad-slot__box` | AD SLOT · | 390 |
| 18px | VT323 | number | `crew-card__url` | localhost:5173/c/rybrrq | 390, 1440 |
| 18px | VT323 | number | `dest__n` | Fact | 390, 1440 |
| 18px | VT323 | number | `flight__chev` | ››› | 390 |
| 18px | VT323 | number | `flight__speed` | 21.00 km/s | 390 |
| 18px | VT323 | number | `goal__nums` | 330 of 20,000 km | 390, 1440 |
| 18px | VT323 | number | `vote__left` | 23:10:40 left | 390 |

### / (landing)

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 13px | Pixelify Sans | text | `land-foot__line` | OneSmallClick · a free browser game · on | 390, 1440 |
| 13px | Pixelify Sans | text | `land-scene__tag` | OSC-1 | 390 |
| 13px | Pixelify Sans | text | `land-tour__note` | first stop | 390, 1440 |
| 13px | Pixelify Sans | text | `span` | Cold-gas jets | 390, 1440 |
| 14px | VT323 | number | `postcard__credit` | NASA | 390, 1440 |
| 15px | Pixelify Sans | number | `land-social__link` | X | 390, 1440 |
| 16px | VT323 | number | `postcard__no` | POSTCARD 01 | 390, 1440 |

### /map

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 12px | Pixelify Sans | text | `map__beyond-title` | INTERSTELLAR SPACE | 390, 1440 |
| 12px | Pixelify Sans | text | `map__kicker` | STAR CHART | 390, 1440 |
| 12px | Pixelify Sans | text | `map__line` | NEXT STOP | 390, 1440 |
| 12px | Pixelify Sans | text | `map__tech` | Dust filters | 390, 1440 |
| 13px | Pixelify Sans | text | `a` | How to play | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `beta__label` | Early access | 390, 1440 |
| 13px | Pixelify Sans | text | `button` | Light mode | 390, 1440 |
| 13px | Pixelify Sans | text | `game-head__about` | About | 390 |
| 13px | Pixelify Sans | text | `game-head__guest` | Guest · Save progress | 390 |
| 13px | Pixelify Sans | text | `game-head__sub` | · | 390, 1440 |
| 13px | Pixelify Sans | text | `here-now__word` | here now | 390, 1440 |
| 13px | Pixelify Sans | text | `map__beyond-line` | Past the heliopause, only stars. | 390, 1440 |
| 13px | Pixelify Sans | text | `map__name` | Earth | 390, 1440 |
| 13px | Pixelify Sans | text | `nowrap` | Probe | 390, 1440 |
| 13px | Pixelify Sans | text | `tabbar__item` | Mission | 390 |
| 18px | VT323 | number | `map__day` | Day 1 of ~30 | 390, 1440 |
| 18px | VT323 | number | `map__sub` | OSC-1 · Day 1 of ~30 to Mars | 390 |

### /ranks

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 12px | Pixelify Sans | text | `ranks__sub` | Distance pushed today · resets | 390, 1440 |
| 13px | Pixelify Sans | text | `a` | Sign in with Google | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `beta__label` | Early access | 390, 1440 |
| 13px | Pixelify Sans | text | `button` | Light mode | 390, 1440 |
| 13px | Pixelify Sans | text | `game-head__about` | About | 390 |
| 13px | Pixelify Sans | text | `game-head__guest` | Guest · Save progress | 390 |
| 13px | Pixelify Sans | text | `game-head__sub` | · | 390, 1440 |
| 13px | Pixelify Sans | text | `here-now__word` | here now | 390, 1440 |
| 13px | Pixelify Sans | text | `nowrap` | Probe | 390, 1440 |
| 13px | Pixelify Sans | text | `ranks__note` | Nobody signed in has pushed yet today. T | 390, 1440 |
| 13px | Pixelify Sans | text | `tabbar__item` | Mission | 390 |

### /profile

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 10px | Pixelify Sans | text | `profile__badge-how` | Sign in before 30 Jan to get it | 390, 1440 |
| 10px | Pixelify Sans | text | `profile__stat-label` | TOTAL PUSHED | 390, 1440 |
| 12px | Pixelify Sans | text | `a` | the OneSmallClick Discord | 390, 1440 |
| 12px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 12px | Pixelify Sans | text | `profile__badge-name` | Early Beta | 390, 1440 |
| 12px | Pixelify Sans | text | `profile__label` | BADGES · | 390, 1440 |
| 12px | Pixelify Sans | text | `profile__note` | We couldn't load your profile. Please re | 390, 1440 |
| 12px | Pixelify Sans | number | `profile__streak` | 0 | 390, 1440 |
| 12px | Pixelify Sans | text | `span` | PING HISTORY · LAST 30 DAYS | 390, 1440 |
| 12px | Pixelify Sans | text | `stamp__name` | MARS | 390, 1440 |
| 13px | Pixelify Sans | text | `a` | How to play | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `beta__label` | Early access | 390, 1440 |
| 13px | Pixelify Sans | text | `button` | Light mode | 390, 1440 |
| 13px | Pixelify Sans | text | `game-head__about` | About | 390 |
| 13px | Pixelify Sans | text | `game-head__guest` | Guest · Save progress | 390 |
| 13px | Pixelify Sans | text | `game-head__sub` | · | 390, 1440 |
| 13px | Pixelify Sans | text | `here-now__word` | here now | 390, 1440 |
| 13px | Pixelify Sans | text | `li` | Your km, badges and stamps on any device | 390, 1440 |
| 13px | Pixelify Sans | text | `nowrap` | Probe | 390, 1440 |
| 13px | Pixelify Sans | text | `tabbar__item` | Mission | 390 |

### /log

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 10px | Pixelify Sans | text | `log__kind` | VOTE OPEN | 390, 1440 |
| 12px | Pixelify Sans | text | `log__sub` | Everything the crew has decided and seen | 390, 1440 |
| 13px | Pixelify Sans | text | `a` | How to play | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `beta__label` | Early access | 390, 1440 |
| 13px | Pixelify Sans | text | `button` | Light mode | 390, 1440 |
| 13px | Pixelify Sans | text | `game-head__about` | About | 390 |
| 13px | Pixelify Sans | text | `game-head__guest` | Guest · Save progress | 390 |
| 13px | Pixelify Sans | text | `game-head__sub` | · | 390, 1440 |
| 13px | Pixelify Sans | text | `here-now__word` | here now | 390, 1440 |
| 13px | Pixelify Sans | text | `log__body` | Swing by a passing asteroid for a close- | 390, 1440 |
| 13px | Pixelify Sans | text | `log__note` | Nothing else in the log yet. Today's vot | 390, 1440 |
| 13px | Pixelify Sans | text | `nowrap` | Probe | 390, 1440 |
| 13px | Pixelify Sans | text | `tabbar__item` | Mission | 390 |
| 18px | VT323 | number | `log__day` | DAY | 390, 1440 |

### /how-to-play

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 12px | Pixelify Sans | text | `beta-note__title` | Early access | 390, 1440 |
| 12px | Pixelify Sans | text | `page__label` | HOW TO PLAY | 390, 1440 |
| 13px | Pixelify Sans | text | `a` | Play | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `page__note` | OneSmallClick is still being built, so p | 390, 1440 |
| 13px | Pixelify Sans | text | `page__theme` | Light mode | 390, 1440 |
| 13px | Pixelify Sans | text | `step__text` | Every tap from every player pushes the s | 390, 1440 |
| 18px | VT323 | number | `milestones__km` | 384,400 km / 238,855 mi | 390, 1440 |

### /destinations/mars (content page)

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 12px | Pixelify Sans | text | `a` | NASA: Mars facts | 390, 1440 |
| 12px | Pixelify Sans | text | `dest-fact__source` | Source: | 390, 1440 |
| 12px | Pixelify Sans | text | `page__label` | DESTINATION FILE · MARS | 390, 1440 |
| 13px | Pixelify Sans | text | `a` | Play | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `page__note` | While the crew flies OSC-1 to Mars, the  | 390, 1440 |
| 13px | Pixelify Sans | text | `page__theme` | Light mode | 390, 1440 |
| 14px | Pixelify Sans | number | `pbtn` | X | 390, 1440 |
| 18px | VT323 | number | `dest-fact__n` | Fact 1 of 30 | 390, 1440 |

### /privacy

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 12px | Pixelify Sans | text | `page__label` | PRIVACY | 390, 1440 |
| 13px | Pixelify Sans | text | `a` | Play | 390, 1440 |
| 13px | Pixelify Sans | number | `a` | X | 390, 1440 |
| 13px | Pixelify Sans | text | `page__note` | The short version: a random id for your  | 390, 1440 |
| 13px | Pixelify Sans | text | `page__theme` | Light mode | 390, 1440 |

### /admin (Players tab)

| Size | Font | Kind | Class | Example | Widths |
|---|---|---|---|---|---|
| 12px | Pixelify Sans | text | `label` | Name, email, account or device id, crew  | 390, 1440 |
| 13px | Pixelify Sans | text | `admin__tab` | Players | 390 |
| 16px | VT323 | number | `admin__player-meta` | today | 390, 1440 |


## After step 2a (prompt 239)

Screenshots in `after/` (390 dark, 1440 light). `node scripts/check-visibility.mjs` passes on every page above at 375 and 1440: nothing under 14px outside the flight view, no number standing on its own under 20px, no sideways scroll on a phone, and THRUST's label clear of the dock at 375 × 812 (107px; it was 112px before). Digits are Jersey 10 everywhere.

## After step 2b (prompts 242-244)

The text-size setting (Normal / Large / Larger, on the profile) and the contrast pass (decision 62: 7:1 under 16px, 4.5:1 otherwise). `node scripts/check-visibility.mjs` now measures contrast too, and passes on every page in dark at 375 and light at 1440. Eight text colours were nudged, with Nav's OK (docs/plan.md, V1). Screenshots in `after-2b/`.
