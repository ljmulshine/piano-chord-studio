// ============================================================================
// Web Audio API Warm Piano Synthesizer
// ============================================================================

class PianoAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;

      // Subtle warm compressor to prevent clipping on rich 7-note two-hand chords
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.15;

      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    // iOS Safari unlock: play a 1-sample silent buffer once on first user gesture
    if (!this._iosUnlocked && this.ctx) {
      try {
        const buf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.connect(this.ctx.destination);
        src.start(0);
        this._iosUnlocked = true;
      } catch (_) {}
    }
  }

  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  playNote(midi, startTimeOffset = 0, duration = 2.0, velocity = 0.72) {
    if (this.muted) return;
    this.ensureContext();

    const now = this.ctx.currentTime + startTimeOffset;
    const freq = this.midiToFreq(midi);

    // Stereo panning gently across the keyboard (low = left, high = right)
    const pan = Math.max(-0.55, Math.min(0.55, (midi - 60) / 36));
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) panner.pan.setValueAtTime(pan, now);

    // Warm lowpass filter mimicking piano felt hammer brightness decay
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const peakCutoff = Math.min(6200, freq * 8 + 1200);
    const tailCutoff = Math.min(2000, freq * 2.5 + 320);
    filter.frequency.setValueAtTime(peakCutoff, now);
    filter.frequency.exponentialRampToValueAtTime(tailCutoff, now + 0.55);
    filter.Q.value = 0.7;

    // Note amplitude envelope (fast hammer attack, natural acoustic decay)
    const env = this.ctx.createGain();
    const peakAmp = 0.24 * velocity;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakAmp, now + 0.011);
    env.gain.exponentialRampToValueAtTime(peakAmp * 0.45, now + 0.26);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Additive harmonics for rich acoustic/electric grand warmth
    const partials = [
      { mult: 1.0, type: 'triangle', gain: 0.72, detune: 0 },
      { mult: 2.0, type: 'sine',     gain: 0.24, detune: 1.2 },
      { mult: 3.0, type: 'sine',     gain: 0.09, detune: -1.4 },
      { mult: 4.0, type: 'sine',     gain: 0.035, detune: 2.0 },
    ];

    partials.forEach(p => {
      const osc = this.ctx.createOscillator();
      const pGain = this.ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.mult, now);
      osc.detune.setValueAtTime(p.detune, now);
      pGain.gain.setValueAtTime(p.gain, now);
      osc.connect(pGain);
      pGain.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.06);
    });

    filter.connect(env);
    if (panner) {
      env.connect(panner);
      panner.connect(this.masterGain);
    } else {
      env.connect(this.masterGain);
    }
  }

  playChord(notes, mode = 'block', onEachNote = null) {
    if (!notes || notes.length === 0) return;
    const sorted = [...notes].sort((a, b) => a.midi - b.midi);

    // Slight human strum (14ms) in block mode sounds much warmer than robotic 0ms
    const step = mode === 'arpeggio' ? 0.17 : mode === 'roll' ? 0.055 : 0.014;
    const dur = mode === 'arpeggio' ? 1.85 : 2.25;
    const velScale = Math.min(1, 3.6 / Math.sqrt(sorted.length * 2.5));

    sorted.forEach((n, idx) => {
      const offset = idx * step;
      this.playNote(n.midi, offset, dur, 0.72 * velScale);
      if (onEachNote) {
        setTimeout(() => onEachNote(n.midi), Math.round(offset * 1000));
      }
    });
  }
}

export const audioEngine = new PianoAudioEngine();
