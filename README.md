# Twin Lanterns — Spot the Difference

![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)
![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Collapse-body/twin-lanterns-spot/rank.svg)
![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Collapse-body/twin-lanterns-spot/reward.svg)

A spot-the-difference game in a lantern-lit harbor, built for the
[make.fun best spot-the-difference game bounty](https://make.fun/c/best-spot-the-difference-game-20261215-0400).

Two near-identical harbor pictures sit side by side. Somewhere between
them, a handful of things quietly changed: a window went dark, a buoy
drifted, the dock cat turned around, a shop sign grew a question mark.
Find every difference before the lanterns burn down.

## Play

- **6 harbors**: Harbor Dusk → Lantern Market → Lighthouse Night →
  Snowy Pier → Festival Docks → Midnight Observatory
- **5 → 12 differences** per level, seeded fresh each run from a
  procedural scene table (161–285 drawn elements per picture)
- Differences **vanish, change colour, drift, flip, or gain/lose a
  detail** — and are kept spread out so no two crowd each other
- **Combo scoring** (+100, +130, +160…), wrong clicks cost **−5s**,
  hints pulse a ring around a hiding difference (−80 pts)
- Found differences get gold rings + tick badges on **both** pictures;
  the big counter always shows how many are left
- Mouse, touch, or keyboard crosshair (arrow keys + Enter);
  `H` hint, `P` pause, `R` restart, `M` menu
- Win screen with 1–3 stars and a time bonus; lose screen reveals the
  ones that got away, circled in red
- Original art drawn entirely in canvas code — moon, lighthouse beam,
  bunting, sailboats, chimney smoke — plus WebAudio chimes.
  No assets, no network, plays offline.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server.
Screenshot states: `?shot=start|play|hint|end&seed=7`.

## Layout

- `game/` — the playable game (static files, ES modules, no build step)
  - `src/config.js` — level table, palettes, scoring
  - `src/scene.js` — procedural harbor + seeded difference picker
  - `src/render.js` — canvas painter for both pictures
  - `src/main.js` — game loop, HUD, input, sound, overlays
- `main.ts` — hands the game in (copies `game/` + `screenshots/`,
  writes `dossier.json` via `vendor/makefun-game.ts`)
- `screenshots/` — real renders of the game

MIT licensed. An original game: its own name, art, sounds and levels.
