import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { lights } from "./Career.js";
import { authenticate } from "./network/Owner.js";
import { HUD, $, career } from "./ui/HUD.js";
import { VehiclePhysics } from "./physics/VehiclePhysics.js";
import { build, dispose, mesh, led } from "./cars/CarBuilder.js";
import { studio, HighwayGenerator } from "./world/HighwayGenerator.js";
import { TrafficManager } from "./traffic/TrafficManager.js";
import { SoundEngine } from "./audio/SoundEngine.js";
import { ComboSystem } from "./scoring/ComboSystem.js";
import { PartyManager } from "./network/PartyManager.js";
const renderer = new T.WebGLRenderer({
  canvas: $("view"),
  antialias: true,
  powerPreference: "high-performance",
});
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(39, 1, 0.1, 1000);
const hemi = new T.HemisphereLight(0xc5ddff, 0x514872, 0.53),
  sun = new T.DirectionalLight(0xe6efff, 2.1);
sun.position.set(5, 10, 7);
scene.add(hemi, sun);
const env = new RoomEnvironment(),
  pm = new T.PMREMGenerator(renderer),
  target = pm.fromScene(env);
scene.environment = target.texture;
env.dispose();
pm.dispose();
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new T.Vector2(640, 360), 0.38, 0.36, 1.09);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 4;
controls.maxDistance = 9;
controls.maxPolarAngle = Math.PI * 0.482;
controls.target.set(0, 0.66, 0);
const showroom = studio(scene),
  traffic = new TrafficManager(scene),
  audio = new SoundEngine();
const headlights = new T.SpotLight(0xddefff, 340, 95, 0.46, 0.62, 1.25);
scene.add(headlights, headlights.target);
const shadowCanvas = document.createElement("canvas");
shadowCanvas.width = shadowCanvas.height = 128;
const ctx = shadowCanvas.getContext("2d");
const fade = ctx.createRadialGradient(64, 64, 18, 64, 64, 64);
fade.addColorStop(0, "#000");
fade.addColorStop(0.61, "#000c");
fade.addColorStop(1, "#0000");
ctx.fillStyle = fade;
ctx.fillRect(0, 0, 128, 128);
const shadow = mesh(
  scene,
  new T.PlaneGeometry(3.9, 7),
  new T.MeshStandardMaterial({
    color: 0,
    transparent: true,
    map: new T.CanvasTexture(shadowCanvas),
    depthWrite: false,
    side: T.DoubleSide,
  }),
  0,
  0.019,
  0,
);
shadow.rotation.x = -Math.PI / 2;
shadow.renderOrder = 5;
const flames = new T.Group();
scene.add(flames);
const fire = [led(0x348aff, 8), led(0xff7623, 6)];
for (let i = 0; i < 24; i++)
  mesh(flames, new T.OctahedronGeometry(0.05), fire[i % 2]);
const party = new PartyManager(handle);
let car,
  mirror,
  player,
  combo,
  world,
  session,
  mode = "garage",
  keys = {},
  dirty = true,
  cockpit = false,
  fireTime = 0,
  simTime = 0,
  roll = 0,
  pitch = 0,
  transition = 0;
const hud = new HUD(() => (dirty = true));
let clicks = 0,
  clean = true,
  paidMeters = 0,
  initialCoins = 0,
  initialXP = 0;
async function unlock(secret) {
  if (await authenticate(secret)) {
    hud.owner = true;
    hud.tab = "Driver";
    hud.panel();
    hud.show("Owner verified", true);
  } else if (secret) hud.show("Invalid owner passcode", true);
}
const url = new URL(location.href);
const secret = url.searchParams.get("owner");
if (secret) {
  url.searchParams.delete("owner");
  history.replaceState(null, "", url);
}
unlock(secret);
$("version").onclick = () => {
  if (++clicks === 5) {
    clicks = 0;
    $("access").showModal();
  }
};
$("access").onclose = () => {
  if ($("access").returnValue === "login") unlock($("secret").value);
  $("secret").value = "";
};
function activate() {
  if (mode === "run" && party.now >= session.start) career.activate();
}
$("ability").onclick = activate;
function recordPenalty() {
  career.penalty();
  hud.show("Party heat " + career.heat + "/3", true);
}
function rebuild() {
  dirty = false;
  if (mirror) mirror.removeFromParent();
  if (car) dispose(car);
  headlights.color.set(lights[hud.tune.lamp]);
  car = build(hud.spec, {
    ...hud.tune,
    beam: lights[hud.tune.lamp],
    persona: career.persona,
  });
  scene.add(car);
  const data = car.userData;
  car.userData = {};
  mirror = car.clone();
  car.userData = data;
  mirror.scale.y = -1;
  mirror.traverse((o) => {
    if (o.isLight) o.visible = false;
  });
  showroom.add(mirror);
}
let resolution = 1,
  frameCount = 0,
  frameSeconds = 0;
function resize() {
  const w = innerWidth,
    h = innerHeight;
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, 1.5, Math.sqrt(2000000 / (w * h))) * resolution,
  );
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.clearViewOffset();
  if (mode === "garage") {
    const narrow = w <= 680;
    camera.setViewOffset(
      w,
      h,
      narrow ? 0 : document.querySelector("aside").offsetWidth * 0.512,
      narrow ? h * 0.17 : h * 0.027,
      w,
      h,
    );
    camera.fov = narrow
      ? Math.max(44, (2 * Math.atan((0.48 * h) / w) * 180) / Math.PI)
      : Math.max(36, (2 * Math.atan((0.68 * h) / w) * 180) / Math.PI);
  }
  camera.updateProjectionMatrix();
}
window.onresize = resize;
function garage() {
  if (mode === "run") career.complete(false);
  if (career.banned && party.peer) party.leave();
  resolution = 1;
  frameCount = frameSeconds = 0;
  mode = "garage";
  sun.intensity = 2.1;
  hemi.intensity = 0.53;
  hud.panel();
  audio.stop();
  world?.destroy();
  world = null;
  player = null;
  combo = null;
  party.started = false;
  scene.background = new T.Color(0x090e1f);
  scene.fog = null;
  scene.environmentIntensity = 0.86;
  showroom.visible = true;
  traffic.group.visible = headlights.visible = flames.visible = false;
  $("garage").hidden = false;
  $("run").hidden = true;
  $("results").close();
  $("count").textContent = "";
  controls.enabled = true;
  camera.position.set(5.12, 2.28, 4.91);
  controls.update();
  shadow.position.x = 0;
  dirty = true;
  resize();
  sync();
}
function settings() {
  return {
    route: +$("route").value,
    density: +$("density").value,
    duration: +$("duration").value,
  };
}
[...$("route").options].forEach((o, i) => (o.value = i));
function start(data) {
  if (mode !== "garage") return;
  if (!career.owned["car" + hud.i]) hud.select(0);
  if (dirty) rebuild();
  paidMeters = 0;
  clean = true;
  initialCoins = career.coins;
  initialXP = career.xp;
  $("ability").hidden = !career.owned.night;
  $("access").close();
  session = data;
  mode = "run";
  keys = {};
  simTime = fireTime = roll = pitch = transition = 0;
  cockpit = false;
  $("lobby").close();
  $("garage").hidden = true;
  $("run").hidden = false;
  showroom.visible = false;
  headlights.visible = traffic.group.visible = true;
  controls.enabled = false;
  scene.environmentIntensity = 0.28;
  world = new HighwayGenerator(scene, data.route);
  traffic.reset(data.seed, data.density, data.route === 3);
  player = new VehiclePhysics(hud.spec, {
    stages: career.upgrades[hud.i],
    persona: career.persona,
    four: data.route === 3,
  });
  combo = new ComboSystem((msg) => hud.show(msg), feed);
  combo.persona = career.persona;
  combo.reward = (value) => career.award(value);
  audio.start(hud.i);
  resize();
  telemetry();
}
function finish(timed = false) {
  if (mode !== "run") return;
  mode = "results";
  $("count").textContent = "";
  combo.bank();
  career.complete(timed && clean && !party.peer && player.d >= 1000);
  $("payout").textContent =
    "+" +
    Math.floor(career.xp - initialXP) +
    " XP   /   +" +
    Math.floor(career.coins - initialCoins) +
    " coins   ·   Level " +
    career.level +
    "   ·   Heat " +
    career.heat +
    "/3";
  audio.stop();
  telemetry();
  $("results").showModal();
  $("back").disabled = !party.host;
  $("back").textContent = party.host ? "Return to garage" : "Waiting for host";
}
function sync() {
  const active = !!party.code;
  $("party").textContent = active ? "◉　" + party.code : "◉　Party";
  $("room").hidden = !active;
  $("connect").hidden = active;
  $("roomCode").textContent = party.code;
  $("drive").textContent = active
    ? party.host
      ? "Start party　 ↗"
      : "Waiting for host"
    : "Start solo　 ↗";
  for (const k of ["drive", "density", "route", "duration"])
    $(k).disabled = !party.host;
}
function handle(type, v) {
  switch (type) {
    case "ready":
      sync();
      $("message").textContent = party.host
        ? "Choose settings in the garage and start when everyone is ready."
        : "Connected. The host starts the run.";
      telemetry();
      break;
    case "error":
      if (mode !== "garage") garage();
      sync();
      $("message").textContent = v;
      hud.show(v, true);
      break;
    case "settings":
      for (const k of ["density", "route", "duration"]) $(k).value = v[k];
      break;
    case "start":
      start(v);
      break;
    case "order":
      if (mode === "run")
        traffic.orders.set(v.key, { ...v, at: (v.at - session.start) / 1000 });
      break;
    case "notice":
      hud.show(v, true);
      break;
    case "finish":
      finish();
      break;
    case "garage":
      garage();
      break;
  }
}
function feed(msg) {
  party.feed(
    $("nick").value + " [" + hud.spec.id + " • " + hud.tune.plate + "] " + msg,
  );
}
function telemetry() {
  const mult = combo?.mult || 1;
  party.stats({
    owner: !!hud.owner,
    name: $("nick").value,
    model: hud.spec.make + " " + hud.spec.id,
    plate: hud.tune.plate,
    mph: Math.round((player?.v || 0) * 2.23694),
    mult,
    score: combo?.total || 0,
    status:
      mode === "garage"
        ? "READY"
        : mode === "results"
          ? "FINISHED"
          : player.immune
            ? "CRASHED"
            : mult >= 15
              ? "ON FIRE " + mult + "×"
              : "CRUISING",
  });
  if (party.host && party.peer && mode === "garage")
    party.send("settings", settings());
  hud.board(party.people);
}
setInterval(telemetry, 200);
$("party").onclick = () => $("lobby").showModal();
$("close").onclick = () => $("lobby").close();
function connect(code) {
  if (career.banned) {
    $("message").textContent =
      "Party suspended. Clear record in the garage or finish a clean timed solo run of at least 1 km.";
    return;
  }
  audio.unlock();
  $("message").textContent = "Connecting…";
  party.connect(code);
  $("drive").disabled = true;
}
$("create").onclick = () => connect();
$("join").onclick = () => {
  const code = $("code").value.trim().toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(code)) connect(code);
  else $("message").textContent = "Enter a four-character code.";
};
$("copy").onclick = async () => {
  const url = new URL(location.href);
  url.search = "?room=" + party.code;
  try {
    await navigator.clipboard.writeText(url.href);
    $("message").textContent = "Invite copied";
  } catch {
    $("message").textContent = url.href;
  }
};
$("leave").onclick = () => {
  party.leave();
  sync();
  $("message").textContent = "Solo offline";
};
$("drive").onclick = () => {
  audio.unlock();
  if (!career.owned["car" + hud.i])
    return hud.show("Unlock this car or select an owned car", true);
  if (settings().route >= 3 && !career.owned["map" + settings().route])
    return hud.show("Unlock this route in the studio", true);
  party.start(settings());
};
$("results").oncancel = (e) => e.preventDefault();
$("back").onclick = () => {
  if (party.host) party.broadcast("garage");
};
const invite = new URLSearchParams(location.search).get("room");
if (invite) {
  $("code").value = invite.slice(0, 4);
  $("lobby").showModal();
}
window.onkeydown = (e) => {
  if (mode !== "run" || e.repeat) return;
  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
      e.code,
    )
  )
    e.preventDefault();
  keys[e.code] = true;
  if (e.code === "KeyN") activate();
  if (e.code === "Escape") {
    if (party.peer && session.duration) recordPenalty();
    if (party.host) party.broadcast("finish");
    else {
      party.leave();
      garage();
      hud.show("Left party", true);
    }
  }
  if (e.code === "KeyC") {
    cockpit = !cockpit;
    transition = 0.3;
  }
  if (e.code === "KeyB") combo.bank();
  if (e.code === "KeyF" && !player.beam) party.flash(player.flash(traffic));
};
window.onkeyup = (e) => (keys[e.code] = false);
window.onblur = () => (keys = {});
function cluster(u, p) {
  const a = u.screen.map.image.getContext("2d");
  a.fillStyle = "#040915";
  a.fillRect(0, 0, 512, 144);
  for (let j = 0; j < 28; j++) {
    a.fillStyle = j / 28 > p.rpm ? "#1c2940" : j > 21 ? "#ff3149" : "#5dffdc";
    a.fillRect(14 + j * 17.4, 12, 14, 14);
  }
  a.font = "bold 59px Consolas";
  a.fillStyle = "#edf9ff";
  a.textAlign = "center";
  a.fillText(Math.round(p.v * 2.23694) + " MPH", 215, 98);
  a.fillStyle = "#76ffe4";
  a.fillText("G" + p.gear, 358, 98);
  u.screen.map.needsUpdate = true;
}
function drive(dt) {
  const t = (party.now - session.start) / 1000,
    p = player;
  const remaining = session.duration
    ? Math.max(0, Math.ceil(session.duration - Math.max(0, t)))
    : Infinity;
  $("count").textContent = t < 0 ? Math.ceil(-t) : t < 0.65 ? "GO" : "";
  if (!remaining) return finish(true);
  const now = Date.now(),
    active = now < career.end,
    wait = Math.max(0, (active ? career.end : career.ready) - now);
  const ability = $("ability");
  ability.textContent = active
    ? "MIDNIGHT\n" + Math.ceil(wait / 1000) + "s"
    : wait
      ? "CHARGING\n" + Math.ceil(wait / 1000) + "s"
      : "N\nREADY";
  ability.style.setProperty(
    "--charge",
    (active ? wait / 300 : 100 - wait / 900) + "%",
  );
  world.night(active, dt);
  traffic.dark = world.dark;
  sun.intensity = 2.1 - world.dark * 1.75;
  hemi.intensity = 0.53 - world.dark * 0.37;
  scene.environmentIntensity = 0.38 - world.dark * 0.29;
  const time = Math.max(0, t);
  let step = Math.min(0.25, time - simTime);
  simTime = time;
  do {
    const d = Math.max(0, Math.min(1 / 90, step));
    if (p.step(d, keys)) {
      audio.pop();
      fireTime = 0.19;
    }
    combo.step(d, p.v);
    traffic.update(time - step + d, p, combo, audio, () => {
      clean = false;
      if (party.peer) recordPenalty();
      combo.reset();
      hud.show("CRASH • CHAIN LOST");
      feed("crashed");
    });
    step -= d;
  } while (step > 1e-6);
  if (p.d - paidMeters >= 100) {
    const blocks = Math.floor((p.d - paidMeters) / 100);
    career.award(blocks * 4);
    paidMeters += blocks * 100;
  }
  world.update(p.d, time, traffic.cars, p.x, fireTime > 0);
  audio.update(p, keys.KeyW || keys.ArrowUp);
  const u = car.userData;
  shadow.position.x = p.x;
  shadow.rotation.z = p.yaw;
  car.position.x = p.x;
  car.rotation.y = p.yaw;
  car.visible = !p.immune || time % 0.22 > 0.045;
  u.center.rotation.z = p.yaw * 3;
  for (const part of u.cabin.children)
    if (part.name === "pillar") part.visible = cockpit;
  if (cockpit) cluster(u, p);
  u.wheels.forEach((w) => (w.visible = !cockpit));
  u.driver.visible = u.body.visible = !cockpit;
  u.red.emissiveIntensity = keys.KeyS || keys.ArrowDown ? 9 : 3.6;
  for (const w of u.wheels) w.rotateX((-p.v * dt) / 0.338);
  headlights.position.set(p.x, 0.74, -2.1);
  headlights.target.position.set(p.x - p.yaw * 12, 0, -25);
  headlights.intensity = (p.beam ? 1500 : 340) * (1 + world.dark * 1.7);
  fireTime -= dt;
  flames.visible = fireTime > 0 && !cockpit;
  if (flames.visible) {
    flames.position.copy(car.position);
    flames.rotation.copy(car.rotation);
    flames.children.forEach((o, j) => {
      o.position.fromArray(u.pipes[j % u.pipes.length]);
      o.position.z += Math.random() * fireTime * 2;
      o.scale.set(1, 1, 1 + Math.random() * 4);
    });
  }
  const damp = 1 - Math.exp(-dt * 7);
  roll += (p.yaw * 0.32 - roll) * damp;
  pitch += ((keys.KeyS ? 0.043 : -p.rpm * 0.018) - pitch) * damp;
  const shake = p.v > 67 ? (Math.random() - 0.5) * 0.024 : 0;
  const pos = cockpit
    ? new T.Vector3(p.x - 0.36, u.belt + 0.298 + shake, 0.253)
    : new T.Vector3(p.x + p.yaw * 2, 1.59 + shake + pitch, 5.95);
  const mix = transition > 0 || t < 0 ? 1 - Math.exp(-dt * 8) : 1;
  transition -= dt;
  camera.position.lerp(pos, mix);
  const old = camera.quaternion.clone();
  camera.lookAt(
    p.x - (cockpit ? 0.36 : 0) - p.yaw * 4,
    cockpit ? u.belt + 0.02 : 0.63,
    cockpit ? -12 : -6,
  );
  camera.rotateZ(roll);
  camera.rotateX(pitch);
  camera.quaternion.slerp(old, 1 - mix);
  camera.fov += ((cockpit ? 71 : 57) + p.v * 0.226 - camera.fov) * damp;
  camera.updateProjectionMatrix();
  hud.tick(p, combo, remaining);
}
garage();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (mode === "garage") {
    if (dirty) rebuild();
    controls.update();
  } else if (mode === "run") drive(dt);
  composer.render();
  if (mode === "run" && simTime > 1) {
    frameCount++;
    frameSeconds += dt;
    if (frameSeconds >= 2) {
      const fps = frameCount / frameSeconds;
      const next =
        fps < 52
          ? Math.max(0.65, resolution - 0.1)
          : fps > 59
            ? Math.min(1, resolution + 0.05)
            : resolution;
      if (next !== resolution) {
        resolution = next;
        resize();
      }
      frameCount = frameSeconds = 0;
    }
  }
});
