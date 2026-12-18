import test from "node:test";
import assert from "node:assert/strict";
import { Career } from "../src/Career.js";
import { ComboSystem } from "../src/scoring/ComboSystem.js";
import { sample } from "../src/traffic/TrafficManager.js";
import { verify } from "../src/network/Owner.js";
test("Stock profile, purchase gates and reload", () => {
  let data;
  const storage = { getItem: () => data, setItem: (_, v) => (data = v) };
  const c = new Career(storage);
  assert.equal(c.owned.car0, true);
  assert.equal(c.buy("car5"), false);
  c.award(500);
  assert.equal(c.level, 2);
  assert.equal(c.coins, 450);
  assert.equal(c.upgrade(5, 0), false);
  c.award(6000);
  assert.ok(c.buy("car5"));
  assert.ok(!c.buy("car5"));
  for (const cost of [300, 700, 1400]) {
    const old = c.coins;
    assert.ok(c.upgrade(1, 0));
    assert.equal(c.coins, old - cost);
  }
  assert.ok(!c.upgrade(1, 0));
  const restored = new Career(storage);
  assert.equal(restored.upgrades[1][0], 3);
  assert.equal(restored.coins, c.coins);
  assert.equal(restored.upgrades[0], undefined);
});
test("Midnight cost, duration, cooldown and Night Owl bonus", () => {
  const c = new Career();
  assert.ok(!c.activate(1));
  c.coins = 900;
  c.buy("night");
  assert.ok(c.activate(1000));
  c.award(40, 30999);
  assert.equal(c.xp, 60);
  assert.equal(c.coins, 30);
  c.award(40, 31000);
  assert.equal(c.xp, 100);
  assert.ok(!c.activate(120999));
  assert.ok(c.activate(121000));
  c.persona = 2;
  c.award(40, 122000);
  assert.equal(c.xp, 175);
});
test("Heat and crashes preserve earned currency, probation or purchase clears suspension", () => {
  const c = new Career();
  c.award(500);
  for (let j = 0; j < 3; j++) c.penalty();
  c.complete(false);
  assert.equal(c.banned, true);
  assert.equal(c.coins, 450);
  assert.ok(c.buy("clear"));
  assert.equal(c.coins, 50);
  assert.ok(!c.banned);
  c.penalty();
  c.complete(true);
  assert.equal(c.heat, 0);
  assert.equal(c.coins, 50);
});
test("Near miss XP survives a dropped chain and bank rewards only once", () => {
  const c = new Career(),
    combo = new ComboSystem(
      () => {},
      () => {},
    );
  combo.reward = (x) => c.award(x);
  combo.persona = 0;
  combo.pass(0.5, 2, 1, { key: 1 }, 35);
  combo.reset();
  assert.equal(c.xp, 10);
  combo.persona = 1;
  combo.pass(0.36, 2, 2, { key: 2 }, 45);
  assert.equal(combo.mult, 3);
  combo.bank();
  combo.bank();
  assert.equal(c.xp, 27.5);
});
test("A9 traffic stays in four shared lanes", () => {
  for (let row = 0; row < 80; row++)
    for (let j = 0; j < 2; j++)
      assert.ok(Math.abs(sample(33, row, j, row, new Map(), true).x) <= 5.625);
});
test("Unsigned badges fail verification", async () =>
  assert.equal(await verify("test", "fake"), false));
