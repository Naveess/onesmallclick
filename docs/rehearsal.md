# The Mars dress rehearsal: Saturday 16 January 2027, evening (UK)

Decided by Nav, prompt 312. At today's pace the beta probe would reach Mars around 12 February, after the launch wipe on 30 January, so it never would on its own. Instead we land it on purpose, live, with whoever turns up. The launch wipe still resets everything on 30 January. UK time is UTC in January, so the times below are both.

## The plan in one line
At 19:00, /admin's "Landing burn" control moves the probe an hour from Mars and starts the real landing burn. The probe lands at 20:00, and the arrival, medal, credits, stamps, the Ceres-or-Vesta vote and the next leg all run as they will after launch.

## The week before (Mon 11 to Fri 15 Jan)
- **Claude:** run the local checks for the big moments (check-burn, check-arrival, check-rewards, check-crew-sends, check-sound-moments) on the current code, and fix anything that fails. Then make a fresh backup: `npm run backup -- pre-rehearsal`.
- **Nav:** announce it. Discord, TikTok, Instagram, Reddit: "Saturday 16 January, 8pm UK: the first landing on Mars, live. Every tap counts double in the final hour." The time for 8pm UK in other places: 3pm New York, 12pm Los Angeles, 9pm Paris.
- **Nav (optional):** an in-game message from /admin › Messages, sent on the Friday: "Tomorrow, 8pm UK (20:00 UTC): OSC-1's landing burn at Mars. Every tap counts double in the final hour. Come and land it with the crew." (Wording yours to change.)

## On the night
1. **18:45:** sign in to /admin on a computer. Check the Game page: the probe is flying and nothing is stuck. If it's idle or in safe mode, the burn control wakes it.
2. **19:00:** Game page › **Landing burn**: minutes **60**, bar target as it is. Press "Start the burn", read what it says, then "Yes, start the burn". /admin takes a save state first, by itself, and links to it when it's done.
   - The probe jumps to an hour out, so the milestones it hasn't passed yet are all passed at once. Each one posts to the log and Discord, and players who turned them on get notifications. The crew emails (halfway, if it hasn't been passed yet, then the landing burn and the arrival) go to everyone who opted in. That's part of the test.
   - A rough landing is never a punishment, so the default target is fine even with a small crowd.
3. **19:00–20:00:** play on a phone, as a player. Watch the burn screen, double taps, the music, and the Discord posts.
4. **20:00: landing.** Check the arrival screen, the medal (Bronze, because the leg started more than 30 days earlier), the credits, the Mars stamp and cosmetics (the Mars-dust sky and the Red dust trail unlock), and the Ceres-or-Vesta vote.
5. **After the vote:** the next leg starts with its new probe (OSC-2). Check the reveal screen and the map.
6. **Write down** anything odd: a screenshot and the time is enough. Send it to Claude afterwards.

## If something goes wrong
docs/runbook.md: maintenance mode first, then fix or roll back. /admin › Save states can put the probe back to the save state from 19:00 ("Before starting the landing burn") if the landing has to be run again.

## Afterwards
- Claude drafts the journal post "The dress rehearsal" (content/journal.json) from the mission log and what you noticed, for you to rewrite and approve.
- Claude fixes what broke before the launch-week backup and load test (25–29 Jan).
- Launch on 30 January wipes it all: the probe goes back to Earth, and only accounts and Early Beta badges stay.
