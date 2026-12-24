import * as T from "three";
import { build, dispose, mesh, led, mat } from "./CarBuilder.js";
import { vehicle } from "../physics/VehiclePhysics.js";
export function spin(root, time) {
  for (const disc of root.userData.butterflies) disc.rotation.x = time;
}
export class Paddock {
  slots = new Map();
  constructor(scene) {
    this.scene = scene;
  }
  drop(id) {
    const slot = this.slots.get(id);
    if (!slot) return;
    dispose(slot.pad);
    slot.label.remove();
    this.slots.delete(id);
  }
  clear() {
    for (const id of this.slots.keys()) this.drop(id);
  }
  sync(party) {
    const entries = [...party.people].sort(
      ([a], [b]) =>
        Number(b.startsWith("slipstream-ns-")) -
        Number(a.startsWith("slipstream-ns-")),
    );
    for (const id of this.slots.keys())
      if (!party.people.has(id)) this.drop(id);
    const n = entries.length;
    const order = n === 4 ? [1, 2, 0, 3] : n === 3 ? [1, 0, 2] : [0, 1];
    entries.forEach(([id, d], index) => {
      const key = JSON.stringify([d.look, d.plate, d.crew?.color]);
      let slot = this.slots.get(id);
      if (slot?.key !== key) {
        this.drop(id);
        const pad = new T.Group();
        const root = build(vehicle(d.look), { ...d.look, plate: d.plate });
        root.traverse((o) => {
          if (o.isLight) o.visible = false;
        });
        root.userData.cabin.visible = false;
        pad.add(root);
        mesh(
          pad,
          new T.CylinderGeometry(1.85, 1.89, 0.055, 48),
          mat(0x1b263f),
          0,
          -0.03,
          0,
        ).scale.z = 1.54;
        const rim = mesh(
          pad,
          new T.RingGeometry(1.79, 1.83, 64),
          led(d.crew?.color || "#57f9ff", 1.7),
          0,
          0.002,
          0,
        );
        rim.rotation.x = -Math.PI / 2;
        rim.scale.y = 1.54;
        const label = document.createElement("div");
        label.className = "ghostTag parked";
        document.getElementById("ghosts").append(label);
        this.scene.add(pad);
        slot = { pad, label, key, root };
        this.slots.set(id, slot);
      }
      const x = order[index] - (n - 1) / 2;
      slot.pad.scale.setScalar(n === 4 ? 0.52 : n === 3 ? 0.63 : 0.8);
      slot.pad.position.set(
        x * (n === 4 ? 2.05 : n === 3 ? 2.52 : 3.25),
        0.08,
        -Math.abs(x) * 0.62,
      );
      slot.pad.rotation.y = Math.PI + x * 0.2;
      slot.label.textContent =
        (d.crew ? "[" + d.crew.tag + "] " : "") +
        (d.owner ? "[OWNER] " : "") +
        d.name +
        " · " +
        d.plate;
    });
  }
  update(camera, time) {
    camera.updateMatrixWorld();
    for (const { pad, root, label } of this.slots.values()) {
      spin(root, time);
      const v = pad.position.clone();
      v.y = pad.scale.y * 2.15;
      v.project(camera);
      label.style.transform =
        "translate(" +
        ((v.x + 1) * innerWidth) / 2 +
        "px," +
        ((1 - v.y) * innerHeight) / 2 +
        "px) translate(-50%,-100%)";
      label.hidden = Math.abs(v.z) > 1;
    }
  }
}
