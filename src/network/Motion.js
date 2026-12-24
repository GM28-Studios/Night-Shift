import { lights } from "../Career.js";
const limit = (x, max, min = 0) => Math.min(max, Math.max(min, Number(x) || 0));
export function appearance(v = {}) {
  const t = {
    title: String(v.title || "").slice(0, 18),
    banner: String(v.banner ?? "").slice(0, 22),
    beam: lights.includes(v.beam) ? v.beam : lights[0],
  };
  for (const key of ["color", "accent", "caliper", "neon", "ink"])
    t[key] = /^#[a-f\d]{6}$/i.test(v[key]) ? String(v[key]) : "#ffffff";
  for (const key of ["lit", "split", "hood", "cleanGlass", "blower"])
    t[key] = !!v[key];
  for (const [key, max] of Object.entries({
    i: 9,
    swap: 4,
    exhaust: 4,
    livery: 5,
    brakes: 5,
    chassis: 3,
    fascia: 3,
    roof: 3,
    rear: 3,
    motor: 3,
    finish: 3,
    wing: 1,
    tint: 100,
    ride: 80,
    camber: 10,
    rim: 2,
    visor: 11,
    shell: 3,
  }))
    t[key] = Math.floor(limit(v[key], max));
  return t;
}
export function motion(v) {
  const p = {
    wingAngle: limit(v.wingAngle ?? 0.21, 0.9),
    vx: limit(v.vx, 25, -25),
    immune: !!v.immune,
    brake: !!v.brake,
    beam: !!v.beam,
    run: v.run,
    time: limit(v.time, 1e14),
    d: limit(v.d, 1e9),
    speed: limit(v.speed, 180, -7),
    x: limit(v.x, 12, -12),
  };
  for (const k of ["yaw", "roll", "pitch"]) p[k] = limit(v[k], 0.5, -0.5);
  return p;
}
export function interpolate(prev, p, now, dt) {
  const target = p.d + p.speed * limit((now - p.time) / 1000, 0.32);
  if (!prev || Math.abs(target - prev.d) > 35) return { ...p, d: target };
  const a = 1 - Math.exp(-18 * dt);
  prev.wingAngle ??= 0.21;
  prev.d += p.speed * dt * (now - p.time < 320 ? 1 : 0);
  prev.d += (target - prev.d) * a;
  for (const k of ["x", "yaw", "roll", "pitch", "wingAngle"])
    prev[k] += ((p[k] ?? prev[k]) - prev[k]) * a;
  return prev;
}
