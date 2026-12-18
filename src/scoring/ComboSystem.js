export class ComboSystem {
  constructor(show, feed) {
    Object.assign(this, {
      show,
      feed,
      total: 0,
      chain: 0,
      mult: 1,
      time: 0,
      fast: 0,
      last: null,
    });
  }
  award(label, points, boost = 1) {
    if (this.persona === 1) boost++;
    this.mult = Math.min(99, this.mult + boost);
    this.chain += points * this.mult;
    this.time = 5;
    this.show(label + " +" + (points * this.mult).toLocaleString());
    if (this.mult >= 15 && this.mult - boost < 15)
      this.feed("is on fire at " + this.mult + "×");
  }
  pass(gap, side, t) {
    if (gap > 1.6 || gap < -0.08) return;
    if (this.last && t - this.last.t < 0.32 && side * this.last.side < 0) {
      this.award("THREAD THE NEEDLE ×2", 1000, 2);
      this.last = null;
    } else {
      this.last = { side, t };
      if (gap < (this.persona === 0 ? 1.26 : 0.98)) {
        this.reward?.(12);
        this.award("NEAR MISS", 500);
      }
    }
  }
  bank() {
    if (this.chain) {
      this.total += this.chain;
      this.reward?.(this.chain / 200);
      this.feed("banked " + this.chain.toLocaleString() + " pts");
      this.show("BANKED +" + this.chain.toLocaleString());
    }
    this.reset();
  }
  reset() {
    this.time = this.chain = this.fast = 0;
    this.mult = 1;
    this.last = null;
  }
  step(dt, v) {
    this.fast = v > 60 ? this.fast + dt : 0;
    if (this.fast >= 4) {
      this.fast = 0;
      this.award("NO HESITATION", 350);
    }
    if (this.time > 0 && (this.time -= dt) <= 0) this.bank();
  }
}
