// Zeronom's Snow Dash — WebAudio synth sound effects only, no audio files.
// The context is created lazily on the first user gesture (Enter / click / tap).
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  tone(freqFrom, freqTo, duration, type, volume, delay) {
    if (this.muted || !this.ctx) return;
    const start = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, start);
    if (freqTo !== freqFrom) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  // Short blip rising in pitch.
  jump() {
    this.tone(300, 640, 0.12, 'sine', 0.18);
  }

  // Bright single ding.
  star() {
    this.tone(880, 1320, 0.16, 'sine', 0.2);
  }

  // Two-note chime.
  candy() {
    this.tone(660, 660, 0.1, 'triangle', 0.2);
    this.tone(990, 990, 0.16, 'triangle', 0.2, 0.09);
  }

  // Low thud.
  hit() {
    this.tone(150, 55, 0.22, 'square', 0.22);
  }

  // Four descending notes.
  gameOver() {
    const notes = [523, 392, 330, 262];
    notes.forEach((freq, i) => {
      this.tone(freq, freq, 0.24, 'triangle', 0.2, i * 0.17);
    });
  }
}
