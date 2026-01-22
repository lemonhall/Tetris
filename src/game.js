(() => {
  const Tetris = window.Tetris;

  function createSpawnPiece(type) {
    return {
      type,
      rot: 0,
      x: Math.floor(Tetris.BOARD_COLS / 2) - 1,
      y: 0,
    };
  }

  class Game {
    constructor({ rng, onEvent } = {}) {
      this.rng = rng || Math.random;
      this.onEvent = typeof onEvent === "function" ? onEvent : () => {};
      this.reset();
    }

    reset() {
      this.board = Tetris.createEmptyBoard();
      this.bag = Tetris.createSevenBag(this.rng);
      this.nextQueue = [];
      Tetris.ensureNextQueue(this.bag, this.nextQueue, 5);

      this.holdType = null;
      this.canHold = true;

      this.score = 0;
      this.lines = 0;
      this.elapsedMs = 0;

      this.speedMode = "lines"; // 'lines' | 'time' | 'off'
      this.difficulty = "normal"; // 'easy' | 'normal' | 'hard'

      this.paused = false;
      this.gameOver = false;

      this._gravityAccMs = 0;
      this.active = createSpawnPiece(this._pullNextType());
      if (Tetris.collides(this.board, this.active)) {
        this.gameOver = true;
        this.onEvent("gameOver");
      }

      this.onEvent("restart");
    }

    _pullNextType() {
      Tetris.ensureNextQueue(this.bag, this.nextQueue, 5);
      const next = this.nextQueue.shift();
      Tetris.ensureNextQueue(this.bag, this.nextQueue, 5);
      return next;
    }

    gravityIntervalMs() {
      const presets = {
        easy: { start: 950, min: 180, step: 55, linesPerLevel: 12, stepEveryMs: 30_000 },
        normal: { start: 900, min: 140, step: 65, linesPerLevel: 10, stepEveryMs: 25_000 },
        hard: { start: 800, min: 120, step: 75, linesPerLevel: 8, stepEveryMs: 20_000 },
      };
      const p = presets[this.difficulty] || presets.normal;

      if (this.speedMode === "off") return p.start;

      if (this.speedMode === "time") {
        const steps = Math.floor(this.elapsedMs / p.stepEveryMs);
        return Math.max(p.min, p.start - steps * Math.floor(p.step / 2));
      }

      // Default: ramp only with progress (lines), not with time.
      const level = Math.floor(this.lines / p.linesPerLevel);
      return Math.max(p.min, p.start - level * p.step);
    }

    setSpeedMode(mode) {
      if (mode !== "lines" && mode !== "time" && mode !== "off") return;
      this.speedMode = mode;
      this._gravityAccMs = 0;
    }

    setDifficulty(difficulty) {
      if (difficulty !== "easy" && difficulty !== "normal" && difficulty !== "hard") return;
      this.difficulty = difficulty;
      this._gravityAccMs = 0;
    }

    togglePause() {
      if (this.gameOver) return;
      this.paused = !this.paused;
      this.onEvent(this.paused ? "pause" : "resume");
    }

    hold() {
      if (this.paused || this.gameOver) return;

      const result = Tetris.holdSwap({
        holdType: this.holdType,
        canHold: this.canHold,
        activeType: this.active.type,
        pullNextType: () => this._pullNextType(),
      });

      if (!result.didHold) return;
      this.holdType = result.holdType;
      this.canHold = result.canHold;
      this.active = createSpawnPiece(result.activeType);
      this.onEvent("hold");
      if (Tetris.collides(this.board, this.active)) {
        this.gameOver = true;
        this.onEvent("gameOver");
      }
    }

    move(dx) {
      if (this.paused || this.gameOver) return false;
      const moved = Tetris.tryMove(this.board, this.active, dx, 0);
      if (!moved) return false;
      this.active = moved;
      return true;
    }

    rotate(dir) {
      if (this.paused || this.gameOver) return false;
      const rotated = Tetris.tryRotate(this.board, this.active, dir);
      if (!rotated) return false;
      this.active = rotated;
      this.onEvent("rotate", { dir });
      return true;
    }

    softDrop() {
      if (this.paused || this.gameOver) return false;
      const moved = Tetris.tryMove(this.board, this.active, 0, 1);
      if (moved) {
        this.active = moved;
        this.onEvent("softDrop");
        return true;
      }
      this._lockAndSpawn();
      return false;
    }

    hardDrop() {
      if (this.paused || this.gameOver) return;
      const dist = Tetris.getDropDistance(this.board, this.active);
      this.active = { ...this.active, y: this.active.y + dist };
      this.onEvent("hardDrop");
      this._lockAndSpawn();
    }

    tick(deltaMs) {
      if (this.paused || this.gameOver) return;

      this.elapsedMs += deltaMs;
      this._gravityAccMs += deltaMs;

      let safety = 0;
      while (this._gravityAccMs >= this.gravityIntervalMs()) {
        this._gravityAccMs -= this.gravityIntervalMs();
        this._stepGravity();
        safety += 1;
        if (this.gameOver || safety > 256) break;
      }
    }

    _stepGravity() {
      const moved = Tetris.tryMove(this.board, this.active, 0, 1);
      if (moved) {
        this.active = moved;
        return;
      }

      this._lockAndSpawn();
    }

    _lockAndSpawn() {
      Tetris.lockPiece(this.board, this.active);
      this.onEvent("lock");
      const cleared = Tetris.clearFullLines(this.board);
      this.board = cleared.board;
      this.lines += cleared.cleared;
      this.score += Tetris.scoreForClearedLines(cleared.cleared);
      if (cleared.cleared) this.onEvent("lineClear", { cleared: cleared.cleared });
      this.canHold = true;

      this.active = createSpawnPiece(this._pullNextType());
      if (Tetris.collides(this.board, this.active)) {
        this.gameOver = true;
        this.onEvent("gameOver");
      }
    }
  }

  Tetris.Game = Game;
})();
