# 171 · O1: onesmallclick@gmail.com and a full backup

2026-12-06

GOAL
Build O1 from docs/plan.md ("O1: onesmallclick@gmail.com and a full backup"). The game's own Google account, onesmallclick@gmail.com, becomes the home for every email, the Drive backups and the accounts behind the game. Do a full backup now. I've done (or will do) the dashboard steps listed there.

READ FIRST
- CLAUDE.md
- docs/todo.md
- docs/plan.md ("O1", decisions 50–52, "Backups and retention")
- docs/runbook.md
- scripts/backup-d1.mjs
- scripts/build-pages.mjs (privacy, terms and contact)
- worker/feedback.ts, worker/moderation.ts (appeals), worker/email.ts, worker/crewEmails.ts
- content/community.json, and where the Discord link is shown in the game

DECISIONS
50–52: approved as written in docs/plan.md.

DO
1. Pull main, then save this prompt in docs/prompts/ with the next number.
2. The full backup first, before any code. Make ../onesmallclick-backups/full-2026-12-06/ with:
   - npm run backup -- full (the encrypted D1 export);
   - the newest game save states (game/) and the newest daily player file (players/) from R2, encrypted with BACKUP_PASSPHRASE;
   - git bundle create onesmallclick-2026-12-06.bundle --all;
   - a zip of design/ and public/sprites/;
   - README.txt: what each file is, how to restore it (pointing at docs/runbook.md), and the names (never the values) of every secret and where each is set.
   Check that each encrypted file decrypts, then tell me the folder to upload.
3. Explain your approach for the rest, then wait for my OK. It covers:
   - the contact page listing support@onesmallclick.io and privacy@onesmallclick.io (privacy and terms keep privacy@);
   - the daily digest to onesmallclick@gmail.com of new feedback and appeals (a count and a link to /admin, no player details), from the existing sender and the Worker's 00:05 cron;
   - every social link in content/community.json (the list is in docs/plan.md "O1"), shown as text links next to Discord in the game's footer, on the profile and on How to play, each opening in a new tab with rel="noopener";
   - the backup docs pointing at the new account's Drive ("OneSmallClick backups");
   - telling me the ADMIN_EMAILS value to set.
4. Build it, with a local check of the digest and the pages.
5. When it's done: add a changelog line, update the plan and todo and CLAUDE.md, commit and push. Stop and give me the deploy command and the test list.

DON'T
- Put any secret value in git, the README or a chat message.
- Put player emails or device ids in the digest.
- Delete anything from the old Drive folder.
- Deploy until I say "deploy".
