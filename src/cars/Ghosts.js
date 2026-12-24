import { Vector3 } from "three";
import { build, dispose } from "./CarBuilder.js";
import { vehicle } from "../physics/VehiclePhysics.js";
import { interpolate } from "../network/Motion.js";

function spawn(scene, d, key) {
  const root = build(vehicle(d.look), { ...d.look, plate: d.plate });
  const materials = new Map();
  root.traverse((o) => {
    if (o.isLight) o.visible = false;
    if (o.material) {
      const m = o.material;
      if (!materials.has(m))
        materials.set(m, { opacity: m.opacity, solid: !m.transparent });
      m.transparent = true;
      m.depthWrite = false;
      m.forceSinglePass = true;
    }
  });
  root.userData.cabin.visible = false;
  const label = document.createElement("div");
  label.className = "ghostTag";
  document.getElementById("ghosts").append(label);
  scene.add(root);
  return { root, label, key, materials };
}
export class Ghosts {
  cars = new Map();
  point = new Vector3();
  constructor(scene) {
    this.scene = scene;
  }
  drop(id) {
    const g = this.cars.get(id);
    if (!g) return;
    g.label.remove();
    dispose(g.root);
    this.cars.delete(id);
  }
  clear() {
    for (const id of this.cars.keys()) this.drop(id);
  }
  update(party, world, player, camera, dt) {
    camera.updateMatrixWorld();
    const now = party.now;
    const labels = [];
    for (const id of this.cars.keys()) if (!party.people.has(id)) this.drop(id);
    for (const [id, d] of party.people) {
      if (id === party.id || !d.look) continue;
      const sample = party.positions.get(id);
      if (!sample || sample.run !== party.run) continue;
      let g = this.cars.get(id);
      const key = JSON.stringify([d.look, d.plate]);
      if (!g || g.key !== key) {
        this.drop(id);
        g = spawn(this.scene, d, key);
        this.cars.set(id, g);
      }
      const { root, label } = g;
      const r = (g.pose = interpolate(g.pose, sample, now, dt));
      const { x, y, z, bank, yaw } = world.pose(player.d, r);
      root.visible =
        now - sample.time < 1600 && z < 115 && z > -Math.min(world.range, 230);
      label.hidden = true;
      if (!root.visible) continue;
      root.position.set(x, y, z);
      root.rotation.set(r.pitch, yaw + r.yaw, bank + r.roll, "YXZ");
      const u = root.userData;
      if (u.activeWing) u.activeWing.rotation.x = -r.wingAngle;
      for (const disc of u.butterflies) disc.rotation.x = now * 0.009;
      u.red.emissiveIntensity = sample.brake ? 9 : 3.6;
      u.white.emissiveIntensity = sample.beam ? 12 : 4;
      for (const wheel of u.wheels) wheel.rotateX((-sample.speed * dt) / 0.338);
      const fade = Math.min(
        1,
        Math.max(Math.abs(z) / 5, Math.abs(x - player.x) / 2.15),
      );
      const alpha = party.team && fade > 0.82 ? 1 : 0.09 + 0.72 * fade * fade;
      for (const [m, data] of g.materials) {
        m.opacity = data.opacity * alpha;
        m.depthWrite = data.solid && fade > 0.85;
      }
      u.driver.visible = z > -35;

      const v = this.point.set(x, y + 1.85, z).project(camera);
      if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || Math.abs(v.z) > 1) continue;
      label.hidden = false;
      const text =
        (d.crew ? "[" + d.crew.tag + "] " : "") +
        (d.owner ? "[OWNER] " : "") +
        d.name +
        "  ·  " +
        d.plate;
      if (label.textContent !== text) label.textContent = text;
      label.style.borderColor = d.crew?.color || "#86ffe1";
      const left = ((1 + v.x) * innerWidth) / 2;
      let top = ((1 - v.y) * innerHeight) / 2;
      while (
        labels.some(
          (pt) => Math.abs(pt.left - left) < 200 && Math.abs(pt.top - top) < 29,
        )
      )
        top -= 30;
      labels.push({ left, top });
      label.style.transform =
        "translate(" +
        left +
        "px," +
        top +
        "px) translate(-50%,-100%) scale(" +
        Math.max(0.72, 1 + z / 180) +
        ")";
    }
  }
}
