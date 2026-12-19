import test from "node:test";
import assert from "node:assert/strict";
import { Career } from "../src/Career.js";
import { VehiclePhysics, roster } from "../src/physics/VehiclePhysics.js";
import { curve } from "../src/world/Curve.js";
import { crewProfile, rank, stacked } from "../src/network/Session.js";
import { preset, detect, benchmark } from "../src/ui/Settings.js";
import { ComboSystem } from "../src/scoring/ComboSystem.js";

test("v2 saves gain starters and owner overlay is reversible", () => {
  const c = new Career({
    getItem: () =>
      JSON.stringify({ owned: { car5: true }, upgrades: { 5: [1, 2, 0] } }),
  });
  for (const id of [0, 1, 5, 6]) assert.ok(c.access["car" + id]);
  c.full = true;
  assert.ok(
    c.access.map4 && c.access.nitro && c.access.light4 && c.access.car7,
  );
  assert.deepEqual(c.levels(5), [5, 5, 5, 5]);
  c.full = false;
  assert.deepEqual(c.levels(5), [1, 2, 0, 0]);
  assert.ok(!c.access.nitro);
});
test("Nitrous boost lasts four seconds followed by 18 seconds recharge", () => {
  const p = new VehiclePhysics(roster[0], {});
  assert.ok(!p.boost());
  p.tune.nitro = true;
  assert.ok(p.boost());
  p.step(4, {});
  assert.equal(p.nitro, 0);
  assert.equal(p.recharge, 18);
  assert.ok(!p.boost());
  p.step(18, {});
  assert.ok(p.boost());
});
test("Both full sweeps multiply banked points and XP once and expire after nine seconds", () => {
  for (const lanes of [4, 5]) {
    let xp = 0;
    const calls = [];
    const c = new ComboSystem(
      (msg) => calls.push(msg),
      () => {},
      lanes,
    );
    c.reward = (v) => (xp += v);
    for (let i = 0; i < lanes; i++)
      c.step(0.6, 30, (i - (lanes - 1) / 2) * 3.75);
    assert.equal(c.flow, lanes === 4 ? 1.5 : 1.75);
    assert.equal(calls.filter((x) => x.includes("FULL SWEEP")).length, 1);
    c.pass(0.36, 1, 4, { key: 99 }, 40);
    c.bank();
    assert.equal(c.total, 1000 * c.flow);
    assert.equal(xp, 15 * c.flow);
    c.step(9.1, 0, 0);
    assert.equal(c.flow, 1);
  }
});
test("Stunts require crossing events and tight windows", () => {
  const labels = [];
  const c = new ComboSystem(
    (msg, tier) => labels.push([msg, tier]),
    () => {},
  );
  for (const x of [-7.5, -3.75, 0, 3.75]) c.step(0.29, 45, x);
  c.pass(0.09, 1, 2, { moving: true, key: 1 }, 75);
  c.pass(0.35, -1, 2.15, { key: 2 }, 75);
  c.pass(0.4, 1, 2.9, { key: 3 }, 75);
  c.mult = 10;
  for (let i = 0; i < 101; i++) {
    if (i > 0 && i % 25 === 0) c.pass(0.4, 1, 2.9 + i / 10, { key: i }, 80);
    c.step(0.1, 80, 3.75);
  }
  for (const name of [
    "LANE SPLITTER",
    "PIXEL PERFECT",
    "GHOST CUT",
    "TRIPLE THREAT",
    "APEX PREDATOR",
  ])
    assert.ok(
      labels.some(([msg]) => msg.startsWith(name)),
      name,
    );
  assert.equal(labels.filter(([, tier]) => tier === "rare").length, 4);
});
test("Late braking and a fast-lane flash are tied to the actual vehicle", () => {
  const events = [],
    c = new ComboSystem(
      (msg) => events.push(msg),
      () => {},
    );
  const p = { v: 30, x: -7.5, spec: roster[0], d: 0 },
    car = { x: -7.5, d: 7, w: 2, l: 5, key: 123 };
  c.observe(car, p, true, 1.51, 2);
  p.v = 22;
  p.x = -6.6;
  c.observe(car, p, true, 0.1, 2.1);
  c.flash = { time: 1, key: 123, x: -7.5 };
  car.x = -3.75;
  c.pass(2, 3.75, 3, car, 35);
  for (const name of ["LATE BRAKER", "HIGH BEAM BULLY"])
    assert.ok(
      events.some((msg) => msg.startsWith(name)),
      name,
    );
});
test("Rank live points and only stack simultaneous streaks", () => {
  const drivers = new Map([
    ["a", { score: 120, live: 50, mult: 4 }],
    ["b", { score: 0, live: 240, mult: 6 }],
    ["c", { score: 160, live: 0, mult: 1 }],
  ]);
  assert.deepEqual(
    rank(drivers).map((d) => d.id),
    ["b", "a", "c"],
  );
  assert.equal(stacked(drivers), 10);
  assert.equal(stacked(drivers, "b"), 4);
  assert.equal(crewProfile({ name: "A", tag: "12" }), null);
  assert.equal(crewProfile({ name: "Friends", tag: "club" }).tag, "CLUB");
});
test("Curve preserves local lanes and moves continuously across a chunk seam", () => {
  for (const d of [140, 280, 420]) {
    assert.equal(curve(d, 0, 2).x, 2);
    assert.ok(
      Math.abs(curve(d - 0.001, -100, 2).x - curve(d + 0.001, -100, 2).x) <
        0.001,
    );
  }
});
test("Device hints, render presets and benchmark stability recommendations", () => {
  for (const gpu of [
    "Intel UHD Graphics 600",
    "Intel UHD 605",
    "SwiftShader",
    "Celeron",
  ])
    assert.equal(detect({}, gpu), "performance");
  assert.equal(detect({ deviceMemory: 4 }), "performance");
  assert.equal(detect({ hardwareConcurrency: 4 }), "performance");
  assert.equal(detect({ hardwareConcurrency: 8, deviceMemory: 8 }), "auto");
  const low = preset("performance");
  assert.equal(low.scale, 0.7);
  assert.equal(low.bloom, false);
  assert.equal(low.weather, "off");
  assert.equal(low.cap, 30);
  assert.equal(preset("quality", 3).scale, 2);
  assert.equal(benchmark(Array(240).fill(1000 / 48)).choice, "performance");
  assert.equal(benchmark(Array(300).fill(1000 / 60)).choice, "balanced");
  assert.equal(benchmark(Array(500).fill(10)).choice, "quality");
  assert.equal(
    benchmark([10, 10, 10, 10, 10, 10, 10, 10, 10, 50]).choice,
    "performance",
  );
});
