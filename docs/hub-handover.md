# OneSmallClick: handover for a new plan (synced with the hub's 29 Dec plan, prompt 321)

For Claude on claude.ai (the hub chat), to plan the next stretch. **Read it from GitHub:** repository `Naveess/onesmallclick` (private), branch `main`, file `docs/hub-handover.md`. Read docs/art.md next. Every file below is in the same repository, so nothing needs uploading:

| File | What it is |
|---|---|
| docs/todo.md | The list |
| docs/plan.md | Every phase and decision |
| docs/changelog.md | One line per change, newest last |
| docs/rehearsal.md | The 16 Jan run sheet |
| docs/brief.md | What the game is |
| CLAUDE.md | The standing rules and what's live |

**After planning:** give Nav the new plan as text, for Claude Code to copy into docs/plan.md and docs/todo.md. Nobody edits the repository from claude.ai.

## Where things stand

- **Live:** https://onesmallclick.io, version e1486d9e, tag `p317-live`, deployed 28 Dec (prompt 318: the four later trails wired in; engine strips tried and dropped, docs/art.md). Everything built is live. The newest migration is 0029, so the next one is 0030.
- **Launch:** Saturday 30 January 2027. The launch wipe runs at 00:00 UTC and puts the probe back at Earth. Steps: docs/todo.md "Launch day".
- **Full backup:** `../onesmallclick-backups/full-2026-12-28/`, also on Drive › "OneSmallClick full backups". It holds:
  - the encrypted D1 database
  - the newest game and player save states
  - a git bundle of every branch and tag
  - the art zip and the PixelLab masters
  - a README
- **AdSense:** a new review was requested on 29 Dec.
- **Prompts:** the next one is 322.

## Done since the last hub plan ("Plan to launch", prompt 300, 22 Dec)

- **28 Dec (prompts 316-318):** this handover, a full backup (full-2026-12-28), and the pixel art pass (live as e1486d9e).

- **J3:** Jupiter's link previews and the Storm-band sky (prompt 302).
- **AD1a:** the sitemap, canonical links, the footer's destination links and real 404s (prompt 305). Search Console is set up and the sitemap submitted (Nav).
- **AD1b:** deeper pages for every milestone and destination, plus /tour, /faq and /about (prompts 308 and 310).
- **AD1c:** the mission journal at /journal (prompt 313). Its daily pages fill in by themselves from launch day, and the first post, "Why I built OneSmallClick", is live.
- **The beta's Mars arrival:** the beta probe won't reach Mars before launch on its own (forecast 12 Feb). So it becomes a **live rehearsal on Sat 16 Jan, 19:00–20:00 UK**, using "Start the landing burn now" in /admin. The run sheet is docs/rehearsal.md.
- **Prompt 314** (live in prompt 315):
  - The landing page's Start pushing button is darker, for contrast.
  - The /play speed line no longer wraps on phones.
  - Ceres's Salt-glow sky and Vesta's Basalt-grey paint are drawn and in the game.

## Dates already fixed

| When | What | Who |
|---|---|---|
| To 10 Jan | Nothing to build. Trail arrival lines, rclone's own Google client id, the ICO check, phone checks, journal posts, launch clips. | Nav |
| 11–15 Jan | Rehearsal prep: the big-moment checks, one local landing run to OSC-2, a read-only look at the live /admin, `npm run backup -- pre-rehearsal`. | Claude |
| 11–15 Jan | Announce the rehearsal (8pm UK = 3pm New York, 12pm Los Angeles, 9pm Paris). | Nav |
| Sat 16 Jan, 19:00 UK | Live rehearsal: a 60-minute landing burn, then landing, the Bronze medal, the Mars-dust sky and Red dust trail, the Ceres-or-Vesta vote and OSC-2. | Nav and Claude |
| 17–24 Jan | Fixes, and the journal post "The dress rehearsal": Claude drafts, Nav approves. | Claude, Nav |
| 25–29 Jan | No new features: fresh full backup, live load test (Nav's OK), launch checklist, launch posts. | Claude, Nav |
| Sat 30 Jan, 00:00 UTC | `npm run backup -- pre-launch`, the launch wipe in /admin, then a "Launch day" journal post. | Nav (or Claude when asked) |
| After launch | Redeploy once after `endsAt`. Check the 00:05 UTC daily save state. | Claude |
| Mid-February | Check Search Console's indexed pages. | Nav |
| February, March | Plan, then build, Europa and Ganymede (docs/plan.md "EG"). | Claude, Nav |

## After launch, the probe's route sets the deadlines

At the current pace, from the wipe:

| When | Arrival | What it needs |
|---|---|---|
| ~1 Mar | Mars | All ready (art 14 of 14). |
| ~end of Mar | Ceres or Vesta | Content and cosmetics ready. The only stand-in art is the engine strips. |
| ~end of Apr | Jupiter | Content, postcards, previews and the Storm-band sky ready. |

**Jupiter's branch vote (Europa or Ganymede) needs both legs' content before ~end of April.** That is the next big content phase, like J: per stop, milestones, 30 facts, 8 or more detours, NASA postcards with credits, link previews, upgrade names and planet tech.

- Europa's cosmetic is the Ice-crack paint, drawn in code.
- Ganymede's is the Aurora trail. The art is made; it only needs wiring.
- Ganymede's planet tech (`safeAuto`) isn't wired yet.

Saturn and Titan come after that.

## Still open: Nav to do

- **rclone needs its own Google client id** before rclone's shared one stops working "during 2026", or the backups' Drive upload fails. About 15 minutes; Claude can walk you through it (docs/todo.md "Nav to do").
- **AdSense:** review requested again 29 Dec (if turned down, ask again around late February). Once it's approved, do the four dashboard steps in docs/plan.md "Phase 9b as built", approve the wording in content/ads.json, and Claude turns ads on.
- **The crew-email opt-in wording:** check it against the ICO's direct marketing checklist (PECR/GDPR).
- **The O1 phone checks:** the social links, /admin sign-in as onesmallclick@gmail.com, and mail forwarding.
- **Still waiting on:** the MSSS and Dawn replies about two postcard photos.

## Build ideas not yet planned (each needs its own plan and OK)

- **Content:** Europa and Ganymede before ~end of April, then Saturn and Titan.
- **Engine strips** for the later probes: optional, about 20 PixelLab generations. See docs/art.md.
- **F3:** hold THRUST for a slow burn.
- **A3:** the /admin Game, Health and Log tabs (after launch).
- **Q2–Q6**, the 25 Nov ideas:
  - Q2: settings, a first-visit guide, haptics
  - Q3: random space events, a daily quiz, a postcard album, a seasonal cosmetic
  - Q4: a live crew ticker and emoji cheers
  - Q5: retention numbers and error alerts
  - Q6 (after launch): science objectives, Season 2, a supporter tip jar
- **E5:** later ideas from the brief. The 1080×1080 map share card.
- **Known quirks** (fix only if they bite): docs/todo.md "Known quirks". One to do before many legs exist: load only the current leg's content (each leg adds ~6 kB gzipped).

## Pixel art (done for now; PixelLab has 18 generations left)

- **Needed before launch:** nothing. Mars has all 14 of its 14 pieces, and Ceres, Vesta and Jupiter show all their art as made too.
- **Engine strips:** tried on Ceres Hopper in prompt 317 (2 generations) and dropped. PixelLab's flame drifted off the engine. The free blue flame at each probe's nozzle stays, and the leg check counts it.
- **The four ready-made trails** (Aurora, Ring dust, Geyser plume, Fairy lights) are in the game since prompt 318. Their arrival lines are drafted, waiting for Nav's OK.
- **Left:** the eight later skies and paints, drawn in code (no PixelLab).
  - Only Europa's Ice-crack paint is needed by ~end of April.
  - Ice-crack, Patchwork and Heart are patterns, which need a small addition to the paint code.
  - Some later colours (teal, the orange haze) aren't in the palette and need Nav's OK.
- Full list: docs/art.md.

## Standing rules the plan should keep

- Claude explains first and waits for Nav's OK, then works in small phases.
- After each phase: a changelog line, commit and push.
- Deploy only when Nav says "deploy". Run `npm run backup` before any deploy that changes data.
- Every new fact needs a checked NASA source.
- The palette is locked: new colours need Nav's OK.
- Pixel art: whole-number scaling and `steps()` timing.
- Contrast at least 4.5:1, and 7:1 for text under 16px.
