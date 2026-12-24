const cooldowns = new Map([
  ["THREAD THE NEEDLE ×2", 4],
  ["LANE SPLITTER", 7],
  ["GHOST CUT", 12],
  ["PIXEL PERFECT", 8],
  ["TRIPLE THREAT", 10],
  ["APEX PREDATOR", 25],
  ["DRAFTING", 5],
  ["LATE BRAKER", 4],
  ["HIGH BEAM BULLY", 6],
]);
export class ComboSystem {
  constructor(show, feed, lanes = 5) {
    this.show = show;
    this.feed = feed;
    this.total = 0;
    this.nearMissCount = 0;
    this.clock = 0;
    this.lanes = lanes;
    this.readyAt = new Map();
    this.reset();
  }
  reset() {
    this.chain = this.time = this.apex = 0;
    this.lastClose = -Infinity;
    this.splitUntil = -Infinity;
    this.flash = null;
    this.mult = this.flow = 1;
    this.history = [];
    this.misses = [];
    this.last = null;
    this.seen = Array(this.lanes).fill(-Infinity);
    this.targets = new Map();
  }
  award(label, points, boost = 1, tier = boost === 2 ? "uncommon" : "common") {
    if (this.clock < (this.readyAt.get(label) ?? 0)) return false;
    if (cooldowns.has(label))
      this.readyAt.set(label, this.clock + cooldowns.get(label));
    if (this.persona === 1) boost++;
    const old = this.mult;
    this.mult = Math.min(99, this.mult + boost);
    const gain = Math.round(
      points * (this.mult + (this.allies?.() || 0)) * this.flow,
    );
    this.chain += gain;
    this.time = 5;
    this.show(label + " +" + gain.toLocaleString(), tier);
    if (old < 15 && this.mult >= 15)
      this.feed("is on fire at " + this.mult + "×");
    return true;
  }
  coverage(x, v) {
    const now = this.clock;
    const lane = Math.max(
      0,
      Math.min(this.lanes - 1, Math.round(x / 3.75 + (this.lanes - 1) / 2)),
    );
    if (v >= 15) {
      this.seen[lane] = now;
      while (this.history.length && now - this.history[0].time >= 1.5)
        this.history.shift();
      if (v >= 32 && this.history.some((a) => Math.abs(a.lane - lane) >= 3)) {
        this.splitUntil = now + 0.45;
        if (now - this.lastClose <= 0.6) this.award("LANE SPLITTER", 750, 2);
        this.history = [];
      }
      this.history.push({ lane, time: now });
    }
    const count = this.seen.filter((t) => now - t <= 9).length;
    const next = 1 + Math.max(0, count - 2) * 0.25;
    if (next > this.flow && count === this.lanes)
      this.show("FULL SWEEP +" + next + "× FLOW", "uncommon");
    this.flow = next;
  }
  observe(c, p, brake, dt, t) {
    const clearance = c.d - p.d - (p.spec.length + c.l) / 2;
    if (clearance > 25 || clearance < -15 || p.immune) {
      this.targets.delete(c.key);
      return;
    }
    const state = this.targets.get(c.key) || { draft: 0 };
    this.targets.set(c.key, state);
    state.until = t + 3;
    const dx = Math.abs(c.x - p.x);
    // Require uninterrupted bumper proximity followed by a deliberate lateral exit.
    if (dx < 0.8 && clearance > 0.25 && clearance <= 9 && p.v >= 22) {
      state.draft += dt;
      state.lastAligned = t;
      state.exitX = p.x;
    } else {
      if (
        state.draft >= 1.5 - 1e-8 &&
        t - state.lastAligned < 0.12 &&
        dx >= 0.8 &&
        clearance > 0
      ) {
        state.pullout = t;
        state.origin = state.exitX;
      }
      state.draft = 0;
    }
    if (
      brake &&
      p.v > 23 &&
      clearance > 0 &&
      clearance / (p.v - 23) <= 0.4 &&
      dx < (c.w + p.spec.width) / 2 - 0.07
    )
      state.danger = t;
    if (
      t - state.danger < 1 &&
      clearance > 0 &&
      (p.v <= 23 || dx > (c.w + p.spec.width) / 2) &&
      !state.saved
    ) {
      state.saved = true;
      this.award("LATE BRAKER", 800, 2);
    }
  }
  pass(gap, side, t, c = {}, v = 0) {
    if (gap < 0 || v <= 27) return;
    const state = this.targets.get(c.key);
    if (
      state &&
      t - state.pullout <= 2.5 &&
      Math.abs(c.x - side - state.origin) >= 1.25 &&
      gap < 2.4
    )
      this.award("DRAFTING", 250);
    this.targets.delete(c.key);
    if (
      this.flash?.key === c.key &&
      c.key !== undefined &&
      gap < 2.45 &&
      t - this.flash.time >= 0.8 &&
      t - this.flash.time < 6 &&
      c.x > this.flash.x + 2
    )
      this.award("HIGH BEAM BULLY", 900, 2);
    if (gap > (this.persona === 0 ? 0.55 : 0.45)) return;
    this.nearMissCount++;
    this.lastClose = this.clock;
    if (this.clock <= this.splitUntil) this.award("LANE SPLITTER", 750, 2);
    const pair =
      this.last &&
      this.last.key !== c.key &&
      t >= this.last.t &&
      t - this.last.t <= 0.18 &&
      side * this.last.side < 0;
    if (pair && this.award("THREAD THE NEEDLE ×2", 1000, 2)) {
      if (v >= 45 && (c.moving || this.last.moving))
        this.award("GHOST CUT", 2400, 3, "rare");
      this.last = null;
    } else {
      this.last = { key: c.key, side, t, moving: c.moving };
      this.reward?.(10 * this.flow);
      this.award("NEAR MISS", 500);
    }
    this.misses = this.misses.filter(
      (entry) => t - entry.t <= 2.5 && entry.key !== c.key,
    );
    this.misses.push({ key: c.key, t });
    if (this.misses.length >= 3) {
      this.award("TRIPLE THREAT", 2000, 3, "rare");
      this.misses = [];
    }
    if (gap <= 0.1 && v >= 160 * 0.44704)
      this.award("PIXEL PERFECT", 2800, 3, "rare");
  }
  bank() {
    if (this.chain) {
      this.total += this.chain;
      this.reward?.(this.chain / 200);
      this.share?.(this.chain);
      this.feed("banked " + this.chain.toLocaleString() + " pts");
      this.show("BANKED +" + this.chain.toLocaleString());
    }
    this.chain = this.time = 0;
    this.mult = 1;
    this.apex = 0;
  }
  step(dt, v, x) {
    this.clock += dt;
    if (x !== undefined) this.coverage(x, v);
    this.apex =
      v >= 170 * 0.44704 && this.mult >= 10 && this.clock - this.lastClose <= 3
        ? this.apex + dt
        : 0;
    if (this.apex >= 10) {
      this.award("APEX PREDATOR", 5000, 3, "rare");
      this.apex = 0;
    }
    if (this.time > 0 && (this.time -= dt) <= 0) this.bank();
  }
}
