(() => {
  const Tetris = window.Tetris;

  function assert(condition, message) {
    if (!condition) throw new Error(message);
  }

  Tetris.runSelfTests = function runSelfTests() {
    {
      const board = Tetris.createEmptyBoard();
      board[Tetris.BOARD_ROWS - 1] = Array.from({ length: Tetris.BOARD_COLS }, () => "T");
      const { board: next, cleared } = Tetris.clearFullLines(board);
      assert(cleared === 1, "expected 1 cleared line");
      assert(next.length === Tetris.BOARD_ROWS, "board height preserved");
      assert(next[0].every((c) => c === 0), "empty row inserted at top");
    }

    {
      assert(Tetris.scoreForClearedLines(0) === 0, "score 0 lines");
      assert(Tetris.scoreForClearedLines(1) === 100, "score 1 line");
      assert(Tetris.scoreForClearedLines(2) === 300, "score 2 lines");
      assert(Tetris.scoreForClearedLines(3) === 500, "score 3 lines");
      assert(Tetris.scoreForClearedLines(4) === 800, "score 4 lines");
    }

    {
      const board = Tetris.createEmptyBoard();
      const pieceAboveTop = { type: "I", rot: 1, x: 3, y: 0 };
      assert(!Tetris.collides(board, pieceAboveTop), "cells above top should not collide");

      const pieceOutOfBounds = { type: "I", rot: 0, x: -1, y: 0 };
      assert(Tetris.collides(board, pieceOutOfBounds), "x bounds should collide");
    }

    {
      const rng = () => 0;
      const bag = Tetris.createSevenBag(rng);
      const first = new Set(Array.from({ length: 7 }, () => bag.nextType()));
      const second = new Set(Array.from({ length: 7 }, () => bag.nextType()));
      assert(first.size === 7, "7-bag first batch should be unique");
      assert(second.size === 7, "7-bag second batch should be unique");
    }

    {
      const rng = () => 0;
      const bag = Tetris.createSevenBag(rng);
      const nextQueue = [];
      Tetris.ensureNextQueue(bag, nextQueue, 5);
      assert(nextQueue.length === 5, "nextQueue fills to requested size");
      const shifted = nextQueue.shift();
      assert(shifted, "shifted should be truthy piece type");
      Tetris.ensureNextQueue(bag, nextQueue, 5);
      assert(nextQueue.length === 5, "nextQueue refills after shift");
    }

    {
      const pulls = ["I", "O", "S"];
      const pullNextType = () => pulls.shift();

      const a = Tetris.holdSwap({
        holdType: null,
        canHold: true,
        activeType: "T",
        pullNextType,
      });
      assert(a.holdType === "T", "hold stores active type");
      assert(a.activeType === "I", "hold pulls next type when empty");
      assert(a.canHold === false, "hold disables canHold");

      const b = Tetris.holdSwap({
        holdType: a.holdType,
        canHold: a.canHold,
        activeType: a.activeType,
        pullNextType,
      });
      assert(b.activeType === "I", "hold ignored when canHold=false");
      assert(b.holdType === "T", "hold ignored keeps hold");

      const c = Tetris.holdSwap({
        holdType: "Z",
        canHold: true,
        activeType: "J",
        pullNextType,
      });
      assert(c.holdType === "J", "hold swaps into hold slot");
      assert(c.activeType === "Z", "hold swaps held type out");
      assert(c.canHold === false, "hold disables canHold after swap");
    }

    {
      const board = Tetris.createEmptyBoard();
      board[3][4] = "X";
      const piece = { type: "T", rot: 0, x: 4, y: 4 };
      const rotated = Tetris.tryRotate(board, piece, "cw");
      assert(rotated, "rotation should succeed via kick");
      assert(rotated.rot === 1, "rotation updates rot");
      assert(rotated.x === 3 && rotated.y === 4, "rotation should use left kick");
    }

    {
      assert(typeof Tetris.Game === "function", "Game should be defined");
      const game = new Tetris.Game({ rng: () => 0 });
      assert(game.active && game.active.type, "game has active piece");
      assert(game.active.type === "I", "deterministic bag should start with I");
      const y0 = game.active.y;
      game.tick(1000);
      assert(game.active.y >= y0, "gravity should not move up");

      const rot0 = game.active.rot;
      game.rotate("cw");
      assert(game.active.rot !== rot0, "rotate should change rotation when possible");

      const y1 = game.active.y;
      game.softDrop();
      assert(game.active.y === y1 + 1, "soft drop should move piece down by 1");

      game.hardDrop();
      assert(game.active.y === 0, "hard drop should lock and respawn at y=0");
    }

    {
      const game = new Tetris.Game({ rng: () => 0 });
      const interval0 = game.gravityIntervalMs();
      game.tick(10 * 60 * 1000);
      const intervalAfter10m = game.gravityIntervalMs();
      assert(intervalAfter10m === interval0, "default speed should not ramp just with time");

      game.lines = 100;
      const intervalHighLines = game.gravityIntervalMs();
      assert(intervalHighLines < interval0, "speed should increase with lines");
      assert(intervalHighLines >= 120, "speed should respect a sane minimum cap");
    }

    {
      assert(typeof Tetris.AudioEngine === "function", "AudioEngine should be defined");
      const audio = new Tetris.AudioEngine();
      assert(typeof audio.arm === "function", "AudioEngine.arm exists");
      assert(typeof audio.setMusicEnabled === "function", "AudioEngine.setMusicEnabled exists");
      assert(typeof audio.setSfxEnabled === "function", "AudioEngine.setSfxEnabled exists");
      assert(typeof audio.setMusicVolume === "function", "AudioEngine.setMusicVolume exists");
      assert(typeof audio.setSfxVolume === "function", "AudioEngine.setSfxVolume exists");
      assert(typeof audio.playSfx === "function", "AudioEngine.playSfx exists");
    }

    {
      assert(Tetris.mapKey("ArrowLeft") === "left", "ArrowLeft mapping");
      assert(Tetris.mapKey("ArrowRight") === "right", "ArrowRight mapping");
      assert(Tetris.mapKey("ArrowDown") === "down", "ArrowDown mapping");
      assert(Tetris.mapKey("Space") === "hardDrop", "Space mapping");
      assert(Tetris.mapKey("KeyZ") === "rotateCCW", "Z mapping");
      assert(Tetris.mapKey("KeyX") === "rotateCW", "X mapping");
      assert(Tetris.mapKey("KeyC") === "hold", "C mapping");
      assert(Tetris.mapKey("KeyP") === "pause", "P mapping");
      assert(Tetris.mapKey("KeyR") === "restart", "R mapping");
    }

    return true;
  };
})();
