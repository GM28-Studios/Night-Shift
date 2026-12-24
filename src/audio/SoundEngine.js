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
  start(i, motor = 0, swap = 0, exhaust = 0) {
    this.exhaust = exhaust;
    if (i === 8) i = [0, 2, 3, 4][motor];
    this.stop();
    if (!this.ctx) return;
    if (swap) i = [0, 0, 3, 2, 4][swap];
    this.index = i;
    this.previousGear = 1;
    const c = this.ctx;
    this.running = [];
    const [limit, cyl, waves] =
      i === 9
        ? [8500, 10, ["triangle", "sawtooth"]]
        : [
            [7200, 6, ["sawtooth", "triangle"]],
            [7100, 6, ["square", "sawtooth"]],
            [8500, 10, ["triangle", "sawtooth"]],
            [9000, 6, ["sawtooth", "square"]],
            [6500, 8, ["triangle", "square"]],
            [6700, 8, ["sawtooth", "triangle"]],
            [7000, 6, ["triangle", "sawtooth"]],
            [8600, 8, ["square", "triangle"]],
          ][i];
    this.base = (limit * cyl) / 120;
    this.tones = [
      0.5,
      1,
      i === 9 ? 2.5 : [2, 1.5, 2.01, 3, 5.2, 0.75, 2.5, 3.01][i],
    ].map((ratio, j) => {
      const osc = c.createOscillator(),
        amp = c.createGain(),
        f = c.createBiquadFilter();
      f.frequency.value = (900 + i * 350) * [1, 1.3, 0.74, 1.55, 2][exhaust];
      f.Q.value = [1, 1.7, 2, 0.85, 2.3][exhaust];
      osc.type = waves[j] || "sine";
      amp.gain.value = 0;
      osc.connect(f).connect(amp).connect(this.master);
      osc.start();
      this.running.push(osc);
      return { osc, amp, ratio };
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
    this.tones.forEach(({ osc, amp, ratio }, j) => {
      osc.frequency.setTargetAtTime(this.base * ratio * p.rpm, t, 0.052);
      amp.gain.setTargetAtTime(
        (gas ? 0.17 : 0.065) * [0.8, 1, this.index === 4 ? 0.52 : 0.26][j],
        t,
        0.05,
      );
    });
    this.scrub.a.gain.setTargetAtTime(
      Math.max(0, Math.abs(p.vx) - 5) * 0.049 + p.v * 0.00074,
      t,
      0.06,
    );
    if (this.gas && !gas && p.rpm > 0.42 && [0, 1, 5, 6].includes(this.index))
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
