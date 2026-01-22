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

  const audio = new window.Tetris.AudioEngine();
  const game = new window.Tetris.Game({
    onEvent: (name, payload) => {
      audio.playSfx(name, payload);
    },
  });
  const keyboard = window.Tetris.createKeyboardController(game);

  let view = { width: 0, height: 0, dpr: 1 };

  const speedModeEl = document.getElementById("speedMode");
  const difficultyEl = document.getElementById("difficulty");
  const musicToggleEl = document.getElementById("musicToggle");
  const musicVolumeEl = document.getElementById("musicVolume");
  const sfxToggleEl = document.getElementById("sfxToggle");
  const sfxVolumeEl = document.getElementById("sfxVolume");

  function syncGameSettings() {
    game.setSpeedMode(speedModeEl.value);
    game.setDifficulty(difficultyEl.value);
  }
  speedModeEl.addEventListener("change", syncGameSettings);
  difficultyEl.addEventListener("change", syncGameSettings);
  syncGameSettings();

  audio.setMusicEnabled(true);
  audio.setSfxEnabled(true);

  musicVolumeEl.addEventListener("input", () => audio.setMusicVolume(musicVolumeEl.value));
  sfxVolumeEl.addEventListener("input", () => audio.setSfxVolume(sfxVolumeEl.value));
  audio.setMusicVolume(musicVolumeEl.value);
  audio.setSfxVolume(sfxVolumeEl.value);

  function setMusicButton(enabled) {
    musicToggleEl.textContent = enabled ? "Music: On" : "Music: Off";
  }
  function setSfxButton(enabled) {
    sfxToggleEl.textContent = enabled ? "SFX: On" : "SFX: Off";
  }
  setMusicButton(true);
  setSfxButton(true);

  async function tryArmAudio() {
    try {
      await audio.arm();
    } catch {
      audio.setMusicEnabled(false);
      audio.setSfxEnabled(false);
      setMusicButton(false);
      setSfxButton(false);
    }
  }

  let armedOnce = false;
  function armOnce() {
    if (armedOnce) return;
    armedOnce = true;
    tryArmAudio();
    window.removeEventListener("pointerdown", armOnce);
    window.removeEventListener("keydown", armOnce);
  }
  window.addEventListener("pointerdown", armOnce, { passive: true });
  window.addEventListener("keydown", armOnce);

  musicToggleEl.addEventListener("click", async () => {
    if (!armedOnce) armOnce();
    const next = !audio.musicEnabled;
    audio.setMusicEnabled(next);
    setMusicButton(audio.musicEnabled);
  });

  sfxToggleEl.addEventListener("click", async () => {
    if (!armedOnce) armOnce();
    const next = !audio.sfxEnabled;
    audio.setSfxEnabled(next);
    setSfxButton(audio.sfxEnabled);
    audio.playSfx(next ? "resume" : "pause");
  });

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
