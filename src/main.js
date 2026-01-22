(() => {
  function resizeCanvasToCssSize(canvas, ctx) {
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    const pixelWidth = Math.floor(width * dpr);
    const pixelHeight = Math.floor(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height, dpr };
  }

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: true });

  const game = new window.Tetris.Game();
  const keyboard = window.Tetris.createKeyboardController(game);

  let view = { width: 0, height: 0, dpr: 1 };

  function onResize() {
    view = resizeCanvasToCssSize(canvas, ctx);
  }

  window.addEventListener("resize", onResize, { passive: true });
  onResize();

  let last = performance.now();
  function frame(now) {
    const delta = Math.min(50, Math.max(0, now - last));
    last = now;

    keyboard.update(delta);
    game.tick(delta);
    window.Tetris.render(ctx, view, game);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
