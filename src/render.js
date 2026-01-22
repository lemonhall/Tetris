(() => {
  const Tetris = window.Tetris;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lighten(hex, amount) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const rr = clamp(Math.round(r + (255 - r) * amount), 0, 255);
    const gg = clamp(Math.round(g + (255 - g) * amount), 0, 255);
    const bb = clamp(Math.round(b + (255 - b) * amount), 0, 255);
    return `rgb(${rr} ${gg} ${bb})`;
  }

  function darken(hex, amount) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const rr = clamp(Math.round(r * (1 - amount)), 0, 255);
    const gg = clamp(Math.round(g * (1 - amount)), 0, 255);
    const bb = clamp(Math.round(b * (1 - amount)), 0, 255);
    return `rgb(${rr} ${gg} ${bb})`;
  }

  function computeLayout(width, height) {
    const margin = 18;
    const gap = 18;
    const panelCols = 6;

    const availW = Math.max(1, width - margin * 2 - gap * 2);
    const availH = Math.max(1, height - margin * 2);
    const cellFromW = Math.floor(availW / (Tetris.BOARD_COLS + panelCols * 2));
    const cellFromH = Math.floor(availH / Tetris.VISIBLE_ROWS);
    const cell = Math.max(8, Math.min(cellFromW, cellFromH));

    const panelW = panelCols * cell;
    const boardW = Tetris.BOARD_COLS * cell;
    const boardH = Tetris.VISIBLE_ROWS * cell;
    const totalW = panelW + gap + boardW + gap + panelW;

    const startX = Math.floor((width - totalW) / 2);
    const startY = Math.floor((height - boardH) / 2);

    const leftPanel = { x: startX, y: startY, w: panelW, h: boardH };
    const board = { x: startX + panelW + gap, y: startY, w: boardW, h: boardH };
    const rightPanel = { x: board.x + boardW + gap, y: startY, w: panelW, h: boardH };

    return { margin, gap, cell, leftPanel, board, rightPanel };
  }

  function drawPanel(ctx, rect) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
  }

  function drawCell(ctx, x, y, size, color, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);

    ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);

    ctx.strokeStyle = lighten(color, 0.25);
    ctx.beginPath();
    ctx.moveTo(x + 1, y + size - 1);
    ctx.lineTo(x + 1, y + 1);
    ctx.lineTo(x + size - 1, y + 1);
    ctx.stroke();

    ctx.strokeStyle = darken(color, 0.25);
    ctx.beginPath();
    ctx.moveTo(x + size - 1, y + 1);
    ctx.lineTo(x + size - 1, y + size - 1);
    ctx.lineTo(x + 1, y + size - 1);
    ctx.stroke();

    ctx.globalAlpha = 1;
  }

  function drawPieceInBox(ctx, type, box, cellSize, alpha = 1) {
    if (!type) return;
    const shape = Tetris.PIECE_SHAPES[type][0];
    const xs = shape.map(([dx]) => dx);
    const ys = shape.map(([, dy]) => dy);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;

    const maxCells = 4;
    const mini = Math.max(6, Math.floor((Math.min(box.w, box.h) * 0.7) / maxCells));
    const startX = Math.floor(box.x + (box.w - w * mini) / 2);
    const startY = Math.floor(box.y + (box.h - h * mini) / 2);
    const color = Tetris.PIECE_COLORS[type];

    for (const [dx, dy] of shape) {
      const x = startX + (dx - minX) * mini;
      const y = startY + (dy - minY) * mini;
      drawCell(ctx, x, y, mini, color, alpha);
    }
  }

  function drawBoard(ctx, layout, game) {
    const { cell, board } = layout;

    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(board.x, board.y, board.w, board.h);

    // Subtle grid.
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 1; x < Tetris.BOARD_COLS; x += 1) {
      const xx = board.x + x * cell + 0.5;
      ctx.beginPath();
      ctx.moveTo(xx, board.y);
      ctx.lineTo(xx, board.y + board.h);
      ctx.stroke();
    }
    for (let y = 1; y < Tetris.VISIBLE_ROWS; y += 1) {
      const yy = board.y + y * cell + 0.5;
      ctx.beginPath();
      ctx.moveTo(board.x, yy);
      ctx.lineTo(board.x + board.w, yy);
      ctx.stroke();
    }

    // Locked cells.
    for (let y = Tetris.HIDDEN_ROWS; y < Tetris.BOARD_ROWS; y += 1) {
      for (let x = 0; x < Tetris.BOARD_COLS; x += 1) {
        const v = game.board[y][x];
        if (!v) continue;
        const color = Tetris.PIECE_COLORS[v] || "#ffffff";
        const px = board.x + x * cell;
        const py = board.y + (y - Tetris.HIDDEN_ROWS) * cell;
        drawCell(ctx, px, py, cell, color, 1);
      }
    }

    // Ghost.
    if (!game.gameOver && game.active) {
      const dist = Tetris.getDropDistance(game.board, game.active);
      const ghost = { ...game.active, y: game.active.y + dist };
      const ghostCells = Tetris.getPieceCells(ghost);
      const color = Tetris.PIECE_COLORS[ghost.type];
      for (const [x, y] of ghostCells) {
        if (y < Tetris.HIDDEN_ROWS) continue;
        const px = board.x + x * cell;
        const py = board.y + (y - Tetris.HIDDEN_ROWS) * cell;
        drawCell(ctx, px, py, cell, color, 0.18);
      }
    }

    // Active piece.
    if (!game.gameOver && game.active) {
      const cells = Tetris.getPieceCells(game.active);
      const color = Tetris.PIECE_COLORS[game.active.type];
      for (const [x, y] of cells) {
        if (y < Tetris.HIDDEN_ROWS) continue;
        const px = board.x + x * cell;
        const py = board.y + (y - Tetris.HIDDEN_ROWS) * cell;
        drawCell(ctx, px, py, cell, color, 1);
      }
    }
  }

  function drawText(ctx, x, y, text, { size = 12, weight = 600, alpha = 0.85 } = {}) {
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = `${weight} ${size}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(text, x, y);
  }

  Tetris.render = function render(ctx, view, game) {
    const { width, height } = view;
    const layout = computeLayout(width, height);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
    ctx.fillRect(0, 0, width, height);

    drawPanel(ctx, layout.leftPanel);
    drawPanel(ctx, layout.board);
    drawPanel(ctx, layout.rightPanel);

    // Left panel: Hold.
    drawText(ctx, layout.leftPanel.x + 12, layout.leftPanel.y + 10, "HOLD", { size: 12 });
    const holdBox = {
      x: layout.leftPanel.x + 10,
      y: layout.leftPanel.y + 34,
      w: layout.leftPanel.w - 20,
      h: layout.cell * 6,
    };
    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.fillRect(holdBox.x, holdBox.y, holdBox.w, holdBox.h);
    drawPieceInBox(ctx, game.holdType, holdBox, layout.cell);
    drawText(ctx, layout.leftPanel.x + 12, holdBox.y + holdBox.h + 16, "Z/X rotate", {
      size: 12,
      weight: 600,
      alpha: 0.7,
    });
    drawText(ctx, layout.leftPanel.x + 12, holdBox.y + holdBox.h + 34, "Space hard drop", {
      size: 12,
      weight: 600,
      alpha: 0.7,
    });
    drawText(ctx, layout.leftPanel.x + 12, holdBox.y + holdBox.h + 52, "C hold, P pause", {
      size: 12,
      weight: 600,
      alpha: 0.7,
    });
    drawText(ctx, layout.leftPanel.x + 12, holdBox.y + holdBox.h + 70, "R restart", {
      size: 12,
      weight: 600,
      alpha: 0.7,
    });

    // Right panel: Next.
    drawText(ctx, layout.rightPanel.x + 12, layout.rightPanel.y + 10, "NEXT", { size: 12 });
    const slotH = Math.floor(layout.cell * 3.2);
    for (let i = 0; i < 5; i += 1) {
      const box = {
        x: layout.rightPanel.x + 10,
        y: layout.rightPanel.y + 34 + i * (slotH + 8),
        w: layout.rightPanel.w - 20,
        h: slotH,
      };
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.fillRect(box.x, box.y, box.w, box.h);
      drawPieceInBox(ctx, game.nextQueue[i], box, layout.cell, 1);
    }

    // Right panel: Score.
    const hudY = layout.rightPanel.y + 34 + 5 * (slotH + 8) + 10;
    drawText(ctx, layout.rightPanel.x + 12, hudY, `Score: ${game.score}`, { size: 13, weight: 700 });
    drawText(ctx, layout.rightPanel.x + 12, hudY + 18, `Lines: ${game.lines}`, { size: 13, weight: 700 });
    drawText(ctx, layout.rightPanel.x + 12, hudY + 44, `Speed: ${game.gravityIntervalMs()}ms`, {
      size: 12,
      weight: 600,
      alpha: 0.7,
    });

    drawBoard(ctx, layout, game);

    if (game.paused || game.gameOver) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(layout.board.x, layout.board.y, layout.board.w, layout.board.h);
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.font = "800 30px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        game.gameOver ? "Game Over" : "Paused",
        layout.board.x + layout.board.w / 2,
        layout.board.y + layout.board.h / 2,
      );
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.font = "600 14px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(
        game.gameOver ? "Press R to restart" : "Press P to resume",
        layout.board.x + layout.board.w / 2,
        layout.board.y + layout.board.h / 2 + 28,
      );
    }
  };
})();
