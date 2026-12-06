# To do

One flat list, in order. Tick items off or delete them when done; history lives in docs/changelog.md and docs/plan.md. Rewritten 2026-12-06 (prompt 169) to cut sub-tasks: finished items and the payday checklist are gone.

## Start here
- **Live:** https://onesmallclick.io, version `6c835f0f` (tag `a2b2-live`). `git pull` first: other sessions push here too.
- **Next prompt 170, next migration 0026.**
- Each build item starts with Claude explaining the plan and waiting for Nav's OK (CLAUDE.md "Way of working").

## Nav to do
- [ ] Upload `d1-onesmallclick-2026-12-06-1352-pre-8d1.sql.enc` to Drive (Backups (encrypted)).
- [ ] Copy `BACKUP_PASSPHRASE` from `.dev.vars` into your password manager (the Drive backups can't be opened without it).
- [ ] Try the admin messages live: a message with a gift (Collect, Undo, Withdraw), and Announce to everyone (banner + Take it down, a News push to yourself, a Discord post).
- [x] Make the social accounts (Nav, 6 Dec; links in docs/plan.md "O1").
- [ ] Wait for AdSense's review email (then 9b below), and the MSSS and Dawn replies about the two postcard photos (docs/postcard-photos.md).
- [ ] Check the crew-email opt-in wording against UK rules (PECR/GDPR). Claude isn't a lawyer.

## Build, in order
1. [ ] **O1: onesmallclick@gmail.com and a full backup** (now; Nav, 6 Dec): Nav's dashboard steps, then the full backup, backups to the new account's Drive from now on, support@ and privacy@, a daily feedback digest, /admin access and the social links (docs/plan.md "O1", decisions 50–52).
2. [ ] **A2c** (before launch): the Flags queue, Report name on the leaderboards, the name blocklist. Design in docs/plan.md, A2 section.
3. [ ] **L: the landing page** (before launch, before H1; Nav, 6 Dec): / says what the game is, the game moves to /play. Design group 4 in Claude Design first (prompt in the hub), then L1 (decisions 46–49, docs/plan.md "L").
4. [ ] **H1** (before launch if there's time): home v3 layout (decisions 42–44 first; design group 3). H2 (shop dock, fleet) and H3 (news ticker, lucky comet) after launch.
5. [ ] **8d-2** (after launch, before the first halfway): the halfway, landing burn and arrival crew emails (docs/plan.md "8d").
6. [ ] **9b** once AdSense approves: consent message, ad slots, privacy page for ads; plus the live load test if Nav OKs it.
7. [ ] **G2**: sharing on the home.
8. [ ] **Wire in the PixelLab art** (saved in public/sprites/, replaces mapArt.ts, flightArt.ts, rewardArt.ts) and **2c cosmetics** (Mars's sky, trail and paint before the first arrival, mid-January).
9. [ ] **Jupiter's content** (before the Ceres/Vesta arrival, mid-February): `npm run check-leg <stop>` lists what's missing.
10. [ ] **Later:** A3 (Game, Health and Log tabs), Q2–Q6, E5 ideas. Each gets its own plan first.

## Small clean-ups (Claude, any time)
- [ ] Delete `src/components/JourneyTrack.tsx` + `.css` (flight view approved, prompt 33).
- [ ] Campaign map and desktop arrival: use the 64px Mars instead of `mars.png` at half size.

## Launch day (15 Dec 2026, may move)
- If the date moves: change `endsAt`, `launchLabel`, `launchShort` and the dates in `body`/`badgeHowGuest` in content/beta.json, then deploy.
- At 00:00 UTC: `npm run backup -- pre-launch`, then /admin › Launch wipe, type WIPE EVERYTHING. Check: day 1 and 0 km, log says "Launch day", profile has only Early Beta, empty leaderboard, no banner.
- Redeploy once after `endsAt` (How to play drops its early-access box).
- Day after: check the 00:05 UTC daily save state ran (Workers Logs "daily save state").

## How-tos
- **Deploy:** only when Nav says "deploy" in that message. If data changes: `npm run backup -- <label>` from Git Bash, upload the `.enc` to Drive (folder id 1l2eQYh0pMyB5D_yzXMWQUWVNIWC8ILw3; connector takes `sha256:<hash>:<path>`), then `npx wrangler d1 migrations apply onesmallclick --remote`. Then `npm run deploy` and tag `<phase>-live`. A busy Probe keeps old code up to ~5 minutes.
- **Before each new leg:** `npm run check-leg <stop>` for both branches; content (milestones, facts, detours) checked and approved, art, postcards, previews, upgrade names, planet tech wired (Ganymede safeAuto, Enceladus pingCredits, Arrokoth postcardCredits, Titania nightTapCredits are not yet).
- **PixelLab:** free plan 5 gens a night, banked to 20, one job at a time. Batch of 64 at 32px or 16 at 64px = 10; an engine loop = 1 (4 or 8 frames; code expects 5, switch it); 512 image = 25 and won't tile. Still to make: OSC-2 engine loops (2), the other nine probes' loops (9). Back up masters to Drive (OneSmallClick › Sprites).
- **Another computer:** `git pull`, `npm install`, copy `.dev.vars` by hand, `npx wrangler login`.

## Known quirks (fix only if they bite)
- Restoring the probe to before an arrival doesn't undo D1's leg records; the runbook (section 3) covers it.
- While maintenance freezes the game, the vote and burn countdowns on screen keep ticking (the server corrects them).
- Undoing a merge leaves the guest's recruits with the account.
- A device that signs out and plays as a guest the same day still adds those km to the account's day.
- Load only the current leg's content once Jupiter's is added (each leg adds ~6 kB gzipped).
