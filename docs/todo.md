# To do

One flat list, in order. Tick items off or delete them when done; history lives in docs/changelog.md and docs/plan.md. Rewritten 2026-12-06 (prompt 169) to cut sub-tasks: finished items and the payday checklist are gone.

## Start here
(Synced with the hub's 29 Dec plan, prompt 321; the hub was updated with the 31 Dec and 1 Jan releases, prompt 364.)
- **Live:** https://onesmallclick.io, version `eb9635ff` (tag `goal-bonus-live` on 6fbb5fb, prompt 403, 2 Jan: a crew goal bonus is never paid twice), with the admin's Game and Save states (prompt 401, version 3f186551, on 01042d7), the admin's Stats and Messages (prompt 399, version d59b2d5d, on 60728ce), the admin's Players and Flags (prompt 397, version f5df2cd7, on e95cfca), the admin's Overview and Community and the font without joined "fi" and "fl" (prompt 395, version 671fe531, on 525db59), the admin's full-width frame (prompt 393, version 8cacce93, on 3afe8cc) and the Upgrades page as a hangar (prompt 390, version ba1856f9, on b98fc85) before it. Nothing waiting to deploy; newest migration 0029 (next 0030). `git pull` first: other sessions push here too.
- **Newest full backup:** `full-2026-12-28` (prompt 316), on onesmallclick@gmail.com › Drive › "OneSmallClick full backups" (Drive keeps the newest two).
- **AdSense:** Nav requested a new review on 29 Dec (docs/plan.md "AD1"). Waiting for the reply.
- **Next:** nothing to build until 10 Jan; rehearsal prep 11-15 Jan; the live Mars rehearsal, Sat 16 Jan 19:00 UK (docs/rehearsal.md); launch week 25-29 Jan; launch Sat 30 Jan. Design: the new landing page (prompt 375) is live; How to play as a flight school (prompts 384-387) is live; the upgrades page (prompts 388-389, mock-up A, the hangar) is LIVE (prompt 390, version ba1856f9); the whole admin panel has mock-ups A (side menu) and B (top tabs and a side rail) (prompt 391); Nav picked A, and stage 1 of 5, the frame, is LIVE (prompts 392-393, version 8cacce93, docs/plan.md "Admin overhaul"); stage 2 is Overview and Community. Next prompt 394.
- **Design chat (prompts 336-345):** the phone header, the pixel art icons, the new map (`/map`) and the new log (`/log`) are LIVE (prompt 345, version 1f53037b). The planet colour themes (prompts 346-347, version B, gradual) are LIVE (prompt 348, version 78f614de); the landing and reading pages (prompts 349-350, milestones with A, `worker/planet.ts`) are LIVE (prompt 353, and the journal's fix, prompt 354, version 4b9e3af1); preview any planet with `?planet=jupiter&at=40`.
- **The ranks page (prompts 351, 355, 356):** built as A, the podium, with Today, This week, This month and All time for players and countries; no migration; LIVE (prompt 357, version 3b885691). The share texts now say which board ("this week's OneSmallClick board").
- **The map's motion (prompts 361-362):** built, all four ideas; LIVE (prompt 363, version 04bb6c11). Turning planets (Jupiter, Saturn and the rest, like Earth and Mars) would need PixelLab art.
- **The profile page (prompts 370-371):** B, the cabin with tabs, is live.
- **Next in the design chat:** (prompts 352, 358, 359) the share window: LIVE (prompt 360, version 92d8b76b). What your friends will see (the message over the link's real preview picture), pixel app icons, a podium picture for ranks.
- **Discord (prompts 381-383):** the server is set up and the game links its #welcome invite. Nav still to do: two-factor sign-in on the owner's Discord account, the first hello in #crew-chat, the join test with a second account, the new invite on the socials, then take Administrator off the Mission Control bot and remove its saved token. Keep the bot in the server: it made the invite.
- **Admin A, stage 2 (prompt 394):** Overview and Community are LIVE (prompt 395, version 671fe531). Stage 3, Players and Flags, is LIVE (prompt 397, version f5df2cd7). Stage 4, Stats and Messages, is LIVE (prompt 399, version d59b2d5d). Stage 5, Game and Save states, the last one, is LIVE (prompt 401, version 3f186551). The admin overhaul is done.
- **The crew goal and announcement checks (prompt 402):** both pass. The announcement check had no push key in the cloud copy. The goal check failed from its second run of the day, and led to a real fault: going back to a save state from before a crew goal bonus was paid would have paid it again. The fix is LIVE (prompt 403, version eb9635ff).
- **Liftoff, the new Mission page (prompts 404-414):** four stages in docs/plan.md "LO". Stage 1 is built at `/play?look=liftoff`, which nothing links to, and isn't deployed yet. Next: Nav's look at it, then stage 2. Next prompt number: 415.
- Each build item starts with Claude explaining the plan and waiting for Nav's OK (CLAUDE.md "Way of working").

## Nav to do
- [x] **Once, at the home computer: `npm run backup:drive-setup`** (done: every backup since uploads by itself) (PowerShell or Git Bash, in the repo). A browser opens: sign in as onesmallclick@gmail.com and allow rclone. It then uploads every encrypted backup still waiting (pre-a2c included). After that every `npm run backup` uploads itself, so deploys don't need anyone at home.
- [ ] **Soon: rclone needs its own Google client id.** rclone warns its shared Google Drive client "is being retired and will stop working during 2026"; when it stops, `npm run backup` still makes and keeps the encrypted file but the Drive upload fails (exit code 2). Fix (about 15 minutes, Claude can walk you through it): Google Cloud console, signed in as onesmallclick@gmail.com: a project, enable the Drive API, an OAuth client of type "Desktop app"; then `rclone config` › edit osc-drive › paste the client id and secret › re-link. Steps: https://rclone.org/drive/#making-your-own-client-id
- [x] Make the social accounts (Nav, 6 Dec; links in docs/plan.md "O1").
- [ ] AdSense: review requested again 29 Dec. Watch onesmallclick@gmail.com and AdSense › Sites. If approved: 9b. If turned down: keep the journal going and ask again around late February.
- [ ] OK the four later trails' arrival lines (ask Claude to show them; not needed before the end of April).
- [ ] Phone checks for the 22-28 Dec releases: /tour, /faq, /about, /journal, a milestone page, a made-up address showing "Lost in space", the Start pushing button on /, the speed line on /play, and on /kit the Salt-glow sky, the Basalt paint and the four trails.
- [ ] 1-2 more journal posts in your own words, and the launch clips.
- [ ] Mid-February: check in Search Console that most content pages are indexed.
- [ ] Wait for the MSSS and Dawn replies about the two postcard photos (docs/postcard-photos.md). No replies yet (6 Dec, prompt 170).
- [ ] Check the crew-email opt-in wording against UK rules (PECR/GDPR): the ICO's direct marketing checklist (ico.org.uk), against the opt-in box, the emails' footer and the privacy page. Claude isn't a lawyer.
- [ ] **O1 checks (deployed):** footer, profile and How to play social links on a phone; /admin sign-in as onesmallclick@gmail.com; mail to support@ and privacy@ arrives and forwards; after 00:05 UTC a test "Report a bug or idea" produces the digest (or call `POST /api/admin/digest-test` while signed in to /admin; there's no button yet). Uploads and ADMIN_EMAILS are done.

## Build, in order
Done and live: everything up to AD1a-c, J1-J3, the darker landing button, Ceres's and Vesta's cosmetics and the four later trails (docs/changelog.md).

1. [ ] **To 10 Jan:** nothing to build (Nav's jobs are under "Nav to do").
2. [ ] **11-15 Jan, rehearsal prep (Claude):** check-burn, check-arrival, check-rewards, check-crew-sends, check-sound-moments, check-cosmetics, check-crew-rewards, check-goal, check-broadcast and check-push; one local "Start the landing burn now" run from 60 minutes all the way to OSC-2; a read-only look at the live /admin Game tab; report and wait for Nav's OK before fixing anything; `npm run backup -- pre-rehearsal`. Nav announces the rehearsal and, optionally, sends a Friday in-game message.
3. [ ] **Sat 16 Jan, 19:00-20:00 UK:** the live Mars rehearsal (docs/rehearsal.md).
4. [ ] **17-24 Jan:** fix what broke; Claude drafts the journal post "The dress rehearsal" for Nav to rewrite.
5. [ ] **25-29 Jan, launch week, no new features:** a fresh full backup, the live load test (Nav's OK), the launch checklist on a real phone (docs/launch-checklist.md), the launch posts ready.
6. [ ] **Sat 30 Jan, 00:00 UTC: launch** ("Launch day" below).
7. [ ] **February:** watch and fix (/admin Stats and Flags, bug reports, the journal). Mars ~1 Mar, Ceres/Vesta ~end of March.
8. [ ] **EG: Europa and Ganymede** (docs/plan.md "EG"): plan in February, build in March, live before the crew reaches Jupiter (~end of April). Then Saturn and Titan.
9. [ ] **9b** once AdSense approves: the four dashboard steps (docs/plan.md "Phase 9b as built"), Nav approves content/ads.json, ads on.
10. [ ] **Later, after launch:** F3 (hold for a slow burn), A3, Q2-Q6, E5; each planned first. Optional engine strips (about 20 PixelLab generations; 5 ready on 1 Jan, plus 5 a night up to 20). Load only the current leg's content before many legs exist.
11. [ ] **Only if there's time (Impeccable leftovers):** a shorter empty Your fleet line ("Nothing yet. What you buy in the Shop shows up here."); re-measure first paint; the phone "idling" nudge.

## Launch day (Saturday 30 January 2027)
- If the date moves: change `endsAt`, `launchLabel`, `launchShort` and the dates in `body`/`badgeHowGuest` in content/beta.json, then deploy.
- At 00:00 UTC: `npm run backup -- pre-launch`, then /admin › Game › Danger zone › Launch wipe › Open, tick that you've backed up, type WIPE EVERYTHING. Check: day 1 and 0 km, log says "Launch day", profile has only Early Beta, empty leaderboard, no banner.
- Nav writes a "Launch day" journal post.
- Redeploy once after `endsAt` (How to play drops its early-access box).
- Day after: check the 00:05 UTC daily save state ran (Workers Logs "daily save state").

## How-tos
- **Deploy:** only when Nav says "deploy" in that message. If data changes: `npm run backup -- <label>` from Git Bash (it uploads to onesmallclick@gmail.com › Drive › "OneSmallClick backups (automatic)" by itself and checks it; exit code 2 means the upload didn't happen: tell Nav), then `npx wrangler d1 migrations apply onesmallclick --remote`. Then push main to the `live` branch (`git push origin origin/main:live`): Cloudflare Workers Builds builds and deploys every push to `live` in under a minute (prompt 334; settings in the dashboard: Worker onesmallclick › Settings › Builds; previews off; pushes to `main` deploy nothing). Check the build succeeded, then tag `<phase>-live`. `npm run deploy` from the home computer still works as a fallback; push the same commit to `live` afterwards so the branch always matches the site. A busy Probe keeps old code up to ~5 minutes.
- **Before each new leg:** `npm run check-leg <stop>` for both branches; content (milestones, facts, detours) checked and approved, art, postcards, previews, upgrade names, planet tech wired (Ganymede safeAuto, Enceladus pingCredits, Arrokoth postcardCredits, Titania nightTapCredits are not yet).
- **PixelLab:** the daily bonus gives 5 generations a night, banked to 20 (20 ready on 28 Dec; the trial's own 40 are used up), one job at a time. `edit_image` is 10 for up to 16 sprites of 64px at once; `animate_image` ~1 for a 64px sprite. What's left to make, with prices: docs/art.md. animate_image alone can't add an engine flame to a finished sprite (tried prompt 227); the new probes use the blue flame sheet at their nozzle (ProbeArt NOZZLE). Back up masters to Drive (OneSmallClick › Sprites).
- **Claude Code cloud sessions (from prompt 320):** the build and the live page checks work (run the checks with `NODE_USE_ENV_PROXY=1`). There's no real `.dev.vars` or rclone there (for the local checks, make one with test values, then `node scripts/make-vapid.mjs` adds a push key pair for local tests only), so `npm run backup` runs on Nav's own computer. Deploy by pushing to `live` (above), never with `npm run deploy` there: the asset upload signs itself with a one-off key, the session's proxy swaps it for the saved Cloudflare token, and Cloudflare answers 401. The token does work for reading builds and deployments. Tags can't be pushed from a session either (GitHub answers 403): `header-c-live` (commit `29d45ee`), `map-log-live` (commit `471d5db`) `planets-live` (commit `5668ba7`), `page-colours-live` (commit `360b3d3`) `ranks-live` (commit `d5b6828`), `share-window-live` (commit `fc427bf`) `map-motion-live` (commit `b8362c7`), `facebook-live` (commit `9b282a6`), `cabin-live` (commit `e2a54be`) `first-visit-live` (commit `2c605aa`), `landing-title-live` (commit `34acf1e`), `discord-invite-live` (commit `db19eef`), `flight-school-live` (commit `1573b5f`), `upgrades-live` (commit `b98fc85`) and `admin-frame-live` (commit `3afe8cc`, `admin-overview-live` on 525db59, `admin-people-live` on e95cfca, `admin-messages-live` on 60728ce, `admin-game-live` on 01042d7, `goal-bonus-live` on 6fbb5fb) still need pushing from the home computer.
- **Another computer:** `git pull`, `npm install`, copy `.dev.vars` by hand, `npx wrangler login`.

## Known quirks (fix only if they bite)
- Restoring the probe to before an arrival doesn't undo D1's leg records; the runbook (section 3) covers it.
- While maintenance freezes the game, the vote and burn countdowns on screen keep ticking (the server corrects them).
- Undoing a merge leaves the guest's recruits with the account.
- A device that signs out and plays as a guest the same day still adds those km to the account's day.
- Load only the current leg's content once Jupiter's is added (each leg adds ~6 kB gzipped).
- With a small crew, each tap moves the probe about 3x its "+119 km" (self-balancing thrust, decision 4; crewFactor about 3.2 with one player). Not a bug. Open idea, needs Nav's OK, not planned: show the boosted km in the tap's float.
