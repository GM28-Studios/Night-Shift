import { roster } from "../cars/CarCatalog.js";
// Redline, firing count per two revolutions, wave shapes, overtone and filter cutoff.
const voices = [
  [7200, 6, ["sawtooth", "triangle"], 2, 900],
  [7100, 6, ["square", "sawtooth"], 1.5, 1250],
  [8500, 10, ["triangle", "sawtooth"], 2.01, 1600],
  [9000, 6, ["sawtooth", "square"], 3, 1950],
  [6500, 8, ["triangle", "square"], 5.2, 2300],
  [6700, 8, ["sawtooth", "triangle"], 0.75, 2650],
  [7000, 6, ["triangle", "sawtooth"], 2.5, 3000],
  [8600, 8, ["square", "triangle"], 3.01, 3350],
  [8400, 4, ["sawtooth", "square", "triangle"], 3.99, 3700],
  [8500, 10, ["triangle", "sawtooth"], 2.5, 4050],
  [7300, 8, ["sawtooth", "triangle", "square"], 1.51, 920],
  [7500, 8, ["sawtooth", "triangle", "sine"], 5.81, 2250],
  [6500, 8, ["triangle", "square", "sawtooth"], 4.52, 890],
  [6200, 8, ["square", "triangle", "sine"], 4.97, 760],
  [8000, 6, ["triangle", "sawtooth", "square"], 2.06, 2900],
  [7900, 4, ["square", "triangle", "sawtooth"], 1.51, 1050],
  [8700, 10, ["sawtooth", "triangle", "sine"], 3.02, 3750],
  [9150, 8, ["triangle", "sawtooth", "sine"], 4.1, 3350],
  [6500, 12, ["triangle", "square", "sawtooth"], 1.505, 1600],
  [8500, 8, ["sawtooth", "square", "sine"], 2.75, 3100],
  [8250, 8, ["square", "sawtooth", "triangle"], 2.02, 1950],
];
export class SoundEngine {
  unlock() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext());
      this.master = c.createGain();
      this.master.gain.value = 0.36;
      this.master.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const a = this.noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = 2 * Math.random() - 1;
    }
    this.ctx.resume();
  }
  start(i, swap = 0, exhaust = 0) {
    this.exhaust = exhaust;
    i = roster[i].voice;
    this.stop();
    if (!this.ctx) return;
    if (swap) i = [0, 0, 3, 2, 4][swap];
    this.index = i;
    this.previousGear = 1;
    this.lastLimiterBeat = -1;
    const c = this.ctx;
    this.running = [];
    const [limit, cyl, waves, harmonic, cutoff] = voices[i];
    this.base = (limit * cyl) / 120;
    this.tones = [0.5, 1, harmonic].map((ratio, j) => {
      const osc = c.createOscillator(),
        amp = c.createGain(),
        f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = cutoff * [1, 1.3, 0.74, 1.55, 2][exhaust];
      f.Q.value = [1, 1.7, 2, 0.85, 2.3][exhaust];
      osc.type = waves[j] || "sine";
      amp.gain.value = 0;
      osc.connect(f).connect(amp).connect(this.master);
      osc.start();
      this.running.push(osc);
      return { osc, amp, ratio, filter: f, cutoff };
    });
    this.scrub = this.burst(1400, 0, 0, true);
  }
  burst(freq, volume, duration, loop = false, delay = 0, pan = 0) {
    if (!this.ctx) return;
    const c = this.ctx,
      t = c.currentTime + delay,
      s = c.createBufferSource(),
      a = c.createGain(),
      b = c.createBiquadFilter(),
      p = c.createStereoPanner();
    s.buffer = this.noise;
    s.loop = loop;
    p.pan.value = pan;
    b.type = "bandpass";
    b.frequency.value = freq;
    a.gain.setValueAtTime(volume, t);
    s.connect(b).connect(a).connect(p).connect(this.master);
    s.start(t);
    if (loop) this.running.push(s);
    else {
      a.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      s.stop(t + duration);
    }
    return { a, b };
  }
  garage(entry, volume) {
    this.unlock();
    this.master.gain.value = volume * 0.005;
    const t = this.ctx.currentTime;
    if (!entry) {
      if (t < (this.nextClick || 0)) return;
      this.nextClick = t + 0.075;
      this.burst(3800, 0.56, 0.052);
      this.burst(1460, 0.36, 0.077, false, 0.024);
      return;
    }
    // Rollers, pneumatic ratchet, latch impact and delayed wall reflections.
    const lift = this.burst(128, 1.5, 1.08);
    lift.b.frequency.exponentialRampToValueAtTime(440, t + 0.57);
    for (let j = 0; j < 12; j++)
      this.burst(340 + j * 16, 0.44, 0.101, false, j * 0.046, -0.32);
    for (let j = 0; j < 9; j++)
      this.burst(1480 + j * 266, 0.65, 0.09, false, 0.47 + j * 0.024, 0.3);
    this.burst(121, 2.6, 0.53, false, 0.71);
    this.burst(824, 1, 0.21, false, 0.728);
    for (let j = 1; j <= 6; j++)
      this.burst(
        1260 - j * 126,
        0.36 / j,
        0.43,
        false,
        0.73 + j * 0.056,
        (-1) ** j * 0.56,
      );
  }
  chime(tier) {
    if (!this.ctx) return;
    const c = this.ctx,
      t = c.currentTime;
    const frequency = { common: 520, uncommon: 780, rare: 1040 }[tier];
    if (!frequency) return;
    const osc = c.createOscillator(),
      amp = c.createGain();
    osc.frequency.value = frequency;
    osc.frequency.setValueAtTime(frequency * 1.5, t + 0.07);
    amp.gain.setValueAtTime(0.12, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(amp).connect(this.master);
    osc.start();
    osc.stop(t + 0.33);
  }
  pop() {
    if (this.index === 8)
      for (let j = 0; j < 4; j++)
        this.burst(182 + j * 94, 1.2, 0.128, false, j * 0.046);
    this.burst([275, 380, 205, 440, 570][this.exhaust ?? 0], 1, 0.18);
    for (let j = 1; j < [1, 3, 1, 2, 5][this.exhaust ?? 0]; j++)
      this.burst(380 + j * 60, 0.52, 0.09, false, j * 0.055);
    this.burst(640, 0.55, 0.12, false, 0.076);
  }
  whoosh(speed, x) {
    const fx = this.burst(
      750 + speed * 18,
      0.55,
      0.62,
      false,
      0,
      Math.sign(x) * 0.78,
    );
    fx?.b.frequency.exponentialRampToValueAtTime(
      185,
      this.ctx.currentTime + 0.48,
    );
  }
  update(p, gas) {
    if (!this.running?.length) return;
    const t = this.ctx.currentTime;
    if (this.index === 8 && this.gas && !gas && p.rpm > 0.32) this.pop();
    if (this.index === 9) {
      if ((gas && !this.gas) || p.gear < this.previousGear) {
        const tone = this.tones[1].osc.frequency;
        tone.cancelScheduledValues(t);
        tone.setValueAtTime(this.base * Math.min(1, p.rpm + 0.16), t);
      }
      if (this.gas && !gas && p.rpm > 0.38) {
        this.burst(325, 0.72, 0.105);
        this.burst(710, 0.38, 0.085, false, 0.071);
        this.burst(463, 0.26, 0.106, false, 0.157);
      }
      this.previousGear = p.gear;
    }
    // Unequal exhaust pulse spacing and the launch motor modulate the engine harmonics.
    const rumble =
      this.index === 15
        ? 1 + 0.28 * Math.sin(t * p.rpm * 145) + 0.13 * Math.sin(t * p.rpm * 75)
        : 1;
    const limiter = revLimiter(t, p.rpm, gas && !p.shift);
    if (limiter.cut && limiter.beat !== this.lastLimiterBeat) {
      this.lastLimiterBeat = limiter.beat;
      this.burst(275, 0.22, 0.08);
    }
    this.tones.forEach(({ osc, amp, ratio, filter, cutoff }, j) => {
      const drift = Math.sin(t * (7 + j * 1.91) + j) * (0.003 + 0.001 * j);
      osc.frequency.setTargetAtTime(
        this.base * ratio * limiter.rpm * (1 + drift),
        t,
        limiter.cut ? 0.012 : 0.047,
      );
      const load = gas ? 1 : 0.48;
      const speed = Math.min(1, Math.max(0, p.v / 100));
      filter.frequency.setTargetAtTime(
        cutoff * load * (1 - 0.46 * speed) * (limiter.cut ? 0.75 : 1),
        t,
        0.075,
      );
      filter.Q.setTargetAtTime(
        0.55 + (gas ? 0.48 : 0.08) + 0.24 * speed,
        t,
        0.12,
      );
      amp.gain.setTargetAtTime(
        (limiter.cut ? 0.42 : 1) *
          rumble *
          (gas ? 0.17 : 0.065) *
          (j === 2 && this.index === 17 && p.launch ? 1.8 : 1) *
          (this.index === 8
            ? 0.81 + 0.19 * Math.sin(t * 71)
            : this.index === 10 && j === 0
              ? 1.65
              : 1) *
          [0.8, 1, this.index === 4 ? 0.52 : 0.26][j],
        t,
        0.05,
      );
    });
    this.scrub.a.gain.setTargetAtTime(
      Math.max(0, Math.abs(p.vx) - 5) * 0.049 + p.v * 0.00074,
      t,
      0.06,
    );
    if (
      this.gas &&
      !gas &&
      p.rpm > 0.42 &&
      [0, 1, 5, 6, 8, 10, 14, 15, 18, 19, 20].includes(this.index)
    )
      for (let j = 0; j < 5; j++)
        this.burst(2400 - j * 300, 0.56 / (1 + j), 0.174, false, j * 0.075);
    this.gas = gas;
  }
  stop() {
    for (const o of this.running || []) o.stop();
    this.running = [];
    this.gas = false;
  }
}

export function revLimiter(time, rpm, throttle) {
  const beat = Math.floor(time * 8);
  if (!throttle || rpm < 0.985) return { rpm, beat, cut: false };
  const phase = time * 8 - beat;
  return { rpm: 0.96 + 0.04 * (1 - phase), beat, cut: phase < 0.37 };
}
