import * as T from "three";
import { build, dispose } from "../cars/CarBuilder.js";
import { vehicle } from "../physics/VehiclePhysics.js";
import { roster } from "../cars/CarCatalog.js";
import { lights } from "../Career.js";
// Share the game context and environment. Only one dirty portrait per garage frame.
export function portraits(renderer, environment, hud, career) {
  const studio = new T.Scene(),
    cam = new T.OrthographicCamera(-2.79, 2.79, 1.395, -1.395, 0.1, 1000);
  cam.position.set(6, 3.1, -5);
  cam.lookAt(0, 0.67, 0);
  studio.environment = environment;
  const sun = new T.DirectionalLight(0xfffaff, 2.1);
  sun.position.set(5, 10, -7);
  studio.add(new T.HemisphereLight(0xe0eeff, 0x757183, 0.55), sun);
  const w = 320,
    h = 160,
    target = new T.WebGLRenderTarget(w, h, { colorSpace: T.SRGBColorSpace }),
    pixels = new Uint8Array(w * h * 4);
  const plane = document.createElement("canvas");
  plane.width = w;
  plane.height = h;
  const cache = new Map();
  let renderedRevision;
  function tick() {
    if (renderedRevision === hud.galleryRevision) return;
    for (const spec of roster) {
      const i = spec.i,
        b = document.getElementById("cars").children[i];
      if (b.hidden) continue;
      const t = {
        ...hud.builds[i],
        i,
        brakes: career.levels(i)[3],
        beam: lights[
          career.access["light" + hud.builds[i].lamp] ? hud.builds[i].lamp : 0
        ],
      };
      const key = JSON.stringify(t);
      if (cache.get(i) === key) continue;
      const car = build(vehicle(t), t);
      studio.add(car);
      const prev = renderer.getRenderTarget(),
        color = renderer.getClearColor(new T.Color()),
        alpha = renderer.getClearAlpha();
      try {
        renderer.setRenderTarget(target);
        renderer.setClearColor(0, 0);
        renderer.render(studio, cam);
        renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
        plane
          .getContext("2d")
          .putImageData(
            new ImageData(new Uint8ClampedArray(pixels.buffer), w, h),
            0,
            0,
          );
        const context = b.querySelector("canvas").getContext("2d");
        context.setTransform(1, 0, 0, -1, 0, h);
        context.clearRect(0, 0, w, h);
        context.drawImage(plane, 0, 0);
        cache.set(i, key);
      } finally {
        renderer.setRenderTarget(prev);
        renderer.setClearColor(color, alpha);
        dispose(car);
      }
      return;
    }
    renderedRevision = hud.galleryRevision;
  }
  return { tick, release: () => target.dispose() };
}
