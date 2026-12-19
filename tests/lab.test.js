import { test } from "node:test";
import assert from "node:assert/strict";
import { Career, stages } from "../src/Career.js";
import {
  vehicle,
  roster,
  VehiclePhysics,
  nitroLevel,
  contact,
} from "../src/physics/VehiclePhysics.js";
import { appearance } from "../src/network/Motion.js";
import { defaults } from "../src/ui/HUD.js";
import { build, dispose } from "../src/cars/CarBuilder.js";
import { Box3 } from "three";
test("Lab purchase and four independent upgrade tracks cap at five", () => {
  const c = new Career();
  c.coins = 24999;
  assert.equal(c.buy("car8"), false);
  c.coins++;
  assert.ok(c.buy("car8"));
  assert.equal(c.coins, 0);
  for (let i = 0; i < 4; i++) {
    for (const price of stages) {
      c.coins = price;
      assert.ok(c.upgrade(8, i));
      assert.equal(c.coins, 0);
    }
    c.coins = 1e5;
    assert.equal(c.upgrade(8, i), false);
  }
  assert.deepEqual(c.levels(8), [5, 5, 5, 5]);
  assert.deepEqual(c.levels(0), [0, 0, 0, 0]);
});
test("Braking distance and fade improve at each stage", () => {
  let distance = Infinity,
    heat = Infinity;
  for (let stage = 0; stage <= 5; stage++) {
    const p = new VehiclePhysics(roster[0], { stages: [0, 0, 0, stage] });
    p.v = 75;
    for (let i = 0; i < 600 && p.v > 0; i++) p.step(1 / 90, { KeyS: true });
    assert.equal(p.v, 0);
    assert.ok(p.d < distance && p.heat < heat);
    distance = p.d;
    heat = p.heat;
  }
});
test("Nitrous drains and recovers against the shared 22 second clock", () => {
  const p = new VehiclePhysics(roster[0], { nitro: true });
  assert.equal(nitroLevel(p), 1);
  p.boost();
  for (const expected of [0.5, 0, 0.5, 1]) {
    const dt = p.nitro ? 2 : 9;
    for (let i = 0; i < dt * 8; i++) p.step(0.125, {});
    assert.equal(nitroLevel(p), expected);
  }
});
test("Driver preferences change gain and centering without writing stages", () => {
  const stages = [2, 3, 4, 5];
  const measure = (sensitivity, stiffness) => {
    const p = new VehiclePhysics(roster[0], {
      stages,
      controls: { sensitivity, stiffness },
    });
    p.v = 60;
    for (let i = 0; i < 24; i++) p.step(1 / 90, { KeyD: true });
    const speed = p.vx;
    p.step(0.03, {});
    return [speed, p.steering];
  };
  assert.ok(measure(1.2, 1)[0] > measure(0.8, 1)[0]);
  assert.ok(measure(1, 1.3)[1] < measure(1, 0.7)[1]);
  assert.deepEqual(stages, [2, 3, 4, 5]);
});
test("Bumps separate teammates and transfer rear impact speed without a crash", () => {
  const s = roster[0],
    a = new VehiclePhysics(s, {}),
    b = new VehiclePhysics(s, {});
  a.v = 50;
  b.v = 40;
  const hit = (x, d) =>
    contact(
      { x: 0, d: 0, vx: 4, speed: a.v },
      { x, d, vx: 0, speed: b.v },
      s,
      s,
    );
  assert.equal(hit(3, 0), null);
  const rear = hit(0, s.length - 0.1);
  assert.equal(rear.lateral, false);
  a.bump(rear, -1);
  b.bump(rear, 1);
  assert.ok(b.v > 40 && a.v < 50 && a.v + b.v === 90);
  const side = hit(s.width - 0.2, 0);
  assert.ok(side.lateral);
  a.bump(side, -1);
  b.bump(side, 1);
  a.step(0.02, {});
  b.step(0.02, {});
  assert.ok(a.x < 0 && b.x > 0 && !a.immune && !b.immune);
});
test("Custom recipes survive wire normalization and build grounded cars", () => {
  global.document = {
    createElement: () => ({
      getContext: () => ({ fillRect() {}, fillText() {} }),
    }),
  };
  try {
    for (let i = 0; i < 4; i++) {
      const t = appearance({
        ...defaults(roster[0]),
        i: 8,
        title: "Orbit",
        chassis: i,
        roof: i,
        rear: i,
        fascia: i,
        motor: i,
        brakes: 5,
      });
      assert.equal(vehicle(t).name, "Orbit");
      const root = build(vehicle(t), t);
      const bounds = new Box3().setFromObject(root, true);
      assert.ok(Math.abs(bounds.min.y) < 0.002);
      assert.equal(root.userData.pipes.length, i === 2 ? 4 : 2);
      dispose(root);
    }
  } finally {
    delete global.document;
  }
});
