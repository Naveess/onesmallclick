# Plan

The live phase list. Every phase ends deployed live: on **https://onesmallclick.io** since 6 Dec 2026 (prompt 146; before that on https://onesmallclick.naveessharma.workers.dev, which redirects there since prompt 148). After each one: a changelog line, a commit and push, a deploy, then a stop for your OK (see CLAUDE.md). `npm run deploy` builds, then runs `wrangler deploy`; Claude runs it when Nav asks, after an encrypted D1 backup.

**Where things stand (28 Dec 2026, prompt 316; docs/hub-handover.md is the handover for the hub's next plan, docs/todo.md "Start here" the list):** everything built is live on onesmallclick.io (version `5d335547`, tag `p314-live`). Launch is Saturday 30 January 2027 (the launch wipe, docs/todo.md "Launch day"); the live Mars rehearsal is Sat 16 Jan 19:00 UK (docs/rehearsal.md). Done since 14 Dec: A3a, V1, 2c, S3, AU1-AU2b, F2, 10c, P1 and P1d, J1-J3 (Jupiter), the /play polish and optimize passes, AD1a-AD1c (sitemap, deeper pages, /tour /faq /about, the /journal), and Ceres's and Vesta's cosmetics. Next content: Europa and Ganymede by ~end of April. Pixel art still to make: docs/art.md (nothing before launch). A full backup was made on 28 Dec ("Backups and retention").

Written 2026-11-18 from docs/brief.md, docs/design-brief.md, the design file and design/sprites/README.md. Phases are ticked as they're built.

- [x] **Phase 1: Scaffold.** Site-starter template filled in, brief saved, placeholder page live on workers.dev, code on GitHub.
- [x] **Phase 2: App shell and pixel kit** (deployed 8fc6a83 and approved, 2026-11-18)
- [x] **Phase 3: Game home with fake data** (deployed 52b688b, THRUST lag fix d9cda91 deployed, approved 2026-11-18)
- [x] **Phase 4: The shared probe** (deployed c189904 and approved, 2026-11-18)
- [x] **Phase 5: Signal, Ping and safe mode** (deployed from 7261f30 and approved 2026-11-19)
- [x] **Phase 6: Idle upgrades and offline thrust** (deployed from 3faffe7 and approved 2026-11-19)
- [x] **Phase 7: Votes, mission log, milestones and fact pages** (split in two, decided 2026-11-19)
  - [x] **7a: The daily vote and the mission log** (deployed from d80f813 and approved 2026-11-19)
  - [x] **7b: Milestones, the milestone moment, fact pages and How to play** (deployed from 31172c3 with migration 0005, 2026-11-19)
- [ ] **Phase 8: Accounts, leaderboards, profile and arrival** (split in three, decided 2026-11-19)
  - [x] **8a: Accounts and sign-in** (deployed from 02849c8 with migration 0007, 2026-11-19; Nav's checks tonight)
  - [x] **Flight view** (added 2026-11-19, before 8b): the game home's flight view replaces the straight track, plus "You've clicked". Built 2026-11-19 (prompt 32), deployed by Nav with migration 0008; checks passed 2026-11-20 (prompt 33) except that the counts after a reload weren't confirmed. Follow-up built 2026-11-20 (prompt 35) and deployed (prompt 36, version f65a4318); checked live by Nav (ticked in prompt 53).
  - [x] **8b: Leaderboards, profile and badges** (now also awards the three click badges). Built 2026-11-20 (prompts 37–38); migration 0009 applied and deployed by Claude at Nav's request (prompt 39, version 4982850b); checked live by Nav (prompt 40; ticked in prompt 53).
  - [x] **E0: Grand Tour planning** (plan only, before 8c). Planned 2026-11-20 (prompt 43) and approved by Nav (prompt 44): every recommendation in docs/expansion.md, section 11. Next: 8c.
  - [x] **8c: Arrival and credits** (its destination vote is the Grand Tour's first branch, Ceres or Vesta). Built 2026-11-20 (prompts 45–46); migration 0010 applied and deployed by Claude at Nav's request (prompt 47, version 93ab7f08); checked by Nav on the live site and approved (prompt 48), mission reset afterwards.
  - [ ] **8d: Crew emails** (added 2026-11-20; **8d-1 LIVE prompt 160** (opt-in and unsubscribe, version 4bce7a34, tag 8d1-live); 8d-2, the three emails, **LIVE 14 Dec (prompt 219, tag `8d2-live`)**; see "8d-1 status"): an opt-in halfway "help us make the push" email and an arrival round-up with your contribution, the top contributors and the next-destination vote. Needs the domain, Email Service and Workers Paid.
  - [x] **E4b part 1: the medal pace line and the Destination file card** (before launch; straight after 8c). Built 2026-11-20 (prompts 49–50), with `/destinations/mars` pulled forward from E4; live (c6e1027f) and approved (prompt 52).
- [ ] **Phase 9: Launch hardening, ads and legal pages** (split in two, prompt 54)
  - [x] **9a: now** (the network cap, the load test, terms and contact, the crash screen, monitoring, the launch checklist). **Deployed 2026-11-21** (prompt 58, version 17358aa0) and checked by Nav (prompt 60): see "Phase 9a status" below.
  - [ ] **9b: after payday** (the domain, Workers Paid, AdSense and its consent message, the live load test). **Ads built prompt 224, OFF until AdSense approves (see "Phase 9b as built").** **The domain move is done** (prompts 143–148, 6 Dec, tags domain-live and redirect-live; see "Domain move status" below); email sign-in LIVE prompt 153 (see "Email for sign-in"); still to do: AdSense, the live load test. The launch reset is now B2's launch wipe (docs/todo.md "Launch day").
- [x] **S: Sharing and invites (K-factor)** (added 2026-11-20, after 9a and before E1, so the growth loop is ready for launch): share buttons for WhatsApp, X, Facebook and more at every big moment, rich link previews, personal crew invite links, recruit badges, and a K-factor panel in /admin. It also takes over E4's map card and share texts. Split in two (prompt 62):
  - [x] **S1: share kit, crew links, previews, share moments, counts.** Built 2026-11-22 (prompt 62); approved by Nav and **deployed 2026-11-23** (prompt 63, version 0bf5a6ee). See "S1 status" below.
  - [x] **S2: recruits, recruiter badges, "your recruits have pushed X km", the K-factor panel in /admin.** Built 2026-11-24 (prompts 64–65); **deployed 2026-11-24** (prompt 66, version 5875b23d). See "S2 status" below.
- [x] **E1: The campaign map** (1m). Built 2026-11-24 (prompts 67–68); **deployed 2026-11-24** (prompt 69, version f99de022); checked by Nav on a phone and a laptop and approved (prompt 70). See "E1 status" below.
- [x] **E2: Per-mission probes, upgrade names and per-leg balance**. Built 2026-11-24 (prompts 70–71); **deployed 2026-11-24** (prompt 72, version 659a6f51); approved by Nav from screenshots (prompt 92). See "E2 status" below.
- [x] **E3: A content pipeline for each new leg**. LIVE 2026-11-24 (prompts 73–75, version 34f3aabd); the Ceres and Vesta content approved by Nav (prompt 75). See "E3 status" below.
- [x] **G: Grow: sharing on the home, the Players card, and sign-in nudges** (split, prompt 89: **G1 LIVE 2026-11-25 (prompt 94, version 48bfb759, migration 0017, tag g1-live)**; G2 sharing on the home **LIVE 14 Dec (prompt 222, version ca211412, tag g2-live)**) (added 2026-11-24, after the Reddit post brought 39 new players in a day but only about 1 in 8 signed in; next after the E4b part 2 step in progress). See "G: Grow" below.
- [x] **Q1: The first five (quality of life and community)** (added 2026-11-25, Nav: "focus on the first five"): install as an app with opt-in notifications, times in each player's own timezone, a daily crew goal, a Discord server with a bot, and a feedback button. Next after M (miles), before G2. See "Q: Quality of life, retention and community" below. **Split in two (prompt 105): Q1a (local times, the crew goal, feedback) built and deployed 2026-11-25 (see "Q1a status" below); Q1b (install and notifications, the Discord bot) LIVE (prompts 107–119, tags q1b-live and q1b-fixes-live), checked by Nav on a real iPhone.** Decisions 29–32 approved (prompt 105).
- [ ] **Q2–Q6: The rest of the 25 Nov ideas** (after Q1, roughly in this order; each gets its approach OK'd first): Q2 settings, first-visit guide, haptics and sound; Q3 random space events, the daily quiz, the postcard album and a seasonal cosmetic; Q4 the live crew ticker and emoji cheers; Q5 retention numbers and error alerts; Q6 after launch: science objectives, Season 2 and a supporter tip jar.
- [x] **E4: Sharing, fun facts and destination pages** (the Destination file card and /destinations pages went live with E4b part 1, 2026-11-20; the share cards with phase S).
- [ ] **E4b: Collective rewards** (medals, planet tech, stamps, cosmetics, landing burn; part 1 before launch). Part 2 split in three (prompt 76): **2a medals, planet tech, stamps: LIVE 2026-11-25 (prompt 81, version 92aabd39, migration 0014, tag e4b2a-live)**; **2b the landing burn: LIVE 2026-11-25 (prompt 86, version d79ceb92, migration 0016, tag e4b2b-live)**; 2c cosmetics (needs the art in docs/todo.md). See "E4b part 2a status" and "E4b part 2b status" below.
- [x] **D: Desktop layouts** (added 2026-11-25, prompts 99–100): the desktop designs for 1o (the landing burn), 1k (the arrival and credits) and 1n (the new probe reveal) had been built as a centred phone column. **LIVE 2026-11-25 (prompt 102, version 3c1bb51c, tag d-live).** See "D: Desktop layouts" below.
- [x] **M: Miles** (added 2026-11-25, prompt 92): every distance and speed in the game and the crew emails shows km and miles side by side ("38,266 km / 23,777 mi"). **LIVE 2026-11-25 (prompt 104, version 7746bc10, tag m-live).** See "M: Miles status" below. Order agreed: G1, then the NASA postcard photos, then M, then G2.
- [ ] **A: The admin panel** (added 2026-11-25, before launch; see "A: The admin panel" below)
  - [x] **A1: sign-in, players, fixes and save states.** A1a LIVE (prompt 121, migration 0020, tag a1a-live); A1b LIVE (prompts 124–127, migration 0021, tag a1b-live); A1c LIVE (prompts 128–131, tag a1c-live; maintenance mode, rewind, docs/runbook.md). Checked live by Nav (prompt 136).
  - [x] **A2a: moderation.** LIVE (prompts 132–135, migration 0022, tag a2a-live). Checked live by Nav (prompt 136).
  - [x] **A2b-1: messages from mission control, the inbox and gifts.** LIVE (prompts 138–140, migration 0023, tag a2b1-live); the Messages tab fixes (send to one player, take an everyone gift back from one player) LIVE prompt 143 (tag a2b1-fixes-live). Nav's live check with a test account is still to do.
  - [x] **A2b-2: the announcement banner, the push broadcast, the Discord post.** Built prompts 165-166 (migration 0025; "A2b-2 status" below); LIVE 2026-12-06 (prompt 167, version 6c835f0f, tag `a2b2-live`).
  - [ ] **A2c: the Flags queue, Report name, the name blocklist.** LIVE 2026-12-06 (prompts 173-175, migration 0026, version e28f2741, tag `a2c-live`; "A2c status" below).
  - [ ] **A3: game controls, switches and health.** After launch.
- [x] **O1 (LIVE 6 Dec): onesmallclick@gmail.com and a full backup** (added 2026-12-06, now, before A2c): the new Google account becomes the home for every email (support@, privacy@ and a catch-all, forwarded to Nav's Gmail), the Drive backups and the accounts behind the game; a full backup into it now; the social links. Decisions 50–52. See "O1" below.
- [ ] **L: The landing page** (added 2026-12-06, before H1; **L1 LIVE 6 Dec, prompt 180, version cd377975, tag `l1-live`; copy approved by Nav 6 Dec**): / becomes a landing page that says what the game is (a pixel hero scene, one line, Start pushing, live numbers, how it works, the Grand Tour, FAQ, socials), and the game moves to /play. Design group 4 first. Decisions 46–49. See "L: The landing page" below.
- [ ] **H: Home v3, a readability pass with ideas from Cookie Clicker** (added 2026-11-26): the game home redone from design group 3 (3a phone, 3b desktop): text on solid panels at readable sizes, one big number, THRUST above the fold on phones, the shop always in view (a dock on phones, a Shop column and "Your fleet" on desktop), a news ticker and the lucky comet. Split into H1 (layout), H2 (shop and fleet), H3 (ticker and comet). Decisions 41–44 first. **Order (Nav, 6 Dec): all three straight after L (the landing page), one after another, not split around launch.** See "H: Home v3" below.
- [ ] **F2: THRUST input fix** (added 2026-12-15, urgent, next): a held key is one tap, and the screen never counts more than the server credits (15 a second). See "F2" below. **F3 later:** hold for a slow burn (~5 a second).
- [x] **V1: Visibility** (added 2026-12-15): bigger text everywhere, clearer numbers (players say the 2 and the 5 look the same), a text-size setting, a contrast pass. Decisions 59–62. **LIVE 15 Dec (prompts 237-246).** See "V1" below.
- [ ] **AU: Sound** (added 2026-12-15, after V1; decisions confirmed prompt 258; **AU1 LIVE prompt 259**; AU2 split in two (prompt 261): **AU2a LIVE prompt 263**, **AU2b built prompt 265, not deployed**): sound effects for every moment (generated in code) and a background theme, with Music and Sound volumes and a mute. AU1: settings, the core sounds and one cruise theme; AU2: the big moments and adaptive music, before the beta probe reaches Mars. Decisions 72–76. See "AU" below.
- [x] **A3a: The Stats tab** (added 2026-12-15): sign-ups, activity, play time, retention, sharing and where players come from (source links for the promotion push). Decisions 63–66. **LIVE 15 Dec (prompt 234).** See "A3a" below.
- [x] **S3: Crew rewards** (added 2026-12-15, after 2c): a bonus for both sides when a recruit signs in and plays on two days, and exclusive cosmetics at 3, 10 and 25. Decisions 67–71. **LIVE 15 Dec (prompt 255).** See "S3" below.
- [ ] **F: Fair play** (added 2026-12-09, before launch): each player's taps on the shared probe taper after a daily allowance (credits and clicks stay full), auto-thrust re-tuned, two new flags (very high taps, machine-steady rhythm), and guests count from their first tap. Decisions 53–58. See "F: Fair play" below.
- [ ] **E5: Later ideas from the brief**
- [ ] **B: Early beta and the launch wipe** (added 2026-11-25, prompts 82–83). Launch was planned for 15 December 2026; **moved to the end of January 2027** (Nav, 9 Dec; exact date to pick).
  - [x] **B1: the early-access banner and the Early Beta badge.** Built 2026-11-25 (prompts 82–83); **LIVE 2026-11-25** (prompt 84, version 451823e2, migration 0015, tag b1-live). See "B1 status" below.
  - [ ] **B2: the launch wipe.** Built 2026-11-25 (prompt 85); **live 2026-11-25** (prompt 86, version d79ceb92), not run yet. Run on launch day by Nav (or Claude when asked), after a D1 backup (docs/todo.md "Launch day"). See "B2 status" below.

## What changed from the order in prompt 06

1. **Step (a) is split in two** (phases 2 and 3). The pixel kit (windows, buttons, sprites, sky, themes) is reused by every screen, and the game home on top of it is a full sitting on its own.
2. **Device identity moves into the shared-probe phase.** Batched clicks need a per-device ID from the first real tap, so the server can rate-limit them.
3. **Turnstile goes on Ping (phase 5) and votes (phase 7) as they're built**, not at the end. The workers.dev URL is public, and adding bot checks later is riskier. Phase 9 keeps the per-network cap and the load test.
4. **Test controls arrive in phase 4.** A small admin page behind a secret key can set the distance, fast-forward the clock and drain the signal. Without it you couldn't test safe mode, milestones or arrival on workers.dev without waiting days.
5. **Arrival, mission credits and the next-destination vote go with accounts (phase 8)**, because only accounts appear in the credits.
6. **How to play and the fact pages go together (phase 7)** as static HTML pages. They carry most of the ads, so search engines and AdSense must be able to read them without running the game.

## Rules for every phase

- **The server is the truth.** The browser sends tap counts and requests. The server decides km, credits, pings and votes.
- **One Durable Object, `Probe`, holds the live shared state.** D1 holds everything that has to last (devices, pings, votes, progress, accounts, the log).
- **Every day is a UTC day**: one ping per day, the vote closes at 00:00 UTC, and leaderboards count "today" in UTC.
- **Fake data lives in one store shaped like the real state**, so phases 4 to 8 swap it for server data piece by piece.
- **Testing uses the live workers.dev URL.** At launch only the mission is reset; players keep their progress (decision 6, changed 2026-11-19).
- **Few dependencies**: React, Vite, the Cloudflare Vite plugin, Wrangler and TypeScript. Any other library gets a reason first.

---

## Phase 2: App shell and pixel kit

**Goal:** the Vite + React + TypeScript app replaces the placeholder page, with the pixel-art pieces every screen is built from.

**What gets built**
- Vite + React + TS set up with the Cloudflare Vite plugin, so `npm run dev` runs the app and the Worker together and `npm run deploy` builds and deploys. CLAUDE.md gets the new commands.
- Themes: the colours from docs/tokens.css under readable names, dark and light, following the system setting with a toggle that's saved.
- The sky: the stepped gradient, `nebula-tile.png`, and `stars-far.png` / `stars-near.png` drifting at the design's 140 s and 70 s.
- Components:
  - **Window**: the double border.
  - **PixelButton**: blue, outline and orange.
  - **Sprite**: plays a sheet with `steps()` at whole-number scales only.
  - **PixelIcon**: from design/icons.
  - Fonts: Pixelify Sans and VT323.
- A `/kit` page that shows every piece in both themes. `/` becomes a "launching soon" page built in the new app.

**Data changes:** none.

**How you test it**
- Open `/kit` on your phone and on a laptop. Compare it with the Art kit screen in the design file.
- Switch the theme, then reload. The choice should stick.
- Turn on reduced motion in your phone or OS settings. The stars and sprites should stop moving.
- Zoom in on the sprites. The edges should stay sharp, with no blur.

**Main risks**
- The shipped sheets have more frames than the design's (5/9/5/7 against 4/8/4/6). Each animation needs new timing to keep the design's speed.
- Fonts that load late make the page jump. Self-hosting and preloading them fixes that (see decision 2).

## Phase 3: Game home with fake data

**Goal:** screens 1a (phone) and 1b (desktop) look and feel exactly like the design, with fake numbers ticking.

**What gets built**
- The header with people here, the arrival date, and the Earth→Mars track with the probe and milestone flags.
- THRUST with its particles and the "+km" popup.
- The signal card with Ping, and today's vote card.
- An ad slot placeholder at least 150px from THRUST.
- The bottom tab bar on phones. The wide layout from about 900px.
- The upgrades sheet (1c) for looks only: buying works in the browser, the same as the mock-up.
- The other tabs open "coming soon" stubs.

**Data changes:** none. The fake store lives in the browser.

**How you test it**
- Open `/` at 375px, 390px and 1440px next to the design file.
- Tap THRUST quickly on a real phone. The page should not zoom or lag.
- Check for sideways scrolling at every width.
- Use only the keyboard: Tab to THRUST, then press Space or Enter.
- Check both themes, then run a mobile Lighthouse check.

**Main risks**
- Tap feel on phones: double-tap zoom and tap delay. Fast tapping can spawn hundreds of particles, so they need a cap.
- Keeping the ad slot 150px from THRUST on short phones.

## Phase 4: The shared probe

**Goal:** one real probe. Every tap from every player moves the same distance, live on every screen.

**What gets built**
- **The `Probe` Durable Object** (SQLite-backed, using WebSocket hibernation). Each browser opens one WebSocket to it.
- **Batched taps.** The browser sends a tap count about every 2 seconds. The server:
  - caps taps per second per device;
  - multiplies by tap power (a flat 4 km until phase 6);
  - adds the result to the distance;
  - replies with the km it credited.
- **A once-a-second update to everyone**: distance, crew pace, arrival date and people here (the number of open connections).
- **The arrival date**, worked out on the server from the last few minutes of pace, plus "your taps today got us there X min sooner".
- **An anonymous device ID** in a signed, HttpOnly cookie, with a generated name like `orbit_otter`.
- **Test controls**: `/admin`, behind a secret key that you set with `wrangler secret put`. It can set the distance, move the clock forward and reset the mission.

**Data changes**
- **New D1 database:**
  - `devices` (id, name, country, created_at, last_seen)
  - `missions` (id, destination, route_km, started_at, arrived_at)
  - `daily_km` (day, device_id, km), filled from now on and used by the leaderboards later
- **Durable Object state:**
  - mission id and distance;
  - per-minute pace buckets for the arrival estimate;
  - per-device tap counts for the current window;
  - when it last flushed to D1.
- **Bindings in `wrangler.jsonc`:** the D1 database and the Durable Object.

**How you test it**
- Open the site on your phone and laptop at once. Tap on one and watch the other move within a second. People here should show 2, and drop back when you close a tab.
- Reload the page. The distance should be kept.
- A test script tapping 100 times a second should get capped.
- In `/admin`, set the distance and check the arrival date changes.

**Main risks**
- **One object takes every message.** A single Durable Object handles roughly a thousand messages a second, which is about 2,000 people tapping at once with 2-second batches. That's plenty for launch.
  - Way out: the server can tell browsers to batch less often, and phase 9's load test decides whether to add relay objects.
- **D1 writes per batch would be slow and costly.** The object totals taps in memory and writes to D1 every few seconds.
- **Time must come from the server clock**, never the device.

**As built (2026-11-18)**
- Updates go out when something changes, at most once a second, with no ticking timer. A once-a-second timer would keep the object awake all day (about 86,400 wake-ups against the free plan's 100,000 requests a day). Between updates each browser moves the probe on by coasting, using the server's clock.
- The cap is a token bucket per device: 15 taps a second, up to 45 banked. `scripts/tap-flood.mjs` checks it (local or live).
- The object saves to its own SQLite at most every 5 s and to D1 every 30 s, so a crash loses at most 5 s of distance and 30 s of daily km. (Changed in phase 9a, prompt 56: players' progress and the km waiting for D1 are saved every 60 s, and D1 gets them every 5 minutes; see docs/load-test.md, "Storage".)
- Credits, upgrades, the signal and the vote stay fake until their phases (see `src/game/store.ts`). The "+km" popup shows the server's flat 4 km.

## Phase 5: Signal, Ping and safe mode

**Goal:** the daily ritual. Anyone's Ping keeps the probe talking. If nobody pings in time, it drops into safe mode.

**What gets built**
- **The signal deadline in the `Probe` object**, with an alarm that fires when it runs out.
- **Ping works for real**: one per device per UTC day, with a Turnstile check.
- **A signal badge per ping**: blue with more than 6 hours left, orange under 6 hours, red in the final 60 seconds. It shows as a toast for now; the profile comes in phase 8.
- **The final-60-seconds pulse.**
- **Safe mode (screen 1f)**: the screen dims, the probe's light blinks, and the big orange PING appears. Time is added to the arrival date while the probe is quiet.
- **Mission log entries** such as "Saved with 9 seconds left, pinged by mira_t". They're stored now and shown in phase 7.

**Data changes**
- **D1:**
  - `pings` (day, device_id, account_id, at, seconds_left, tier), one row per device per day
  - `log_entries` (id, mission_id, at, kind, title, body, data)
- **Durable Object:** signal deadline, safe-mode start time, setback so far.
- **Turnstile:** needs a widget in the Cloudflare dashboard (site key plus secret). I'll give you the steps when we get there.

**How you test it**
- In `/admin`, set the timer to 70 seconds and watch the pulse start at 60. Ping in the red zone and you get a red badge.
- Set the timer to 0. Every open screen should go to safe mode and the arrival date should jump. Ping, and the probe recovers.
- Try a second ping on the same day. It should be refused.

**Main risks**
- **Two pings in the same last second.** The object handles one at a time, so the first one wins. The other player is told it's already saved, and keeps their ping for the day.
- **The Turnstile widget on small phones.** Its invisible mode avoids a visible box.
- **One person pinging from many devices.** Phase 9 adds the per-network cap.

**As built (2026-11-18)**
- The deadline lives in the `Probe` object with an alarm (alarms run on real time, so the /admin clock offset is taken off). If the alarm is late, any message checks the deadline too.
- `POST /api/ping` checks the Turnstile token, then the object records the ping in D1 `pings` (one row per device per UTC day). Any ping resets the timer to the full 48 hours. A ping within 5 s of another is told "just saved" and keeps its daily ping.
- Waking the probe earns the red badge. The setback (quiet time × 10, capped at 7 days) is added to the route as km at coasting speed. *(Retuned: × 2, capped at 1 day, at today's pace; see "Retune".)*
- Log entries go to D1 `log_entries` only for notable moments: signal lost, signal restored, and saves in the final 60 seconds. Shown in phase 7.
- The badge shows as a toast for now (an orange window with the badge sprite); the design has no toast, so it's built from the kit.
- `/admin` can set the signal timer (0 = safe mode now) and let the admin's own browser ping again today.
- Ping streaks are real (from `pings`); the "Signal Keeper" badge names stay the design's until phase 8.

## Phase 6: Idle upgrades and offline thrust

**Goal:** each player's own idle game, with every purchase and payout decided on the server.

**What gets built**
- **The upgrades sheet (1c) works for real.** It uses the design's numbers:
  - Cold-gas jets, Ion drive, Solar sail, Steady hands and Crew chant;
  - each upgrade costs ×1.55 more per level;
  - tap km = (4 + 2×hands) × (1 + 0.25×chant).
- **Auto-thrust adds km/s to the shared probe** while you're connected.
- **Welcome back (1d)** shows "counted / not counted", capped at 8 hours.
- **Prestige** ("Hand over the shift"): 3 Mission Patches, each worth +10% thrust forever.

**Data changes**
- **D1:** `progress` (player_id, credits, cold, ion, sail, hands, chant, patches, settled_at). Credits are stored as whole numbers so they never drift.
- **How credits are worked out:** the server adds them up when you connect and with each batch: auto rate × time since last settled. Time spent offline counts for at most 8 hours.
- **Durable Object:** the total auto-thrust of everyone connected, which is added to the crew pace.

**How you test it**
- Buy upgrades and reload. They should be kept.
- Check that tap km matches the formula.
- Close the tab and use `/admin` to move the clock forward 12 hours. Welcome back should show 8 hours counted and 4 hours not counted.
- Edit a purchase request in DevTools to fake credits. The server should refuse it.

**Main risks**
- **Balance.** Thousands of idle players' auto-thrust could outweigh tapping, or finish the mission far too early. This needs the mission-length target (decision 4).

**As built (2026-11-19)**
- The `Probe` object is the authority for everyone's idle game. Each device's progress (credits in thousandths as whole numbers, levels, patches, km since the last handover, and when auto-thrust was last paid) lives in the object's own SQLite. A copy goes to D1 `progress` (migration 0003, keyed by device for now; accounts take over in phase 8) every 30 s (every 5 minutes from phase 9a, prompt 56).
- The rules live in `shared/upgrades.ts`, so the app and the server use one copy. Buy and handover requests go over the WebSocket. The server checks the credits (or the 2,000,000 km), then replies; a refused request just gets the real balance back. Faked messages (30 solar sails at once, an unknown upgrade, extra fields) were refused in testing.
- Taps credit at the device's own tap power: (4 + 2×hands) × (1 + 0.25×chant) × (1 + 0.1×patches), rounded. Auto-thrust is the design's per-level km/s × the same patch boost.
- **Auto-thrust while connected** moves the shared probe continuously (each device once, whatever its tabs) and pays the device in full. **Offline**: when a device comes back, up to 8 hours of its auto-thrust is paid and added to the probe in one go. Time in safe mode doesn't pay.
- **The crew-speed ceiling** (decided 2026-11-19): what the crew adds to the shared probe counts in full up to 10 km/s, then flattens towards 21 km/s (`crewEffective` in `shared/mission.ts`). A busy crew still reaches Mars in about 179 days; no crew can make it faster than about 132 days. The ceiling looks at the last hour of taps and catch-ups plus connected auto-thrust. Your own km and credits always count in full; "+N km/s from crew" and "your taps got us there X sooner" show what actually moved the probe. *(Replaced by self-balancing thrust in the retune.)*
- **Welcome back (1d)** shows after 30 minutes or more away with some auto-thrust. It shows:
  - how long you were away, the km and credits earned, and counted / not counted;
  - the crew's km while you were away;
  - "arrival moved" (the crew's pushes beyond coasting, minus any outage);
  - the last ping while you were away.

  The server has already paid it, so "Collect & keep pushing" just closes it.
- **Prestige** unlocks at 2,000,000 km pushed since your last handover (the design's number, decision 10). It needs two taps ("Tap again: reset for 3 patches"), because it can't be undone.
- **Connections:** a tab hidden for 5 minutes closes its line, so it counts as away and the 8-hour cap applies. The browser sends a heartbeat every 30 s; Cloudflare answers it without waking the object. A socket silent for 90 s (a phone that lost signal) is treated as gone, and its device is paid only up to its last heartbeat. Leaving the page closes the line straight away.
- "+N thrusters idling" is real: devices away within the last 8 hours with auto-thrust, shown when 20 or fewer are here.
- `/admin` shows the crew push before the ceiling and how much of it counts, and can give this browser km (credits and prestige progress) for testing.

## Phase 7: Votes, mission log, milestones and fact pages

**Goal:** shared decisions, moments to celebrate, and the content pages that will carry the ads.

**What gets built**
- **The daily route vote**: 3 options, closing at 00:00 UTC (an alarm), one vote per device, with Turnstile. The result changes the pace or the date and goes in the log.
- **The mission log page (1h).**
- **Six milestones** with flags on the track. When one is reached, everyone connected gets the milestone moment (1e) with the burst sheet and confetti. Anyone offline sees it on their next visit.
- **One fact page per milestone**, plus How to play (1l). These are plain HTML pages built at deploy time, so Google can read them.
- **Postcards** show real NASA photos from prompt 97 (each milestone's `postcard` in content/milestones/<stop>.json; docs/postcard-photos.md).

**Data changes**
- **D1:**
  - `vote_days` (day, options, tallies, winner, effect)
  - `votes` (day, voter_id, option), one vote per voter per day
  - `milestones` (mission_id, n, km, reached_at)
- **Content files in the repo:** the vote-option pool and the milestone facts, as JSON.
- **Durable Object:** today's tallies (live) and the next milestone.

**How you test it**
- Vote on your phone and watch the tally move on the laptop.
- In `/admin`, close the vote now. The result should appear in the log and the arrival date should shift by its effect.
- In `/admin`, set the distance just short of a milestone and tap past it. Both devices should celebrate.
- On a fact page, view the source. The text should be in the HTML, not added later by scripts.

**Main risks**
- **Content volume.** A long mission needs a lot of vote options, so options will repeat from a pool.
- **Every fact must be true and checked** (Product principle 5).

**As built: 7a (2026-11-19)**
- The pool is `content/vote-options.json` (approved by Nav 2026-11-19): 30 options, 10 each of faster (6 to 24 hours sooner), steady (no change) and detour (6 to 24 hours later, each with a true fact and its source). Rules in `shared/votes.ts`.
- Each round the `Probe` object picks one option of each kind, in a shuffled order, avoiding the last 3 rounds' picks. A round is a UTC day; one closed early from /admin gets ".2", ".3".
- Voting: `POST /api/vote` behind the invisible Turnstile check (action "vote"), one vote per device per round (D1 `votes`). The object keeps the live tallies in its own SQLite and sends them with every update (at most once a second).
- Closing: one alarm covers both the signal and 00:00 UTC; any message or /admin clock move also checks. The winner's hours are applied to the route at coasting speed, the result goes in the log (with the fact for a detour), and D1 `vote_days` keeps the record (migration 0004). A tie goes to steady, then detour; no votes means no change ("No votes today").
- The mission log page (1h) at `/log` reads `GET /api/log` (the current mission, newest first, 30 at a time) and puts today's open vote at the top. An open log page reloads by itself when a new entry is written. The design draws the marker icons at 12px; they're at 9px (1×) to keep whole-number pixels.
- `/admin` shows today's tallies, closes the vote now, and lets its own browser vote again.
- The open vote is shown as "DAY n" of the mission (mission days count from launch, not from midnight).

**As built: 7b (2026-11-19)**
- The six milestones are `content/milestones.json` (approved by Nav 2026-11-19), via `shared/milestones.ts`. Each fact was checked against the NASA/JPL pages listed with it:
  1. Past the Moon (384,400 km);
  2. Webb's neighbourhood (1.5M km);
  3. Mid-course burn (120M km, the design's);
  4. Halfway (240M km, the design's);
  5. Three quarters (360M km);
  6. Phobos in view (430M km).
- The design's halfway fact ("a radio ping from here takes about 7 minutes") isn't true at 240M km (it takes about 13 minutes), so it moved to milestone 3, where it is.
- The `Probe` object notices a milestone on any message, on /admin changes, and on an alarm set for when coasting reaches the next one (rounded to the minute), so it's caught with nobody around. It records it (its own SQLite, and D1 `milestones`, migration 0005), logs it (with the postcard and a link to the fact page), and sends it to everyone.
- **The milestone moment (1e)** shows on every open screen: the design's warmer sky, the postcard (a placeholder photo with a 32px Mars stamp), the fact from the flight deck, the share card, fireworks and pixel confetti (none with reduced motion). Each browser remembers the milestones it has seen. One that comes back after several milestones sees the newest. A first visit doesn't replay old ones.
- **Share result** opens the phone's share sheet, or copies the text on a computer. "Read more about this milestone" links to its fact page (an addition to the design).
- The track flags only milestones 3–6. Milestones 1 and 2 sit within 0.3% of Earth, where their flags would cover it. They're still celebrated and logged.
- **Content pages** are plain HTML written by `scripts/build-pages.mjs` (it runs before `npm run dev` and `npm run build`) into `public/` (git-ignored) from `content/milestones.json`:
  - `/how-to-play` (the design's 1l, plus the list of milestones);
  - `/milestones/<slug>` for each milestone (fact, postcard, two paragraphs, sources, previous and next);
  - their stylesheet `/content.css`, made from the game's own styles plus `src/content/pages.css`.

  The text is in the HTML source. They have ad-slot placeholders only. The theme follows the saved choice, else the system setting, live. In dev, a small Vite middleware serves them at the same clean addresses as production.

## Retune: a 30-day mission, the idle pause, a launch that keeps players (before phase 8)

**Deployed from c132a88 with migration 0006 and approved by Nav, 2026-11-19.**

**Goal:** Nav's decisions of 18–19 Nov (prompts 27 and 28): about 30 days to Mars with self-balancing thrust, an 8-hour idle pause, and a launch reset that keeps everyone's progress. Decisions 4, 5 and 6 below were changed; 8 (the setback) and the vote effects were retuned to fit a 30-day trip.

**As built (2026-11-19)**
- **Every balance number is in `shared/balance.ts`** (re-exported by `shared/mission.ts`). `npm run sim` (`scripts/sim.mjs`) runs missions minute by minute with the real upgrade rules and prints the days for 1 to 10,000 players.
- **Self-balancing thrust** replaces the phase 6 ceiling. The crew's raw push R (last hour's taps and catch-ups plus connected auto-thrust, km/s) moves the probe `crewSpeed(R) = 337 × R / (R + 90)` km/s on top of 21 km/s coasting. A tiny crew's km each move the probe about 3.7 km; a crowd's far less. It never reaches 337, so no crowd beats 15.5 days with no votes, or about 14 if "faster" wins every vote. Your own km, credits and prestige progress always count in full.
- **The sim** (no votes, no safe mode): 35 typical players (about 5 minutes a day) take about 30 days; 20 take 38; 50 take 26; 200 take 19; 10,000 take 15.5. One player alone takes 120 to 260 days. The same crew gets faster mission by mission as upgrades grow (35 typical players: 30, 25, 24, 23, 23 days), because progress is kept.
- **Today's pace:** the probe's average speed over its last 24 hours of moving (paused time left out), from track samples every 10 minutes of moving in the object's SQLite. The arrival date uses it, so a burst of taps no longer swings the date. Vote effects and setbacks are hours at this pace. For the first 10 minutes of a mission it's coasting plus the crew's live push.
- **"Your taps today got us there X sooner"** is what your taps actually moved the probe today (D1 `daily_km.tap_moved_km`, migration 0006) at today's pace. "+N km/s from crew" and the wide view's probe speed are the live push.
- **The idle pause (decision 5):** with no tap batch and no connected auto-thrust for 8 hours, an alarm pauses the probe where it is. The signal timer and any safe-mode setback wait with it, and no milestone can fire. A tap batch wakes it; so does connecting or buying with auto-thrust (connected auto-thrust is activity) or a ping (safe mode shows no THRUST button). The log gets "Probe idle" and "Probe woken by <name>". The home screen's arrival card says "Probe idle: tap to wake it" with the date "On hold"; safe mode and the milestone share text show "on hold" too. A clock jump in `/admin` pauses it part-way (8 hours after the last activity).
- **Safe-mode setback:** 2 hours per quiet hour, capped at 1 day per outage, added as hours at today's pace when someone pings. The safe-mode screen's line says "about 2 hours".
- **Vote effects:** the old 6–24 hours divided by 6 (1–4 hours), labels and results reworded to match (approved by Nav, prompt 28), applied as hours at today's pace.
- **"Past the Moon":** the fact page now says OSC-1 "coasts at 21 km a second even before anyone taps" instead of "never stops coasting" (approved, prompt 28).
- **Welcome back's "arrival moved"** compares the arrival date (today's pace) when you left with now.
- **`/admin`:** shows today's pace, the crew push and what it moves the probe, when the probe will pause (or that it's paused), and "Reset mission (keep players)" (decision 6): a new mission now on real time, 0 km, a full signal, no milestones, a fresh vote round (the open one ends with no effect) and an empty log; devices, pings, streaks, progress, credits, upgrades and patches are kept. Not to be run on live data without Nav's say-so.
- **Checked locally** with two scripted runs (taps, ping, reset, a 9-hour and a 50-hour clock jump, wake, vote, safe mode during a pause): all checks passed.

## Flight view (before 8b; added 2026-11-19)

**Goal:** the game home (1a phone, 1b desktop) uses the design's flight view instead of the straight Earth→Mars track (`JourneyTrack`), and THRUST gets "You've clicked" with real per-player click counts from the server.

**Decided 2026-11-19 (evening):** the flight view is chosen for the game home. The curved transfer-orbit view (design 2a/2b) was rejected and stays in the design unused. Click badges: Steady Finger (1,500 clicks), Iron Thumb (5,000) and Ten Thousand Club (10,000), awarded once 8b's badge system exists.

**What gets built**
- **The flight view** (design file, game home, commits abc10c7, 1357c54 and fcb448c):
  - a side-on 16-bit window where the probe flies right, Mars grows as the crew closes in and Earth shrinks behind;
  - stars and speed lines stream past;
  - THRUST makes the probe boost, with the "+km" pop;
  - crew sparks show other players' taps (driven by the live crew pace; no per-tap broadcast);
  - a beacon marks the next milestone;
  - a route strip shows the Ceres/Vesta split after Mars, with a tiny pixel probe;
  - the probe travels across the window as progress grows, with a glowing trail behind and a dashed path ahead to Mars;
  - it reacts to the final seconds, safe mode, a small crew, the idle pause and reduced motion;
  - the window stays deep space in light mode.
  - **Phone fix from the design (fcb448c):** the flight window needs `flex: none`, or it squashes to a line.
- **"You've clicked"** under THRUST: today's clicks as an odometer, the all-time total, and a bar to the next click badge.
- **Art drawn in code for now** (PixelLab later, see docs/todo.md): the horizontal exhaust flame, the comet, speed lines, Mars and Earth at growing sizes (whole-number sizes only), the Sun and a small Vesta.

**Data changes**
- **Per-player click counts** (the player key: the account when signed in, else the device): credited taps only, so capped taps don't count. Today's count and the all-time total, kept by the `Probe` object and copied to D1 with the other numbers (e.g. a `taps` column on `daily_km` in migration 0008; all-time is the sum).

**How you test it**
- Open `/` at 375px, 390px and 1440px next to the design file, in both themes. The flight window keeps its height on phones and stays deep space in light mode.
- Tap THRUST: the probe boosts, "+km" pops, and today's count goes up. Reload: the counts are kept. Signed in on two devices, the counts are shared.
- In `/admin`, set the distance near a milestone and near Mars: the beacon, Mars's size and the probe's position follow.
- Safe mode, the final 60 seconds, the idle pause and `?crew=handful` all show their states. Reduced motion stops the streaming.

**Main risks**
- **Performance on phones.** Many moving layers; keep them to CSS transforms and `steps()`, and cap the sparks and particles.
- **Whole-number scaling** of Mars and Earth as they grow: use a few fixed sizes rather than smooth scaling.

**As built (2026-11-19, prompt 32; deployed by Nav, checked 2026-11-20)**
- **`FlightView`** (`src/components/FlightView.tsx` and `.css`) replaces `JourneyTrack` on the game home, phone and wide. Its layout follows the design's `flightVals()`, measured from the window's real width.
  - It has every piece of 1a/1b:
    - the stars and speed lines streaming left;
    - the comet;
    - Ceres? and Vesta? ahead (plus Jupiter on wide screens);
    - Mars with its glow, and Phobos past 85%;
    - Earth behind;
    - the probe with its flame, trail and dashed path ahead;
    - the next-milestone beacon (the real milestones from `content/milestones.json`);
    - the header (progress, speed, and the ETA on wide screens);
    - "N crew pushing / Mars looks N× bigger";
    - the route strip with its ticks, tiny probe, Mars and the Ceres/Vesta fork.
  - The phone's "Travelled / Next" line sits under the window, as in the design. The window has `flex: none` and a fixed height (254px phone, 344px wide).
  - **THRUST** boosts it for 240 ms through a handle from `GamePage`: the probe shifts 8px, the flame doubles to 4×, the extra speed lines show, the chevrons light up, and "+N km" pops.
  - **Crew sparks** come from the live crew pace (`crewKmS`, out of the most the crew can add): none while nobody pushes, at least 2, up to 6 on phones and 9 wide; `?crew=handful` shows 2. No per-tap broadcast.
  - **States:**
    - The final 60 seconds: the blinking "SIGNAL 00:00:42 · PING NOW" chip.
    - The idle pause: engine off, the stars stop, 0.00 km/s, ETA "On hold", and a blue "PROBE IDLE · Tap THRUST to wake it" chip. This chip isn't in the design; it's built in the design's chip style.
    - Reduced motion: no streaming, flame, sparks, comet or pop.
    - Safe mode: engine off, the probe greyed out, the "SAFE MODE · ENGINE OFF" chip. In the game, safe mode still replaces the home with its own screen (1f), so this state shows only on `/kit`, which now has the flight view in all four states.
  - It stays deep space in light mode: it uses only the fixed `--space-*` colours at the end of `src/styles/theme.css`. Two of them are new, agreed by Nav on 2026-11-20 (prompt 41; listed at the end of `docs/tokens.css`): `--space-dusk` #140b14 (the window's gradient near Mars) and `--glow-mars` (rgba 255,140,80 at 30%, the glow behind Mars).
- **Art drawn in code** (`src/game/flightArt.ts`, ported from the design's drawing code, made once on a canvas and cached): Mars and Earth, the flame (3 frames of 12×6), the comet (18×5), the speed lines, Ceres, Vesta (16×14), Jupiter, Phobos, the tiny probe and the strip's swatches.
  - Mars and Earth step through fixed radii (Mars 9 sizes, Earth 6, each drawn 1:1); everything else shows at 1×, 2× or 4×.
  - The Sun isn't in the flight view, so it wasn't drawn.
  - PixelLab sprites replace these in that one file.
- **"You've clicked"** (`ClickCounter`) under the THRUST rates: today's clicks as a six-digit odometer, all time, and the bar to the next click badge (`shared/clicks.ts`).
  - As in the design, the bar counts **today's** clicks. Whether the badges count a day's clicks or all-time clicks is for 8b to settle.
  - Past 10,000 it shows "Ten Thousand Club reached".
- **Click counts on the server:** the `Probe` counts the taps it credits (after the tap cap; none in safe mode) per player (the account when signed in, else the device), in today's entry it already keeps.
  - They're copied to D1 with the km (`daily_km.taps`, migration 0008).
  - Today is that day's rows and all time is the sum of all rows.
  - Signing in already moves a device's `daily_km` rows onto the account, so the counts add up with no new merge code.
  - Taps not yet confirmed show straight away and are corrected by the server's reply.
- **Migration 0008:** `daily_km.taps`, and an index on `daily_km (device_id, day)` for a guest's all-time sum.
- `JourneyTrack.tsx` and its CSS are kept but no longer used (removed once the flight view is approved).
- **Decided after the checks (prompt 33, 2026-11-20):**
  1. Safe mode (1f) uses the flight view (in its safe state) instead of its own muted track.
  2. The two new colours are approved.
  3. The idle-pause chip goes into the design file.
  4. The click badges count **all-time** clicks for now, so the bar in "You've clicked" moves to the all-time total.
- **Follow-up as built (2026-11-20, prompts 34–35; deployed by Claude at Nav's request, prompt 36):**
  - The safe-mode screen shows the flight view in its safe state, with the "Coasting · thrusters asleep" line under it. This replaces its muted track. The rest of 1f is unchanged.
  - "You've clicked" keeps today's odometer, but its bar and "to go" now count all-time clicks.
  - The account page (`/sign-in`, signed in) has a full-width "Back to the mission" button under your name. The footer keeps only the Privacy link.
  - The design file now has an "idle pause" signal state for 1a/1b (the blue PROBE IDLE chip, engine off, stars stopped), and 1f shows the flight view in its safe state, its frame now scrolling.
  - No migration.
- **Checked locally:**
  - Screenshots at 375, 390 and 1440 in both themes, next to the design file's 1a/1b. Also: the boost, the start and near Mars (phone and wide), a small crew, reduced motion, the final seconds, the idle pause, and the `/kit` states.
  - A scripted check passed in full:
    - Capped and safe-mode taps don't count.
    - The counts survive a reconnect.
    - Two devices on one email add up and share the count.
    - D1's `daily_km.taps` matches after the flush.
  - The 8a auth checks pass again.
  - `npm run build` passes.

## Phase 8: Accounts, leaderboards, profile and arrival

**Goal:** optional sign-in so progress follows you across devices, plus the leaderboards and the end of the mission.

**Split in three (agreed 2026-11-19).** The retune came first and was approved; 8a was built on 2026-11-19.
- **8a: Accounts and sign-in (1i).** Email link and Google sign-in, linking the device and merging its progress, sign-out, generated names, country, delete account and the privacy page. Migration 0007 (0006 went to the retune). Email sign-in goes live once onesmallclick.io is set up in Email Service; Google works as soon as its redirect address is accepted.
- **8b: Leaderboards (1g), profile (1j) and badges.** Needs the profile badge sprites (todo); placeholders until they're made. Also awards the click badges (Steady Finger 1,500, Iron Thumb 5,000, Ten Thousand Club 10,000) from the flight view phase's click counts.
- **8c: Arrival and credits (1k).** The credits, the next-destination vote and the new mission. **Changed by E0 (2026-11-20, prompt 43):**
  - The next-destination vote is a **two-way branch read from content/campaign.json**: at Mars, Ceres or Vesta (later Europa or Ganymede, and so on). It replaces the old three-way "Europa, Psyche or a Venus flyby".
  - The Venus flyby can return as a detour option in the daily vote pool (content/vote-options.json), with a checked fact.
  - The vote shows each branch's probe, distance and planet tech (1k), and the winner starts mission 2 with that branch's probe. Its art and names come in E2; until then OSC-1 flies on with a placeholder card.
  - The credits roll for everyone who helped, with names for signed-in players.
  - The arrival rewards (medal, planet tech, stamp, cosmetic) and the landing burn are E4b, and part 2 must be live before this first arrival.
- **8d: Crew emails (added 2026-11-20).** Two opt-in emails per leg to signed-in players: halfway and arrival. See "8d: Crew emails" below.

**8a as built (2026-11-19, prompt 30; deployed from 02849c8 with migration 0007 and approved by Nav, 2026-11-19)**
- **Answers (prompt 30):** signed in, pings and votes are once per account per day; signing out leaves the browser as a brand-new guest device (progress stays with the account); one of the three name offers is the device's own name; delete account is included; the privacy page lists privacy@onesmallclick.io; the screens the design lacks are built from the kit in 1i's style.
- **`/sign-in`** is the design's 1i for guests ("Join the crew", email, "Email me a sign-in link", "or", "Continue with Google", "Keep playing as guest · Crew #N" with the device's real crew number). Signed in, it becomes the name picker (straight after the first sign-in) and then the account view: name, email, country with one change, sign out, and delete account (tap twice). "Check your email" and the link's page (`/sign-in/confirm`, one "Sign in" button) are kit-built too. The header's "Sign in" shows your name once you're signed in.
- **Email link:** Turnstile first (action `signin`), then a random single-use token valid for 15 minutes, stored only as a hash; at most 3 links per address per 15 minutes and 5 per device per hour. The token rides in the link's #fragment, so it never reaches a server log. The link's page posts it when you press the button, so a mail scanner opening the link signs nobody in. Sending is `worker/email.ts` only (Cloudflare Email Service, `env.EMAIL.send`). It needs a `send_email` binding named EMAIL and an `EMAIL_FROM` address on an onboarded domain; until then the live site says email sign-in opens soon. Locally (`DEV_SIGN_IN_LINKS="1"` in `.dev.vars`) the link comes back on screen instead of being sent.
- **Google:** the server-side code flow with PKCE and a state cookie (`osc_oauth`, 10 minutes), scope `openid email`, `prompt=select_account`; no Google script on our pages. The ID token comes straight from Google's token endpoint, so its claims are checked (issuer, audience, expiry, verified email) without a signature check. The same address by email and by Google is one account.
- **Sessions:** a random token in an HttpOnly cookie (`osc_session`, 90 days, renewed when under 60 days are left), stored as a hash. The device cookie is unchanged.
- **The merge (decision 18)** happens in the `Probe` object: both are paid up to now, then the account keeps the higher level of each upgrade and the higher patch count, and credits and km since the last handover are added together. The device's km per day, pings and votes are attached to the account (`account_id`), and its open tabs reconnect as the account (close code 4001). The probe now keeps progress, today's numbers, the tap allowance, pings and votes under a player key (`a:<account id>` signed in, else the device id); people here and auto-thrust count an account once however many devices it has.
- **Names (decision 17):** generated only (`shared/names.ts`), unique across accounts; a taken name gets a number (`orbit_otter_42`). Only names of that shape are accepted, so nobody can type one.
- **Country (decision 16):** from Cloudflare's location when the account is made; one change, from a list of countries the browser can name.
- **Delete account:** the account, its sessions and sign-in links and its progress go; the devices, km, pings and votes stay as anonymous history; the browser becomes a brand-new guest.
- **`/privacy`:** a plain HTML page (`scripts/build-pages.mjs`) covering the device cookie, the game data, the browser storage, sign-in data, what other players see, Cloudflare (hosting, Turnstile with a link to its Turnstile Privacy Addendum, which invisible mode requires, and Email Service), Google, and how to delete or ask (privacy@onesmallclick.io). Linked from the sign-in screens; phase 9 links the legal pages from everywhere.
- **Migration 0007:** `accounts`, `sessions`, `login_tokens`, `account_id` on `devices` and `daily_km`, indexes for pings and votes by account.
- **Checked locally** with a scripted run of two devices on one email (merge, once-per-account ping and vote, names, country, sign out, delete, Google off locally, a forged callback refused): all 37 checks passed, plus the retune checks again. Screenshots of every screen at phone and desktop width. The real Google round trip can only be tried in Nav's browser.

**E4b part 1 as built (2026-11-20, prompts 49–50; deployed 2026-11-20, prompt 51, version c6e1027f; no migration; approved by Nav, prompt 52)**
- **Answers (prompt 50):** the share image is laid out at 360px and drawn at exactly 3× (1080 × 1080), and the Mars facts page is built now, ahead of E4.
- **The medal pace line** sits under "Your taps today" (1a/1b), from the arrival estimate the home already shows:
  - "Gold if we arrive by 15 Dec · on pace for Silver", a bar and "2.4 days to Gold". On Gold pace it reads "top tier · hold it"; on Bronze pace it aims for Silver ("Silver if we arrive by…", the days to Silver).
  - The rule is in `shared/medals.ts` (`medalFor`, `medalPace`), counted from the leg's launch with the medal days in content/campaign.json (Gold by day 25, Silver by day 30). Part 2 should award the medal at arrival with the same `medalFor`.
  - Hidden while the probe is idle (no estimate) and in orbit.
  - The medals are 10×15, drawn in code from the design's `medal()` (`src/game/rewardArt.ts`), shown at 2×. The `--medal-*` colours are now in `src/styles/theme.css`.
- **The Destination file card** (below the vote on phones, under the vote in the right-hand column on desktop):
  - "DESTINATION FILE · MARS", today's fact, "Fact N of 30", and "Next fact at 00:00 UTC" with a countdown.
  - Fact 1 on the leg's launch day (UTC), then the next one each midnight UTC, round again after 30 (`src/game/facts.ts`). Everyone sees the same fact.
  - Shown only on legs whose stop has facts in content/facts/ (Mars for now).
  - "Share fact" opens the design's share card preview (a modal dialog): "Save image" downloads a 1080 × 1080 PNG (`src/game/shareCard.ts`), "Copy link" copies `/destinations/mars#fact-N`, and "Close". What happened shows in the dialog.
  - The card stays deep space in both themes, with the fixed `--space-*` colours (two more palette colours added there: `--space-deep`, `--space-rule`). The share icon is the design's own (`buildIcons()`).
- **`/destinations/mars`:** a plain HTML page (`scripts/build-pages.mjs`) with all 30 facts, each with its NASA source and the quote that supports it, and an anchor per fact (`#fact-12`; the linked fact gets an orange border). One page per file in content/facts/.
- **Checked locally:**
  - Screenshots at 375, 390 and 1440 in both themes: the pace line on Gold and on Bronze pace (and hidden when idle), the card, the share dialog, the saved PNG (also with the longest fact), and the Mars page.
  - `npm run build` passes, and the badge, arrival and click checks pass again.

**8c as built (2026-11-20, prompts 45–46; deployed with migration 0010 on 2026-11-20, prompt 47; checked and approved by Nav 2026-11-20)**
- **Answers (prompt 46):**
  - The orbit pause is approved.
  - The branch vote closes at the next midnight UTC, or the one after if that's under 12 hours away; ties are settled by a logged random draw.
  - The credits show every signed-in name (reduce to the top 1,000 if the crowd gets big).
  - The per-leg balance is built now, not in E2.
  - The arrival rewards wait for E4b.
  - The medal pace line and the Destination file card are a small phase straight after 8c.
- **The tour** comes from `content/campaign.json` through `shared/campaign.ts`.
  - The `Probe` knows each leg's stop, start, length and crew balance.
  - A row in D1 `missions` is one leg.
  - The launch reset starts the tour again from Earth → Mars.
- **Arrival:** when the probe reaches the leg's end (from taps, coasting or `/admin`):
  - it goes into orbit: the probe, the signal timer and any setback wait, like the idle pause;
  - taps still earn credits but don't move or wake it;
  - the crew is snapshotted into `mission_crew`: everyone with at least one credited tap on the leg's days, with km and taps;
  - the log says "Arrived at Mars · Day N. N crew pushed us here with N taps".
- **The branch vote:**
  - At a stop with two ways on, the daily vote gives way to "Where next? The route splits". It's the same vote system, with option ids `branch:<stop>`.
  - The winner launches the next leg: a fresh mission row, the leg's length from the campaign, the log's "The crew chose Ceres" and "On to Ceres · OSC-2 Ceres Hopper sets off on a 186 million km leg".
  - At a stop with no vote (Ceres, Vesta), the next leg launches straight away.
- **The per-leg balance:**
  - Coasting and the crew's top speed scale with the leg's length (leg km ÷ 480M), so any leg takes about as long. For example, the Ceres leg coasts at 8.155 km/s.
  - The crew balance is recalibrated at each launch: the last 3 full days' push against the Mars leg's average. It's steadier than the whole-leg average the E0 sim tried: the second leg comes out at 27.3 days, not 24.6.
  - Km per tap and credits don't change.
- **The arrival screen (1k)** shows once per browser, within 3 days of an arrival (an arrival with no vote, like Ceres, still gets its screen).
  - The destination, with OSC-1 in orbit.
  - "MARS ORBIT REACHED · We made it", the date and time, and "N days · N crew · N taps".
  - The rolling credits: every signed-in name with its flag, guests as "…and N guest crew". It rolls in pixel steps; with reduced motion it's a list you scroll.
  - The branch vote, or "On to Jupiter" once the probe has moved on.
  - `GET /api/credits?mission=<id>` serves it.
- **The branch vote card (1k):** each branch shows its distance from here, its new probe (name and pitch; the art comes in E2), its planet tech with Gold/Silver/Bronze, a live percentage and a vote button. On the game home it replaces the daily vote card while in orbit.
- **The game home on any leg:**
  - The flight view draws the leg's destination and start in the design's code-drawn style (`destinationArt` in `src/game/flightArt.ts`).
  - The fork or the next stop come from the campaign, with "CREW VOTE AT MARS" or "ON TO VESTA".
  - In orbit: "IN MARS ORBIT · The crew is voting on where next", and the arrival card reads "Mars orbit reached · We arrived on…" with "Watch the credits again".
  - Only the Earth → Mars leg had milestones until E3 (now each leg's own, content/milestones/<stop>.json).
- **The mission log** covers the whole tour since the launch reset, with each entry's day counted from its own leg. New entries: ARRIVAL, ROUTE VOTE and NEW LEG.
- **Migration 0010:** the new `missions` columns (stop, from_stop, leg_km, crew_half, crew_count, taps, branch) and `mission_crew`.
- **Checked locally:**
  - A scripted run passed all 18 checks:
    - arrival and orbit;
    - the vote closing at midnight UTC;
    - the credits naming the signed-in player and counting the guests;
    - taps in orbit earning credits without moving the probe;
    - 2 votes to 1 choosing Ceres;
    - the Ceres leg's length and coasting;
    - the log;
    - Ceres going on to Jupiter by itself;
    - the reset going back to Mars.
  - The badge, click and sign-in checks pass again, and `npm run build` passes.
  - Screenshots: the arrival screen at 390 in both themes and at 1440, the home in orbit, and the Vesta leg.

**8b as built (2026-11-20, prompts 37–38; deployed with migration 0009 on 2026-11-20, prompt 39; checked and approved by Nav 2026-11-20)**
- **Answers (prompt 38):**
  - Signal Keeper I–IV at 3 / 7 / 21 / 30-day ping streaks.
  - Night Shift is THRUST taps credited between 02:00 and 04:59 local time.
  - Halfway Crew goes to anyone who pushed at any point in the mission before the probe passed halfway.
  - The Countries board counts everyone for now (signed-in only later).
  - The passport and cosmetics wait for 8c.
- **Leaderboards (1g), `/ranks`** (`src/pages/RanksPage.tsx`):
  - Players and Countries tabs, by km pushed today (UTC, the probe's day).
  - Players lists signed-in accounts only, the top 50. Countries counts everyone: an account by its country, a guest by its device's country.
  - Your row is pinned above the tab bar (sticky at the bottom on wide screens) and links to your profile. A guest's Players row says "Sign in to appear on the board".
  - `GET /api/leaderboard` (`worker/boards.ts`) works out each board's top at most once a minute per Worker instance. Your own row is looked up on each request. The page asks again every minute.
  - The design has no desktop version, so wide screens get a centred column.
- **Profile (1j), `/profile`** (`src/pages/ProfilePage.tsx`):
  - Your name, "Crew since day N · country", and three stats: total pushed, today, and pings in the last 30 days.
  - Badges as a 3×3 grid: Signal Keeper is one tile showing your highest level, then First Ping, Night Shift, Voter ×30, Halfway Crew, Mission Patch and the three click badges. Earned tiles are lit, the rest dimmed, as in the design.
  - The 30-day ping grid, today outlined, with your streak and Keeper level.
  - "Share my mission card" shares the milestone moment's text card, and a link goes to your account.
  - `GET /api/profile` gives the name, country, first-played date, all-time km and the last 30 days' pings.
  - Signed in, your name in the header links here; on phones the footer has "Profile" and "Account".
- **Badges** (`shared/badges.ts`; awarded by the `Probe`):
  - Kept per player (the account when signed in, else the device) in D1's `badges` table (migration 0009), and loaded with the day's numbers.
  - Checked when you connect (so earlier pings, votes, clicks and handovers count), after a ping, a vote, credited taps, a handover, and when the probe passes halfway.
  - A new badge shows a toast ("Badge earned: First Ping") on every tab of that player.
  - **Signal Keeper** uses your longest streak ever, from your ping history.
  - **Night Shift** uses the time zone Cloudflare gives for the connection (never the browser's), and it isn't stored.
  - **Halfway Crew:** when the probe passes 240M km, everyone with km between the mission's first day and that day gets it (to the day).
  - Signing in moves a device's badges onto the account (the account keeps the earlier date when both have one). Deleting the account deletes its badges.
  - The badges show the design's 9×9 icons at 3× until the PixelLab sprites exist.
- **The signal card** shows your real Signal Keeper level from today's streak (for example "Signal Keeper I · 4 days", "21-day ping streak · 9 days to IV"), instead of the design's placeholder "III".
- **Text:**
  - The delete-account text now lists badges.
  - The privacy page (updated 20 November) mentions click counts, badges, the Night Shift time zone check, and that the Players board shows signed-in names only.
- **After Nav's checks (prompts 40–41, 2026-11-20):**
  - **Pixel flags** on both boards, in place of the two-letter code box: next to each player's name and each country. There are 256 flags at 16×12, shown at 2× (`src/components/Flag.tsx`).
    - Made by `scripts/make-flags.mjs` from flag-icons (MIT, credited in `design/sprites/flags/`).
    - 54 busy flags were tidied by hand (`scripts/flags/overrides.json`).
    - Flags keep their real colours (an agreed palette exception).
  - **A profile icon in the phone header** (prompt 42), beside "here now" (or SAFE MODE): a 32px box with a 44px tap area. On wide screens your name button already opens the profile.
  - **The signal card's wording** before Signal Keeper I: "Ping streak · 2-day ping streak · 1 day to Signal Keeper I" (it used to say "Signal Keeper I · 1 day to I").
- **Checked locally:**
  - A scripted run passed all 18 checks: each badge rule, Halfway Crew not going to someone who pushed only after halfway, the merge of two devices' badges, the leaderboards as guest and signed in, the profile, and delete account removing badges.
  - The 8a sign-in checks and the click-count checks pass again, and `npm run build` passes.
  - Screenshots: `/ranks` (players, countries, guest) and `/profile` at 390 in both themes and at 1440, plus the signal card.

**What gets built**
- **Sign in (1i)** by email link or Google.
  - Signing in attaches the device's progress to the account.
  - The email link opens a page with a button; mail scanners that open the link don't sign anyone in.
- **Leaderboards (1g)** for players and countries:
  - ranked by km pushed today (UTC);
  - accounts only;
  - your own row pinned.
- **Profile (1j)**: badges, including the new profile badge sprites; distance; and the 30-day ping grid.
- **Display names and country** for each account.
- **Arrival & credits (1k)**: rolling credits, then the next-destination vote. A new mission starts when that vote closes.
- **A basic privacy policy**, because this phase starts storing email addresses.

**Data changes**
- **D1:**
  - `accounts` (id, email, google_sub, name, country, created_at)
  - `sessions` (id_hash, account_id, expires_at)
  - `login_tokens` (token_hash, email, expires_at, used_at)
  - `badges` (player_id, badge, earned_at)
  - a new `account_id` column on `devices`
- **Mission credits** come from `daily_km` per account.
- **Leaderboards** are worked out once a minute and cached, not recalculated for every view.

**Outside setup (you):**
- a Google OAuth client in the Google Cloud console;
- the email sender (see "Email for sign-in");
- secrets via `wrangler secret put`.

**How you test it**
- Sign in by email on your phone and by Google on the laptop with the same address. You should end up with one account and merged progress.
- Check you appear on the leaderboard.
- Sign out. Anonymous play should still work.
- In `/admin`, set the distance to just short of 480M km. You should get the arrival screen, the credits and the next-destination vote.

**Main risks**
- **Merging progress when one person has two devices** (decision 18).
- **The email needs a domain you own.** Sign-in emails can't come from workers.dev, so onesmallclick.io has to be on Cloudflare before this phase, not at launch.
- **Display names on public boards** (decision 17).

## 8d: Crew emails (added 2026-11-20)

**Goal:** bring signed-in players back at the two moments that matter most on each leg. At halfway, an email asks them to help make the push. At arrival, a round-up shows their contribution, shouts out the top contributors and invites everyone to vote on the next destination, including "if you missed out, don't worry, help us on the next journey!". After 8c, before launch. **Moved to the payday plan (2026-11-20):** it can't fully work until onesmallclick.io is bought and added to Cloudflare, Email Service is turned on for it, and Workers Paid is switched on. Email sign-in needs the same three, so both go live together after payday (docs/todo.md, "Payday").

**Idea from Nav (2026-11-20, while approving 8c).** Only accounts get emails, which also gives players a reason to sign in.

**What gets built**
- **Consent (opt-in, never pre-ticked).** These are game updates, not sign-in emails, so they're treated as marketing:
  - an unticked "Email me mission updates (about two a month)" box when an account is made (the name picker);
  - a toggle on the account page and the profile;
  - existing accounts are asked once in the game (a small card), never opted in automatically;
  - stored with when and where consent was given.
- **One-click unsubscribe in every email.** A signed link that works without signing in, plus the `List-Unsubscribe` and `List-Unsubscribe-Post` headers, with a small confirmation page.
- **The halfway email** goes out when the leg's Halfway milestone is reached. It shows:
  - your km, clicks, pings and votes this leg, and where that puts you in the crew (e.g. "top 12%");
  - the crew's numbers and the medal race ("On pace for Silver: 2 days faster and we get Gold");
  - one button: "Make the push".
- **The arrival email** goes out when the probe arrives. It shows:
  - your total contribution for the leg, the medal and the planet tech earned (once E4b exists);
  - the top 10 contributors by their public generated names (already public on the leaderboards);
  - for anyone who didn't help: "If you missed out, don't worry, help us on the next journey!";
  - the main button: "Vote now: Ceres or Vesta?", while the destination vote is open.
- **The landing burn email** (added 2026-11-25, prompt 85, Nav's idea): when a leg's landing burn starts (E4b part 2b, `Probe.onBurnStart`), opted-in accounts get "The final burn has started: OSC-1 lands on <stop> within the hour. Join the final push" with the countdown's end time, the 2,000,000 km target and one button, "Join the burn". Sent at once in fast batches (the burn lasts an hour), at most once per account per leg, and never to anyone with the game open right now. It makes three crew emails per leg, so the opt-in box says "a few a month".

- **Sending:**
  - all of it through `worker/email.ts`;
  - from a separate address from the sign-in emails (e.g. `crew@onesmallclick.io`), so spam reports on updates can't hurt sign-in links;
  - in batches over a few minutes, not all at once;
  - each send recorded, so nobody gets the same email twice;
  - deleted and opted-out accounts skipped.
- **The emails themselves:** plain text plus simple HTML in the game's voice, with a pixel header image hosted on the site. No tracking pixels and no tracked links.
- **`/admin`:** preview each email for any account, send a test to yourself, and see the last send's numbers.
- **The privacy page** gets a section on crew emails and how to stop them.

**Data changes** (the next free migration number)
- `accounts`: `email_updates` (on/off), `email_updates_at` and `email_updates_source`.
- `email_sends` (account_id, mission_id, kind, sent_at), one row per account per mission per kind (kind: halfway, burn, arrival).

**How you test it**
- Opt in on a test account. In `/admin`, move the distance past halfway: one halfway email arrives with the right numbers, and moving past it again sends nothing new.
- Move to arrival: the arrival email arrives, with the top contributors and the vote button. A test account that didn't help gets the "next journey" line.
- Click unsubscribe in the email: it works without signing in, and the next send skips you.
- A guest and an opted-out account get nothing.

**Main risks**
- **Consent rules (UK PECR and GDPR).** Opt-in plus easy unsubscribe is the safe pattern. Claude isn't a lawyer, so check the wording before launch.
- **Deliverability.** Keep it to two emails per leg, use a separate sender, keep the content plain, and send in batches. Email Service is still in public beta, so check its sending limits.
- **Cost.** Workers Paid includes 3,000 emails a month, then about $0.35 per 1,000.

**8d-1 status (built 2026-12-06, prompt 159; migration 0024; LIVE prompt 160, version 4bce7a34, tag 8d1-live)**
- **Decisions (prompt 159, Nav: "go back to 8d", taken as the recommendations):** split into 8d-1 (consent and unsubscribe, before launch) and 8d-2 (the three emails, after launch and before the first halfway); the box reads "Email me mission updates (a few a month)"; accounts from before 8d are asked once.
- **Data (migration 0024):** `accounts.email_updates` (0/1), `email_updates_at`, `email_updates_source` (name-picker, account, home-card, unsubscribe), `email_updates_asked_at`; `email_consent` (every change of mind: when, yes or no, where; deleted with the account); `email_sends` (one row per account, mission and kind, for 8d-2).
- **Asking:** the name screen has the box, unticked (`POST /api/auth/name` takes `emailUpdates`); answering there counts as asked. Accounts from before 8d (name chosen, never asked) see a "Mission updates" card on the home (`src/components/CrewEmails.tsx`): "Yes, email me" or "No thanks" (`POST /api/auth/email-updates`). The account page (/sign-in) has a "Crew emails" switch. `/api/session`'s account has `emailUpdates` and `emailUpdatesAsk`.
- **Unsubscribe (`worker/crewEmails.ts`):** a signed token (HMAC with `DEVICE_SECRET`, labelled `crew-unsubscribe:`) that never expires and stops working when the account goes. `POST /api/email/unsubscribe?t=` (no sign-in, no origin check: it can only switch emails off) for the mail app's one-click button (`List-Unsubscribe` and `List-Unsubscribe-Post`, which Cloudflare allows); `/unsubscribe?t=` is a page with one "Stop crew emails" button, so a mail scanner opening the link changes nothing.
- **Sending:** `worker/email.ts` `sendCrewEmail()` through a second binding, `CREW_EMAIL`, allowed to send only from crew@onesmallclick.io (`CREW_FROM`); one recipient per email (each has their own unsubscribe link); Cloudflare's rate or daily limit comes back as `limit`. `crewLayout()` makes the plain text and simple HTML (the link-preview image as header, the game's colours, no tracking).
- **/admin:** Messages tab › Crew emails: opted in, said no, not asked yet, unsubscribed; "Send a test to me" (owner; locally a preview).
- **Privacy page:** "Crew emails (mission updates)".
- **Checks:** `scripts/check-crew-emails.mjs` (29 pass, twice); check-auth, check-messages and check-admin still pass.
- **Checked by Nav (prompts 160–161):** the account switch, the /admin test email from crew@onesmallclick.io, and the home card (it shows only to accounts that haven't answered: using the account switch first counts as answering).
- **Deployed (prompt 160):** encrypted backup pre-8d1 (Drive upload by Nav), migration 0024 `--remote`, `npm run deploy`. Smoke test: home, /unsubscribe, /privacy (the new section), /sign-in, /api/health 200; a made-up unsubscribe token 400, a GET 404; the admin route and a guest's email-updates 401; the box's wording in the bundle. All 7 live accounts are "not asked yet", so they see the home card.
- **8d-2 as built (prompts 217-218; LIVE 14 Dec, prompt 219, version da898a09, tag `8d2-live`, no migration):**
  - **Moments (worker/probe.ts):** halfway (when the leg's `halfway` milestone is reached, after the Halfway Crew badges), the landing burn (`onBurnStart`; accounts with the game open then are recorded as skipped) and arrival (after the credits are saved, read before the next leg launches). Each queues one `email_sends` row per opted-in account (not banned) and keeps the moment (`CrewMoment`, shared/crewEmails.ts) in the Probe's `crew_job` table; the alarm sends a batch (20 every 10 s; the burn 50 every 2 s), waits 10 minutes if Cloudflare says slow down, and drops what's still unsent after 24 hours (the burn: 45 minutes). Anyone who opts out, is deleted or banned before their batch is skipped.
  - **Content (worker/crewSend.ts, wording in `content/crew-emails.json`, a draft until Nav approves it: production queues nothing until then):** halfway: the leg's km and crew so far, the medal pace, your km, taps, pings and votes this leg and your band of the crew (top 1/5/10/25%/half, from everyone's km at the moment), or "not too late" if you haven't pushed; "Make the push". Burn: the landing time (UTC) and the km target; "Join the burn". Arrival: day, crew, taps and medal, the planet tech at that medal, your part (from mission_crew) or "If you missed out…", the top 10 signed-in crew by name (hidden and banned left out), and "Vote now: Ceres or Vesta?" (or "See the next leg"). Km and miles side by side; header images from public/share/ (milestone-halfway, burn, arrival-<stop>, else default). The layout (`crewLayout`) gained a list and paragraphs after it.
  - **/admin › Messages › "The three crew emails":** each moment's sent, waiting, failed and skipped; a preview of any of the three for any account (as if the moment happened now; arrival: the last one), shown as it looks and as text, with an example unsubscribe link; "Send it to me" (owner). Locally nothing is sent: the Probe keeps the emails in `crew_outbox` (`GET /api/admin/crew-email-outbox`).
  - **The launch wipe** clears `email_sends` (mission numbers start again) and the Probe's crew tables.
  - **Checks:** `scripts/check-crew-sends.mjs` (26 pass, twice); check-crew-emails, check-burn, check-arrival, check-h3 and check-wipe (now also: no crew email records) pass.
- **8d-2 (the plan, prompt 159):** the halfway, landing burn (from `Probe.onBurnStart`) and arrival emails, queued in `email_sends` and sent in batches by the Probe's alarm, km and miles side by side, the wording in content for Nav to approve, /admin previews.

## Phase 9: Launch hardening, ads and legal pages

**Phase 9a status (2026-11-20, prompts 53–54; IN PROGRESS, not deployed; migration 0011 not applied live)**

Answers (prompt 54): split phase 9 into 9a (now) and 9b (after payday); the cap is 50 pings and 50 votes per network per day; the site is run by websitesbynavee.co.uk, contact naveessharma@gmail.com for now; anyone can play as a guest, under-13s ask a parent before signing in; Lighthouse runs with npx (not added to the project).

Done and committed (checked locally where it says so):
- **The per-network daily cap** (`shared/caps.ts`, `worker/caps.ts`, migration 0011 `network_caps`). Ping and vote check it before the bot check and count only the ones that go through; over the cap they're refused with "busy-network" and a toast ("Lots of pings came from your network today…"). The network is an IPv4 address or an IPv6 /64, kept only as an HMAC with the day (keyed from DEVICE_SECRET); rows before yesterday are deleted as new counts land. `/admin` has a "Network cap · today" card (`GET /api/admin/networks`: hash prefixes and counts only). **Checked:** a scripted run of 51 devices on one network passed all 9 checks (50 pings and 50 votes go through, the 51st of each is refused, only a 32-hex hash is stored, the /admin report, old days cleared); the IPv6 prefix was checked by hand.
- **Terms and Contact pages** (`/terms`, `/contact`, plain HTML from `scripts/build-pages.mjs`), and the privacy page now names websitesbynavee.co.uk as the data controller, gives naveessharma@gmail.com instead of privacy@onesmallclick.io (not set up yet), explains the network cap, and has the under-13 line. **Checked:** all three build and load (200); not yet looked at in screenshots.
- **Privacy · Terms · Contact linked from every page:** the content pages' footer, the game's phone footer (its own row) and a new small desktop footer, the sign-in screens and the "Lost signal" page. Not yet checked in screenshots.
- **The crash screen** (`src/components/CrashScreen.tsx`): an error boundary around the app ("Something went wrong · Reload"), plus `POST /api/report`, which writes app crashes and up to 3 uncaught errors per page load to the Workers Logs (nothing stored). `/?crash` shows it in local dev only. Not yet checked in a browser.
- **The load test script** (`scripts/load-test.mjs`): local by default, refuses the live site without `--live`. First result in docs/load-test.md.
- **docs/launch-checklist.md:** the phone checklist for Nav, and what 9b must do before the launch reset.
- `npm run build` passes.

Done in prompt 55 (2026-11-20):
- **The load test, finished** (docs/load-test.md). The collapse between 100 and 500 players was real work in the probe: every tap batch rebuilt "who's online" about seven times from every socket's attachment (N×N work a second). **Fixed:** the list is kept for 5 s and cleared whenever a socket opens, closes or changes, and a socket's "last seen" is rewritten every 15 s, not on every batch. After the fix: 2,000 players at 33 ms (p95 134 ms) with nobody dropped; it fell over locally at 3,000. 2,000 players is about Cloudflare's soft limit for one object (1,000 requests a second), so **no relay objects for now**; the next step past ~1,500 players tapping at once would be sending tap batches less often in a big crowd. The script now counts each stage on its own, times out stuck connections and stops after a stage that fell over.
- **Rows written are counted** and shown in /admin ("Rows written an hour (probe / D1)").
- **Monitoring** written down in docs/launch-checklist.md ("Monitoring").
- **The scripted checks moved into scripts/** (`check-auth.mjs`, `check-clicks.mjs`, `check-badges.mjs`, `check-arrival.mjs`; each takes the base URL, default localhost:5173). Re-run after the probe change: sign-in 37/37 and arrival 18/18 pass; clicks passed its 8 probe checks and then stopped at the step that reads local D1 through wrangler, which (like `check-badges.mjs` and `cap-test.mjs`) couldn't start on this laptop ("spawn UNKNOWN": six old dev servers from this morning were still running and Claude wasn't allowed to stop them).

**Storage costs (prompt 55 proposal, OK'd by Nav in prompt 56, built).** Each player with the game open wrote about 2,200 rows an hour to the probe's SQLite and 1,000 to D1 (about $75 a day for 1,000 players around the clock on Workers Paid, and only ~45 player-hours a day on the free plan). Now: players' progress is saved every 60 s (the shared distance stays at 5 s), rows are updated in place instead of replaced, D1 gets km, taps and progress every 5 minutes, "last seen" is written at most hourly (also on page loads), and the /admin clock offset only when it changes. The km waiting for D1 are kept in a new table in the probe's SQLite (`d1_queue`, written with the 60 s save), so a restart loses at most a minute of them, not 5 minutes; a flush only takes off what D1 confirmed, and one flush runs at a time. **Measured after:** about 227 rows a player-hour in the probe and 77 in D1, about 10× fewer (a little short of the 15× estimate). Checked: sign-in 37/37 and arrival 18/18 still pass; a scripted restart test showed the queued taps survive a restart and the queue is empty after the flush. Locally, the dev server's code reload leaves the old copy of the probe running, and it flushed its own copy too, so that test double-counted. On Cloudflare only one copy runs, which it enforces when a copy touches its storage, so every flush now reads the probe's storage before sending. The trade-offs Nav accepted: after a restart players can lose up to a minute of credits, and the leaderboards' "today" lags up to 5 minutes.

Done in prompt 57 (2026-11-21): **the automated checks** (docs/launch-checklist.md, "Automated").
- **Scripted checks, all pass** (after the storage change): `cap-test.mjs` (now takes a base URL), `check-clicks.mjs`, `check-badges.mjs` (earlier this session: `check-auth.mjs` 37/37, `check-arrival.mjs` 18/18).
- **Screenshots** (headless Edge, 39 of them): /terms, /contact, /privacy, /sign-in, the game home with its footers, and the crash screen at 375, 390 and 1440 in both themes, plus the busy-network toast (the ping answered "busy-network", the real refusal's reply) on a phone in both themes and on desktop. No sideways scroll and no page errors anywhere. **Fixed:** on a phone, sign-in's "Privacy · Terms" wrapped one link per line and had no Contact link; they're now on a line of their own with Contact.
- **Lighthouse 12** (`npx`, Edge, the built site served with brotli like Cloudflare) on the game home, How to play, a milestone page, the Mars facts page, Privacy, Terms and Contact, phone and desktop:
  - Accessibility **100 on every page in both themes** after two fixes on the milestone pages: the postcard stamp's number was 4.14:1 on the paper (now `--text-stamp` is #8a4620, already in the palette, 5.70:1; its border keeps #a8582a; the in-game postcard gets it too), and the source links were 16px tall (now 24px targets).
  - Best practices 100 (the game home's only miss is console errors from having no API behind the static server).
  - SEO 100 once **`public/robots.txt`** exists: until now `/robots.txt` served the game page live, which crawlers read as a broken robots file. A Sitemap line waits for the domain (9b).
  - Performance: content pages 95–100 on a phone and 100 on desktop; the game home 89 on a phone (LCP 3.8 s on Lighthouse's slow-4G) and 100 on desktop. Content pages' phone LCP (~2.9 s) is the fonts: they're set to stay invisible until loaded (on purpose, so the pixel text never changes font), and Lighthouse's slow-4G shows that wait. Left as is.
  - **For Nav:** Lighthouse flags the game home on a phone for small text: about 40% of its text is the design's 11px labels (flight view, vote footer, "You've clicked", streak, header line, fact card), and it wants 60% at 12px or more. It's at 59.7%, so it fails the audit only just. Left as designed unless Nav wants the labels at 12px.
- **Keyboard only:** every control on the game home is reachable by Tab at 390 and 1440 (21 and 17 stops) with a visible focus ring (THRUST's is the 8-sided blue plate); the Upgrades sheet and the Share fact dialog are modal `<dialog>`s, so Tab stays out of the page behind, Esc closes them and focus goes back to the button that opened them.
- **Reduced motion:** with it on, nothing animates on the game home, How to play or sign-in (3–14 animations run without it).

**Deployed (prompt 58, 2026-11-21, by Claude at Nav's request):** live D1 backed up to `Documents\onesmallclick-backups\d1-onesmallclick-2026-11-21-pre-9a.sql` (not in git: it holds emails), migration 0011 applied remotely, `npm run deploy` (version 17358aa0). Checked live: every page and `/api/health` answer 200, `/robots.txt` is the new text file, the served bundle is the new build, the milestone pages have the stamp and source-link fixes, and D1 has `network_caps` with 0011 recorded. The probe closed the vote by its own alarm at 00:00 UTC after the deploy. Nobody had tapped since, so the 5-minute D1 flush hasn't been seen live yet: added to Nav's phone checks (docs/launch-checklist.md, step 15).

**Lighthouse on the live site** (prompt 59; content pages only, because every visit to the game home makes a live guest player): How to play, the Halfway milestone page, the Mars facts page, Privacy, Terms and Contact, phone and desktop. **Accessibility, best practices and SEO 100 on all 12 runs; performance 97–100** (phone LCP 1.1–1.5 s, desktop 0.3–0.7 s). Faster than the local runs, which waited longer for the fonts.

**Checked (prompt 60, 2026-11-22):** Nav did all 15 phone checks: fine. Nav OK'd 12px labels: every 11px label in the app is now 12px (36 rules; built and pushed, goes live with the next deploy).


**Goal:** ready for real players.

**What gets built**
- **A generous per-network daily cap.** Network addresses are stored only as hashes.
- **A load test with simulated players.** Relay objects get added only if the numbers say so.
- **AdSense in the ad slots** once the account is approved, with Google's consent message for UK and EEA visitors.
- **Pages:** privacy, terms and contact, plus error pages.
- **Domain:** onesmallclick.io connected.
- **Monitoring:** Workers logs and analytics.
- **Fresh start:** "Reset mission (keep players)" from `/admin` (decision 6): the mission, its milestones, the vote round and the mission log start again, and the real start date is set. Devices, pings, streaks and progress are kept.
- **The launch checklist:** Lighthouse, an accessibility pass, both themes, reduced motion and real phones.

**Data changes**
- `network_caps` (day, net_hash, count).
- No wipe: the launch reset clears only the mission's own rows (decision 6).

**How you test it**
- Read the load-test report.
- Check the ads sit in their slots, at least 150px from THRUST.
- Visit from a UK connection. The consent message should appear.
- Check the legal pages are linked from every page.
- Run through the checklist on your own phone.

**Main risks**
- **AdSense approval** can be slow and can reject new, thin sites. Apply only once the content pages are live.
- **A traffic spike on the free plan.** Move to Workers Paid before launch (decision 20).

**Phase 9b as built (prompts 223-224; BUILT 14 Dec, ads OFF until AdSense approves; deployed with ads off prompt 225, version 2ee642c8, tag `9b-off-live`; no migration):**
- **Decided (Nav, prompt 224, my recommendations):** fixed ad units only, never Auto ads; ads on the landing page (between Real space and Questions), How to play, and every approved milestone and destination page, one slot each; **no ads in the game (/play) at first** (accidental taps in a clicker are AdSense's commonest reason to ban a site; revisit once the account has a record); none on Privacy, Terms, Contact or Lost signal; the live load test a few days before launch, not now.
- **Fixed now (goes live with the next deploy, whatever AdSense says):** the content pages showed an empty dashed "AD SLOT · 320×100" box to everyone, AdSense's reviewers included. Gone: no slot markup at all while ads are off.
- **`content/ads.json`:** the publisher id (`client`, as in public/ads.txt), `slot` (null: the display ad unit's number, from AdSense once approved), the privacy page's Ads section and the sentence that replaces "There are no ads…" (draft), `privacyApproved` (null). **Ads come on only when both `slot` and `privacyApproved` are set**, at build time: then the head gets Google's adsbygoogle.js (which also brings its consent message for the UK, EEA and Switzerland), the page gets one responsive `<ins class="adsbygoogle">` under an ADVERTISEMENT label, and the privacy page gets the Ads section and its updated date.
- **`scripts/ads.mjs`:** `ADS_ON`, `adHead()`, `adSlot()`; used by `scripts/build-pages.mjs` (`page({ ads })`: How to play, approved milestone and destination pages) and `scripts/landing.mjs`. `ADS_TEST=1` builds as if on (test slot number), for checks only. Styles in `src/content/pages.css`: the unit reserves 100px so the page doesn't jump, and an unfilled unit collapses.
- **The game:** unchanged. Its `AdSlot` placeholders still show only in dev or with `?ads=preview`.
- **Checks:** `scripts/check-ads.mjs` (14 pass): off: no script, slot or placeholder anywhere, privacy unchanged; on: the script and exactly one slot on the landing, How to play and all 18 approved milestone and destination pages, none on Privacy, Terms, Contact or drafts, the landing's slot between Real space and Questions, privacy's Ads section, no Auto ads, no ad script in the game. Screenshots with `ADS_TEST=1` at 375, 390 (light) and 1440: no sideways scroll; the landing's slot is 727px and more from either Start pushing button; locally Google serves nothing, so the slots collapse as designed.
- **To turn ads on (once AdSense approves; Nav's part in the AdSense dashboard):**
  1. Ads › By site › onesmallclick.io: turn **Auto ads off**.
  2. Ads › By ad unit › Display ads: make one unit ("OneSmallClick pages"), square or responsive, and send Claude its `data-ad-slot` number.
  3. Privacy & messaging › European regulations: create the consent message for onesmallclick.io (3 choices: Consent, Do not consent, Manage options) and publish it. US state regulations: optional.
  4. Approve the Ads wording in content/ads.json. Then Claude sets `slot` and `privacyApproved`, runs check-ads, and deploys when Nav says "deploy". Check from a UK connection: the consent message shows on the landing page.

**ART1 as built (prompts 226-227; LIVE 14 Dec, prompt 228: backup pre-art1, version d31d358d, tag `art1-live`; no migration): the 6 Dec PixelLab art wired in.**
- **Engine flames for the new probes (prompt 228, Nav OK'd the free way):** `ProbeArt` places the blue flame (`flight/flame-sheet.png`, steps(4) 0.32 s, still under reduced motion) behind each new probe at its own nozzle (`NOZZLE` in `src/components/ProbeArt.tsx`), wherever the engine is on: the flight view (2× while boosting; its own OSC-1 flame now only for OSC-1), the arrival screen, the landing burn, the reveal, welcome back and sign-in. The Titan Glider has none (it glides, nose first). Screenshots at 390 and 1440: THRUST unchanged (520, 425), no sideways scroll. LIVE prompt 229, version 049a9e3c, tag `flames-live`.
- **Map and reveal** (`src/game/mapArt.ts`, `src/game/stopSprites.ts`): every stop is its PixelLab still at 1× (Ceres, Vesta, Ganymede, Titan, Enceladus, Uranus, Miranda, Titania, Neptune, Pluto, Arrokoth and the heliopause crescent, plus E2's Jupiter, Saturn and Europa); the drawn balls stay only as a fallback. The probe's ring is `probe-ring.png` (54×54); the asteroid and Kuiper belts repeat PixelLab's rock clusters (`flight/belt-*.png`, and `-v` turned a quarter for the desktop's vertical strips).
- **Big screens** (`src/components/StopImage.tsx`): the arrival screen (256), the landing burn (256, 512 wide) and its result (128) show the stop's still at the largest whole-number scale that fits, centred (Ceres 6×, Vesta 4×). Mars and Earth unchanged.
- **Flight view:** the engine flame is PixelLab's blue one (Nav, prompt 227): `flight/flame-sheet.png`, 4 frames of 27×14 made from flame-1..4 (right edges at the nozzle), 1×, 2× while boosting, `steps(4)` 0.32 s; the crossing comet is `flight/comet.png` at 2×; Vesta ahead is `flight/vesta-small.png`; the destination and the stop behind switch to their stills once those fit the drawn size. The drawn flame and comet are gone from flightArt.ts.
- **Lucky comet:** `fleet/comet-lucky.png` at 2× (48×46); its path already ran down and left, as the tail points.
- **Medals** (`src/game/rewardArt.ts`): `medals/<medal>.png`, 14×24: 1× in lists, the map and the home's pace line; 2× on the map's stop card; 3× (4× wide) in the arrival rewards.
- **Stamps:** `stamps/<stop>.png` at 32×32 for every stop but Mars (its 32px sprite) and Earth. The route-choice icon `stamps/branch.png` heads the branch vote ("WHERE NEXT? THE ROUTE SPLITS").
- **Engine loops (not done):** PixelLab's `animate_image` was tried on OSC-2 Ceres Hopper twice (2 generations): the first wobbled the legs with no flame, the second turned the solar panels into glows. It doesn't add a flame to a finished sprite, so the other 9 weren't spent. The flight view's blue flame already shows behind every probe; the new probes are stills elsewhere (arrival, burn, reveal, welcome back, sign-in). Options: composite the blue flame onto each still at its nozzle (free), or have PixelLab draw a flame frame first (edit) and then animate.
- **Not in ART1:** the five trails (2c's cosmetics), the Sun (no place yet), the other legs' link previews.
- **Checks:** tsc and the build pass; check-leg ceres finds the map art and stamp. Screenshots with the local game driven through a Mars landing, the next leg, its burn and arrival (390 dark, 375 light, 1440 dark): no broken images, THRUST where it was (520 at 390×844, 549 at 375×667), no sideways scroll except /map at 1440, which did that before ART1 too.

---

### Domain move status (prompts 143–148, 2026-12-06)
- **Bought:** onesmallclick.io (Nav, prompt 143). The zone is Active in Cloudflare.
- **Nav's dashboard steps (done):** onesmallclick.io added to the Turnstile widget's hostnames (prompt 145); `https://onesmallclick.io` added to the Google OAuth client as an origin, with the redirect URI `https://onesmallclick.io/api/auth/google/callback` (the workers.dev ones kept for now).
- **Code (prompt 146, version 030a4342, tag domain-live):** wrangler.jsonc `routes` with `custom_domain: true` for onesmallclick.io and www.onesmallclick.io (Cloudflare made the DNS records and certificates); `SITE_URL` is https://onesmallclick.io (Discord links, push); `"workers_dev": true`, because adding routes turns the workers.dev address off by default (the first deploy, f0c63da5, did, for about two minutes).
- **Checked on onesmallclick.io:** home, How to play, fact pages, crew links, the app files, /api/session, the live socket (101), and the Google sign-in hand-off with the new redirect address. www serves the same site.
- **Phone check (prompt 148):** Nav's Google sign-in, Ping and /admin all work on onesmallclick.io.
- **The redirect (prompt 148, version b047c016, tag redirect-live):** `worker/index.ts` sends a 301 for any GET or HEAD page on a workers.dev host or www to the same path and query on `SITE_URL`'s host. `/api/*` is not redirected (open tabs on the old address keep working; a 301 would turn POSTs into GETs). wrangler.jsonc `run_worker_first` is `/*` with `!` exceptions for the static folders (assets, sprites, fonts, icons, postcards, app, share, content.css, sw.js, the manifest, robots.txt), and the Worker hands every other page to `env.ASSETS`. Checked live: workers.dev and www pages 301 to onesmallclick.io; workers.dev `/api/session` 200; every onesmallclick.io page, the app files and the scripts 200.
- **Still to do (docs/todo.md "Payday" step 2):** link previews in the Facebook and X debuggers; the Google sign-in branding links; then email sign-in (step 3) and AdSense (step 5). No sitemap yet, so robots.txt has no Sitemap line.
- **What players notice:** guests start fresh on the new address (cookies belong to each address); accounts just sign in again. That's fine before the 15 Dec wipe. Apps installed from workers.dev may need installing again after the redirect.

## S: Sharing and invites (K-factor) (added 2026-11-20)

**Goal:** make the game spread. Every big moment is easy to share to WhatsApp, X, Facebook and the rest. Every share carries a personal crew link, and new players who come through it land straight in the game. Build it after 9a and before E1, so it's ready for launch.

**Split and decisions (Nav, prompt 62, 2026-11-22):** S1 = the share kit, crew links with the invite banner, link previews, the share moments, the result line and the share counts; S2 = recruits, recruiter badges, "your recruits have pushed X km" and the K-factor panel. Decisions 26–28 approved as written. Preview images made by a script from the existing sprites and committed. Links built from the site's own address. The 12px labels go out with S1.

**S1 status (built 2026-11-22, prompt 62; approved by Nav and deployed 2026-11-23, prompt 63, version 0bf5a6ee):**
- **Crew links:** `/c/<code>`, a random 6-character code per player (account when signed in, else device), made the first time they share (`GET /api/crew-link`). A guest's code moves to their account on sign-in if the account has none. Deleting the account deletes its code. Table `share_links` (migration 0012).
- **One share kit** (`src/components/ShareSheet.tsx`): the phone's share sheet first (touch screens only), then WhatsApp, X, Facebook, Reddit, Telegram and Copy (copies the message and the link). Plain links, no SDKs. Every link is `…/c/<code>?m=<moment>&d=<detail>&v=<channel>`, built from the site's own address.
- **Share moments:** the milestone moment (message + the result line), arrival, the branch vote ("Ask the crew to vote"), the signal's final hour (an orange "ask the crew to Ping" button under the signal card when under an hour is left and the probe isn't paused), safe mode ("Ask the crew to wake it"), a badge earned (Share on the badge toast), your rank and your country's ("Rally United Kingdom", naming the country just above), the daily fact (the card, Save image and the kit), the profile's mission card (the result line), and a share row on the milestone and destination pages. The landing burn's share waits for the landing burn (E-phases).
- **Texts:** content/share.json (the message, the preview text and the image per moment), approved by Nav 2026-11-23 (prompt 63).
- **Link previews:** Open Graph and Twitter card tags on the game and every content page. The Worker runs first for `/c/*`, `/milestones/*`, `/destinations/*` and `/how-to-play` (`run_worker_first`) and rewrites them with HTMLRewriter: a crew link gets "orbit_otter invited you to the crew", a line per moment (with the sharer's all-time km, or a no-km line for a new player) and the moment's image; links are made absolute from the request's own address. Crew links are `noindex`.
- **Preview images:** 14 at 1200 × 630 in `public/share/` (default, six milestones, arrival at Mars, the Ceres/Vesta vote, signal, safe mode, badge, countries, Mars's destination file), made by `node scripts/make-previews.mjs` from the shipped sprites, fonts and kit with headless Edge. No PixelLab generations.
- **The invite landing:** a crew link opens the game at `/` (the address is tidied before the first render) with "orbit_otter invited you to the crew" over it, on the game home and in safe mode. Not shown for your own link.
- **Counts:** `share_counts` (day, moment, channel, shares, visits), counters only. A share is a share button pressed (`POST /api/share`); a visit is a crew link opened in the game (`GET /api/crew/<code>`, so preview robots don't count, nor your own link). /admin has a "Sharing · last 7 days" card.
- **Privacy page:** a "Sharing" section (crew links, the counters, no share scripts), updated 22 November 2026.
- **Checked locally:** codes made once per player, preview text and image per moment, own-link visits not counted, bad input refused (400) and other sites refused (403), /admin counts, the auth check (ALL PASS, incl. delete account), screenshots at 390 and 1280 wide (invite banner, share sheet on the profile and the fact card, ranks, a milestone page, the final-hour button, safe mode, the badge toast), no console errors, `npm run build` clean.
- **Deployed 2026-11-23 (prompt 63):** live D1 backed up to `Documents\onesmallclick-backups\d1-onesmallclick-2026-11-23-pre-S1.sql`, migration 0012 applied `--remote`, `npm run deploy` → version 0bf5a6ee (with the 12px labels). Live checks: every page and preview image 200, the live bundle matches the build, content pages carry absolute preview links, a crew link's preview has the sharer's name, the moment's line and image and `noindex`, your own link isn't counted as a visit, the privacy page has its Sharing section.
- **After the domain is live:** check crew-link previews in the Facebook and X link debuggers; the bare game address (`/`) keeps relative preview links (the Worker doesn't see it, to save a request per game load), which most chat apps resolve but Facebook may not.

**S2 status (built 2026-11-24, prompts 64–65; deployed 2026-11-24, prompt 66, version 5875b23d):**
- **Rules** (decisions 26–27, details agreed in prompt 64): a device *arrives* when the invite banner looks up a crew link (`GET /api/crew/<code>`) and it's a guest device first seen under 30 minutes before, with no taps. It becomes a *recruit* the first time it reaches 50 credited taps or Pings (worker/probe.ts `convertRecruit`, checked once). Not counted: your own link, a device that signs in to the recruiter's account (`own`), or to an account made before the arrival (`existing`). At most 10 recruits a day count for one recruiter; more are `over-cap`, which still count in K. A link made as a guest whose owner has since signed in credits the account. Signing in moves a guest's recruits to the account; deleting the account deletes them. Numbers in shared/share.ts (`RECRUIT_TAPS`, `RECRUIT_NEW_MS`, `RECRUITS_PER_DAY`, `RECRUITER_LEVELS`).
- **Table** `recruits` (migration 0013): device, recruiter key, moment, channel, arrived_at, converted_at, status. Nothing else about the person.
- **Badges:** Crew Recruiter I / II / III at 1, 5 and 25 (`recruit-1..3` in shared/badges.ts). Awarded on the recruiter's open tabs straight away (the usual toast with Share), or saved for their next visit.
- **Profile:** a tenth badge tile, Crew Recruiter, across the last row (the person icon, steps up like Signal Keeper), with "3 recruits · they've pushed 12,400 km · next level at 5" (`/api/profile` gains `recruits` and `recruitKm`: km on the devices that came through the link).
- **/admin:** the Sharing card is now "Sharing and K-factor · last 7 days": K = i × c, i = shares per player who pushed, c = recruits (incl. over-cap) per share, link visits, arrivals, recruits, not yet, not counted, and the median cycle time (link opened to 50 taps or a Ping; we don't know when each link was shared).
- **Privacy page:** the recruit line in "Sharing", as approved; updated 24 November 2026.
- **Known gap:** your own second phone, not signed in, opening your link looks like a new player. The 10-a-day cap keeps it small, and it only touches badges.
- **Checked locally:** `node scripts/check-recruits.mjs` 19/19 (arrival, 50 taps, a Ping, once per device, old device, the badge on the open tab, profile, the cap, Recruiter II, existing account, own account, the move on sign-in, guest link → account, the K report), `check-auth.mjs` and `check-badges.mjs` ALL PASS, screenshots at 390 and 1280 wide (profile tile unearned and earned, the badge toast, /admin), no console errors, `npm run build` clean.
- **Deployed 2026-11-24 (prompt 66):** live D1 backed up to `Documents\onesmallclick-backups\d1-onesmallclick-2026-11-24-pre-S2.sql`, migration 0013 applied `--remote`, `npm run deploy` → version 5875b23d. Live checks: pages and images 200, the live bundle matches the build, the privacy page has the recruit line (updated 24 November 2026), the `recruits` table is there (empty). Nav's two-phone check passed (prompt 70).

**Why (Nav's idea, 2026-11-20).** A friend suggested the K-factor: K = i × c, where *i* is invites (shares) per player and *c* is the share of invitees who become players. K above 1 means each player brings in more than one new player, which is exponential growth ([Wikipedia](https://en.wikipedia.org/wiki/K-factor_(marketing))). It only counts direct invites. Shared content also brings in visitors who then share themselves (the "social K-factor"). So the phase works on three levers:
- **Raise *i*** (more shares): one-tap share at the moments people feel something, and shares that make the sharer look good.
- **Raise *c*** (more invitees become players): a rich preview in the chat, a landing that drops them straight into play with "orbit_otter invited you", and no sign-up wall.
- **Shorten the cycle** (how fast a share turns into a new sharer): urgent moments, such as the signal's final hour, the landing burn and the vote closing, which get answered in minutes, not days.

**What gets built**
- **One share kit**, used everywhere:
  - on phones, the native share sheet (`navigator.share`), which covers WhatsApp, Messenger, Instagram and the rest;
  - plus explicit buttons: WhatsApp (`wa.me`), X (the tweet intent link), Facebook (the sharer link), Reddit, Telegram, and Copy link, plus "Save image" where there's a card;
  - plain links only: no share SDKs, no third-party scripts and no tracking. That keeps pages fast and private, and keeps AdSense happy.
- **Personal crew links:** `/c/<code>` for each player (a short random code, not the email). Every share adds the moment and the channel (e.g. `?m=milestone&v=wa`), so we know what's working.
- **Rich link previews:**
  - Open Graph and Twitter card tags on every shareable page;
  - for crew links, the Worker rewrites the page's title and description on the fly (HTMLRewriter, built into Workers, so no new library), e.g. "orbit_otter pushed 41,200 km toward Mars. Help the crew";
  - preview images (1200×630, pixel art) made ahead of time for each moment, milestone and destination, with a default for everything else. Personal numbers go in the text, not the image, so nothing has to be drawn on demand.
- **Share moments** (each with a short prefilled message and the crew link):
  - the milestone moment (upgrading 7b's "Share result");
  - arrival and its medal;
  - the branch vote ("Vote with me: Ceres or Vesta?");
  - the signal's final hour and safe mode ("The probe's about to go quiet. Ping it!"), which are urgent;
  - the landing burn ("2M km in the next hour, we need you"), urgent;
  - a badge earned;
  - your leaderboard rank, and the **country rivalry** ("🇬🇧 UK is #4 on the countries board. Help us pass 🇫🇷 France");
  - the daily fact (E4b part 1 already has the card);
  - the fact and destination pages.
- **A Wordle-style result line**, easy to paste anywhere: e.g. "OneSmallClick · Day 12 🚀 ▓▓▓▓▓░░░░░ 48% to Mars · I pushed 41,200 km 🇬🇧 · onesmallclick.io/c/k7p2".
- **The invite landing:** a crew link opens the game with a small "orbit_otter invited you to the crew" banner and THRUST ready. No sign-in is needed to play.
- **Recruits** (conversions, not shares, so nobody is rewarded for spamming):
  - a recruit counts when a **new** device arrives through your link and actually plays (e.g. 50 credited taps or a Ping);
  - once per device, never your own devices or account, and capped per day;
  - the recruiter badges: Crew Recruiter I / II / III (1, 5 and 25 recruits);
  - "Your recruits have pushed X km" on the profile.
- **The K-factor panel in /admin**, for the last 7 days:
  - active players, shares (by moment and channel), crew-link visits, new players from links and recruits;
  - *i* = shares per active player, *c* = recruits per share, **K = i × c**;
  - the median time from a share to the recruit's first tap (the cycle time).
- **E4's remaining sharing work** moves here: the map share card and the branch-result and arrival texts.

**Data changes** (the next free migration number)
- `share_links` (code, player key, created_at).
- `share_counts` (day, moment, channel, shares, visits), as counters only, with no personal data.
- `recruits` (recruiter key, recruit device, arrived_at, converted_at).

**How you test it**
- On a phone, share a milestone to WhatsApp: the preview shows the pixel image and your line. Open it on another phone: the invite banner shows, and after 50 taps the recruit counts once.
- Each button opens the right app or site with the message filled in. Copy link works on a laptop.
- Your own second device doesn't count as a recruit.
- /admin shows the shares, visits, recruits and K for the test.
- Paste a crew link into a link-preview checker (e.g. the Facebook and X debuggers once the domain is live).

**Main risks**
- **Spam.** Reward recruits who play, never shares. Cap recruits per day, and never let players message other people's contacts.
- **Previews need the real domain.** Links shared before launch point at workers.dev. Build the links from the site's own address, so they switch to onesmallclick.io when it's connected.
- **Privacy.** The crew code isn't the email or name. The privacy page gets a line on crew links and recruit counts.
- **No rewards linked to ads**, ever (AdSense).

## B: Early beta and the launch wipe (added 2026-11-25, prompts 82–83)

**Why:** the game is public on workers.dev before launch, and Nav moves it to onesmallclick.io on 30 Nov. Launch day is 15 December (it may move): the probe starts again and every reward resets, for hopefully the last time. People who sign up before then get an Early Beta badge they keep.

**B1 status (built 2026-11-25, prompts 82–83; deployed 2026-11-25, prompt 84: D1 backed up pre-B1, migration 0015 `--remote` (all 5 live accounts got the badge), version 451823e2, tag `b1-live`; Nav OK'd the wording and the medal):**
- **The copy and the date** live in `content/beta.json` (`endsAt` 2026-12-15 00:00 UTC; change it and `launchLabel`/`launchShort` if launch day moves). `shared/beta.ts` reads it (`BETA`, `BETA_ENDS_MS`, `betaOpen`). Real time, not the probe's clock, so /admin's clock never ends the beta.
- **The banner** (`src/components/BetaBanner.tsx`): a slim orange window under the header on every game page. One line ("EARLY ACCESS Progress resets at launch on 15 Dec.") with More (the full text: the reset, the date may move, the badge, the one-person thank-you) and ×. Guests get "Sign in for the badge"; accounts with it get a thank-you line. Closing it is remembered on the device (`osc.betaClosed`). Hidden in safe mode and after `endsAt`.
- **How to play** gets the same text in an orange box with the sign-in button, until `endsAt` (the pages are rebuilt on every deploy).
- **The Early Beta badge** (`early-beta`): signed-in accounts only, given by the Probe when an account connects before `endsAt` (so signing in gives it at once, with the badge toast). Migration 0015 gives it to every account that already exists, dated when they signed up. A deleted account loses it. Guests see the tile on their profile with "Sign in before 15 Dec to get it"; it shows across the top of the badges while the beta is on or once you have it.
- **The record of who took part:** the badges table. /admin's "Early Beta" card (`GET /api/admin/beta`) lists every account with it (name, country, date) and the count of all accounts.
- **Art:** `badge-early-beta.png`, 32×32, drawn in code on the First Ping medal's orange ring (a white β and an orange sparkle; `scripts/make-beta-badge.py`), no PixelLab generations.
- **Checked locally:** `node scripts/check-beta.mjs` ALL PASS (a guest gets none; signing in gives it; kept on the next visit; /admin lists it; needs the key; a deleted account leaves the list). check-badges, check-rewards, check-auth, check-recruits and check-arrival ALL PASS. Browser flow (headless Edge, phone and wide, dark and light): the banner closed and open, closing remembered, the profile tile for a guest, the How to play box, no sideways scroll, no console errors. tsc clean.

**B2 status (built 2026-11-25, prompt 85; live 2026-11-25 with d79ceb92, not run; no migration):**
- **/admin "Launch wipe (phase B2)"** (`POST /api/admin/launch-wipe {confirm: "WIPE EVERYTHING"}`, `Probe.adminLaunchWipe`): the phrase typed out (`LAUNCH_WIPE_PHRASE` in shared/beta.ts), plus a "have you backed up D1?" confirm.
- **What it does:** closes every open game without saving (code 4002; browsers reconnect in about a second), clears the Probe's own storage (progress, the D1 queue, pace, track, milestones, the vote round, the missions, the clock offset), and deletes from D1: daily_km, pings, votes, vote_days, log_entries, milestones, mission_crew, missions, progress, every badge but `early-beta`, recruits, share_counts and network_caps. It then starts mission (old id + 1), Earth → Mars on real time (ids keep counting, so every browser still sees the next arrival screen), opens a fresh vote and logs "Launch day".
- **Kept:** accounts, sessions and sign-in tokens, devices (names and countries), crew links (share_links), Early Beta badges.
- **Checked locally:** `node scripts/check-wipe.mjs` ALL PASS (23; it refuses to run against anything but localhost). tsc clean.

**B2 plan (as agreed):**
- Replaces decision 6 for this launch. Nav (prompt 83): "just starting the probe again and removing any rewards".
- A /admin action, "Launch wipe", with a typed confirmation, live D1 backed up first: the existing mission reset (a new tour from Earth: 0 km, milestones, the vote round and the log cleared, the planet tech cleared), plus every badge except `early-beta`, and the medals and passport stamps (mission credits).
- **Decided (Nav, prompt 84): everything else is wiped too**: credits, upgrades, patches, km totals (daily_km), ping streaks and pings, votes, the leaderboards, recruits and Crew Recruiter counts. The game starts fresh on 15 Dec (subject to change). **Kept:** accounts (sign-in, name, country), their sessions, crew links, and the Early Beta badge.
- After launch day `endsAt` has passed: the banner goes and no new Early Beta badges are given.


## Backups and retention (2026-11-25, prompt 92)

Nav: Cloudflare's backup, plus an encrypted copy in Google Drive in case something happens with Cloudflare, with a retention period.
- **Cloudflare D1 Time Travel:** any minute in the last 7 days (30 on Workers Paid). Automatic.
- **`npm run backup -- <label>`** (`scripts/backup-d1.mjs`): before every deploy that changes data, and at least weekly. Exports D1, encrypts it (AES-256, PBKDF2 600,000 rounds, passphrase `BACKUP_PASSPHRASE` in `.dev.vars` with a copy in Nav's password manager), checks the encrypted copy decrypts to the same file, and prunes.
- **Retention:** plain exports on this computer 30 days; encrypted copies 90 days, on this computer and in Drive (OneSmallClick › Backups (encrypted)); the newest 3 of each always kept. A deleted account is gone from every backup within 90 days. The privacy page says so (updated 25 November 2026).
- **Drive:** from O1 (6 Dec 2026) the home is the game's own account, onesmallclick@gmail.com. **Automatic from prompt 176** (Nav works remotely and isn't always home to upload): `scripts/drive.mjs` uses rclone (installed with winget), linked once per computer to onesmallclick@gmail.com by `npm run backup:drive-setup` with Drive's narrowest access (`drive.file`: rclone sees only files it made). `npm run backup` uploads the encrypted file to "OneSmallClick backups (automatic)", checks it's there at the right size, and deletes copies there over 90 days (newest 3 kept); `npm run backup:upload` sends anything still waiting. Only `.sql.enc` files are sent. The token lives in rclone's config (%APPDATA%
clone
clone.conf), not the repo. The hand-filled folders ("OneSmallClick backups", and the old shared OneSmallClick one) are kept as history.
- **Full backup (prompt 316, 28 Dec 2026):** `../onesmallclick-backups/full-2026-12-28/`, the same set plus `public/postcards/` in the art zip (README.txt in it), taken with everything live (5d335547, `p314-live`), uploaded by rclone to Drive › "OneSmallClick full backups"; full-2026-12-15-au2a removed from Drive (still local), so Drive keeps the newest two (full-2026-12-16, full-2026-12-28).
- **Full backup (prompt 263, 15 Dec 2026, evening):** `../onesmallclick-backups/full-2026-12-15-au2a/`, the same set (README.txt in it), taken with everything built live (7b85532a, AU2a), uploaded by rclone to Drive › "OneSmallClick full backups" (rclone check: 8 files match). full-2026-12-14 deleted from Drive with Nav's OK (prompt 264; the local copy stays), so Drive keeps the newest two.
- **Full backup (prompt 249, 15 Dec 2026):** `../onesmallclick-backups/full-2026-12-15/`, the same set (README.txt in it), taken with 2c part 1 built but not deployed (live 1500e055), uploaded by rclone to Drive › "OneSmallClick full backups".
- **Full backup (prompt 230, 14 Dec 2026):** `../onesmallclick-backups/full-2026-12-14/`, the same set as O1's (README.txt in it), uploaded by rclone to onesmallclick@gmail.com › Drive › "OneSmallClick full backups" (its own folder, so the 90-day prune of the automatic folder never touches it).
- **Full backup (O1, 6 Dec 2026):** `../onesmallclick-backups/full-2026-12-06/`: the encrypted D1 export, the newest game save states and daily player file from R2 (encrypted), a `git bundle --all`, a zip of design/ and public/sprites/, and a README.txt (what each is, how to restore, secret names only).

## G: Grow: sharing on the home, the Players card, and sign-in nudges (added 2026-11-24)

**Why (Nav, 2026-11-24).** Nav posted the game on Reddit. On 24 Nov 39 new devices arrived and 20 players pushed the probe, against 1–6 a day before, mostly from the US and UK. But:
- **only 5 accounts exist** (2 new that day), so most new players are guests whose progress lives in one browser cookie and who don't show on the leaderboards or in the credits;
- **the home has no always-there share button.** Phase S shares at moments, but someone who just wants to tell a friend has nowhere to tap;
- **seeing the player numbers needs SQL** in the D1 console.

Run it next, after the E4b part 2 step in progress. Nothing here needs payday.

**What gets built**
1. **Sharing on the home** (with the existing share kit and the player's crew link):
   - "Invite crew" in the wide header (next to the name button) and a share icon in the phone header, opening the share sheet with a short game pitch ("We're flying one probe to Mars together, one click at a time. Join my crew 🚀");
   - a "Bring your crew" card on the game home, below the signal card (phone: below the vote). It shows the crew link with Copy; WhatsApp, X, Facebook and Reddit buttons; "Your recruits: N · they've pushed X km"; and the next Crew Recruiter badge. The ad slot stays at least 150px from THRUST;
   - a gentle nudge after a player's first 200 clicks of the day: a toast, "Enjoying it? Bring a friend aboard", with Share;
   - new share moments "header", "card" and "nudge" in `share_counts`, so the K-factor card shows which works.
2. **Sign-in nudges** (guests only):
   - **the leaderboards:** a "ghost row" where the guest would rank today: "You'd be #3 today: sign in to claim your spot";
   - **the header:** a small "Guest · Save progress" chip linking to /sign-in;
   - **after real progress** (first upgrade bought, first badge, or 500 clicks): "You've pushed 38,266 km. Sign in so you don't lose it";
   - **welcome back:** "Keep this safe: sign in";
   - **arrival and credits:** "Sign in to get your name in the mission credits";
   - **the profile page for guests:** what signing in gives (leaderboards, credits, play on any device);
   - say "Sign in with Google" while email sign-in is off live (email joins after payday);
   - record which nudge led to each sign-up (e.g. `accounts.signup_source`).
3. **The /admin Players card** (read-only; counts only, never emails or device IDs):
   - accounts (total, new in the last 24 hours and 7 days);
   - devices (total, new and active in the last 24 hours);
   - players who pushed, per day for the last 14 days;
   - new players by country (24 hours);
   - shares and recruits today;
   - sign-ups by nudge, and the guest-to-account rate.

**Rules for the nudges**
- Never block play, and every nudge can be dismissed.
- At most one toast nudge a day, shared between the share and sign-in nudges.
- Nothing in safe mode or the final 60 seconds.
- Nothing for signed-in players.

**Data changes** (the next free migration number): `accounts.signup_source`, and the new share moments (no schema change if `share_counts.moment` is free text).

**How you test it**
- As a guest, at 375, 390 and 1440 in both themes: the header button and chip, the card, the ghost row and each nudge. Check each shows at most once a day and never in safe mode or the final 60 seconds.
- Signed in: no sign-in nudges.
- Share from the header, the card and the nudge: each appears under its own moment in /admin.
- Sign in from the ghost row: the Players card counts it under that nudge.
- The Players card's numbers match the D1 console.

**G2 as built (prompts 220-221; LIVE 14 Dec, prompt 222: backup pre-g2, version ca211412, tag `g2-live`, no migration; wording approved):**
- **Invite crew** in the wide header (before Messages), opening the share kit (moment `header`). Not in the phone header: at 375px it pushed the guest chip onto two lines and THRUST down 19px, so on phones the card carries it.
- **Bring your crew card** (`src/components/CrewCard.tsx`): phone below the vote, desktop in the side column under the vote. Your crew link with Copy, WhatsApp, X, Facebook, Reddit and More (the full kit), "Your recruits: N · they've pushed X" (in the player's KM | MI) and the next Crew Recruiter badge, and the recruit rule (50 taps or a Ping). `GET /api/crew-card` (worker/share.ts) gives the code (made if need be; works for a guest with no devices row yet), recruits and their km. Moment `card`.
- **The share toast:** after 200 credited taps in a UTC day, once the tapping pauses for 4 s (so it never lands over THRUST mid-tap): "Enjoying it? Bring a friend aboard" with Share (moment `nudge`). The day's one toast nudge, shared with G1's; never in safe mode, the signal's last minute, the landing burn, or over another screen or toast; anyone, signed in or not.
- **Wording:** content/share.json: the three moments' messages and previews, and `home` (the card and toast); `homeApproved` null until Nav approves.
- **Checks:** `scripts/check-g2.mjs` (16 pass); check-recruits passes; check-nudges passes (its guest now gets its devices row as if it had played, F1b; its other failures came from a local game clock left ahead by earlier checks: reset first). Screenshots 375, 390 (light), 1024, 1280, 1440 (both themes): THRUST where it was (549 at 375×667, 520 at 390×844), no sideways scroll, every card target 44px; at 1024 the wide nav already wrapped to two rows before G2, and its height is unchanged.

**G1 status (built 2026-11-25, prompt 93; deployed 2026-11-25, prompt 94: encrypted D1 backup pre-G1 to Drive, migration 0017 `--remote`, version 48bfb759, tag `g1-live`):**
- **The copy** is `content/nudges.json` (approved by Nav, prompt 93); `shared/nudges.ts` reads it, and lists the sources (`chip`, `ghost`, `countries`, `progress`, `welcome`, `credits`, `profile`, and B1's `banner`). The browser rules are `src/game/nudges.ts`.
- **Sign-in nudges, guests only:**
  - the header: "Guest · Save progress" under the probe line on phones, and on the wide header's sign-in button;
  - the Players board's ghost row: "You'd be #N today · sign in to claim your spot" (the server works out `ghostRank` from today's km), or "Push today, then sign in to get on the board";
  - after real progress (an upgrade, a badge or 500 clicks): a toast, "You've pushed X km. Sign in so you don't lose it, and get the Early Beta badge before 15 Dec." ("Your progress lives in this browser" with no km yet), with a Sign in button. Once a day at most (one toast nudge a day, shared with G2's), never over another toast or screen, in safe mode or the signal's last minute; × puts it away for the day;
  - welcome back: "Keep this safe: sign in, and get the Early Beta badge before 15 Dec" (put away for the day once used);
  - the arrival credits: "Sign in to get your name in the mission credits";
  - the profile: "Sign in to keep it all" with what it gives (any device, leaderboards and credits, your country's board, and Early Beta before launch);
  - buttons say "Sign in with Google" while email sign-in is off (`/api/session` now says `emailSignIn`). The Early Beta lines go at launch with the banner.
- **Where sign-ups come from:** each nudge links to `/sign-in?from=<source>`; the page keeps it for an hour in the `osc_from` cookie, and a brand-new account saves it (`accounts.signup_source`, migration 0017). Unknown values are ignored. The privacy page says so.
- **The countries board counts signed-in crew only** (Nav, prompt 91), each in their account's country; guests see "Only signed-in crew count for their country. Sign in to add your km to …".
- **/admin Players card** (`GET /api/admin/players`, counts only): accounts (total, 24 h, 7 days), devices (total, new and active in 24 h), new players signed in within 7 days, today's shares and recruits, sign-ups by nudge, new players by country, and players who pushed each day for 14 days.
- **Checked locally:** `node scripts/check-nudges.mjs` ALL PASS (13: email sign-in flag, the source saved and bad ones ignored, the ghost rank, no ghost rank signed in, the countries board without guests, the Players card matching D1 with no emails or ids, the key). Browser flow (headless Edge, phone and wide, dark and light): the header link, the progress toast after a first badge and not again after a reload, the ghost row, the countries note, the profile box, the wide button, the Players card, and nothing for a signed-in player; no sideways scroll, no console errors. tsc clean.

**Main risks**
- **Nagging.** Keep to the rules above; one dismissal hides that nudge for the day.
- **Clutter on the home.** Keep the card compact on phones, and keep the 150px ad gap from THRUST.

## M: Miles status (built 2026-11-25, prompt 103; LIVE prompt 104, version 7746bc10, tag m-live; no data change)

**The rules (Nav, prompts 92 and 103):** numbers and labels use a slash ("38,266 km / 23,777 mi", "21.44 km/s / 13.32 mi/s", "186M km / 116M mi"); sentences use brackets ("384,400 km (238,900 miles)"); the "+0.8 km" pop-up on each tap stays km only. AU, light-minutes, source quotes, /admin and /kit are left alone.

**How:**
- `shared/units.ts` is the one formatter, used by the app, the Worker and the build scripts. Its functions are `kmMi`, `miOnly`, `compactKmMi`, `millionsKmMi`/`millionsMi`, `speedKmMi`, `speedKmhMph`, `kmMiFine` and `withMiles`.
- `withMiles` adds the miles to every km in a sentence, rounded to the figures the km was written with (at least 2). Ranges work ("1 to 10 km (0.62 to 6.2 miles)"), and it leaves miles that are already written alone, so running it twice is safe.
- `milesInContent` runs a whole content file through `withMiles`, skipping source quotes, links and notes. `shared/content.ts`, `shared/campaign.ts` and `scripts/build-pages.mjs` load every content file through it, so the files stay in km and a new leg gets its miles for free.
- **Screens:**
  - big km figures get the miles on a smaller second line (`.mi`: the flight view, the burn bar, the burn card, the prestige bar, welcome back, the profile tiles and the leaderboards);
  - one-line stats use the slash (the home rates and the wide stats, the probe's speed, tap power, the milestone moment, safe mode);
  - sentences use brackets (the burn title, the landing result, the unlock line, recruits).
- **Text:** share texts and link previews (`fillIn`) and nudges (`fillNudge`) add miles. The mission log adds them when it's written (`Probe.log`) and when it's shown (`LogPage`, for older entries). The content pages' labels read "430,000,000 KM / 267,189,612 MI FROM EARTH".
- **Emails:** the sign-in email has no distances; 8d's crew emails will use `withMiles`.

**M2: one unit at a time, with a KM | MI toggle (prompts 107–108, built 2026-11-25; LIVE prompt 109, version 2b23b73f, tag m2-live; no data change).** Nav: the slash and the second lines were too cluttered. The game's numbers now show **one unit, km by default**, and a `KM | MI` switch (`src/components/UnitToggle.tsx`) sits beside the wide home's stats and between Travelled and Next under the phone's flight view. The choice is saved in the browser (`src/game/units.ts`, `osc-units`, like the theme) and every page follows it: the home stats, rates and probe speed, the flight view, the goal card, the burn, upgrades, welcome back, the milestone moment, safe mode, Ranks, Profile, the Map and the branch vote. The `.mi` second lines are gone from the app. Unchanged: sentences keep their miles in brackets (`withMiles`: the log, the burn title, the landing result, facts), and so do the content pages, share texts and the Worker. `shared/units.ts` gains the one-unit formatters (`dist`, `distNum`, `distFine`, `distCompact`, `distMillions`, `speedIn`, `speedHourIn`); the slash ones stay for the content pages and the checks. Checked: type-check and build pass, check-units ALL PASS, and a headless browser pass (13: km by default, switching, kept on reload and on Ranks, Profile and the Map, 44px targets, no sideways scroll, no console errors; phone and wide, both themes).

**Checked locally:**
- `node scripts/check-units.mjs` ALL PASS: 15 formatter cases. It also lists the 69 content sentences that gain miles (`--all` prints them).
- check-burn, check-arrival, check-rewards, check-nudges, check-badges, check-beta, check-recruits, check-clicks and check-auth ALL PASS; check-leg is unchanged.
- Browser (headless Edge, phone and wide) shows miles on the home, the milestone moment, upgrades, leaderboards, profile, log, burn and fact pages, with no sideways scroll and no console errors.

## D: Desktop layouts (added 2026-11-25, prompts 99–100)

**Why:** Nav spotted that the landing burn on a computer wasn't the design's "1o · desktop 1440". E4b part 2b had built the wide screen as a bigger centred column, and the 2b check only looked for sideways scroll, not at the design. 1k and 1n desktop had the same gap; 1b (the game home) and 1m (the map) already matched.

**What changed (no game logic or data):**
- **1o, the landing burn:** wide screens now show the whole destination at 512px on the left (Mars's sprite at 4×) with the probe above it. On the right: the countdown (112px), the bar (34px blocks), who's here, then THRUST with "Click or press space. Stick it for…" beside it. "Call the crew in" and "Back to the mission", which the desktop frame doesn't draw, sit side by side under them.
- **The dusk sky:** 1o's and 1k's warm sky (`--sky-arrival-*`, `Sky arrival`, `.sky--arrival`) now shows behind the burn screen (phones too) and the arrival screen (which had the milestone sky).
- **1k, the arrival:** 440px on the left (the destination, "We made it." at 46px, the date, the credits roll 300px tall), the rest on the right: the rewards in two columns (the medal and planet tech, then your stamp), the two branches side by side, then the share and back buttons.
- **1n, the reveal:** the probe flying in toward its destination on the left (a 560px scene); the kicker, the name at 52px, the new upgrade names and "Take the controls" on the right.
- **Phones are unchanged:** each screen's right-hand panel is `display: contents` on phones, so the one column is as before (the reveal's kicker keeps its place above the scene with `order`).

**Checked locally:** headless Edge at 1440 × 900 (and 1280 × 800), screenshotted next to the design file's own 1o, 1k and 1n desktop frames: two columns on each, Mars at 512px on the burn, the dusk sky, no sideways scroll, no console errors. Phones (390): the burn in one column, the reveal's kicker above the scene, no sideways scroll. Light theme checked on the burn. tsc and the build are clean.

**Not in the design frames, left as they are:** the game header stays on the burn screen (the frame shows the screen alone); 1n's dimmed Jupiter in the corner and 1k's "Your unlock · Sky" panel wait for 2c (cosmetics).

## Q: Quality of life, retention and community (added 2026-11-25)

**Why (Nav, 2026-11-25).** Nav asked for more ways to grow the game and smooth it out, liked all of Claude's ideas, and asked to **do the first five first** (Q1). The rest follow in Q2–Q6. None of Q1 needs payday or PixelLab. The notifications and the Discord bot both strengthen the urgent moments already built: the signal, the landing burn and the vote.

### Q1: The first five (next after M, before G2)

**1. Install as an app, with opt-in notifications (PWA + Web Push).**
- **Install:**
  - a web app manifest (name, short name, theme colours from tokens, icons made from the probe sprite, including a maskable one) and an install prompt where the browser offers one;
  - iPhones get a short "Share → Add to Home Screen" hint.
- **Service worker:** kept small. It handles push and an offline "the probe needs a connection" page. It must not cache the app aggressively, so deploys still show straight away.
- **Notifications, opt-in per alert from the settings or a small card:**
  - "Signal in its final hour" (once per outage);
  - "The landing burn has started";
  - "Today's vote closes in 1 hour".

  At most 3 a day per player, and none for an alert they turned off.
- **How they're sent:**
  - Web Push with VAPID keys (`VAPID_PRIVATE_KEY` as a secret; the public key in the app). Send payload-free pushes; the service worker then asks `/api/notice` what to show. That avoids encrypting payloads by hand. No push library without Nav's OK.
  - Subscriptions go in D1, one row per browser, and are deleted when the push service says they've gone.
  - The Probe fires the three moments.
- **iPhone note:** web notifications on iPhone only work once the game is installed to the home screen (iOS 16.4+). Say so in the opt-in.

**2. Times in each player's own timezone.**
- One helper formats every UTC moment in the player's local time, e.g. "Vote closes 7:00 pm your time (00:00 UTC)". The UTC time stays in smaller text or a tooltip, so the crew still shares one clock.
- It covers the vote close, the next fact, the daily reset, the leaderboards' reset, the signal deadline when it's more than a day away, the landing burn and the launch date in the banner.
- The content pages keep UTC, since they're static.

**3. A daily crew goal.**
- **The target:** a shared target for today's crew km, set at 00:00 UTC from recent pace (e.g. 1.2× the last 7 days' average, rounded to a nice number, with a floor so quiet days are still reachable).
- **On the game home:** a small card with a progress bar ("Crew goal today: 2,000,000 km, 64%").
- **When it's reached:**
  - a log entry and a short celebration;
  - everyone who pushed today gets a small credit bonus (e.g. 10% of their credits earned today, capped). **It never touches trip speed.**
  - a new share moment, "goal reached".
- **Data:** `daily_goals` (day, target_km, reached_at).

**4. A Discord server, with a bot that posts the big moments.**
- **Nav sets up** the server and channel, makes a webhook, and adds its URL as the secret `DISCORD_WEBHOOK_URL`.
- **The Probe posts:**
  - milestones;
  - arrivals with their medal;
  - each day's vote options and result;
  - the landing burn's start and result;
  - "The signal is in its final hour" and safe mode or saved.
- **Rules:** generated names only (never emails), and rate-limited (at most one post a minute, with nothing lost).
- **Linked from** the footer, How to play and the profile.

**5. A "Report a bug or idea" button.**
- **Where:** in the footer, the settings and the crash screen.
- **The form:** kind (bug, idea, other), a message (up to 1,000 characters), and optional "contact me", using the account's email only if signed in and ticked. The page and device details are attached automatically, with no personal data.
- **Protection:** Turnstile and the per-network cap.
- **Storage:** D1 `feedback`.
- **In /admin:** a Feedback card listing new items, marked done one by one.
- **The privacy page** gets a line on feedback.

**Data changes for Q1** (the next free migration numbers): `push_subscriptions`, `daily_goals`, `feedback`.

**Decisions for Q1** (recommendations in brackets; Nav OKs them when Q1 starts):
29. ~~**Notifications**~~ **Decided (prompt 105): all three alerts are on when someone opts in, each easy to turn off; at most 3 a day.**
30. ~~**The crew goal**~~ **Decided (prompt 105): 1.2× the *median* of the last 7 days' crew km (not the average: live days ran from 11,520 to 959,339 km, and one spike day would put an average out of reach), rounded to 2 significant figures, at least 20,000 km. The bonus is 10% of your km that day as credits (1 credit a km), capped at 1,000, paid once at the next 00:00 UTC.**
31. ~~**Discord**~~ **Decided (prompt 105): the bot posts all the moments above; no daily leaderboard.**
32. ~~**Feedback**~~ **Decided (prompt 105): kept until marked done, then deleted 90 days later.**

**Q1a status (built and deployed 2026-11-25, prompt 105; migration 0018; LIVE version 0b44dac0, tag q1a-live)**
- **Local times:** `src/game/format.ts` `localTime`/`utcTime`/`yourTime` and `src/components/LocalTime.tsx`: "16:00 your time · 00:00 UTC" in the player's own clock style (12- or 24-hour from the browser), UTC alone for a player on UTC (the UK in winter). On the vote card and the branch vote, "Next fact at", the leaderboards' reset, the log's open vote, the arrival screen, the landing burn ("Lands at"), the signal card when more than a day is left ("runs out Thu 23:40 your time") and the early-access box (when Early Beta sign-ups close). Midnight UTC reads "00:00 UTC", not "Thu 00:00 UTC". Postcard and stamp dates and the ETA date stay as they were.
- **The crew goal:** `shared/goal.ts` (the formula), the Probe (`crew_goal` in its SQLite; the crew's km today counted live from D1 `daily_km` plus the queue; rolled at 00:00 UTC by the alarm or any message; the bonus paid in one transaction with the "paid" mark, so it can't pay twice), D1 `daily_goals` (a copy for /admin and history; cleared by the launch wipe). The home card under the vote ("CREW GOAL TODAY", blue bar; orange and "Share the goal" once reached), a toast when it's reached while you're there and when your bonus arrives, a log entry ("Crew goal reached"), the share moment `goal` with its preview image, a line on How to play, and /admin "Crew goal today" (set the target; it un-reaches it for testing). Players who were away get the credits without a toast.
- **Feedback:** "Report a bug or idea" in the game footer (phone and wide) and on the crash screen; `/?feedback` opens it (the contact page links there). Bug, idea or other; up to 1,000 characters; "contact me" for signed-in players keeps the account id, never the email (deleting the account clears it). The path (no query), screen size and browser go with it. Turnstile and a per-network cap of 20 a day. D1 `feedback`; /admin Feedback card (mark done or reopen; done items deleted after 90 days). The privacy page has a Feedback section; Turnstile's line mentions the form.
- **Checks:** `scripts/check-goal.mjs` (27: the formula, reaching it, the log, the bonus once, feedback sent, refused, listed, done); a headless browser pass (20: Los Angeles, London and Tokyo time, the goal card and toast, the share text, the feedback form, no sideways scroll, no console errors). The other local checks still pass.
- **Next: Q1b** (install as an app with notifications, and the Discord bot) when Nav has made the Discord server and webhook.

**How you test Q1**
- **Install:** on Android and on an iPhone. The app icon, name and theme look right, and it opens full screen.
- **Notifications:** opt in, then use /admin to set the signal to under an hour, start a burn and move the vote close near. Each notification arrives once, and turning one off stops it.
- **Local time:** change your computer's timezone and the times move. UTC still shows.
- **Crew goal:** in /admin, push past the goal. The card fills, the log says so, and the bonus is credited once.
- **Discord:** each moment posts once, with no emails anywhere.
- **Feedback:** send a bug and an idea, and see them in /admin.

**Main risks**
- **Notifications that nag:** opt-in only, a daily cap, and every alert can be switched off.
- **The service worker caching an old version:** keep it to push and the offline page.
- **The crew goal on quiet days:** the floor keeps it reachable.

### Q2: Settings, first-visit guide, haptics and sound
- **A settings page:** sound, vibration on tap (Android), notifications (from Q1), theme, reduced motion and number format (from M), all in one place.
- **A 3-step first-visit guide:** "Tap THRUST, Ping once a day, vote on the route". It can be skipped and is shown once.
- **Haptics and sound:** a short vibration on THRUST (Android) and a soft click, both off by default for sound and following the settings. Chiptune music stays in E5.

### Q3: Reasons to come back
- **Random space events**, announced live and in Discord:
  - a "meteor shower": double credits for 10 minutes;
  - a "solar storm": the signal drains faster for an hour.

  At most one a day, never during a landing burn, and they never change the 30-day balance beyond a set amount.
- **A daily space quiz:** one question a day from the checked facts, for a few credits.
- **A postcard album** on the profile: every postcard you've collected.
- **A seasonal cosmetic for launch month** (December): unlocked by playing that week, made in the free workbench. It needs E4b part 2c's cosmetics system, so do it with or after 2c.

### Q4: Community
- **A live crew ticker** on the home: "🇩🇪 Germany just passed 🇫🇷 France", "pulsar_otter saved the signal with 9 s left". Generated names only, rate-limited.
- **Emoji cheers instead of chat:** fixed reactions (🚀 👏 🔥) on log entries, one of each per player per entry. Nothing to moderate.

### Q5: For the owner
- **Retention in the Players card:** of each day's new players, how many came back the next day (D1) and after 7 days (D7), for guests and accounts.
- **Error alerts:** when the crash report fires repeatedly (e.g. 5 in 10 minutes), post to Discord (from Q1) or email after payday.

### Q6: After launch
- **Science objectives during a leg:** e.g. "Photograph the asteroid: 500,000 km of crew taps in 6 hours". It unlocks a postcard and a fact.
- **Season 2 after interstellar:** a new campaign (a Moon base, or retracing Voyager), so the game doesn't end. It needs its own plan first.
- **A supporter tip jar** (e.g. Ko-fi) with a cosmetic "Supporter" flair and **no gameplay advantage**, never linked to ads.

**Q1b status (prompts 109–110; Nav approved the plan: Discord first, then install and notifications; the bot also posts "Crew goal reached"; the alerts card shows from a player's second day and can be closed for good; the app icon is made from the existing sprites, no PixelLab)**

*Q1b-1: the Discord bot and links (built 2026-11-25; LIVE prompt 112, version e2e1fda9, tag q1b-live).*
- **What posts** (to #mission-log, through the webhook secret `DISCORD_WEBHOOK_URL`): milestones, arrivals (with the medal), the daily vote when it opens (its options) and its result, the branch vote and its result, the landing burn's start (and how it ended, in the arrival post), the signal's final hour (once per outage; it fires an hour before the deadline), safe mode, "saved with N seconds left", the signal restored, the crew goal, and launch day. Not posted: the probe going idle or waking, a leg starting. Generated crew names only, never an email.
- **How:** `worker/discord.ts` (what to post, the batching, the webhook call). The Probe's `log()` queues a post for every moment worth posting, and the vote opening and the final hour queue their own, in a `discord_out` table in the Probe's SQLite. The Probe's alarm sends them: **at most one message a minute, with every waiting moment in it (up to 10 embeds)**, so nothing is lost and Discord never blocks us. A 429 waits the time Discord asks; a 5xx retries; a refused post (deleted webhook) is dropped; a post still unsent after 6 hours is dropped (old news); the embeds can't ping anyone (`allowed_mentions` empty). Each title links to the game (`SITE_URL` in wrangler.jsonc `vars`: change it when the domain moves).
- **/admin:** a "Discord bot" card (is a webhook set, what's waiting, the latest 12 posts and what happened to each, and a "Send a test post" button). With no webhook (local dev) the posts are only listed there, "not sent: no webhook set".
- **Links** to the server: the game footer (phone and wide), the profile ("Community"), How to play and every content page's footer. The invite and its name live in `content/community.json` (read by `shared/community.ts` and the page builder); the privacy page has a "Discord" section. **The invite must never expire:** the first one expired on 25 Dec 2026, so Nav made a new one (prompt 112, https://discord.gg/JPEree2vZF, checked: no expiry). **Update (prompt 382): the server was set up properly, and the game links a new invite that opens #welcome, https://discord.gg/jefrF7tdjV (no expiry). The old invite stays valid, because it has been shared.**
- **Checks:** `scripts/check-discord.mjs` (30 pass: what's posted, the batching and the one-a-minute limit, the Discord message against a stand-in webhook, and on the Probe: the vote opening, the final hour once, safe mode, the vote result, the test post). The Probe's real send path was also run against a stand-in webhook: the first post went at once and the next two moments went together exactly 60 s later. check-goal, check-burn, check-arrival and check-wipe pass; a browser pass checks the links.

*Q1b-2: install as an app, with notifications (built 2026-11-25, prompt 111; migration 0019; LIVE prompt 112, version e2e1fda9, tag q1b-live; Nav still to test an alert on a real phone).*
- **Install:** `public/manifest.webmanifest` (standalone, the night-sky colours), icons made from the game's own sprites by `scripts/make-app-icons.py` into `public/app/` (192, 512, a maskable 512, the iPhone's 180, and a white status-bar badge; no PixelLab), and the links in `index.html`. The profile's "Alerts and app" section has an **Install the app** button where the browser offers one (Chrome, Edge, Android; `beforeinstallprompt`); an iPhone is told to use Share → Add to Home Screen.
- **The service worker** (`public/sw.js`, registered at start-up) does two things: it shows a notification when a push arrives, and it shows `public/offline.html` ("The probe needs a connection") when a page can't be reached. It caches only that one page, so a deploy still shows straight away.
- **Alerts** (decision 29): the signal's final hour (once per outage; skipped for anyone who has pinged today), the landing burn starting, and the vote closing in an hour (23:00 UTC; skipped for anyone who has voted). All three are on when someone turns alerts on; each has its own switch. **At most 3 a day per browser** (reset at 00:00 UTC); a test alert doesn't count.
- **How sending works (no library):** `worker/push.ts`. The Probe queues a job in its `push_job` table; its alarm sends **empty** pushes signed with the game's VAPID key (ES256, RFC 8292; the key pair is made by `scripts/make-vapid.mjs`, the public half is `VAPID_PUBLIC_KEY` in wrangler.jsonc `vars`, the private half the secret `VAPID_PRIVATE_KEY`), 30 browsers a run, 5 seconds apart (the free plan's subrequest limit). The service worker then asks `POST /api/notice` with its own push address and gets the text for the alert it was just sent (so two alerts close together never swap), or a general line if that fails. Only real push services' addresses are accepted (Google, Mozilla, Microsoft, Apple; plus localhost in dev), so the Worker can't be pointed elsewhere. A push service saying the browser is gone (404/410) deletes its row.
- **Data:** D1 `push_subscriptions` (the push address, the device and account it belongs to, the three switches, today's count, the alert to explain, the last test). Turning alerts off, or deleting the account, deletes the row. A per-network cap of 20 new subscriptions a day. The privacy page has an "Alerts and installing the app" section.
- **Where players find it:** the profile's "Alerts and app" (the three switches, "Send me a test alert" once an hour, "Turn off alerts"), and a card on the game home from a player's second day (per browser) with "Turn on alerts" and "No thanks" (closed for good; the profile still has it). On an iPhone that hasn't installed the game the card and the profile say how (alerts only work from the home screen, iOS 16.4+). **Changed from the plan:** the test is a button in the player's own profile, not in /admin (it sends only to that browser).
- **Checks:** `scripts/check-push.mjs` (44 pass; a stand-in push service: the signature verifies, no text in the push, the switches, skipping pingers and voters, 3 a day, a gone browser forgotten, `/api/notice`, the test); a headless browser pass (21: the manifest, icons, the service worker active with only the offline page cached, the home card on a second day and its "No thanks", the profile, the iPhone hint, phone and wide, no sideways scroll, no console errors). check-wipe, check-goal, check-discord, check-burn, check-arrival and check-auth pass.
- **Deployed (prompt 112):** encrypted backup pre-q1b in Drive, migration 0019 `--remote`, the secret `VAPID_PRIVATE_KEY` set, `npm run deploy` → cd4c215f, then a fix and a second deploy → e2e1fda9: the host redirects `/offline.html` to `/offline`, and a redirected page can't answer a navigation, so the service worker caches `/offline` (cache `osc-offline-v2`). Checked live: the bundle, the manifest, `sw.js`, the icons, `/api/push/config` (available), a bad address refused, the Discord invite on How to play, the privacy sections. Not testable here: a real notification arriving on a real device, and an offline navigation on the live site.

## A: The admin panel: players, moderation, messages and save states (added 2026-11-25)

**Why (Nav, 2026-11-25).** Today's `/admin` is a page of test controls behind `ADMIN_KEY`. Once real crowds arrive, Nav needs to run the game. That means finding any player and fixing their account when something breaks: reset their progress, add or remove rewards, change their name. It means dealing with bad behaviour (warn, time out, ban) and talking to players (one player, or everyone). It also needs **save states**: snapshots of every player's progress, rewards and profile, and of the probe itself, so Nav can look back at any point and restore it in an emergency.

**Where it goes (decision 33).** After Q1 and before G2. A1 and A2 should be live before launch day (15 Dec), because the launch brings the first real crowd and the first cheats. A3 can follow after launch.

**Rules for the whole phase.**
- **Every admin action is logged** (who, when, which player, what changed (before and after), and a reason, which is required for anything that changes a player). The log can't be edited or deleted from the panel. It's kept 1 year.
- **Every change to a player saves a snapshot first**, so every change can be undone in one tap from the log.
- **Destructive actions ask twice.** A reset, ban, delete or restore shows what will change and asks Nav to type the player's name (the whole-game restore asks for a phrase, like the launch wipe).
- **Honest to players.** No shadow bans. Someone who's timed out, banned or hidden from the boards sees a clear screen saying so, why, until when, and how to appeal (the contact page, or Q1's feedback form).
- **Phone-first.** The panel has to work at 375px. Nav will often use it on his phone. Its sections are tabs, not one long page.
- **No new dependencies** without Nav's OK. **No new Cloudflare resource** without Nav's OK (A1 asks for one R2 bucket: decision 35).
- `/admin` stays unlinked and `noindex`. The API stays under `/api/admin/*`.

### A1: Admin sign-in, players, fixes and save states (before launch)

**1. Admin sign-in and roles (decision 34).**
- The admin signs in with **Nav's Google account** (on an allowlist secret, `ADMIN_EMAILS`) **plus** the existing `ADMIN_KEY`. An admin session lasts 12 hours and is separate from the player's session.
- **Roles:** *owner* (everything) and *moderator* (look up players, warn, time out, hide from boards, read the feedback; no resets, bans, deletes, restores or game controls). Only owner exists for now. Moderator is there for when Nav adds a helper.
- Admin API calls are rate-limited, and failed admin sign-ins are logged.

**2. The Players tab: find anyone.**
- **Search** by generated name, email, account id, device id, crew code, or country. A guest (device only) can be found by device id or crew code.
- **Lists:** newest, most active today, top of each board, recently flagged (A2), recently changed by an admin.

**3. The player page: everything about one player, on one screen.**
- **Profile:** name (and its history), country (and when it last changed), sign-in method (Google or email; the email is shown masked until tapped), created, last seen, signup source (G1), Early Beta, recruits and who recruited them (S2).
- **Progress:** credits, upgrades and levels, tap power, auto-thrust, prestige, offline cap, planet tech that applies to them.
- **Rewards:** badges (with when each was earned), click badges, medals and stamps from legs they helped on, cosmetics (from 2c).
- **Activity:** km per day (a small chart, last 30 days), taps per day, pings, votes, shares, the legs they crewed. Plus devices and sessions (browser, first and last seen, the hashed network).
- **History:** their snapshots (save states), every admin action on them, messages sent to them, and moderation (A2).
- **Notes:** private admin notes on the player (e.g. "said on Discord his credits vanished, 25 Nov").

**4. Fixes (owner only; reason required, snapshot first, undoable).**
- **Reset progress:** all of it, or just one part (credits, upgrades, prestige, today's numbers). Rewards and profile are kept unless ticked.
- **Set values:** credits, an upgrade's level, prestige.
- **Rewards:** add or remove any badge, the Early Beta badge, a click badge, a stamp, a cosmetic. A medal belongs to a leg, so it can't be given to one player, but their crew credit for a leg can be added or removed.
- **Restore from a save state:** see 6.
- **Name:** give a new generated name (Nav picks from fresh offers), or type one by hand (checked against the name rules and the blocklist). Optionally lock it so the player can't change it. The old name is kept in its history.
- **Country:** change it, or clear the 30-day cooldown.
- **Account:** sign out everywhere, move a device to another account, merge a guest device into an account (when someone played as a guest and then signed in on a new browser).
- **Privacy:** **export** everything about the player as a JSON file (a subject access request), or **delete** the account. Deleting runs the same path as the player's own "Delete account", and the backups and save states age it out within 90 days, as the privacy page says.

**5. Save states: what's saved, and when (decision 35).**
- **Player save states.** One per player: progress, rewards, profile and their counters (km, taps, pings, votes, badges, name, country). Saved:
  - **every day at 00:00 UTC**, for every player who played that day;
  - **before every admin change** to that player;
  - **at big moments:** prestige, a leg's arrival (for everyone who crewed it), an account merge and a restore.
- **Game save states.** The probe and the mission: distance, the leg, the clock, the signal, the vote round, the landing burn, milestones, today's pace and the crew balance. Saved:
  - **every hour**, kept 7 days;
  - **every day** at 00:00 UTC, kept 90 days;
  - **before** any game control in the panel, a reset, the launch wipe, and every deploy (the deploy step runs it).
- **Where they're stored:** a new **R2 bucket**, `onesmallclick-snapshots` (the free tier is 10 GB, far more than needed). One gzipped JSON file per day for all players (`players/2026-11-25.json.gz`), one small file per admin change or big moment, and one per game save state. D1 keeps an index (`snapshots`: kind, player, time, reason, file) so the panel can list them fast.
- **Kept:** player save states 90 days, the same as the encrypted backups, so the privacy page stays true (a deleted account is gone from every copy within 90 days). The privacy page adds one line about save states.
- **Underneath, Cloudflare's own copies stay too:** the Probe's storage can be rolled back to any minute in the last 30 days (Durable Objects point-in-time recovery), and D1 to any minute in the last 7 days (30 on Workers Paid; D1 Time Travel). Plus the encrypted backups in Drive.

**6. Restoring.**
- **The Save states tab** lists the game's save states. Each player page lists theirs. Each one shows its time and why it was taken.
- **Compare before restoring.** Tap a save state to see it against now, e.g. "credits 3,100 → 12,400; badges +First Ping, −nothing; upgrade Ion drive 4 → 7".
- **Restore one player:** all of it, or ticked parts only (e.g. just the badges). Today's leaderboard km can be restored too.
- **Restore the game's probe** (owner, typed phrase): from a game save state (distance, leg, clock, signal, vote, burn), without touching players.
- **The emergency rollback** (owner, typed phrase): the whole game back to a minute in the last 30 days. It freezes the game (maintenance mode), rolls the Probe back with point-in-time recovery, rolls D1 back to the same minute with Time Travel (Nav runs one Wrangler command the panel shows), then unfreezes. Within 7 days for D1 (30 on Workers Paid).
- **Every restore is undoable:** it saves the current state first, and the log has an "Undo this restore" button. The Probe's own point-in-time recovery also returns a bookmark that undoes it.
- **A written runbook**, `docs/runbook.md`: what to do if progress is lost, a bad deploy breaks saves, the probe jumps, or the database is damaged. Which tool to use for each, in order: one player's save state → game save state → point-in-time recovery → Time Travel → Drive backup.

**7. Maintenance mode.**
- One switch freezes the game: taps, pings, votes and the clock all pause. Everyone sees a banner ("Mission control is fixing something — back soon", editable). The pause doesn't count toward the idle pause or the signal deadline.
- It's used for restores and risky deploys.

### A2: Moderation and messages (before launch)

**1. Moderation actions (decisions 36–37).**
- **Warn:** a message the player must tap "OK" on next visit (see Messages). It's logged on their record.
- **Time out:** 1 hour, 24 hours, 3 days or 7 days. The player can look around, but taps, pings, votes and shares don't count, and they see "Your account is paused until 7:00 pm your time — reason". It ends by itself.
- **Hide from the leaderboards:** for suspected cheating. They still play and help the probe, but they're left off the boards, and told so.
- **Ban:** the account and its devices. Optionally the hashed network too, for a set time only (at most 7 days), because a network can be a school, an office or a whole mobile network. A banned player sees the ban screen with the reason and how to appeal.
- **Remove a cheat's km:** take a player's km off today's (or a past day's) leaderboards. Optionally also take it off the probe's distance, with a preview first. That changes everyone's trip, so it asks twice.
- **Unban and undo** from the log, as for every action.

**2. The Flags queue: things to look at.** The Probe flags them; nothing happens to the player automatically.
- taps at the cap for hours on end, or at perfectly even intervals (an autoclicker);
- many accounts or devices from one network in a day;
- a new account climbing the boards unusually fast;
- several failed Turnstile checks;
- a name reported by players (below).

Each flag shows the evidence and has quick actions (dismiss, warn, time out, hide, ban).

**3. Names.**
- Names are generated, so bad ones are rare. But a **"Report name"** button on the leaderboards (one per player per name, rate-limited) puts it in the Flags queue.
- A **blocklist** of words that no generated or hand-typed name may contain, editable in the panel.

**4. Messages.**
- **To one player:** an in-game inbox (a small envelope on the home screen). It shows on their next visit, with a "read" tick on Nav's side. Optionally it's also a push notification if they've opted in (Q1), and an email after payday (8d) if they've opted in to emails.
- **To everyone:**
  - an **announcement banner** with a start and end time, and a level (info, warning or celebration). One at a time, dismissable, and never over THRUST in the final 60 seconds;
  - a **push broadcast** to everyone opted in (it counts toward the 3-a-day cap);
  - a **Discord post** through Q1's webhook.
- **Templates** for the common ones: "We've restored your progress", "Your account is paused", "Welcome back", "Maintenance tonight", "Thanks for the report".
- **Gifts:** a message can carry credits or a badge (e.g. "Sorry about the outage: here's 5,000 credits"), to one player or everyone. It's logged and has a snapshot like any change.
- Messages are kept 90 days.

**5. Player-facing pages.**
- The **terms page** gets short crew rules: no autoclickers or scripts, no multiple accounts to farm, be kind in names and on Discord. Plus what happens if you break them (warn, time out, hide, ban) and how to appeal.
- The **privacy page** adds moderation records and messages (kept 1 year and 90 days).

### A3: Game controls, switches and health (after launch)

**1. Tidy the test controls into a Game tab:** the probe's distance and clock, the signal, the vote (close it, change today's options), the landing burn, the leg's start, reset mission, and the launch wipe. Each is owner only, logged, with a game save state first. Also: pick tomorrow's fact, and schedule Q3's space events.

**2. Feature switches** that turn things on or off without a deploy, kept in the Probe:
- notifications, sharing, the sign-in nudges, the crew goal, ads, new sign-ups and the Discord bot;
- **"read-only mode"**, which keeps the game visible but stops all writes (a softer maintenance mode).

**3. The Health tab:**
- players online now, today's taps, km and new players;
- the crash reports from the last hour (phase 9a) and push failures;
- how long since the last backup and the last game save state;
- the Probe's and D1's storage size;
- cap hits (9a) and the Discord webhook's status.

Anything red also posts to Discord (Q5's error alerts).

**4. The Log tab:** the full admin log, searchable by player, action and date, with undo where possible. Plus a CSV export.

**5. Feedback and Flags together:** Q1's feedback inbox and A2's Flags queue live side by side, with "done" and "replied" states.

### Decisions for A (added 2026-11-25; recommendations in brackets)

33. ~~**Where A goes**~~ **Decided (prompt 120): after Q1, before G2; A1 and A2 live before launch day, A3 after. A1 is built in three parts: A1a (admin sign-in, the Players tab, the player page), A1b (fixes and player save states), A1c (game save states, maintenance mode, the runbook). The emergency rollback (point-in-time recovery plus Time Travel) waits until after launch; until then it's a runbook entry done by hand.**
34. ~~**Admin sign-in**~~ **Decided (prompt 120): Nav's Google account (the one he plays with) on the `ADMIN_EMAILS` allowlist, plus `ADMIN_KEY`; 12-hour admin sessions; owner and moderator roles, only owner used for now.**
35. ~~**Save states**~~ **Decided (prompt 120): a new R2 bucket, `onesmallclick-snapshots`, on the free tier. Players' daily save states, and one before every change, kept 90 days to match the backups. The game's hourly states kept 7 days and daily ones 90.**
36. ~~**Ban scope**~~ **Decided (prompt 133): time outs of 1, 3, 7 or 14 days, and a permanent ban (until lifted). Both cover the account and its devices; a network ban only by hand, for at most 7 days.**
37. ~~**While timed out or banned**~~ **Decided (prompt 133): a complete pause on the account: no taps, no auto-thrust or offline pay, no pings, votes, upgrades or shares; the player is told why. Past km stays unless Nav removes it.**
38. ~~**Hide cheats from the boards — tell them?**~~ **Decided (prompt 133): yes, no shadow bans.**
39. ~~**Gifts in messages**~~ **Decided (prompt 133): yes, credits or a badge, logged and undoable (A2b).**
40. ~~**Records kept**~~ **Decided (prompt 133): the admin log 1 year; moderation records 1 year; messages 90 days; player save states 90 days.**
45. ~~**Appeals**~~ **Decided (prompt 133; numbered 45 because H took 41-44): an "Appeal" option in "Report a bug or idea" (from the paused and ban screens too), which records who's appealing; Discord as the other way.**


**A1a status (built 2026-11-25, prompt 120; migration 0020; LIVE prompt 121, version ace47a54, tag a1a-live)**
- **Sign-in** (`worker/admin.ts`): `/admin` first checks for an admin session. Without one it shows who is signed in to the game and asks for the admin key; `POST /api/admin/session` needs the game session of an account on `ADMIN_EMAILS` (a secret, comma-separated) that signed in with Google, plus `ADMIN_KEY`. It sets `osc_admin`: HttpOnly, SameSite=Strict, `Path=/api/admin`, 12 hours; only a hash is stored (D1 `admin_sessions`). Taking an email off the allowlist ends its sessions at once. Admin POSTs from another site are refused. Failed sign-ins are logged and capped at 10 a day per network. Locally (`DEV_SIGN_IN_LINKS=1`) the check scripts can still send the key as a Bearer header; in production they can't.
- **The admin log** (D1 `admin_log`, kept 1 year): sign-ins, failed sign-ins (with why), notes, and every test-control POST with what it sent.
- **Tabs:** Players, Game (the old test controls) and Reports (feedback, the Discord bot, the players report, shares, networks, Early Beta).
- **The Players tab** (`src/pages/admin/PlayersTab.tsx`): search by name, email (or part of it), account or device id, crew code (or crew link) or country; lists: most taps today, top km today, newest, changed by an admin. **The player page:** profile (kind, email masked until tapped, joined, last seen, country change, where they came from, who recruited them, crew link, recruits, alerts), progress (credits, upgrades, patches, as last saved), activity (all-time km, taps, pings, votes, reports; the busiest day's taps, flagged when it's over 2 hours at the tap cap; a 30-day bar chart, orange on days they pinged), rewards (badges with dates, legs crewed with medals), devices and sessions, and private notes plus the admin log about them.
- **Not in A1a** (A1b): name history (names aren't recorded when they change yet; A1b starts recording), the fixes, save states.
- **Also fixed here:** the "vote closes in an hour" alert is now once per round (a new round on the same day, from /admin, gets its own).
- **Checks:** `scripts/check-admin.mjs` (30 pass, and again on a second run): sign-in refused without the game session, for a non-admin account, with a wrong key; the cookie's settings; whoami; test controls with the cookie; a cross-site POST refused; search by name (with underscores), part of an email; every list; a guest's and an account's page; notes; the log (sign-in, failed sign-in, test controls with who); sign out; the failed sign-in cap. A browser pass at phone width (sign-in form, tabs, lists, a player's page, Game, Reports; no sideways scroll, no console errors). check-wipe, check-goal, check-discord, check-push, check-burn, check-arrival, check-auth, check-nudges and check-beta pass.
- **To deploy** (Nav asks): back up D1, migration 0020 `--remote`, `npx wrangler secret put ADMIN_EMAILS` (Nav's Google address), `npm run deploy`. Then Nav signs in to the game with Google, opens /admin and types the key.

**A1b is split in two (prompt 123, approved prompt 124): A1b-1 (save states and the fixes) and A1b-2 (compare and partial restore, the daily and big-moment save states, move and merge devices).**

**A1b-1 status (built 2026-11-26, prompt 124; migration 0021; LIVE prompt 128, version d6399cce, tag a1b-live)**
- **Storage:** R2 bucket `onesmallclick-snapshots` (binding `SNAPSHOTS`), created by Claude 2026-11-26 with a lifecycle rule `expire-players` (everything under `players/` deleted after 90 days). D1 `snapshots` indexes them (the index is pruned at the same age); D1 `name_history` records every name change from now on (the player's own pick in worker/auth.ts, and the admin's).
- **A player's save state** (`worker/fixes.ts`, type `PlayerState` in shared/admin.ts): progress (from the Probe, paid up to now: `adminCapture`), today's km and taps per device (by the probe's day), badges with dates, crew credit rows, name and country. One gzipped JSON file per save state: `players/<key>/<time>-<id>.json.gz`.
- **Fixes** on the player page (`src/pages/admin/Fixes.tsx`; owner only; a reason is required; a save state is taken first; logged as `fix-<kind>` with the save state and the parts it changes): set values (only the changed ones), reset (credits, upgrades, patches, today's km and taps, badges, crew credit; typed name), badges (give, earned now; or take away: the game may give one back if they still qualify), crew credit for an arrived leg (with km for the credits), name (three fresh offers or typed, 3–24 lower-case letters, digits, underscores; optional lock = the player can't pick another; guests too), country (and clear the cooldown), sign out everywhere (accounts), export (a JSON file, logged), delete (accounts; typed name; `removeAccount` in worker/auth.ts, the same path as the player's own; the save state stays 90 days; can't be undone).
- **Applying them:** the Probe's `adminSetPlayer` changes progress and/or a day's daily_km rows, forgets what it remembers about the player and reconnects their tabs (code 4001), so they see the change at once. Offline pay isn't lost (the time auto-thrust was paid up to is kept). The player page now reads progress live from the Probe (`adminProgress`), not D1's copy.
- **Undo:** each logged fix with a save state has Undo (reason and typed name): it puts back just that fix's parts from the save state taken before it, after taking a new save state, and is logged as `undo`, so it can be undone too. A name someone else has taken since isn't put back (it says so).
- **Not in A1b-1** (A1b-2): comparing a save state with now, restoring ticked parts from any save state, the daily 00:00 save states, save states at prestige, arrival and merges, moving a device to another account and merging a guest into an account.
- **Checks:** `scripts/check-fixes.mjs` (45 pass, local). check-admin, check-auth, check-badges, check-beta and check-nudges pass (check-nudges needs the local probe's clock at real time: other checks move it, and a local mission reset puts it back). Browser pass at 390px with headless Edge: no sideways scroll, no console errors (it found a form nested in the notes form, fixed).
- **To deploy** (Nav asks): back up D1, migration 0021 `--remote`, `npm run deploy` (the bucket already exists).

**A1b-2 status (built 2026-11-26, prompts 126-127; no migration; LIVE prompt 128, version d6399cce, tag a1b-live)**
- **Group save states** (`worker/savestates.ts`, which now holds all the save-state code; the Probe uses it too): one gzipped file holds many players (`{ v, kind: "group", at, reason, players }`), and D1 `snapshots` gets one row per player pointing at it, so each player's page lists it and `loadState` picks them out. `players/daily/<day>.json.gz`: everyone with a daily_km row on the probe's yesterday, at 00:05 UTC (`triggers.crons` in wrangler.jsonc, the Worker's `scheduled()`; skipped if that day's file exists; `POST /api/admin/daily-save {day?, force?}` runs it by hand). `players/arrival/leg-<id>-<time>.json.gz`: the leg's crew, written as it arrives (progress as last saved, nobody settled mid-arrival). Progress for a group is read without loading players into memory (`storedProgress`).
- **One-player save states at big moments:** just before a prestige (the progress before the handover), and at sign-in before a guest merges into an account (both; only when the guest has something; never blocks signing in).
- **Compare and restore** (`GET /api/admin/save-state?id=&key=`, `POST /api/admin/restore`): the save state against now, part by part (`diffStates` in shared/admin.ts), with "now" read for the save state's own day, so a daily save state compares that day's km. Tick parts, reason, typed name; a save state first; logged as `restore` with its parts, so Undo works.
- **Merge a guest into an account** (guest page, `POST /api/admin/merge`): save states of both, then the Probe's `signIn` merge without a session; the guest's browser carries on as an empty guest. Logged on the account (`merge`) and the guest (`merged-into`). Undo: the history goes back to the device, then both are restored (credits, upgrades, patches, badges, crew credit). Recruits the guest brought in stay with the account.
- **Move a device** (account page, `POST /api/admin/move`): the device's daily_km, pings and votes move to another account, its sessions end and it's unlinked (signed out). Credits, upgrades, badges and past legs' crew lists stay. Undo moves the history back; the device stays signed out.
- **Checks:** `scripts/check-restore.mjs` (37 pass, local; the prestige and arrival checks use what check-badges and check-arrival leave behind, and it tidies up its test km). check-fixes, check-admin, check-auth, check-badges, check-beta, check-arrival and check-nudges pass (check-nudges after a local mission reset, as before). Browser pass at 390px (compare, move, merge): no sideways scroll, no console errors.
- **To deploy** (with A1b-1, when Nav asks): back up D1, migration 0021 `--remote`, `npm run deploy` (it also sets up the cron trigger). Nothing else to create.

**A1c is split in two (prompt 128, approved prompt 129): A1c-1 (game save states, the Save states tab, restoring the probe) and A1c-2 (maintenance mode, docs/runbook.md).**

**A1c-1 status (built 2026-11-26, prompt 129; no migration; LIVE prompt 131, version c042d4a4, tag a1c-live)**
- **What a game save state is** (`GameDump` in shared/admin.ts): every row of the Probe's game tables `mission` (all legs), `meta` (the test clock offset, the last arrival), `pace`, `track`, `milestone_reached`, `vote_round`, `crew_goal`, after writing what's in memory. Not `progress` (players have their own save states), `d1_queue`, `push_job` or `discord_out`.
- **Where:** R2 `game/hourly/` (lifecycle rule `expire-game-hourly`, 7 days), `game/daily/<day>`, `game/before/`, `game/deploy/` (rule `expire-game`, 90 days; both added by Claude 2026-11-26 with Nav's OK). D1 `snapshots` kind 'game' indexes them, pruned at the same ages (`saveGame` in worker/savestates.ts).
- **When:** the hourly cron (`0 * * * *`) and the 00:05 UTC one (with the players' daily file); before every Game-tab control that changes the game (`GAME_CONTROLS` in worker/gamesaves.ts; a failure never blocks the control); by hand (Take one now); before a restore; and the first time the Probe starts on a newly deployed version (the `version_metadata` binding `CF_VERSION_METADATA`; the Probe's `code_version` table): that's the deploy save state, of the game as the old version left it. Nothing to run by hand at deploy time, and no key needed.
- **The Save states tab** (`src/pages/admin/SaveStatesTab.tsx`; owner only): game save states (daily and before changes, hourly, or all), each with Compare (`diffGame`: leg, distance, arrival, signal deadline, safe mode, idle, landing burn, test clock, vote round and close, milestones, legs arrived) and Restore the probe (reason, typed `RESTORE THE PROBE`). Recent restores, each with Undo (compare and restore the save state taken just before it). The daily and arrival player files with how many players each holds.
- **Restoring** (`adminGameRestore` in worker/probe.ts): flushes the D1 queue and progress, replaces the game tables in one transaction, waits for storage, then restarts the Probe (`ctx.abort`), which reloads everything from the tables; every screen reconnects (the usual retry). Players' progress, badges and km stay as they are. D1's record of legs (`missions`, crew lists, stamps) isn't changed: going back across an arrival warns in red and should follow the runbook (A1c-2).
- **Checks:** `scripts/check-game-saves.mjs` (18 pass, local: by hand, before a control, compare, restore and its undo, the two crons via `/cdn-cgi/handler/scheduled`, the new-version one). Browser pass at 390px (the tab with four tabs across, compare): no sideways scroll, no console errors.
- **Deployed** with A1c-2 (prompt 131): backup pre-a1c, `npm run deploy`, version c042d4a4; the hourly cron and the version binding are live.

**A1c-2 status (built and LIVE 2026-11-26, prompts 130-131; no migration; version c042d4a4, tag a1c-live)**
- **Maintenance mode** (`/admin` › Game, the top card; `POST /api/admin/maintenance {on, message?, reason}`, logged, a game save state first): one row in the Probe's own `maintenance` table (not a game table, so Restore the probe and restarts keep it). While on: the probe is held paused (`holdProbe`: the idle pause's `pausedSince`, but `wake()` does nothing); taps are credited as 0, purchases and handovers refused, `ping()` and `castVote()` answer `maintenance`, the vote doesn't close (`checkVote`, `scheduleAlarm`), a landing burn's bar stops filling; signing in (email link, its confirm page, Google start and callback) answers `maintenance` before anything is used up. Every screen: `MaintenanceBanner` in place of the Early Beta one, THRUST greyed (`frozen`), the vote greyed, Ping and upgrades say "Paused for maintenance", the flight view and arrival card say Paused rather than idle. Switching off (`endMaintenance`) moves the signal deadline (or `safeSince`), `lastActiveAt`, the vote's `closes_at` and the burn's start, landing and filled times later by the freeze length (the final-hour and vote-hour notices move with them, so they don't post twice). The Game tab's test controls still work while frozen (`adminCommit` re-holds the probe). Midnight (the crew goal's new day), the save-state crons and the Discord and push queues carry on.
- **Emergency: rewind the probe** (`/admin` › Save states, owner, typed `REWIND THE PROBE`; `POST /api/admin/probe-rewind {minutesAgo | bookmark}`): Durable Objects point-in-time recovery (`getBookmarkForTime`, `onNextSessionRestoreBookmark`, restart) of the whole Probe, players' progress too, to a minute in the last 30 days. A game save state first; the undo bookmark goes in the admin log and the card lists each rewind with "Undo this"; maintenance is switched back on afterwards if it was on. Only on Cloudflare (local dev says so). The one-button rollback that also rewinds D1 still waits until after launch: D1 Time Travel is a Wrangler command in the runbook.
- **docs/runbook.md:** the order (player save state → game save state → rewind the probe → D1 Time Travel → the Drive backup), what lives where, each case step by step (one player, many players or a bad deploy, the probe jumped, restoring across an arrival, rewinding, Time Travel, the backup into a fresh database), the risky-deploy checklist.
- **Checks:** `scripts/check-maintenance.mjs` (32 pass, local: what's turned away, a restore while frozen, the deadlines and a landing burn moving by the freeze length, sign-in paused, the rewind route's checks). check-game-saves, check-fixes, check-restore, check-admin, check-arrival, check-burn, check-badges, check-auth, check-beta, check-wipe and check-goal pass. Browser pass at 390px (home frozen, the admin card, the rewind card): no sideways scroll, no console errors.

**A2 is split in three (prompt 132, approved prompt 133): A2a (moderation), A2b (messages), A2c (flags and names).**

**A2a status (built 2026-11-26, prompts 132-133; migration 0022; LIVE prompt 135, version c8f57d04, tag a2a-live)**
- **Records** (`worker/moderation.ts`, `shared/moderation.ts`; D1 `moderation`, kept 1 year, an active ban or hide while active): warn, time out (1, 3, 7, 14 days), hide from the boards, ban (until lifted; optionally the network for 1-7 days). An account's time out or ban also covers the devices it had then (`moderation_devices`). The network is taken the next time the banned player visits: a fixed HMAC of it (`banHash` in worker/caps.ts), kept in `network_bans` until that network's ban ends, never the address.
- **Standing:** `/api/session` returns `standing` (hold, hidden, unread warnings). Each WebSocket connect reads it too and passes `X-Hold-Until` and `X-Hold-Ended` to the Probe; held players (`Probe.holds`) get no tap credit, no auto-thrust (their socket's `auto` is 0, so it doesn't push the probe either), no offline pay (also for the time a hold covered when they come back after it ended), and purchases are refused. Ping and vote answer `paused` (checked in the Worker before Turnstile); shares aren't counted. Every action, and each lift, reconnects the player's open screens (`adminReconnect`), paying them up to then first. A time out runs out by itself; the screen reconnects when it does.
- **What the player sees** (`src/components/Standing.tsx`): a warning box they must tap OK on (`POST /api/moderation/ack`; mission control sees when); timed out, an orange "Your account is paused until <time>" banner in the Early Beta one's place, THRUST and the vote greyed, Ping and upgrades say so; banned, the ban screen in place of the page (reason, appeal, crew rules, Discord); hidden, a note on /ranks. Boards (`worker/boards.ts`) leave out hidden and banned accounts (cache cleared on each change).
- **/admin** (player page, `src/pages/admin/Moderation.tsx`, the orange Moderation card at the top): the records with Lift / Withdraw, the action form (the reason is what the player sees; a ban needs the name typed), and **Remove a cheat's km**: a day from the last 30, how much off the boards (their rows scaled down; taps kept), and optionally km off the probe's distance (shows before and after; typed `TAKE IT OFF THE PROBE`; a game save state first). A player save state first; each removal is listed with Undo (puts the km back on top of what they have now, and the probe's). Owner only for km; warn, time out, hide, ban and lift owner or moderator. Logged as `mod-<kind>`, `mod-lift`, `remove-km`, `remove-km-undo`. Reports lists appeals with who sent them (`feedback.player_key`).
- **Pages:** the terms' "Crew rules" (`/terms#crew-rules`), "If the rules are broken" and "Appeals"; the privacy page's appeal line and "Moderation records".
- **Checks:** `scripts/check-moderation.mjs` (55 pass, twice).
- **Deployed** (prompt 135) with the Early Beta banner fix: backup pre-a2a in Drive, migration 0022 `--remote`, `npm run deploy`, version c8f57d04. Build order from here (Nav, prompt 135): A2b, A2c, then H, then G2.

**A2b is split in two (prompt 138, approved prompt 139): A2b-1 (the inbox, templates and gifts) and A2b-2 (the announcement banner, the push broadcast and the Discord post). Nav's answers (prompt 139, "go with the recommendations"): a fourth alert switch "News from mission control", on by default for everyone with alerts on (A2b-2); gifts to everyone are paid when each player taps Collect, only to players who existed when it was sent; Claude drafts the five templates for approval.**

**A2b-1 status (built 2026-11-26, prompt 139; migration 0023; LIVE prompt 140, version 7ad687ae, tag a2b1-live; prompt 141's fixes LIVE prompt 143, version 95bde8fa, tag a2b1-fixes-live)**
- **Storage** (`worker/messages.ts`, `shared/messages.ts`; migration 0023): D1 `messages` (to one player's key, or to everyone with `to_key` NULL; title, text, template, gift of credits or a badge, who sent it and why, withdrawn, gift stopped) and `message_reads` (who opened it, who collected the gift and what was paid, the save state before a one-player gift, what Undo took back). Both kept 90 days (decision 40; the 00:05 cron prunes them).
- **Who sees what:** a one-player message shows on every device signed in to that account (or the guest device). An everyone message shows only to players who existed when it was sent (the account's or any of its devices' first visit). A gift is collected once per player across all their keys, so a guest who collects and then signs in can't collect again.
- **The player** (`src/components/Inbox.tsx`): an envelope in the game's header (phone: beside the profile icon; desktop: "Messages" in the nav) with an orange count of unopened messages (`/api/session`'s `inbox`). It opens the inbox: each message with its time in the player's own timezone, "to all crew" on everyone messages, NEW on unopened ones, and Collect on a gift. Opening the inbox marks them read. Credits arrive on screen at once over the socket (the Probe's `adminGift`, no reconnect), a badge with the usual badge toast. Paused or banned players can't collect until it ends (the gift waits). A one-player message reconnects that player's screens so the envelope shows it straight away; everyone messages show the next time a screen connects (opening the game or coming back to its tab).
- **/admin:** a Messages card on each player's page and a Messages tab (to everyone). Pick a template (content/messages.json; {name} filled in, "crew" for everyone) or write one; optionally a gift (1 to 1,000,000 credits, or any badge); a reason for the log; send. The lists show opened and collected (counts for everyone), with **Withdraw** (gone for anyone who hasn't opened it, no more collecting) and **Undo the gift**: one player's collected gift is taken back with their name typed (credits as far as they still have them; a badge only if it was new to them; a save state first), an uncollected one is stopped; an everyone gift is stopped, and with the box ticked and TAKE THE GIFT BACK typed it's taken back from everyone who collected it (a game save state first; guests who signed in since are taken back from their account). A one-player gift takes a save state just before it's paid. Owner only for gifts and everyone messages; a moderator can message one player without a gift. Logged as `msg-send`, `msg-withdraw`, `gift-undo`.
- **Templates** (content/messages.json): "We've restored your progress", "Your account is paused", "Welcome back", "Maintenance tonight", "Thanks for the report". Wording approved by Nav (prompt 140).
- **Privacy page:** a "Messages from mission control" section (what's kept, 90 days).
- **Prompt 141 (Nav, after trying it live):** the Messages tab now has "Send to: Everyone / One player" (search by name, email, id or crew code, then pick), and lists every recent message with who it went to. An everyone gift has "Who collected it": each collector with "Take it back from them" (their name typed; a save state first; everyone else keeps theirs and it stays open to collect). "Undo the gift for everyone" stays for stopping it or taking it back from all. Fixed "1 players".
- **Checks:** `scripts/check-messages.mjs` (58 pass, twice, with prompt 141's).
- **Deployed** (prompt 140): encrypted backup pre-a2b1 in Drive, migration 0023 `--remote`, `npm run deploy`, version 7ad687ae. Smoke test: home, /admin, /privacy (the new section), /terms load; /api/session returns `inbox`; /api/inbox answers; the admin messages route refuses anyone not signed in; a cross-site collect is refused; the envelope is in the bundle. Nav checks it live with a test account. **A2b-2 on hold (Nav, prompt 140); back on 6 Dec (Nav): next after the PixelLab round.**
- **Prompt 141's fixes deployed** (prompt 143, 2026-12-06): encrypted backup pre-a2b1-fixes-domain, no migration, `npm run deploy`, version 95bde8fa. Smoke test: home, /admin, /privacy and /api/session load; /api/inbox and the admin messages route refuse anyone not signed in; the new Messages tab is in the live bundle.

**A2b-2 status (built 2026-12-06, prompts 165-166; migration 0025; LIVE 2026-12-06, prompt 167, version 6c835f0f, tag `a2b2-live`; templates approved by Nav)**
- **One place in /admin:** Messages › "Announce to everyone" (owner only; `src/pages/admin/Announce.tsx`, `worker/announce.ts`, `shared/announce.ts`). One title (up to 50 characters) and one text (up to 280; 120 when it's pushed), a level (info: blue; warning and celebration: orange), and boxes for **Banner**, **Push** and **Discord** in any mix, so launch day is one send. Templates in content/announce.json (**a draft until Nav approves the wording**). A reason for the log. Logged as `announce-banner`, `announce-push`, `announce-discord`, and `announce-down` for taking a banner down. Kept in D1 `announcements` 90 days (the 00:05 cron prunes it).
- **The banner:** the one that's set lives in the Probe (its own `announcement` table, outside the game tables, so a probe restore or the launch wipe leaves it), in the snapshot as `announcement`, so open screens get it within a second and new ones in their first update. A start (now, or up to 7 days ahead) and an end (at most 7 days after the start); real times, not the probe's clock. One at a time: a new one replaces the old (recorded as taken down); **Take it down now** removes it at once. On screen (`src/components/AnnounceBanner.tsx`): in the Early Beta banner's place while it's up (maintenance and the "paused" banner still come first), one line on a phone, **More** for the text, **×** closes it on that device for good (a new banner still shows). Hidden in safe mode and in the signal's final 60 seconds (`bannerShows`).
- **The push broadcast:** a fourth alert switch, "News from mission control" (`a_news`, default on, so everyone who already had alerts on has it without being asked; an app loaded before it sends three switches and its News switch is left alone). A broadcast is a "news" push job in the Probe (batches of 30, the 3-a-day limit); each browser's `pending_kind` is `news:<id>`, so /api/notice answers with that announcement's own words. /admin shows "N browsers have News on, M already at today's limit" before, and "sent to N" after.
- **The Discord post:** through the Probe's queue (at most one a minute, the existing webhook), blue or orange; it shows in the Discord card on the Game tab.
- **Safety:** the server refuses any text with an email address, a UUID, an account key or a long random token (`personalData`); the form says so before sending. Nothing goes to anyone who hasn't opted in.
- **Pages:** the privacy page's messages section has a line on announcements; the alerts section says four switches.
- **Checks:** `scripts/check-broadcast.mjs` (56 pass); check-push, check-messages and check-maintenance still pass.

**A2c status (built 2026-12-06, prompts 173-174; migration 0026; LIVE prompt 175, version e28f2741, tag `a2c-live`)**
Nav's answers (prompt 174, "go with the recommendations"): no "perfectly even intervals" check (the Probe only sees tap counts in 2-second batches, and timings sent by the browser could be faked); the thresholds below, one line each in `shared/flags.ts`; only signed-in players can report a name; the blocklist starts empty.
- **Flags** (`worker/flags.ts`, D1 `flags`): one open flag per subject, updated when the same thing happens again. Nothing happens to a player because of a flag. Kinds: **name-report** (from the board); **tap-cap** (the Probe counts each player's credited taps by real minute: 720+ in a minute, which is 80% of the cap, is a minute at the cap; 45 such minutes make an hour at the cap; 2 such hours in a UTC day raise it; in memory only); **network** (8+ new devices or accounts from one network in a UTC day; D1 `net_signups` keeps a per-day network HMAC for 7 days, as the caps do); **fast-climb** (the hourly cron: an account under 3 days old in today's top 10; also "Check for fast climbers now" in /admin); **turnstile** (5+ failed bot checks from one device in a UTC day, from ping, vote, feedback and the email sign-in; D1 `turnstile_fails`, 7 days). A closed flag isn't reopened for a day; a dismissed or acted-on name report never is, for that name.
- **Report name:** on the players board, a signed-in player taps someone else's name, and a line opens under the row: "Is this name rude or hurtful? Report name". `POST /api/name-report`; one report per player per name (D1 `name_reports`), 10 a day, not while paused. The reported player isn't told.
- **The blocklist** (D1 `name_blocklist`): a word blocks any name containing it (underscores ignored). Generated names (new devices, accounts, name offers) skip blocked words; the name picker and Fixes › Name refuse them; a blocked current name isn't offered back. Edited in /admin › Flags (owner): Check lists who has a name containing the word (each opens their page, for Fixes › Name) and warns when the word is inside a generator word.
- **/admin › Flags** (`src/pages/admin/FlagsTab.tsx`), a sixth tab (two rows of three at phone width): open flags with their evidence, Open player, Dismiss, and Act… (warn, time out, hide or ban, the Moderation card's form; `POST /api/admin/moderate` with `flagId` closes the flag as acted); recently closed; the blocklist. Logged: `flag-dismiss`, `flags-scan`, `blocklist-add`, `blocklist-remove`.
- **The digest** counts new flags (and those still open), and sends when there's a new one.
- **Kept:** flags and name reports 1 year (as moderation records), the counts 7 days; the 00:05 cron prunes them. **Pages:** terms (what gets flagged, Report name, the blocklist) and privacy ("Flags and name reports"), both dated 6 December 2026.
- **Checks:** `scripts/check-flags.mjs` (25 pass; the tap-cap and Turnstile flags need real hours or a failing bot check, so they're checked by reading the code); check-digest and check-moderation still pass.
- **Deployed** (prompt 175): encrypted backup pre-a2c (Nav uploads it), migration 0026 `--remote`, `npm run deploy`, version e28f2741. Smoke test: home, /ranks, /admin, /terms and /privacy load (privacy has "Flags and name reports", both dated 6 December 2026); /api/name-report turns away a request with no device; /api/admin/flags refuses anyone not signed in.

## AD1: AdSense's "low value content" rejection (added 2026-12-22)

**What happened:** AdSense reviewed onesmallclick.io on 15 Dec: "Needs attention · Low value content", with ads.txt "Not found". guessmyanimal.com got the same verdict on 2 Dec. Google's checklist before re-submitting: authentic, high-quality information, tools or services; "ongoing curation and structural maintenance"; and genuine, sustained user interest. Its ad policies also bar Google ads on screens with no publisher content, or low-value content, or that are under construction or used for navigation.

**Why it probably happened (Claude's read, 22 Dec):**
1. **There was almost no real traffic.** It was reviewed six weeks before launch, with a handful of players. Code can't fix "genuine user interest": that needs the launch.
2. **Crawlers see little text.** /play is a JavaScript game. The crawlable pages are the landing, How to play, privacy, terms and contact, plus 4 destination pages and about 25 milestone pages. A milestone page is about two short paragraphs (~90 words), which reads as thin.
3. **Nothing shows "ongoing curation".** There are no dated pages that change. The mission log lives inside the game.
4. **There's no sitemap.** robots.txt says "A Sitemap line comes with the domain (9b)", but it never came.
5. **ads.txt shows "Not found"**, but the file is in `public/ads.txt` and excluded from `run_worker_first`. The status is probably stale from before the domain was connected. Check it live and on www (which 301s to the apex).

**The fixes (AD1, Claude Code; each needs Nav's OK on the wording):**
- **AD1a, findable:** `build-pages.mjs` writes `/sitemap.xml` (every indexable content page, with lastmod) and robots.txt gets its `Sitemap:` line. Every content page gets the same small header and footer nav: Play, How to play, the Grand Tour guide, Journal, About, FAQ. Check ads.txt live (apex and www) and that no ad code loads on /play, /admin, /kit or the landing. Nav adds onesmallclick.io to Search Console and submits the sitemap.
- **AD1b, deeper pages:** every milestone page grows to at least ~350 words of original writing: what's really out there, real missions that passed it, and how the crew got there, all from the existing checked sources (new facts need a NASA source, as always), with its postcard and links to the previous and next milestones and the destination. Every destination page becomes a proper guide (overview, distance, the missions that went there, the 30 facts, the leg's milestones). A new **Grand Tour guide** at `/tour` explains the route and links every stop. **About** (who made it and why, in Nav's own words, drafted for him to edit) and **FAQ** pages.
- **AD1c, ongoing curation:** a public **mission journal** at `/journal`. It has one page per day the probe flew, written from the real numbers (km, crew, Pings, the vote, milestones, with no made-up lines), plus Nav's own dated posts (dev notes, updates). It's built by the Worker or at deploy, it's crawlable, and it links back into the game. A day with nothing worth saying stays out, so it isn't a pile of near-empty pages.
- **AD1d, re-submit (Nav):** after launch, once there are a few weeks of real players (around late February), and once AD1a–c are live, tick "I confirm I have fixed the issues" and request a review. Then the four steps in "Phase 9b as built".

### Decisions for AD1 (recommendations in brackets)
80. **When to re-submit:** *(not before launch: wait until AD1a–c are live and the game has had 3–4 weeks of real traffic, around late February. Re-submitting early with the same thin site risks a second rejection.)*
    - *Note, 29 Dec (from the hub): Nav requested the review on 29 Dec, earlier than "late February". If approved: "Phase 9b as built". If turned down again: keep the journal going and re-submit around late February, after 3–4 weeks of launch traffic; Nav writes 1–2 more posts in his own words ("The dress rehearsal", "Launch day") and checks Search Console's indexed pages in mid-February.*
81. **The mission journal:** *(yes: daily pages from real numbers, only days with something to say, plus Nav's own posts, starting with 2–3 before re-submitting.)*
82. **About and FAQ:** *(yes; Claude drafts About from what Nav has said about why he built it, and Nav rewrites it in his own voice.)*
83. **Order:** *(AD1a now, since it's small; AD1b and AD1c after J3, before launch, so the journal starts on launch day.)*

### AD1a status (LIVE 2026-12-22, prompt 305, version 0f9ff1ef, tag `ad1a-live`; built prompts 303-304; no migration; Worker change; `node scripts/check-ad1a.mjs https://onesmallclick.io` all passed after the deploy)
- **Found live (prompt 303):** ads.txt was already right on the apex and www (AdSense's "Not found" was stale); no ad code loads anywhere (ads off); /sitemap.xml and every made-up address answered 200 with the game's index.html (soft 404s); the content pages had no canonical link and the landing's was a relative "/".
- **Sitemap:** `scripts/build-pages.mjs` writes `public/sitemap.xml` (git-ignored, excluded from `run_worker_first`): the landing, How to play, the approved destination and milestone pages, Privacy, Terms and Contact (29 today), full onesmallclick.io addresses (`SITE_URL` from wrangler.jsonc), each `lastmod` the last git commit day of the file its words come from. Drafts and noindex pages, /play, /kit, /admin and the 404 page stay out. robots.txt has `Sitemap: https://onesmallclick.io/sitemap.xml`.
- **Canonicals:** every indexable content page and the landing carry `<link rel="canonical" href="https://onesmallclick.io/...">` (noindex pages none).
- **Shared links:** each content page's footer and the landing's footer list every approved destination guide in tour order (Mars, Ceres, Vesta, Jupiter; `.page__foot-dests`); the landing footer also gained Mission log. /tour, Journal, About and FAQ join as AD1b/c make them.
- **Real 404s (worker/notfound.ts):** when the static files answer a path that isn't one of the game's screens (`APP_ROUTES`, kept in step with src/App.tsx; crew links /c/... untouched) with the game's index.html, the Worker sends `public/404.html` ("Lost in space" / "There's nothing at this address. The probe is still flying, though." / Play, How to play; wording approved prompt 304; noindex) with status 404. Missing /milestones/... and /destinations/... too. HEAD answers the same.
- **Checked (local):** new `scripts/check-ad1a.mjs` 82 pass (robots, ads.txt, sitemap XML, every sitemap page 200 + indexable + canonical to itself, every built indexable page listed and no noindex one, footer destinations, four made-up paths 404 with the page, HEAD 404, ten game screens and a crew link 200); check-visibility: the 404 page and How to play no sideways scroll at 375, all pass except one pre-existing /play item (below); tsc and the build clean.
- **Found (pre-existing, not AD1a):** on a 375 × 812 phone, when the hero's line "21.00 km/s crew speed Arrive 13 Sept 2027" is too long for one line it wraps, and THRUST's label clears the dock by 81px instead of 100 (check-visibility fails locally, where the test mission is on day 1; live passes with "8 Jan 2027"). A long date or a faster speed could do it live. In docs/todo.md.
- **Nav, after the deploy:** Search Console › Add property › Domain › onesmallclick.io (a DNS TXT record in Cloudflare; Search Console can add it through Cloudflare); then Sitemaps › `https://onesmallclick.io/sitemap.xml` › Submit.

**Same lesson for guessmyanimal.com:** a sitemap, deeper animal pages and something dated. Planned separately in that project.

## P1: Playtest fixes from Bobby, 16 Dec (next)

**From the playtest (Bobby, 16 Dec, with a phone screenshot from Nav):**
1. **The flight view's labels are clipped and overlap the art.** On a phone (390px, light theme), "Ceres?" and "Vesta?" sit on top of their sprites and each other, and Mars is drawn over "Vesta?". Labels in the flight view must never overlap a sprite or another label.
2. **THRUST feels less satisfying since F2.** "I like how you've brought the tapping limit down, but maybe just increase it by a tad, cuz it was more satisfying spamming touch and going into overdrive." And: "The visual feedback of spamming thrust was very nice." F2 stopped everything on screen past 15 taps a second, so fast touch spamming now feels capped.
3. **Sound stays opt-in.** "Music plays only if you press the sound button which tbh, no one likes sound playing instantly from their phone without prompt." Nav agrees: keep it that way.

**The fixes:**
- **P1a, the labels:** the flight view's stop labels ("Ceres?", "Vesta?", the next stop, the branch) go on small solid chips (V1's rule), placed beside their sprite, never on it. When two would collide (the branch's two stops), they stack or shorten. Checked at 360, 375, 390, 1024 and 1440, in Normal, Large and Larger, in both themes, with a check that measures overlaps (extend `check-visibility.mjs`).
- **P1b, THRUST's feel** (decision 77): keep F2's fix for held keys (a held key is still one tap, and the server still credits at most 15 a second). But let **the effects** (the arcade streak, shock waves, the overdrive state, the THRUST button's squash) follow **every real press** (touch, mouse or a key going down, never a key repeat), up to about 25 a second. The **numbers** ("+km", credits) and the per-tap sound stay honest, at 15 a second. So spamming feels like overdrive again, and the screen never claims taps that didn't count.
- **P1c, sound** (decision 78): nothing plays until the player turns sound on with the speaker (or in Profile › SOUND). Their choice is remembered. This replaces decision 72's "on after the first tap".

### AD1b status (Mars, tour, FAQ and About LIVE 2026-12-22, prompt 308, version 437def45, tag `ad1b-live`; all approved by Nav as drafted; built prompts 306-307; no migration; Ceres, Vesta and Jupiter LIVE prompt 310, version 7e78ed16, tag `ad1b-cvj-live`, approved as drafted (drafted prompt 309: 14 milestone pages' sections + 3 guides, NASA-checked, waiting in docs/ad1b-words.md for Nav's OK; Ceres and Vesta guides use `missionsTitle` "How we got to know …", since only Dawn went there); check-ad1b and check-ad1a passed against onesmallclick.io after the deploy, the sitemap now 32 pages)
- **What's built:** each milestone can carry `more` (three sections: What's out there, Who's been here, On the flight deck) and `moreSources`; they show once the leg's `moreApproved` is set. Each destination can carry a `guide` (overview, getting there, missions with years and NASA links, sources), shown above the 30 facts with the leg's milestones once `guideApproved` is set (the title becomes "Mars: the guide"). New pages `/tour` (content/tour.json; stops, missions, probes and distances from content/campaign.json; only legs with approved milestones), `/faq` (content/faq.json; FAQPage structured data; the reset question only until content/beta.json endsAt; the fair-play answer is How to play's approved wording) and `/about` (content/about.json, drafted from the brief's pitch and the early-access note; Nav rewrites it). Each is noindex, marked DRAFT, out of the sitemap and the footers until its `approved` is set; then it gets a canonical, a sitemap line and a footer link (content pages and the landing). The Worker treats /tour, /faq and /about as content pages (absolute preview links). Every milestone page on a leg with an approved destination now links "The <stop> guide →" (live with the next deploy).
- **Drafted so far:** Mars only (six milestones, 377-415 words of writing each on the page, and the Mars guide), plus the tour, FAQ and About. Every new fact was checked against the NASA page cited (fetched 22 Dec). Ceres, Vesta and Jupiter follow once Nav has seen the Mars pattern.
- **Review:** `node scripts/ad1b-words.mjs` writes `docs/ad1b-words.md` (all wording waiting, as readers see it, with miles). `OSC_DRAFTS=1 npm run dev` shows the drafts in place; `npm run build` refuses to run with it.
- **Check:** `node scripts/check-ad1b.mjs [base]` (87 pass locally): content complete, ≥350 words per drafted milestone page, new sources all nasa.gov, both builds (drafts hidden / shown), and /tour, /faq, /about served as pages. check-ad1a still passes; check-visibility passes except the known /play speed-line wrap (pre-existing).
- **To approve:** Nav says which parts are OK; Claude sets the date (`moreApproved`, `guideApproved`, `approved`), reruns the checks, and deploys when Nav says deploy.

### Decisions for P1 (recommendations in brackets)

77. **THRUST's feel past 15 a second:** *(effects follow every real press up to ~25 a second; numbers and the per-tap sound stay at the credited 15; the server's cap and fair play are unchanged. If that's still not enough, the alternative is raising the cap a little, to ~18–20 a second, after a sim run.)*
78. **Sound's default:** *(off until the player taps the speaker; remembered per device. Nav and Bobby, 16 Dec.)*

### P1d: the crew pulse (added 16 Dec, from Reddit feedback; build before P1 deploys, so they ship together)
**From a Reddit comment (16 Dec):** "flashing a subtle micro-pulse on the live distance counter whenever another crew member pushes km in real time so solo clickers immediately feel the rest of the crew pushing alongside them." Nav: add it.
- **What:** when km from **other players** land (the probe's total rose by more than your own credited taps), the live distance counter gives a small pulse: a short light-blue glow or a 1–2 step brightness flash with `steps()` timing (light blue is the probe's colour), no movement of the digits, no layout shift.
- **Rules:** at most one pulse a second, however busy the crew; never for your own taps (they have THRUST's effects); none while the probe is in safe mode or paused; with `prefers-reduced-motion`, a colour change with no animation; no sound. Optionally a tiny "+N crew" beside it, only if it fits the phone header at every text size (Claude Code to show both).
- **Check:** extend a local check: a second simulated player's taps make the counter pulse, your own don't, and pulses never exceed 1 a second; check-visibility still passes at 360–1440, every text size, both themes.

79. **The crew pulse:** *(a light-blue pulse on the distance counter when other players' km land, at most once a second, never for your own taps, calm under reduced motion, no sound.)*

**Nav (prompt 280): build P1d, with "+N crew".**

### P1d status (LIVE 2026-12-16, prompt 281, version c47ef369, tag `p1d-live`; built prompt 280; no migration, no Worker change)
**Deployed (prompt 281):** check-p1d.mjs against https://onesmallclick.io: all 15 pass (no pulses from live players' auto-thrust while nobody tapped).
- **Detection (src/game/store.ts, `crewKmIn`, `addCrewKm`):** for each `state` or `credited` update, the crew's km = the new distance − (the old distance + coasting and auto-thrust over the server's own clock between them) − what your own credited taps moved it (`tapMovedToday`'s change). Server time, so no network jitter; your own taps cancel exactly. Under 1 km is ignored (a tap is 4 km or more). None across a leg change, in orbit, in the landing burn, safe mode, the idle pause or maintenance, nor on a new UTC day's first credited batch. At most one pulse a second (`PULSE_GAP_MS`; km that land sooner wait and join the next). `window.__oscPulses` logs them for the check.
- **Look (GameCards.tsx `HomeHero`, GameCards.css):** the big number flashes two steps (`--text-blue-bright`, then `--text-blue`, 0.5 s, `steps()`), and "+N crew" (`+193 km crew`, in the player's unit, light blue, 16px × text size, aria-hidden) shows for 0.9 s in the first gap on a line that fits it: after the number, after the crew speed, between "Distance to Mars" and KM | MI (where it lands on most phones), then after the date; no gap (a narrow phone at Large/Larger) = the flash alone. Absolutely placed: nothing moves. Reduced motion (base.css turns animations off): one colour change for the second, the tag shown for that second. Palette colours only. `/kit#crew-pulse`: a sample pulsing every 1.5 s, phone and wide.
- **Checks:** new `scripts/check-p1d.mjs` (two players in two headless Edges): 15 pass (no pulses while nobody taps; B's taps pulse A, 4 in 7 s, ≥1 s apart; own taps never pulse; the flash and "+N crew" seen, inside the hero and over nothing; reduced motion = colour change, no animation; `SHOT=file.png` saves a real pulse). check-visibility, check-f2 (20) and check-sound (43) all pass; build clean.

**Nav (prompt 278): build P1 as recommended** (decision 77 as recommended, 78 as decided).

### P1 status (LIVE 2026-12-16, prompt 279, version 0a57df91, tag `p1-live`; built prompt 278; no migration, no Worker change)
**Deployed (prompt 279):** Nav OKed How to play's sound note; live page carries it; live bundle has the far-row and `muted:!0`; check-f2.mjs against https://onesmallclick.io: all 20 pass. P1d (the crew pulse) was planned the same day to ship with P1; Nav said deploy, so P1 went first and P1d follows.
- **P1a, the labels (FlightView.tsx/.css):** the stops ahead are one row of chips (solid `--space-strip`, `--space-line` border) just under the head line, right-aligned, each label beside its sprite; the row hides once the destination has grown up into it (the strip still shows the fork) and while a status chip shows (CSS `:has`). The beacon: its light just above the probe's line, its label beside it (measured width, not a guess; flips to the light's left when the destination is in the way; under the line the crew line leaves too little room on a phone); its label also steps aside for a status chip. The strip's branch names end inside the strip (measured), and the destination's dot moves left when a long name needs the room ("Jupiter" was on Ceres's dot). `/kit#flight-labels`: the view at 2, 50, 75, 95 and 100% on the Mars and Ceres legs, phone and wide (605px and 813px, the game's real wide sizes). check-visibility.mjs now measures that no flight label overlaps a sprite, the probe, the strip's dots, the head line, the crew line, a status chip or another label, or is cut off: 360/375/390/1024/1440, both themes, Normal/Large/Larger, /kit and /play: all pass (before: the beacon label ran off the edge and onto Mars, "Ceres?"/"Vesta?" onto the sprites and the head line).
- **P1b, THRUST's feel (decision 77):** `takeEffectPress()` (src/game/tapRate.ts, `MAX_EFFECT_PRESSES_PER_S` 25) gates every real press's effects (streak, waves, overdrive, the squash, sparks); `takeThrustTap()` (15) still gates what counts: the "+km", credits, the per-tap sound and haptics. A held key is still one press. check-f2.mjs: 20 pass (fast clicks show effects past 15/s, never over 25; held keys get the effects once).
- **P1c, sound (decision 78):** `DEFAULTS.muted` is true (src/game/sound.ts): nothing plays until the speaker or Profile › SOUND turns it on; remembered per device. How to play's note changed (Nav OKed it, prompt 279): "Sound is off until you turn it on with the speaker at the top of the game (or in your profile, which also has separate Sound effects and Music volumes). Your choice is kept on each device." check-sound.mjs updated (43 pass); check-sound-moments.mjs turns sound on first (passes; its arrival-celebration line failed 2 of 4 runs, then passed twice, and passed on the old code: a timing flake to watch).
- **Checks:** check-visibility, check-f2, check-sound, check-sound-moments, check-fairplay, check-fairplay-flags pass; tsc and the build pass.


### AD1c status (LIVE 2026-12-26, prompt 313, version 8d130f29, tag `ad1c-live`; built prompts 311-312; wording and the first post approved by Nav as drafted; no migration; Worker change; check-ad1c, check-ad1a and check-ad1b passed on onesmallclick.io; the journal sitemap lists /journal and the post)
- **Nav's rules (prompt 312):** day pages only for days with something to say; no player names, only counts; day pages from launch day; Claude drafts Nav's first posts. The beta's Mars arrival is a **live rehearsal on Sat 16 Jan, evening UK**: docs/rehearsal.md (the run sheet).
- **worker/journal.ts**, rendered live from D1 inside the page shell `public/_journal.html` (written by build-pages; the shell itself 404s): `/journal` (every entry, newest first: day pages, quiet days as one line with km and crew, Nav's posts), `/journal/YYYY-MM-DD` (a finished UTC day from launch day with at least one moment: launch, leg_start, milestone, goal, branch_open, branch_result, burn_start, arrival; it shows those mission-log lines (a milestone links its page, with its postcard), the day's km, taps, crew and Pings, and the day's vote, which closes at 00:00 the next day under its round's date), `/journal/<slug>` (Nav's posts) and `/journal/sitemap.xml` (robots.txt lists it beside /sitemap.xml). Edge-cached 10 minutes. A day with no moment, today, a day before launch and an unknown post are real 404s (`notFoundPage` in worker/notfound.ts).
- **Wording:** content/journal.json (the intro, the day lines with {crew} {km} {taps} {pings}, the headings, and the posts). `approved` null: /journal is a noindex DRAFT, the sitemap is empty and no menu links it. Once approved, the footer gets "Journal" and the sitemap lists /journal, the approved posts and the day pages. Each post has its own `approved`; drafts show on localhost only. First post drafted: "Why I built OneSmallClick" (from About and what Nav has said). "The dress rehearsal" comes after 16 Jan.
- **Local:** day pages normally start on launch day; `JOURNAL_FROM="2026-01-01"` in .dev.vars moves that for checks. `node scripts/check-ad1c.mjs` writes a made-up busy day and quiet day into the local D1, checks every page and the 404s, then deletes them (`--keep` leaves them, to look at); with the live URL it's read-only. 26 passed locally; phone screenshots (375px): no sideways scroll.

### Prompt 317: the pixel art pass (LIVE 2026-12-28, prompt 318, version e1486d9e, tag `p317-live`; no migration, no Worker change)
- **Engine strips:** two PixelLab `animate_image` tries on Ceres Hopper with the blue flame placed at its nozzle (1 generation each). The first made the flame drift away; the second, pinned to loop, dropped the flame in one frame and shifted the panel. They're no better than the live nozzle flame (`NOZZLE` in src/components/ProbeArt.tsx), so they were dropped. `scripts/check-leg.mjs` now counts a probe's nozzle flame as its engine art (the Titan Glider: no engine).
- **Trails:** `TRAIL_ART` in src/components/FlightView.tsx gives each trail's strip its own file and size (the ids `geyser` and `fairy-lights` use geyser-plume.png and fairy-light.png; the geyser is mirrored with `scale: -1 1`). The dot colours are in FlightView.css (palette only). `WIRED` gains aurora, ring-dust, geyser and fairy-lights, with drafted `BLURBS`. /kit shows all four.
- **Checks:** build clean; check-cosmetics all pass; check-leg: ceres 12/12, vesta 11/11, jupiter 14/14; 375px /kit screenshots of the four trails.

### Prompt 314: the landing CTA, the speed-line wrap, Ceres's and Vesta's cosmetics (LIVE 2026-12-26, prompt 315, version 5d335547, tag `p314-live`; no migration, no Worker change)
- **Nav (prompt 314): "you have my ok, go with everything else".**
- **The landing's Start pushing** (src/content/landing.css): its face is THRUST's ramp from `--thrust-3` to `--thrust-5` (was `--thrust-1` to `--thrust-4`), so the #eef3ff label is at least 6.3:1 on every stop (it was 3.0 on the highlight and 4.3 on `--thrust-2`). No new colours; THRUST itself is unchanged. check-visibility now measures it (`.land-cta` left the fixed-colour exemption) and checks /journal too.
- **The /play speed line** (src/components/GameCards.tsx): the arrival date drops its year when it's under 300 days away ("Arrive 13 Sept"), so "21.00 km/s crew speed Arrive 13 Sept" stays on one line on a 375px phone and THRUST clears the dock. A date further out keeps its year (and may still wrap).
- **The Salt-glow sky (`salt-glow`, Ceres):** the night fading to a cool grey glow low down, with three small salt spots (src/components/Sky.css), palette colours only (`--sky-salt-1`, `-2`, `-glint` in theme.css: kf-121522, kf-1a1f30, kf-3c4560, with their light-theme pair; the light theme's game pages turn pale grey). **Basalt-grey paint (`basalt`, Vesta):** five palette greys in `PAINTS` (kf-1a1f30, kf-3c4560, kf-4a5170, kf-6a7aa0, #a9b7d6). Both in `WIRED`, on /kit, in check-visibility's cosmetic skies (the sky); arrival lines drafted in `BLURBS`: "Swap your night sky for the glow of Ceres's bright salt." and "Your probe in Vesta's basalt grey." check-leg ceres and vesta: content PASS, each cosmetic "drawn in the game".
## J: Jupiter's content (planned 2026-12-16, prompt 275; Nav OKed all three decisions, prompt 282; J1 LIVE prompt 283; before the Ceres/Vesta arrival, mid-February)

**Why it's different:** Jupiter is the first leg with two starts (from Ceres 364.1 million km, from Vesta 425.4 million km; `fromStop` on the mission says which). A milestone's `km` is one number today, so "Halfway to Jupiter!" (the Halfway Crew badge) can only be right for one start.

- **J1 (code): a leg with two starts.** A milestone's `km` may be a number or one per start (`{"ceres": …, "vesta": …}`); `milestonesFor(stop, fromStop)` resolves it, so the probe, flight view, badges and moments use the right one; Mars, Ceres and Vesta unchanged. check-leg checks halfway per start. Tested on a local game flown from each start. Jupiter's milestone previews say "The crew got the probe this far. Keep it going." (the probe depends on the start; wording needs Nav's OK).
- **J2 (content; Claude drafts, Nav approves; every fact checked against a NASA page with its quote):** 5 milestones, mostly tied to distance from the Sun so they're true from either start: (1) leaving the asteroid belt, (2) Halfway to Jupiter! (per start), (3) among the Hildas (3:2 with Jupiter), (4) into Jupiter's magnetic bubble (the magnetosphere reaches millions of km sunward), (5) Jupiter in sight!; 30 facts (content/facts/jupiter.json); at least 8 detours; NASA postcard photos with credits (favour Voyager and Hubble over Juno/MSSS while the MSSS reply is pending).
- **J3:** link previews (milestones, arrival, destination, branch-jupiter "Europa or Ganymede?") with make-previews.mjs; the Storm-band sky drawn in code (new colours need Nav's OK); the two OSC-2 probes' engine strips skipped (the blue flame composite covers them) unless Nav wants PixelLab spent.
- **Decisions (Nav, prompt 282):** start with J1: yes; "The crew got the probe this far. Keep it going.": yes; the five milestones: yes.

### J1 status (BUILT 2026-12-16, prompt 282; LIVE prompt 283, version df867c12, tag `j1-live`; no migration; nothing a player sees changes until Jupiter's content exists)
- **Content:** a milestone's `km` in content/milestones/<stop>.json is a number, or one per start (`"km": {"ceres": 182050000, "vesta": 212700000}`).
- **Code:** `milestonesFor(stop, fromStop)` and `milestoneOf(stop, n, fromStop)` (shared/milestones.ts) give each milestone the km for that start (`milestoneKm`; the first start listed when the start isn't known, as in a share preview) and keep both in `kmByStart`. Lists are built once per leg and start, so the flight view's `m === next` still works. The Worker (milestones reached, the next-milestone alarm, Halfway Crew), the store (next milestone), the flight view and the milestone moment pass the mission's `fromStop`.
- **Pages and previews:** a per-start milestone shows "… from Ceres · … from Vesta" on its fact page and in the lists; make-previews.mjs includes a two-start leg (art with the first start's probe) and says "The crew got the probe this far. Keep it going."
- **check-leg:** per start, each milestone's km goes up and stays inside that start's leg, a per-start km names only the leg's starts, and halfway is within 2% of half of each start's leg.
- **Checked:** `scripts/check-j1.mjs` (local; needs a jupiter.json listed in shared/content.ts, so it was run with a temporary 5-milestone fixture, then removed): Mars → Ceres → Jupiter and Mars → Vesta → Jupiter; every milestone reached at its start's km and not 1,000 km before; on screen the next (halfway) tick sits on the probe from each start; from Vesta, Ceres's halfway km doesn't count. 21 pass. It also failed when the client fix was taken out. check-leg on a broken fixture caught a wrong halfway, an unknown start and a missing start. check-leg mars/ceres/vesta, check-arrival and check-units pass; tsc and the build clean. Re-run check-j1 once J2's real file is in.

### J2 status (DRAFTED 2026-12-16, prompt 283; text APPROVED by Nav prompt 284, LIVE version c7da76cd, tag `j2-live`; postcards waiting for Nav's picks)
- **Drafted:** content/milestones/jupiter.json (5 milestones, km per start: belt edge 3.3 AU 79.3M/140.6M; halfway 182.05M/212.7M; Hildas 4.0 AU 184.0M/245.3M; magnetosphere 3M km out 361.1M/422.4M; Callisto's orbit 362.217M/423.517M), content/facts/jupiter.json (30), content/detours/jupiter.json (10), all registered in shared/content.ts (Jupiter's landing postcard `undefined` until picked). Every fact checked on a NASA page with its quote; the Hildas' 3:2 resonance from NASA NTRS (Ip 1976), their ~4 AU worked out by Kepler's third law (noted in the file's `_about`).
- **Checked:** check-j1 on the real file, 21 pass twice (it now reports a refused vote, the local 50-votes-a-day network cap, and waits for a laid-out route line); check-leg jupiter: only approval and the 6 postcards left; check-units ALL PASS; tsc clean; the draft pages build DRAFT and noindex with both starts' km.
- **Approved (prompt 284):** the milestones, facts and detours as drafted (`approved` 2026-12-16). Deployed with no postcards: nobody reaches the Jupiter leg before mid-February; the fact pages and /destinations/jupiter are live and indexed.
- **Postcard contact sheet (prompt 284):** a claude.ai artifact, "Jupiter postcard contact sheet" (https://claude.ai/artifact/QtDYZhq8pxeyQHMMtWWKn4), 3-4 NASA Image Library candidates per postcard with credits; suggestions: 1 ARC-1969-AC72-1353 (Pioneer 10 painting, Don Moore), 2 PIA00454 (Jupiter from 83 million km, Voyager 1), 3 PIA00011 (Voyager 1 cloud map), 4 PIA03155 (Hubble auroras with moon footprints), 5 PIA02253 (Callisto), landing PIA00359 (Great Red Spot, Voyager 1). Partner credits (ESA, DLR, Cornell, SwRI) marked needs a check; JunoCam left out (MSSS).
- **Postcards (prompt 285, LIVE version 85c7b9d0, tag `j2-postcards-live`):** Nav took the suggestions; in content/milestones/jupiter.json, cropped by make-postcards.py into public/postcards/ (new optional `box`: cut part of the original first, used for one Jupiter of PIA00454's four and the Pioneer painting without its scan border). check-leg jupiter: content PASS.
- **Still to do:** J3 (link previews, Storm-band sky).

### J3 status (BUILT 2026-12-22, prompt 301; LIVE prompt 302, version 54fc3d30, tag `j3-live`; no migration, no Worker change)
- **Link previews (8):** Jupiter's five milestones, `arrival-jupiter` and `destination-jupiter` come from 10c's `laterLeg` (art with the first start's probe, the Ceres Hopper; "The crew got the probe this far. Keep it going.", approved prompt 282). New: `laterLeg` also makes `branch-<stop>` for a stop with a two-way `branchVote`: the stop, the two choices with a "?" between, the probe, and branch-mars's lines ("Europa or Ganymede?", "The crew picks where the probe goes next.", approved prompt 63). All eight are in `PREVIEW_IMAGES` (shared/share.ts); check-leg jupiter lists them ok.
- **The Storm-band sky (`storm-bands`):** Jupiter's tan zones and rust belts in hard-edged bands fading to night, with the Great Red Spot drawn as three stepped pixel rows in the second belt (src/components/Sky.css). **Palette colours only, so no new colours after all** (`--sky-storm-1…6` and `--sky-storm-spot` in theme.css, each a docs/tokens.css colour; the light theme's game pages turn pale cream, #f3e4d6). In `WIRED`, on /kit next to Mars dust and Signal Orange, and in check-visibility's cosmetic skies. Its arrival line, "Swap your night sky for Jupiter's storm bands." (`BLURBS`), approved by Nav (prompt 302).
- **Skipped as planned:** the two OSC-2 engine strips (the blue flame covers them); check-leg jupiter: content PASS, art 12 of 14.
- **Checked:** check-visibility all pass (the Storm-band sky on /play, /map, /ranks, /profile and /log, dark and light: text contrast); check-cosmetics all pass; tsc and the build clean.

## EG: Europa and Ganymede (placeholder, added 29 Dec from the hub; nothing decided)

Plan it in February (Opus), build it in March. It must be live before the crew reaches Jupiter (around the end of April after the launch wipe; work out the real date from the live pace), because Jupiter's arrival vote is "Europa or Ganymede?".

- **Per stop:** milestones, 30 facts, 8+ detours (each checked against a NASA page), NASA postcards with credits, link previews, upgrade names, planet tech, AD1b-style deeper pages and a destination guide.
- **Europa:** the Ice-crack paint, a pattern, so the paint code needs a small addition.
- **Ganymede:** the Aurora trail (made and wired); its planet tech `safeAuto` is not wired.
- Then Saturn and Titan.

## 10c: the other legs' link previews and the desktop /map scroll (BUILT 2026-12-16, prompts 270-271; LIVE prompt 272, version 89a286cb, tag 10c-live; no migration, no Worker change)
- **Link previews:** `scripts/make-previews.mjs` now makes every approved later leg's images too (`LATER_LEGS`: a stop with a probe, an approved `content/milestones/<stop>.json` and a sprite), from the stop's sprite and that leg's probe at whole-number scales (no new art): one per milestone (the first by Mars), `arrival-<stop>` and `destination-<stop>`. 13 new images for Ceres and Vesta, listed in `PREVIEW_IMAGES` (shared/share.ts); the content pages pick theirs up at build. Wording approved by Nav (prompt 271): milestones "The crew got the Ceres Hopper (Vesta Surveyor) this far. Keep it going."; "We made it to Ceres/Vesta" with "A whole crew of strangers flew one probe there."; "A fact a day about Ceres/Vesta" with "From the crew flying one probe there." `branch-jupiter` waits for Jupiter's content (item 11). check-leg now also lists the arrival preview.
- **Desktop /map:** at about 1400-1500px the map strip's 48px bleed went past the window (the column leaves less beside it), so the page scrolled sideways (1440: 24px). The bleed is now `max(-48px, calc((100% - 100vw) / 2 + 8px))` (src/pages/MapPage.css). Measured at 375, 390, 1024, 1200, 1280, 1380, 1440, 1500, 1600 and 1920: no sideways scroll from the map.
- **Found (pre-existing, live too):** on a 375px phone every page scrolled sideways by 10px: the header's profile button ended at 379px (`game-head__side`). **Fixed in prompt 274 (the phone header fix, below).**

### The phone header fix (BUILT 2026-12-16, prompts 273-274; LIVE prompt 275, version 68b3bf06, tag header-live; no migration, no Worker change)
- **Why:** the phone header's row (here now 105px, then the speaker, envelope and profile, 32px each, 16px apart for their 48px tap areas) was 241px; with the name block that needs about 396px, so on narrower phones the profile button ran off screen and every page scrolled sideways (10px at 375; at Large and Larger up to 56px).
- **Fix:** the speaker sits over the envelope in `.game-head__stack` (GameShell.tsx/.css; 16px between them, the stack 80px tall, under the name block's height); at the Larger text size only, the chip's "here now" may drop under the number (`html[data-text-size="larger"]`; letting it wrap at every size made the name block wider and moved THRUST up 18px at 390).
- **Checks:** measured before and after at 360, 375 and 390 in Normal, Large and Larger (live-length text): no sideways scroll anywhere now (before: 8 of 9 overflowed); the header's height and THRUST's position identical in all nine; check-visibility.mjs passes. Screenshots looked over (Normal, Larger at 375).

## F2: THRUST input fix: a held key is one tap (added 2026-12-15, urgent, next)

**Why (Nav's tester, 15 Dec, video):** holding a key on the focused THRUST button spams taps "like CRAZY". After a mouse click, THRUST keeps keyboard focus, and holding **Enter** on a focused button makes the browser click it about 30 times a second (the computer's key repeat). The game counted every one. The server was fine: it credits at most 15 taps a second (`MAX_TAPS_PER_S`), and fair play's taper still applied. But the "+km", the streak (×17,447 in the video), the effects and the sounds ran on every repeat, so the screen showed taps that never counted. Nav likes that players keybind THRUST; holding a key down just mustn't spam.

**The fix (F2):**
1. **A held key is one tap.** Enter and Space on the THRUST button are handled by the game (keydown, `preventDefault`), `e.repeat` is ignored, and a keyup is needed before the next key tap. The page-wide Space shortcut already ignores repeats and stays as it is.
2. **The screen matches the server.** The client never counts more than `MAX_TAPS_PER_S` taps a second locally. Extra taps do nothing (no "+km", streak, effects, sound or haptics), so what players see is always what counts.
3. **Keybinds and macros stay allowed** at up to 15 a second. Fair play's taper and the F1b flags handle the shared probe.
4. **Checks:** hold Enter and Space for 10 seconds (one tap each); tap fast with mouse, touch and keys (never over 15 a second on screen or in the batches); fair play and the flags unchanged.

### F2 status (BUILT 2026-12-16, prompt 268; LIVE prompt 269, version 3e45f56b, tag f2-live; no migration, no Worker change; check-f2.mjs passes on the live site)
- **A held key is one tap:** THRUST's button handles Enter and Space itself (`onKeyDown`/`onKeyUp`/`onBlur` in `src/components/ThrustButton.tsx`): one tap on the key going down, `preventDefault` stops the browser's own click, auto-repeat is ignored, and the next tap needs the key up (or focus lost). The page-wide Space shortcut is unchanged.
- **The screen matches the server:** `src/game/tapRate.ts`, a sliding window of `MAX_TAPS_PER_S` (15) taps in any second. Every THRUST button (game, landing burn, /kit) asks `takeThrustTap()` before anything happens, so a tap over the limit shows nothing (no "+km", streak, effects, sound or haptics). `thrust()` in the store has its own limiter too, so batches never carry more. `window.__oscTaps` counts taps and refusals for the checks.
- **Checks:** `scripts/check-f2.mjs` (needs `npm run dev`): 16 pass. On the old code it fails (holding Enter for 10 s = 149 taps; 496 sent for 191 shown). check-fairplay, check-fairplay-flags and check-sound all pass.

**Later extra (F3, Nav 15 Dec, after launch or when there's time): hold for a slow burn.** Holding THRUST (key, mouse or finger) gives a slow, steady burn of about 5 taps a second, with its own engine sound and a visible "burn" state. It's clearly below fast tapping, so tappers stay ahead, and holding becomes a feature rather than a bug. It counts as normal taps for fair play and the flags (the machine-steady flag must not fire on it).

## V1: Visibility: bigger text, clearer numbers, a text-size setting (added 2026-12-15, next)

**Why (Nav, 15 Dec):** "the text is small on everything", and players have said **the 2 and the 5 look the same**. Numbers use VT323, a pixel font whose 2 and 5 are near-mirror shapes. At small sizes, and at sizes that don't land on its pixel grid, they blur into each other. That matters most for the numbers players read all day: distance, credits, prices, timers and ranks.

**The plan:**
1. **An audit first.** List every piece of text under 14px, and every number under 20px, on /play, the shop, /map, /ranks, /profile, /log, the landing page, How to play and the content pages, and /admin, at 375, 390 and 1440 in both themes. Screenshots go in `docs/visibility/`.
2. **A digits test on /kit** (decision 59). The digits 0–9 (especially 2/5, 6/9, 1/7, 3/8) at every size the game uses, in:
   - VT323 as now, at sizes that land on its grid;
   - Pixelify Sans with tabular figures;
   - one or two other free (OFL) pixel fonts with clearly different 2 and 5.
   Nav picks on his phone. If VT323 stays, small numbers move to the winner, or the sizes go up until 2 and 5 are clearly different.
3. **New minimum sizes** (decision 60): body text 16px; nothing under 14px except the flight view's own labels; game numbers 20px or more; key numbers (distance, credits, the timer) bigger still. Line height and letter spacing get a pass too. Layouts must still fit at 375 with THRUST above the fold.
4. **A text-size setting** (decision 61): Normal, Large and Larger, saved per player (on the profile and in How to play's settings note). It scales all text, not the pixel art; the browser's own zoom keeps working. Everything must still fit at Larger on a 375px phone.
5. **Contrast:** 4.5:1 is the minimum, but small text and muted greys should aim for 7:1. The muted greys in both themes get raised within the palette, or the palette is extended with Nav's OK.
6. **Checks:** before and after screenshots, Impeccable's critique, and a check script for the minimum sizes.

### Decisions for V1 (recommendations in brackets)

59. **Numbers' font:** **Nav (15 Dec): happy for a larger, clearer pixel-art font; switching away from VT323 is fine.** The /kit digits test picks which one (2/5, 6/9, 1/7 and 3/8 clearly different at 20px on a phone), and it replaces VT323 for numbers everywhere it reads better.
60. **Minimum sizes:** *(body 16px; 14px minimum elsewhere; numbers 20px+; the flight view's labels excepted.)*
61. **The text-size setting:** *(Normal / Large / Larger, saved per player, default Normal; text scales, art doesn't.)*
62. **Contrast target:** *(7:1 for text under 16px, 4.5:1 for the rest, in both themes.)*

**Nav (prompt 236): go with the recommendations** for 60-62. **Step 1 built (not deployed):** the number font test at `/kit#digits` (`src/pages/kit/DigitsTest.tsx`; trial fonts in `public/fonts/trial/`, removed once one is picked) and the audit in `docs/visibility/README.md`. Finding: Pixelify Sans, the text font, also draws 2 and 5 as near-identical S shapes, so the winner should also cover digits inside text (a digits-only `unicode-range` face). Step 2 (sizes, the text-size setting, contrast, the check script) waits for Nav's pick.

**Nav (prompt 238): Jersey 10.** **Step 2a built (prompt 239, not deployed):** Jersey 10's digits only (`public/fonts/jersey-10-digits.woff2`, 3 KB, the face "OSC Digits" in `src/styles/fonts.css`, size-adjust 117.7% to Pixelify's digit height, Pixelify's line box kept) lead `--font-ui`, and `--font-num` is the same stack, so every digit in the game, the landing and the content pages is Jersey 10 and every letter Pixelify Sans; VT323 and the trial fonts are gone, and so is the /kit test. Sizes (a sweep over every stylesheet): text under 14px → 14, 15px → 16, numbers under 20px → 20, captions that used VT323 (photo credits, links, country codes) follow the text rule, the flight view's labels unchanged; the dock's prices and counts 20px; on phones the hero's "crew speed" and "Arrive" labels are 14px so the line doesn't wrap. THRUST sits where it did (5px lower at 375 × 812). The share card's canvas uses the digits too; the link-preview images aren't remade. `scripts/check-visibility.mjs` passes (and fails 20 times on the old live site). After screenshots in `docs/visibility/after/`. Step 2b (the text-size setting, contrast) next.

**Step 2b, part 1 built (prompt 242, not deployed): the text-size setting.** Normal / Large / Larger (`--ts` 1, 1.125, 1.25) on the profile (`src/components/TextSizeSetting.tsx`, `src/game/textSize.ts`), saved in the browser (`osc-text-size`) and set before the first paint by the inline scripts in index.html, the content pages and the landing. Every text size under 28px (and its pixel line height) is `calc(Npx * var(--ts))`; 28px and up, the flight view, THRUST, PING, /admin and /kit stay put (at Larger the distance wrapped and the flight view's labels collided). At Large and Larger on a 375 × 812 phone THRUST sits lower: a scroll of 41px (Large) or 76px (Larger) brings it clear of the dock; check-visibility.mjs checks Large and Larger too, and passes. The contrast pass is below.

**Step 2b, part 2 built (prompts 243-244, not deployed): the contrast pass** (decision 62). check-visibility.mjs now measures every piece of text against what's behind it (a window's colour or gradient stops, else the sky's band at that height; THRUST, the landing's Start pushing and disabled buttons excepted) and needs 7:1 under 16px, 4.5:1 otherwise. Nav approved eight new text values (prompt 244; docs/tokens.css and src/styles/theme.css note the old ones): dark Muted #a9b7d6, Faint #8e9abc; light Muted #3f4e73, Faint and Dim #434e6c, Blue #12508c, Blue hover #0c4478, Orange #823909, Soft orange #823d0c. Locked badges fade only their art now (the whole tile was 0.45, its text 2-4:1), and Ranks' ghost-row hint uses Soft orange (dark) or Warm (light). How to play mentions the Text size setting, and the privacy page lists the text size among what the browser keeps. Left as is: Start pushing on the landing (THRUST's fixed colours, about 3:1 on the brightest blue, outlined by its dark shadow). Screenshots in docs/visibility/after-2b/. **V1 step 2b LIVE (prompt 245, version 339afdc8, tag v1-2b-live).** The live check found one more: the pace line's light medal text (gold #7a5000, bronze #8a4620) is 6.6:1 at 14px on the window (local is day 1, so it has no pace line); Nav approved #6d4700 and #7b3e1d (prompt 246), live as 1500e055 (tag v1-2b-medal-live); check-visibility passes on the live site. **V1 is done; next 2c.**

## AU: Sound: effects and a background theme (added 2026-12-15, after V1)

**Why (Nav, 15 Dec):** the site has no sound. It needs a good background theme while players are on the site, sounds for THRUST, and sounds for every other moment. (Sound was pencilled in for Q2 and E5; this phase replaces those parts.)

**How the sounds are made:**
- **Sound effects are generated in code**, in the style of the classic retro "sfxr" sounds: a small synth in the browser using Web Audio, with each sound defined as a few numbers. It's free, tiny, has no licence worry, and every sound can be tuned in seconds. Any sound Nav would rather replace with a recorded one (e.g. from Layer) can be swapped for a small file later, if its licence allows commercial use.
- **The background theme** (decision 73) is a chiptune loop, either composed in code or a properly licensed track (CC0 from OpenGameArt, a paid itch.io pack, or an AI music tool whose plan allows commercial use). The licence is saved next to the file, like the fonts'.

**The rules (so it never annoys):**
1. **Separate Music and Sound volumes, and a mute button that's always visible** on /play (and on the landing page during its launch sequence). Saved per device. Decision 72 sets the defaults.
2. **Nothing plays before the first tap** (browsers block autoplay anyway). The music fades in, pauses when the tab is hidden, and fades out at a pause.
3. **THRUST is heard thousands of times,** so it's tiny and soft: a slight random pitch each time, and it never stacks. At high tap rates it plays at most every so often, not on every tap.
4. **Respect the player:** no sound at all with the mute on; quieter sounds when "reduce motion" is on (decision 75); all sound files load lazily, after the game.
5. **A /kit sound board** to hear every sound and the theme, for tuning with Nav.

**AU1: settings, the core sounds, one cruise theme:**
- Settings: Music and Sound volumes and mute, on the profile and as a speaker button on /play.
- Tapping: THRUST (a soft puff), the arcade streak's levels (a rising tone), the shock wave (a whoosh), engines running hot (a gentle sizzle, fair play).
- Your own game: a credits tick, an upgrade bought (a two-note chime), can't afford it (a soft "nope" blip), prestige (a power-up), welcome back (a coin tally).
- The signal: Ping (a sonar ping), the final-hour warning (beeps), safe mode (a power-down whine).
- The crew: vote cast (a click and chime), the vote closing (a short sting), the crew goal reached (a cheer), a message arriving (a radio blip), collecting a gift (coins).
- The background: one calm "cruise" theme, looping seamlessly.

**AU2: the big moments and music that changes with the game (before the beta probe reaches Mars, mid-January):**
- Milestones (a fanfare with fireworks), the postcard reveal (a camera shutter), halfway.
- The landing burn (a rumble that builds, with countdown ticks), touchdown (a thud and a cheer), the arrival sting, medals (different for Gold, Silver and Bronze), the passport stamp (a rubber-stamp thunk), the new probe reveal.
- The lucky comet: appearing (a shimmer), caught (a sparkle), the 30 seconds of double power (a faint hum).
- The landing page's launch sequence: a countdown and lift-off rumble, only after a tap.
- **Adaptive music** (decision 76): calm while cruising, livelier when lots of crew are tapping, tense in the signal's last minute and the landing burn, celebratory at an arrival. Later, a variation of the theme for each leg (Mars, Jupiter and so on), as content a leg ahead.

### Decisions for AU (added 2026-12-15; recommendations in brackets)

72. **Defaults:** *(sound effects on at 60%, music on at 40%, both after the first tap; the mute is remembered.)*
73. **The background theme:** *(start with one cruise loop composed in code, so there's no licence question, and replace it with a licensed track only if Nav prefers one; the licence is kept beside any file.)*
74. **How sounds are made:** *(effects generated in code; recorded files only where Nav picks one and its licence allows commercial use.)*
75. **Reduce motion:** *(keeps sound, but softer: no rumbles or shakes in the sound either.)*
76. **Adaptive music:** *(in AU2: calm, busy, tense and celebration layers, switching on the game's own states.)*

**Confirmed by Nav, prompt 258:** 72–76 as recommended, and the credits tick only when an upgrade first becomes affordable (credits rise all the time from auto-thrust, so a tick each time would never stop).

### AU1 status (LIVE 2026-12-15, prompt 259, version bab9ce60, tag `au1-live`; built prompts 257-258; no migration, no Worker change)
- **`src/game/sound.ts`**: the whole sound. A tiny synth on Web Audio (oscillators, a pulse wave, filtered noise, a limiter); each of the 17 effects is a list of tones in `SFX` (tune the numbers there). Settings in localStorage `osc-sound` (`{ sfx: 60, music: 40, muted: false }`). The audio starts at the first pointerdown, touchend, keydown or click (`startSound()` in main.tsx). Reduce motion: 30% quieter and nothing under 140 Hz. THRUST: a puff with ±6% pitch, at most every 80 ms. `window.__oscSound` is the test hook.
- **The cruise theme**: composed in the same file. 84 bpm, 16 bars (about 46 s) looping: Am F C G | Am F Dm E, triangle bass, a quiet pulse arpeggio, a soft hi-hat and a slow melody from bar 5, through a 2.6 kHz low-pass. It fades in after the first tap, stops with the tab hidden (and the audio suspends), fades out over 3 s while the probe waits for a tap (the idle pause), and doesn't play on /admin or /kit (except /kit's Play theme). Every page of the game app plays it; the landing and content pages have no sound.
- **Where each sound is played:** THRUST, the streak's levels and the shock whoosh in `ThrustButton.tsx`; engines hot in `EngineHeat.tsx` (each step down of the taper); can't afford in `Shop.tsx` (and `buyUpgrade`); the rest in `store.ts`: bought and prestige (only when the server's answer shows the level or patches went up), welcome back (as it's closed), Ping, vote cast, gift collected, crew goal, and `cues()` (compares each state change while connected: safe mode starting, a new vote round, a new message, the signal crossing 1 hour, 10 minutes and 1 minute, an upgrade newly affordable at most every 5 s).
- **Controls:** the speaker button (`SoundButton`, `src/components/SoundSetting.tsx`, new 9×9 icons `sound` and `soundOff` in iconPaths.ts) in the phone header before the envelope and in the desktop nav after Dark mode; the profile's SOUND section under Text size (On | Muted and two pixel sliders, 44px tall). /kit#sound is the sound board (every sound and Play theme).
- **Pages:** How to play gains a sound note; the privacy page's "Your browser also keeps" line now says "text size and sound settings". Both approved by Nav at the deploy (prompt 259).
- **Size:** about 10 KB of code in the main bundle, no audio files (plan rule 4's lazy loading is moot with no files).
- **Checks:** `node scripts/check-sound.mjs` (24, local, headless Edge): nothing before the first tap, the tap starts THRUST and the theme, the 80 ms limit, a hidden tab, the mute and its reload, the profile's On and Music 0, the board, no page errors. check-visibility (114), check-cosmetics, check-fairplay and the build pass.
- **To do with Nav:** tune by ear on /kit#sound after the deploy (softer, lower, shorter: each is a number in `SFX`).

### AU2 split (prompt 261, Nav OK prompt 262)
- **AU2a: the big-moment sounds**, then **AU2b: adaptive music**, each with its own deploy.
- "Lots of crew" for AU2b's busy layer: 25 or more online (tuned on the live site).
- **No sound on the landing page's launch sequence** (dropped from the plan): it plays once as the page opens, before any tap, when browsers allow no sound; the theme starts on /play anyway.

### AU2a status (LIVE 2026-12-15, prompt 263, version 7b85532a, tag `au2a-live`; built prompt 262; no migration, no Worker change)
- **14 new sounds in `SFX`** (`src/game/sound.ts`), all on /kit#sound: Milestone (a fanfare under the fireworks), Halfway (its own bigger one), Postcard (a camera shutter), Burn countdown (a tick a second for the burn's last ten seconds), Touchdown (a thud and a cheer) and Rough landing (the thud and two warm notes, never a fail sound), Arrival (a sting), Gold, Silver and Bronze medals (Gold climbs highest and shines longest), Passport stamp (a thunk), New probe (a rising shimmer), Comet appears (a shimmer), Comet caught (a sparkle).
- **Two drones** (`setDrone`): the landing burn's rumble while the burn screen is open (louder and brighter as the bar fills) and the lucky comet's faint hum while the double power lasts. Through the Sound volume and mute; none with reduce motion (decision 75) or a hidden tab. /kit#sound has Burn rumble and Comet hum toggles.
- **Where:** MilestoneMoment (shutter, then fanfare or halfway at 350 ms), BurnScreen in LandingBurn (rumble, countdown), LandingResult (touchdown or rough landing), ArrivalScreen (the sting once the landing result is closed), ArrivalRewards (the medal at 1.2 s, the stamp at 2.3 s if you helped), NewProbeReveal (shimmer), LuckyComet (appears; the hum in LuckyBar), store.ts `catchComet` (caught). Sounds started from a screen use `sfxAfter`, which the screen cancels if it closes first.
- **Checks:** check-sound.mjs (30: adds the comet's shimmer, catch and hum, the board's 33 sounds, the drones, reduce motion) and the new `scripts/check-sound-moments.mjs` (11, local; RESETS the local mission: a milestone, halfway, the landing burn's rumble and ten ticks, the landing, the arrival sting, the medal, the stamp). The new probe reveal is checked on the board only (it needs a whole branch vote).

### AU2b status (BUILT 2026-12-15, prompt 265; LIVE 2026-12-16, prompt 267, version dec1b296, tag au2b-live; no migration, no Worker change)
- **The same cruise theme in four moods** (`src/game/sound.ts`, "The theme's moods"), switched only at the start of a bar, never mid-phrase. The strongest wins: celebration, then tense, then busy, then calm.
  - **Calm:** the theme as AU1 built it.
  - **Busy:** 25 or more crew online; back to calm only below 20 (no flicker). A soft kick on beats 1 and 3, the hi-hat on every half-beat, a second arpeggio note between.
  - **Tense** (Nav's pick, prompt 265): while the landing burn screen is open, in the burn's last 10 minutes even if it isn't, and in the signal's last minute. Am Am F E, a bass pulsing on every half-beat, a faster arpeggio, no melody, the low-pass opened to 4 kHz.
  - **Celebration:** when the arrival screen shows (after the landing result). The theme in C major (C F G C) with its own tune, kick, snare and hi-hat; once through (8 bars, about 23 seconds), then back to the mood before, even if the screen stays open. A celebration that can't start within 20 seconds (muted, tab hidden, the idle pause) is dropped.
- **Unchanged:** the idle pause still fades the music out; the Music slider and mute cover everything; no kick drum with reduce motion (decision 75).
- **Where:** store.ts `cues()` (online count, the signal's last minute, the burn's last 10 minutes, every tick), BurnScreen (`setTense("burnScreen")`), ArrivalScreen (`celebrate()`). /kit#sound has Calm, Busy, Tense and Celebration buttons (the one playing is orange).
- **Checks:** check-sound.mjs (42: adds the four mood buttons, the celebration returning to calm, the 25/20 thresholds, tense beating busy, celebration beating tense) and check-sound-moments.mjs (13: tense on the burn screen, celebration at the arrival). Both now bring the headless page to the front: Edge reports it hidden when Windows is idle, and the music rightly stays off then.
- **Later, not now:** a theme variation for each leg.

## A3a: The Stats tab (added 2026-12-15, before the promotion push)

**Why (Nav, 15 Dec):** a stats page for sign-ups, play time and the rest. Nav is about to promote on TikTok, Instagram and Reddit, and needs to see which of them brings players who stay. The /admin Players card (G1) has some counts; this is a full tab. **Counts and charts only, never a list of individual players.**

**The Stats tab:**
1. **Players:** new guests and new accounts per day, guests who sign in (%), sign-ups by nudge (G1) and by source (below).
2. **Activity:** players today, this week and this month; taps and km per day; the busiest hours (UTC and UK time).
3. **Play time** (new data, decision 63): the Probe keeps one total per player per day of **active minutes**, which are minutes with the tab visible and an action in the last 2 minutes. The tab shows the average and median per player per day, and the total.
4. **Retention:** of the players who started on a day, how many came back on day 1, day 7 and day 30, as a small table per week.
5. **Sharing and growth:** shares, crew-link opens, new players from links, recruits and the K-factor (most of this is already counted, in S1/S2).
6. **Where players come from** (decision 64): source links like `onesmallclick.io/?from=tiktok` (and `/play?from=…`, `/c/<code>?from=…`). The source is saved on the device at its first visit (first touch). With no `from`, the referring site is used (reddit.com, t.co and so on). The tab shows, per source: new players, sign-ins, day-1 and day-7 retention, and taps. A list of Nav's source links (tiktok, instagram, reddit, x, youtube, discord) goes on the tab, ready to copy.
7. **Other numbers:** alerts and crew-email opt-ins, installed-app players, phone vs desktop (coarse, from the browser at first visit), and the top countries.
8. **Charts in-house** (SVG, no library), the last 30 days by default (7/30/90 to pick), plus a CSV export of the daily totals.
9. **Kept** (decision 65): the per-player daily minutes 90 days; the daily totals for good. The privacy page gets a line about play time and the source.
10. **Who sees it** (decision 66): owner and moderator.

### Decisions for A3a (recommendations in brackets)

63. **Play time:** *(active minutes: the tab visible and an action in the last 2 minutes; one total per player per day, from the Probe.)*
64. **Sources:** *(first touch, from `?from=`, else the referring site; the known list tiktok, instagram, reddit, x, youtube, discord, crew link, direct, other.)*
65. **What's kept:** *(per-player daily minutes 90 days; daily totals for good; nothing per player shown on the tab.)*
66. **Who sees it:** *(owner and moderator.)*

**Nav (prompt 233): go with the recommendations for 63-66.**

### A3a as built (prompt 233; LIVE prompt 234, version ebfa0e6f, tag `a3a-live`, migration 0027 applied; privacy paragraph approved by Nav)

- **Migration 0027** (`migrations/0027_stats.sql`): `daily_km.active_ms`; `hourly_activity` (taps and active time per UTC hour, crew-wide); `device_sources` (first touch per browser: source, the referring site's host, phone/tablet/desktop, installed app); `stats_daily` (each day's totals, kept for good).
- **Play time** (`worker/probe.ts` `noteActive`): each THRUST batch, buy, prestige or caught comet keeps the next 2 minutes active; the windows are joined (never counted twice) and ride along with the km in the D1 queue. Starts counting from this deploy.
- **Sources** (`src/game/source.ts`, and the landing page's head script in `scripts/landing.mjs`): saved in the browser at the first visit (`?from=`, else a crew link, else the referring site, else direct) and sent with `/api/session` until stored (`worker/stats.ts` `noteSource`). Browsers from before this deploy show as "unknown". Rules in `shared/stats.ts`.
- **The tab** (`src/pages/admin/StatsTab.tsx`, `GET /api/admin/stats?range=7|30|90`, `GET /api/admin/stats-csv`): Players, Activity (with the busiest hours in UK time or UTC), Play time, Retention by week (day 1, 7, 30), Sharing and growth, Where players come from (with the copyable source links), Other numbers. "A player" in retention and sources is a browser (it keeps its id when it signs in).
- **Kept:** the 00:05 UTC cron writes yesterday's totals to `stats_daily` and sets per-device active time older than 90 days back to 0; the hourly totals are kept 120 days. The launch wipe clears `daily_km` as before, so retention and play time start again at launch; `stats_daily` keeps the beta's totals.
- **Privacy page:** a new paragraph under "Playing as a guest" (play time, where you came from, device type, the installed app) and the date moves to 15 December 2026. **Nav to approve the wording before the deploy.**
- **Checks:** `scripts/check-stats.mjs` (31 pass, local); check-g2, check-h3, check-fairplay and check-ads still pass.
- **Deploy:** backup, migration 0027 `--remote`, then `npm run deploy` (when Nav says deploy).

## S3: Crew rewards: a bonus for bringing a crewmate (added 2026-12-15, after 2c)

**Why (Nav, 15 Dec):** a mission where sharing your link and a successful sign-up gives a bonus. The pieces exist: crew links (S1), recruits (S2: a new device through your link that makes 50 taps or a Ping), Crew Recruiter badges I–III and the Bring your crew card (G2). What's missing is a reward worth chasing, and one that alt accounts can't farm.

**The design:**
1. **A rewarded recruit** (decision 67) is a recruit (S2) who also **signs in** and **plays on two different UTC days within 14 days** of arriving. A recruit from the recruiter's own network doesn't count: it raises a flag for Nav instead.
2. **Both sides get something** (decision 68):
   - the recruiter: a credits bonus, scaled to their own progress, so it always matters (e.g. an hour of their best credits rate);
   - the new player: a starter boost when they first sign in through a link (free credits or a first upgrade level).
3. **Milestone rewards you can't get any other way** (decision 69): 3 rewarded recruits unlocks an exclusive "Crew Leader" THRUST trail; 10 unlocks a probe paint; 25 unlocks a sky. These use 2c's cosmetics, so S3 comes after 2c.
4. **Never paid in shared probe distance** (decision 70), so fair play holds. At most 5 rewarded recruits a week per player.
5. **Shown as a mission:** "Bring a crewmate: 1 of 3" with the next reward, on the Bring your crew card and the profile. Plus an inbox message (A2b) when a recruit qualifies (decision 71).
6. **Checks:** a check script covering the rules, the network rule, the caps and the rewards. The flags tab shows any recruit that fails the network rule.

**S3 status (built 2026-12-15, prompts 253-254; migration 0029; NOT deployed).** Decisions 67-71 confirmed by Nav as recommended (prompt 254), with the names and the hour of auto-thrust.
- **Deciding a recruit** (`worker/crewRewards.ts` `crewRewardsTick`, the hourly cron): an S2 recruit whose device is signed in, with play (taps or km in `daily_km`) on 2 UTC days from its arrival to 14 days after. Then: **same network** (`player_nets`: both played from one network on one day) → `reward = 'same-network'` and a "Crew reward from the same network" flag; **5 rewarded in the last 7 days** → `'over-week'`; else `'rewarded'`. Each recruit is decided once (`reward IS NULL`).
- **The recruiter's gift:** an inbox message (A2b's messages, admin "crew rewards") with credits = an hour of their auto-thrust from their upgrades (`recruiterCredits`, at least 3,000). Collected like any gift.
- **The welcome boost:** 2,000 credits, an inbox gift, when a device that came through a link signs in to a new account (made after the arrival, not the recruiter's), once per account (`welcomeRecruit`, from `worker/auth.ts`).
- **Milestones:** at 3, 10 and 25 rewarded, the Crew Leader trail, the Mission Control paint and the Signal Orange sky go into `cosmetics_extra` (2c) with a message. Locked in the picker as "BRING 3 CREW" and so on.
  - **Crew Leader trail:** `public/sprites/trails/crew-leader.png` (28 × 13, drawn by Claude in the medal golds) and gold trail dots.
  - **Mission Control paint:** palette blues and white (#1b2a55, #3c5a8e, #7fb0e6, #c9d4ee, #eef3ff) through 2c part 2's recolour.
  - **Signal Orange sky:** night at the top, warming through plum to orange at the horizon (`--sky-signal-*`: kf-141436, kf-2a1420, kf-3a1e10, kf-5a2c12 and their light values).
- **Networks** (`player_nets`, migration 0029): the caps' per-day keyed hash, noted at /api/session and at a crew-link arrival only for players with a recruit still being decided (a recruit device, or a recruiter), kept 21 days (daily prune), gone with a deleted account and the launch wipe.
- **Shown:** "Bring a crewmate · 1 of 3 · next: Crew Leader trail" and the rule on the Bring your crew card and the profile (under Cosmetics); a line in How to play; /admin's player page counts rewarded, same network and over the weekly 5.
- **Privacy page** (needs Nav's OK): a Sharing paragraph on the 21-day network codes for crew rewards, and the flag in the flags list.
- **Wording** in `content/crew-rewards.json` (`approved` null until Nav OKs it): the three inbox messages, the mission line, the rule, the How to play line, and the three blurbs in `shared/cosmetics.ts` `BLURBS`.
- **Test controls (local):** `POST /api/admin/crew-rewards-now` (the hourly decision now), `POST /api/admin/crew-age {device, days}` (local only: moves a recruit's arrival and play days back).
- **Checked locally:** `node scripts/check-crew-rewards.mjs` ALL PASS (22: the welcome boost once, one day isn't enough, two days rewarded with the gift collected, the 3rd unlocks the Crew Leader trail and it can be worn, the crew card and profile counts, no double pay, a guest gets nothing, same network flagged and unpaid, the 6th in a week not rewarded, the 10th unlocks the paint); check-cosmetics, check-recruits and check-visibility (now with the Signal Orange sky) ALL PASS; tsc and the build clean. The hourly decision first flushes the Probe's queued numbers to D1 (`flushNow`), so today's play counts.
- **LIVE (prompt 255, version d9aa1911, tag `s3-live`):** backup pre-s3 uploaded, migration 0029 `--remote`, `npm run deploy`; the terms page's date moved to 15 December (its crew rules now list the crew-network flag). Wording approved with "deploy".

### Decisions for S3 (recommendations in brackets)

67. **A rewarded recruit:** *(an S2 recruit who signs in and plays on 2 different UTC days within 14 days; not from the recruiter's network.)*
68. **The rewards:** *(the recruiter: credits worth about an hour of their best rate; the new player: a starter boost at first sign-in through a link.)*
69. **The milestones:** *(3: a Crew Leader trail; 10: a probe paint; 25: a sky. All exclusive.)*
70. **Limits:** *(no shared probe km; at most 5 rewarded recruits a week per player.)*
71. **How it's shown:** *(a mission line on the crew card and profile, and an inbox message when a recruit qualifies.)*

## F: Fair play: fresh engines, a fairer share of the probe, and two new flags (added 2026-12-09, before launch)

**Why (Nav, 9 Dec):** on 8 Dec one new player (radar_egret, a friend of Nav's, probably running a clicking macro) tapped 29,397 times in an evening and moved the probe 2.04 million km. That's 98% of everything the crew moved that day, when a normal day is about 200,000 km. He averaged about 2 taps a second, well under the 15-a-second cap, so the autoclicker flag never fired. Nav doesn't want to ban anyone or spoil people's fun ("I did the same in Cookie Clicker"), but the game is shared: one person can rush the trip, top the boards for good, and, through the self-balancing thrust, make everyone else's taps count for less. **Rate limits and timeouts aren't the answer**: they hit real fast tappers and a macro just slows down. Instead, how much one person moves the *shared* probe in a day tapers off, while tapping stays as fun as ever.

**The design (F1):**
1. **Fresh engines each day.** Each player (the account when signed in, else the device) gets a daily allowance of full-value taps on the shared probe. Past it, each tap still moves the probe, but for less: half, then a quarter, then a floor that never reaches zero (decisions 53–54). It resets at 00:00 UTC.
2. **Only the shared side tapers** (decision 55): the probe's distance, today's leaderboard km and the countries board. Credits, "You've clicked", the click badges and the arcade THRUST effects stay at full value, so mashing (or a macro) is still fun for the person doing it.
3. **Honest on screen.** A small engine-heat line near THRUST once the allowance is passed: e.g. "Engines running hot: your taps count half until 00:00 your time" (copy in `content/` for Nav to approve). How to play explains it in one short paragraph. No hidden penalties (the same rule as moderation: no shadow anything).
4. **The self-balancing thrust uses the tapered numbers,** so a heavy tapper no longer dilutes everyone else's taps.
5. **Auto-thrust is worth buying** (decision 56): re-tune its effect with `npm run sim` so a well-upgraded auto-thrust is the game's own, better answer to a macro.
6. **Two new flags** for the /admin Flags queue (decision 57), flags only, nothing automatic. **Built in F1b (prompts 209-210):** the browser sends a rhythm summary per tap batch (gaps, mean, spread, pauses), never every timing; thresholds in `shared/flags.ts`.
   - **Very high taps today:** over 10,000 credited taps in a UTC day.
   - **Machine-steady rhythm:** a long run of taps at near-perfect intervals, which hands can't keep up. The client sends tap timings with its batches; the Probe checks how much they vary. It can be faked, so it's a prompt to look, never a verdict.
7. **Guests count from their first tap** (decision 58; **built in F1b**: the guest's name comes from its device id until the row is written, crew number 0 until then; sign-in writes the row too, without a network count, since the account is counted): opening the page doesn't make a new player. A device row (and a count toward the "many new players on one network" flag) only starts with the first THRUST, Ping or vote. On 8 Dec, 12 of 13 "new players" on one network were page reloads from one person whose browser didn't keep the cookie.
8. **Check scripts:** `scripts/check-fairplay.mjs` (the allowance, each tier, the reset, credits untouched, the balance, both flags, guests on first tap), plus a fresh `npm run sim` table in this section for 10, 100 and 1,000 players with and without a macro player.

**Order:** F1 next (before H3), so the rules are fair from day one of the real launch. It needs no wipe; the launch wipe resets everything anyway.

**Split (Nav, prompt 206):** **F1a** the daily taper (points 1–5, 8) now; **F1b** the two flags (point 6) and guests from their first tap (point 7) after it, each deployed on its own.

**F1a as built (14 Dec, prompts 205-206; LIVE 14 Dec, prompt 207, version 24ad85c1, tag `f1a-live`; wording approved by Nav):**
- `shared/fairplay.ts`: `FULL_TAPS_PER_DAY` 3,000, `TAPER` (then 3,000 at half, 6,000 at a quarter, then a tenth for good), `tapWorth`, `sharedTaps` (a batch across a step splits), `tapsToNextStep`. Counted on the existing per-player credited taps today (the account when signed in, else the device), which reload at 00:00 UTC.
- `worker/probe.ts`: a tap batch's km go in full to credits and prestige (`earn`), and its tapered share (`crewKm`) to today's km (so `daily_km.km`: today's board, the countries board, the profile's total), the crew goal, the probe, the hour's pace (so the self-balancing thrust) and the landing-burn bar. "You've clicked", the click badges and THRUST's effects count every tap. No migration.
- `src/game/store.ts`: the optimistic probe and today's km use the same taper. `src/components/EngineHeat.tsx`: the honest line (on a phone a one-line strip at the top of the dock plus the full line after it; on desktop under "Click or press space"), and a toast at each step down (not on load). Wording in `content/fairplay.json` (approved by Nav 2026-12-14, prompt 207); How to play has a fifth step, "Fresh engines every day".
- Test control `POST /api/admin/taps-today { n }` (the admin's own count, in memory). `scripts/check-fairplay.mjs` (local, 21 checks, all pass). `npm run sim` prints the fair-play table:

| Players a day | No macro: days | Macro, no taper: days · share · worth | Macro + taper: days · share · worth |
|---|---|---|---|
| 3 | 98.2 | 50.7 · 70% · 88% | 61.8 · 57% · 93% |
| 10 | 48.6 | 36.7 · 46% · 85% | 40.8 · 31% · 92% |
| 35 | 27.4 | 24.8 · 26% · 87% | 26.0 · 14% · 94% |
| 100 | 20.4 | 19.8 · 15% · 89% | 20.1 · 6% · 95% |
| 1,000 | 16.2 | 16.2 · 3% · 97% | 16.2 · 1% · 99% |

  Share = the macro player's part of the crew's push; worth = what a typical player's tap moves the probe, against the same crew with no macro. What's left of the macro's share is mostly auto-thrust bought with full credits (decision 55 keeps credits full); the F1b flags are the answer to the extreme cases.

### Decisions for F (added 2026-12-09; recommendations in brackets)

53. **Decided (Nav, prompt 206): 3,000 taps** (the sim's keen player makes ~4,800 a day; 1,000 caught typical players too). **The daily allowance of full-value taps:** *(set from `npm run sim`; the starting point is about 2,000 taps, roughly what a keen human does in a long session. Count it in taps, so upgrades don't change it.)*
54. **Decided (prompt 206): half for 3,000, a quarter for 6,000, then a tenth.** **The falloff after it:** *(half for the next 2,000, a quarter for the 4,000 after that, then a tenth; never zero; resets 00:00 UTC.)*
55. **Decided (prompt 206): as recommended, plus the crew goal and the landing-burn bar.** **What tapers:** *(only the shared side: the probe, today's leaderboard km and the countries board. Credits, "You've clicked", click badges and effects stay full.)*
56. **Decided (prompt 206): no re-tune**: a keen player's auto-thrust (~400,000 km a day by day 14) already matches a full allowance. **Auto-thrust:** *(re-tune with the sim so a well-upgraded auto-thrust brings about what a casual macro's daily allowance would; no change to its price.)*
57. **The two new flags:** *(very high taps: over 10,000 credited taps in a UTC day; steady rhythm: 300 taps in a row whose intervals vary by under about 3%. Flags only.)*
58. **Guests count from their first tap:** *(page loads alone don't create a device or count toward the network flag; the first THRUST, Ping or vote does.)*

## Launch moved to the end of January 2027 (Nav, 9 Dec)

Nav moved launch from 15 December 2026 to **the end of January 2027: Saturday 30 January 2027** (date picked by Nav, 14 Dec, prompt 204; `endsAt` 2027-01-30T00:00Z, LIVE version 5a4142c3), to spend the time promoting (TikTok and Instagram trailers, Reddit, sharing the link). What changes:
- **The words in the game:** `content/beta.json` (`endsAt`, `launchLabel`, `launchShort`, the banner text and "Sign in before 15 Dec"), the landing page's early-access line (`content/landing.json`), How to play, and anywhere else "15 Dec" appears. The Early Beta badge keeps going to everyone who signs in before the new date.
- **The beta probe arrives at Mars first.** The current (beta) Mars leg reaches Mars around mid-January, before launch. That's a full dress rehearsal: the landing burn, the arrival, the medals, the branch vote and the next leg, with real players watching. Worth getting the PixelLab art and 2c's Mars cosmetics wired in before then.
- **More fits before launch:** F, H3, G2 (sharing, which matters for promotion), the art and 2c, and 8d-2 (try the crew emails on the beta's landing burn and arrival).
- **The launch wipe** (B2) still runs on the new launch day.

## O1: onesmallclick@gmail.com and a full backup (added 2026-12-06, before A2c)

**Why (Nav, 6 Dec):** Nav made a Google account for the game, **onesmallclick@gmail.com**, and wants it to be the main home for everything: every email (feedback, complaints, privacy, the crew's replies), the Drive backups, and the accounts behind the game. Mail still reaches naveessharma@gmail.com as a forwarded copy. He wants a full backup made now, into the new account. The same day he made the social accounts, which go on the landing page (L) as clickable links.

**Done already (6 Dec, Claude in the hub chat):** the existing Drive folder OneSmallClick (sprites, design files, the encrypted backups so far) is shared with onesmallclick@gmail.com as an editor, so the new account can see everything now.

**Nav's steps (dashboards; about 30 minutes):**
1. **Cloudflare › Email Routing (onesmallclick.io):** add onesmallclick@gmail.com as a destination address and verify it. Point privacy@ at it. Add support@onesmallclick.io (feedback, complaints, account help) and a catch-all, both to onesmallclick@gmail.com (decision 50).
2. **Gmail (onesmallclick@gmail.com) › Settings › Forwarding:** forward a copy to naveessharma@gmail.com and keep Gmail's copy in the inbox. Add a filter so mail to privacy@ and support@ is never sent to Spam.
3. **Cloudflare › Manage account › Members:** invite onesmallclick@gmail.com as Super Administrator, and set notifications (billing, Workers alerts) to go there.
4. **Google Cloud (the sign-in app):** IAM › add onesmallclick@gmail.com as Owner. Then on the OAuth consent screen, set the user support email and the developer contact to it.
5. **Search Console:** Settings › Users and permissions › add onesmallclick@gmail.com as Owner. **AdSense:** Account › Access and authorisation › invite it as Administrator. Payments stay on Nav's account.
6. **Drive (in onesmallclick@gmail.com):** make a folder "OneSmallClick backups" in its own My Drive. Every backup from now on goes there (owned by the new account). The shared old folder stays as history.
7. **Password manager:** BACKUP_PASSPHRASE (from .dev.vars), saved under the new account.

**Claude Code's part (the O1 prompt in the hub):**
- **A full backup now** into `../onesmallclick-backups/full-2026-12-06/`, for Nav to upload to the new account's Drive:
  - an encrypted D1 export (`npm run backup -- full`);
  - the newest game save states and the newest daily player file from R2, encrypted with the same passphrase (they hold player data);
  - a `git bundle --all` of the repo, which is the whole history in one file;
  - a zip of `design/` and `public/sprites/`, the art masters;
  - a `README.txt` saying what each file is and how to restore it (pointing at docs/runbook.md), plus the names (not values) of every secret and where each is set.
- **From now on backups go to the new account's Drive.** Update CLAUDE.md, docs/plan.md "Backups and retention", docs/runbook.md and the comment in `scripts/backup-d1.mjs`.
- **Contact addresses:** the contact page lists support@onesmallclick.io (feedback, complaints, account help) and privacy@onesmallclick.io (data requests); privacy and terms keep privacy@. Both route to onesmallclick@gmail.com. The data controller stays websitesbynavee.co.uk.
- **Email alerts for new feedback and appeals (decision 51):** one digest email a day to onesmallclick@gmail.com when "Report a bug or idea" or an appeal has anything new. It's sent from the existing sender, with no player emails in it, only a count and a link to /admin.
- **/admin access (decision 52):** add onesmallclick@gmail.com to `ADMIN_EMAILS` alongside Nav's own (Nav sets the secret).
- **The socials:** `content/community.json` gets every link (below). The game's footer, the profile and How to play show them as text links next to Discord. The landing page (L) shows them all as clickable links.

**O1 status (built 2026-12-06, prompt 171; LIVE 2026-12-06, prompt 172, version 3de88a47, tag `o1-live`):** full backup made and checked (`full-2026-12-06`); contact page lists support@ and privacy@; `worker/digest.ts` (daily digest at 00:05 UTC, only when something is new in the last 24 hours, counts and a /admin link; owner test route `POST /api/admin/digest-test`; recipient is the `DIGEST_TO` var; check: `scripts/check-digest.mjs`, 11 pass); the six social links in `content/community.json` `links`, text links in the game footer, profile and How to play; backup docs updated. Nav uploaded the full and pre-o1 backups and set `ADMIN_EMAILS`. **Still to check:** the first real digest, the social links on a phone, /admin sign-in as the new account.

**The social links (Nav, 6 Dec):**
- Discord: https://discord.gg/jefrF7tdjV (opens #welcome, from prompt 382; the first one, JPEree2vZF, opens #mission-log and stays valid)
- X: https://x.com/Onesmallclickio (@Onesmallclickio)
- TikTok: https://www.tiktok.com/@onesmallclick
- Reddit: https://www.reddit.com/r/OneSmallClick/
- YouTube: https://www.youtube.com/@Onesmallclick
- Instagram: https://www.instagram.com/onesmallclick/

### Decisions for O1 (added 2026-12-06; recommendations in brackets)

50. **The addresses:** *(support@onesmallclick.io for feedback, complaints and account help; privacy@onesmallclick.io for data requests; a catch-all for anything else. All go to onesmallclick@gmail.com, which forwards a copy to naveessharma@gmail.com.)*
51. **Feedback and appeal alerts:** *(one digest a day, only when there's something new: a count and a link to /admin, no player details.)*
52. **Who can use /admin:** *(both onesmallclick@gmail.com and Nav's own Google account.)*

## L: The landing page (added 2026-12-06, before H1)

**Why:** Nav, 6 Dec: "When you open the game, there is absolutely no way to tell what this game is about." Today / opens straight into the game: no sentence says what it is, so people who arrive from a shared link or a search have to guess. Launch on 15 Dec brings the most strangers, and AdSense's reviewers look for real text on the home page too.

**The idea** (Nav liked PixelLab's home page: one full-screen pixel scene, a name, one line, one button, a line of social proof):
- **/ becomes a landing page**, a plain HTML page built at deploy time like How to play (fast, readable by search engines and AdSense), with a small script for the live numbers.
- **The game moves to /play.** /log, /ranks, /map, /profile and the rest keep their addresses.
- **The look is home v3's** (group 3's rules: solid panels, 13px and up, normal-sentence labels), so the two match once H ships. Design group 4 in `design/OneSmallClick.dc.html` (4a phone, 4b desktop, each in dark and light; 4c the guest line on /play; and its notes card), added 2026-12-06. Its example numbers (crew today, km to Mars, the countries rows) are mock data.

**The page, top to bottom:**
1. A slim header: the name, a Play button and the theme toggle.
2. **The hero, the first screen:** a pixel space scene made from the sprites we already have (Earth on the left, Mars on the right, OSC-1 between them with its blue trail, the star layers and the nebula), with the name, the line "The whole world flies one probe to Mars, one small click at a time.", **Start pushing** (styled like THRUST, to /play), **Join the Discord**, and a live line with real numbers only (crew today, distance to go, the arrival estimate; hidden if it can't load). Until launch, the Early Beta line. On a phone, Start pushing is above the fold at 390 × 844.
3. How it works in three steps: tap THRUST; Ping once a day or it drops into safe mode; vote on the route.
4. Your own game: credits, upgrades, the fleet, and it keeps pushing while you're away.
5. The Grand Tour: Mars is only the first stop.
6. The countries board ("push for your country").
7. Real NASA photos and facts at every milestone.
8. A short FAQ (free? account? what if nobody pings? is the probe real? OSC-1 is made up; the distances, route and facts are real).
9. A last Start pushing, then the footer: social links (text buttons, no brand logos), How to play, Privacy, Terms, Contact.
- At most one ad slot, low on the page, at least 150px from either Start pushing button (9b turns it on).

**Also in L:** on /play, a one-line explainer for guests on their first visits ("You're one of 1,204 crew pushing OSC-1 to Mars. Tap THRUST to help."), in the current home's layout now and in H1's later.

**What moves with the game:** the installed app's `start_url` and `scope` (manifest), the service worker, alert links (`/api/notice`), crew links (`/c/<code>` lands on /play with the invite banner), Discord bot links, share texts and previews, the sign-in return address, the tab bar's Home tab, and every internal link to /. Installed apps keep working: an app opened at / goes to /play.

**Split:** one phase, **L1**, unless the explanation shows it's big (then L1 the landing page, L2 the move to /play).

**L1 as built (6 Dec, prompts 178-179; decisions 47–49 as recommended, Nav OK'd):**
- `scripts/landing.mjs` builds `public/landing.html` (git-ignored) from `content/landing.json`; styles in `src/content/landing.css` (bundled into /content.css). `approved: null` keeps it noindex until Nav approves the words (then set the date, like the other content files).
- `worker/landing.ts`: `/` serves the landing (no-cache, Vary: Cookie) or 302s to /play for anyone with a signed device cookie; `/?about` always shows it; `?feedback`, `?crew`, `?ads`, `?crash` go to /play with the query; `/landing` 301s to /. `GET /api/landing` = the Probe's `landingStats()` (destination, probe tag, km to go, arrival estimate; null in orbit or paused) + crew today (distinct players with km today in D1) + the top 5 countries (boards.ts `topRows`), cached 60 s in the edge cache; 503 and a hidden line if it fails.
- The game: App routes /play (and / as a fallback; main.tsx rewrites / to /play), crew links tidy to /play, the tab bar and header link /play, sign-out and delete go to /play, the manifest's start_url is /play (id unchanged, so installed apps stay the same app), sw.js and push alerts open /play, crew emails and Discord embeds link SITE_URL/play, the content pages' buttons and "Play" link /play.
- The guest line (4c): `src/components/GuestLine.tsx`, on the Mission tab for guests, on their first 3 days (UTC) in this browser, never again once closed; its number is crew today from /api/landing, left out if it can't load. "About" (to /?about) is in the phone header; on desktop the header is full, so it's in the footer ("About OneSmallClick").
- The ad slot (9b) is marked in the page between Real space and Questions; nothing shows yet.

### Decisions for L (added 2026-12-06; recommendations in brackets)

46. ~~**Where L goes**~~ **Decided (Nav, 6 Dec): a landing page at /, the game at /play, in home v3's style; before H1.**
47. **Returning players:** *(anyone with a device cookie that has played goes straight from / to /play with a server redirect, so there's no flash; the Play page's header links back to the landing as "About"; `/?about` always shows the landing.)*
48. **The live numbers:** *(a small public endpoint, cached for 60 seconds at the edge: crew today, distance to go and the arrival estimate, real only; if it fails the line is hidden, never filled with made-up numbers.)*
49. **The words and links:** *(the copy goes in `content/landing.json` for Nav to approve, like the nudges; the social links in `content/community.json`, and only the ones Nav has filled in show: Discord, X, TikTok, Reddit, Instagram, YouTube.)* All six exist; O1 put them in `content/community.json` `links`, so L uses that list. **Update (Nav, 6 Dec): all six accounts exist (links in "O1"); every one shows on the landing page as a clickable link that opens the account in a new tab.**

## H: Home v3, a readability pass with ideas from Cookie Clicker (added 2026-11-26)

**Why:** Nav found the game home clunky and hard to read on both phone and desktop (26 Nov). Looking at the live home at 390 and 1440:
- most labels are 11px letter-spaced capitals, and in light mode they sit on top of the cloud texture;
- on a phone THRUST is about two screens down, below the arrival estimate, the medal line, the flight view and the signal;
- the upgrades are one small line of text;
- desktop is a scatter of floating cards of different heights.

Nav looked at Cookie Clicker for ideas ("don't copy it like for like").

**The design:** group 3 in `design/OneSmallClick.dc.html`: **3a** (phone), **3b** (desktop 1440) and the "What changed and why" card. Groups 1 and 2 are unchanged. 1a/1b stay the reference for everything 3a/3b don't show: the states, the burn, safe mode and the idle pause. The new sprites are in `design/sprites/v3/`. They're drawn in code for now (PixelLab later) and every colour is in docs/tokens.css.

**The rules (from the design's notes card):**
1. **Text sits on solid panels**, never straight on the sky. The game home in light mode drops the cloud layer for a plain warm background (stars are already hidden in light).
2. **Bigger, plainer text:** nothing under 13px, mostly 15–16px. No tiny letter-spaced capitals; labels are normal sentences. Numbers in VT323 at 20px or more. (The flight view's own small labels keep their size; they're part of the picture.)
3. **One big number:** "Distance to Mars" (the leg's destination), VT323 46px on a phone and 48px on desktop, with crew speed and the arrival date under it. The KM | MI toggle goes next to it.
4. **THRUST above the fold on a phone:** header, ticker, the big number, the flight view, then THRUST (196px), all within 390 × 844 above the dock. The "+km" pops up **where you tapped**, with a few sparks (keyboard: the middle). Reduced motion: no float, no sparks.
5. **The shop is always there.** On a phone, a dock above the tab bar has the per-tap and auto lines plus credits on top, then the 5 upgrades as chips: sprite, short price, owned count, lit when you can afford one. Tapping a chip buys one. On desktop, a full Shop column (icon, name, effect, price, owned count in 40px numbers; lit with a blue edge when affordable). The full upgrades sheet (prestige, patches) stays and opens from the credits.
6. **Your fleet** (desktop only): a row per upgrade, each with a dark strip where one sprite per owned upgrade bobs along (up to 14, then "+N more"), and the total it adds. "None yet" when you own none.
7. **Mission news ticker:** one line under the header that changes every 6 seconds. It must use **real** events only (the mission log, milestones, pings saved, new records, the leg's facts). The lines in the design are examples, not data. This is Q4's "live crew ticker" brought forward: build it once.
8. **Lucky comet** (the golden cookie idea): now and then a gold comet crosses the flight view. Catch it for 30 seconds of double **tap** power (not auto). Server rules: decision 43.

**Where every live part goes** (3a/3b show the main ones; the rest keep their current behaviour in the new slots):

| Live now | Phone (3a) | Desktop (3b) |
|---|---|---|
| Early-access banner, invite banner, maintenance banner, sign-in nudges | above the ticker | above the ticker, full width |
| Big number, crew speed, arrival date, KM / MI | the hero, under the ticker | the Mission column, top |
| Flight view (all states: final seconds, safe mode, idle pause, burn) | under the hero | the middle column, top (640 wide) |
| THRUST, "+km per tap", "auto" | under the flight view; per-tap and auto move into the dock | Mission column, under the big number |
| Medal pace line, arrival estimate | scroll, with the signal | Mission column, "We arrive at this pace on" |
| Signal and Ping, safe mode | scroll, first panel | Mission column |
| You've clicked | scroll | Mission column |
| Crew goal (Q1a) | scroll, after You've clicked | Mission column, after You've clicked |
| Upgrades | dock (+ the Shop panel in the scroll) | Shop column |
| Vote, branch vote, burn card | scroll ("Crew vote") | right column, under the Shop |
| Destination file (fact card, share) | scroll, in place of "Mars fact of the day" | right column, bottom |
| Alerts card, share nudge | scroll, after the Destination file | right column, after the Destination file |
| Ads | 320 × 50 at the end of the scroll | 728 × 90 centred under the columns, at least 150px from THRUST |
| Report a bug, Discord, footer links | the end of the scroll | under the ad |

**Widths:** 3b's three columns (340 + 640 + 380) from 1440 up. Above 1440 the layout is centred with a maximum width; the 1440p/2560 question is parked (Nav, 26 Nov). From 1024 to 1439: two columns (Mission + middle), with the Shop and crew panels in a row under them. Under 1024: the phone layout.

**H1 as built (6 Dec, prompts 181-182; LIVE 6 Dec, prompt 183, version dc0c4565, tag `h1-live`):**
- `src/pages/GamePage.tsx`/`.css`: phone = header, banners, `HomeHero` (GameCards.tsx: "Distance to <stop>" 46px, crew speed, arrive date, KM | MI), the flight view (`foot={false}`: its old Travelled row is gone), THRUST (`size="home"`, 196/168px), a per tap · auto · credits panel with the Upgrades button (H2's dock goes there), then signal, ask-to-Ping, the arrival card, You've clicked, crew goal, vote, Destination file, crew emails, alerts, ad. Desktop = `.home__grid`: from 1440 Mission 340 · middle 640 · crew 380; from 900 two columns with the crew panels under the middle column. Mission column: hero + THRUST (`homeLg`, 248/212px) + "Click or press space" + rates, then the arrival card, signal, clicks, goal. Middle: flight view + an Upgrades card (stand-in until H2's Your fleet). Right: vote, Destination file, crew emails, alerts.
- ThrustButton: the "+km" and 5 sparks start where the tap landed (keyboard: the middle).
- Readability pass on GameCards, ClickCounter, DestinationFile, Alerts, BranchVote, SafeMode, LandingBurn, BetaBanner, MaintenanceBanner and GameShell CSS: 9–12px → 13px, no letter-spaced capitals; the caps labels are sentences now. Full-screen moments (arrival, milestone, new probe, welcome back, upgrades sheet) are unchanged.
- Sky `plainLight` (GameShell): light mode on game pages is the plain warm `--sky-6` with no cloud layer.
- Accepted: the early-access banner (until 15 Dec) and the guest line (a guest's first 3 days) push THRUST under the fold at 390 × 844; without them it's above.
- Safe mode and the landing burn screen keep their layouts (text rules only).

**Split in three, each deployed on its own:**
- **H1: Layout and readability** (no data change): the panels, text sizes, light-mode background, the big number, THRUST's place, the tap-position "+km", and every live part in its new slot. Desktop columns, with the old upgrades sheet still in use.
- **H2: The shop dock, the Shop column and Your fleet** (no data change; the same upgrades and prices from `shared/upgrades.ts`, and the server still checks every buy).
  - **H2 as built (7 Dec, prompts 200-201; LIVE 7 Dec, prompt 202, version d1d7c7bc, tag `h2-live`):** `src/components/Shop.tsx`/`.css` (`ShopDock`, `ShopPanel`, `FleetPanel`), using the PixelLab sprites in `public/sprites/fleet/` at 1× (Nav, prompt 201). Phone: the dock replaces H1's rates panel under THRUST; fixed above the tab bar when the screen is 700px tall or more (Nav, prompt 201), otherwise in the page; THRUST's box tucks 14px up when docked so the button clears the dock at 390 × 844 (a guest's "Save progress" chip leaves a few pixels of the rim under it). Chips use `aria-disabled` (so a long-press still works on one you can't afford) and say "Not enough credits yet"; a long-press (500 ms) opens the sheet and doesn't buy; the toast moves up over a fixed dock (`html.has-dock`). A Shop panel also sits in the phone's scroll after You've clicked. Desktop: Shop at the top of the right column from 1440, after Your fleet on two columns; Your fleet fits as many ships as the strip's width allows (up to 14). `shortNum` (rounded down) in `src/game/format.ts`, checked by `scripts/check-shop.mjs`. The tab bar's Upgrades button and the sheet are unchanged.
- **H3: The news ticker and the lucky comet** (decisions 42–43; may need a migration for the ticker's events).
  - **H3 as built (14 Dec, prompts 213-215; no migration):** `GET /api/news` (`worker/news.ts`, cached at the edge 60 s; types and numbers in `shared/news.ts`) gives the last 24 hours' real events: mission log lines (not close saves), pings with under an hour left (from `pings`), today's crew km since the leg began and whether it's a record, countries whose first km ever was today, comets caught today. Names only for signed-in players in today's top 10 (the log now stores `account` on signal restored and `device` on probe woken; older lines stay anonymous). The app (`src/components/NewsTicker.tsx`) adds 3 of the leg's facts (a different 3 each day), writes the lines from `content/news.json` in the player's KM | MI, changes them every 6 s, slides long lines left in steps (reduced motion: no slide, cut with "…"), pauses on tap (WCAG 2.2.2) and while hidden, refreshes every 2 minutes. Desktop: under the banners, full width; **phone: the first thing under the dock** (Nav, prompt 215: under the header it put THRUST 31px under the dock). The lucky comet: `shared/comet.ts` has every number; the Probe counts each player's active tapping (gaps over 10 s don't count) and after a random 20-40 minutes sends `{t:"comet"}` to the tab that tapped; blocked in safe mode, the idle pause, orbit, the final 60 s, the burn, maintenance and holds. `{t:"catch"}` is checked (right id, by its `until` + 1 s) and gives 30 s of double tap km: credits and the crew's side both get it, the crew's side still through `sharedTaps`, auto-thrust not, the tap cap still counts taps; other tabs get `{t:"lucky"}`, as does a tab that connects mid-boost. In memory: a Probe restart loses a boost. `src/components/LuckyComet.tsx`: the design's gold 18×5 comet at 2× as a 48×44 button crossing in pixel steps (reduced motion: still in the middle), and the bar "Lucky comet · double thrust 23 s" under the flight view (over its foot on a phone). A miss gets a toast; a catch only the bar. Test controls: `POST /api/admin/comet-now` (every open tab of the admin's own player), `GET /api/admin/news` (uncached). `scripts/check-h3.mjs`.

### Decisions for H (added 2026-11-26; recommendations in brackets)

41. ~~**Where H goes**~~ **Decided (Nav, prompt 135): after A2b and A2c, then G2. A2 lands before launch on 15 Dec; H follows it.**
42. **Decided (Nav, 6 Dec, prompt 182: as recommended).** **The ticker's events:** *(from the mission log, milestones, pings saved in the final hour, new daily records, new countries joining and the leg's facts; no player names unless they're signed in and on the leaderboard; at most one line every 6 seconds; it pauses when the tab is hidden.)*
43. **Decided (Nav, 6 Dec, prompt 182: as recommended).** **The lucky comet:** *(the server decides when a comet appears for each player: at most one every 20–40 minutes of active play, none in safe mode, the idle pause, the final 60 seconds or the landing burn. A catch is checked on the server. It doubles tap power only for 30 seconds and still respects the tap cap. Not in the leaderboard's maths beyond the km it really adds.)*
44. **Decided (Nav, 6 Dec, prompt 182: as recommended).** **The phone's dock:** *(tap a chip to buy one; long-press or the credits open the full upgrades sheet. The chips show a short price: 2.1k, 12k, 1.4M.)*

## The Grand Tour: expansion phases (E1–E5, planned in E0 on 2026-11-20)

The plan is docs/expansion.md (prompt 43); the content drafts are content/campaign.json and content/facts/mars.json. Nav approved the E0 decisions on 2026-11-20 (prompt 44): docs/expansion.md, section 11. The Mars leg is the first players see, and its arrival is about 25–30 days after launch. So E4b's first half ships before launch, and E1, E2, E3 (Ceres and Vesta) and E4b's second half within the first 3 weeks after it (docs/expansion.md, section 12).

### E1: The campaign map (1m)

**E1 status (built 2026-11-24, prompts 67–68; deployed 2026-11-24, prompt 69, version f99de022):**
- **`/map`**, the fifth tab (Mission, Map, Upgrades, Log, Ranks) and a link in the wide header (the "map" icon traced from the design's buildIcons()). Phone: the vertical star chart, Earth at the bottom, opening centred on the probe, with the pixel scroll indicator down the right. Desktop: full width, drag to pan, the pixel bar along the bottom. Follows light and dark like the design (its colours through the theme tokens).
- **Each stop's state** (src/game/mapLayout.ts, the design's buildMap()/lay() read from content/campaign.json): visited (date, medal, tech), next stop, the open branch vote (live %, orange glow), the branches after the next stop ("vote on arrival"), future (dimmed), not taken (grey). The path is solid where flown, dashed ahead, dotted where not taken; the probe sits at its live spot on the leg with its ring and "Day N of ~30".
- **The stop card:** state and date, the probe (the new PixelLab sprites), the distance (the flown branch when there were two ways in), the medal line, your stamp if you pushed on that leg, the planet tech (unlocked at its medal, or a teaser with Gold), the fact (today's Destination file fact for the leg's destination, Mars's first fact otherwise, and one checked NASA fact for every other stop), a link to /destinations/mars, and on a voting stop the Vote button (the store's castVote).
- **Crew tech · N:** the planet tech every arrival has unlocked, at its medal.
- **Share the map:** the share kit with moment `map` ("We're 40% of the way to Jupiter. See the whole route the crew is flying:"; in orbit, "We're in orbit at {dest}. …"). Its link-preview line and the in-orbit wording approved by Nav (prompt 70).
- **Data:** `GET /api/tour` (worker/boards.ts): every arrived leg, oldest first, with whether you helped (mission_crew). The map keeps only this tour's legs (from the last time the probe left Earth), so an /admin reset doesn't leave old arrivals on it. No migration.
- **Art:** the nine new probes, Jupiter, Saturn and Europa now ship in `public/sprites/`; the other moons, the heliopause ring, the belts and the probe ring are drawn in code (src/game/mapArt.ts) until PixelLab makes them. **The 15 badge medals** now show on the profile (greyed until earned) and in the badge toast.
- **Facts:** one per stop in content/campaign.json (`fact`, with the NASA source and quote), approved in prompt 68 and checked 24 Nov; five reworded to what NASA says.
- **Checked locally:** 375/390 and 1440 wide in both themes; the flow in /admin (reset → arrive at Mars → vote Ceres on the map's card → close the vote → the Ceres Hopper on the Mars → Ceres leg, Mars visited with its Gold medal and tech); no horizontal scroll on phones; no console errors; `check-arrival.mjs` ALL PASS; `npm run build` clean.
- **Deployed (prompt 69):** live D1 backed up to `Documents\onesmallclick-backups\d1-onesmallclick-2026-11-24-pre-E1.sql`, `npm run deploy` → f99de022 (no migration). Live checks: /map, /api/tour, the probe, badge and planet sprites all 200; the live bundle matches the build. The live D1 still has one test arrival at Mars (mission 7, from the 8c check); the map ignores it because the probe was reset to Earth since.
- **Not done:** the 1080×1080 map share card (later, as planned); the heliopause's distance (no NASA page found); PixelLab sprites for the drawn moons (the next 10 generations).

**Goal:** the star chart of the whole tour, on phone and desktop, as the design's 1m.

**What gets built**
- `/map` (the "Map" tab in the bottom bar and the wide header): every stop from content/campaign.json, laid out as the design does. Phone: a vertical chart with a pixel scroll indicator. Desktop: full width, with a pixel scrollbar and drag to pan.
- Each stop's state:
  - visited (medal and date, and your stamp if you helped);
  - current (the probe's live position on the leg);
  - next vote (both branches teased);
  - future (dimmed);
  - not taken.
- Tapping a stop opens its card: name, distance, probe, planet tech (with Gold/Silver/Bronze), today's fact or the stop's fact, and a link to its destination page.
- The design file's two wrong distances and its loose facts are corrected to the sourced versions.

**Data changes:** none (the map reads content/campaign.json and the missions table from 8c).

**How you test it:** open `/map` at 375, 390 and 1440 in both themes, next to the design. In `/admin`, finish a leg and vote: the map moves the probe on, marks the branch not taken, and shows the medal.

**Main risks:** a long scrolling chart on small phones (keep it to CSS and pixel art, lazy-load the far stops' art). Whole-number scaling of every body (the todo's "Whole-number scaling" item).

### E2: Per-mission probes and upgrade names, and per-leg balance

**E2 status (built 2026-11-24, prompts 70–71; deployed 2026-11-24, prompt 72, version 659a6f51):**
- **Already done in 8c:** each leg's length scales coasting and the crew's top speed, and the crew balance is recalibrated at every launch (worker/probe.ts `nextCrewHalf`). E2 needed no balance change and no migration.
- **The current probe everywhere** OSC-1 was hard-coded: the header ("Probe OSC-2 · Mission day 4"), the flight view and its label, the arrival screen, welcome back, the postcard sign-off and the sign-in page (`src/components/ProbeArt.tsx`; the store's `view.probeId`, `probeName`, `probeTag`). The new probes are stills until PixelLab makes their engine strips; the flight view's code-drawn exhaust flame burns behind them.
- **The new probe reveal (1n)** (`src/components/NewProbeReveal.tsx`): once per new probe, to everyone (prompt 71; the browser remembers it in `osc.probeSeen`). "NEW MISSION · ASTEROID BELT", the probe flying in beside its destination, its name and pitch, "Your upgrades have new names" with all five ("Cold-gas jets are now Hop jets"), "Take the controls". OSC-1 never gets one; a probe that flies two legs (Ceres then Jupiter) shows it once. No motion with reduced motion.
- **Upgrade names per probe** in the Upgrades sheet, from content/campaign.json (effects and prices unchanged).
- **Moon legs** (under 10M km, `MOON_LEG_KM` in shared/campaign.ts): the probe's speed reads in km/h in the flight view and the home's stats (e.g. 105 km/h on Jupiter → Europa).
- **`npm run sim`** ends with the whole tour (Mars → Ceres → Jupiter → Europa → Saturn → Titan → Uranus → Miranda → Neptune → Pluto), recalibrated as the probe does it: 35 typical players fly every leg in 27–28 days, 10 players in 52–54, 200 players in about 18.
- **Checked locally:** in /admin, Earth → Mars → (vote) Ceres: the reveal once, then OSC-2 in the header, flight view and upgrades, no reveal on reload; Ceres → Jupiter: no reveal (same probe); Jupiter → (vote) Europa: the Europa Lander's reveal and 105 km/h, phone and 1440 wide; no console errors; `check-arrival.mjs` ALL PASS; `npm run build` clean.
- **Deployed (prompt 72):** live D1 backed up to `Documents\onesmallclick-backups\d1-onesmallclick-2026-11-24-pre-E2.sql`, `npm run deploy` → 659a6f51 (no migration). Live checks: pages and sprites 200, the live bundle matches the build and carries the reveal. The live probe is on the Mars leg (OSC-1), so nothing changes for players until the first branch vote; the reveal first shows when OSC-2 launches.
- **Still to come (PixelLab):** engine strips (5 frames) for each new probe, like OSC-1's thruster sheet.

**Goal:** each mission flies its own probe with renamed upgrades; each leg takes about 30 days whatever its length.

**What gets built**
- The probe for the current mission everywhere OSC-1 shows now (flight view, safe mode, the share card), from content/campaign.json.
- The new probe reveal (1n), once per mission: "OSC-3 Europa Lander… Your upgrades have new names".
- Upgrade names and flavour lines per probe. Effects and prices are unchanged (shared/upgrades.ts).
- **The leg's length** scales coasting and the crew's top speed, so any leg takes the same time for the same crowd; credits per tap don't change (docs/expansion.md, section 2). Moon legs show speed in km/h.
- **Per-leg recalibration** (if approved): each leg's `CREW_HALF_KM_S` scales with how hard the crew pushed on the previous leg, so a steady crew stays near 30 days as upgrades carry over (docs/expansion.md, section 3). `npm run sim` gains a whole-tour table.

**Data changes:** the Probe's mission row gets the stop, leg length and calibration. D1 `missions` gets the stop and branch.

**How you test it:** `npm run sim` shows each leg near 30 days for a steady crew. In `/admin`, jump to a moon leg: the flight view shows km/h and the right probe; the reveal shows once.

**Main risks:** a balance change to a live game. Ship it at a leg boundary, and keep the sim as the check.

### E3: A content pipeline for each new leg

**E3 status (built 2026-11-24, prompts 73–74; Ceres and Vesta content approved and DEPLOYED 2026-11-24, prompt 75, version 34f3aabd):**
- **One file per stop and kind:** `content/milestones/<stop>.json` (Mars's six moved here unchanged, plus a `halfway` flag), `content/facts/<stop>.json` (as before), and `content/detours/<stop>.json` (each leg's detours; Mars's ten moved here). `content/vote-options.json` keeps the faster and steady options every leg shares. "Hold steady and save fuel for Mars" now reads "…for the arrival". Each file has `approved` (a date, or null while it waits for Nav). `shared/content.ts` lists them, one import per file.
- **The game reads the current leg's files:** its milestones (the flight view's ticks and beacon, the moment "MILESTONE 3 OF 5", the log), the Halfway Crew badge on the leg's `halfway` milestone (no longer the fixed 240M km), its detours in the daily vote (a leg without detours gets a second steady option), the Destination file card, and the map card's first fact and "All 30 Ceres facts" link for any stop with facts. The milestone share's detail is `ceres-3` (Mars keeps `3`), and its text names the flying probe (`{probe}` in content/share.json). The postcard stamp shows only where a stamp exists (Mars).
- **Pages:** `scripts/build-pages.mjs` builds every leg's milestone pages ("MARS → CERES · MILESTONE 3 OF 5 · 93,200,000 KM FROM MARS", the leg's probe on the postcard) and every destination page. Files waiting for approval get a DRAFT line and `noindex`.
- **`npm run check-leg [stop] [--strict]`** (`scripts/check-leg.mjs`):
  - **Content must pass:**
    - Nav's approval on each file, and its line in shared/content.ts.
    - The leg length.
    - Planet tech, the map fact, and the probe with all five upgrade names and a pitch.
    - The next stop or branch vote.
    - 4–6 milestones in order, inside the leg, each with page text and sources, a unique slug, and one `halfway` within 2% of half the leg.
    - 30 facts with sources and quotes, none repeating a milestone fact.
    - At least 8 detours with unique ids, hours 1–4, matching label and result, and a source.
  - **Art is listed separately** and doesn't fail the leg unless `--strict`. That covers the probe still and its engine strip (`thruster-<probe>-sheet.png`), the stop's map art, the 16×16 stamp (`stamps/<stop>.png`), and the link previews.
  - **Postcard photos only warn** until E4b part 2.
  - With no stop given, it prints one line per leg.
- **Ceres and Vesta content, drafted for Nav's approval:** 30 facts each, 5 Ceres and 4 Vesta milestones, and 10 detours each. Every one was checked on 24 Nov against a NASA or JPL page, with the quote saved. Milestone distances use the same method as the leg lengths (gaps between average distances from the Sun):
  - 1 million km from Mars
  - 2 AU (71.2M km)
  - halfway
  - Vesta's orbit (125.1M km, Ceres leg only)
  - "in sight" at the distance of Dawn's approach pictures (Ceres 383,000 km, Vesta 1.21M km)
- **Checked locally** (headless Edge, phone width):
  - The Mars vote still draws Mars detours.
  - Mars → Ceres:
    - Ceres detours in the vote.
    - The Destination file card shows Ceres fact 1.
    - The flight view's ticks, with milestone 2 marked next once milestone 1 has passed.
    - Moment 1 shows "1 OF 5", the OSC-2 postcard, its fact-page link, and share text naming OSC-2 with detail `ceres-1`.
    - Moment 3 (halfway) awards Halfway Crew.
    - The log links `/milestones/ceres-halfway`.
    - The map cards for Ceres and Vesta show "All 30 … facts".
  - Content pages:
    - The Ceres and Vesta pages are 200, DRAFT and noindex.
    - The Mars pages are unchanged.
    - No sideways scroll.
  - Mars → Vesta: Vesta detours, and the halfway moment shows "2 OF 4".
  - No console errors.
  - `check-badges`, `check-arrival` and `check-recruits` ALL PASS.
  - `npm run build` is clean, and `npm run sim` is unchanged.
  - `check-leg` passes Mars. Ceres and Vesta fail only on approval. Broken files fail as they should: a missing source, an empty quote, a reused slug, a milestone past the end.
- **Size:** the app bundles every leg's content files. Ceres and Vesta add about 12 kB gzipped, about 6 kB per leg. Before many more legs, load only the current leg's (docs/todo.md).

**Goal:** adding a leg is filling in content files, checked by a script, not writing code.

**What gets built**
- One folder of content per stop: milestones (4–6, with fact pages), the daily vote pool, 30 facts, postcards with licences, and the branch teaser. Same format as content/milestones.json, content/vote-options.json and content/facts/mars.json.
- `npm run check-leg <stop>`: refuses a leg with a missing sprite, thruster sheet, stamp icon, upgrade name, fact source, postcard licence or next branch.
- The "Before each new leg" checklist in docs/todo.md, run monthly about a week before arrival.
- Ceres and Vesta first.

**Data changes:** none (content files only).

**How you test it:** the checker passes for Ceres and Vesta and fails on purpose for a stop with a fact missing its source.

**Main risks:** the monthly fact-checking load (30 facts and 4–6 milestones per branch, both branches). Start each pair a month ahead.

### E4: Sharing, fun facts and destination pages

**Goal:** the daily fact on the game home, shareable, collected on a page per destination; and the map and results as share cards.

**What gets built**
- The Destination file card (1a/1b): today's fact for the current destination, "Fact N of 30", changing at 00:00 UTC, with "Share fact" (the design's 1080×1080 card: "Save image", "Copy link").
- `/destinations/<slug>`: plain HTML built at deploy time like the milestone pages, with all 30 facts and their sources.
- ~~The map share card ("The crew chose Europa") and the branch-result and arrival share texts (docs/expansion.md, section 8).~~ **Moved to phase S (Sharing and invites, 2026-11-20).**

**Data changes:** none (content/facts/*.json).

**How you test it:** the card's fact changes with the mission day (move the clock in `/admin`). The share card saves a 1080×1080 PNG. /destinations/mars lists 30 facts with sources and passes the content-page checks.

**Main risks:** none big. Every fact needs its source before it ships (Product principle 5).

### E4b: Collective rewards: medals, planet tech, stamps, cosmetics and the landing burn

**Goal:** arriving somewhere feels like an event the whole crew earned (1k, 1o, 1j).

**What gets built**
- **Part 1, before launch:** the medal pace line on the game home (1a: "Gold if we arrive by… · on pace for Silver"), and E4's Destination file card for Mars. Both are cheap, and the Mars leg is the first one players see.
- **Part 2, before the first arrival (within 3 weeks of launch):**
  - **Medals:** Gold by day 25, Silver by 30, Bronze after, from the leg's start to arrival.
  - **Planet tech:** the credits-only perks (docs/expansion.md, section 9), applied by the Probe to credits, prices and the offline cap.
  - **Passport stamps** in the medal's colour for everyone who helped (one credited tap on the leg), on the profile.
  - **Cosmetics:** one unlock per stop (skies, THRUST trails, probe paint), picked on the profile ("Tap to switch").
  - **The landing burn (1o):** the last hour before arrival, the crew's pushed km (taps count double) fill a 2,000,000 km bar; the landing time is fixed at the start of the hour. Success gives a gold-framed postcard; a miss still lands ("Rough landing, but we made it").
  - **The arrival screen's rewards (1k),** including the "you weren't on this leg" version.

**Data changes:** D1 `missions` gets medal, days and the landing burn; new tables `stamps` and `cosmetics_owned`, plus the cosmetics in use. Merged on sign-in, deleted with the account (docs/expansion.md, section 9).

**How you test it:**
- In `/admin`, finish a leg at day 24, 28 and 33: Gold, Silver and Bronze, each with its perk strength.
- A device that tapped once gets the stamp and unlock; one that didn't sees the "push on the next leg" card.
- Run the landing burn with two tabs tapping: the bar fills, and the probe lands on time either way.

**Main risks:** the burn's timing (the arrival estimate moves while people tap: hence the fixed landing time). Perks must never change trip speed: they act on credits, prices and the offline cap only.

**E4b part 2 split (prompt 76):** 2a medals, planet tech and passport stamps; 2b the landing burn; 2c cosmetics (waits for PixelLab art).

**E4b part 2a status (built 2026-11-24, prompts 77–78; deployed 2026-11-25, prompt 81: D1 backed up pre-E4b2a, migration 0014 `--remote`, version 92aabd39, tag `e4b2a-live`; Nav OK'd the three wording changes):**
- **Medal at arrival:** the Probe saves the leg's medal (shared/medals.ts `medalFor`, days from the leg's launch) in its own mission table and in D1 `missions.medal` (migration 0014, which also fills in legs that arrived before it). The arrival's log entry carries it. `/api/credits` and `/api/tour` return it; the map reads the saved medal.
- **Planet tech** (`shared/tech.ts`): every stop's `tech.effect` in content/campaign.json is `{kind, gold, silver, bronze}`. The Probe adds up every leg arrived at this tour (since the latest Earth → Mars start), sends it in the probe state (`tech`), and applies it:
  - tap and auto-thrust credits (`earn`; km, the probe and leaderboards unchanged);
  - "all credits" (multiplies);
  - upgrade prices (`upgradeCost(key, level, priceCut)`; the browser shows the same prices);
  - the offline cap (8 hours plus minutes). The extra minutes pay credits only and never move the probe, so perks never change trip speed.
  - Wired kinds: tapCredits, autoCredits, allCredits, priceCut, offlineMin (`WIRED_TECH`). Ganymede's safeAuto, Enceladus's pingCredits, Arrokoth's postcardCredits and Titania's nightTapCredits wait for their legs: `npm run check-leg` fails a leg whose perk isn't wired.
  - The launch reset clears the tech (a new tour).
- **Passport stamps:** read from `mission_crew` (who made at least one credited tap on the leg, written at arrival), so no new table. On sign-in a guest's stamps move to the account (and it's named in those credits). Deleting an account removes its name from the mission credits (the count stays) and its stamps (this also fixes 8c's credits keeping a deleted account's name). The privacy page says so.
- **Arrival screen** (1k): an "ARRIVAL REWARDS" box under the credits (`src/components/ArrivalRewards.tsx`):
  - the medal ("THE CREW EARNED GOLD", "Arrived on day 24 · target was day 25", or "Gold needed day 25" / "Silver needed day 30", "N of you did this together.");
  - the planet tech with its three strengths and EARNED;
  - your stamp ("Stamped in gold because you pushed on this leg. It's on your profile now."), or "Push on the next leg to earn yours" ("You weren't on this leg, but the dust filters are yours too. Tap even once on the way to Ceres or Vesta and you'll get a stamp.").
- **Profile:** a Passport section (`src/components/PassportStamp.tsx`): a stamp per leg you helped on (icon, stop, date, medal, probe), in the medal's colour, and a dashed slot for the stop the probe is flying to. Three a row on a phone (the design's four wrap at 12px text). Stamp icons: Mars's 32px sprite; the rest drawn in code (16×16 at 2×) until PixelLab's.
- **/admin test control:** `POST /api/admin/leg-start {days}`: the current leg launched that many days ago.
- **Fix (from E3):** a milestone moment remembers its own leg. Before, a moment still showing when the probe set off on the next leg looked its milestone up in the new leg's list: wrong content, or a crash where the next leg has no milestones yet (Ceres → Jupiter).
- **Checked locally:**
  - `node scripts/check-rewards.mjs` ALL PASS:
    - Gold, Silver and Bronze from the arrival day;
    - tap credits ×1.05 with tap power unchanged;
    - prices 3% off (291 and 146);
    - helped and not-helped stamps;
    - the guest's stamp moving on sign-in;
    - a deleted account leaving the credits with the count kept;
    - the reset clearing the tech;
    - the offline cap at 8 h 40 min.
  - Browser flow (headless Edge, phone and wide, dark and light): the rewards box for Gold (helped) and Silver (missed), the upgrade sheet at 146, the passport with Mars Gold, Vesta Silver and the Jupiter slot, no sideways scroll, no console errors.
  - check-arrival, check-badges, check-recruits and check-auth ALL PASS (check-auth's ping step needs 5 seconds after another ping, so don't run it twice back to back).
  - tsc and build clean; `npm run sim` unchanged.

**E4b part 2b status (built 2026-11-25, prompts 84–85; deployed 2026-11-25, prompt 86: D1 backed up pre-E4b2b, migration 0016 `--remote`, version d79ceb92, tag `e4b2b-live`):**
- **The rules** (`shared/burn.ts`): `BURN_MS` 60 min, `BURN_TARGET_KM` 2,000,000 for every stop, taps ×2 (`BURN_TAP_MULTIPLIER`) for the bar only. Nav's choices (prompt 85): credits and leaderboards stay normal; the signal can't run out in the burn; a vote that closes in the burn changes nothing about the landing; the target is the same for every stop for now.
- **The Probe** (`worker/probe.ts`, "The landing burn"): an alarm (and every tap batch) starts the burn once the arrival is an hour away at today's pace. The landing is fixed at the start plus 60 minutes: the probe glides in at a steady speed (`coastKmS` while burning), auto-thrust stops moving it and fills the bar instead (everyone connected's raw km/s), and tap batches add double km to the bar without moving the probe. No idle pause and no safe mode during the burn (the signal deadline is pushed past the landing). The arrival is at the fixed landing time; the result (`BurnResult`: km, target, ok, spareMs) is saved with the leg (its own SQLite and D1 `missions`, migration 0016), sent as `lastArrival.burn`, returned by `/api/credits`, and in the arrival's log entry. The burn's start is a log entry (`burn_start`). `onBurnStart()` is the hook for 8d's burn email.
- **The screens:** the home card ("FINAL HOUR · LANDING BURN", countdown, the 20-block bar, Join the burn), a LANDING BURN chip on the flight view, the burn screen (1o: the destination close up, the countdown, the bar, "N here now · everyone's taps count double", THRUST "burn, burn, burn", Call the crew in, Back to the mission), then at arrival "Landing stuck!" (gold-framed postcard) or "Rough landing, but we made it" before the arrival screen. The mission log shows the burn and, under the arrival, the postcard with its gold frame. The postcard photo is the destination until PixelLab postcard art (2c). Components: `src/components/LandingBurn.tsx` (BurnBar, BurnCard, BurnScreen), `LandingResult.tsx`, `LandingBurn.css`.
- **Sharing:** a new `burn` moment (content/share.json, Nav's approved wording; preview image `public/share/burn.png`).
- **/admin:** "Start the landing burn now" (`POST /api/admin/burn {minutes, target}`): moves the probe to that many minutes from arrival at today's pace and starts the burn. On live it changes the real probe.
- **Checked locally:** `node scripts/check-burn.mjs` ALL PASS (26: the start an hour out, a fixed landing, taps double on the bar and not moving the probe, the signal held, a faster vote held, landing on time, a missed and a stuck landing saved with the leg, /api/credits, the log, the self-start from a tap 48 minutes out). Browser flow (headless Edge, phone and wide, dark and light): the home card and chip, Join the burn, tapping fills the bar, the bar full, rough and stuck landings, then the arrival, the log's gold postcard, no sideways scroll, no console errors. check-arrival, check-rewards, check-badges, check-beta, check-auth, check-recruits and check-clicks ALL PASS; tsc and build clean; `npm run sim` unchanged.

**E4b part 2c status, part 1 (built 2026-12-15, prompts 247-248; migration 0028; NOT deployed):** Mars's sky and trail, the cosmetics system for every stop after it. Paints (Gold foil, then each stop's) are part 2.
- **Who owns what** (`worker/cosmetics.ts`, `shared/cosmetics.ts`): a stop's cosmetics (content/campaign.json) belong to everyone who helped on the leg that arrived there this tour, read from `mission_crew` like the passport stamps, so guests have them too. `cosmetics_extra` (migration 0028) holds ones given another way (S3's crew rewards, the crew's first Gold, /admin gifts later). `cosmetics_in_use` holds each player's sky, trail and paint (NULL = the default). Both move to the account on sign-in (the Probe's `signIn`), go with a deleted account and with the launch wipe.
- **Routes:** `GET /api/cosmetics` (owned, in use) and `POST /api/cosmetics {slot, item}` (only one you own; item null = the default).
- **The browser** (`src/game/cosmetics.ts`): keeps your choice in `osc-cosmetics` so the sky and trail are right from the first paint; the server has the final word. `WIRED` lists the ones the game can draw: so far `mars-dust` and `red-dust`.
- **The Mars-dust sky** (`.sky--mars-dust`, `--sky-dust-*`): the design's swatch (#8a4620 → #3a1e10 → night) one step darker, because the top band sits behind the header's 14px text (7:1): #3a1e10, #2a170b, #1f0f08, #160c06, then the night's last two. All palette colours, in both themes; in the light theme the game pages' plain background is #f6e7df (kf-3a1e10's light value). The blue nebula shows at a third of its strength on it. Behind every game page (GameShell), not the arrival, milestone or safe-mode skies.
- **The Red dust trail:** the flight view's trail dots turn orange and Mars-red, and the PixelLab strip (`public/sprites/trails/red-dust.png`, 28 × 13) sits behind the engine flame at 2×, flickering in two `steps()` (still with reduced motion). Hidden in safe mode.
- **The profile** (`src/components/CosmeticsPicker.tsx`): "COSMETICS · TAP TO SWITCH" under the passport (1j): Skies, Thrust trails, Probe paint, three to a row; the default, what you own (IN USE ✓ or TAP TO USE), then up to two locked ones with where they come from ("ARRIVE AT MARS", "THE CREW'S FIRST GOLD"). Locked ones dim only their picture.
- **The arrival** (1k): "YOUR UNLOCKS" after the passport stamp, each with its picture, a line and Use it now / In use ✓; the "weren't on this leg" card now says "you'll get a stamp and an unlock" (the design's words).
- **Also fixed:** the arrival's medal tiers the crew didn't earn were the whole row at 0.6 opacity ("Silver" 6.6:1 at 14px); now only the medal picture dims. V1's check never saw the arrival screen.
- **Privacy page:** lists the cosmetics you picked (kept with your game, and the sky and trail in your browser) and that they go with a deleted account. Wording needs Nav's OK.
- **/kit:** the Red dust trail in the flight view and the two skies side by side.
- **Checked locally:** `node scripts/check-cosmetics.mjs` ALL PASS (18: nothing owned before an arrival, can't put on what you don't own, the helper owns Mars's two and the non-helper nothing, wrong slot and unknown slot refused, Gold foil not owned, back to the default, kept on the server, a guest's choice moves to the account on sign-in, gone with the account, no device). `node scripts/check-visibility.mjs` ALL PASS, now also checking the game pages' contrast under each cosmetic sky in both themes (run once with the arrival screen up too). Screenshots at 390 in both themes: /play with the dust sky and trail, the profile picker, the arrival's unlock panel. tsc and the build are clean.
- **To deploy:** `npm run backup -- pre-2c`, migration 0028 `--remote`, then `npm run deploy`.

**E4b part 2c status, part 2 (built 2026-12-15, prompts 250-251; no migration; NOT deployed): probe paints.**
- **How a paint is drawn** (`src/game/paint.ts`): the browser recolours the probe's picture once per picture and paint (a canvas, kept for the page's life): dark outlines (lightness under 0.25), blue solar panels and windows (hue 190-260°) and the engine flame (saturated reds, hue up to 25°) stay; every other pixel takes the paint shade for its lightness. Works on every probe, OSC-1's engine strip too. A paint is five shades in `PAINTS` (`shared/cosmetics.ts`); Gold foil's are the medal golds (--medal-gold-5 … -1), so no new colours.
- **Gold foil's shine:** while the probe flies, a hard-edged band of --medal-gold-1 crosses it (masked to its shape) every 4.8 s, in 12 steps; none in still pictures, safe mode or with reduced motion.
- **Who owns Gold foil:** everyone who helped on the tour's first leg to arrive with Gold (`firstGoldMission`, `ownedCosmetics` in `worker/cosmetics.ts`; `GET /api/cosmetics` now also returns `firstGold`). No migration: the launch wipe resets it with the missions.
- **Where it shows:** `ProbeArt` takes the player's paint unless told otherwise: the flight view, the landing burn, the arrival, Welcome back, the new probe reveal and sign-in. The profile picker previews your probe in it (locked: dimmed); the arrival's Your unlocks adds Gold foil on the crew's first Gold leg ("The crew's first Gold: your probe in gold foil.", Nav, prompt 251).
- **The other stops' paints** (Basalt-grey, Side-spin teal, Snowman-red: just shades; Ice-crack, Patchwork, Heart: pattern art) wait for their legs: `npm run check-leg` now lists every stop's cosmetics as art, "need" until it's in `WIRED`.
- **/kit:** every probe plain and in Gold foil, side by side.
- **Checked locally:** `node scripts/check-cosmetics.mjs` ALL PASS (22: a Gold arrival gives its helpers Gold foil and not the others, wearing it, a paint can't go in another slot, a Bronze arrival gives none); `check-visibility.mjs` ALL PASS; tsc and the build clean; screenshots of the arrival panel, the flight view and the /kit grid.
- **LIVE with part 1 (prompt 252, version 2551ecf4, tag `2c-live`):** backup pre-2c uploaded, migration 0028 `--remote`, `npm run deploy`; Nav OKd the privacy wording.

### E5: Later ideas from the brief

**Goal:** the extras that keep a long tour lively. Each one gets its own small plan and approval first.

**What gets built (candidates)**
- **Monthly country trophies:** a monthly country leaderboard with a trophy on the profile, and the main draw of the interstellar leg.
- **Streamer mode:** a Twitch chat plays as one crew (chat commands push THRUST), with an overlay view.
- **Chiptune sound:** short 16-bit sounds for THRUST, Ping, milestones and the landing burn, off by default, with a mute button.
- **Achievements beyond badges:** distance records on the interstellar leg, tour-wide stamps.
- **A rewarded ad for a short thrust boost,** only if approved for H5 Games Ads, never for pings, and never tied to medals, stamps or planet tech (AdSense rules).

**Data changes:** per idea.

**How you test it:** per idea.

**Main risks:** ads tied to rewards would break AdSense rules: keep them separate. Twitch's terms for streamer mode.

## Decisions you need to make, by phase

My recommendation is in brackets. Items marked *(brief)* come from the open questions in docs/brief.md.

### Before phase 2 (all decided 2026-11-18)
1. ~~**Palette**~~ **Decided: yes.** The design's colours in docs/tokens.css are the locked palette.
2. ~~**Fonts**~~ **Decided: self-host** Pixelify Sans and VT323 (no Google Fonts request).
3. ~~**Content pages**~~ **Decided: plain HTML pages** for How to play, the fact pages and the legal pages. The game is the React app.

### Before phase 4 (all decided 2026-11-18)
4. ~~**First mission length**~~ **Decided (changed by Nav, 18–19 Nov; replaces "about 6 months, never under 4½ months"): about 30 days to Mars at launch traffic, with self-balancing thrust.** A small crew's push is boosted and a big crowd's is squeezed: more players always means sooner, but each extra player helps a bit less, and no crowd gets there in under about 14 days. Your own km, credits and prestige progress always count in full. The formula and its numbers are in `shared/balance.ts` (approved by Nav, prompt 28: fastest trip 15.5 days with no votes, so about 14 even if "faster" wins every vote); `npm run sim` prints the days for different crowds.
5. ~~**Does the probe always coast?**~~ **Decided (changed by Nav, 18–19 Nov): it coasts on its own, but pauses after 8 hours with no player activity** (any tap batch, or auto-thrust from a connected player). The next tap wakes it. While paused the screen says "Probe idle: tap to wake it" and the arrival date shows as on hold. So coasting alone never finishes a mission.
6. ~~**Wipe all workers.dev test data at launch?**~~ **Changed again 2026-11-25 (prompt 83): the 15 Dec launch restarts the probe and removes every reward except Early Beta; see "B: Early beta and the launch wipe".** Before that: **Decided (changed by Nav, 18–19 Nov): reset only the mission** (distance, route, milestones reached, the current vote round and the mission log) and set the real start date. **Keep devices, pings, streaks, progress, credits, upgrades and patches.** `/admin` gets a "Reset mission (keep players)" action so this can be tested before launch.

Also decided with phase 4 (2026-11-18): **people here counts devices**, so five tabs on one phone count once. **THRUST below the fold on 375×667 is fine.** **No half-scaled sprites:** the track's Mars is a 64px sheet made from the 128px one, and the Moon shows at its full 32px.

### Before phase 5 (all decided 2026-11-18)
7. ~~**Signal window at launch**~~ **Decided: 48 hours**, with the red tier at the final 60 seconds.
8. ~~**Safe-mode setback**~~ **Decided: the design's rate** (every quiet hour adds about 10 hours), **capped at 7 days per outage.** *(Retuned for a 30-day trip, prompt 28: every quiet hour adds about 2 hours, capped at 1 day per outage, at today's pace. The setback waits while the probe is paused.)*

Also decided with phase 5 (2026-11-18): **the setback lengthens the route** (the probe drifted off course: the distance is kept and the real arrival really is later); **taps don't count in safe mode** (the design's "0 km/s from crew"); **PING's fixed `--ping-*` colours** are agreed, like THRUST's. Turnstile widget made by Nav (site key `0x4AAAAAAGHp999jPtmZ4xYE`, invisible).

### Before phase 6 (all decided 2026-11-19)
9. ~~**Do idle players move the shared probe?**~~ **Decided: yes to both**: auto-thrust while connected, plus the offline catch-up (up to 8 hours) added when they come back.
10. ~~**Prestige**~~ **Decided: the design's number.** Any time once you've pushed 2,000,000 km since your last handover.

Also decided with phase 6 (2026-11-19): **a crew-speed ceiling** (full up to 10 km/s, flattening towards 21 km/s, so Mars takes at least about 4½ months; replaced by the self-balancing thrust of decision 4 in the retune); **a tab hidden for 5 minutes counts as away**; **welcome back shows after 30 minutes away** with some auto-thrust, and collecting is automatic.

### Before phase 7 (11 and 12 decided 2026-11-19)
11. ~~**Vote**~~ **Decided:** 3 options closing at 00:00 UTC, from a pool of about 30 drafted for approval (`content/vote-options.json`), each between a day sooner and a day later.
12. ~~**Milestones**~~ **Decided:** I draft all six, with distances and checked facts, for approval in 7b. Fact pages are built from the kit in the style of How to play (1l), at `/milestones/<name>`.
13. ~~**Postcards** *(brief)*: real photos or pixel art?~~ **Decided 2026-11-25 (prompt 91): real NASA photos**, each with its credit line and licence checked. Picked and wired in, prompts 95-97: docs/postcard-photos.md.

### Before phase 8 (14, 16, 17 and 18 decided 2026-11-19)
14. ~~**Email service**~~ **Decided: Cloudflare Email Service**, with the sending code in one file so switching to Resend is a one-file change. Nav switches on Workers Paid when the domain is connected. See the next section.
15. **Domain** *(brief)*: **Nav is buying onesmallclick.io on payday**, together with Email Service and Workers Paid (the payday plan in docs/todo.md) and adding it to Cloudflare. Until then email sign-in stays off on the live site (Google can work on workers.dev if Google accepted that redirect address). It's needed for the sign-in email's sender address (and probably for Google's sign-in address, since Google may reject workers.dev), so sign-in goes live for real players once it's connected.
16. ~~**Country for leaderboards**~~ **Decided: detected** from Cloudflare's location header when the account is made, **and changeable once.** Free changes would make country boards easy to game.
17. ~~**Rude names**~~ **Decided: generated names only at launch**, like `orbit_otter`, **picked from three offers.** Custom names with a blocklist and a report button can come later.
18. ~~**Two devices, one account**~~ **Decided:** when progress merges, **keep the higher level of each upgrade and the higher patch count, and add credits and km together.**

Also decided 2026-11-19 (evening): **the flight view** replaces the straight track on the game home (the transfer-orbit view, design 2a/2b, was rejected); **click badges** Steady Finger 1,500, Iron Thumb 5,000 and Ten Thousand Club 10,000; **the medal colours** are approved; **the Grand Tour rules** are agreed (docs/todo.md). **The domain:** onesmallclick.io, bought on payday Friday (.com is taken and .co.uk reads as UK-only).

### Before 8d (added 2026-11-20; recommendations in brackets)
22. **Crew emails go ahead** *(decided 2026-11-20, Nav's idea)*: halfway and arrival, accounts only, opt-in.
23. **The sender address:** **decided 2026-11-25 (prompt 91):** `crew@onesmallclick.io`, separate from the sign-in sender.
24. **How many top contributors to name:** top 10 this leg, by their generated names (prompt 91). Nav asked for km and miles side by side ("38,266 km / 23,777 mi"): in the emails for sure; whether the whole game shows miles too is still to confirm.
25. **Existing accounts:** **decided 2026-11-25 (prompt 91):** asked once in the game; nobody is opted in automatically.

### Before phase S (added 2026-11-20; all three approved as written by Nav, prompt 62, 2026-11-22)
26. ~~**What counts as a recruit**~~ **Decided: a new device that arrives through your link and makes 50 credited taps or a Ping; never your own devices; at most 10 a day per recruiter** (built in S2).
27. ~~**Recruiter badges**~~ **Decided: Crew Recruiter I / II / III at 1, 5 and 25 recruits** (built in S2).
28. ~~**Share buttons**~~ **Decided: the phone's own share sheet first, then WhatsApp, X, Facebook, Reddit, Telegram and Copy; no share SDKs** (built in S1).

### Before Q1 (added 2026-11-25): decisions 29–32 are listed in "Q: Quality of life, retention and community".

### Before A (added 2026-11-25): decisions 33–40 are listed in "A: The admin panel".

### Before L (added 2026-12-06): decisions 46–49 are listed in "L: The landing page".

### Before H (added 2026-11-26): decisions 41–44 are listed in "H: Home v3".

### Before phase 9
19. **Workers Paid ($5/month) from launch?** *(Yes. Email Service needs it anyway, and the free plan's daily limits are too tight for a busy launch.)*
20. **AdSense:** Nav has an AdSense account (prompt 91). The site is added to it after the domain move (AdSense needs your own domain, not workers.dev); ads stay off until it's approved.
21. **The per-network daily cap number.** *(Set it from the load test. Generous enough that a household or office isn't blocked.)*

## Email for sign-in

**Decided (2026-11-19, decision 14): Cloudflare Email Service**, with Resend as the fallback.

- **Why Cloudflare:**
  - It's built into Workers: the Worker sends mail through a binding, so there's no extra account and no API key to store.
  - It's the cheapest at scale.
  - It sits next to everything else in the dashboard.
- **The catch:**
  - It needs Workers Paid ($5/month). We'd want Paid for launch anyway (decision 19).
  - It has been in public beta since April 2026, so its API could still change.
- **The safeguard:** the sending code lives in one small function, so switching to Resend is a one-file change.
- **Google sign-in sends no email at all**, which keeps volumes low.
- **Live (prompts 150–153, 6 Dec 2026, version 281729a4, tag email-live):** onesmallclick.io onboarded in Email Sending at the top level (Cloudflare added MX, SPF and DKIM on `cf-bounce.onesmallclick.io` and DMARC `p=reject`); Workers Paid on; wrangler.jsonc has the `send_email` binding `EMAIL` (only signin@onesmallclick.io may send) and `EMAIL_FROM` signin@onesmallclick.io. Since 24 Nov 2026 Email Sending also works on the Free plan, but only to verified addresses in your own account, so players still need Paid. Email Routing forwards privacy@onesmallclick.io to Nav's Gmail; the privacy, terms and contact pages give that address. **Checked by Nav (prompt 154):** an email sign-in worked on a phone, and a test email to privacy@ arrived.
- **Crew emails (8d, added 2026-11-20)** use the same service and file, from a separate sender address, at about two per signed-in, opted-in player per leg. They're the main email volume once there are players.

| Service | Free tier | Paid | Notes |
|---|---|---|---|
| **Cloudflare Email Service** | None for sending to players (only to your own verified addresses) | 3,000 emails/month included with Workers Paid ($5/month), then $0.35 per 1,000 | Native Workers binding. Public beta. |
| **Resend** | 3,000/month, but at most **100 a day** | Pro $20/month for 50,000 | Simple API that works well from Workers. The 100-a-day cap could block sign-ins on launch day. |
| **Postmark** | 100/month (developer plan, no overage) | About $15/month for 10,000 | Excellent delivery, but the free tier is too small for anything beyond testing. |

Prices were checked on 2026-11-18 from Cloudflare's docs and from pricing summaries. Check the live pricing pages before signing up. Sources:
- [Cloudflare Email Service pricing](https://developers.cloudflare.com/email-service/platform/pricing/)
- [Resend free tier (Automation Atlas)](https://automationatlas.io/answers/resend-free-tier-explained-2026/)
- [Resend pricing (Nuntly)](https://nuntly.com/resend-pricing)
- [Postmark pricing](https://postmarkapp.com/pricing.txt)

## Running costs at a glance

- **Phases 2 to 8 fit the free Workers plan.**
  - Static files are free.
  - Durable Objects allow 100,000 requests a day on the free plan, and each incoming WebSocket message counts as 1/20 of a request ([Cloudflare Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing)).
  - The D1 free tier is plenty for testing.
- **Turnstile and Google sign-in are free.**
- **Workers Paid ($5/month)** is needed for Cloudflare Email Service and for launch traffic.
- **Crew emails (8d):** the 3,000 emails a month included with Workers Paid cover about 1,500 opted-in players at two emails a leg. After that it's about $0.35 per 1,000.
- **The domain:** onesmallclick.io, bought by Nav on 6 Dec 2026 (prompt 143); its yearly renewal.
- **Save states (A1):** R2's free tier (10 GB of storage, plus free monthly reads and writes) covers the daily player files, the hourly game files and the restores. Workers Paid also lifts the free plan's 10 ms CPU limit, which a big crowd could hit in the 00:05 daily save state.

## Cloudflare resources the plan uses (all created unless marked "payday")

| Phase | Resource | Who creates it |
|---|---|---|
| 4 | D1 database; the `Probe` Durable Object (declared in `wrangler.jsonc`, made on deploy); admin secret | Me (with your OK), and you for the secret |
| 5 | Turnstile widget (site key and secret) | You, in the dashboard (I'll list the steps) |
| 8 | Google OAuth client; email sender on onesmallclick.io; secrets | You |
| 8d | The crew email sender (e.g. crew@onesmallclick.io) in Email Service | You, in the dashboard (Claude lists the steps) |
| 9 | Custom domain on the Worker (done prompt 146: onesmallclick.io and www, from wrangler.jsonc `routes`); AdSense | You bought the domain; Claude connected it; AdSense is yours |
| Q1b | Secrets `DISCORD_WEBHOOK_URL` and `VAPID_PRIVATE_KEY` | You (done) |
| A1a | Secret `ADMIN_EMAILS` | You (done) |
| A1b–A1c | R2 bucket `onesmallclick-snapshots` (players/ kept 90 days; game/hourly/ 7 days, game/ 90 days), the 00:05 UTC and hourly cron triggers | You made the bucket; Claude added the lifecycle rules and crons (done) |

## Admin overhaul (prompt 391, mock-ups; A picked, stage 1 live in prompt 393)

Nav: a complete overhaul of every admin page, using the whole width on desktop, with things added (links, Discord). Recommended: **A**, a side menu. Eight pages: Overview (new), Players, Flags, Stats, Messages, Community (in place of Reports), Game, Save states. Five stages, each able to go live on its own, every existing tool kept throughout:

1. **The frame:** full width, the side menu with counts (a Menu button on a phone), a live bar on every page, find a player with `/`, an address for each page.
2. **Overview and Community:** what needs Nav, today against yesterday, what's coming up, the latest events; links to every account and service; Discord members (the public invite with `with_counts=true`, cached), bot posts, writing a post; source links with the players each one brought; feedback.
3. **Players and Flags:** a table with the picked player beside it; flags grouped by player, with dismiss all for one player or for older than 14 days.
4. **Stats and Messages:** a chart grid with a comparison to the days before; a preview of the banner, the Discord post and the phone alert.
5. **Game and Save states:** controls in groups, a closed danger zone, save states by day. Before the rehearsal on 16 Jan if possible.

**Stage 1 as built (prompt 392):** `src/pages/admin/Frame.tsx` and `.css` (the side menu, the live bar, the search, the columns by the page's own width), `pages.ts` (the eight pages and their addresses, `/admin#flags`, `/admin#players/<key>`; the part after # never reaches the server), `Overview.tsx` (a first version: what needs Nav, and the Players card), `GameTab.tsx` and `Reports.tsx` (moved out of AdminPage.tsx unchanged), `api.ts`. The live bar asks `/api/admin/state` every 15 s and the counts every 60 s, only while the tab is on screen. Already moved: Early Beta to Players, the network cap to Flags, feedback, Discord and sharing to Community. No worker change, no migration. `node scripts/check-admin-frame.mjs`.

**Stage 2 as built (prompt 394, LIVE in prompt 395, version 671fe531):** `Overview.tsx`, `Community.tsx`, `Discord.tsx`, `Links.tsx`, and `bits.tsx` (the charts and number helpers, shared with Stats). The numbers come from `/api/admin/stats?range=30`, again every 5 minutes while the page is on screen. Two new GET routes in `worker/adminHome.ts`, types in `shared/adminHome.ts`, no migration: `home` (the links and dates in `content/admin-home.json`, which only the Worker reads, so the addresses aren't in the public app; and the newest 20 of each kind of event) and `discord-room` (members and online from the invite's public answer, kept 5 minutes; if Discord refuses, the last ones with their time, or a plain sentence). A Discord post goes through `announce-send` with only Discord ticked, so it's checked for personal details and logged. A link can open one card: `/admin#game/admin-maint`; `/admin#community/write` opens the post form. Ticked steps are kept in the browser. `scripts/check-admin-overview.mjs` checks it all. Found, not changed: the font's "fi" and "fl" read as a capital A across the whole site ("final" worst of all); fixed for the whole site in prompt 395, in the font file itself. check-goal (2) and check-broadcast (7) fail the same way on main as here: not from this stage, to look into before the rehearsal.

**Stage 3 as built (prompt 396, LIVE in prompt 397, version f5df2cd7):** `Split.tsx` (the list, the picked one and the side cards: side by side from 1280px, three columns from 1680px; below that one at a time, with Back to the list), `PlayersTab.tsx` (the table), `Player.tsx` (one player: Summary, Fixes, Moderation, Save states, Messages, Notes, each with an address, `#players/<key>/fixes`) and `FlagsTab.tsx` (flags by player). On a wide screen the first in the list is shown without changing the address. Lists: most taps, top km, newest, Early Beta, hidden or banned, changed; 50 at a time, up to 200, and a CSV download without emails. Worker, no migration: `search` takes `beta`, `held` and `more=1`; `GET player-counts`; `POST flags-dismiss` and `flags-reopen` take up to 500 ids; `moderate` takes `flagIds`, so acting on a player closes every flag shown for them (only theirs). Flags over 14 days old (`OLD_FLAG_DAYS`) go with one button, and every dismissal has Undo. Check: `scripts/check-admin-people.mjs`.

**Stage 4 as built (prompt 398, LIVE in prompt 399, version d59b2d5d):** Stats: `StatsTab.tsx` and `Chart.tsx`. Six big numbers and nine day-by-day charts, each against the same number of days before (`GET stats?before=1` adds `before`, in `worker/stats.ts`; the percentage shows only when the game was there for all of the earlier days, and play time only from when it was first counted), busiest hours, who comes back, countries by name, devices, sources, play time and sharing, totals, and every day in a table. The links that count who came are on Community only now. Messages: `MessagesTab.tsx` (Write with three tabs, each with an address, `#messages/inbox`; the crew emails; the one Sent list), `Previews.tsx` (the banner and the inbox message are the game's own components), `Announce.tsx` and `Messages.tsx` (the forms, and everything about a sent one). The banner that's up sits across the top with Take it down. No migration. Check: `scripts/check-admin-messages.mjs`.

**Stage 5 as built (prompt 400, LIVE prompt 401, version 3f186551):** Game: `GameTab.tsx`. The mission's numbers in three groups, the controls under The flight and Today, and at the side Maintenance, My browser only (with a comet to order, new here) and the Danger zone. A control that changes the mission for everyone says what it's about to do (km, milestones passed, the medal it would earn, when it lands) and asks once; afterwards it links to the save state the Worker took just before. The reset now needs its phrase typed (`RESET THE MISSION`, in the page only), and the launch wipe a tick for the backup as well as its phrase; it says how far off launch day is. Save states: `SaveStatesTab.tsx`, in `Split.tsx`. By day, with the distance in each (`GET game-km?ids=`, read from the files in R2, up to 60 at once), an address for each (`#saves/412`), a note with Take one now, then and now as a table (`compareGame` in shared/admin.ts), and at the side the players' files, the newest full backup and the runbook (`backups` and `runbook` in content/admin-home.json), the times you went back, and the emergency rewind: closed until opened, and by date and time in place of minutes. The list goes back the full 90 days (it stopped at 300). No migration. Fixed on the way, live on Players and Flags since stage 3: between 1280 and 1680px wide, the picked card slid over the cards under the list. Check: `scripts/check-admin-game.mjs`.

Where the old Reports cards go: feedback, Discord and sharing to Community; the players card into Stats; the network cap into Flags; Early Beta becomes a list on Players. Not available: one player's taps by the hour (only per day is kept). No migration expected.

## LO: Liftoff, the new Mission page (planned 2 Jan 2027, prompt 413)

Nav picked mock-up W, Liftoff, with the turbine THRUST button standing on the launch spot (not bolted to the probe): design/mockups/mission-412, tab "The Turbine". Hidden behind `/play?look=liftoff` until stage 4. Aim: done by 10 Jan, nothing new in rehearsal week; otherwise after launch. Stage 1 is live at its unlinked address (prompts 414-415); stage 2 is built (prompt 416), waiting for Nav's OK to deploy it there and start stage 3.

Choices proposed: **A tap counts the moment your thumb lands.** Today it counts when you lift your thumb, so that scrolling doesn't count as a tap. Landing feels much better. The catch: you can't scroll the page by dragging on the wheel itself, only around it. **Space stays dark in light mode.** The sunrise and flames need a dark sky. Everything around it still goes light. **The route strip moves to the Map.** The little line with Earth, Mars and the fork isn't on this screen. Just your next milestone is, in one line. The Map page already shows the full route.

Measured on the mock-up at 390px: 37 ms a frame at 4x CPU slowdown (89 ms at 1440), so the real one has to be about three times lighter (target 12 ms).

### Stage 1: The screen and the button
Liftoff with the turbine on the real Mission page, working with the real game, but at an address nothing links to, so players don't see it yet.
- [x] **The scene.** Earth falling away, the stars, the sunrise and the probe, for phone and desktop.
- [x] **The turbine.** The raised cap, turning blades, flames and bolts. It keeps every rule THRUST has now: 15 counted taps a second, one tap for a held key, and grey when the game is paused.
- [x] **Real numbers.** Your real distance, crew speed, KM | MI, streak and km per tap. Nothing made up.
- [x] **The page around it.** The shop row sits under the button on a phone, and the Shop is at the side on desktop. The vote, signal, daily jobs and your crew follow when you scroll down, with nothing removed.
- [x] **Sound.** The turbine's thud, click and whoosh replace today's soft puff. Sound still stays off until a player turns it on.
- [x] **Make it lighter.** The mock-up was too heavy for an older phone. Flat out at 390px on a CPU four times slower, a picture now takes about 10 ms (the mock-up: 37).

**As built (2 Jan, prompt 414); LIVE at its unlinked address (prompt 415, version a3daee0e).** `/play?look=liftoff` (kept for the tab; `?look=classic` goes back). Code in `src/liftoff/`: `engine.ts` (the loop, the layout, the probe and the wheel's spring), `sky.ts`, `turbine.ts`, `paint.ts`, and `LiftoffStage.tsx` (the words and the real button over the picture). It loads only when asked for, so the usual page doesn't change. The press rules are shared with the old button (`src/components/useThrustInput.ts`).
- The world below is Earth for the first half of the trip and Mars for the second.
- On a phone toasts come in at the top on this page, so they don't land on the turbine; the banners come after the screen on desktop too; "Bring your crew" moved to the middle column, in the flight view's place.
- Safe mode, orbit, the landing burn's screen and the other legs still show today's look (stages 2 and 3). Maintenance and a time-out already turn the wheel grey, and light mode and reduced motion already work; stage 2 finishes them.
- Checks: `scripts/check-liftoff.mjs` (new). `LOOK=liftoff` in front of check-f2, check-sound, check-sound-moments, check-p1d and check-visibility runs them on this page.

### Stage 2: Every mood of the game
The same screen for all the other things that can happen.
- [x] **Light mode.** Space stays dark, and the header, shop and cards go light. Today's flight view works that way too.
- [x] **Safe mode.** The engine goes cold: blades stopped, flames out, probe dark. Ping takes the button's place, in orange.
- [x] **Idle and paused.** A small pilot flame while the probe waits. Grey and still during maintenance or a time-out.
- [x] **In orbit.** The probe circles the planet while the crew votes on where next.
- [x] **The landing burn.** The last hour before arrival gets the same turbine, with the burn bar.
- [x] **Calm version.** For people who turn motion off: no shaking, no sparks and a still sky. Also the bigger text sizes.

**As built (2 Jan, prompt 416); not deployed yet.** One picture for every mood: `engine.ts` has a `Mood` (fly, idle, safe, orbit, burn), and the stage stays on the page when it changes, so the probe really wakes up or goes dark in front of you.
- **Safe mode:** the sun sets, the wheel goes grey, and its cap is PING, calling up to the dark probe with rings of light. The words are the new arrival date and what the silence cost (`src/liftoff/MoodWords.tsx`). One ping and the engine catches. "Used today" when yours is gone.
- **Waiting:** twelve small blue tongues on the wheel, the sun half down, "One tap wakes it". **The signal's last minute** has a "Ping now" button under the number (new: today's page has that line in the flight view).
- **The landing burn is the home itself:** no "Join the burn" and no second screen. The clock and the bar sit over the same THRUST, the engine burns orange, and Mars comes up as the hour runs out. What's at stake and "Call the crew in" are right under it. Its sounds moved into `useBurnSound` (LandingBurn.tsx), shared with today's burn screen.
- **In orbit:** Mars whole, with OSC-1 going round behind it and back in front (faster as you tap), "Vote now", and on a phone the vote comes first under the button. Taps still earn credits, so the button says so.
- **Bigger text and small phones:** the wheel gives way a little, the probe stands aside, and the cap's small line stops growing where the cap ends. Between 900 and 1160px wide the wheel sits right of the words. Fixed from stage 1: a 10px strip under the header on short phones.
- Checks: `scripts/check-liftoff-moods.mjs` (new; resets the local mission). Other legs still show today's look (stage 3).

### Stage 3: Every planet and every probe
So it still looks right after Mars.
- [ ] **Planets.** You leave one world and arrive at the next, each in its own colours, using the planet colours already in the game.
- [ ] **All 12 probes.** Each probe gets its flame in the right place.
- [ ] **What players have earned.** Their paints, trails and skies show up here too.
- [ ] **The little extras.** The lucky comet, the next milestone and moons seen up close.

### Stage 4: Switch it on for everyone
Only after you've played it and said yes.
- [ ] **Full check.** Every test on the finished page, plus speed tests on a slowed-down phone.
- [ ] **Your go.** You play it on your own phone for a day and tell me what to change.
- [ ] **Switch over.** Liftoff becomes the normal Mission page. The old look stays at its own address until after launch, in case we need to go back.
- [ ] **Matching pages.** The THRUST button on How to play, and any pictures of the old page, get updated to match.
