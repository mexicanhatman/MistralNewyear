const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];

export class GenerativeAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.timer = null;
    this.step = 0;
    this.playing = false;
  }

  async start() {
    if (this.playing) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('This browser does not support Web Audio.');

    const context = new AudioContextClass();
    const master = context.createGain();
    this.context = context;
    this.master = master;
    this.playing = true;
    this.step = 0;

    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.exponentialRampToValueAtTime(0.16, context.currentTime + 1.2);
    master.connect(context.destination);
    this.startPad(context, master);
    this.pluck();
    this.timer = setInterval(() => this.pluck(), 380);
    await context.resume();
  }

  startPad(context, master) {
    const padGain = context.createGain();
    padGain.gain.value = 0.12;
    padGain.connect(master);

    [110, 164.81, 220].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index * 4 - 4;
      gain.gain.value = 0.22 / (index + 1);
      oscillator.connect(gain);
      gain.connect(padGain);
      oscillator.start();
    });
  }

  pluck() {
    if (!this.playing || !this.context || !this.master) return;
    const context = this.context;
    const now = context.currentTime;
    const index = (this.step * 2 + Math.floor(Math.random() * 3)) % SCALE.length;
    const frequency = SCALE[index] * (Math.random() > 0.82 ? 2 : 1);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();

    oscillator.type = this.step % 3 === 0 ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + 1.9);
    this.step += 1;
  }

  stop() {
    this.playing = false;
    clearInterval(this.timer);
    this.timer = null;
    const context = this.context;
    const master = this.master;
    this.context = null;
    this.master = null;

    if (context && master) {
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0.0001, context.currentTime, 0.08);
      setTimeout(() => context.close().catch(() => {}), 350);
    }
  }
}
