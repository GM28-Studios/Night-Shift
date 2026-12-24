import test from "node:test";
import assert from "node:assert/strict";
import { appearance, motion, interpolate } from "../src/network/Motion.js";
import {
  PlateRegistry,
  globalClaim,
  plateText,
} from "../src/network/PlateRegistry.js";
import { embedURL } from "../src/ui/Radio.js";
import { visors } from "../src/cars/CarBuilder.js";
import { HighwayGenerator } from "../src/world/HighwayGenerator.js";
import { curve } from "../src/world/Curve.js";
test("Unique claims honor timing, suffix collisions, owner priority and leave", () => {
  const registry = new PlateRegistry();
  const rows = new Map([
    ["a", { requested: "abc*1234" }],
    ["b", { requested: "ABC*12-2" }],
    ["c", { requested: "ABC*1234" }],
  ]);
  const plates = () => {
    registry.resolve(rows);
    return [...rows.values()].map((d) => d.plate);
  };
  assert.deepEqual(plates(), ["ABC*1234", "ABC*12-2", "ABC*12-3"]);
  rows.get("c").priority = 1;
  assert.deepEqual(plates(), ["ABC*12-3", "ABC*12-2", "ABC*1234"]);
  rows.get("a").priority = 2;
  assert.equal(plates()[0], "ABC*1234");
  rows.delete("a");
  assert.equal(plates()[1], "ABC*1234");
  rows.get("c").requested = "new-1";
  assert.deepEqual(plates(), ["ABC*12-2", "NEW-1"]);
  assert.equal(plateText(" *💜-#é1234 "), "*💜-#É123");
});
test("Firebase claim uses atomic creation, protects conflicts and recognizes returning client", async () => {
  const store = { getItem: () => "my-id" };
  const claim = async (data, status) =>
    globalClaim("A*/", "https://example.org/", store, async (url, init) => {
      assert.equal(url, "https://example.org/plates/412a2f.json");
      if (!init) return { ok: true, json: async () => data };
      assert.equal(init.headers["If-Match"], "null_etag");
      return { status, ok: status === 200 };
    });
  assert.equal(await claim(null, 412), "taken");
  assert.equal(await claim(null, 200), "verified");
  assert.equal(await claim("my-id"), "verified");
  assert.equal(await claim("someone"), "taken");
  assert.equal(await globalClaim("test", "", store), "local");
});
test("Motion is bounded, interpolated, predicted briefly and projected in the road frame", () => {
  const p = motion({
    x: 3,
    roll: 0.1,
    yaw: 0.2,
    pitch: 0.12,
    d: 100,
    speed: 50,
    time: 1000,
    brake: true,
  });
  const r = interpolate({ ...p, x: 0, roll: 0, d: 101 }, p, 1100, 0.02);
  assert.ok(r.x > 0 && r.x < 3 && r.roll > 0 && r.roll < 0.1 && r.d < 105);
  assert.equal(interpolate(null, p, 4000, 0.1).d, 116);
  assert.deepEqual(HighwayGenerator.prototype.pose(75, p), {
    ...curve(75, -25, 3),
    z: -25,
  });
  assert.equal(motion({ x: Infinity }).x, 12);
});
test("All visor indices survive appearance synchronization and invalid cosmetics are bounded", () => {
  assert.equal(new Set(visors.map((v) => v[1])).size, 12);
  for (const [visor] of visors.entries())
    assert.equal(appearance({ visor }).visor, visor);
  assert.equal(appearance({ i: 99 }).i, 10);
  assert.equal(appearance({ neon: "url(test)" }).neon, "#ffffff");
});
test("Radio allows official players only and strips query tracking", () => {
  for (const kind of ["album", "track", "playlist"])
    assert.equal(
      embedURL(
        "https://open.spotify.com/" + kind + "/37i9dQZF1DWWQRwui0ExPn?si=x",
      ),
      "https://open.spotify.com/embed/" +
        kind +
        "/37i9dQZF1DWWQRwui0ExPn?theme=0",
    );
  assert.match(
    embedURL("https://soundcloud.com/driver/sets/mix"),
    /^https:\/\/w\.soundcloud\.com\//,
  );
  assert.equal(
    embedURL("https://youtu.be/jfKfPfyJRdk"),
    embedURL("https://www.youtube.com/watch?v=jfKfPfyJRdk"),
  );
  for (const link of [
    "javascript:alert(1)",
    "https://youtube.com.example.net/watch?v=jfKfPfyJRdk",
    "https://example.com/",
  ])
    assert.equal(embedURL(link), null);
});
