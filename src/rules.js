(() => {
  const Tetris = window.Tetris;

  function shuffleInPlace(array, rng) {
    for (let i = array.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = array[i];
      array[i] = array[j];
      array[j] = tmp;
    }
  }

  function createEmptyRow() {
    return Array.from({ length: Tetris.BOARD_COLS }, () => 0);
  }

  Tetris.createEmptyBoard = function createEmptyBoard() {
    return Array.from({ length: Tetris.BOARD_ROWS }, () => createEmptyRow());
  };

  Tetris.getPieceCells = function getPieceCells(piece) {
    const shape = Tetris.PIECE_SHAPES[piece.type][piece.rot];
    return shape.map(([dx, dy]) => [piece.x + dx, piece.y + dy]);
  };

  function cellOccupied(board, x, y) {
    if (y < 0) return false;
    return board[y] && board[y][x];
  }

  Tetris.collides = function collides(board, piece) {
    const cells = Tetris.getPieceCells(piece);
    for (const [x, y] of cells) {
      if (x < 0 || x >= Tetris.BOARD_COLS) return true;
      if (y >= Tetris.BOARD_ROWS) return true;
      if (cellOccupied(board, x, y)) return true;
    }
    return false;
  };

  Tetris.tryMove = function tryMove(board, piece, dx, dy) {
    const next = { ...piece, x: piece.x + dx, y: piece.y + dy };
    if (Tetris.collides(board, next)) return null;
    return next;
  };

  Tetris.getDropDistance = function getDropDistance(board, piece) {
    let dy = 0;
    while (true) {
      const next = { ...piece, y: piece.y + dy + 1 };
      if (Tetris.collides(board, next)) return dy;
      dy += 1;
      if (dy > Tetris.BOARD_ROWS + 4) return dy;
    }
  };

  Tetris.lockPiece = function lockPiece(board, piece) {
    const cells = Tetris.getPieceCells(piece);
    for (const [x, y] of cells) {
      if (y < 0) continue;
      if (!board[y]) continue;
      board[y][x] = piece.type;
    }
  };

  Tetris.clearFullLines = function clearFullLines(board) {
    let cleared = 0;
    const remaining = [];

    for (let y = 0; y < board.length; y += 1) {
      const row = board[y];
      const full = row.every((cell) => cell);
      if (full) cleared += 1;
      else remaining.push(row);
    }

    while (remaining.length < Tetris.BOARD_ROWS) remaining.unshift(createEmptyRow());
    return { board: remaining, cleared };
  };

  Tetris.scoreForClearedLines = function scoreForClearedLines(cleared) {
    if (cleared === 1) return 100;
    if (cleared === 2) return 300;
    if (cleared === 3) return 500;
    if (cleared === 4) return 800;
    return 0;
  };

  Tetris.createSevenBag = function createSevenBag(rng = Math.random) {
    /** @type {string[]} */
    let bag = [];

    return {
      nextType() {
        if (bag.length === 0) {
          bag = Array.from(Tetris.PIECE_TYPES);
          shuffleInPlace(bag, rng);
        }
        return bag.pop();
      },
    };
  };

  Tetris.ensureNextQueue = function ensureNextQueue(bag, nextQueue, size) {
    while (nextQueue.length < size) nextQueue.push(bag.nextType());
  };

  Tetris.holdSwap = function holdSwap({ holdType, canHold, activeType, pullNextType }) {
    if (!canHold) return { holdType, canHold, activeType, didHold: false };

    if (holdType == null) {
      const nextType = pullNextType();
      return { holdType: activeType, canHold: false, activeType: nextType, didHold: true };
    }

    return { holdType: activeType, canHold: false, activeType: holdType, didHold: true };
  };

  Tetris.tryRotate = function tryRotate(board, piece, dir) {
    const nextRot = Tetris.rotateIndex(piece.rot, dir);
    const family = piece.type === "I" ? "I" : piece.type === "O" ? "O" : "JLSTZ";
    const key = `${piece.rot}>${nextRot}`;
    const kicks = Tetris.SRS_KICKS[family][key] || [[0, 0]];

    for (const [dx, dy] of kicks) {
      const candidate = { ...piece, rot: nextRot, x: piece.x + dx, y: piece.y + dy };
      if (!Tetris.collides(board, candidate)) return candidate;
    }

    return null;
  };
})();
