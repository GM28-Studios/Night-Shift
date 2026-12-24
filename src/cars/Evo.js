import * as T from "three";

// All coordinates are in the sprung body's local frame. The wing alone pivots.
export function evoDetails({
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
}) {
  const block = (...args) => box(body, ...args);
  const strip = (m, a, b, r = 0.012) => bar(body, m, a, b, r);
  const black = mat(0x06090c, 0.28, 0.52);
  const bronze = mat(0x917355, 0.89, 0.24);
  const cover = mat(0x546c82, 0.25, 0.1, {
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  });
  function panel(material, points) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        points.flatMap(([x, y, z]) => [0.5 + x / 2, 0.5 - z / 5]),
        2,
      ),
    );
    const indices = [];
    for (let i = 2; i < points.length; i++) indices.push(0, i - 1, i);
    g.setIndex(indices);
    mesh(body, g, material);
  }
  // Tapered engine bay with ten intake runners and two longitudinal plenums.
  block(black, 1.12, 0.05, 1.18, 0, 0.811, 1.25, 0.024);
  block(bronze, 0.17, 0.09, 0.85, 0, 0.873, 1.25, 0.025);
  panel(cover, [
    [-0.52, 1.103, 0.65],
    [0.52, 1.103, 0.65],
    [0.56, 0.885, 1.88],
    [-0.56, 0.885, 1.88],
  ]);
  for (let i = 0; i < 7; i++) {
    const z = 0.78 + i * 0.165;
    block(
      carbon,
      1.1,
      0.024,
      0.056,
      0,
      1.1 - (z - 0.65) * 0.175,
      z,
      0.01,
    ).rotation.x = 0.32;
  }
  for (const q of [-1, 1]) {
    const point = (x, y, z) => [q * x, y, z];
    block(carbon, 0.167, 0.107, 0.91, q * 0.283, 0.892, 1.21, 0.044);
    block(silver, 0.022, 0.012, 0.76, q * 0.283, 0.948, 1.21);
    for (let i = 0; i < 5; i++) {
      const z = 0.89 + i * 0.155;
      strip(
        silver,
        point(0.067, 0.918, z),
        point(0.215, 0.938, z + 0.052),
        0.032,
      );
      strip(
        bronze,
        point(0.36, 0.898, z),
        point(0.469, 0.843, z + 0.057),
        0.022,
      );
    }
    panel(paint, [
      point(0.5, 1.116, 0.57),
      point(0.69, 1.12, 0.57),
      point(0.857, 0.775, 1.95),
      point(0.54, 0.876, 1.87),
    ]);
    strip(carbon, point(0.51, 1.11, 0.62), point(0.55, 0.868, 1.94), 0.019);
    // Wheel shoulders, inset side mesh and painted intake vanes.
    for (const z of [-1.36, 1.36]) {
      for (let j = 0; j < 12; j++) {
        const arc = (n) =>
          point(
            0.984,
            0.338 + 0.386 * Math.sin((n * Math.PI) / 12),
            z + 0.404 * Math.cos((n * Math.PI) / 12),
          );
        strip(paint, arc(j), arc(j + 1), 0.026);
      }
    }
    panel(black, [
      point(0.988, 0.327, 0.38),
      point(0.988, 0.626, 0.49),
      point(0.988, 0.68, 1.04),
      point(0.988, 0.35, 0.92),
    ]);
    for (let j = 0; j < 9; j++)
      strip(
        carbon,
        point(0.994, 0.365, 0.49 + j * 0.05),
        point(0.994, 0.616, 0.598 + j * 0.05),
        0.009,
      );
    for (let j = 0; j < 5; j++)
      strip(
        carbon,
        point(0.996, 0.399 + j * 0.046, 0.55),
        point(0.996, 0.399 + j * 0.046, 0.93),
        0.006,
      );
    panel(paint, [
      point(1.009, 0.299, 0.32),
      point(1.018, 0.685, 0.582),

      point(1.009, 0.624, 0.605),
    ]);
    strip(paint, point(1.009, 0.669, 0.58), point(0.987, 0.718, 1.084), 0.026);
    strip(paint, point(0.988, 0.285, 0.3), point(0.99, 0.334, 0.94), 0.026);
    strip(carbon, point(0.985, 0.225, -0.85), point(1, 0.254, 0.92), 0.031);
    strip(
      carbon,
      point(0.867, 0.755, -0.71),
      point(1.055, 0.854, -0.614),
      0.024,
    );
    block(
      paint,
      0.216,
      0.083,
      0.156,
      q * 1.091,
      0.87,
      -0.61,
      0.037,
    ).rotation.y = -q * 0.28;
    block(silver, 0.164, 0.057, 0.018, q * 1.095, 0.87, -0.54, 0.009);
    // Swept lamp buckets and forked DRLs follow the rising front fender.
    const lamp = (x, z) => point(x, 0.596 + (z + l) * 0.218, z);
    panel(black, [
      lamp(0.353, -2.22),
      lamp(0.763, -2.21),
      lamp(0.866, -1.706),
      lamp(0.485, -1.832),
    ]);
    for (const offset of [0, 0.167]) {
      const tip = lamp(0.528 + offset, -2.021);
      strip(white, lamp(0.454 + offset, -2.184), tip, 0.014);
      strip(white, tip, lamp(0.519 + offset, -1.934), 0.012);
      strip(white, tip, lamp(0.65 + offset, -1.891), 0.012);
    }
    strip(
      paint,
      point(0.822, 0.695, -1.72),
      point(0.854, 0.751, -1.205),
      0.022,
    );
    const front = (x, y) => point(x, y, -l - 0.052);
    panel(black, [
      front(0.088, 0.214),
      front(0.323, 0.478),
      front(0.852, 0.496),
      front(0.897, 0.202),
    ]);
    for (const [x, y] of [
      [0.201, 0.206],
      [0.371, 0.475],
      [0.833, 0.459],
    ])
      strip(carbon, front(0.495, 0.303), front(x, y), 0.036);
    strip(
      paint,
      point(0.51, 0.316, -l - 0.089),
      point(0.832, 0.459, -l - 0.089),
      0.014,
    );
    if (t.split) strip(carbon, front(0.023, 0.158), front(0.927, 0.17), 0.042);
    const rear = (x, y) => point(x, y, l + 0.064);
    panel(black, [
      rear(0.072, 0.49),
      rear(0.203, 0.716),
      rear(0.892, 0.711),
      rear(0.874, 0.478),
    ]);
    for (let i = 0; i < 12; i++)
      strip(
        carbon,
        point(0.354 + i * 0.04, 0.499, l + 0.067),
        point(0.393 + i * 0.04, 0.648, l + 0.067),
        0.007,
      );
    const fork = point(0.674, 0.636, l + 0.086);
    for (const [x, y] of [
      [0.34, 0.636],
      [0.835, 0.692],
      [0.835, 0.567],
    ])
      strip(red, fork, point(x, y, l + 0.086), 0.014);
    if (!t.exhaust) {
      const x = q * 0.22,
        y = 0.584,
        z = l + 0.13;
      mesh(
        body,
        new T.CylinderGeometry(0.096, 0.096, 0.138, 32, 1, true),
        bronze,
        x,
        y,
        z - 0.069,
      ).rotation.x = Math.PI / 2;
      ring(body, silver, 0.091, 0.012, x, y, z);
      mesh(body, new T.CircleGeometry(0.085, 32), black, x, y, z - 0.013);
      pipes.push([x, y, z + 0.01]);
    }
    for (let j = 0; j < 4; j++)
      block(
        carbon,
        0.027,
        0.142,
        0.41,
        q * (0.105 + j * 0.204),
        0.21,
        l - 0.038,
        0.01,
      ).rotation.x = -0.26;
    strip(
      carbon,
      point(0.51, 0.768, l - 0.37),
      point(0.51, 0.978, l - 0.218),
      0.032,
    );
  }
  const activeWing = new T.Group();
  activeWing.position.set(0, 0.985, l - 0.218);
  activeWing.rotation.x = -0.21;
  body.add(activeWing);
  box(activeWing, carbon, 1.78, 0.046, 0.258, 0, 0, 0, 0.021);
  box(activeWing, paint, 1.756, 0.019, 0.038, 0, 0.011, 0.116, 0.009);
  for (const q of [-1, 1])
    box(activeWing, carbon, 0.026, 0.098, 0.286, q * 0.89, 0.012, 0.005, 0.012);
  batch(activeWing);
  return activeWing;
}
