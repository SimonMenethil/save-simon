class SoundFX {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        m ? 0 : 0.45,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 26;
      compressor.ratio.value = 3.0;
      compressor.attack.value = 0.012;
      compressor.release.value = 0.22;

      // Extra-soft velvet lowpass warmth filter removes all harsh or bright frequencies
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 1350;
      warmth.Q.value = 0.35;

      const master = ctx.createGain();
      master.gain.value = 0.45;

      master.connect(warmth);
      warmth.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain) return null;
    return { ctx: this.ctx, out: this.masterGain };
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Smooth brown/pink-tinted noise by averaging consecutive samples
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      prev = prev * 0.72 + white * 0.28;
      data[i] = prev;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playSoftTone(
    freq: number,
    endFreq: number,
    duration: number,
    peakGain = 0.085,
    delaySec = 0,
    cutoffHz = 1200
  ) {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const start = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    // Pure rounded sine wave for ultra-gentle, click-free warm timbre
    osc.type = 'sine';
    const jitter = 1 + (Math.random() - 0.5) * 0.012;
    osc.frequency.setValueAtTime(Math.max(45, freq * jitter), start);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(45, endFreq * jitter),
      start + duration
    );

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, start);
    filter.Q.value = 0.4;

    // Cushion envelope with gentle attack and silky fade
    const attack = Math.min(0.032, duration * 0.34);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  private playWhisperBreath(
    duration: number,
    cutoffHz: number,
    peakGain: number,
    delaySec = 0
  ) {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const start = ctx.currentTime + delaySec;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.35;
    filter.frequency.setValueAtTime(cutoffHz, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    src.start(start);
    src.stop(start + duration + 0.03);
  }

  public knock() {
    // Soft oak woodblock tap
    this.playSoftTone(175, 112, 0.12, 0.095, 0, 750);
    this.playSoftTone(108, 72, 0.14, 0.065, 0.01, 520);
  }

  public gateOpen() {
    // Warm storybook felt harp swell
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((n, idx) => {
      this.playSoftTone(n, n * 1.003, 0.65, 0.075, idx * 0.09, 1250);
    });
  }

  public runeSuccess() {
    // Cozy warm kalimba sparkle
    this.playSoftTone(440.0, 440.0, 0.24, 0.08, 0, 1200);
    this.playSoftTone(523.25, 523.25, 0.28, 0.075, 0.07, 1250);
    this.playSoftTone(659.25, 659.25, 0.34, 0.065, 0.14, 1300);
  }

  public error() {
    // Gentle muted cushion double-tap
    this.playSoftTone(205, 168, 0.14, 0.075, 0, 620);
    this.playSoftTone(168, 138, 0.18, 0.07, 0.11, 580);
  }

  public jump() {
    // Soft marimba bounce
    this.playSoftTone(270, 410, 0.14, 0.075, 0, 1050);
    this.playSoftTone(405, 510, 0.1, 0.035, 0.02, 1100);
  }

  public throwKnife() {
    // Gentle silky breeze
    this.playWhisperBreath(0.085, 680, 0.03, 0);
    this.playSoftTone(360, 220, 0.09, 0.055, 0, 950);
  }

  public hit() {
    // Plush cushioned bass thump
    this.playSoftTone(130, 62, 0.17, 0.11, 0, 380);
    this.playWhisperBreath(0.08, 320, 0.025, 0);
  }

  public pickup() {
    // Soft warm kalimba double-note
    this.playSoftTone(493.88, 493.88, 0.16, 0.07, 0, 1200);
    this.playSoftTone(659.25, 659.25, 0.22, 0.065, 0.06, 1250);
  }

  public slice() {
    // Soft warm air swish
    this.playWhisperBreath(0.11, 780, 0.025, 0);
    this.playSoftTone(420, 560, 0.11, 0.045, 0.01, 1100);
  }

  public laser() {
    // Warm low felt cello swell (zero harsh zap)
    this.playSoftTone(240, 135, 0.18, 0.065, 0, 720);
    this.playSoftTone(180, 110, 0.18, 0.045, 0.02, 620);
  }

  public npcSpeak() {
    // Soft flute/kalimba murmur
    const base = 360 + Math.random() * 80;
    this.playSoftTone(base, base * 1.1, 0.09, 0.045, 0, 1050);
    this.playSoftTone(base * 1.2, base * 1.26, 0.09, 0.035, 0.065, 1100);
  }

  public victory() {
    // Warm music-box & harp arpeggio
    const notes = [440.0, 523.25, 659.25, 880.0];
    notes.forEach((n, idx) => {
      this.playSoftTone(n, n, 0.38, 0.075, idx * 0.1, 1300);
    });
  }

  public defeat() {
    // Gentle warm descending music-box cadence
    const notes = [349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playSoftTone(n, n * 0.97, 0.32, 0.07, idx * 0.13, 950);
    });
  }

  public comicFlyOff() {
    // Soft playful slide flute
    this.playSoftTone(520, 220, 0.34, 0.075, 0, 1150);
    this.playSoftTone(240, 680, 0.44, 0.065, 0.18, 1250);
  }

  public cageShatter() {
    // Soft chime scatter
    this.playWhisperBreath(0.12, 720, 0.025, 0);
    this.playSoftTone(480, 310, 0.2, 0.07, 0, 1150);
    this.playSoftTone(660, 430, 0.22, 0.05, 0.05, 1200);
  }

  public firework() {
    // Cozy warm distant pop + soft bell twinkles
    this.playWhisperBreath(0.11, 460, 0.022, 0);
    const pitch = 560 + Math.random() * 190;
    this.playSoftTone(pitch, pitch * 1.08, 0.25, 0.055, 0.03, 1280);
  }
}

export const sfx = new SoundFX();
