export function download(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export async function offlineCopy() {
  const packed = document.getElementById("packed");
  if (!packed) {
    const link = document.createElement("a");
    link.download = "offline.html";
    link.href = "./offline.html";
    link.click();
    return;
  }
  const bytes = Uint8Array.from(atob(packed.textContent), (ch) =>
    ch.charCodeAt(0),
  );
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  download(
    new Blob([await new Response(stream).arrayBuffer()], { type: "text/html" }),
    "offline.html",
  );
}
export class HistoryBuffer {
  frames = [];
  record(time, p, cars, ghosts, flame, brake) {
    if (time <= 0 || time - (this.frames.at(-1)?.time ?? -1) < 1 / 30 - 0.001)
      return;
    const traffic = new Float32Array(cars.length * 5);
    cars.forEach((c, i) =>
      traffic.set([c.x, c.d - p.d, c.kind, c.signal, c.key], i * 5),
    );
    const peers = [];
    for (const [id, g] of ghosts)
      if (g.root.visible)
        peers.push([
          id,
          ...g.root.position.toArray(),
          ...g.root.quaternion.toArray(),
          g.root.userData.red.emissiveIntensity,
          g.root.userData.aeroYaw ?? 0,
          g.root.userData.aeroAngle ??
            -(g.root.userData.activeWing?.rotation.x ?? -0.21),
        ]);
    this.frames.push({
      time,
      d: p.d,
      x: p.x,
      yaw: p.yaw,
      wingAngle: p.wingAngle ?? 0.21,
      spin: p.d / 0.338,
      traffic,
      peers,
      flame,
      brake,
      nitro: p.nitro,
    });
    while (this.frames.length && this.frames[0].time < time - 8)
      this.frames.shift();
  }
}
export function unpack(f) {
  const cars = [];
  for (let i = 0; i < f.traffic.length; i += 5) {
    const a = f.traffic,
      kind = a[i + 2];
    cars.push({
      x: a[i],
      d: f.d + a[i + 1],
      kind,
      signal: a[i + 3],
      key: a[i + 4],
      w: kind < 2 ? 1.86 : 2.38,
      l: [4.45, 4.8, 7, 11][kind],
    });
  }
  return cars;
}
export class Clipper {
  buffer = new HistoryBuffer();
  active = false;
  constructor(get, canvas) {
    this.get = get;
    this.canvas = canvas;
    this.dialog = get("replay");
    get("clipExit").onclick = () => this.close();
    this.dialog.oncancel = (e) => {
      e.preventDefault();
      this.close();
    };
    get("slow").onclick = () => {
      this.slow = !this.slow;
      get("slow").classList.toggle("on", this.slow);
    };
    get("playClip").onclick = () => {
      if (this.cursor >= this.duration) this.cursor = 0;
      this.play(!this.playing);
    };
    get("angle").onclick = () => {
      this.angle = (this.angle + 1) % 4;
      this.name();
    };
    get("seek").oninput = (e) => {
      this.cursor = Number(e.target.value);
      this.play(false);
    };
    get("photo").onclick = () => (this.photo = true);
    get("record").onclick = () => this.export();
    get("record").disabled =
      !canvas.captureStream ||
      !globalThis.MediaRecorder?.isTypeSupported("video/webm");
  }
  name() {
    this.get("angle").textContent = ["Chase", "Roadside", "Front", "Overhead"][
      this.angle
    ];
  }
  play(on) {
    this.playing = on;
    this.get("playClip").textContent = on ? "Pause" : "Play";
  }
  open() {
    if (this.buffer.frames.length < 2) return false;
    this.clip = this.buffer.frames.slice();
    this.duration = this.clip.at(-1).time - this.clip[0].time;
    this.get("seek").max = this.duration;
    this.cursor = 0;
    this.startFrame = true;
    this.angle = 0;
    this.active = true;
    this.name();
    this.play(true);
    this.dialog.showModal();
    return true;
  }
  frame(dt) {
    if (this.startFrame) {
      dt = 0;
      this.startFrame = false;
    }
    if (this.playing)
      this.cursor = Math.min(
        this.duration,
        this.cursor + dt * (this.slow ? 0.5 : 1),
      );
    this.get("seek").value = this.cursor;
    this.get("clipTime").value =
      this.cursor.toFixed(1) + " / " + this.duration.toFixed(1) + " s";
    if (this.cursor >= this.duration) this.play(false);
    const time = this.cursor + this.clip[0].time;
    return this.clip.find((f) => f.time >= time) || this.clip.at(-1);
  }
  afterRender() {
    if (this.photo) {
      this.photo = false;
      this.canvas.toBlob((b) => {
        if (b) download(b, "Night-Shift.png");
      });
    }
    if (this.recorder && this.cursor >= this.duration) this.stop();
  }
  stop() {
    if (this.recorder?.state === "recording") this.recorder.stop();
    this.recorder = null;
    for (const k of ["seek", "slow", "playClip"]) this.get(k).disabled = false;
    this.get("record").textContent = "Export WebM";
  }
  export() {
    if (this.recorder) {
      this.stop();
      return;
    }
    const stream = this.canvas.captureStream(30);
    try {
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (chunks.length)
          download(
            new Blob(chunks, { type: "video/webm" }),
            "Night-Shift.webm",
          );
      };
      recorder.start();
      this.recorder = recorder;
      this.startFrame = true;
      this.cursor = 0;
      this.play(true);
      for (const k of ["seek", "slow", "playClip"]) this.get(k).disabled = true;
      this.get("record").textContent = "Finish clip";
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      this.get("record").textContent = "WebM unavailable";
    }
  }
  close() {
    this.stop();
    this.active = false;
    this.dialog.close();
    this.clip = null;
  }
}
