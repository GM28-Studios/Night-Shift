import * as T from "three";
import {
  box,
  mesh,
  mat,
  led,
  batch,
  label,
  dispose,
} from "../cars/CarBuilder.js";
import { random } from "../traffic/TrafficManager.js";
export const routes = ["Shuto Expressway", "I-110 Harbor Freeway", "FDR Drive"];
function texture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export function studio(scene) {
  const p = new T.Group();
  scene.add(p);
  const slate = mat(0x111829, 0.48, 0.36),
    ice = led(0x64eafa, 2),
    strip = led(0xe3eeff, 2.6),
    violet = led(0x8466ff, 3);
  const floor = mesh(
    p,
    new T.CircleGeometry(30, 96),
    mat(0x253046, 0.54, 0.28, {
      transparent: true,
      opacity: 0.79,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = 4;
  for (const [r, m, d] of [
    [3.41, ice, 0.018],
    [3.53, slate, 0.08],
    [4.4, slate, 0.025],
    [7, violet, 0.023],
  ]) {
    mesh(p, new T.RingGeometry(r, r + d, 144), m, 0, 0.003, 0).rotation.x =
      -Math.PI / 2;
  }
  for (let j = 0; j < 48; j++) {
    const a = (j * Math.PI) / 24;
    const b = (m, w, h, d, r, y) => {
      const o = box(p, m, w, h, d, Math.sin(a) * r, y, Math.cos(a) * r);
      o.rotation.y = a;
      return o;
    };
    b(slate, 1.41, 7, 0.15, 10, 3.5);
    b(j % 6 ? slate : violet, 0.04, 6, 0.2, 9.87, 3.2);
    b(j % 8 < 5 ? ice : violet, 1.27, 0.032, 0.08, 9.8, 0.46);
    b(slate, 0.024, 0.012, 5.7, 6.5, 0);
    if (j % 4 === 0) b(strip, 0.28, 0.08, 5.4, 5, 5);
  }
  batch(p);
  for (const [x, y, z, c, intensity] of [
    [-3, 2, 2, 0x8054ff, 24],
    [3, 2, -3, 0x39dfff, 28],
    [1, 4, 1, 0xffffff, 20],
  ]) {
    const light = new T.PointLight(c, intensity, 12);
    light.position.set(x, y, z);
    p.add(light);
  }
  return p;
}
export class HighwayGenerator {
  constructor(scene, id) {
    const g = (this.group = new T.Group());
    scene.add(g);
    this.id = id;
    const sunset = id === 1,
      rain = id === 2,
      accent = [0x7141ff, 0xff8036, 0x45cfff][id];
    scene.background = new T.Color([0x101439, 0xef937d, 0x25375a][id]);
    scene.fog = new T.FogExp2(scene.background, rain ? 0.009 : 0.005);
    const sky = texture(8, 512, (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, "#02061b");
      grad.addColorStop(0.4, sunset ? "#663f87" : "#101843");
      grad.addColorStop(
        0.51,
        sunset ? "#ff995e" : rain ? "#547196" : "#493c91",
      );
      c.fillStyle = grad;
      c.fillRect(0, 0, 8, 512);
    });
    mesh(
      g,
      new T.SphereGeometry(680, 36, 28),
      mat(0, 0, 1, { emissive: 0xffffff, emissiveMap: sky, fog: false }),
    );
    const asphalt = texture(512, 512, (c) => {
      c.fillStyle = "#25293a";
      c.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 90000; j++) {
        c.fillStyle = "rgba(163,175,194," + random(j) * 0.17 + ")";
        c.fillRect(
          random(j + 7) * 512,
          random(j + 17) * 512,
          1,
          random(j + 3) * 5,
        );
      }
    });
    asphalt.repeat.set(2, 60);
    this.map = asphalt;
    const road = mat(0xbfc5da, 0.34, rain ? 0.53 : 0.88, {
      map: asphalt,
      roughnessMap: asphalt,
    });
    mesh(g, new T.PlaneGeometry(21, 600), road, 0, 0, -240).rotation.x =
      -Math.PI / 2;
    const block = new T.Group(),
      rail = mat(0x667489),
      line = mat(0xb5c4df),
      light = led(sunset ? 0xffb369 : 0xb9eaff),
      neon = led(accent);
    const windows = texture(128, 256, (c) => {
      c.fillStyle = "#0c1022";
      c.fillRect(0, 0, 128, 256);
      for (let j = 0; j < 512; j++) {
        c.fillStyle =
          random(j) > 0.79 ? (j % 3 ? "#7fbadd" : "#ffcf87") : "#19243b";
        c.fillRect((j % 16) * 8, Math.floor(j / 16) * 8, 5, 4);
      }
    });
    const tower = mat(0x252742, 0.1, 0.6, {
      map: windows,
      emissiveMap: windows,
      emissive: 0xffffff,
      emissiveIntensity: 1.2,
    });
    const b = (...args) => box(block, ...args);
    for (let j = 0; j < 14; j++)
      for (let k = 0; k < 4; k++)
        b(line, 0.124, 0.012, 4, (k - 1.5) * 3.75, 0.007, -j * 10);
    for (const q of [-1, 1]) {
      b(rail, 0.52, 1, 140, q * 10, 0.39, -70);
      b(neon, 0.055, 0.044, 140, q * 9.694, 0.72, -70);
      b(line, 0.14, 0.012, 140, q * 9.32, 0.007, -70);
      for (let j = 0; j < 5; j++) {
        b(rail, 0.134, 7, 0.14, q * 9.9, 3.5, -j * 28);
        b(rail, 4.2, 0.11, 0.18, q * 7.9, 7, -j * 28);
        b(light, 2, 0.105, 0.45, q * 6.8, 6.9, -j * 28);
      }
      for (let j = 0; j < 10; j++) {
        const h = 9 + random(j + q * 32) * (rain ? 97 : sunset ? 24 : 62);
        b(
          tower,
          14,
          h + 9,
          13,
          q * (20 + random(j + q) * 14),
          h / 2 - 5,
          -j * 14,
        );
        if (!sunset)
          b(
            neon,
            0.1,
            h,
            0.15,
            q * (13 + random(j + q) * 14),
            h / 2,
            -j * 14 + 6.5,
          );
        if (sunset) {
          b(rail, 0.34, 9, 0.35, q * 12, 4, -j * 14);
          for (let k = 0; k < 7; k++) {
            const a = (k * 6.28) / 7,
              o = b(
                mat(0x132d32),
                0.72,
                0.25,
                3,
                q * 12 + Math.sin(a) * 1.3,
                8.4,
                -j * 14 + Math.cos(a) * 1.3,
              );
            o.rotation.order = "YXZ";
            o.rotation.y = a;
            o.rotation.x = 0.34;
          }
        }
      }
    }
    b(rail, 20, 0.34, 0.48, 0, 6, -72);
    b(light, 19, 0.079, 0.23, 0, 5.81, -71.85);
    for (const q of [-1, 1])
      b(
        label(
          q < 0
            ? ["C1   SHUTO", "110   HARBOR", "FDR   NORTH"][id]
            : ["TOKYO   ↑", "LOS ANGELES   ↑", "MANHATTAN   ↑"][id],
          "#09564c",
          "#ffffff",
        ),
        7,
        1.67,
        0.24,
        q * 4.22,
        6.91,
        -71.6,
      );
    batch(block);
    this.chunks = [
      block,
      block.clone(),
      block.clone(),
      block.clone(),
      block.clone(),
    ];
    g.add(...this.chunks);
    // Broken specular streaks supplement the local point lights at grazing angles.
    const streak = texture(64, 256, (c) => {
      for (let y = 0; y < 256; y++) {
        const a =
          Math.pow(Math.sin((Math.PI * y) / 256), 2) *
          (0.38 + 0.62 * random(y));
        const grad = c.createLinearGradient(0, 0, 64, 0);
        for (const stop of [0, 0.3, 0.5, 0.7, 1])
          grad.addColorStop(
            stop,
            "rgba(255,255,255," +
              a * Math.max(0, 1 - Math.abs(0.5 - stop) * 2) ** 3 +
              ")",
          );
        c.fillStyle = grad;
        c.fillRect(0, y, 64, 1);
      }
    });
    this.reflections = Array.from({ length: 19 }, (_, j) => {
      const m = led(
        j < 7 ? 0xff001b : sunset ? 0xff8738 : 0x739dff,
        rain ? 1.32 : 0.8,
      );
      Object.assign(m, {
        map: streak,
        emissiveMap: streak,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
      const o = mesh(
        g,
        new T.PlaneGeometry(j < 7 ? 2.5 : 4, j < 7 ? 7 : 18),
        m,
        0,
        0.022,
        0,
      );
      o.rotation.x = -Math.PI / 2;
      return o;
    });
    this.lamps = Array.from({ length: 6 }, (_, i) => {
      const o = new T.PointLight(
        sunset ? 0xff9041 : i % 2 ? 0x87afff : 0xcabfff,
        85,
        23,
      );
      g.add(o);
      return o;
    });
    if (rain) {
      const a = [];
      for (let j = 0; j < 1500; j++) {
        let x = random(j) * 32 - 16,
          y = random(j + 92) * 16,
          z = random(j + 84) * 80 - 68;
        a.push(x, y, z, x + 0.025, y - 0.34, z + 0.15);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(a, 3));
      geo.computeVertexNormals();
      this.rain = new T.LineSegments(
        geo,
        new T.LineBasicMaterial({
          color: 0xb7ddff,
          transparent: true,
          opacity: 0.34,
        }),
      );
      g.add(this.rain);
    }
  }
  update(d, t, cars, x, fire) {
    const nearby = cars.filter((a) => a.d > d).slice(0, 6);
    this.reflections.forEach((o, j) => {
      if (j < 6) {
        const a = nearby[j];
        o.visible = !!a;
        if (a) o.position.set(a.x, 0.021, d - a.d + a.l / 2 + 2.3);
      } else if (j === 6) {
        o.position.set(x, 0.023, 3.48);
        o.material.emissiveIntensity = fire ? 2 : 0.49;
      } else {
        const n = j - 7;
        o.position.set(
          n % 2 ? 6.8 : -6.8,
          0.02,
          (d % 28) - Math.floor(n / 2) * 28 + 6,
        );
      }
    });
    this.map.offset.y = -(d % 10) / 10;
    this.chunks.forEach((o, j) => (o.position.z = (d % 140) + 140 - j * 140));
    this.lamps.forEach((o, j) =>
      o.position.set(
        j % 2 ? 6.8 : -6.8,
        6.55,
        (d % 28) - Math.floor(j / 2) * 28,
      ),
    );
    if (this.rain) this.rain.position.set(0, -((t * 15) % 4), d % 9);
  }
  destroy() {
    dispose(this.group);
  }
}
