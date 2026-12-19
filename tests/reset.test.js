import assert from "node:assert/strict";
import test from "node:test";
import { Career, GARAGE_SAVE_KEY } from "../src/Career.js";

test("Stock reset clears purchases, upgrades, penalty, cosmetics, and active abilities while keeping owner credentials", () => {
  const records = new Map([
    ["shift-owner", '{"proof":"existing-owner-proof"}'],
    ["shift-graphics", '{"preset":"performance"}'],
    [GARAGE_SAVE_KEY, '{"plate":"CUSTOM","builds":[{"shell":3,"visor":2}]}'],
  ]);
  const storage = {
    getItem: (key) => records.get(key),
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key),
  };
  const career = new Career(storage);
  career.award(15000);
  for (const item of ["car2", "map3", "map4", "nitro", "night", "light4"])
    assert.ok(career.buy(item));
  for (let stage = 0; stage < 3; stage++) assert.ok(career.upgrade(0, 1));
  assert.ok(career.activate(100));
  for (let strike = 0; strike < 3; strike++) career.penalty();
  career.persona = 2;
  career.crew = { tag: "RUN", name: "Test crew", color: "#ff3322" };
  career.full = true;
  career.save();

  career.resetStock();
  assert.equal(career.full, false);
  assert.equal(records.has(GARAGE_SAVE_KEY), false);
  assert.equal(records.get("shift-owner"), '{"proof":"existing-owner-proof"}');
  assert.equal(records.get("shift-graphics"), '{"preset":"performance"}');

  for (const state of [career, new Career(storage)]) {
    assert.equal(state.standardProgression, true);
    assert.deepEqual([state.coins, state.xp, state.level], [0, 0, 1]);
    assert.deepEqual(state.access, {
      car0: true,
      car1: true,
      car6: true,
      light0: true,
    });
    assert.deepEqual(state.upgrades, {});
    assert.deepEqual(state.levels(0), [0, 0, 0, 0]);
    assert.deepEqual(
      [state.ready, state.end, state.heat, state.persona],
      [0, 0, 0, 0],
    );
    assert.equal(state.crew, null);
    assert.equal(state.banned, false);
  }
});
