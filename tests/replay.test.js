import test from "node:test";
import assert from "node:assert/strict";
import { HistoryBuffer, unpack } from "../src/Replay.js";
import {
  vehicle,
  VehiclePhysics,
  roster,
} from "../src/physics/VehiclePhysics.js";
import { appearance } from "../src/network/Motion.js";
import { defaults } from "../src/ui/HUD.js";
import { build, dispose } from "../src/cars/CarBuilder.js";
test("Rolling clips retain eight seconds and copy traffic without aliasing live state", () => {
  const log = new HistoryBuffer(),
    car = { x: 2, d: 600, signal: 1, key: 5, kind: 3 };
  for (let i = 1; i <= 1440; i++)
    log.record(
      i / 120,
      { x: 0, d: 590, yaw: 0.2, nitro: 2 },
      [car],
      new Map(),
      0.14,
      true,
    );
  car.x = 80;
  assert.ok(log.frames.length <= 241);
  assert.ok(log.frames[0].time >= log.frames.at(-1).time - 8);
  assert.ok(log.frames.at(-1).time - log.frames[0].time > 7.9);
  const last = log.frames.at(-1);
  assert.equal(last.nitro, 2);
  assert.deepEqual(unpack(last)[0], {
    x: 2,
    d: 600,
    signal: 1,
    key: 5,
    kind: 3,
    w: 2.38,
    l: 11,
  });
});
test("Reverse requires explicit input and stage four adds seventh gear", () => {
  const p = new VehiclePhysics(roster[0], { stages: [0, 0, 4, 0] });
  p.d = 20;
  p.step(0.1, { KeyR: true });
  assert.ok(p.v < 0 && p.d < 20);
  p.step(0.1, {});
  assert.equal(p.v, 0);
  p.v = 80;
  p.step(0.01, { KeyW: true });
  assert.equal(p.gear, 7);
});
test("Swaps, vinyl and exhaust survive transmission with finite normals", () => {
  global.document = {
    createElement: () => ({
      getContext: () => ({
        fillRect() {},
        fillText() {},
        beginPath() {},
        bezierCurveTo() {},
        lineTo() {},
        moveTo() {},
        fill() {},
      }),
    }),
  };
  try {
    for (let i = 1; i <= 5; i++) {
      const t = appearance({
        ...defaults(roster[0]),
        i: 0,
        swap: 4,
        blower: true,
        cleanGlass: true,
        exhaust: (i % 4) + 1,
        livery: i,
        ink: "#ff3311",
      });
      assert.equal(vehicle(t).engine, roster[4].engine);
      const car = build(vehicle(t), t);
      assert.equal(car.userData.pipes.length, t.exhaust === 1 ? 4 : 2);
      assert.equal(car.userData.butterflies.length, 3);
      car.traverse((o) => {
        if (o.geometry)
          assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));
      });
      dispose(car);
    }
  } finally {
    delete global.document;
  }
});
