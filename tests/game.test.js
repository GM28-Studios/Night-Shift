import { test } from "node:test";
import assert from "node:assert/strict";
import { roster, VehiclePhysics } from "../src/physics/VehiclePhysics.js";
import { ComboSystem } from "../src/scoring/ComboSystem.js";
import { sample, TrafficManager } from "../src/traffic/TrafficManager.js";
import { defaults } from "../src/ui/HUD.js";
import { build, dispose } from "../src/cars/CarBuilder.js";
import { Box3, Scene } from "three";

test("All eleven drivetrains reach their baseline and stop without reversing", () => {
  assert.equal(roster.length, 11);
  for (const s of roster) {
    const p = new VehiclePhysics(s, defaults(s));
    for (let i = 0; i < 5400; i++) p.step(1 / 90, { KeyW: true });
    assert.equal(p.gear, 6);
    assert.ok(Math.abs(p.v / 0.44704 - s.mph * (s.i === 9 ? 1.035 : 1)) < 0.1);
    for (let i = 0; i < 600; i++) p.step(1 / 90, { KeyS: true });
    assert.equal(p.v, 0);
  }
});
test("Body generation produces finite normals, grounded tires and disposable maps", () => {
  global.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, fillText() {} }),
    }),
  };
  try {
    for (const s of roster) {
      const p = build(s, defaults(s));
      const bounds = new Box3().setFromObject(p, true);
      assert.ok(Math.abs(bounds.min.y) < 0.002);
      assert.ok(bounds.max.z - bounds.min.z < 5.4);
      assert.ok(Math.abs(bounds.max.x + bounds.min.x) < 0.01);
      p.traverse((o) => {
        if (o.geometry)
          assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));
      });
      let count = 0;
      p.userData.screen.map.addEventListener("dispose", () => count++);
      dispose(p);
      assert.equal(count, 1);
    }
  } finally {
    delete global.document;
  }
});
test("Traffic is independent of sample order and flash orders expire", () => {
  const orders = new Map();
  for (let i = 0; i < 180; i++) {
    const a = sample(271, 4, 0, i, orders),
      b = sample(271, 4, 1, i, orders);
    assert.deepEqual(a, sample(271, 4, 0, i, new Map()));
    assert.ok(b.x - a.x >= 3.749);
  }
  orders.set(16, { at: 10, dest: 1 });
  assert.equal(sample(271, 4, 0, 13, orders).x, -3.75);
  assert.deepEqual(
    sample(271, 4, 0, 19, orders),
    sample(271, 4, 0, 19, new Map()),
  );
});
test("Flashing targets only nearby traffic ahead and collision recovery is temporary", () => {
  const s = roster[0],
    p = new VehiclePhysics(s, defaults(s));
  const c = { d: 2, x: 0, w: 2, l: 4, key: 4, start: 2 };
  assert.equal(
    p.flash({
      cars: [{ ...c, d: -1, key: 1 }, c],
      target: TrafficManager.prototype.target,
    }).key,
    4,
  );
  assert.ok(p.hits(c));
  p.crash();
  assert.ok(!p.hits(c));
  p.step(3, {});
  assert.ok(p.hits(c));
});
test("Opposite tight passes stack, timeout banks, crash only loses live points", () => {
  const events = [],
    c = new ComboSystem(
      (s) => events.push(s),
      () => {},
    );
  c.pass(0.31, -2, 4, { key: 1 }, 50);
  c.pass(0.36, 2, 4.17, { key: 2 }, 50);
  assert.match(events[1], /THREAD/);
  assert.equal(c.mult, 4);
  c.step(5.1, 0);
  assert.equal(c.total, 5000);
  assert.equal(c.mult, 1);
  c.step(4.1, 68);
  assert.equal(c.chain, 0);
  c.pass(0.25, 2, 14, { key: 3 }, 55);
  assert.equal(c.chain, 1000);
  c.reset();
  assert.equal(c.total, 5000);
  assert.equal(c.chain, 0);
});
test("Traffic pool expands for uniform vehicle types without hiding collision targets", () => {
  const t = new TrafficManager(new Scene()),
    s = roster[0],
    p = new VehiclePhysics(s, defaults(s));
  for (let seed = 1; seed <= 80; seed++) {
    t.reset(seed, 1);
    t.update(0, p, null, null, () => {});
    assert.equal(t.pool.flat().filter((o) => o.visible).length, t.cars.length);
  }
});
