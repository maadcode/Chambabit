export type SfxKey =
  | 'sfx_step'
  | 'sfx_interact'
  | 'sfx_aura_ping'
  | 'sfx_decision_good'
  | 'sfx_decision_trap'
  | 'sfx_block_advance'
  | 'sfx_overtime'
  | 'sfx_austerity'
  | 'sfx_report_ready';

type ZzfxParams = [
  volume?: number,
  randomness?: number,
  frequency?: number,
  attack?: number,
  sustain?: number,
  release?: number,
  shape?: number,
  shapeCurve?: number,
  slide?: number,
  deltaSlide?: number,
  pitchJump?: number,
  pitchJumpTime?: number,
  repeatTime?: number,
  noise?: number,
  modulation?: number,
  bitCrush?: number,
  delay?: number,
  sustainVolume?: number,
  decay?: number,
  tremolo?: number,
];

const SAMPLE_RATE = 44100;

const SFX_PRESETS: Record<SfxKey, ZzfxParams> = {
  sfx_step: [0.16, 0.08, 170, 0.005, 0.015, 0.04, 4, 1.2, -3, 0, 0, 0, 0, 0.3, 0, 0, 0, 0.6, 0.01],
  sfx_interact: [0.35, 0.03, 520, 0.01, 0.04, 0.09, 0, 1, 2.5, 0, 140, 0.04, 0, 0, 0, 0, 0, 0.8, 0.02],
  sfx_aura_ping: [0.38, 0.02, 740, 0.02, 0.09, 0.18, 0, 0.8, 1.5, 0, 320, 0.06, 0.08, 0, 8, 0, 0.04, 0.85, 0.03],
  sfx_decision_good: [0.42, 0.02, 523, 0.01, 0.08, 0.22, 1, 1.1, 0.5, 0, 260, 0.07, 0.09, 0, 0, 0, 0, 0.9, 0.03],
  sfx_decision_trap: [0.42, 0.04, 290, 0.01, 0.1, 0.24, 2, 1.8, -4.5, -0.2, -90, 0.06, 0.06, 0.25, 0, 0.35, 0, 0.8, 0.04],
  sfx_block_advance: [0.45, 0.02, 440, 0.01, 0.11, 0.28, 1, 1, 1.2, 0, 220, 0.08, 0.1, 0, 0, 0, 0.03, 0.9, 0.04],
  sfx_overtime: [0.4, 0.02, 340, 0.03, 0.12, 0.32, 0, 1.1, -1.8, 0, -65, 0.12, 0, 0, 3, 0, 0.04, 0.75, 0.05],
  sfx_austerity: [0.42, 0.02, 240, 0.01, 0.1, 0.28, 2, 1.4, -3.2, 0, -70, 0.09, 0, 0.15, 0, 0.2, 0, 0.7, 0.03],
  sfx_report_ready: [0.48, 0.02, 587, 0.01, 0.15, 0.36, 1, 1, 0.8, 0, 293, 0.08, 0.1, 0, 0, 0, 0.05, 0.9, 0.05],
};

class ZzfxAudioEngine {
  private ctx: AudioContext | null = null;
  private readonly bufferCache = new Map<SfxKey, AudioBuffer>();
  private muted = false;
  private lastStepAt = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    try {
      const ctx = this.getOrCreateContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {
          // Ignore autoplay restrictions before user gesture
        });
      }
    } catch {
      // Ignore AudioContext restriction in restricted environments
    }
  }

  play(key: SfxKey): void {
    if (this.muted || typeof window === 'undefined') {
      return;
    }

    if (key === 'sfx_step') {
      const now = performance.now();
      if (now - this.lastStepAt < 210) {
        return;
      }
      this.lastStepAt = now;
    }

    try {
      const ctx = this.getOrCreateContext();
      if (!ctx) return;

      if (ctx.state === 'suspended') {
        try {
          ctx.resume().catch(() => undefined);
        } catch {
          // Safe no-op if resume throws synchronously
        }
      }

      let buffer = this.bufferCache.get(key);
      if (!buffer) {
        const samples = this.synthesizeSamples(SFX_PRESETS[key]);
        if (samples.length === 0) return;
        buffer = ctx.createBuffer(1, samples.length, SAMPLE_RATE);
        buffer.getChannelData(0).set(samples);
        this.bufferCache.set(key, buffer);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
    } catch {
      // Safe no-op in headless or audio-restricted environments
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (this.ctx) {
      return this.ctx;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private synthesizeSamples(params: ZzfxParams): Float32Array {
    const [
      volume = 1,
      randomness = 0.05,
      frequency = 220,
      attack = 0,
      sustain = 0,
      release = 0.1,
      shape = 0,
      shapeCurve = 1,
      slide = 0,
      deltaSlide = 0,
      pitchJump = 0,
      pitchJumpTime = 0,
      repeatTime = 0,
      noise = 0,
      modulation = 0,
      bitCrush = 0,
      delay = 0,
      sustainVolume = 1,
      decay = 0,
      tremolo = 0,
    ] = params;

    const PI2 = Math.PI * 2;
    let startSlide = (slide * 500 * PI2) / SAMPLE_RATE / SAMPLE_RATE;
    let startFrequency =
      (frequency * (1 + randomness * 2 * Math.random() - randomness) * PI2) / SAMPLE_RATE;
    const modPhaseInc = (modulation * PI2) / SAMPLE_RATE;
    const pitchJumpFreq = (pitchJump * PI2) / SAMPLE_RATE;
    const pitchJumpSamples = (pitchJumpTime * SAMPLE_RATE) | 0;
    const repeatSamples = (repeatTime * SAMPLE_RATE) | 0;

    const attackSamples = Math.max(1, (attack * SAMPLE_RATE) | 0);
    const decaySamples = (decay * SAMPLE_RATE) | 0;
    const sustainSamples = (sustain * SAMPLE_RATE) | 0;
    const releaseSamples = (release * SAMPLE_RATE) | 0;
    const delaySamples = (delay * SAMPLE_RATE) | 0;
    const length =
      attackSamples + decaySamples + sustainSamples + releaseSamples + delaySamples;

    const buffer = new Float32Array(length);
    const deltaSlideStep = (deltaSlide * 500 * PI2) / Math.pow(SAMPLE_RATE, 3);

    let t = 0;
    let tm = 0;
    let i = 0;
    let j = 1;
    let r = 0;
    let c = 0;
    let s = 0;

    const b1 = attackSamples + decaySamples;
    const b2 = b1 + sustainSamples;
    const b3 = b2 + releaseSamples;

    for (; i < length; buffer[i++] = s * volume * 0.45) {
      if (++c > ((bitCrush * 100) | 0)) {
        c = 0;
        s = t;
        // Core oscillator waveform
        s = shape
          ? shape > 1
            ? shape > 2
              ? shape > 3
                ? Math.sin(Math.pow(s % PI2, 3))
                : Math.max(Math.min(Math.tan(s), 1), -1)
              : 1 - (((((2 * s) / PI2) % 2) + 2) % 2)
            : 1 - 4 * Math.abs(Math.round(s / PI2) - s / PI2)
          : Math.sin(s);

        s =
          (repeatSamples
            ? 1 - tremolo + tremolo * Math.sin((PI2 * i) / repeatSamples)
            : 1) *
          (s < 0 ? -1 : 1) *
          Math.pow(Math.abs(s), shapeCurve) *
          (i < attackSamples
            ? i / attackSamples
            : i < b1
              ? 1 - ((i - attackSamples) / Math.max(1, decaySamples)) * (1 - sustainVolume)
              : i < b2
                ? sustainVolume
                : i < b3
                  ? ((b3 - i) / Math.max(1, releaseSamples)) * sustainVolume
                  : 0);

        s = delaySamples
          ? s / 2 +
            (delaySamples > i ? 0 : (i < b3 ? 1 : (length - i) / delaySamples) * buffer[i - delaySamples] / 2)
          : s;
      }

      const f =
        (startFrequency += startSlide += deltaSlideStep) *
        Math.cos((tm += modPhaseInc));
      t += f - f * noise * (1 - (((Math.sin(i) + 1) * 1e9) % 2));

      if (j && ++j > pitchJumpSamples) {
        startFrequency += pitchJumpFreq;
        j = 0;
      }

      if (repeatSamples && !(++r % repeatSamples)) {
        startFrequency = (frequency * PI2) / SAMPLE_RATE;
        startSlide = (slide * 500 * PI2) / SAMPLE_RATE / SAMPLE_RATE;
        j = j || 1;
      }
    }

    return buffer;
  }
}

export const sfx = new ZzfxAudioEngine();
