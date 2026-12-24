import { vinyl } from "./Vinyl.js";
import { evoDetails } from "./Evo.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const visors = [
  ["Iridescent Oil-Slick", 0x75aaff],
  ["Midnight Blackout", 0x101424],
  ["24K Gold Mirror", 0xffbf39],
  ["Neon Cyan", 0x14faff],
  ["Clear OEM", 0xffffff],
  ["Light Smoke", 0x8993a8],
  ["Ruby Crimson Chrome", 0xf21947],
  ["Ice Blue Iridium", 0x83cfff],
  ["Emerald Green Mirror", 0x04ef91],
  ["Sunset Rose Gold", 0xff926b],
  ["Electric Violet", 0xa938ff],
  ["Cyber Yellow", 0xf2ff00],
];
export const mat = (color, metalness = 0.25, roughness = 0.38, extra = {}) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: T.DoubleSide,
    ...extra,
  });
export const led = (color, intensity = 4) =>
  mat(color, 0, 0.4, { emissive: color, emissiveIntensity: intensity });
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  g.computeVertexNormals();
  const o = new T.Mesh(g, m);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
export const box = (p, m, w, h, d, x, y, z, r = 0) =>
  mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
export function dispose(p) {
  const resources = new Set();
  p.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry) resources.add(o.geometry);
    for (const m of [o.material].flat().filter(Boolean)) {
      resources.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
    }
  });
  for (const r of resources) r.dispose();
  p.removeFromParent();
  p.clear();
}
// Batch rigid parts locally so shared lights and wheel transforms remain independent.
export function batch(p) {
  const groups = new Map();
  for (const o of [...p.children])
    if (o.isMesh && !o.material.transparent) {
      o.updateMatrix();
      let g = o.geometry;
      if (g.index) {
        g = g.toNonIndexed();
        o.geometry.dispose();
      }
      g.applyMatrix4(o.matrix);
      if (!groups.has(o.material)) groups.set(o.material, []);
      groups.get(o.material).push(g);
      p.remove(o);
    }
  groups.forEach((gs, m) => {
    mesh(p, mergeGeometries(gs), m);
    gs.forEach((g) => g.dispose());
  });
}
export function label(text, bg, fg, w = 512, h = 128) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const a = c.getContext("2d");
  a.fillStyle = bg;
  a.fillRect(0, 0, w, h);
  a.fillStyle = fg;
  a.font = "900 " + h * 0.76 + "px Arial";
  a.textAlign = "center";
  a.textBaseline = "middle";
  a.fillText(text, w / 2, h * 0.54, w * 0.92);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return mat(0xffffff, 0, 0.45, {
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
  });
}
function shell(p, m, rows) {
  const v = [],
    ix = [];
  rows.forEach(([z, w, b, t, k], j) => {
    const a = j * 8;
    const bevel = Math.min(0.09, (t - b) * 0.32);
    for (const [x, y] of [
      [-0.94, b],
      [-1, b + bevel],
      [-0.99, t - bevel],
      [-k, t],
      [k, t],
      [0.99, t - bevel],
      [1, b + bevel],
      [0.94, b],
    ])
      v.push(x * w, y, z);
    if (j)
      for (let i = 0; i < 8; i++) {
        const n = a + ((i + 1) % 8),
          u = a + i;
        ix.push(u - 8, u, n, n, n - 8, u - 8);
      }
    if (!j || j === rows.length - 1)
      for (let i = 1; i < 7; i++)
        ix.push(...(j ? [a, a + i + 1, a + i] : [a, a + i, a + i + 1]));
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2),
  );
  g.setIndex(ix);
  mesh(p, g, m);
}
export function build(s, t) {
  const butterflies = [];
  const exposed = t.blower && t.swap === 4;
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const i = s.i,
    bmw = i === 0,
    r35 = i === 1,
    wagon = i === 5,
    supra = i === 6,
    z06 = i === 7,
    evo = i === 9,
    lam = i === 2 || z06 || evo,
    rs = i === 3,
    mus = i === 4;
  const w = s.width / 2,
    l = s.length / 2,
    h = s.height,
    ax = l * 0.601;
  const paint = new T.MeshPhysicalMaterial({
    color: t.color,
    metalness: [0.54, 0.25, 0.62, 0.94][t.finish],
    roughness: [0.22, 0.72, 0.24, 0.1][t.finish],
    clearcoat: t.finish === 1 ? 0 : 1,
    iridescence: t.finish === 2 ? 1 : 0,
    side: T.DoubleSide,
  });
  const dark = mat(0x101622, 0.48),
    carbon = mat(0x20232b, 0.58),
    rubber = mat(0x0b0c10, 0, 0.85),
    silver = mat(0xa3b4c6, 0.84, 0.24),
    red = led(0xff0321),
    white = led(t.beam || 0xbceaff),
    cal = mat(t.caliper);
  const glass = mat(0x16263a, 0.4, 0.13, {
    transparent: true,
    opacity: 1 - t.tint * 0.008,
    depthWrite: false,
  });
  const B = (...a) => box(body, ...a);
  const ring = (p, m, r, tube, x, y, z) =>
    mesh(p, new T.TorusGeometry(r, tube, 8, 40), m, x, y, z);
  const bar = (p, m, a, b, r) => {
    const A = new T.Vector3(...a),
      D = new T.Vector3(...b).sub(A);
    const o = mesh(
      p,
      new T.CylinderGeometry(r, r, D.length(), 8),
      m,
      ...A.addScaledVector(D, 0.5).toArray(),
    );
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize());
    return o;
  };
  body.position.y = t.ride * 0.001 - 0.04;
  const nose = s.detail === "fd" ? 0.6 : mus ? 0.82 : lam ? 0.55 : 0.69,
    belt = s.detail === "fd" ? 0.76 : lam ? 0.73 : mus ? 0.94 : 0.86;
  shell(body, paint, [
    [-l, w * (s.detail === "fd" ? 0.72 : 0.86), 0.19, nose, 0.85],
    ...(evo ? [[-l + 0.11, w * 0.944, 0.175, 0.564, 0.78]] : []),
    [
      -l + 0.24,
      w * (s.detail === "fd" ? 0.92 : 0.99),
      0.15,
      nose + 0.065,
      0.78,
    ],
    ...(s.detail === "fd" ? [[-l + 0.52, w, 0.15, 0.748, 0.74]] : []),
    [-ax, w, 0.15, belt, 0.78],
    ...(evo ? [[-1.09, w * 0.985, 0.15, 0.756, 0.81]] : []),
    [-0.8, w * 0.97, 0.16, belt + 0.018, 0.82],
    ...(evo ? [[0.18, w * 0.944, 0.155, 0.721, 0.84]] : []),
    [0.5, w * 0.975, 0.16, belt + 0.02, 0.82],
    [ax, w, 0.15, belt + 0.065, 0.84],
    ...(s.detail === "fd"
      ? [[l - 0.42, w * 0.994, 0.165, belt + 0.06, 0.87]]
      : []),
    [l - 0.19, s.detail === "fd" ? w * 0.963 : w, 0.16, belt + 0.04, 0.92],
    [l, w * 0.94, 0.21, belt, 0.9],
  ]);
  const base = -l * (lam ? 0.54 : 0.41),
    top = s.detail === "black" ? 0.01 : lam ? -0.36 : -0.29,
    end =
      s.detail === "fd"
        ? 0.36
        : evo
          ? 0.56
          : wagon
            ? 1.72
            : supra
              ? 0.44
              : rs
                ? 0.38
                : 0.68,
    back = l * (wagon ? 0.92 : mus ? 0.64 : 0.74);
  // Glazing follows the roof pillars all the way to the belt line.
  function pane(points) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    mesh(body, g, glass);
  }
  for (const q of [-1, 1]) {
    const x = q * w;
    pane([
      [x * 0.89, belt, base],
      [x * 0.724, h - 0.03, top],
      [x * 0.72, h - 0.04, end],
      [x * 0.89, belt + 0.045, back],
    ]);
  }
  pane([
    [-w * 0.89, belt, base],
    [w * 0.89, belt, base],
    [w * 0.724, h - 0.03, top],
    [-w * 0.724, h - 0.03, top],
  ]);
  if (!evo)
    pane([
      [-w * 0.89, belt + 0.045, back],
      [w * 0.89, belt + 0.045, back],
      [w * 0.72, h - 0.04, end],
      [-w * 0.72, h - 0.04, end],
    ]);
  if (evo) {
    shell(
      body,
      paint,
      Array.from({ length: 10 }, (_, j) => {
        const f = j / 9;
        return [
          top - 0.045 + (end - top + 0.09) * f,
          w * (0.72 + 0.023 * Math.sin(f * Math.PI) - 0.03 * f),
          h - 0.055,
          h - 0.011 + 0.011 * Math.sin(f * Math.PI),
          0.86,
        ];
      }),
    );
  } else
    B(
      paint,
      w * 1.48,
      0.068,
      end - top + 0.14,
      0,
      h - 0.025,
      (top + end) / 2,
      0.033,
    );
  const hoodMat = t.hood ? carbon : paint;
  if (exposed) {
    const chrome = mat(0xccdeee, 0.94, 0.14);
    const y = belt + 0.22,
      z = -(ax + 0.76) / 2;
    for (const q of [-1, 1]) {
      const span = w * 0.69 - 0.32;
      B(
        hoodMat,
        span,
        0.048,
        ax - 0.76,
        q * (0.32 + span / 2),
        belt + 0.014,
        z,
        0.018,
      );
      for (let j = 0; j < 4; j++)
        bar(
          body,
          chrome,
          [q * 0.18, y - 0.04, z - 0.2 + j * 0.13],
          [q * 0.37, belt + 0.03, z - 0.14 + j * 0.13],
          0.033,
        );
    }
    B(dark, 0.64, 0.05, ax - 0.76, 0, belt + 0.016, z);
    B(chrome, 0.46, 0.25, 0.48, 0, y - 0.08, z, 0.043);
    B(chrome, 0.66, 0.22, 0.5, 0, y + 0.11, z, 0.069);
    for (const x of [-0.202, 0, 0.202]) {
      ring(body, chrome, 0.086, 0.014, x, y + 0.11, z - 0.253);
      B(dark, 0.17, 0.17, 0.018, x, y + 0.11, z - 0.254, 0.08);
      butterflies.push(
        mesh(
          root,
          new T.CircleGeometry(0.077, 24),
          mat(0xe73b31, 0.64, 0.21),
          x,
          y + 0.11 + body.position.y,
          z - 0.269,
        ),
      );
    }
  } else
    B(
      hoodMat,
      w * 1.38,
      0.048,
      ax - 0.76,
      0,
      belt + 0.014,
      -(ax + 0.76) / 2,
      0.022,
    ).rotation.x = -0.025;
  for (const q of [-1, 1]) {
    const inner = q * w * 0.68,
      outer = q * w * 0.79;
    const points = [
      inner,
      belt + 0.037,
      -ax + 0.12,
      outer,
      nose + 0.052,
      -l + 0.19,
      -outer,
      nose + 0.052,
      -l + 0.19,
      -inner,
      belt + 0.037,
      -ax + 0.12,
    ];
    if (q === 1) {
      const geom = new T.BufferGeometry();
      geom.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      geom.setAttribute(
        "uv",
        new T.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 1, 0], 2),
      );
      geom.setIndex([0, 1, 2, 0, 2, 3]);
      mesh(body, geom, hoodMat);
    }
    bar(
      body,
      hoodMat,
      [inner * 0.63, belt + 0.035, -ax + 0.184],
      [outer * 0.71, nose + 0.064, -l + 0.223],
      0.014,
    );
  }
  B(dark, w * 1.8, 0.22, 0.08, 0, 0.367, -l);
  B(dark, w * 1.79, 0.245, 0.09, 0, belt - 0.168, l);
  B(carbon, 1.65, 0.18, 0.18, 0, 0.285, l - 0.01, 0.05);
  if (!evo)
    for (let a = -3; a <= 3; a++)
      B(dark, 0.026, 0.14, 0.29, a * 0.19, 0.205, l - 0.04);
  if (t.split) B(carbon, w * 2.05, 0.052, 0.44, 0, 0.148, -l + 0.09, 0.025);
  const titanium = t.exhaust === 1 ? mat(0x758dea, 0.92, 0.16) : null;
  const wheels = [],
    pipes = [];
  const activeWing = evo
    ? evoDetails({
        body,
        t,
        l,
        w,
        paint,
        carbon,
        dark,
        white,
        red,
        silver,
        mat,
        mesh,
        box,
        bar,
        ring,
        batch,
        pipes,
      })
    : null;
  for (const q of [-1, 1]) {
    const x = q * w;
    bar(
      body,
      paint,
      [x * 0.89, belt + 0.044, base],
      [x * 0.724, h - 0.03, top],
      0.038,
    );
    bar(
      body,
      paint,
      [x * 0.72, h - 0.04, end],
      [x * 0.89, belt + 0.08, back],
      0.084,
    );
    bar(body, dark, [x * 0.96, belt, 0.39], [x * 0.74, h - 0.045, 0.39], 0.046);
    B(carbon, 0.08, 0.105, l * 1.23, x * 0.985, 0.18, 0, 0.024);
    B(silver, 0.036, 0.036, 0.2, x * 0.982, belt - 0.097, 0.38, 0.016);
    // Rocker crease, door seam and inset side intake.
    bar(
      body,
      paint,
      [x * 0.993, belt - 0.11, -ax],
      [x * 0.993, belt - 0.081, ax],
      0.018,
    );
    bar(
      body,
      carbon,
      [x * 0.974, belt - 0.091, 0.62],
      [x * 0.964, 0.246, 0.51],
      0.006,
    );
    if (!evo) {
      if (lam || rs)
        B(dark, 0.042, 0.22, 0.39, x * 0.976, 0.46, 0.799, 0.019).rotation.x =
          -0.32;
      B(dark, 0.17, 0.044, 0.075, x, belt + 0.086, -0.57);
      B(paint, 0.22, 0.106, 0.165, x * 1.112, belt + 0.125, -0.57, 0.048);
      B(silver, 0.16, 0.071, 0.012, x * 1.12, belt + 0.122, -0.487);
      B(dark, 0.44, 0.175, 0.09, x * 0.68, nose - 0.122, -l + 0.005, 0.04);
      if (bmw) {
        B(dark, 0.32, 0.53, 0.103, q * 0.174, 0.437, -l - 0.015, 0.05);
        for (let j = 0; j < 5; j++)
          B(
            carbon,
            0.25,
            0.014,
            0.02,
            q * 0.174,
            0.257 + j * 0.084,
            -l - 0.071,
          );
      } else if (s.detail !== "fd")
        B(dark, r35 ? 1.03 : 0.82, 0.26, 0.08, 0, 0.44, -l - 0.016);
      if (details[s.detail])
        details[s.detail]({
          B,
          ring,
          body,
          q,
          x,
          w,
          l,
          belt,
          nose,
          paint,
          dark,
          carbon,
          silver,
          white,
          red,
          t,
          exposed,
        });
      else if (wagon) {
        B(silver, 0.045, 0.055, 1.95, x * 0.65, h + 0.045, 0.76, 0.02);
        B(paint, 0.16, 0.26, 0.17, x * 0.83, belt + 0.145, 1.29, 0.055);
        B(red, 0.71, 0.025, 0.036, x * 0.42, belt - 0.15, l + 0.065);
        for (let j = 0; j < 6; j++)
          B(
            white,
            0.045,
            0.079,
            0.03,
            x * (0.51 + j * 0.062),
            nose - 0.116,
            -l - 0.058,
          ).rotation.z = q * 0.32;
      } else if (supra) {
        mesh(
          body,
          new T.SphereGeometry(1, 24, 14),
          paint,
          x * 0.345,
          h - 0.043,
          0.08,
        ).scale.set(0.354, 0.094, 0.45);
        B(
          paint,
          1.01,
          0.095,
          0.17,
          x * 0.45,
          belt + 0.085,
          l - 0.1,
          0.044,
        ).rotation.x = -0.31;
        for (let j = 0; j < 3; j++)
          ring(
            body,
            white,
            0.043,
            0.012,
            x * (0.54 + j * 0.131),
            nose - 0.12,
            -l - 0.06,
          );
        ring(
          body,
          red,
          0.07,
          0.017,
          x * 0.62,
          belt - 0.146,
          l + 0.077,
        ).scale.x = 1.85;
      } else if (z06) {
        for (const dir of [-1, 1]) {
          B(
            carbon,
            0.086,
            0.086,
            0.68,
            x * 0.99,
            0.48 + dir * 0.13,
            0.75,
            0.034,
          ).rotation.x = dir * 0.44;
          B(
            white,
            0.34,
            0.03,
            0.036,
            x * 0.68,
            nose - 0.096,
            -l - 0.055,
          ).rotation.z = dir * q * 0.29;
          B(
            red,
            0.036,
            0.15,
            0.033,
            x * (dir === 1 ? 0.49 : 0.8),
            belt - 0.15,
            l + 0.085,
          ).rotation.z = q * 0.5;
        }
      } else if (rs || mus) {
        for (let j = 0; j < (mus ? 2 : 1); j++) {
          const cx = x * (0.79 - j * 0.24);
          ring(
            body,
            white,
            rs ? 0.132 : 0.085,
            0.016,
            cx,
            nose - 0.062,
            -l - 0.05,
          ).scale.y = rs ? 1.23 : 1;
        }
      } else {
        B(
          white,
          0.372,
          0.029,
          0.03,
          x * 0.68,
          nose - 0.11,
          -l - 0.054,
        ).rotation.z = q * 0.14;
        for (let j = 0; j < 2; j++)
          B(
            white,
            0.025,
            0.098,
            0.026,
            x * (0.59 + j * 0.16),
            nose - 0.112,
            -l - 0.056,
          ).rotation.z = q * (lam ? 0.85 : 0.34);
      }
      if (t.split)
        for (let j = 0; j < 2; j++)
          B(
            carbon,
            0.21,
            0.026,
            0.26,
            x * 0.935,
            0.27 + j * 0.083,
            -l + 0.135,
          ).rotation.x = -0.2;
      if (rs || mus)
        for (let j = 0; j < (rs ? 6 : 1); j++)
          B(
            dark,
            rs ? 0.19 : 0.32,
            0.047,
            rs ? 0.033 : 0.35,
            x * (rs ? 0.755 : 0.31),
            belt + 0.028,
            -ax + 0.08 + j * 0.061,
            0.014,
          );
      if (r35)
        for (let j = 0; j < 2; j++)
          ring(
            body,
            red,
            0.094 - j * 0.02,
            0.023,
            x * (0.745 - j * 0.265),
            belt - 0.159,
            l + 0.063,
          );
      else if (!s.detail) {
        B(
          red,
          rs || mus ? 0.84 : 0.57,
          0.038,
          0.035,
          x * (rs || mus ? 0.44 : 0.6),
          belt - 0.109,
          l + 0.064,
        ).rotation.z = q * (rs || mus ? 0 : 0.084);
        if (!rs)
          B(
            red,
            0.31,
            0.028,
            0.035,
            x * 0.701,
            belt - 0.184,
            l + 0.066,
          ).rotation.z = q * (lam ? -0.38 : 0.05);
      }
    }
    if (t.exhaust) {
      const blast = t.exhaust === 4;
      for (let j = 0; j < (t.exhaust === 1 ? 2 : 1); j++) {
        const px = q * (t.exhaust === 3 ? 0.103 : 0.54 + j * 0.18),
          py = 0.275;
        const end = l + (blast ? 0.265 : 0.119);
        const pipe = mesh(
          body,
          new T.CylinderGeometry(0.082, 0.082, end - l + 0.05, 24, 1, true),
          titanium || silver,
          px,
          py,
          (end + l - 0.05) / 2,
        );
        pipe.rotation.x = Math.PI / 2;
        const lip = ring(body, titanium || silver, 0.08, 0.012, px, py, end);
        const hole = mesh(
          body,
          new T.CircleGeometry(0.077, 24),
          dark,
          px,
          py,
          end - 0.014,
        );
        if (t.exhaust === 2)
          for (const part of [pipe, lip, hole]) part.scale.x = 1.74;
        pipes.push([px, py, end]);
      }
    } else if (!evo)
      for (let j = 0; j < (z06 ? 2 : wagon || lam || rs ? 1 : 2); j++) {
        const px =
            q *
            (z06
              ? 0.088 + 0.173 * j
              : wagon
                ? 0.68
                : lam || rs
                  ? 0.125
                  : 0.56 + j * 0.17),
          py = lam ? 0.55 : 0.27;
        ring(body, silver, 0.073, 0.012, px, py, l + 0.105).scale.x = wagon
          ? 1.8
          : 1;
        B(dark, 0.123, 0.112, 0.045, px, py, l + 0.066, 0.044);
        pipes.push([px, py, l + 0.13]);
      }
    if (!evo && t.wing === 1) {
      bar(
        body,
        carbon,
        [q * 0.56, belt, l - 0.45],
        [q * 0.56, belt + 0.37, l - 0.33],
        0.035,
      );
      bar(
        body,
        carbon,
        [q * 0.56, belt + 0.37, l - 0.33],
        [q * 0.56, belt + 0.355, l - 0.114],
        0.032,
      );
      B(carbon, 0.026, 0.17, 0.36, x, belt + 0.295, l - 0.135, 0.012);
    }
    for (const z of [-ax, ax]) {
      const wheel = new T.Group();
      root.add(wheel);
      wheels.push(wheel);
      const cam = (q * t.camber * Math.PI) / 180;
      wheel.position.set(
        x * 0.911,
        0.338 * Math.cos(cam) + 0.123 * Math.abs(Math.sin(cam)),
        z,
      );
      wheel.rotation.z = cam;
      const disk = (m, r, d, offset) =>
        (mesh(
          wheel,
          new T.CylinderGeometry(r, r, d, 48),
          m,
          q * offset,
          0,
          0,
        ).rotation.z = Math.PI / 2);
      disk(rubber, 0.338, 0.246, 0);
      disk(dark, 0.268, 0.255, 0);
      const stage = t.brakes || 0;
      disk(silver, 0.19 + 0.008 * stage, 0.012, 0.134);
      disk(dark, 0.153, 0.01, 0.143);
      ring(
        wheel,
        silver,
        0.252,
        t.rim === 1 ? 0.024 : 0.011,
        q * 0.149,
        0,
        0,
      ).rotation.y = Math.PI / 2;
      box(
        root,
        cal,
        0.047,
        0.169 + 0.009 * stage,
        0.08,
        x * 0.911 + q * 0.15,
        0.354,
        z + 0.152,
        0.018,
      );
      for (let j = 0; j < Math.ceil(stage / 2); j++) {
        const piston = mesh(
          root,
          new T.CylinderGeometry(0.023, 0.023, 0.018, 12),
          cal,
          x * 0.911 + q * 0.174,
          0.354 + (j - (Math.ceil(stage / 2) - 1) / 2) * 0.055,
          z + 0.152,
        );
        piston.rotation.z = Math.PI / 2;
      }
      const count = [5, 16, 10][t.rim];
      for (let j = 0; j < count; j++) {
        const a = (j * Math.PI * 2) / count;
        box(
          wheel,
          t.rim === 2 ? carbon : silver,
          0.036,
          0.24,
          t.rim === 0 ? 0.055 : 0.019,
          q * 0.18,
          0.127 * Math.cos(a),
          0.127 * Math.sin(a),
        ).rotation.x = a + (t.rim === 1 ? 0.32 : 0);
      }
      disk(carbon, 0.059, 0.042, 0.192);
      batch(wheel);
      mesh(
        body,
        new T.TorusGeometry(0.37, 0.044, 9, 40, Math.PI),
        paint,
        x * 0.983,
        0.35,
        z,
      ).rotation.y = Math.PI / 2;
    }
  }
  if (!evo)
    B(
      t.wing === 1 ? carbon : paint,
      w * (t.wing === 1 ? 2 : 1.77),
      0.055,
      t.wing === 1 ? 0.29 : 0.14,
      0,
      belt + (t.wing === 1 ? 0.31 : 0.067),
      l - 0.115,
      0.023,
    );
  B(
    label(t.plate, "#eff4ff", "#0a1020"),
    0.507,
    0.132,
    0.012,
    0,
    lam ? 0.383 : 0.471,
    l + 0.068,
  );
  const angle = Math.atan2(h - belt - 0.03, top - base);
  if (!t.cleanGlass && t.banner) {
    const banner = mesh(
      body,
      new T.PlaneGeometry(1.36, 0.143),
      label(t.banner, "#010205", "#ffffff", 1024, 100),
      0,
      h - 0.03 - 0.144 * Math.sin(angle) + 0.012,
      top - 0.144 * Math.cos(angle) - 0.012,
    );
    banner.material.metalness = 0;
    banner.material.roughness = 1;
    banner.material.emissiveIntensity = 1;
    banner.rotation.order = "YXZ";
    banner.rotation.y = Math.PI;
    banner.rotation.x = -Math.PI / 2 + angle;
  }
  const cabin = new T.Group();
  root.add(cabin);
  box(cabin, dark, 1.58, 0.19, 0.42, 0, belt + 0.012, -0.55, 0.065);
  ring(cabin, rubber, 0.169, 0.026, -0.36, belt + 0.003, -0.28);
  box(cabin, carbon, 0.335, 0.056, 0.052, -0.36, belt, -0.28, 0.02);

  for (const q of [-1, 1]) B(dark, 0.4, 0.45, 0.16, q * 0.39, belt, 0.4, 0.075);
  // Dashboard is retained when the exterior is culled for the driver's view.
  const screen = label("", "#080e18", "#ffffff", 512, 144);
  box(cabin, dark, 0.546, 0.194, 0.12, -0.36, belt + 0.152, -0.41, 0.029);
  box(cabin, screen, 0.51, 0.144, 0.016, -0.36, belt + 0.169, -0.342);
  const wheel = cabin.children[1],
    spoke = cabin.children[2];
  const center = new T.Group();
  cabin.add(center);
  center.position.copy(wheel.position);
  center.attach(wheel);
  center.attach(spoke);
  center.position.y -= 0.075;
  box(center, rubber, 0.143, 0.104, 0.07, 0, 0, 0, 0.03);
  box(center, silver, 0.044, 0.149, 0.027, 0, -0.089, 0, 0.01);
  box(center, led(0xffcf46, 1), 0.019, 0.044, 0.021, 0, 0.168, 0.015);
  for (const q of [-1, 1]) {
    const pillar = bar(
      cabin,
      carbon,
      [q * 0.85, belt, -0.88],
      [q * 0.59, h - 0.08, -0.18],
      0.05,
    );
    pillar.visible = false;
    pillar.name = "pillar";
    box(cabin, dark, 0.12, 0.51, 1.2, q * 0.815, belt - 0.21, -0.16, 0.035);
    box(
      cabin,
      led(t.color, 1.45),
      0.024,
      0.009,
      1.05,
      q * 0.748,
      belt + 0.038,
      -0.17,
    );
    for (let j = 0; j < 5; j++)
      box(
        cabin,
        carbon,
        0.169,
        0.011,
        0.02,
        q * 0.14 + 0.24,
        belt + 0.029 + j * 0.018,
        -0.331,
      );
  }
  box(cabin, dark, 1.68, 0.53, 0.28, 0, belt - 0.314, -0.544);
  box(cabin, carbon, 0.31, 0.215, 0.18, 0.115, belt - 0.052, -0.329, 0.028);
  box(
    cabin,
    label(s.make.toUpperCase(), "#061222", "#b0f9ff"),
    0.254,
    0.086,
    0.014,
    0.115,
    belt - 0.01,
    -0.234,
  );
  for (const q of [-1, 1]) {
    const glow = new T.PointLight(t.neon, t.lit ? 3.5 : 0, 2.4);
    glow.position.set(q * 0.95, 0.095, 0);
    root.add(glow);
    if (t.lit) B(led(t.neon), 0.028, 0.022, ax * 1.73, q * w, 0.137, 0);
  }
  batch(body);
  if (t.livery) vinyl(body, paint, t, w, l, h, belt);
  const driver = new T.Group();
  root.add(driver);
  const helmet = mat(
    [0x252832, 0xf6f7ff, 0x101011, t.accent || t.color][t.shell || 0],
    0.28,
    t.shell === 2 ? 0.95 : 0.21,
  );
  if (!t.shell && typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = 8;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#888";
    ctx.fillRect(0, 0, 8, 8);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 4, 4);
    ctx.fillRect(4, 4, 4, 4);
    helmet.map = new T.CanvasTexture(c);
    helmet.map.wrapS = helmet.map.wrapT = T.RepeatWrapping;
    helmet.map.repeat.set(24, 12);
  }
  const visor = new T.MeshPhysicalMaterial({
    color: visors[t.visor]?.[1] ?? visors[1][1],
    iridescence: t.visor === 0 ? 1 : t.visor === 7 ? 0.62 : 0,
    metalness: t.visor === 4 ? 0 : 0.72,
    roughness: 0.1,
    transparent: [4, 5].includes(t.visor),
    opacity: t.visor === 4 ? 0.32 : t.visor === 5 ? 0.62 : 1,
    emissive: t.visor === 3 ? 0x00dafa : t.visor >= 6 ? visors[t.visor][1] : 0,
    emissiveIntensity: t.visor === 3 ? 1 : 0.18,
    side: T.DoubleSide,
  });
  mesh(
    driver,
    new T.SphereGeometry(0.146, 24, 16),
    helmet,
    -0.36,
    h - 0.21,
    0.18,
  );
  box(driver, visor, 0.26, 0.086, 0.122, -0.36, h - 0.203, 0.076, 0.04);
  box(driver, carbon, 0.38, 0.28, 0.185, -0.36, h - 0.468, 0.22, 0.075);
  for (const pipe of pipes) pipe[1] += body.position.y;
  root.userData = {
    activeWing,
    driver,
    wheels,
    butterflies,
    pipes,
    red,
    white,
    cabin,
    belt,
    body,
    screen,
    center,
  };
  return root;
}

const details = {
  fd({
    B,
    ring,
    body,
    q,
    x,
    l,
    belt,
    paint,
    dark,
    carbon,
    silver,
    white,
    red,
  }) {
    if (q === 1) B(dark, 0.81, 0.16, 0.073, 0, 0.319, -l - 0.019, 0.033);
    // Raised projector pods, slim bumper lamps and paired circular rear lenses.
    B(
      paint,
      0.335,
      0.205,
      0.39,
      x * 0.68,
      0.737,
      -l + 0.355,
      0.052,
    ).rotation.x = 0.19;
    B(dark, 0.31, 0.163, 0.065, x * 0.68, 0.756, -l + 0.15, 0.029);
    for (const z of [0.604, 0.759]) {
      ring(body, silver, 0.052, 0.009, x * z, 0.761, -l + 0.11);
      B(white, 0.084, 0.084, 0.018, x * z, 0.761, -l + 0.103, 0.036);
    }
    B(white, 0.303, 0.026, 0.04, x * 0.67, 0.486, -l - 0.055, 0.012);
    B(dark, 0.848, 0.199, 0.05, q * 0.399, belt - 0.111, l + 0.036, 0.024);
    for (const z of [0.47, 0.741])
      ring(body, red, 0.077, 0.017, x * z, belt - 0.11, l + 0.079);
    B(carbon, 0.031, 0.144, 0.295, x * 0.976, 0.416, -0.791, 0.014).rotation.x =
      0.41;
  },
  black({
    B,
    q,
    x,
    l,
    belt,
    nose,
    dark,
    carbon,
    silver,
    white,
    red,
    t,
    exposed,
  }) {
    B(dark, 0.56, 0.446, 0.124, q * 0.263, 0.436, -l - 0.036, 0.046);
    for (let j = 0; j < 8; j++)
      B(
        silver,
        0.017,
        0.404 - j * j * 0.0017,
        0.021,
        q * (0.034 + j * 0.068),
        0.439,
        -l - 0.108,
      ).rotation.z = -q * 0.069;
    B(
      white,
      0.338,
      0.038,
      0.022,
      x * 0.68,
      nose - 0.096,
      -l - 0.054,
      0.011,
    ).rotation.z = q * 0.17;
    B(red, 0.59, 0.048, 0.052, x * 0.525, belt - 0.135, l + 0.068, 0.022);
    for (let j = 0; j < 6; j++) {
      B(
        dark,
        0.202,
        0.034,
        0.061,
        x * 0.59,
        0.793 + j * 0.016,
        -l + 0.46 + j * 0.083,
        0.01,
      ).rotation.x = 0.21;
      B(
        carbon,
        0.04,
        0.21,
        0.028,
        x * 0.982,
        0.524,
        -0.904 + j * 0.048,
      ).rotation.x = 0.27;
    }
    if (t.wing) {
      B(
        carbon,
        0.954,
        0.045,
        0.23,
        q * 0.476,
        belt + 0.458,
        l - 0.28,
        0.018,
      ).rotation.x = -0.16;
      B(carbon, 0.036, 0.285, 0.397, q * 0.952, belt + 0.367, l - 0.211, 0.014);
    }
  },
};
