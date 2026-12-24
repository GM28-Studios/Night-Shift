import test from "node:test";
import assert from "node:assert/strict";
import { stationResults } from "../src/ui/Radio.js";

test("Station directory offers unique HTTPS destinations and omits stream URLs", () => {
  const station = {
    name: "  Example FM  ",
    tags: "house,dance,local",
    homepage: "https://station.example/",
    url_resolved: "https://stream.example/live",
  };
  assert.deepEqual(
    stationResults([
      station,
      station,
      { ...station, url_resolved: "http://stream.example/live" },
      { ...station, homepage: "javascript:alert(1)" },
      { ...station, homepage: "https://user@station.example/" },
      { ...station, url_resolved: null },
      null,
    ]),
    [
      {
        name: "Example FM",
        genre: "house · dance",
        homepage: "https://station.example/",
      },
    ],
  );
  assert.equal(
    stationResults(
      Array.from({ length: 20 }, (_, i) => ({
        ...station,
        name: "Station " + i,
      })),
    ).length,
    12,
  );
  assert.deepEqual(stationResults({ error: true }), []);
});
