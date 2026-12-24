import test from "node:test";
import assert from "node:assert/strict";
import { roster, matches, prices } from "../src/cars/CarCatalog.js";
import { Career } from "../src/Career.js";
import { measurements } from "../src/physics/VehiclePhysics.js";
import { restoreBuilds } from "../src/ui/HUD.js";
import { appearance } from "../src/network/Motion.js";
import { SoundEngine } from "../src/audio/SoundEngine.js";
test("Gallery filters match starter access, class and owner inventory", () => {
  const c = new Career();
  const group = (k) =>
    roster.filter((s) => matches(s, k, c.access)).map((s) => s.i);
  assert.deepEqual(group("owned"), [0, 1, 6]);
  assert.deepEqual(group("muscle"), [4]);
  assert.ok(group("euro").includes(8) && group("super").includes(10));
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
