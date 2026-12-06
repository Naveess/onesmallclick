# To do

What's left, in the order it's needed. Rewritten 2026-11-25 (prompt 86): finished items are gone from here, and their history is in docs/changelog.md (one line per phase) and docs/plan.md (each phase's status). Tick items off as they're done, or move them into docs/plan.md when they become a phase.

## Start here (6 Dec 2026, prompt 167: handoff for a new chat; this prompt saved as 168)
- **Live:** https://onesmallclick.io, version `6c835f0f` (tag `a2b2-live`, deployed prompt 167, migration 0025). workers.dev and www 301 to it. Run `git pull` first: other sessions push here too. main was at `c2bc1d5`, clean and pushed.
- **Done today (6 Dec, prompts 143–167):**
  - **Domain:** onesmallclick.io bought, connected (custom domains in wrangler.jsonc, `workers_dev: true` kept) and the redirect live; Turnstile and the Google OAuth client updated; Google branding links switched; link previews checked with microlink.io (a 192px icon added).
  - **Workers Paid on; email sign-in live** from signin@onesmallclick.io (checked on Nav's phone).
  - **privacy@onesmallclick.io** forwards to Nav's Gmail (Email Routing rule; tip: a Gmail filter `to:privacy@onesmallclick.io` › Never send it to Spam). The privacy, terms and contact pages give it.
  - **Google Search Console** verified (TXT record at @: never delete it). **AdSense:** site added, ownership by `ads.txt` (live), **review requested** (prompt 159); no ad script loads yet.
  - **8d-1 live** (migration 0024): crew emails' opt-in, one-click unsubscribe, /admin › Messages › Crew emails. Checked by Nav (prompts 160–161).
  - **PixelLab round** (prompts 163–164): picks saved in public/sprites/, not wired in yet (Nav's picks: heliopause 15, fleet 44-48, comet 49).
  - **A2b-2 live** (prompts 165–167, migration 0025): announcements from /admin › Messages › Announce to everyone: a banner (start/end, Take it down), a News push broadcast (the 4th alert switch, counted in the 3 a day), a Discord post. Templates in content/announce.json, approved by Nav as drafted. Code: shared/announce.ts, worker/announce.ts, src/pages/admin/Announce.tsx; check: scripts/check-broadcast.mjs.
- **Nav to do:**
  - [ ] Upload `d1-onesmallclick-2026-12-06-1352-pre-8d1.sql.enc` to Drive if not done yet (pre-a2b2 is already there).
  - [ ] Check A2b-1 on /admin with a test account (a message with a small gift: envelope count, Collect, Undo; an everyone message without a gift, then Withdraw).
  - [ ] Try A2b-2 live: /admin › Messages › Announce to everyone (a banner, then Take it down; a push to yourself with News on; a Discord post).
  - [ ] Watch for AdSense's review email. After approval: 9b (the consent message, the ad slots, the privacy page for ads).
- **Next to build, in order (before launch on 15 Dec, then after):**
  1. **A2c (next, prompt 169):** the Flags queue, Report name on the leaderboards, the name blocklist (before launch: the first real crowd). The design is in docs/plan.md, the A2 section ("2. The Flags queue", the Report name and blocklist bullets, "5. Feedback and Flags together"; decision 17: generated names only at launch). Start by explaining the plan (likely split A2c-1/A2c-2 if big) and wait for Nav's OK. Next migration 0026.
  2. **8d-2:** the halfway, landing burn and arrival emails (after launch, before the first halfway). The plan is in docs/plan.md "8d-1 status" (last bullet) and "8d: Crew emails".
  3. **H:** home v3 (decisions 42–44 first; design group 3). H1 before launch if there's time.
  4. **9b:** AdSense once approved; the live load test (docs/load-test.md) if Nav OKs it.
  5. **G2** (sharing on the home), then 2c (cosmetics, after PixelLab art).
  - Any time: wire the PixelLab art in (replacing the code-drawn versions in mapArt.ts, flightArt.ts, rewardArt.ts); the fleet and lucky comet go in with H2/H3.
  - Start each by explaining the plan and waiting for Nav's OK (CLAUDE.md "Way of working").
- **Deploying:** Claude runs `npm run deploy` only when Nav says "deploy" in that message. Before a deploy that changes data: `npm run backup -- <label>` from Git Bash, upload the `.enc` to Drive (folder "Backups (encrypted)", id 1l2eQYh0pMyB5D_yzXMWQUWVNIWC8ILw3; the connector takes a `sha256:<hash>:<path>` file reference), then `npx wrangler d1 migrations apply onesmallclick --remote`. Tag each release (`<phase>-live`). A busy Probe keeps its old code up to ~5 minutes after a deploy.
- **Backups:** latest `d1-onesmallclick-2026-12-06-1706-pre-a2b2.sql.enc` (prompt 167, on Drive). Code, docs and tags on GitHub; art in Drive (OneSmallClick › Sprites). PowerShell can't find openssl: use Git Bash.
- **Carrying on from another computer:** `git pull` (or clone Naveess/onesmallclick), `npm install`, and copy `.dev.vars` across by hand (secrets; never in git). `npm run deploy` only needs `npx wrangler login`.
- **Older checks done:** A1b and A2a on the live /admin (prompt 136); template texts approved (prompt 140).
- **Next prompt 169, next migration 0026.**

## Launch day (15 Dec 2026, may move)
- [ ] **If the date moves:** change `endsAt`, `launchLabel` and `launchShort` in content/beta.json, and the date in its `body` and `badgeHowGuest` lines ("15 December", "15 Dec"), then deploy. Early Beta badges are given until `endsAt`, and the banner shows until then.
- [ ] **At launch (00:00 UTC, when `endsAt` passes):** back up D1 (`npx wrangler d1 export onesmallclick --remote --output ../onesmallclick-backups/d1-onesmallclick-<date>-pre-launch.sql`).
- [ ] **Run the wipe:** /admin → "Launch wipe (phase B2)", type WIPE EVERYTHING, confirm. Then check: the home shows mission day 1 and 0 km, the log says "Launch day", your profile has only Early Beta, the leaderboard is empty, the banner has gone.
- [ ] **Redeploy once after `endsAt`** so How to play drops its early-access box (the content pages are built at deploy time).
- [ ] **Before launch, if possible:** A2b and A2c (the admin panel's messages and flags), H1 (the new home layout, since launch brings the most new players) and 8d's opt-in box (so launch-day sign-ups can opt in to crew emails). G1's sign-in nudges are already live.

## Checks for Nav (live now)
- [x] **B1:** the early-access banner on a phone (prompt 87: looks fine).
- [x] **2a, 2b and E2:** approved from screenshots of a local copy (prompt 92). The live versions show at the Mars arrival after launch.
- [x] **Publish the Google sign-in app** (done by Nav 25 Nov, prompt 89): it's In production, so anyone with a Google account can sign in. It only asks for "openid email", so it needs no verification. Branding (prompt 88): no logo for now (a logo makes Google require verification); the home page, privacy and terms links are the workers.dev ones. After the domain move, add onesmallclick.io as an authorised domain and switch the links; the logo (`design/brand/logo-120.png`) can go on then, with verification. Email sign-in stays off until payday.
- [x] **Older checks (19–20 Nov):** "Back to the mission" on the account page, and the click count surviving a reload: screenshots sent (prompt 91), both fine.

## Payday (from Monday 30 Nov): domain, Email Service and Workers Paid

### 1. Setup (Nav)
- [x] **Buy onesmallclick.io** (Nav, prompt 143; .com is taken; .co.uk reads as UK-only).
- [x] **Add it to Cloudflare** (Active, prompt 146) as a zone (already one if it was bought through Cloudflare Registrar; otherwise add the site and change the nameservers at the registrar, then wait for "Active").
- [x] **Turn on Email Service for onesmallclick.io** (Nav, prompt 152: Email Sending at the top level, no subdomain; Email Routing too; DNS checked: MX and DKIM on cf-bounce, MX on the root, DMARC p=reject): Compute › Email Service › Email Sending › **Onboard Domain** › onesmallclick.io (prompt 149: not done yet, the page says "No zones found"). Cloudflare adds the records itself (MX, SPF and DKIM on `cf-bounce.onesmallclick.io`, and DMARC), usually live in 5–15 minutes.
- [x] **Switch on Workers Paid** (Nav, prompt 152) ($5/month). Since 24 Nov 2026 Email Sending works on the Free plan, **but only to verified addresses in your own account**, so sign-in emails to players still need Paid (3,000 emails a month included, then $0.35 per 1,000). Launch traffic needs it too.

### 2. The domain move (Claude, after step 1; Nav does the dashboard steps Claude lists)
- [x] **Nav, before the code change** (done, prompts 145-146): add `https://onesmallclick.io` to the Google OAuth client (Authorised JavaScript origin, and redirect URI `https://onesmallclick.io/api/auth/google/callback`; keep the workers.dev ones until the move is checked), and onesmallclick.io to the Turnstile widget's hostnames (below).
- [x] **Claude: the custom domain in wrangler.jsonc** (prompt 146, version 030a4342; checked: home, pages, crew links, /api/session, the live socket (101) and the Google sign-in hand-off with the new redirect address all work on onesmallclick.io; www serves the same site; `workers_dev: true` added after the first deploy turned workers.dev off for about two minutes; no sitemap yet, so no Sitemap line) (`routes` with `custom_domain: true` for onesmallclick.io and www.onesmallclick.io; Cloudflare makes the DNS records and certificate), `SITE_URL` changed to https://onesmallclick.io (Discord links, push), a Sitemap line in robots.txt, then deploy and test both addresses.
- [x] **Claude: redirect workers.dev and www to onesmallclick.io** (prompt 148, version b047c016, tag redirect-live: pages get a 301 to the same path on onesmallclick.io; `/api/*` is left alone so open tabs keep working; `run_worker_first` is now `/*` minus the static folders). Cloudflare does NOT do this by itself: the Worker sends a 301 for pages on any other host. Only after the new address is checked. Note: only `run_worker_first` paths reach the Worker, so the redirect needs `run_worker_first: true` (or a host check that covers the static pages); www could instead be a Redirect Rule in the zone. Installed apps and alerts made on workers.dev then open the new address (players may need to install again).
- [x] **Add onesmallclick.io to the Turnstile widget's hostnames** (Nav, prompt 145), or Ping and votes fail there.
- [x] **Add the new address to the Google OAuth client** (Nav, prompt 145; checked on a phone, prompt 148).
- [ ] Guests start fresh on the new address (cookies belong to the old one). Accounts just sign in again. That's fine before the 15 Dec wipe.
- [x] **Nav: check onesmallclick.io on a phone** (prompt 148): Google sign-in, a Ping (Turnstile) and /admin sign-in all work.
- [x] **Check crew-link previews** (Nav, prompt 149, with https://microlink.io/tools/sharing-debugger, free and shows WhatsApp, Facebook, X and more): image, title, text and onesmallclick.io all show. Its one note, the 64x40 icon, is fixed by a 192px icon link (index.html and the content pages), **LIVE prompt 153**.
- [x] **Google sign-in branding** (Nav, prompt 149): switch the home, privacy and terms links to onesmallclick.io (the logo can go on then, with verification).

### 3. Email sign-in goes live (Claude)
- [x] Add the `send_email` binding and `EMAIL_FROM` (see wrangler.jsonc), deploy, and test an email link on Nav's phone. **LIVE prompt 153** (version 281729a4; binding EMAIL, allowed sender signin@onesmallclick.io only; `EMAIL_FROM` signin@onesmallclick.io; `/api/session` says `emailSignIn: true`); checked by Nav on a phone, prompt 154.
- [x] **privacy@onesmallclick.io** (works, prompt 161: a test from another address arrived (in Spam at first, marked Not spam); Routing set up by Nav, prompt 152; `CONTACT_EMAIL` switched, **LIVE prompt 153**; **prompt 159: a test email BOUNCED, "550 5.1.1 Address does not exist"**: Email Routing is on (MX records are there) but there's no rule for privacy@. Nav: Email Routing › Routing rules › Create address `privacy` → send to the verified Gmail; then test again. **Prompt 160:** rule added; Cloudflare's log shows Forwarded. A test from Nav's own Gmail doesn't show in the inbox (Gmail drops a forwarded copy of your own sent mail); a test from another address sent, result to confirm): set up where it forwards (Email Routing), then switch the privacy, terms and contact pages from the Gmail address to it (`CONTACT_EMAIL` in scripts/build-pages.mjs).

### 4. 8d: Crew emails (Claude; docs/plan.md "8d: Crew emails")
- [x] **Set up the crew sender** (prompt 159: the `CREW_EMAIL` binding, allowed sender crew@onesmallclick.io only, and `CREW_FROM`; no dashboard step: the domain is already onboarded).
- [x] **Decisions 22–25 approved** (prompt 91): crew@onesmallclick.io, the top 10 named (km / miles), existing accounts asked once.
- [ ] **Build 8d:** (**8d-1 built prompt 159**: the opt-in box, the account switch, the home card, one-click unsubscribe, /admin counts and test send, the privacy section; **8d-2 still to do**: the three emails, batched sending, /admin previews) the opt-in box and toggle, one-click unsubscribe, the halfway, **landing burn** (prompt 85: "the final burn has started, join the final push"; the Probe's `onBurnStart()` hook) and arrival emails, batched sending, /admin previews and test sends.
- [ ] **Check the opt-in and email wording** against UK rules (PECR and GDPR). Claude isn't a lawyer.
- [ ] **Privacy page:** crew emails and how to stop them.

### 5. Phase 9b (docs/plan.md, phase 9)
- [ ] **AdSense** (Nav has an account, prompt 91; **site added prompt 157**, publisher `ca-pub-2495070274777193`; ownership by **ads.txt**, not the code snippet, so no ad script loads before the consent message exists: `public/ads.txt` LIVE prompt 158, version dc6801d9; Nav: Verify (Ads.txt snippet), then Request review): add onesmallclick.io to it after the domain move, then the ad slots with the consent message, and the privacy page updated for ads.
- [ ] **The live load test** (docs/load-test.md), if Nav OKs it.
- [ ] **The launch checklist** on a real phone (docs/launch-checklist.md).

## Build phases still to do (in order)
- [x] **M (miles) is live** (prompts 103–104, version `7746bc10`, tag `m-live`; docs/plan.md "M: Miles status"). Next: Q1 (decisions 29–32 first), then G2.
- [x] **D: desktop layouts are live** (prompts 99–102, version `3c1bb51c`, tag `d-live`; docs/plan.md "D: Desktop layouts"): 1o, 1k and 1n desktop match the design, and the landing burn has its dusk sky.
- [x] **G1 is live** (built prompt 93, deployed prompt 94: encrypted backup pre-G1 in Drive, migration 0017 `--remote`, version `48bfb759`, tag `g1-live`). Next, in order: ~~the NASA postcard photos~~ (live, prompt 98), M (miles), **Q1 (the first five, added 25 Nov)**, **A1 and A2 (the admin panel, added 25 Nov)**, then G2.
- [ ] **G** (the full plan): the Invite crew button and Bring your crew card, the share nudge, sign-in nudges for guests (now also "sign in for the Early Beta badge" until launch), and the /admin Players card. Check as a guest and signed in, on a phone and a laptop: at most one toast a day, nothing in safe mode or the final 60 seconds. After a week, read the Players and K-factor cards and keep what works.
- [x] **Q1a is live** (prompt 105, version `0b44dac0`, tag `q1a-live`; docs/plan.md "Q1a status"): times in each player's own timezone, the daily crew goal, and "Report a bug or idea" (migration 0018). Decisions 29–32 approved.
- [x] **Q1b: install as an app with opt-in notifications (signal final hour, landing burn, vote closing), and the Discord bot.** Nav made the Discord server and webhook and set `DISCORD_WEBHOOK_URL` (prompt 107); the invite link is https://discord.gg/JPEree2vZF (never expires, prompt 112; in content/community.json). **Q1b is live and checked (prompts 112-118):** Nav confirmed the /admin test post reached #mission-log and the iPhone Add to Home Screen steps work. A real test alert arrived on Nav's phone too (prompt 119).
- [ ] **H: Home v3** (docs/plan.md "H"; Nav, 26 Nov): design group 3 (3a phone, 3b desktop), ideas from Cookie Clicker. H1 layout and readability, H2 the shop dock, Shop column and Your fleet, H3 the news ticker (this is Q4's live crew ticker) and the lucky comet. After A2b and A2c (Nav, prompt 135). Decision 41 is decided; 42–44 first. Sprites in design/sprites/v3/ (drawn in code; PixelLab versions later).
- [ ] **A1 and A2: the admin panel, before launch** (docs/plan.md "A"; Nav, 25 Nov), after Q1 and before G2. Decisions 33-35 approved (prompt 120); A1 is split into A1a (live, prompt 121), A1b and A1c:
  - A1: admin sign-in (your Google account plus `ADMIN_KEY`), find any player, the player page, fixes (reset, set values, add or remove rewards, name, country, merge, export, delete), save states for every player and the probe (R2), restore with a before-and-after view, the emergency rollback, maintenance mode and docs/runbook.md;
  - A2: warn, time out, hide from boards, ban, the Flags queue, "Report name", the name blocklist, messages (inbox, banner, push, Discord, templates, gifts), and the crew rules on the terms page.
  - [x] **A1a is live** (`ace47a54`, tag `a1a-live`): admin sign-in, the Players tab, the player page, the admin log.
  - [x] **A1b-1 (LIVE 26 Nov, prompt 128, `d6399cce`):** the fixes, player save states in R2 (bucket `onesmallclick-snapshots` created), Undo, export, name history (docs/plan.md "A1b-1 status"). 
  - [x] **A1b-2 (LIVE 26 Nov, prompt 128, `d6399cce`):** compare and restore, daily and big-moment save states, merge a guest, move a device (docs/plan.md "A1b-2 status").
  - [ ] **Left over from A1b (later, small):**
    - After the first live night, check the 00:05 UTC daily save state ran (Workers Logs: "daily save state"; or the Players page's save states). On the free plan a big crowd could hit the 10 ms CPU limit; Workers Paid (from 30 Nov) lifts it. If it fails, that day is just missing.
    - ~~A Save states tab for the whole game~~ (built in A1c-1).
    - A1c-1: restoring the probe to before an arrival doesn't undo D1's record of that leg (missions row, crew list, stamps), and the crew are paid the arrival rewards again when it re-arrives. docs/runbook.md section 3 says what to do; automate only if it ever happens.
    - A1c-2: while frozen, the vote's and the landing burn's countdowns on screen keep ticking (the server moves them later when it ends, and the banner explains). Freeze them on screen too if it confuses anyone.
    - A1c-2: the first time maintenance is used live, check the banner on a phone and that the signal deadline moved (Game tab).
    - Local checks: check-goal (like check-nudges) needs a fresh local game; run check-wipe first if it fails.
    - Undoing a merge leaves the guest's recruits with the account (rare; move them by hand in D1 if ever needed).
    - Known quirk (since 8a): if a device signs out (or is merged or moved) and plays as a guest the same day, those km still add to the account's row for that day. Harmless before launch; fix with A2 if it matters.
    - Opening one player from a daily file downloads the whole day's file; fine for hundreds of players, slow for tens of thousands (split the file by key prefix then).
  - [x] **A1c (LIVE 26 Nov, prompt 131, `c042d4a4`):** the game's save states, maintenance mode, the probe rewind, docs/runbook.md. The one-button rollback of both the probe and D1 waits until after launch (the runbook does it in two steps until then).
  - [ ] **A2:** decisions 36-40 and 45 decided (prompt 133). A2a (moderation) LIVE (prompt 135, `c8f57d04`); A2b (messages: inbox, banner, push, Discord, templates, gifts) and A2c (the Flags queue, Report name, the name blocklist) next.
- [ ] **A3, after launch:** the Game tab, feature switches, the Health tab, the full Log tab, and Feedback and Flags together.
- [ ] **Q2–Q6, after Q1:**
  - Q2: settings, the first-visit guide, haptics and sound;
  - Q3: random space events, the daily quiz, the postcard album, and a seasonal cosmetic for December (with or after 2c);
  - Q4: emoji cheers (the live crew ticker is built in H3);
  - Q5: retention (D1 and D7) in the Players card, and error alerts;
  - Q6 (after launch): science objectives, Season 2 and a supporter tip jar.
- [ ] **E4b part 2c: cosmetics** (skies, THRUST trails, probe paints; unlocked at arrival, picked on the profile). Needs the art below; Mars's (Mars-dust sky, Red dust trail, Gold foil paint) before the first arrival, about mid-January.
- [ ] **Jupiter's content** (E3 pipeline, before the Ceres/Vesta arrival, about mid-February): 4–6 milestones, 30 facts and 8+ detours, all NASA-checked, for Nav to approve. Then Europa and Ganymede, and so on, a leg ahead. `npm run check-leg <stop>` lists what's missing.
- [ ] **Wire the planet tech kinds that aren't yet:** Ganymede's safeAuto, Enceladus's pingCredits, Arrokoth's postcardCredits and Titania's nightTapCredits (shared/tech.ts and the Probe), before those legs. `check-leg` fails them until then.
- [ ] **E5: later ideas** (docs/plan.md): monthly country trophies, streamer mode, chiptune sound and the rest. Each gets its own plan first.

## PixelLab art still to make
**6 Dec round DONE (prompts 163–164, 20 generations spent; bank empty, +5 a night):** Nav's picks are saved by `scripts/pixellab/save-6dec-round.py`, at native size (cropped, never scaled; sizes differ from the code-drawn targets below, so the wiring phase sets each display size):
- `public/sprites/<stop>.png` for Ceres, Vesta, Ganymede, Titan, Enceladus, Uranus, Miranda, Titania, Neptune, Pluto, Arrokoth and the heliopause, plus `heliopause-ring.png` and `probe-ring.png`.
- `public/sprites/stamps/<stop>.png` for all 15 stops but Mars, plus `stamps/branch.png`: kept at **32×32** (the passport shows stamps at 32×32, like Mars's `mars-32.png`; halving to 16 lost too much).
- `public/sprites/flight/` (flame-1…4, comet, sun, vesta-small, belt-asteroid, belt-kuiper), `fleet/` (cold, ion, sail, hands, chant, comet-lucky), `medals/` (gold, silver, bronze), `trails/` (red-dust, aurora, ring-dust, geyser-plume, fairy-light). The badge style put a dark disc behind these; the script cut it out.
- Masters: all 80 candidates in Drive (OneSmallClick › Sprites › `pixellab-2026-12-06-masters.zip`) and in `Documents\onesmallclick-backups\pixellab-2026-12-06\`.
- **Still to make from items 2–3:** nothing; item 7 (medals) and 8 (fleet, comet) have PixelLab versions now too. Next: night 2's engine loops (item 1).

**Round planned 6 Dec (20 banked generations, before A2c; the hub's "Now" stage has the prompt):** batch 1 (item 2, the map and reveal art, 16 at 64px, 10 generations; the two spare slots are second tries at Arrokoth and the heliopause) and batch 2 (item 3, 64 at 32px, 10 generations: the 15 stamps and second tries, the branch icon, the flight view's bits, the home v3 fleet and gold comet (item 8), the medals (item 7) and five trails). Then 5 a night: night 2, the OSC-2 loops (item 1) and 3 later loops; nights 3–4, the other 6 loops (item 5). A v3 loop at 64px makes 8 frames, so switch the engine loop code from 5 frames to 8.

Free plan: 5 generations a night, banked up to 20, one job at a time. **About 31 generations in all (6–7 nights).** Prices checked 25 Nov, and again 6 Dec (unchanged):
- a `create_1_direction_object` batch costs 10 (64 items at 32px or less, or 16 items at up to 64px);
- an `animate_object` engine loop costs 1 (4 or 8 frames only, not 5);
- a 512×512 `create_image_pro` image costs 25 and won't tile.

Back up every master to Drive (OneSmallClick › Sprites). File names are the ones `npm run check-leg` looks for.

**For the first arrival (Mars, about mid-January), in this order:**
1. [ ] **OSC-2 engine loops:** Ceres Hopper and Vesta Surveyor (`public/sprites/thruster-<probe id>-sheet.png`). 2 generations. The code expects 5 frames like OSC-1's: switch it to 4 or 8 when these arrive (src/sprites.ts and `check-leg`).
2. [ ] **Map and reveal art, one 16-item batch at 64px (10 generations):** Ceres 38, Vesta 34×29, Ganymede 54, Titan 50, Enceladus 34, Uranus 54, Miranda 30, Titania 36, Neptune 54, Pluto 38, Arrokoth 46×28, Heliopause, plus spare slots for the heliopause ring (58) and the probe-position ring (36) (`public/sprites/<stop>.png`). They're drawn in code now (src/game/mapArt.ts, flightArt.ts).
3. [ ] **16×16 icons, one 64-item batch at 32px (10 generations), then reduce to 16px:** a passport stamp for every stop but Mars (Ceres, Vesta, Jupiter, Europa, Ganymede, Saturn, Titan, Enceladus, Uranus, Miranda, Titania, Neptune, Pluto, Arrokoth, Heliopause) and a "branch not chosen yet" icon (`public/sprites/stamps/<stop>.png`); in the same batch, the flight view's bits (exhaust flame frames, the comet 18×5, the Sun 20×20, small Vesta 16×14) and the asteroid- and Kuiper-belt strips.
4. [ ] **Mars cosmetics (free, no generations):** the Mars-dust sky as a recolour of `nebula-tile.png` (a big tile costs 25 and wouldn't tile), the Red dust trail (32×8) and Gold foil paint (OSC-1 repainted, 64×40), drawn in the free pixelart workbench.

**Later, a leg ahead of each arrival:**
5. [ ] **Engine loops for the other nine probes:** Europa Lander, Ganymede Orbiter, Titan Glider, Plume Diver, Cliff Climber, Titania Lander, Heart Lander, Snowman Flyby, Long Voyager. 9 generations, 1 each.
6. [ ] **The other cosmetics (free, workbench):** skies (Salt-glow, Storm-band, Orange-haze, Deep-blue storm, Interstellar) as recolours of the nebula tile; trails (Aurora, Ring-dust, Geyser-plume, Fairy-light; default blue sparks) as 32×8 strips; paints (Basalt-grey, Ice-crack, Side-spin teal, Patchwork, Heart, Snowman-red) as 64×40 repaints. The list is in content/campaign.json (`cosmetics`).
7. [ ] **Tidy the medals** (Gold, Silver, Bronze, 10×15) in the free workbench and swap them into src/game/rewardArt.ts.
8. [ ] **Home v3 sprites (phase H, free in the workbench or part of a 32px batch):** the five fleet sprites (cold-gas jets 11×10, ion drive 10×10, solar sail 11×9, steady hands 10×10, crew chant 8×9) and the lucky comet (18×5, gold). Code-drawn versions are in design/sprites/v3/; keep the sizes.

**Not PixelLab (Claude, free):**
- [ ] **Link previews for Ceres and Vesta:** two Destination file images and nine milestone images (`npm run check-leg ceres` / `vesta` lists them), by adding lines to scripts/make-previews.mjs.
- [ ] **The map share card**, 1080×1080 (in code, like the fact card).
- [ ] **UI icons, 9×9:** map, flag, share, close, exported to SVG like the other ten in `design/icons/`.
- [x] **Postcard photos: real NASA photos** (prompts 91, 95-97). Picked by Nav from contact sheets, wired in (prompt 97) and live (prompt 98, version 9550bc10, tag `postcards-live`): every Mars, Ceres and Vesta milestone and each landing postcard, with its credit (docs/postcard-photos.md). Still open: ~~Nav sends the MSSS request~~ (sent 26 Nov, prompt 136; waiting for a reply) (the msss.com Request Info form, "Image/Data Use Rights"; Mars 5 swaps to Curiosity's sunset, PIA19400, if they say yes) and ~~the Dawn request~~ (MPS press office; sent 26 Nov, prompt 137; waiting for a reply); both drafts are in docs/postcard-photos.md. Each new leg needs its photos before `npm run check-leg` passes.

## Clean-ups (Claude, small)
- [ ] **Delete `src/components/JourneyTrack.tsx` and `JourneyTrack.css`.** The flight view replaced them and was approved (prompt 33).
- [ ] **Whole-number scaling:** the campaign map and the desktop arrival (1k) show `mars.png` at half size. Use the 64px Mars instead.
- [ ] **Load only the current leg's content in the app** before Jupiter's (each leg's files add about 6 kB gzipped to the bundle).

## Decisions for Nav
- [x] **Off-computer D1 backups** (prompt 92): Cloudflare's Time Travel plus encrypted copies in Drive, kept 90 days (docs/plan.md, "Backups and retention"). First one uploaded 25 Nov.
- [ ] **Nav, from home: copy `BACKUP_PASSPHRASE` from `.dev.vars` into your password manager.** Without it the Drive backups can't be opened. (Claude made a random 40-character one; it's never been shown in chat.)
- [x] **The privacy page's backup lines are live** (since the Q1a deploy).
- [x] **Countries board: signed-in players only** (Nav, prompt 91, to promote signing up). Built with G1.
- [x] **The heliopause's distance:** 122 AU, where Voyager 1 crossed it (NASA, checked 25 Nov, prompt 91): 12,344.5 million km from Pluto, 11,653.6 million km from Arrokoth (content/campaign.json).
- [x] **Postcards: real NASA photos** (Nav, prompt 91). See "Postcard photos" under the art list.
- [x] **Miles:** the whole game and the emails (prompt 92): phase M in docs/plan.md.

## Before each new leg (about a week before arrival)
Run `npm run check-leg <stop>` for both branches (E3). Content must pass; the art list is the PixelLab to-do. New content goes in `content/milestones/<stop>.json`, `content/facts/<stop>.json` and `content/detours/<stop>.json` (copy Ceres's), with one import line each in `shared/content.ts`, and Nav's approval date in each file's `approved`.
- [ ] Both branches' probes, engine loops, map art and stamps.
- [ ] Upgrade names and descriptions for both probes (content/campaign.json).
- [ ] The planet tech wired for the stop (see "Build phases").
- [ ] 4–6 milestones, 30 facts and 8+ detours per branch, each checked against its source.
- [ ] Link previews for its milestones and Destination file.
- [ ] Cosmetic art and postcard photos.
- [ ] A social post: "Next stop: the crew decides".
