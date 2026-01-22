# Web Tetris (No-Build) Design

Date: 2026-01-22

## Goals

- Web-based Tetris playable by opening `index.html` directly (no bundler, no dependencies).
- Modern feature set: 7-bag randomizer, Hold, Ghost, Next 5 preview, SRS rotation.
- Simple scoring (fixed per cleared lines) and time-based acceleration.
- Responsive, crisp Canvas rendering (DPR-aware).

## Non-goals (Initial Version)

- Mobile/touch controls.
- Multiplayer, replays, or persistent leaderboards.
- Perfect Guideline scoring/level system.

## Controls

- Move: `←` / `→`
- Soft drop: `↓` (hold)
- Hard drop: `Space`
- Rotate: `Z` (CCW), `X` (CW)
- Hold: `C`
- Pause: `P`

## Game Rules

### Board

- Logical grid: 10 columns × 22 rows.
- Top 2 rows are hidden “spawn buffer”; only bottom 20 rows are rendered.
- Each cell stores `0` (empty) or a color/index (locked blocks).

### Pieces

- Types: `I, J, L, O, S, T, Z`
- Active piece state: `{ type, rot, x, y }` where:
  - `rot` is 0–3
  - `x,y` are the rotation origin in board coordinates
- Shapes are defined as 4 rotations, each as 4 `(dx, dy)` offsets from the origin.

### Randomizer (7-bag)

- Generate a “bag” of 7 piece types, shuffle, pop sequentially.
- Maintain `nextQueue` with at least 5 upcoming pieces for UI.

### Hold

- State: `holdType` (nullable) and `canHold` boolean.
- Hold swaps current type with `holdType` (or stores and spawns next if empty).
- `canHold` becomes `false` after holding, resets to `true` when a piece locks.

### Movement & Collision

- Collision is tested by projecting the piece’s 4 cells into board coordinates and
  checking bounds / occupied locked cells.

### Rotation (SRS)

- Use Super Rotation System (SRS) kicks.
- I-piece uses its SRS kick table; other pieces share the JLSTZ table; O has no kicks.
- On rotate request, attempt kick offsets in order; accept the first non-colliding result.

### Ghost

- Compute `dropDistance` by stepping downward until collision would occur.
- Render ghost at `y + dropDistance`; does not affect game state.

### Locking & Line Clears

- When soft/gravity step would collide, lock the piece into the board immediately.
  (No lock delay in initial version.)
- After lock, clear full rows; insert empty rows at the top.

### Scoring & Speed

- Score increments per lock based on cleared lines:
  - 1 line: +100
  - 2 lines: +300
  - 3 lines: +500
  - 4 lines: +800
- Gravity interval accelerates over time by reducing “ms per row” down to a minimum.

## Rendering & UX

- Single Canvas with three zones: Hold (left), board (center), Next/score (right).
- DPR-aware scaling: set `canvas.width/height = cssSize * devicePixelRatio`, then scale context.
- Blocks use solid fills with subtle outline/highlight; ghost uses low-alpha fill/outline.
- Pause overlays a translucent scrim and renders “Paused”.

## Update Loop

- Use `requestAnimationFrame` + accumulator.
- Apply gravity at a variable interval; input processed every frame.
- Optional: implement DAS/ARR for smoother left/right repeats; keep logic isolated.

## Proposed File Layout

- `index.html`: canvas + basic UI wrapper
- `style.css`: layout and theme
- `src/namespace.js`: shared `window.Tetris` namespace
- `src/main.js`: bootstrap, game loop, input wiring
- `src/game.js`: state machine and update logic
- `src/rules.js`: collision, SRS, bag, hold, line clear, scoring
- `src/render.js`: drawing helpers
- `src/constants.js`: board sizes, colors, kick tables

## Testing / Verification (Lightweight)

- Add a small deterministic “rules” harness in JS (seeded bag) to sanity check:
  - collision bounds
  - line clear behavior
  - SRS rotation kick success cases
