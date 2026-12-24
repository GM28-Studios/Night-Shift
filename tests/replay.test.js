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
import { build, dispose, poseAero } from "../src/cars/CarBuilder.js";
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
    for (const spec of [roster[0], ...roster.slice(11)])
      for (let i = 1; i <= 5; i++) {
        const t = appearance({
          ...defaults(spec),
          i: spec.i,
          brakes: 5,
          rim: i % 4,
          kit: i % 4,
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
            assert.ok(
              o.geometry.attributes.normal.array.every(Number.isFinite),
            );
        });
        dispose(car);
      }
  } finally {
    delete global.document;
  }
});

test("Factory deck pipes, center cluster, wing lift and differential flaps survive replay", () => {
  global.document = {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  };
  try {
    for (const s of roster.filter((s) =>
      ["spyder", "huayra", "p1"].includes(s.detail),
    )) {
      const root = build(s, defaults(s)),
        u = root.userData;
      const car = new VehiclePhysics(s, {});
      car.v = 50;
      for (let i = 0; i < 40; i++) car.step(0.01, { KeyS: true });
      assert.ok(car.wingAngle > 0.8);
      poseAero(u, car.wingAngle, 0.09);
      if (s.detail === "huayra") {
        assert.equal(u.pipes.length, 4);
        const before = u.vanes.map((f) => f.rotation.x);
        assert.equal(new Set(before).size, 4);
        const log = new HistoryBuffer();
        log.record(1, car, [], new Map([["guest", { root }]]), 0, true);
        const [yaw, angle] = log.frames[0].peers[0].slice(-2);
        poseAero(u, 0, 0);
        poseAero(u, angle, yaw);
        assert.deepEqual(
          u.vanes.map((f) => f.rotation.x),
          before,
        );
      } else {
        if (s.detail === "spyder")
          assert.ok(
            u.upExit && u.pipes.length === 2 && u.pipes.every((v) => v[1] > 1),
          );
        const high = u.activeWing.position.y;
        poseAero(u, 0.015);
        assert.ok(u.activeWing.position.y < high);
      }
      dispose(root);
    }
  } finally {
    delete global.document;
  }
});
