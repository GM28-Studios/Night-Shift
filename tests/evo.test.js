import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  vehicle,
  VehiclePhysics,
  roster,
} from "../src/physics/VehiclePhysics.js";
import { defaults } from "../src/ui/HUD.js";
import { Career } from "../src/Career.js";
import { build, dispose } from "../src/cars/CarBuilder.js";
import { appearance, motion, interpolate } from "../src/network/Motion.js";
import { HistoryBuffer } from "../src/Replay.js";
import { Box3 } from "three";

const spec = vehicle({ i: 9 });
test("EVO, Performante and Lab inventory use independent slots", () => {
  assert.equal(spec.name, "Huracán EVO");
  assert.equal(new Set(roster.map((car) => car.i)).size, 9);
  assert.equal(vehicle({ i: 2 }).name, "Huracán Performante");
  assert.equal(
    vehicle({ i: 8, chassis: 0, motor: 1, title: "My Lab" }).name,
    "My Lab",
  );
  const c = new Career();
  c.coins = 4199;
  assert.equal(c.buy("car9"), false);
  c.coins++;
  assert.ok(c.buy("car9"));
  assert.equal(c.coins, 0);
  assert.ok(!c.access.car8);
  c.resetStock();
  assert.ok(!c.access.car9);
  c.full = true;
  assert.ok(c.access.car9 && c.access.car8);
  assert.deepEqual(c.levels(9), [5, 5, 5, 5]);
});
test("Wing eases to low drag and prioritizes downforce over nitrous", () => {
  const p = new VehiclePhysics(spec, { nitro: true });
  const step = (n, keys = {}) => {
    for (let i = 0; i < n; i++) p.step(1 / 90, keys);
  };
  p.v = 40;
  p.deploy();
  step(1);
  assert.ok(p.wingAngle < 0.21 && p.wingAngle > 0.09);
  step(30);
  assert.ok(p.lowDrag);
  p.boost();
  step(26, { KeyD: true });
  assert.ok(!p.lowDrag && p.wingAngle > 0.5);
  step(24, { KeyS: true });
  assert.ok(p.wingAngle > 0.8);
  step(55);
  assert.ok(p.lowDrag);
  const auto = new VehiclePhysics(spec, {});
  auto.v = 66;
  for (let i = 0; i < 40; i++) auto.step(1 / 90, { KeyW: true });
  assert.ok(auto.lowDrag);
  const stock = new VehiclePhysics(roster[2], {});
  stock.deploy();
  stock.step(0.2, {});
  assert.equal(stock.lowDrag, false);
});
test("Wing pitch survives packet smoothing, custom builds, ride height and replay", () => {
  global.document = {
    createElement: () => ({
      getContext: () => ({
        fillRect() {},
        fillText() {},
        beginPath() {},
        lineTo() {},
        moveTo() {},
        fill() {},
      }),
    }),
  };
  try {
    const look = appearance({
      ...defaults(spec),
      i: 9,
      brakes: 5,
      ride: 0,
      swap: 4,
      blower: true,
      lit: true,
      livery: 5,
      cleanGlass: true,
    });
    assert.equal(look.i, 9);
    const root = build(vehicle(look), look);
    const { pipes, activeWing, butterflies, body } = root.userData;
    assert.equal(butterflies.length, 3);
    assert.equal(activeWing.parent, body);
    assert.equal(pipes.length, 2);
    assert.equal(pipes[0][0], -pipes[1][0]);
    assert.ok(Math.abs(pipes[0][1] - 0.544) < 0.001);
    assert.ok(Math.abs(new Box3().setFromObject(root, true).min.y) < 0.002);
    const p = motion({ wingAngle: 0.9, time: 500 });
    const r = interpolate(motion({ wingAngle: 0.012 }), p, 501, 0.016);
    assert.ok(r.wingAngle < 0.9 && r.wingAngle > 0.012);
    activeWing.rotation.x = -r.wingAngle;
    const history = new HistoryBuffer();
    history.record(1, p, [], new Map([["driver", { root }]]), 0, false);
    assert.equal(history.frames[0].wingAngle, 0.9);
    assert.equal(history.frames[0].peers[0].at(-1), r.wingAngle);
    let count = 0;
    activeWing.children[0].geometry.addEventListener("dispose", () => count++);
    dispose(root);
    assert.equal(count, 1);
  } finally {
    delete global.document;
  }
});
test("Static page IDs are unique", () => {
  const ids = [
    ...readFileSync(new URL("../index.html", import.meta.url), "utf8").matchAll(
      /\bid="([^"]+)"/g,
    ),
  ].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
});
