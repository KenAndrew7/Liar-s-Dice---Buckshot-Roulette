export class SoundFX {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }

  playTone(freq, type, duration, vol = 0.5) {
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playNoise(duration, vol = 0.5) {
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  bang() {
    this.playNoise(0.7, 1.5);
    this.playTone(80, 'sine', 1.0, 1.5);
    setTimeout(() => this.playTone(7500, 'sine', 3.0, 0.05), 100);
  }

  click() {
    this.playTone(1200, 'triangle', 0.05, 0.4);
    setTimeout(() => this.playTone(800, 'square', 0.05, 0.2), 20);
  }

  blankClick() {
    this.playTone(1500, 'triangle', 0.05, 0.6);
    this.playTone(800, 'square', 0.1, 0.3);
    this.playNoise(0.08, 0.5);
  }

  spin() {
    let time = 0;
    for (let i = 0; i < 20; i += 1) {
      time += 20 + i * 4;
      setTimeout(() => this.playTone(900, 'square', 0.02, 0.1), time);
    }
  }

  clatter() {
    for (let i = 0; i < 12; i += 1) {
      setTimeout(() => {
        this.playTone(1000 + Math.random() * 800, 'triangle', 0.03, 0.1);
        this.playNoise(0.04, 0.05);
      }, Math.random() * 600);
    }
  }

  raise() {
    this.playTone(150, 'triangle', 0.1, 0.6);
    setTimeout(() => this.playTone(100, 'sine', 0.2, 0.4), 50);
  }

  thud() {
    this.playTone(100, 'sine', 0.1, 0.8);
    this.playNoise(0.1, 0.2);
  }

  liar() {
    this.playTone(60, 'sawtooth', 0.8, 0.8);
    this.playNoise(0.2, 0.3);
  }
}

export const sfx = new SoundFX();
