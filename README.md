# Tetris (Web, No-Build)

Browser Tetris that runs by opening `index.html` directly (no bundler, no dependencies).

## Run

- Open `index.html` in a modern browser (Chrome/Edge/Firefox).
- Optional: serve locally (helps some browsers with audio/caching):
  - `python3 -m http.server 8000`
  - then open `http://localhost:8000`

## Controls

- Move: `←` / `→`
- Soft drop: `↓`
- Hard drop: `Space`
- Rotate: `Z` (CCW), `X` (CW)
- Hold: `C`
- Pause: `P`
- Restart: `R`

## Settings (Top Bar)

- `Speed`
  - `By lines (recommended)`: speeds up as you clear lines (no “10 minutes = impossible” ramp)
  - `By time (capped)`: speeds up over time but with a minimum speed cap
  - `Fixed`: no speed ramp
- `Difficulty`: changes starting speed and minimum speed cap

## Audio

- Separate toggles: `Music` and `SFX` (both default On) with independent volume sliders.
- Browsers typically require a first click/keypress before audio can start; just interact once.

## Features

- 7-bag randomizer
- Hold, Ghost, Next(5)
- SRS rotation
- Line clear scoring (simple fixed scores)

## Dev

- Self-tests (Node):
  - `node -e "global.window=globalThis; window.setInterval=setInterval; window.clearInterval=clearInterval; require('./src/namespace.js'); require('./src/constants.js'); require('./src/rules.js'); require('./src/game.js'); require('./src/input.js'); require('./src/audio.js'); require('./src/render.js'); require('./src/selftest.js'); console.log('selftests:', window.Tetris.runSelfTests());"`

---

> **License notice (2026-12-20):** this repository is licensed under the **MIT + NO CLAUDE License (MITNC-1.0)** — see [LICENSE](LICENSE). It supersedes earlier license statements in this README. Third-party components keep their original licenses. Upstream license: https://github.com/the-shop/mitnc
