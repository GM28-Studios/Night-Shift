import { curve } from "../world/Curve.js";
import * as T from "three";
import { box, mat, led, batch } from "../cars/CarBuilder.js";
export function random(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export const lane = (n) => (n - 2) * 3.75;
// Each stream translates at a common velocity. Rows own disjoint lane pairs.
export function sample(seed, row, j, time, orders, four = false) {
  const key = row * 4 + j,
    r = (n) => random(seed + key * 71 + n);
  const kind = Math.floor(r(2) * 4),
    l = [4.45, 4.8, 7, 11][kind],
    w = kind < 2 ? 1.86 : 2.38;
  const start = (four ? 0.5 : row & 1) + 2 * j,
    flip = r(3) > 0.5 ? 1 : 0;
  const period = 10 + r(7) * 10,
    phase = time / period + r(5) * 3;
  const step = Math.floor(phase),
    elapsed = (phase - step) * period;
  const from = (step + flip) & 1,
    to = 1 - from;
  const order = orders.get(key);
  let f = Math.max(0, Math.min(1, (elapsed - 1.3) / 2.8)),
    pos = from + (to - from) * f * f * (3 - 2 * f);
  let signal = elapsed < 4.1 ? to - from : 0;
  if (order && time >= order.at && time < order.at + 8) {
    const u = time - order.at,
      a = Math.max(0, Math.min(1, (u - 0.6) / 2.2, (8 - u) / 3));
    pos += (order.dest - pos) * a * a * (3 - 2 * a);
    signal = u < 2.8 ? 2 * order.dest - 1 : u > 5 ? 1 - 2 * order.dest : 0;
  }
  return {
    key,
    kind,
    w,
    l,
    x: lane(start + pos),
    d: row * 46 + time * 23 + r(8) * 3,
    moving: !!signal && pos > 0.02 && pos < 0.98,
    signal,
    start,
  };
}
function vehicle(kind, color) {
  const p = new T.Group(),
    m = mat(color),
    black = mat(0x11151e),
    glass = mat(0x162135),
    tail = led(0xff0522, 5),
    head = led(0xdfedff),
    blink = led(0xff8a00);
  const l = [4.45, 4.8, 7, 11][kind],
    w = kind < 2 ? 1.86 : 2.38;
  const b = (...a) => box(p, ...a);
  b(m, w, 0.66, l, 0, 0.63, 0, 0.14);
  if (kind < 2) {
    b(glass, w - 0.223, kind ? 0.86 : 0.64, l * 0.65, 0, 1.13, 0.21, 0.24);
    b(m, w - 0.42, 0.104, l * 0.52, 0, kind ? 1.53 : 1.406, 0.21, 0.05);
  } else {
    b(mat(0xadb8ca), w, 2.61, l - 2, 0, 2.02, 1);
    b(m, w, 1.96, 1.88, 0, 1.32, -l / 2 + 1, 0.16);
    b(glass, w + 0.012, 0.53, 1.7, 0, 1.84, -l / 2 + 0.84);
    b(black, 0.035, 2.54, 0.03, 0, 2, l / 2);
  }
  for (const q of [-1, 1]) {
    for (const z of [-l / 2 + 1, l / 2 - 1])
      b(black, 0.31, 0.664, 0.71, w * q * 0.46, 0.336, z, 0.15);
    b(tail, 0.414, 0.104, 0.044, q * w * 0.32, 0.778, l / 2);
    b(head, 0.42, 0.1, 0.047, q * w * 0.32, 0.777, -l / 2);
  }
  b(mat(0xcad3df), 0.42, 0.118, 0.04, 0, 0.55, l / 2);
  batch(p);
  const lamp = b(blink, 0.14, 0.116, 0.048, 0, 0.781, l / 2);
  p.userData = { lamp, tail };
  return p;
}
export class TrafficManager {
  constructor(scene) {
    this.group = new T.Group();
    scene.add(this.group);
    this.pool = Array.from({ length: 4 }, (_, i) =>
      Array.from({ length: 6 }, (_, j) => {
        const o = vehicle(
          i,
          [0x415469, 0xd5d9ea, 0x7b2839, 0x1b2636, 0x3f4485, 0x626876][j],
        );
        this.group.add(o);
        return o;
      }),
    );
    // Two nearest brake lights keep shader permutations stable.
    this.lights = [0, 1].map(() => {
      const light = new T.PointLight(0xff0921, 0, 6);
      this.group.add(light);
      return light;
    });

    this.orders = new Map();
    this.cars = [];
  }
  reset(seed, density, four = false) {
    this.four = four;
    this.seed = seed;
    this.density = density;
    this.orders.clear();
    this.cars = [];
    this.last = null;
  }
  target(p) {
    const a = this.cars
      .filter((c) => c.d > p.d && c.d - p.d < 85 && Math.abs(c.x - p.x) < 2)
      .sort((a, b) => a.d - b.d)[0];
    if (a) return { key: a.key, dest: p.x < lane(a.start) + 1.875 ? 1 : 0 };
  }
  update(time, p, combo, sound, crash, dt = 0, braking = false, render = true) {
    const center = Math.floor((p.d - 23 * time) / 46),
      cars = [];
    for (const [k, v] of this.orders)
      if (time > v.at + 8) this.orders.delete(k);
    for (let row = center - 3; row <= center + 10; row++)
      for (let j = 0; j < 2; j++) {
        if (random(this.seed + row * 33 + j + 71) > this.density) continue;
        const c = sample(this.seed, row, j, time, this.orders, this.four),
          dz = c.d - p.d;
        if (row < 2 || dz < -115 || dz > 420) continue;
        cars.push(c);
        combo?.observe(c, p, braking, dt, time);
        if (p.hits(c)) {
          p.crash();
          crash();
        }
        if (
          !p.immune &&
          p.v > 27 &&
          this.last !== null &&
          dz <= 0 &&
          c.d - 23 * time > this.last
        ) {
          const gap = Math.abs(c.x - p.x) - (p.spec.width + c.w) / 2;
          if (gap < 3) sound.whoosh(p.v - 23, c.x - p.x);
          combo.pass(gap, c.x - p.x, time, c, p.v);
        }
      }
    this.last = p.d - 23 * time;
    this.cars = cars;
    if (!render) return;
    if (combo)
      for (const [key, state] of combo.targets)
        if (time > state.until) combo.targets.delete(key);
    this.draw(time, p, cars);
  }
  draw(time, p, cars) {
    const counts = [0, 0, 0, 0];
    let n = 0;
    for (const c of cars) {
      if (c.d - p.d > this.range) continue;
      let o = this.pool[c.kind][counts[c.kind]];
      if (!o) {
        const extra = vehicle(c.kind, 0x465977);
        this.group.add(extra);
        this.pool[c.kind].push(extra);
        o = extra;
      }
      counts[c.kind]++;
      o.visible = true;
      const aCurve = curve(p.d, p.d - c.d, c.x);
      o.position.set(aCurve.x, aCurve.y, p.d - c.d);
      o.rotation.set(0, aCurve.yaw, aCurve.bank);
      const { lamp, tail } = o.userData;
      tail.emissiveIntensity = 5 + 5 * (this.dark || 0);
      lamp.visible = !!c.signal && time % 0.64 < 0.32;
      lamp.position.x = c.signal * c.w * 0.445;
      if (n < 2 && c.d > p.d) {
        const a = this.lights[n++];
        a.position.set(aCurve.x, 0.54 + aCurve.y, p.d - c.d + c.l / 2 + 0.6);
        a.intensity = 3;
      }
    }
    for (; n < 2; n++) this.lights[n].intensity = 0;
    this.pool.forEach((arr, i) =>
      arr.forEach((o, j) => {
        if (j >= counts[i]) o.visible = false;
      }),
    );
  }
}
