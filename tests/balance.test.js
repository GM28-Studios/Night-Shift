import assert from "node:assert/strict";
import test from "node:test";
import { VehiclePhysics, roster } from "../src/physics/VehiclePhysics.js";
import { curve } from "../src/world/Curve.js";
import { conditions, roadEffects } from "../src/Conditions.js";
import { ComboSystem } from "../src/scoring/ComboSystem.js";
import { Career } from "../src/Career.js";
import { HUD } from "../src/ui/HUD.js";

function measure(condition, speed, stage = 0, frames = 81) {
  const p = new VehiclePhysics(roster[0], { condition, stages: [0, stage, 0] });
  for (let j = 0; j < frames; j++) {
    p.v = speed;
    p.step(1 / 90, { KeyD: true });
  }
  const lock = p.vx,
    start = p.x;
  for (let j = 0; j < 90; j++) p.step(1 / 90, {});
  return { lock, travel: p.x, drift: p.x - start };
}
test("Full lock gains 25% and retains high-speed authority", () => {
  const old = 6.9225 * Math.sqrt(roster[0].grip);
  assert.ok(Math.abs(measure("dry", 40).lock / old - 1.25) < 0.005);
  const ratio = measure("dry", 70).lock / measure("dry", 40).lock;
  assert.ok(ratio > 0.92 && ratio < 0.94);
  assert.ok(measure("dry", 70, 0, 1).travel < 0.12);
  assert.ok(measure("dry", 70, 0, 7).travel < 0.75);
  for (const car of roster) {
    const p = new VehiclePhysics(car, { condition: "wet" });
    p.x = 2.75;
    for (let i = 0; i < 2600; i++) {
      p.step(1 / 90, { KeyW: true });
      assert.equal(curve(p.d, 0, p.x).x, 2.75);
    }
  }
});
test("Dry steering reaches 95% in 120–150 ms and centers quickly, while wet tires keep sliding", () => {
  for (const persona of [0, 1]) {
    const measurements = {};
    for (const condition of ["dry", "wet"]) {
      const car = new VehiclePhysics(roster[0], { condition, persona });
      const speeds = [];
      const step = (keys) => {
        car.v = 70;
        car.step(1 / 240, keys);
      };
      for (let frame = 0; frame < 168; frame++) {
        step({ ArrowRight: true });
        speeds.push(car.vx);
      }
      const fullLock = car.vx;
      const rise =
        (speeds.findIndex((speed) => speed >= fullLock * 0.95) + 1) / 240;
      const releaseX = car.x;
      for (let frame = 0; frame < 36; frame++) step({});
      assert.ok(car.steering < 0.01);
      measurements[condition] = {
        rise,
        drift: car.x - releaseX,
        remaining: car.vx / fullLock,
      };
    }
    const { dry, wet } = measurements;
    assert.ok(dry.rise >= 0.12 && dry.rise <= 0.15);
    assert.ok(dry.remaining < 0.07);
    assert.ok(wet.remaining > 0.2 && wet.drift > dry.drift * 1.25);
  }
});
test("Grip, braking and release inertia follow the surface and stage upgrades", () => {
  const dry = measure("dry", 70),
    damp = measure("damp", 70),
    wet = measure("wet", 70);
  assert.ok(dry.drift < damp.drift && damp.drift < wet.drift);
  assert.ok(dry.lock > damp.lock && damp.lock > wet.lock);
  for (let stage = 1; stage <= 3; stage++) {
    assert.ok(
      measure("wet", 70, stage).drift < measure("wet", 70, stage - 1).drift,
    );
    assert.ok(measure("dry", 70, stage).lock < dry.lock * 1.07);
  }
  const speeds = Object.keys(conditions).map((condition) => {
    const p = new VehiclePhysics(roster[0], { condition });
    p.v = 50;
    p.step(0.5, { KeyS: true });
    return p.v;
  });
  assert.ok(speeds[0] < speeds[1] && speeds[1] < speeds[2]);
});
test("Visual presets leave all three condition payouts intact", () => {
  for (const [condition, xp] of [
    ["dry", 100],
    ["damp", 120],
    ["wet", 140],
  ]) {
    for (const weather of ["off", "minimal", "full"]) {
      const c = new Career();
      const effects = roadEffects(condition, { weather });
      assert.equal(effects.rain, condition === "wet" && weather !== "off");
      assert.equal(
        effects.reflections,
        condition !== "dry" && weather !== "off",
      );
      c.award(100 * conditions[condition].payout);
      assert.equal(c.xp, xp);
      assert.equal(c.coins, xp / 2);
    }
  }
});
test("Open lane passes, speed alone and interrupted drafts earn nothing", () => {
  const events = [],
    c = new ComboSystem(
      (msg) => events.push(msg),
      () => {},
    );
  const car = { key: 3, x: 0, d: 10, l: 4, w: 2 },
    p = { x: 0, d: 0, v: 23, spec: roster[0] };
  c.step(12, 80, 0);
  c.pass(0.6, 2.5, 12, car, 80);
  const hold = (seconds) => c.observe(car, p, false, seconds, 12 + seconds);
  hold(1.49);
  p.x = 1;
  hold(0.01);
  p.x = 0;
  hold(0.3);
  c.pass(1, 3, 14, car, 35);
  assert.equal(c.chain, 0);
  assert.equal(events.length, 0);
  c.observe(car, p, false, 1.5, 20);
  p.x = 1;
  c.observe(car, p, false, 0.01, 20.01);
  c.pass(1, 3, 21, car, 35);
  assert.match(events[0], /DRAFTING/);
});
test("Rare awards respect cooldowns across crashes and proximity gates Apex Predator", () => {
  const events = [],
    c = new ComboSystem(
      (msg) => events.push(msg),
      () => {},
    );
  c.pass(0.08, 2, 1, { key: 1 }, 75);
  c.reset();
  c.pass(0.07, 2, 2, { key: 2 }, 75);
  assert.equal(events.filter((m) => m.includes("PIXEL")).length, 1);
  c.mult = 10;
  c.step(10, 80, 0);
  assert.ok(!events.some((m) => m.includes("APEX")));
  c.pass(0.09, 2, 12, { key: 3 }, 75);
  assert.equal(events.filter((m) => m.includes("PIXEL")).length, 2);
});
test("Stunt display never mounts more than two cards and clears queued cards on crash", () => {
  const panel = {
    children: [],
    get childElementCount() {
      return this.children.length;
    },
    append(o) {
      this.children.push(o);
    },
    replaceChildren() {
      this.children = [];
    },
  };
  global.document = { getElementById: () => panel, createElement: () => ({}) };
  const hud = Object.create(HUD.prototype);
  try {
    for (let i = 0; i < 20; i++) hud.show("STUNT " + i, false, "common");
    assert.equal(panel.childElementCount, 2);
    assert.ok(hud.pending.length <= 3);
    hud.clearEvents();
    assert.equal(panel.childElementCount, 0);
    assert.equal(hud.pending.length, 0);
  } finally {
    delete global.document;
  }
});
