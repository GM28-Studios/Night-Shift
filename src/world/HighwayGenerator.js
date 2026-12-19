import { curve, curveMaterial } from "./Curve.js";
import { conditions, conditionKey, roadEffects } from "../Conditions.js";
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
export const routes = [
  "Shuto Expressway",
  "I-110 Harbor Freeway",
  "FDR Drive",
  "Autobahn A9",
  "Pacific Coast Highway",
];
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
  constructor(scene, id, graphics = {}, condition = "dry") {
    this.phase = { value: 0 };
    this.range =
      graphics.preset === "performance"
        ? 180
        : graphics.preset === "quality"
          ? 520
          : 385;
    const surface = conditions[conditionKey(condition)];
    const { rain, reflections, minimal } = roadEffects(condition, graphics);
    const suppressReflections = !reflections;
    const overcast = condition === "damp",
      wet = condition === "wet";
    const g = (this.group = new T.Group());
    scene.add(g);
    this.id = id;
    this.lampX = id === 3 ? 4.75 : id === 1 ? 8.8 : 6.8;
    const sunset = id === 1,
      waterfront = id === 2,
      accent = [0x7141ff, 0xff8036, 0x45cfff, 0x96bdff, 0xff785d][id];
    scene.background = new T.Color(
      [0x806fa4, 0xef937d, 0x66839c, 0x8c809d, 0x94bdc9][id],
    );
    if (overcast || wet)
      scene.background.lerp(new T.Color(wet ? 0x465978 : 0x8995ae), 0.75);
    scene.fog = new T.FogExp2(scene.background, surface.fog);
    this.scene = scene;
    this.base = scene.background.clone();
    if (this.range === 180) scene.fog.density = 0.01 + surface.fog * 0.5;
    else if (this.range === 520) scene.fog.density *= 0.7;
    this.dark = 0;
    this.midnight = new T.Color(0x060929);
    const sky = texture(8, 512, (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, wet ? "#070e20" : overcast ? "#273445" : "#02061b");
      grad.addColorStop(
        0.4,
        wet
          ? "#293950"
          : overcast
            ? "#566477"
            : ["#354377", "#9a4587", "#3f5373", "#513e6e", "#4d758b"][id],
      );
      grad.addColorStop(
        0.51,
        wet
          ? "#687e96"
          : overcast
            ? "#adb8c4"
            : ["#ac87af", "#ff995e", "#849bae", "#da9180", "#acd3db"][id],
      );
      c.fillStyle = grad;
      c.fillRect(0, 0, 8, 512);
    });
    this.sky = mesh(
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
    const road = mat(
      sunset ? 0xffe3cb : id === 3 ? 0x666777 : 0xbfc5da,
      0.34,
      wet ? 0.53 : 0.92,
      {
        map: asphalt,
        roughnessMap: asphalt,
      },
    );
    if (suppressReflections) {
      road.metalness = 0;
      road.roughnessMap = null;
      road.roughness = condition === "dry" ? 0.86 : 1;
      road.envMapIntensity = 0;
    }
    curveMaterial(road, this.phase);
    mesh(
      g,
      new T.PlaneGeometry(sunset ? 26 : id === 3 ? 16 : 21, 600, 1, 150),
      road,
      0,
      0,
      -240,
    ).rotation.x = -Math.PI / 2;
    const block = new T.Group(),
      rail = mat(0x667489),
      line = mat(0xb5c4df),
      sodium = led(0xff7d21),
      light = led(sunset ? 0xffb369 : 0xb9eaff),
      neon = led(accent);
    if (id < 3) {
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

      this.tower = tower;
    }
    const b = (m, w, h, d, x, y, z, ...rest) =>
      d > 12
        ? mesh(
            block,
            new T.BoxGeometry(w, h, d, 1, 1, Math.ceil(d / 5)),
            m,
            x,
            y,
            z,
          )
        : box(block, m, w, h, d, x, y, z, ...rest);
    for (let j = 0; j < 14; j++)
      for (let k = 0; k < (id === 3 ? 3 : 4); k++)
        b(
          line,
          0.124,
          0.012,
          id === 3 ? 6 : 4,
          (k - (id === 3 ? 1 : 1.5)) * 3.75,
          0.007,
          -j * 10,
        );
    for (const q of [-1, 1]) {
      const edge = id === 3 ? 7.95 : sunset ? 12 : 10;
      if (id === 0 || waterfront) b(rail, 0.52, 1, 140, q * edge, 0.39, -70);
      else {
        for (const y of [0.42, 0.8]) b(rail, 0.15, 0.16, 140, q * edge, y, -70);
        for (let j = 0; j < 28; j++)
          b(rail, 0.13, 1, 0.14, q * edge, 0.45, -5 * j);
      }
      if (id === 0 || id === 4)
        b(neon, 0.055, 0.044, 140, q * 9.694, 0.72, -70);
      b(line, 0.14, 0.012, 140, q * (edge - 0.57), 0.007, -70);
      for (let j = 0; j < 5; j++) {
        b(rail, 0.134, 7, 0.14, q * (edge - 0.1), 3.5, -j * 28);
        b(rail, 4.2, 0.11, 0.18, q * (edge - 2.1), 7, -j * 28);
        b(
          id === 0 && q < 0 ? sodium : light,
          2,
          0.105,
          0.45,
          q * (edge - 3.2),
          6.9,
          -j * 28,
        );
      }
      if (id >= 3 || (waterfront && q > 0)) continue;
      for (let j = 0; j < 10; j++) {
        const h = 9 + random(j + q * 32) * (waterfront ? 97 : sunset ? 24 : 62);
        b(
          this.tower,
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
            ? [
                "C1   SHUTO",
                "110   HARBOR",
                "FDR   NORTH",
                "A9   FREI",
                "CA   1",
              ][id]
            : [
                "TOKYO   ↑",
                "LOS ANGELES   ↑",
                "MANHATTAN   ↑",
                "WALD   ↑",
                "BAY BRIDGE ↑",
              ][id],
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
    this.fixture = light;
    this.beacon = id === 3 ? led(0xff0420) : null;
    const steel = mat(0x29354e),
      rust = mat(0xac442d),
      pine = mat(0x122e28),
      rock = mat(0x514f60);
    const beam = (m, x, y, z, X, Y, Z, r = 0.13) => {
      const dir = new T.Vector3(X - x, Y - y, Z - z);
      const part = b(
        m,
        r,
        r,
        dir.length(),
        (x + X) / 2,
        (y + Y) / 2,
        (z + Z) / 2,
      );
      part.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        dir.normalize(),
      );
    };
    const puddle = mat(0x27394a, 0.78, 0.05);
    if (!id) {
      for (const q of [-1, 1])
        for (let j = 0; j < 4; j++) {
          b(
            steel,
            0.14,
            0.86,
            140,
            q * (10 - j * j * 0.088),
            1.32 + j * 0.78,
            -70,
          ).rotation.z = q * j * 0.17;
          b(
            rail,
            0.16,
            0.06,
            140,
            q * (9.9 - j * j * 0.088),
            1.6 + j * 0.78,
            -70,
          );
        }
      for (const z of [-7, -72, -113]) {
        for (const y of [5.7, 7]) b(steel, 20, 0.16, 0.18, 0, y, z);
        for (let k = -10; k < 10; k += 2) beam(rail, k, 5.7, z, k + 2, 7, z);
      }
    } else if (sunset) {
      const deck = b(rail, 80, 1.2, 10, 0, 9, -42);
      deck.rotation.y = 0.46;
      for (const q of [-1, 1]) b(rail, 2, 10, 3, q * 14, 4, -42 - q * 7);
      b(sodium, 0.17, 0.025, 140, -10, 0.025, -70);
    } else if (waterfront) {
      for (const y of [4, 9]) b(steel, 6, 0.55, 140, -13, y, -70);
      for (let j = 0; j < 14; j++) {
        const z = -10 * j;
        b(steel, 0.49, 10, 0.63, -10.7, 4, z);
        beam(rail, -10.6, 4, z, -10.6, 9, z - 10, 0.29);
        b(light, 0.22, 0.15, 2, -10.3, 4, z);
      }
    }
    if (wet && reflections) {
      for (let j = 0; j < 14; j++) {
        const z = -j * 10;
        mesh(
          block,
          new T.CircleGeometry(1, 14),
          puddle,
          random(j) * 16 - 8,
          0.016,
          z,
        ).rotation.x = -Math.PI / 2;
      }
    }
    if (id === 3) {
      for (const q of [-1, 1]) {
        for (let j = 0; j < 74; j++) {
          const h = 3 + random(j * 17 + q) * 10;
          mesh(
            block,
            new T.ConeGeometry(h * 0.29, h, 7),
            pine,
            q * (10 + random(j) * 12),
            h * 0.46,
            -j * 1.9,
          );
        }
        for (let j = 0; j < 5; j++)
          mesh(block, new T.ConeGeometry(38, 33, 9), rock, q * 59, 3, -j * 31);
        const x = q * 33,
          z = q < 0 ? -43 : -119;
        b(rail, 0.65, 32, 0.65, x, 16, z);
        for (let j = 0; j < 3; j++)
          beam(
            rail,
            x,
            32,
            z,
            x + 10 * Math.sin(j * 2.094),
            32 + 10 * Math.cos(j * 2.094),
            z,
            0.54,
          );
        b(this.beacon, 0.8, 0.6, 0.8, x, 32, z + 0.5);
      }
    } else if (id === 4) {
      for (let j = 0; j < 13; j++)
        mesh(
          block,
          new T.DodecahedronGeometry(8 + random(j) * 4),
          rock,
          -21,
          3,
          -j * 12,
        );
      for (let j = 0; j < 14; j++) b(steel, 20, 0.025, 0.13, 0, 0.018, -j * 10);
    }
    if (waterfront || id === 4) {
      b(mat(0x255978, 0.65, 0.14), 230, 0.3, 140, 126, -3, -70);
      for (let j = 0; j < 40; j++)
        b(
          neon,
          random(j) * 3,
          0.055,
          0.17,
          14 + random(j + 9) * 50,
          -2.81,
          -j * 3.5,
        );
      const center = waterfront ? 58 : 0;
      for (const q of [-1, 1]) {
        const x = center + q * 11;
        b(rust, 1.6, 39, 2, x, 15, -70);
        for (let j = 0; j < 35; j++) {
          const z = -j * 4,
            y = 8 + 25 * (1 - Math.abs(z + 70) / 70) ** 2;
          const next = 8 + 25 * (1 - Math.abs(z + 66) / 70) ** 2;
          beam(rust, x, y, z, x, next, z - 4, 0.38);
          b(sodium, 0.082, y, 0.082, x, y / 2, z);
        }
      }
      for (const y of [12, 26, 33]) b(rust, 23, 1.4, 1.4, center, y, -70);
      if (waterfront) b(steel, 24, 1, 140, center, 1, -70);
    }
    batch(block);
    for (const o of block.children) {
      curveMaterial(o.material, this.phase);
      o.frustumCulled = false;
    }
    const exit = (this.exit = new T.Group());
    g.add(exit);
    const amber = led(0xff7800, 2),
      red = led(0xff2512),
      cement = mat(0x9799a4),
      edge = id === 3 ? 8 : sunset ? 12 : 10;
    for (let j = 0; j < 18; j++) {
      const x = edge + 3 + j * 0.9,
        z = -j * 4;
      box(exit, steel, 7, 0.32, 4.3, x, -0.15, z).rotation.y = -0.22;
      box(exit, cement, 0.42, 0.95, 4.3, x + 3, 0.4, z).rotation.y = -0.22;
      if (j < 6) {
        box(exit, cement, 0.74, 0.4, 3.8, edge + 0.6, 0.19, z);
        box(exit, cement, 0.44, 0.88, 3.8, edge + 0.6, 0.51, z);
        box(exit, j % 2 ? amber : red, 0.17, 0.81, 2.2, edge + 0.32, 0.65, z);
      }
    }
    for (let j = 0; j < 5; j++) {
      const x = edge + 0.8 + j * 1.15;
      mesh(
        exit,
        new T.CylinderGeometry(0.54, 0.48, 1.15, 12),
        j % 2 ? red : amber,
        x,
        0.58,
        -4,
      );
      box(exit, cement, 1.12, 1.32, 0.16, x, 1.94, -4);
      for (const q of [-1, 1])
        box(
          exit,
          amber,
          0.79,
          0.19,
          0.09,
          x,
          1.94 + q * 0.224,
          -3.86,
        ).rotation.z = q * 0.67;
    }
    box(exit, steel, 0.24, 6, 0.24, edge + 5, 3, -6);
    box(
      exit,
      label("EXIT CLOSED", "#19150b", "#ffb32a"),
      7,
      1.48,
      0.23,
      edge + 1.65,
      5.45,
      -6,
    );
    batch(exit);
    for (const part of exit.children) curveMaterial(part.material, this.phase);
    this.chunks = [
      block,
      block.clone(),
      block.clone(),
      block.clone(),
      block.clone(),
      block.clone(),
    ];
    g.add(...this.chunks);
    // Broken specular streaks supplement the local point lights at grazing angles.
    const streak = suppressReflections
      ? null
      : texture(64, 256, (c) => {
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
    this.reflections = Array.from(
      { length: suppressReflections ? 0 : minimal ? 7 : 19 },
      (_, j) => {
        const m = led(
          j < 7 ? 0xff001b : sunset ? 0xff8738 : 0x739dff,
          wet ? 1.32 : 0.42,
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
      },
    );
    this.lamps = Array.from({ length: 6 }, (_, i) => {
      const o = new T.PointLight(
        sunset || (!id && i % 2 === 0) ? 0xff9041 : i % 2 ? 0x87afff : 0xcabfff,
        85,
        23,
      );
      g.add(o);
      return o;
    });
    for (const o of this.reflections) curveMaterial(o.material, this.phase);
    if (rain) {
      const a = [];
      for (
        let j = 0;
        j < (minimal ? 380 : graphics.preset === "quality" ? 2800 : 1500);
        j++
      ) {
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
  night(active, dt) {
    this.dark += ((active ? 1 : 0) - this.dark) * (1 - Math.exp(-dt * 3));
    this.scene.fog.color.copy(this.base).lerp(this.midnight, this.dark);
    this.sky.material.emissive.setRGB(
      1 - 0.97 * this.dark,
      1 - 0.95 * this.dark,
      1 - 0.78 * this.dark,
    );
    this.fixture.emissiveIntensity = 4 + this.dark * 4;
    for (const lamp of this.lamps) lamp.intensity = 85 + this.dark * 32;
  }
  pose(distance, remote) {
    const z = distance - remote.d;
    return { ...curve(distance, z, remote.x), z };
  }
  update(d, t, cars, x, fire) {
    if (this.beacon) this.beacon.emissiveIntensity = t % 1.4 < 0.34 ? 12 : 0.2;
    this.phase.value = d / 110;
    this.exit.position.z = ((d + 220) % 440) - 360;
    this.exit.visible =
      this.exit.position.z > -this.range && this.exit.position.z < 115;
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
          n % 2 ? this.lampX : -this.lampX,
          0.02,
          (d % 28) - Math.floor(n / 2) * 28 + 6,
        );
      }
    });
    this.map.offset.y = -(d % 10) / 10;
    this.chunks.forEach((o, j) => {
      o.position.z = (d % 140) + 140 - j * 140;
      o.visible = o.position.z >= -this.range && o.position.z < 175;
    });
    this.lamps.forEach((o, j) =>
      o.position.set(
        j % 2 ? this.lampX : -this.lampX,
        6.55,
        (d % 28) - Math.floor(j / 2) * 28,
      ),
    );
    for (const lamp of this.lamps) {
      const p = lamp.position;
      const a = curve(d, p.z, p.x);
      p.x = a.x;
      p.y += a.y;
    }
    if (this.rain) this.rain.position.set(0, -((t * 15) % 4), d % 9);
  }
  destroy() {
    dispose(this.group);
  }
}
