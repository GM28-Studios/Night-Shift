import test from "node:test";
import assert from "node:assert/strict";
import { roster, matches, prices } from "../src/cars/CarCatalog.js";
import { Career } from "../src/Career.js";
import { measurements, VehiclePhysics } from "../src/physics/VehiclePhysics.js";
import { restoreBuilds } from "../src/ui/HUD.js";
import { appearance } from "../src/network/Motion.js";
import { SoundEngine } from "../src/audio/SoundEngine.js";
test("Gallery filters match starter access, class and owner inventory", () => {
  const c = new Career();
  const group = (k) =>
    roster.filter((s) => matches(s, k, c.access)).map((s) => s.i);
  assert.deepEqual(group("owned"), [0, 1, 6]);
  assert.deepEqual(group("muscle"), [4, 11, 12, 13]);
  assert.ok(group("euro").includes(14) && group("super").includes(10));
  c.full = true;
  assert.deepEqual(group("owned"), group("all"));
  for (const s of roster) {
    assert.equal(appearance({ i: s.i }).i, s.i);
    assert.equal(s.price, prices[s.i]);
  }
});
test("Old slot data is retired once and existing EVO purchases survive", () => {
  let saved = JSON.stringify({
    owned: { car8: true, car9: true },
    upgrades: { 8: [5, 4, 3, 2], 9: [4, 3, 2, 1] },
    coins: 2300,
  });
  const store = { getItem: () => saved, setItem: (_, v) => (saved = v) };
  const c = new Career(store);
  assert.ok(!c.access.car8 && c.access.car9);
  assert.deepEqual(c.levels(8), [0, 0, 0, 0]);
  assert.deepEqual(c.levels(9), [4, 3, 2, 1]);
  assert.ok(c.buy("car8"));
  assert.ok(new Career(store).access.car8);
  const legacy = {
    builds: { 8: { color: "#ffee12" }, 9: { color: "#0055cc" } },
  };
  assert.equal(restoreBuilds(legacy)[8].color, roster[8].color);
  assert.equal(restoreBuilds(legacy)[9].color, "#0055cc");
  assert.equal(
    restoreBuilds({ ...legacy, garageVersion: 2 })[8].color,
    "#ffee12",
  );
});
test("Inspector projects upgraded dry physics without altering cars", () => {
  for (const s of roster) {
    const stock = measurements(s, [0, 0, 0, 0]),
      max = measurements(s, [5, 5, 5, 5]);
    assert.equal(stock[0], s.mph);
    assert.ok(
      max[0] > stock[0] &&
        max[1] < stock[1] &&
        max[2] > stock[2] &&
        max[3] > stock[3],
    );
  }
});
test("Every factory voice starts with finite harmonics and swaps override it", () => {
  const audio = new SoundEngine();
  const node = () => ({
    frequency: {},
    gain: {},
    Q: {},
    connect(o) {
      return o;
    },
    start() {},
    stop() {},
  });
  audio.ctx = {
    createOscillator: node,
    createGain: node,
    createBiquadFilter: node,
  };
  audio.burst = () => ({});
  for (const s of roster) {
    audio.start(s.i);
    assert.ok(
      audio.base > 0 && audio.tones.every((t) => Number.isFinite(t.ratio)),
    );
  }
  audio.start(8, 4);
  assert.equal(audio.index, 4);
  audio.stop();
});

test("Class sizes, prices, gold rims and technology stay within roster rules", () => {
  for (const [key, count] of Object.entries({
    street: 4,
    euro: 4,
    muscle: 4,
    super: 5,
    hyper: 4,
  }))
    assert.equal(roster.filter((s) => s.group === key).length, count);
  for (const s of roster) {
    const premium = ["super", "hyper"].includes(s.group);
    if (s.i >= 11)
      assert.ok(
        premium
          ? s.price >= 7500 && s.price <= 16000
          : s.price >= 2000 && s.price <= 5500,
      );
    if (!premium) {
      assert.ok(!s.tech);
      const car = new VehiclePhysics(s, {});
      car.deploy();
      assert.equal(car.drsTime, 0);
    }
  }
  assert.equal(appearance({ rim: 3, i: 15 }).rim, 3);
});
test("R8 and 918 launch assistance fades and Quattro preserves wet traction", () => {
  for (const spec of roster.filter((s) =>
    ["r8", "spyder"].includes(s.detail),
  )) {
    const car = new VehiclePhysics(spec, { condition: "wet" });
    const base = new VehiclePhysics(
      { ...spec, detail: null, tech: null },
      { condition: "wet" },
    );
    car.step(0.01, { KeyW: true });
    base.step(0.01, { KeyW: true });
    assert.ok(car.v > base.v);
    car.v = base.v = 40;
    for (let i = 0; i < 18; i++) {
      car.step(0.01, { KeyW: true, KeyD: true });
      base.step(0.01, { KeyW: true, KeyD: true });
    }
    assert.equal(car.launch, false);
    if (spec.detail === "r8") assert.ok(car.vx > base.vx);
  }
});
