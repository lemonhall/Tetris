# Web Tetris (No-Build) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a playable browser Tetris (Canvas) that runs by opening `index.html`, with 7-bag, Hold, Ghost, Next(5), SRS rotation, simple scoring, and time-based acceleration.

**Architecture:** Keep game logic deterministic and mostly pure (`rules.js`), with a thin real-time loop (`game.js`) and a renderer (`render.js`). UI is one DPR-aware Canvas with left/right panels.

**Tech Stack:** Vanilla HTML/CSS/JavaScript (no bundler; avoid ES module imports so `file://` works), Canvas 2D, optional lightweight in-browser self-tests.

---

### Task 1: Scaffold the no-build web app

**Files:**
- Create: `index.html`
- Create: `style.css`
- Create: `src/main.js`
- Create: `src/namespace.js`

**Steps:**
1. Create `index.html` with a single `canvas` and `defer` script tags in dependency order.
2. Create `style.css` for a centered responsive layout and dark theme.
3. Add `src/main.js` that:
   - wires resize handling (DPR-aware)
   - creates the game instance
   - starts the RAF loop
4. Manual check: open `index.html` and confirm canvas renders a background.

---

### Task 2: Define constants, colors, and SRS kick tables

**Files:**
- Create: `src/constants.js`

**Steps:**
1. Add board constants (10×22, visible 20).
2. Define piece colors and shapes (4 rotations, 4 cells each).
3. Encode SRS kick tables (JLSTZ + I) and rotation direction helpers.

---

### Task 3: Implement core rules (collision, lock, clear, scoring)

**Files:**
- Create: `src/rules.js`
- (Optional) Create: `src/selftest.js`

**Steps:**
1. Add board creation helpers and “cell occupied” checks.
2. Implement `getPieceCells(type, rot, x, y)` and `collides(board, piece)`.
3. Implement movement (`tryMove`) and hard drop distance (`getDropDistance`).
4. Implement lock into board, line clear, and scoring function.
5. Add a small opt-in `runSelfTests()` that throws on failures (callable from DevTools).

---

### Task 4: Implement randomizer + queue + hold

**Files:**
- Modify: `src/rules.js`

**Steps:**
1. Implement 7-bag generator and `nextQueue` maintenance (size ≥ 5).
2. Implement hold swap rules with `canHold` gating.

---

### Task 5: Implement rotation with SRS

**Files:**
- Modify: `src/rules.js`

**Steps:**
1. Implement `tryRotate(board, piece, dir)` using SRS kick sequences.
2. Add a couple of focused tests (e.g., wall kick near left/right wall).

---

### Task 6: Implement game state + update loop

**Files:**
- Create: `src/game.js`

**Steps:**
1. Create a `Game` class holding state: board, active piece, queue, hold, score, paused, gameOver, timers.
2. Implement spawn, gravity tick, soft drop, hard drop, lock, clear integration.
3. Implement time-based acceleration (decrease gravity interval down to a min).

---

### Task 7: Input handling (keyboard mapping)

**Files:**
- Create: `src/input.js`
- Modify: `src/main.js`

**Steps:**
1. Map keys per spec (←/→/↓/Space/Z/X/C/P).
2. Support held soft drop; left/right repeat optional (simple repeat is fine for v1).
3. Ensure pause toggles and input is ignored when game over.

---

### Task 8: Rendering (board + hold/next panels + HUD)

**Files:**
- Create: `src/render.js`
- Modify: `src/main.js`

**Steps:**
1. Draw the board background, locked cells, active piece.
2. Draw ghost piece using `getDropDistance`.
3. Draw hold piece and next 5 pieces in side panels.
4. Draw HUD (score, lines) and overlay (paused/game over + restart hint).

---

### Task 9: Add a simple restart flow + polish

**Files:**
- Modify: `src/game.js`
- Modify: `src/input.js`
- Modify: `src/render.js`

**Steps:**
1. Add restart on `R` (or reuse `Enter`) when game over.
2. Add minimal on-canvas help text for controls.
3. Manual playtest: verify hold/ghost/rotation/line clear/scoring/speedup.
