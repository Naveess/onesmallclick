# To do

One flat list, in order. Tick items off or delete them when done; history lives in docs/changelog.md and docs/plan.md. Rewritten 2026-12-06 (prompt 169) to cut sub-tasks: finished items and the payday checklist are gone.

## Start here
- **Live:** https://onesmallclick.io, version `da898a09` (tag `8d2-live`: 8d-2, the three crew emails, prompt 219; before it `d7235b9d`, `h3-live`: H3, the news ticker and the lucky comet, prompt 216; before it `b0de7a59`, `f1b-live`: F1b, the two fair-play flags and guests from their first tap, prompt 212; before it `24ad85c1`, `f1a-live`, the daily taper, prompt 207; before it `5a4142c3`, `launch30-live`, launch moved to Saturday 30 January 2027, prompt 204). `git pull` first: other sessions push here too.
- **Next prompt 222, next migration 0027.** Next: 9b once AdSense approves.
- **G2 BUILT 14 Dec (prompts 220-221), NOT deployed (no migration).** Sharing on the home: Invite crew in the desktop header, the Bring your crew card (crew link, Copy, four apps and More, your recruits and the next Crew Recruiter badge), and a once-a-day share toast after 200 taps (once the tapping pauses). Nav: approve the wording in `content/share.json` (`home`, and the moments `header`, `card`, `nudge`; set `homeApproved`), then say "deploy". `node scripts/check-g2.mjs` (16 pass).
- **8d-2 LIVE 14 Dec (prompts 217-219, version da898a09, tag `8d2-live`, no migration; backup pre-8d2 uploaded; wording approved).** The three crew emails (halfway, the landing burn, arrival) to accounts that opted in, sent in batches by the Probe; previews and numbers in /admin › Messages › "The three crew emails". Nav, check: /admin › Messages › "The three crew emails": Preview each one, and "Send it to me" to see it in your inbox (and the spam folder). `node scripts/check-crew-sends.mjs` (26 pass).
- **H3 LIVE 14 Dec (prompts 213-216, version d7235b9d, tag `h3-live`, no migration; backup pre-h3 uploaded; wording approved).** The news ticker (desktop under the banners; phone just under the dock, Nav's pick) and the lucky comet (one per 20-40 min of tapping; catch it for 30 s of double tap km). Nav, check on a phone: the ticker under the dock (tap it to pause), and after 20-40 min of tapping a gold comet crossing the flight view. To see a comet locally: open /play, then `POST /api/admin/comet-now` with the admin key from that page. `node scripts/check-h3.mjs` (24 pass).
- **F1b LIVE 14 Dec (prompts 209-212, version b0de7a59, tag `f1b-live`, no migration; backup pre-f1b uploaded).** Two flags in /admin › Flags: "Very high taps in a day" (over 10,000 credited taps in a UTC day) and "Machine-steady tapping" (300 tap gaps in a row varying under 3%; the browser sends a rhythm summary `g` with each tap batch). Guests from their first tap: `/api/session` gives a cookie and a name from the device id (crew 0) but no `devices` row; the first credited THRUST (the Probe writes it, `register()`), Ping, vote or sign-in writes the row and counts it toward the network flag (sign-in doesn't count it: the account is counted). `node scripts/check-fairplay-flags.mjs` (20 pass); check-flags' network test now taps. Nav, on a phone in a private window: open /play, see your name, tap THRUST, reload: still the same name. Known: a new guest's crew number shows from the next page load after their first tap.
- **H3** (the news ticker and the lucky comet, decisions 42–43): LIVE, above.
- **Open:** the real daily tap counts per player were never checked (a read-only D1 query through the Cloudflare connector was blocked by the permission check; Nav can allow it). F1a's 3,000 comes from `npm run sim`.
- **F1a (the daily taper) LIVE 14 Dec (prompt 207, version 24ad85c1, tag `f1a-live`, no migration; backup pre-f1a uploaded).** Wording approved by Nav. Nav, check on a phone: tapping still feels the same; How to play has "Fresh engines every day"; the engine-heat strip only shows past 3,000 taps in a UTC day. Next: **F1b** (the two flags, guests from their first tap; explain first), then H3.
- **Launch moved to Sat 30 Jan 2027 LIVE 14 Dec (prompt 204, version 5a4142c3).** The Early Beta badge and the early-access banner now run until 2027-01-30 00:00 UTC; the banner, landing line and How to play say 30 Jan. F1a followed it (prompts 205-207).
- **H2 LIVE 7 Dec (prompt 202, tag `h2-live`, no migration).** Nav, check on a phone: the dock above the tab bar (tap a chip to buy, long-press or the credits for the full sheet), the Shop panel in the scroll; desktop 1440: the Shop column and Your fleet. Next: H3 (ticker, lucky comet; decisions 42–43), explain first.
- **Arcade THRUST LIVE (prompt 191, deployed prompt 192, version c6e616f0, tag `arc1-live`).**
- **Landing page launch sequence LIVE (prompt 195, 30 fps since prompt 198; live version 1600f23c, `intro2-live`).** Plays once a visit over /; /?about&intro replays it.
- **Live thrust sky LIVE 6 Dec (prompt 189, tag `sky1-live`, no migration).** Nav, check on a phone: tap THRUST and see the shock ring and burst off the nose; tap fast for heat (warp lines, 2px jolt). Known: THRUST's own particles fly up over the route strip when tapping fast.
- **Impeccable pass on /play LIVE 6 Dec (prompt 186, tag `imp1-live`, no migration).** Critique 27/40 in .impeccable/critique/. Nav, check on a phone: THRUST fully above the tab bar for a guest (the guest line and banner now sit under the dock on phones), the new "Today's mission" card (Push · Ping · Vote, then "Done for today, crew"), no ad placeholder (`?ads=preview` shows it), 13px flight labels. Still open: on a 375×667 phone THRUST is still mostly under the tab bar.
- **H1 LIVE 6 Dec (prompt 183, tag `h1-live`).** Nav, check on a phone: THRUST above the fold once the banners are gone, the "+km" where you tap, light mode; desktop 1440+ shows three columns. Next H2 (shop dock, Shop column, Your fleet; decision 44), then H3 (ticker, lucky comet; decisions 42–43). Decisions 42–44 are decided (as recommended).
- Each build item starts with Claude explaining the plan and waiting for Nav's OK (CLAUDE.md "Way of working").

## Nav to do
- [ ] **Once, at the home computer: `npm run backup:drive-setup`** (PowerShell or Git Bash, in the repo). A browser opens: sign in as onesmallclick@gmail.com and allow rclone. It then uploads every encrypted backup still waiting (pre-a2c included). After that every `npm run backup` uploads itself, so deploys don't need anyone at home.
- [x] Make the social accounts (Nav, 6 Dec; links in docs/plan.md "O1").
- [ ] Wait for AdSense's review email (then 9b below), and the MSSS and Dawn replies about the two postcard photos (docs/postcard-photos.md). No replies yet (6 Dec, prompt 170).
- [ ] Check the crew-email opt-in wording against UK rules (PECR/GDPR): the ICO's direct marketing checklist (ico.org.uk), against the opt-in box, the emails' footer and the privacy page. Claude isn't a lawyer.
- [ ] **O1 checks (deployed):** footer, profile and How to play social links on a phone; /admin sign-in as onesmallclick@gmail.com; mail to support@ and privacy@ arrives and forwards; after 00:05 UTC a test "Report a bug or idea" produces the digest (or call `POST /api/admin/digest-test` while signed in to /admin; there's no button yet). Uploads and ADMIN_EMAILS are done.

## Build, in order
1. [x] **O1: onesmallclick@gmail.com and a full backup**: DONE and LIVE (6 Dec, prompt 171-172; full backup and pre-o1 backup uploaded by Nav; ADMIN_EMAILS set). Still to see: the first digest after 00:05 UTC, and Nav's phone check of the footer and profile links (docs/plan.md "O1").
2. [x] **A2c**: DONE and LIVE (6 Dec, prompts 173-175, migration 0026, version e28f2741, tag `a2c-live`). Nav: check Report name on a phone and /admin › Flags (the pre-a2c backup uploads with the Drive setup above).
3. [x] **L: the landing page** (before launch, before H1; Nav, 6 Dec): / says what the game is, the game moves to /play. **L1 LIVE 6 Dec (prompt 180, tag `l1-live`), copy approved.** Nav, check on a phone: / in a private window shows the landing; after tapping Start pushing, / goes straight to the game; `/?about` shows the landing; the guest line and its × on /play.
4. [x] **H: the new game page, home v3** (straight after L; Nav, 6 Dec): H1 (layout and readability; **LIVE 6 Dec, prompt 183, tag `h1-live`**), then H2 (shop dock, Shop column, Your fleet; **LIVE 7 Dec, prompt 202, tag `h2-live`**), then H3 (news ticker, lucky comet; **LIVE 14 Dec, prompt 216, tag `h3-live`**), one after another. Decisions 42–44 first; design group 3. H1 should be live before launch; H2 and H3 follow as soon as they're ready, before or after launch.
5. [x] **Move the launch to Saturday 30 January 2027**: DONE and LIVE 14 Dec (prompt 204, version 5a4142c3). Was: content/beta.json, the landing page's early-access line, How to play and every "15 Dec" (docs/plan.md "Launch moved").
6. [x] **F1: Fair play** (before launch; Nav, 9 Dec; split prompt 206: **F1a the taper LIVE 14 Dec, `f1a-live`**; **F1b the flags and guests LIVE 14 Dec, `f1b-live`**): the daily tap allowance and falloff on the shared probe, auto-thrust re-tuned, two new flags, guests from their first tap (docs/plan.md "F", decisions 53–58).
7. [x] **8d-2** (**LIVE 14 Dec, prompt 219, tag `8d2-live`**; before launch now: try it on the beta's landing burn and arrival, mid-January): the halfway, landing burn and arrival crew emails (docs/plan.md "8d").
8. [ ] **9b** once AdSense approves: consent message, ad slots, privacy page for ads; plus the live load test if Nav OKs it.
9. [ ] **G2**: sharing on the home (before launch: it matters for promotion). **Built 14 Dec, prompts 220-221, not deployed.**
10. [ ] **Wire in the PixelLab art** (saved in public/sprites/, replaces mapArt.ts, flightArt.ts, rewardArt.ts) and **2c cosmetics** (Mars's sky, trail and paint before the beta probe's Mars arrival, mid-January).
11. [ ] **Jupiter's content** (before the Ceres/Vesta arrival, mid-February): `npm run check-leg <stop>` lists what's missing.
12. [ ] **Later:** A3 (Game, Health and Log tabs), Q2–Q6, E5 ideas. Each gets its own plan first.

## Launch day (end of January 2027, moved by Nav 9 Dec; exact date to pick)
- If the date moves: change `endsAt`, `launchLabel`, `launchShort` and the dates in `body`/`badgeHowGuest` in content/beta.json, then deploy.
- At 00:00 UTC: `npm run backup -- pre-launch`, then /admin › Launch wipe, type WIPE EVERYTHING. Check: day 1 and 0 km, log says "Launch day", profile has only Early Beta, empty leaderboard, no banner.
- Redeploy once after `endsAt` (How to play drops its early-access box).
- Day after: check the 00:05 UTC daily save state ran (Workers Logs "daily save state").

## How-tos
- **Deploy:** only when Nav says "deploy" in that message. If data changes: `npm run backup -- <label>` from Git Bash (it uploads to onesmallclick@gmail.com › Drive › "OneSmallClick backups (automatic)" by itself and checks it; exit code 2 means the upload didn't happen: tell Nav), then `npx wrangler d1 migrations apply onesmallclick --remote`. Then `npm run deploy` and tag `<phase>-live`. A busy Probe keeps old code up to ~5 minutes.
- **Before each new leg:** `npm run check-leg <stop>` for both branches; content (milestones, facts, detours) checked and approved, art, postcards, previews, upgrade names, planet tech wired (Ganymede safeAuto, Enceladus pingCredits, Arrokoth postcardCredits, Titania nightTapCredits are not yet).
- **PixelLab:** free plan 5 gens a night, banked to 20, one job at a time. Batch of 64 at 32px or 16 at 64px = 10; an engine loop = 1 (4 or 8 frames; code expects 5, switch it); 512 image = 25 and won't tile. Still to make: OSC-2 engine loops (2), the other nine probes' loops (9). Back up masters to Drive (OneSmallClick › Sprites).
- **Another computer:** `git pull`, `npm install`, copy `.dev.vars` by hand, `npx wrangler login`.

## Known quirks (fix only if they bite)
- Restoring the probe to before an arrival doesn't undo D1's leg records; the runbook (section 3) covers it.
- While maintenance freezes the game, the vote and burn countdowns on screen keep ticking (the server corrects them).
- Undoing a merge leaves the guest's recruits with the account.
- A device that signs out and plays as a guest the same day still adds those km to the account's day.
- Load only the current leg's content once Jupiter's is added (each leg adds ~6 kB gzipped).
