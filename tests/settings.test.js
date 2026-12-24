import test from "node:test";
import assert from "node:assert/strict";
import {
  DrivingSample,
  configure,
  eligible,
  preset,
} from "../src/ui/Settings.js";

function drive(intervals) {
  const sample = new DrivingSample();
  let now = 0;
  sample.record(now, true);
  for (let i = 0; now < 12000; i++) {
    now += intervals[i % intervals.length];
    sample.record(now, true);
  }
  return sample;
}

test("Low average or slow p95 independently triggers a post-run change", () => {
  for (const [frames, expected] of [
    [[25], false],
    [[25.1], true],
    [[16, 16, 16, 16, 16, 16, 16, 16, 16, 33], true],
    [[16, 16, 16, 16, 16, 16, 16, 16, 16, 32], false],
  ]) {
    const options = preset("auto");
    const sample = drive(frames);
    assert.equal(eligible(options), true);
    sample.record(20000, true);
    assert.equal(sample.finish(options), expected);
    assert.equal(eligible(options), false);
    assert.equal(sample.finish(options), false);
  }
});

test("Loading, hidden tabs, pause and stationary intervals do not consume the window", () => {
  const options = preset("auto");
  const sample = new DrivingSample();
  sample.record(0, false);
  sample.record(4000, true);
  sample.record(9000, true);
  sample.interrupt();
  sample.record(9400, true);
  sample.record(9800, false);
  sample.record(14000, true);
  sample.record(14017, true);
  assert.deepEqual(sample.frames, [17]);
  assert.equal(sample.finish(options), false);
  assert.ok(eligible(options));
});

test("Explicit presets and advanced graphics locks take priority", () => {
  for (const options of [
    preset("quality"),
    preset("balanced"),
    preset("performance"),
    { ...preset("auto"), manualGraphics: true },
  ]) {
    assert.equal(eligible(options), false);
    assert.equal(drive([40]).finish(options), false);
  }
});

test("Performance persists after finish, preserves audio and shake, and Auto can be restored", (t) => {
  const fields = { pauseVolume: { previousElementSibling: {} } };
  let stored = JSON.stringify({ ...preset("auto"), volume: 31, shake: 45 });
  for (const [key, value] of Object.entries({
    document: { getElementById: (id) => (fields[id] ??= {}) },
    devicePixelRatio: 1,
    localStorage: {
      getItem: () => stored,
      setItem: (_, data) => (stored = data),
    },
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() =>
      old
        ? Object.defineProperty(globalThis, key, old)
        : delete globalThis[key],
    );
  }
  let changes = 0;
  const load = () => configure({ getExtension: () => null }, () => changes++);
  const settings = load();
  assert.ok(settings.finishSample(drive([34])));
  assert.equal(changes, 1);
  const restored = load();
  assert.deepEqual(restored.options, {
    ...preset("performance"),
    volume: 31,
    shake: 45,
    manualGraphics: false,
    autoChecked: true,
  });
  fields.preset.oninput({ target: { value: "auto" } });
  assert.ok(eligible(restored.options));
  fields.cap.oninput({ target: { value: "30" } });
  const locked = load();
  assert.equal(eligible(locked.options), false);
  fields.preset.oninput({ target: { value: "auto" } });
  assert.equal(locked.finishSample(drive([16])), false);
  assert.equal(eligible(load().options), false);
});

