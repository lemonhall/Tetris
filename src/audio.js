(() => {
  const Tetris = window.Tetris;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function now(ctx) {
    return ctx ? ctx.currentTime : 0;
  }

  class AudioEngine {
    constructor() {
      this.musicEnabled = true;
      this.sfxEnabled = true;
      this.musicVolume = 0.18;
      this.sfxVolume = 0.35;

      this._ctx = null;
      this._musicGain = null;
      this._sfxGain = null;

      this._musicTimer = null;
      this._musicNextTime = 0;
      this._musicStep = 0;

      this._bpm = 132;
      this._lookahead = 0.14;
      this._scheduleIntervalMs = 40;

      this._lastSfxAt = new Map();
    }

    async arm() {
      // Must be called from a user gesture in most browsers.
      await this._ensureContext();
      if (this._ctx.state === "suspended") await this._ctx.resume();
      this._syncGains();
      if (this.musicEnabled) this._startMusic();
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = Boolean(enabled);
      if (!this._ctx) return;
      if (this.musicEnabled) this._startMusic();
      else this._stopMusic();
    }

    setSfxEnabled(enabled) {
      this.sfxEnabled = Boolean(enabled);
    }

    setMusicVolume(v) {
      const vol = clamp(Number(v), 0, 1);
      if (!Number.isFinite(vol)) return;
      this.musicVolume = vol;
      this._syncGains();
    }

    setSfxVolume(v) {
      const vol = clamp(Number(v), 0, 1);
      if (!Number.isFinite(vol)) return;
      this.sfxVolume = vol;
      this._syncGains();
    }

    playSfx(name, payload) {
      if (!this.sfxEnabled) return;
      // Under Node/selftests, WebAudio won't exist; be a no-op.
      if (!this._ctx || this._ctx.state !== "running") return;

      const t = now(this._ctx) + 0.001;

      if (name === "softDrop") {
        if (!this._rateLimit("softDrop", 0.05)) return;
        this._beep(t, 72, 0.03, 0.12, "square", this._sfxGain);
        return;
      }

      if (name === "rotate") {
        this._beep(t, 79, 0.04, 0.20, "square", this._sfxGain);
        this._beep(t + 0.03, 82, 0.05, 0.12, "square", this._sfxGain);
        return;
      }

      if (name === "hardDrop") {
        this._zap(t, 0.10, 0.28);
        return;
      }

      if (name === "lock") {
        this._beep(t, 41, 0.09, 0.35, "triangle", this._sfxGain);
        this._noise(t, 0.03, 0.12);
        return;
      }

      if (name === "lineClear") {
        const c = payload && payload.cleared;
        const melody =
          c === 1
            ? [76, 79]
            : c === 2
              ? [76, 79, 83]
              : c === 3
                ? [76, 79, 83, 86]
                : c === 4
                  ? [76, 79, 83, 86, 91]
                  : [76];
        melody.forEach((m, i) => this._beep(t + i * 0.04, m, 0.05, 0.22, "square", this._sfxGain));
        this._noise(t, 0.04, 0.10);
        return;
      }

      if (name === "pause") {
        this._beep(t, 60, 0.07, 0.22, "square", this._sfxGain);
        this._beep(t + 0.05, 55, 0.08, 0.18, "square", this._sfxGain);
        return;
      }

      if (name === "resume") {
        this._beep(t, 55, 0.07, 0.18, "square", this._sfxGain);
        this._beep(t + 0.05, 60, 0.08, 0.22, "square", this._sfxGain);
        return;
      }

      if (name === "gameOver") {
        [72, 69, 65, 62, 57].forEach((m, i) => this._beep(t + i * 0.08, m, 0.10, 0.20, "square", this._sfxGain));
        this._noise(t + 0.1, 0.15, 0.18);
        return;
      }
    }

    _rateLimit(key, seconds) {
      const t = now(this._ctx);
      const last = this._lastSfxAt.get(key) || -Infinity;
      if (t - last < seconds) return false;
      this._lastSfxAt.set(key, t);
      return true;
    }

    async _ensureContext() {
      if (this._ctx) return;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return; // allow silent mode
      this._ctx = new Ctx();

      this._musicGain = this._ctx.createGain();
      this._sfxGain = this._ctx.createGain();
      this._musicGain.connect(this._ctx.destination);
      this._sfxGain.connect(this._ctx.destination);

      this._syncGains();
    }

    _syncGains() {
      if (!this._ctx) return;
      if (this._musicGain) this._musicGain.gain.value = this.musicVolume;
      if (this._sfxGain) this._sfxGain.gain.value = this.sfxVolume;
    }

    _startMusic() {
      if (!this._ctx || this._musicTimer) return;
      this._musicNextTime = now(this._ctx) + 0.06;
      this._musicStep = 0;
      this._musicTimer = window.setInterval(() => this._musicScheduler(), this._scheduleIntervalMs);
    }

    _stopMusic() {
      if (this._musicTimer) window.clearInterval(this._musicTimer);
      this._musicTimer = null;
    }

    _musicScheduler() {
      if (!this._ctx || !this.musicEnabled || this._ctx.state !== "running") return;
      const secondsPerBeat = 60 / this._bpm;
      const stepDur = secondsPerBeat / 2; // 8th notes
      const horizon = now(this._ctx) + this._lookahead;
      while (this._musicNextTime < horizon) {
        this._scheduleMusicStep(this._musicNextTime, this._musicStep);
        this._musicNextTime += stepDur;
        this._musicStep = (this._musicStep + 1) % 64;
      }
    }

    _scheduleMusicStep(t, step) {
      // A "classic-leaning" minor-key motif (original arrangement, not a transcription).
      // Key center ~A minor.
      const lead = [
        76, 74, 72, 74, 76, 76, 76, null, 74, 74, 74, null, 76, 79, 79, null,
        79, 77, 76, 74, 72, 72, 72, null, 74, 76, 76, null, 74, 72, 74, null,
        76, 74, 72, 74, 76, 76, 76, null, 74, 74, 76, 74, 72, 72, 72, null,
        74, 76, 79, null, 81, 79, 77, 76, 74, 72, 74, null, 72, null, null, null,
      ];
      const bass = [
        45, null, 45, null, 40, null, 40, null, 43, null, 43, null, 40, null, 40, null,
        45, null, 45, null, 40, null, 40, null, 43, null, 43, null, 40, null, 40, null,
        45, null, 45, null, 40, null, 40, null, 43, null, 43, null, 38, null, 38, null,
        43, null, 43, null, 45, null, 45, null, 40, null, 40, null, 43, null, 43, null,
      ];

      const leadMidi = lead[step];
      const bassMidi = bass[step];

      // Melody voice.
      if (leadMidi != null) {
        const accent = step % 8 === 0 ? 0.18 : 0.14;
        this._beep(t, leadMidi, 0.09, accent, "square", this._musicGain);
      }

      // Bass voice (triangle).
      if (bassMidi != null) this._beep(t, bassMidi, 0.12, 0.18, "triangle", this._musicGain);

      // Simple noise percussion.
      if (step % 4 === 2) this._noise(t, 0.03, 0.06, true);
      if (step % 8 === 4) this._noise(t, 0.06, 0.08, false);
    }

    _beep(t, midi, dur, gain, type, outGain) {
      const osc = this._ctx.createOscillator();
      const g = this._ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(midiToFreq(midi), t);

      const attack = 0.006;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      g.connect(outGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _zap(t, dur, gain) {
      // Quick pitch-slide for hard drop.
      const osc = this._ctx.createOscillator();
      const g = this._ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this._sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.03);
      this._noise(t, dur * 0.6, gain * 0.2, true);
    }

    _noise(t, dur, gain, hi = true) {
      const len = Math.max(1, Math.floor(this._ctx.sampleRate * dur));
      const buf = this._ctx.createBuffer(1, len, this._ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (hi ? 0.6 : 1);
      const src = this._ctx.createBufferSource();
      src.buffer = buf;

      const filter = this._ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(hi ? 2500 : 800, t);

      const g = this._ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      src.connect(filter);
      filter.connect(g);
      g.connect(this._sfxGain);
      src.start(t);
      src.stop(t + dur + 0.02);
    }
  }

  Tetris.AudioEngine = AudioEngine;
})();

