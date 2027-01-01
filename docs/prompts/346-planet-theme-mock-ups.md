# 346: Planet colour theme mock-ups

Nav's answer to "Shall I start on the planet colour theme mock-ups?" (the idea is prompt 343):

> Yes

## What was mocked up (nothing built yet)

The real pages, recoloured by overriding the names in `src/styles/theme.css`:

- **How far:** A = the sky only; B = the sky and the panels, with actions staying blue and celebrations orange (recommended); C = the actions too.
- **Gradual (optional):** the leg starts in the colours of the stop it left (Earth = today's blue) and turns into the destination's by arrival.

**Recipe:** each blue surface colour moves to the planet's hue in OKLCH with its chroma multiplied, keeping the same luminance, so contrast stays within 2% of today's in both themes (3,840 pairs checked). Surfaces are `--page`, `--sky-1…6`, `--outline`, `--line*`, `--dash*`, `--window-*` (not the orange ones), `--sheet-mid`, `--tabbar`, `--field`, `--well`, `--postcard-sky`, `--row-me` and `--text-soft/muted/faint/dim`. The nebula gets a `hue-rotate`/`saturate` filter. Blends run along the hue wheel (262° to the planet's, warm ones through violet).

| Stop | Hue | Chroma × | Nebula |
|---|---|---|---|
| Mars | 35 | 0.8 | hue-rotate(130deg) saturate(.85) |
| Ceres | 240 | 0.28 | grayscale(.75) |
| Vesta | 60 | 0.32 | grayscale(.7) sepia(.35) |
| Jupiter | 52 | 0.62 | hue-rotate(150deg) saturate(.75) |
| Europa | 226 | 0.75 | hue-rotate(-28deg) saturate(.75) |
| Saturn | 74 | 0.42 | hue-rotate(155deg) saturate(.5) |
| Titan | 68 | 0.9 | hue-rotate(150deg) |
| Uranus | 180 | 0.85 | hue-rotate(-60deg) saturate(.9) |
| Neptune | 275 | 1.35 | hue-rotate(10deg) saturate(1.5) |
| Pluto | 15 | 0.5 | hue-rotate(95deg) saturate(.6) |

These are new colours outside the locked palette, so building it needs Nav's OK. Ganymede, Enceladus, Miranda, Titania, Arrokoth and the heliopause have no numbers yet. A sky the player picked themselves should win over the planet's.
