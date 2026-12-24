export function detect(device, renderer = "") {
  return device.hardwareConcurrency <= 4 ||
    device.deviceMemory <= 4 ||
    /UHD.*60[05]|Celeron|SwiftShader/i.test(renderer)
    ? "performance"
    : "auto";
}
export function preset(name, dpr = 1) {
  const low = name === "performance";
  return {
    preset: name,
    scale: low ? 0.7 : name === "quality" ? Math.min(2, dpr) : 1,
    bloom: !low,
    weather: low ? "off" : "full",
    cap: low ? 30 : 60,
    shake: 100,
    volume: 70,
  };
}
function frameStats(samples) {
  const fps = (1000 * samples.length) / samples.reduce((sum, n) => sum + n, 0);
  const p95 = [...samples].sort((a, b) => a - b)[
    Math.ceil(samples.length * 0.95) - 1
  ];
  return { fps, p95 };
}

export function benchmark(samples) {
  const { fps, p95 } = frameStats(samples);
  return {
    fps: Math.round(fps),
    p95: Math.round(p95),
    choice:
      fps < 50 || p95 > 32
        ? "performance"
        : fps >= 85 && p95 < 17
          ? "quality"
          : "balanced",
  };
}
// Only rendered driving frames count. Discard gaps across interruptions.
export class DrivingSample {
  frames = [];
  elapsed = 0;
  previous = null;

  interrupt() {
    this.previous = null;
  }

  record(now, driving) {
    if (this.elapsed >= 12000) return;
    const previous = this.previous;
    this.previous = driving ? now : null;
    if (!driving || previous === null) return;
    const delta = now - previous;
    if (delta <= 0 || delta > 500) return;
    this.frames.push(delta);
    this.elapsed += delta;
  }

  finish(options) {
    if (this.elapsed < 12000 || !eligible(options)) return false;
    const { fps, p95 } = frameStats(this.frames);
    options.autoChecked = true;
    return fps < 40 || p95 > 32;
  }
}

export function eligible(options) {
  return (
    options.preset === "auto" && !options.manualGraphics && !options.autoChecked
  );
}

export function configure(gl, change) {
  const get = (id) => document.getElementById(id);
  const extension = gl.getExtension("WEBGL_debug_renderer_info");
  const name = detect(
    navigator,
    extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : "",
  );
  let options = preset(name, devicePixelRatio);
  try {
    const saved = JSON.parse(localStorage.getItem("shift-graphics"));
    if (saved) {
      options = { ...options, ...saved };
      // Older Auto saves may contain deliberate advanced overrides.
      if (saved.manualGraphics == null && options.preset === "auto")
        options.manualGraphics =
          options.cap !== 60 ||
          !options.bloom ||
          options.weather !== "full" ||
          options.scale !== 1;
    }
  } catch {}
  const fields = [
    "preset",
    "scale",
    "bloom",
    "weather",
    "cap",
    "shake",
    "volume",
  ];
  function sync() {
    for (const field of fields) {
      const input = get(field);
      if (field === "bloom") input.checked = options.bloom;
      else input.value = options[field];
      if (input.type === "range")
        input.previousElementSibling.textContent =
          field === "scale" ? options.scale + "×" : options[field] + "%";
    }
    const volume = get("pauseVolume");
    if (volume) {
      volume.value = options.volume;
      volume.previousElementSibling.value = options.volume + "%";
    }
    try {
      localStorage.setItem("shift-graphics", JSON.stringify(options));
    } catch {}
  }
  function apply(value, manual = true) {
    options.manualGraphics = manual && value !== "auto";
    if (value === "auto") options.autoChecked = false;
    Object.assign(options, preset(value, devicePixelRatio), {
      shake: options.shake,
      volume: options.volume,
    });
    sync();
    change();
  }
  for (const field of fields)
    get(field).oninput = (e) => {
      if (field === "preset") return apply(e.target.value);
      if (["scale", "cap", "weather", "bloom"].includes(field))
        options.manualGraphics = true;
      if (field === "scale" && options.preset === "auto")
        options.preset = "balanced";
      options[field] =
        field === "bloom"
          ? e.target.checked
          : field === "weather"
            ? e.target.value
            : +e.target.value;
      sync();
      change();
    };
  const volume = get("pauseVolume");
  if (volume)
    volume.oninput = () => {
      options.volume = +volume.value;
      sync();
      change();
    };
  sync();
  get("gear").onclick = () => get("graphics").showModal();
  get("dismiss").onclick = () => get("graphics").close();
  get("apply").onclick = () => {
    apply(get("apply").dataset.choice);
    get("apply").hidden = true;
  };
  return {
    options,
    finishSample(sample) {
      const wasChecked = options.autoChecked;
      const downgrade = sample.finish(options);
      if (downgrade) apply("performance", false);
      else if (!wasChecked && options.autoChecked) sync();
      return downgrade;
    },
  };
}

export function steeringControls(get) {
  const prefs = { sensitivity: 1, stiffness: 1 };
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem("shift-steering"));
  } catch {}
  for (const key of Object.keys(prefs)) {
    const inputs = [];
    function set(value) {
      prefs[key] = Math.max(0.6, Math.min(1.5, Number(value) || 1));
      for (const input of inputs) {
        input.value = Math.round(prefs[key] * 100);
        input.previousElementSibling.value = input.value + "%";
      }
    }
    for (const parent of [
      "garageControls",
      "liveControls",
      ...(key === "sensitivity" ? ["pauseControls"] : []),
    ]) {
      const label = document.createElement("label");
      label.textContent =
        key === "sensitivity" ? "Steering Sensitivity" : "Steering Stiffness";
      const input = document.createElement("input");
      Object.assign(input, { type: "range", min: 60, max: 150, step: 1 });
      label.append(document.createElement("output"), input);
      get(parent).append(label);
      inputs.push(input);
      input.oninput = () => {
        set(input.value / 100);
        try {
          localStorage.setItem("shift-steering", JSON.stringify(prefs));
        } catch {}
      };
      input.onchange = () => input.blur();
    }
    set(saved?.[key]);
  }
  get("tuneToggle").onclick = get("tuneClose").onclick = () => {
    get("liveControls").hidden = !get("liveControls").hidden;
    get("view").focus();
  };
  return prefs;
}
