(() => {
  const Tetris = window.Tetris;

  Tetris.BOARD_COLS = 10;
  Tetris.BOARD_ROWS = 22;
  Tetris.HIDDEN_ROWS = 2;
  Tetris.VISIBLE_ROWS = 20;

  Tetris.PIECE_TYPES = /** @type {const} */ (["I", "J", "L", "O", "S", "T", "Z"]);

  Tetris.PIECE_COLORS = {
    I: "#4dd7ff",
    J: "#5a8dff",
    L: "#ff9a43",
    O: "#ffe14a",
    S: "#54e06b",
    T: "#c06bff",
    Z: "#ff5a6a",
  };

  function r0(offsets) {
    return offsets;
  }
  function r1(offsets) {
    // Clockwise in screen coords (y+ is down): (x, y) -> (-y, x)
    return offsets.map(([x, y]) => [-y, x]);
  }
  function r2(offsets) {
    return offsets.map(([x, y]) => [-x, -y]);
  }
  function r3(offsets) {
    // Counter-clockwise in screen coords: (x, y) -> (y, -x)
    return offsets.map(([x, y]) => [y, -x]);
  }

  const BASE = {
    J: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [-1, 1],
    ],
    L: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
    S: [
      [-1, 1],
      [0, 1],
      [0, 0],
      [1, 0],
    ],
    T: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [0, 1],
    ],
    Z: [
      [-1, 0],
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  };

  Tetris.PIECE_SHAPES = {
    J: [r0(BASE.J), r1(BASE.J), r2(BASE.J), r3(BASE.J)],
    L: [r0(BASE.L), r1(BASE.L), r2(BASE.L), r3(BASE.L)],
    S: [r0(BASE.S), r1(BASE.S), r2(BASE.S), r3(BASE.S)],
    T: [r0(BASE.T), r1(BASE.T), r2(BASE.T), r3(BASE.T)],
    Z: [r0(BASE.Z), r1(BASE.Z), r2(BASE.Z), r3(BASE.Z)],
    // I uses integer offsets paired with the I kick table below.
    I: [
      [
        [-1, 0],
        [0, 0],
        [1, 0],
        [2, 0],
      ],
      [
        [1, -1],
        [1, 0],
        [1, 1],
        [1, 2],
      ],
      [
        [-1, 1],
        [0, 1],
        [1, 1],
        [2, 1],
      ],
      [
        [0, -1],
        [0, 0],
        [0, 1],
        [0, 2],
      ],
    ],
    // O is invariant under rotation; treat all rotations the same.
    O: [
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
    ],
  };

  Tetris.rotateIndex = function rotateIndex(rot, dir) {
    const next = (rot + (dir === "ccw" ? 3 : 1)) % 4;
    return next;
  };

  // SRS kicks converted for y+ down.
  // Each entry is a list of (dx, dy) offsets to try, in order.
  Tetris.SRS_KICKS = {
    JLSTZ: {
      "0>1": [
        [0, 0],
        [-1, 0],
        [-1, -1],
        [0, 2],
        [-1, 2],
      ],
      "1>0": [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, -2],
        [1, -2],
      ],
      "1>2": [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, -2],
        [1, -2],
      ],
      "2>1": [
        [0, 0],
        [-1, 0],
        [-1, -1],
        [0, 2],
        [-1, 2],
      ],
      "2>3": [
        [0, 0],
        [1, 0],
        [1, -1],
        [0, 2],
        [1, 2],
      ],
      "3>2": [
        [0, 0],
        [-1, 0],
        [-1, 1],
        [0, -2],
        [-1, -2],
      ],
      "3>0": [
        [0, 0],
        [-1, 0],
        [-1, 1],
        [0, -2],
        [-1, -2],
      ],
      "0>3": [
        [0, 0],
        [1, 0],
        [1, -1],
        [0, 2],
        [1, 2],
      ],
    },
    I: {
      "0>1": [
        [0, 0],
        [-2, 0],
        [1, 0],
        [-2, 1],
        [1, -2],
      ],
      "1>0": [
        [0, 0],
        [2, 0],
        [-1, 0],
        [2, -1],
        [-1, 2],
      ],
      "1>2": [
        [0, 0],
        [-1, 0],
        [2, 0],
        [-1, -2],
        [2, 1],
      ],
      "2>1": [
        [0, 0],
        [1, 0],
        [-2, 0],
        [1, 2],
        [-2, -1],
      ],
      "2>3": [
        [0, 0],
        [2, 0],
        [-1, 0],
        [2, -1],
        [-1, 2],
      ],
      "3>2": [
        [0, 0],
        [-2, 0],
        [1, 0],
        [-2, 1],
        [1, -2],
      ],
      "3>0": [
        [0, 0],
        [1, 0],
        [-2, 0],
        [1, 2],
        [-2, -1],
      ],
      "0>3": [
        [0, 0],
        [-1, 0],
        [2, 0],
        [-1, -2],
        [2, 1],
      ],
    },
    O: {
      "0>1": [[0, 0]],
      "1>2": [[0, 0]],
      "2>3": [[0, 0]],
      "3>0": [[0, 0]],
      "1>0": [[0, 0]],
      "2>1": [[0, 0]],
      "3>2": [[0, 0]],
      "0>3": [[0, 0]],
    },
  };
})();

