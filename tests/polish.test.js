import test from "node:test";
import assert from "node:assert/strict";
import { Career } from "../src/Career.js";
import { testerProfile, exitTester } from "../src/QA.js";
import { revLimiter } from "../src/audio/SoundEngine.js";
import { appearance } from "../src/network/Motion.js";
import { vehicle } from "../src/physics/VehiclePhysics.js";

function storage(entries = []) {
  const records = new Map(entries);
  return {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: (key) => records.delete(key),
  };
}

test("Tester route access, coins and purchases are isolated and the stipend is granted once", () => {
  const normal = storage([["shift-career", '{"garageVersion":2,"coins":100}']]);
  const session = storage();
  const url = new URL("https://example.org/?test=QA123");
  const qa = testerProfile(url, session, normal);
  const career = new Career(qa.storage, qa.enabled);
  assert.equal(career.coins, 50100);
  assert.ok(career.access.map4 && career.access.map3);
  assert.ok(!career.full && !career.access.car10);
  assert.ok(career.buy("car10"));
  assert.equal(new Career(qa.storage, true).coins, 45500);
  exitTester(session);
  const restored = testerProfile(new URL(url.origin), session, normal);
  const player = new Career(restored.storage, restored.enabled);
  assert.equal(player.coins, 100);
  assert.ok(!player.access.map4 && !player.access.car10);
});

test("Only widebody packages extend the mechanical stance", () => {
  const stock = vehicle({ i: 0 });
  for (let kit = 0; kit < 4; kit++) {
    const look = appearance({ i: 0, kit });
    assert.equal(look.kit, kit);
    assert.equal(vehicle(look).width, stock.width + (kit >= 2 ? 0.19 : 0));
  }
  assert.equal(appearance({ kit: 99 }).kit, 3);
});

test("The rev limiter pulses under full throttle and releases off redline", () => {
  const cut = revLimiter(1, 1, true),
    recover = revLimiter(1.1, 1, true);
  assert.ok(cut.cut && !recover.cut);
  assert.ok(recover.rpm >= 0.96 && recover.rpm < cut.rpm && cut.rpm <= 1);
  assert.equal(revLimiter(1, 0.9, true).rpm, 0.9);
  assert.ok(!revLimiter(1, 1, false).cut);
});
