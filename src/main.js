import { testerCode, exitTester } from "./QA.js";
import { portraits } from "./ui/Thumbnails.js";
import { Paddock, spin } from "./cars/Paddock.js";
import { cluster, rearView } from "./ui/Instruments.js";
import { Clipper, offlineCopy, unpack } from "./Replay.js";
const lite = import.meta.env.MODE === "lite";
import { mountRadio } from "./ui/Radio.js";
import { Ghosts } from "./cars/Ghosts.js";
import { conditions } from "./Conditions.js";
import { curve } from "./world/Curve.js";
import {
  DrivingSample,
  eligible,
  steeringControls,
  configure,
  benchmark,
  preset,
} from "./ui/Settings.js";
import { mountSocial, stacked } from "./network/Session.js";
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
import { build, dispose, mesh, led, poseAero } from "./cars/CarBuilder.js";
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
let composer, bloom;
function setupEffects() {
  if (composer) return;
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new T.Vector2(640, 360), 0.38, 0.36, 1.09);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
function disposeEffects() {
  if (!composer) return;
  for (const pass of composer.passes) pass.dispose();
  composer.dispose();
  composer = null;
  bloom = null;
}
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
const ghosts = new Ghosts(scene);
const paddock = new Paddock(scene),
  clip = new Clipper($, $("view"));
let view = 0,
  parked = false,
  wasRear = false,
  freezeAt = 0;
const cameras = ["Low chase", "Far chase", "Hood", "Bumper", "Cockpit"];
if (!lite) mountRadio($);
else {
  document.body.classList.add("lite");
  $("bloom").disabled = true;
}
for (const b of document.querySelectorAll(".offline")) b.onclick = offlineCopy;

const preferences = steeringControls($);
const sparks = new T.Group();
scene.add(sparks);
const amber = led(0xffac36, 6);
for (let i = 0; i < 14; i++)
  mesh(sparks, new T.OctahedronGeometry(0.026), amber);
sparks.visible = false;
let sparkTime = 0,
  sparkSide = 0,
  sparkZ = 0;
function contactEffect(dt) {
  sparkTime = Math.max(0, sparkTime - dt);
  sparks.visible = sparkTime > 0;
  if (!sparks.visible) return;
  const age = 0.28 - sparkTime;
  sparks.position.set(player.x + sparkSide, 0.34, sparkZ);
  sparks.children.forEach((o, i) => {
    o.position.set(
      Math.sin(i * 12) * age * 2,
      age * (1 + (i % 5)) - age * age * 9,
      age * (3 + i),
    );
    o.scale.set(1, 1, 3);
  });
}
let sentAt = -Infinity;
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
const tiles = portraits(renderer, scene.environment, hud, career);
const keyLight = new T.SpotLight(0xe2f6ff, 0, 13, 0.65, 0.78);
keyLight.position.set(2, 5, -2);
showroom.add(keyLight);
let sweep = null;
const browsing = () => $("garage").classList.contains("browsing");
hud.clickFX = () => audio.garage(false, graphics.volume);
hud.enterBay = () => {
  if (!browsing()) return;
  if (parked) setParked(false);
  audio.garage(true, graphics.volume);
  sweep = {
    time: performance.now(),
    start: camera.position.clone(),
    offset: { ...camera.view },
    fov: camera.fov,
  };
  $("garage").classList.remove("browsing");
  controls.enabled = false;
};
$("browse").onclick = () => {
  sweep = null;
  keyLight.intensity = 0;
  $("garage").classList.add("browsing");
  hud.refresh();
  controls.enabled = false;
  resize();
};
function garageView(w, h) {
  if (parked) {
    camera.setViewOffset(w, h, w * 0.19, 0, w, h);
    camera.fov = Math.max(38, (2 * Math.atan((1.02 * h) / w) * 180) / Math.PI);
  } else if (browsing()) galleryView();
  else bayView(w, h);
  camera.updateProjectionMatrix();
}
function galleryView() {
  const { width, height, x, y } = $("viewport").getBoundingClientRect();
  const h = innerHeight,
    w = innerWidth;
  camera.setViewOffset(
    w,
    h,
    w / 2 - x - width / 2,
    h / 2 - y - height / 2,
    w,
    h,
  );
  camera.fov =
    (2 *
      Math.atan(Math.max((h * 3.19) / width, (h * 1.68) / height) / 7.2) *
      180) /
    Math.PI;
}
function animateBay(now) {
  if (parked) return;
  if (browsing()) {
    tiles.tick();
    const a = now * 0.000208 + 2.33;
    camera.position.set(6.87 * Math.sin(a), 2.69, 6.87 * Math.cos(a));
    camera.lookAt(controls.target);
  } else if (sweep) {
    const u = Math.min(1, (now - sweep.time) / 930),
      v = u * u * (3 - 2 * u),
      a = sweep.start;
    const from = Math.atan2(a.x, a.z),
      angle =
        from + Math.atan2(Math.sin(0.84 - from), Math.cos(0.84 - from)) * v;
    const radius = Math.hypot(a.x, a.z) * (1 - v) + 5.96 * v;
    camera.position.set(
      radius * Math.sin(angle),
      a.y * (1 - v) + 1.92 * v + 0.62 * Math.sin(v * Math.PI),
      radius * Math.cos(angle),
    );
    camera.lookAt(controls.target);
    const { offsetX, offsetY } = sweep.offset;
    bayView(innerWidth, innerHeight);
    camera.view.offsetX = offsetX * (1 - v) + camera.view.offsetX * v;
    camera.view.offsetY = offsetY * (1 - v) + camera.view.offsetY * v;
    camera.fov = sweep.fov * (1 - v) + camera.fov * v;
    camera.updateProjectionMatrix();
    keyLight.intensity = 48 * v;
    if (u === 1) {
      sweep = null;
      controls.enabled = true;
    }
  } else controls.update();
}
const social = mountSocial(party, hud, career);
hud.onIdentity = telemetry;
hud.onStockReset = () => {
  social.refreshCrew();
  telemetry();
};
let drivingSample;
document.addEventListener("visibilitychange", () => drivingSample?.interrupt());
const { options: graphics, finishSample } = configure(
  renderer.getContext(),
  () => {
    if (lite) graphics.bloom = false;
    resolution = graphics.scale;
    resize();
    if (audio.master)
      audio.master.gain.value = freezeAt ? 0 : 0.005 * graphics.volume;
  },
);
if (lite) {
  graphics.bloom = false;
  $("bloom").checked = false;
  $("bloom").parentElement.hidden = true;
}
$("crewBadge").onclick = () => {
  $("partnersPanel").open = true;
  $("lobby").showModal();
};
$("partyCondition").innerHTML = $("condition").innerHTML;
$("condition").onchange = () => {
  $("partyCondition").value = $("condition").value;
};
$("partyCondition").onchange = () => {
  $("condition").value = $("partyCondition").value;
};
$("partyDuration").innerHTML = $("duration").innerHTML;
$("duration").onchange = () => ($("partyDuration").value = $("duration").value);
$("partyDuration").onchange = () =>
  ($("duration").value = $("partyDuration").value);
$("ala").onclick = () => {
  if (mode === "run" && party.now >= session.start) player.deploy();
};
$("nitrous").onclick = () => {
  if (mode === "run" && party.now >= session.start) player.boost();
};
let clicks = 0,
  clean = true,
  paidMeters = 0,
  initialCoins = 0,
  initialXP = 0;
async function unlock(secret) {
  if (career.tester) return;
  if (await authenticate(secret)) {
    hud.owner = true;
    career.full = !career.standardProgression;
    if (
      career.full &&
      !secret &&
      hud.savedSlot !== undefined &&
      mode === "garage"
    )
      hud.select(hud.savedSlot);
    dirty = true;
    hud.tab = "Driver";
    hud.panel();
    telemetry();
    hud.show("Owner controls enabled", true);
  } else if (secret) hud.show("Invalid owner passcode", true);
}
const url = new URL(location.href);
const secret = url.searchParams.get("owner");
if (secret) {
  url.searchParams.delete("owner");
  history.replaceState(null, "", url);
}
if (url.searchParams.has("test")) {
  url.searchParams.delete("test");
  history.replaceState(null, "", url);
}
$("testerForm").hidden = career.tester;
$("exitTester").hidden = !career.tester;
$("testerForm").onsubmit = (event) => {
  event.preventDefault();
  if (mode !== "garage") {
    $("testerStatus").textContent = "Return to the garage to switch profiles.";
    return;
  }
  if ($("testerCode").value.trim() !== testerCode) {
    $("testerStatus").textContent = "Invalid tester code.";
    return;
  }
  const target = new URL(location.href);
  target.searchParams.set("test", testerCode);
  location.assign(target.href);
};
$("exitTester").onclick = () => {
  if (mode !== "garage") {
    $("testerStatus").textContent = "Return to the garage to switch profiles.";
    return;
  }
  exitTester(sessionStorage);
  location.reload();
};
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
  const lamp = career.access["light" + hud.tune.lamp] ? hud.tune.lamp : 0;
  headlights.color.set(lights[lamp]);
  car = build(hud.spec, {
    ...hud.tune,
    i: hud.i,
    brakes: career.levels(hud.i)[3],
    plate: hud.activePlate,
    beam: lights[lamp],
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
let resolution = graphics.scale,
  frameCount = 0,
  frameSeconds = 0;
function bayView(w, h) {
  const narrow = w <= 680;
  camera.setViewOffset(
    w,
    h,
    narrow ? 0 : document.querySelector("aside").offsetWidth * 0.512,
    narrow ? h * 0.17 : h * 0.027,
    w,
    h,
  );
  camera.fov = Math.max(
    narrow ? 44 : 36,
    (2 * Math.atan(((narrow ? 0.48 : 0.68) * h) / w) * 180) / Math.PI,
  );
}
function resize() {
  const w = innerWidth,
    h = innerHeight;
  const profile = mode === "benchmark" ? preset("balanced") : graphics;
  renderer.setPixelRatio(mode === "benchmark" ? 1 : resolution);
  if (!lite && profile.bloom) {
    setupEffects();
    bloom.strength = profile.preset === "quality" ? 0.65 : 0.36;
  } else disposeEffects();
  renderer.setSize(w, h, false);
  if (!lite && profile.bloom) {
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
  }
  camera.aspect = w / h;
  camera.clearViewOffset();
  if (mode === "garage") {
    garageView(w, h);
  }
  camera.updateProjectionMatrix();
}
window.onresize = resize;
function completeSample() {
  if (!drivingSample) return;
  const sample = drivingSample;
  drivingSample = null;
  if (finishSample(sample)) hud.graphicsToast();
}

function garage() {
  closeMenus();
  setParked(false);
  sparkTime = 0;
  sparks.visible = false;
  $("liveControls").hidden = true;
  ghosts.clear();
  party.positions.clear();
  if (mode === "run") career.complete(false);
  if (career.banned && party.peer) party.leave();
  resolution = graphics.scale;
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
  completeSample();
  $("count").textContent = "";
  sweep = null;
  controls.enabled = !browsing();
  camera.position.set(5.12, 2.28, 4.91);
  controls.update();
  shadow.position.set(0, 0.019, 0);
  shadow.rotation.set(-Math.PI / 2, 0, 0);
  dirty = true;
  resize();
  sync();
}
function settings() {
  return {
    team: party.peer ? +$("team").value : 0,
    condition: $("condition").value,
    route: +$("route").value,
    density: +$("density").value,
    duration: +$("duration").value,
  };
}
[...$("route").options].forEach((o, i) => (o.value = i));
function start(data) {
  setParked(false);
  view = 0;
  wasRear = false;
  clip.buffer.frames = [];
  if (mode !== "garage") return;
  if (!career.access["car" + hud.i]) hud.select(0);
  if (dirty) rebuild();
  paidMeters = 0;
  clean = true;
  initialCoins = career.coins;
  initialXP = career.xp;
  $("ability").hidden = !career.access.night;
  $("text").blur();
  $("access").close();
  session = data;
  hud.clearEvents();
  $("condition").value = $("partyCondition").value = session.condition;
  party.team = !!data.team;
  party.run = data.start;
  $("graphics").close();
  $("testing").hidden = true;
  mode = "run";
  drivingSample = eligible(graphics) ? new DrivingSample() : null;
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
  world = new HighwayGenerator(scene, data.route, graphics, data.condition);
  traffic.range = world.range;
  traffic.reset(data.seed, data.density, data.route === 3);
  player = new VehiclePhysics(hud.spec, {
    controls: preferences,
    stages: career.levels(hud.i),
    nitro: career.access.nitro,
    persona: career.persona,
    condition: data.condition,
    four: data.route === 3,
  });
  player.peakSpeed = 0;
  if (data.team && data.grid?.length > 1) {
    const slot = data.grid.indexOf(party.id);
    player.x =
      (data.route === 3
        ? [-1.875, 1.875, -5.625, 5.625]
        : [0, 3.75, -3.75, 7.5])[slot] ?? 0;
  }
  combo = new ComboSystem(
    (msg, tier) => {
      hud.show(msg, false, tier);
      audio.chime(tier);
    },
    feed,
    data.route === 3 ? 4 : 5,
  );
  combo.allies = () => (party.team ? stacked(party.people, party.id) : 0);
  combo.share = (points) => {
    if (combo.allies() > 0)
      party.bonus({ run: party.run, points: Math.ceil(points * 0.1) });
  };
  combo.persona = career.persona;
  combo.reward = (value) =>
    career.award(value * conditions[data.condition].payout);
  tiles.release();
  audio.start(hud.i, hud.tune.swap, hud.tune.exhaust);
  $("mediaURL")?.blur();
  $("view").focus();
  if (audio.master) audio.master.gain.value = 0.005 * graphics.volume;
  resize();
  telemetry();
}
function finish(timed = false) {
  if (mode !== "run") return;
  closeMenus();
  mode = "results";
  ghosts.clear();
  $("count").textContent = "";
  combo.bank();
  career.complete(timed && clean && !party.peer && player.d >= 1000);
  updatePayout();
  audio.stop();
  telemetry();
  $("results").showModal();
  completeSample();
  $("back").disabled = !party.host;
  $("back").textContent = party.host ? "Return to garage" : "Waiting for host";
}
function updatePayout() {
  $("payout").textContent =
    conditions[session.condition].label +
    " · " +
    conditions[session.condition].payout.toFixed(1) +
    "× · +" +
    Math.floor(career.xp - initialXP) +
    " XP   /   +" +
    Math.floor(career.coins - initialCoins) +
    " coins   ·   Level " +
    career.level +
    "   ·   Heat " +
    career.heat +
    "/3";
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
  for (const k of [
    "drive",
    "condition",
    "partyCondition",
    "density",
    "route",
    "duration",
    "partyDuration",
    "team",
  ])
    $(k).disabled = !party.host;
  hud.refresh();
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
      for (const k of ["condition", "density", "route", "duration", "team"])
        $(k).value = v[k];
      $("partyDuration").value = v.duration;
      $("partyCondition").value = v.condition;
      break;
    case "chat":
      social.line(v);
      break;
    case "bump": {
      if (
        mode !== "run" ||
        !party.team ||
        v.run !== session.start ||
        player.immune
      )
        break;
      const sign = v.a === party.id ? -1 : v.b === party.id ? 1 : 0;
      if (
        !sign ||
        !Number.isFinite(v.kick) ||
        !Number.isFinite(v.push) ||
        Math.abs(v.kick) > 24 ||
        Math.abs(v.push) > 1
      )
        break;
      player.bump(v, sign);
      sparkSide = v.lateral
        ? (-Math.sign(sign * v.kick) * player.spec.width) / 2
        : 0;
      sparkZ = v.lateral
        ? 0
        : (Math.sign(sign * v.kick) * player.spec.length) / 2;
      sparkTime = 0.28;
      break;
    }
    case "bonus":
      if (
        combo &&
        party.team &&
        v.run === session.start &&
        Number.isSafeInteger(v.points) &&
        v.points > 0
      ) {
        combo.total += v.points;
        combo.reward(v.points / 200);
        if (mode === "results") updatePayout();
        hud.show("TEAM BANK +" + v.points, "", "uncommon");
      }
      break;
    case "start":
      if (v.restart && mode !== "garage") garage();
      party.started = true;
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
    $("nick").value + " [" + hud.spec.id + " • " + hud.activePlate + "] " + msg,
  );
}
function telemetry() {
  const mult = combo?.mult || 1;
  party.stats({
    crew: career.crew,
    live: combo?.chain || 0,
    owner: !!hud.owner && hud.badge,
    tester: career.tester,
    active: !!hud.owner && career.full,
    look: {
      ...hud.tune,
      i: hud.i,
      brakes: career.levels(hud.i)[3],
      beam: lights[career.access["light" + hud.tune.lamp] ? hud.tune.lamp : 0],
    },
    name: $("nick").value,
    model: hud.spec.make + " " + hud.spec.id,
    plate: hud.plate,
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
  hud.assignPlate(party.people.get(party.id), !!party.peer);
  if (dirty && mode === "run") rebuild();
  hud.board(
    party.people,
    party.peer && (mode === "garage" ? +$("team").value : party.team),
  );
  social.update(mode === "run");
  if (mode === "garage") {
    setParked(!!party.peer && party.people.size > 1 && $("lobby").open);
    if (parked) paddock.sync(party);
  }
}

function setParked(on) {
  if (parked === on) return;
  parked = on;
  if (mode === "garage") {
    sweep = null;
    controls.enabled = !on && !browsing();
    garageView(innerWidth, innerHeight);
  }
  document.body.classList.toggle("inParty", on);
  if (!on) paddock.clear();
  camera.position.set(on ? 0 : 5.12, on ? 3.55 : 2.28, on ? 8.1 : 4.91);
  controls.update();
  if (car) car.visible = mirror.visible = shadow.visible = !on;
}
hud.onSave = () => {
  if (party.peer && mode === "garage") telemetry();
};
setInterval(telemetry, 200);

$("party").onclick = () => {
  $("lobby").showModal();
  telemetry();
};
$("lobby").addEventListener("close", () => setParked(false));
$("close").onclick = () => $("lobby").close();
function connect(code) {
  if (career.banned) {
    $("message").textContent =
      "Party suspended. Clear record in the garage or finish a clean timed solo run of at least 1 km.";
    return;
  }
  audio.unlock();
  $("message").textContent = "Connecting…";
  $("messages").replaceChildren();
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
  if (!career.access["car" + hud.i])
    return hud.show("Unlock this car or select an owned car", true);
  if (settings().route >= 3 && !career.access["map" + settings().route])
    return hud.show("Unlock this route in the studio", true);
  party.start(settings());
};
$("results").oncancel = (e) => e.preventDefault();
$("back").onclick = () => {
  if (party.host) party.broadcast("garage");
};
const invite = !lite && new URLSearchParams(location.search).get("room");
if (invite) {
  $("code").value = invite.slice(0, 4);
  $("lobby").showModal();
}
function closeMenus() {
  if (clip.active) clip.close();
  $("graphics").close();
  $("pause").close();
  if (freezeAt && session) {
    const elapsed = Date.now() - freezeAt;
    session.start += elapsed;
    if (career.end > freezeAt) career.end += elapsed;
    if (career.ready > freezeAt) career.ready += elapsed;
    freezeAt = 0;
    if (audio.master) audio.master.gain.value = 0.005 * graphics.volume;
  }
  keys = {};
}
function menu(replay) {
  drivingSample?.interrupt();
  if (replay) {
    if (!clip.open()) return;
  } else {
    $("pauseTitle").textContent = party.peer
      ? "Party · Run continues"
      : "Paused";
    hud.pauseStats(player, combo, session);
    $("restartRun").disabled = $("endRun").disabled = !party.host;
    $("pause").showModal();
  }
  keys = {};
  if (!party.peer) {
    freezeAt = Date.now();
    if (audio.master) audio.master.gain.value = 0;
  }
}
$("continueRun").onclick = closeMenus;
$("pause").oncancel = (e) => {
  e.preventDefault();
  closeMenus();
};
$("pauseButton").onclick = () => {
  if (mode === "run") menu(false);
};
$("pauseSettings").onclick = () => $("graphics").showModal();
$("restartRun").onclick = () => {
  if (!party.host || mode !== "run") return;
  const { route, density, duration, condition, team } = session;
  party.start({ route, density, duration, condition, team }, true);
};
$("endRun").onclick = () => {
  if (!party.host) return;
  closeMenus();
  if (party.peer && session.duration) recordPenalty();
  party.broadcast("finish");
};
$("returnGarage").onclick = () => {
  closeMenus();
  if (party.peer && session.duration) recordPenalty();
  if (party.host) party.broadcast("garage");
  else {
    party.leave();
    garage();
    hud.show("Left party", true);
  }
};
$("radio")?.addEventListener("focusin", () => {
  keys = {};
});
window.onkeydown = (e) => {
  if ($("graphics").open) return;
  if (clip.active || $("pause").open) {
    if (e.code === "Escape" || e.code === "KeyV") {
      e.preventDefault();
      closeMenus();
    }
    return;
  }
  if ($("radio")?.contains(e.target)) return;
  if (
    mode === "run" &&
    e.code === "Tab" &&
    !e.target.matches("input[type=text],input[type=url]")
  ) {
    e.preventDefault();
    keys.Tab = true;
    return;
  }

  if (e.repeat) return;
  if (e.target === $("text")) {
    if (e.code === "Escape") {
      $("text").blur();
      $("chat").hidden = mode === "run";
      e.preventDefault();
    }
    return;
  }
  if (
    party.peer &&
    (mode === "run" || $("lobby").open) &&
    !e.target.matches("input,select")
  ) {
    const msg = { Digit1: "Ready!", Digit2: "Nice pass!", Digit3: "Bank now!" }[
      e.code
    ];
    if (msg) return party.chat(msg);
    if (e.code === "KeyT" && mode === "run") {
      e.preventDefault();
      keys = {};
      $("chatToggle").click();
      return;
    }
  }
  if (mode !== "run") return;
  if (e.code === "KeyV") {
    menu(true);
    return;
  }
  if (e.code === "KeyL" || (e.code === "Escape" && !$("liveControls").hidden)) {
    e.preventDefault();
    $("tuneToggle").click();
    return;
  }
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") $("nitrous").click();
  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
      e.code,
    )
  )
    e.preventDefault();
  keys[e.code] = true;
  if (e.code === "KeyG") $("ala").click();
  if (e.code === "KeyN") activate();
  if (e.code === "Escape") {
    e.preventDefault();
    menu(false);
    return;
  }
  if (e.code === "KeyC") {
    view = (view + 1) % 5;
    hud.show(cameras[view], true);
    transition = 0.3;
  }
  if (e.code === "KeyB") combo.bank();
  if (e.code === "KeyF" && !player.beam) {
    const order = player.flash(traffic);
    const target = traffic.cars.find((c) => c.key === order?.key);
    if (target && target.x < (traffic.four ? -5 : -6.8) && order.dest === 1)
      combo.flash = { key: target.key, x: target.x, time: simTime };
    party.flash(order);
  }
};
window.onkeyup = (e) => (keys[e.code] = false);
window.onblur = () => (keys = {});
let lastPauseRefresh = 0;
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
  sun.intensity =
    conditions[session.condition].sunlight * (1 - world.dark * 0.83);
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
    combo.step(d, p.immune ? 0 : p.v, p.x);
    traffic.update(
      time - step + d,
      p,
      combo,
      audio,
      () => {
        clean = false;
        if (party.peer) recordPenalty();
        combo.reset();
        combo.flash = null;
        hud.clearEvents();
        hud.show("CRASH • CHAIN LOST");
        feed("crashed");
      },
      d,
      keys.KeyS || keys.ArrowDown,
      step <= d + 1e-6,
    );
    step -= d;
  } while (step > 1e-6);
  if (p.d - paidMeters >= 100) {
    const blocks = Math.floor((p.d - paidMeters) / 100);
    combo.reward(blocks * 3.5 * combo.flow);
    paidMeters += blocks * 100;
  }
  contactEffect(dt);
  world.update(p.d, time, traffic.cars, p.x, fireTime > 0);
  audio.update(p, keys.KeyW || keys.ArrowUp);
  cockpit = view === 4 && !keys.Tab;
  const u = car.userData;
  poseAero(u, p.wingAngle, p.yaw);
  spin(car, time * (4 + p.rpm * 18));
  const { bank } = curve(p.d, 0, p.x);
  shadow.position.y = 0.019 + p.x * bank;
  shadow.rotation.y = -bank;
  car.position.y = p.x * bank;
  car.rotation.z = bank;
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
  for (const disc of u.butterflies) disc.visible = !cockpit;
  u.red.emissiveIntensity = keys.KeyS || keys.ArrowDown ? 9 : 3.6;
  for (const w of u.wheels)
    w.rotation.set(-p.d / 0.338, 0, w.rotation.z, "ZXY");
  headlights.position.set(p.x, 0.74, -2.1);
  headlights.target.position.set(p.x - p.yaw * 12, 0, -25);
  headlights.intensity = (p.beam ? 1500 : 340) * (1 + world.dark * 1.7);
  fireTime -= dt;
  flames.visible = (fireTime > 0 || p.nitro > 0) && !cockpit;
  if (flames.visible) {
    flames.position.copy(car.position);
    flames.rotation.copy(car.rotation);
    flames.children.forEach((o, j) => {
      o.position.fromArray(u.pipes[j % u.pipes.length]);
      o.position[u.upExit ? "y" : "z"] +=
        Math.random() * Math.max(0.125, fireTime) * 2;
      o.rotation.x = u.upExit ? -Math.PI / 2 : 0;
      o.scale.set(1, 1, 1 + Math.random() * 4);
    });
  }
  const damp = 1 - Math.exp(-dt * 7);
  roll += (p.yaw * 0.32 - roll) * damp;
  pitch += ((keys.KeyS ? 0.043 : -p.rpm * 0.018) - pitch) * damp;
  const shake =
    p.v > 67 ? ((Math.random() - 0.5) * 0.024 * graphics.shake) / 100 : 0;
  const rear = !!keys.Tab,
    ground = p.x * bank;
  const poses = [
    [p.yaw * 2, 1.59 + pitch, 5.95],
    [p.yaw * 2, 2.95, 9.45],
    [0, u.belt + 0.46, -0.82],
    [0, 0.52, -p.spec.length / 2 - 0.24],
    [-0.36, u.belt + 0.378, 0.253],
  ];
  const [dx, dy, dz] = rear ? [0, 1.72, -5.8] : poses[view];
  const pos = new T.Vector3(p.x + dx, dy + ground + shake, dz);
  const mix =
    rear || wasRear ? 1 : transition > 0 || t < 0 ? 1 - Math.exp(-dt * 11) : 1;
  wasRear = rear;
  transition -= dt;
  camera.position.lerp(pos, mix);
  const old = camera.quaternion.clone();
  camera.lookAt(
    p.x + (cockpit ? -0.36 : 0) + (rear ? 1 : -1) * p.yaw * 4,
    ground + (cockpit ? u.belt + 0.02 : 0.65),
    rear ? 6 : view < 2 ? -6 : -15,
  );
  camera.rotateZ((rear ? -1 : 1) * (roll + bank * 0.75));
  camera.rotateX(pitch);
  camera.quaternion.slerp(old, 1 - mix);
  camera.fov +=
    ((cockpit ? 71 : view === 3 ? 77 : 57) + p.v * 0.226 - camera.fov) * damp;
  camera.updateProjectionMatrix();
  if (party.peer) {
    if (performance.now() - sentAt >= 48) {
      sentAt = performance.now();
      party.move({
        x: p.x,
        d: p.d,
        speed: p.v,
        vx: p.vx,
        immune: !!p.immune,
        yaw: p.yaw,
        roll,
        pitch,
        wingAngle: p.wingAngle,
        brake: keys.KeyS || keys.ArrowDown,
        beam: p.beam,
      });
    }
    ghosts.update(party, world, p, camera, dt);
  }
  clip.buffer.record(
    time,
    p,
    traffic.cars,
    ghosts.cars,
    Math.max(0, fireTime),
    !!(keys.KeyS || keys.ArrowDown),
  );
  p.peakSpeed = Math.max(p.peakSpeed, p.v);
  if ($("pause").open && now >= lastPauseRefresh + 250) {
    lastPauseRefresh = now;
    hud.pauseStats(p, combo, session);
  }
  hud.tick(p, combo, remaining);
}
let testStart,
  testLast,
  samples,
  nextFrame = 0,
  warmed = false;
$("test").onclick = () => {
  if (mode !== "garage") {
    $("report").textContent = "Run the benchmark from the garage.";
    return;
  }
  if (party.peer) {
    $("report").textContent = "Leave the party to run the solo benchmark.";
    return;
  }
  $("graphics").close();
  $("garage").hidden = true;
  $("testing").hidden = false;
  mode = "benchmark";
  controls.enabled = false;
  showroom.visible = false;
  world = new HighwayGenerator(scene, 2, preset("balanced"), "wet");
  traffic.range = world.range;
  traffic.dark = 0;
  traffic.reset(8842, 1);
  player = new VehiclePhysics(hud.spec, {});
  player.immune = 10;
  player.v = 65;
  traffic.group.visible = headlights.visible = true;
  car.visible = true;
  car.position.set(0, 0, 0);
  car.rotation.set(0, 0, 0);
  camera.position.set(0, 1.65, 6);
  camera.lookAt(0, 0.65, -6);
  camera.fov = 70;
  samples = [];
  testStart = null;
  warmed = false;
  resize();
};
function stress(now) {
  if (!warmed) {
    warmed = true;
    testStart = null;
  } else if (testStart === null) testStart = now;
  else samples.push(now - testLast);
  testLast = now;
  const elapsed = testStart === null ? 0 : (now - testStart) / 1000;
  player.d = 250 + elapsed * 65;
  traffic.update(elapsed, player, null, null, () => {});
  world.update(player.d, elapsed, traffic.cars, 0, false);
  $("testing").textContent =
    "FDR · Testing " + Math.max(0, 5 - elapsed).toFixed(1) + "s";
  if (elapsed >= 5) {
    const result = benchmark(samples);
    $("testing").hidden = true;
    garage();
    rebuild();
    $("report").textContent =
      result.fps +
      " FPS avg · 95% of frames ≤ " +
      result.p95 +
      " ms · " +
      result.choice +
      " recommended";
    $("apply").dataset.choice = result.choice;
    $("apply").hidden = false;
    $("graphics").showModal();
  }
}
function replayFrame(f) {
  const cars = unpack(f);
  traffic.draw(f.time, f, cars);
  world.update(f.d, f.time, cars, f.x, f.flame > 0);
  const { bank } = curve(f.d, 0, f.x);
  car.visible = true;
  car.position.set(f.x, f.x * bank, 0);
  car.rotation.set(0, f.yaw, bank);
  shadow.position.set(f.x, 0.019 + f.x * bank, 0);
  const u = car.userData;
  u.driver.visible = u.body.visible = true;
  for (const disc of u.butterflies) disc.visible = true;
  u.red.emissiveIntensity = f.brake ? 9 : 3.6;
  u.center.rotation.z = f.yaw * 3;
  for (const w of u.wheels) {
    w.visible = true;
    w.rotation.set(-f.spin, 0, w.rotation.z, "ZXY");
  }
  poseAero(u, f.wingAngle, f.yaw);
  spin(car, f.time * 10);
  sparks.visible = false;
  headlights.position.x = f.x;
  headlights.target.position.x = f.x - f.yaw * 12;
  flames.visible = !!(f.nitro || f.flame);
  flames.position.copy(car.position);
  flames.rotation.copy(car.rotation);
  flames.children.forEach((o, i) => {
    o.position.fromArray(u.pipes[i % u.pipes.length]);
    o.position[u.upExit ? "y" : "z"] += 0.14 * (1 + Math.sin(i + f.time * 33));
    o.rotation.x = u.upExit ? -Math.PI / 2 : 0;
    o.scale.z = 3;
  });
  for (const g of ghosts.cars.values()) g.root.visible = false;
  for (const [
    id,
    x,
    y,
    z,
    qx,
    qy,
    qz,
    qw,
    brake,
    aeroYaw,
    wingAngle,
  ] of f.peers) {
    const g = ghosts.cars.get(id);
    if (!g) continue;
    g.root.visible = true;
    g.root.position.set(x, y, z);
    g.root.quaternion.set(qx, qy, qz, qw);
    g.root.userData.red.emissiveIntensity = brake;
    poseAero(g.root.userData, wingAngle, aeroYaw);
  }
  const [dx, y, z] = [
    [0, 1.7, 6.5],
    [5, 1.05, 3],
    [2, 1.4, -6],
    [0, 12, 3],
  ][clip.angle];
  camera.position.set(f.x + dx, y, z);
  camera.lookAt(f.x, 0.68, clip.angle === 0 ? -4 : 0);
  camera.fov = 62;
  camera.updateProjectionMatrix();
}
garage();
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const interval =
    mode === "benchmark" || !graphics.cap ? 0 : 1000 / graphics.cap;
  if (interval && now < nextFrame - 1) return;
  nextFrame = interval
    ? Math.max(nextFrame + interval, now + interval * 0.5)
    : 0;
  drivingSample?.record(
    now,
    mode === "run" &&
      simTime >= 1 &&
      Math.abs(player.v) > 1 &&
      !document.hidden &&
      !freezeAt &&
      !clip.active &&
      !$("pause").open,
  );
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (mode === "garage") {
    if (dirty) rebuild();
    animateBay(now);
    car.visible = mirror.visible = shadow.visible = !parked;
    if (parked) paddock.update(camera, now * 0.004);
    else spin(car, now * 0.004);
  } else if (mode === "run" && !freezeAt) drive(dt);
  if (clip.active) replayFrame(clip.frame(dt));
  rearView(
    renderer,
    scene,
    car,
    $("rearMirror"),
    mode === "run" &&
      cockpit &&
      !clip.active &&
      graphics.preset !== "performance" &&
      !lite,
    now,
  );
  if (mode === "benchmark") stress(now);
  if (!lite && (mode === "benchmark" || graphics.bloom)) composer.render();
  else renderer.render(scene, camera);
  if (clip.active) clip.afterRender();
  if (
    !freezeAt &&
    mode === "run" &&
    simTime > 1 &&
    graphics.preset === "auto"
  ) {
    frameCount++;
    frameSeconds += dt;
    if (frameSeconds >= 2) {
      const fps = frameCount / frameSeconds;
      const next =
        fps < (graphics.cap === 30 ? 26 : 52)
          ? Math.max(0.65, resolution - 0.1)
          : fps > (graphics.cap === 30 ? 29 : 59)
            ? Math.min(1.5, resolution + 0.05)
            : resolution;
      if (next !== resolution) {
        resolution = next;
        resize();
      }
      frameCount = frameSeconds = 0;
    }
  }
});
