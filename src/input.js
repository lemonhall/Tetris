(() => {
  const Tetris = window.Tetris;

  Tetris.mapKey = function mapKey(code) {
    if (code === "ArrowLeft") return "left";
    if (code === "ArrowRight") return "right";
    if (code === "ArrowDown") return "down";
    if (code === "Space") return "hardDrop";
    if (code === "KeyZ") return "rotateCCW";
    if (code === "KeyX") return "rotateCW";
    if (code === "KeyC") return "hold";
    if (code === "KeyP") return "pause";
    if (code === "KeyR") return "restart";
    return null;
  };

  Tetris.createKeyboardController = function createKeyboardController(
    game,
    { target = window, dasMs = 150, arrMs = 50, softDropMs = 50 } = {},
  ) {
    const pressed = new Set();
    let lastHorizontal = 0; // -1 left, +1 right
    let dasAccMs = 0;
    let arrAccMs = 0;
    let softDropAccMs = 0;

    function preventIfGameKey(event) {
      const action = Tetris.mapKey(event.code);
      if (!action) return;
      event.preventDefault();
    }

    function onKeyDown(event) {
      preventIfGameKey(event);
      const action = Tetris.mapKey(event.code);
      if (!action) return;

      pressed.add(event.code);

      if (action === "left") {
        lastHorizontal = -1;
        if (!event.repeat) {
          game.move(-1);
          dasAccMs = 0;
          arrAccMs = 0;
        }
        return;
      }

      if (action === "right") {
        lastHorizontal = 1;
        if (!event.repeat) {
          game.move(1);
          dasAccMs = 0;
          arrAccMs = 0;
        }
        return;
      }

      if (action === "down") {
        if (!event.repeat) {
          game.softDrop();
          softDropAccMs = 0;
        }
        return;
      }

      if (event.repeat) return;

      if (action === "hardDrop") game.hardDrop();
      else if (action === "rotateCCW") game.rotate("ccw");
      else if (action === "rotateCW") game.rotate("cw");
      else if (action === "hold") game.hold();
      else if (action === "pause") game.togglePause();
      else if (action === "restart") game.reset();
    }

    function onKeyUp(event) {
      preventIfGameKey(event);
      pressed.delete(event.code);
      if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
        dasAccMs = 0;
        arrAccMs = 0;
      }
      if (event.code === "ArrowDown") softDropAccMs = 0;
    }

    target.addEventListener("keydown", onKeyDown);
    target.addEventListener("keyup", onKeyUp);

    function activeHorizontal() {
      const left = pressed.has("ArrowLeft");
      const right = pressed.has("ArrowRight");
      if (left && right) return lastHorizontal;
      if (left) return -1;
      if (right) return 1;
      return 0;
    }

    return {
      update(deltaMs) {
        if (game.paused || game.gameOver) return;

        const horiz = activeHorizontal();
        if (horiz !== 0) {
          dasAccMs += deltaMs;
          if (dasAccMs >= dasMs) {
            arrAccMs += deltaMs;
            while (arrAccMs >= arrMs) {
              arrAccMs -= arrMs;
              game.move(horiz);
            }
          }
        } else {
          dasAccMs = 0;
          arrAccMs = 0;
        }

        if (pressed.has("ArrowDown")) {
          softDropAccMs += deltaMs;
          while (softDropAccMs >= softDropMs) {
            softDropAccMs -= softDropMs;
            game.softDrop();
          }
        } else {
          softDropAccMs = 0;
        }
      },

      destroy() {
        target.removeEventListener("keydown", onKeyDown);
        target.removeEventListener("keyup", onKeyUp);
      },
    };
  };
})();
