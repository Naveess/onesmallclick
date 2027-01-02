# Pixel art: what's made, what's left (28 Dec 2026, prompts 316-317)

**Update, prompt 317 (LIVE prompt 318, version e1486d9e):**
- **Engine strips: tried, dropped.** `animate_image` got Ceres Hopper (with the blue flame placed at its nozzle by hand) twice, 1 generation each.
  - The first try turned the flame into a puff that drifted off.
  - The second, pinned to loop, still lost the flame in one frame and shifted the solar panel.
  - Neither beats the free blue flame the game already draws at each nozzle, so the other 9 weren't spent and nothing went into the game.
  - `check-leg` now counts the nozzle flame as made, and the Titan Glider as "no engine (it glides)". Ceres, Vesta and Jupiter are all 100% art now.
- **The four made trails are in the game:** Aurora (Ganymede), Ring dust (Saturn), Geyser plume (Enceladus, mirrored so the narrow end is at the engine) and Fairy lights (Titania).
  - Their dot colours come from the palette.
  - Each has a drafted arrival line in `BLURBS`, which Nav can change.
  - They're on /kit.
- **PixelLab: 5 generations ready on 1 Jan** (5 more a night, up to 20), nothing needs them.
- **Still to draw (free, in code):** the eight later skies and paints in section 2 below, the trails excepted. Three of them are pattern paints (Ice-crack, Patchwork, Heart), which need a small addition to src/game/paint.ts. Several need colours outside the palette (teal, the orange haze), which need Nav's OK. Only Ice-crack (Europa) is needed by ~end of April; the rest are for legs months later.


Taken from `npm run check-leg <stop>` for every stop, plus `public/sprites/`. Replaces the old "PixelLab art still to make" list.

**Update, prompts 407-408 (2 Jan 2027, mock-ups only):** no generations used. Ten full-screen scenes for the Mission page, modelled and lit in Blender, then brought down to one shared 79-colour palette with an outline so they match the sprites: `design/mockups/mission-407/` (`index.html` is the playable page, `img/` the finished art, `blender/` the scripts that make it, `src/` the page's source). Everything that moves (flames, beams, sparks, smoke, faces, Mars) is drawn in code or uses the existing sprites.

**Update, prompt 406 (2 Jan 2027, mock-ups only):** no generations used. Made in code from the 405 art, in design/sprites/mission/: OSC-1 from behind with its round gold body (`probe-behind-round.png`, 252 × 160, the THRUST engine sits in its middle) and the big OSC-1 without its legs and plate (`probe-big-flying.png`). `make-round-probe.py` is the script that made both, kept for reference.

**Update, prompt 405 (2 Jan 2027, mock-ups only):** three more for the Mission page, 1 generation each with `create_image_pixen`, in design/sprites/mission/: OSC-1 from behind at 240 × 144 (`probe-behind-original.png`, widened in code to fit the THRUST engine: `probe-behind.png`), an astronaut pushing upwards at 48px (`astronaut-pushing.png`, and in orange for you), and a big OSC-1 at 188 × 144 (`probe-big.png`). **0 generations left**, plus 5 a night up to 20.

**Update, prompt 404 (2 Jan 2027, mock-ups only):** art for the Mission page, 5 generations with `create_image_pixen`, in design/sprites/mission/: OSC-1 upright at 80 × 64 (`probe-up.png`), OSC-1 flying right at 96 × 64 (`probe-hero.png`), a rocket engine for the THRUST button (`engine-original.png`, reworked in code into `thrust-engine.png`, 104px, with its lit blades in `blades-blue.png` and `blades-orange.png`), and a row of control room desks (`control-room-desks.png`; the full room picture had NASA logos in it, so it isn't kept). **3 generations left**, plus 5 a night up to 20.

**Update, prompt 388 (1 Jan 2027, mock-ups only):** a 256 × 128 hangar and a 48px mission patch for the upgrades page, 1 generation each with `create_image_pixen`, in design/sprites/hangar/ (the hangar's green crates recoloured blue in `hangar.png`). 3 generations left, plus 5 a night up to 20. Shipped by prompt 389 as `public/sprites/hangar.webp` (lossless, 7 KB) and `public/sprites/mission-patch.png`.

**Update, prompt 355 (1 Jan 2027, mock-ups only):** 16 sprites at 64px for the ranks page in one `create_1_direction_object` call (10 generations): nine astronauts in gold, silver and bronze, five little ships, a trophy and a crown, all in design/sprites/ranks/. Prompt 356 uses five of them (gold, silver and bronze astronauts, trophy, crown; public/sprites/ranks/); the ships and the other poses are spare. **5 generations left**, plus 5 a night up to 20.

**Update, prompt 342 (31 Dec, not deployed):** 16 menu icons at 24px in one `create_1_direction_object` call (10 generations, 64 candidates; all of them in design/sprites/menu/candidates-5x.png, the 16 kept in menu-icons-24.png). **10 generations left**, plus 5 a night up to 20.

**Update, prompt 325 (30 Dec, not deployed):** the five fleet icons have 4-frame loops in Your fleet (public/sprites/fleet/*-sheet.png, uncropped in design/sprites/fleet-anim/). It used 5 generations.

## PixelLab balance today

- **20 generations ready** (the daily bonus, banked to its 20 maximum). The trial plan's own 40 are used up (87 used in all), and there are no paid credits.
- The bonus refills by 5 a night, up to 20. PixelLab runs one job at a time.
- PixelLab's music and sound tools need a higher tier, so they're off. The game's sound is made in code anyway.

## Prices for the tools we'd use

| Tool | Cost |
|---|---|
| `edit_image` | 10 generations per call. Up to 16 frames of 64×64 fit in one call, so 16 sprites cost the same as one. |
| `animate_image` | About 1 generation for a 64px sprite with 4–8 frames (the response gives the exact charge). |
| A new 64px still | About 10 for a batch of 16. |
| A 512px image | 25. It won't tile. |

## Needed before launch (30 Jan)

**Nothing.** Mars, the leg the game launches on, has all 14 of its 14 pieces. The beta rehearsal on 16 Jan uses the same Mars art.

## What every stop has already

- Map and reveal stills for all 17 stops (Earth to the heliopause).
- Stamp icons, the 15 badge medals and the Gold, Silver and Bronze medals.
- The belts, the probe ring, the Sun, both comets, small Vesta, the blue engine flame and the five fleet ships.
- The 12 probe stills (OSC-1 to OSC-7).
- Six trails: red-dust, crew-leader, aurora, ring-dust, geyser-plume and fairy-light.
- Postcards are real NASA photos (docs/postcard-photos.md), not PixelLab.

## What's left

### 1. Engine strips for the new probes (the only PixelLab spend)

OSC-1 has a 5-frame engine strip (`thruster-sheet.png`). The 10 later probes with engines show the shared blue flame at their nozzle instead (`NOZZLE` in `src/components/ProbeArt.tsx`), which is free and already live. The Titan Glider glides, so it needs no flame.

| Probe | First flown |
|---|---|
| OSC-2 Ceres Hopper | the leg after Mars, ~1 Mar |
| OSC-2 Vesta Surveyor | the leg after Mars, ~1 Mar |
| OSC-3 Europa Lander | ~end of April |
| OSC-3 Ganymede Orbiter | ~end of April |
| OSC-4 Plume Diver | later legs |
| OSC-5 Cliff Climber | later legs |
| OSC-5 Titania Lander | later legs |
| OSC-6 Heart Lander | later legs |
| OSC-6 Snowman Flyby | later legs |
| OSC-7 Long Voyager | later legs |

**How:**
1. One `edit_image` call draws a small blue flame on all 10 stills at once (64×64, so they fit in one call): 10 generations.
2. One `animate_image` per probe ("flame flickering", 4 frames): about 1 generation each, so about 10.
3. Claude cuts each result into a 5-frame `thruster-<probe>-sheet.png`.

**Cost:** about 20 generations, one night's full bank. Doing only the two OSC-2 probes first still costs about 12, because the edit call costs 10 for any number of sprites.

**Risk:** in prompt 227, `animate_image` on a finished probe wobbled its legs and made no flame (2 tries). Drawing the flame first, with the edit, is new and untested. If the strips look worse than the free flame, we keep the free flame.

### 2. Free: no PixelLab needed

- **The later legs' cosmetics.** Skies and paints are drawn in code from palette colours, like Salt-glow and Basalt; new colours need Nav's OK. The four trails left to wire are already made.

  | Stop | Cosmetic |
  |---|---|
  | Europa | Ice-crack paint |
  | Ganymede | Aurora trail (made) |
  | Saturn | Ring-dust trail (made) |
  | Titan | Orange-haze sky |
  | Enceladus | Geyser-plume trail (made) |
  | Uranus | Side-spin teal paint |
  | Miranda | Patchwork paint |
  | Titania | Fairy-light trail (made) |
  | Neptune | Deep-blue storm sky |
  | Pluto | Heart paint |
  | Arrokoth | Snowman-red paint |
  | Heliopause | Interstellar sky |

- **Link previews for each leg after Jupiter.** For each stop: the destination and arrival images, plus one per milestone. They're made by `node scripts/make-previews.mjs` from the sprites, once each leg's content is written and approved.

## Summary

- **Must have:** 0 generations.
- **Nice to have:** about 20 generations, one night: engine strips for the 10 later probes. Or about 12 for just Ceres Hopper and Vesta Surveyor, the first two to fly after launch (~1 Mar).
- Everything else is drawn in code, already made, or made by a script.
