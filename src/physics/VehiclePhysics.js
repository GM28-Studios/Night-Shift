import { conditions, conditionKey } from "../Conditions.js";
import { roster } from "../cars/CarCatalog.js";
export { roster };
export function vehicle(t) {
  const base = roster[t.i] ?? roster[0];
  const width = base.width + (t.kit >= 2 ? 0.19 : 0);
  if (!t.swap) return width === base.width ? base : { ...base, width };
  const engine = roster[[0, 0, 3, 2, 4][t.swap]];
  return {
    ...base,
    width,
    engine: engine.engine,
    hp: engine.hp,
    accel: (engine.accel + base.accel) / 2,
    mph: (engine.mph + base.mph) / 2,
  };
}
export function nitroLevel(p) {
  return p.nitro > 0
    ? p.nitro / 4
    : p.recharge > 0
      ? Math.max(0, 1 - p.recharge / 18)
      : 1;
}
export function contact(a, b, sa, sb) {
  const dx = b.x - a.x,
    dz = b.d - a.d;
  const side = (sa.width + sb.width) / 2 - Math.abs(dx);
  const depth = (sa.length + sb.length) / 2 - Math.abs(dz);
  if (side <= 0 || depth <= 0) return null;
  const lateral = side < depth;
  const sign = Math.sign(lateral ? dx : dz) || 1;
  const closing = Math.max(
    0,
    sign * (lateral ? a.vx - b.vx : a.speed - b.speed),
  );
  const kick = sign * Math.min(lateral ? 9 : 24, closing * 0.59 + 0.5);
  return {
    lateral,
    kick,
    push: sign * Math.min(0.8, (lateral ? side : depth) * 0.52),
  };
}
export class VehiclePhysics {
  constructor(spec, tune) {
    Object.assign(this, {
      spec,
      tune,
      x: 0,
      d: 0,
      v: 0,
      vx: 0,
      steering: 0,
      wingAngle: 0.21,
      drsTime: 0,
      lowDrag: false,
      heat: 0,
      bumpX: 0,
      bumpD: 0,
      surface: conditions[conditionKey(tune.condition)],
      gear: 1,
      rpm: 0.12,
      immune: 0,
      beam: 0,
      yaw: 0,
    });
  }
  bump({ lateral, kick, push }, sign) {
    if (lateral) {
      this.bumpX += sign * (push + kick * 0.055);
      this.vx += sign * kick;
    } else {
      this.bumpD += sign * push;
      this.v = Math.max(0, this.v + sign * kick);
    }
  }
  deploy() {
    if (this.spec.tech && this.spec.detail !== "r8") this.drsTime = 4;
  }
  updateWing(dt, k, braking) {
    if (!this.spec.tech || this.spec.detail === "r8") return 0;
    this.drsTime = Math.max(0, this.drsTime - dt);
    const turn = Math.abs(this.steering) > 0.56 || Math.abs(this.vx) > 5;
    const load = this.v > 6 && (braking || k.Space || turn);
    if (this.spec.i !== 9) {
      const deployed = this.v > 36 || this.drsTime > 0 || this.nitro > 0;
      const angle = load
        ? braking || k.Space
          ? 0.88
          : 0.54
        : deployed
          ? 0.27
          : 0.018;
      this.wingAngle += (angle - this.wingAngle) * -Math.expm1(-dt * 8);
      return 0;
    }
    const straight = this.v > 60 && Math.abs(this.steering) < 0.18;
    const request = !load && (straight || this.nitro > 0 || this.drsTime > 0);
    const target = load
      ? braking || k.Space
        ? 0.9
        : 0.56
      : request
        ? 0.012
        : 0.21;
    this.wingAngle +=
      (target - this.wingAngle) * -Math.expm1(-dt * (load ? 12 : 7));
    this.lowDrag = !!request && this.wingAngle < 0.09;
    return Math.max(0, Math.min(1, (0.21 - this.wingAngle) / 0.198));
  }
  boost() {
    this.deploy();
    if (!this.tune.nitro || this.recharge > 0) return false;
    this.nitro = 4;
    this.recharge = 22;
    return true;
  }
  flash(traffic) {
    this.beam = 0.48;
    return traffic.target(this);
  }
  step(dt, k) {
    const { spec: s, tune: t } = this;
    this.immune = Math.max(0, this.immune - dt);
    this.beam = Math.max(0, this.beam - dt);
    const [engine = 0, suspension = 0, aero = 0, brakes = 0] = t.stages || [];
    this.nitro = Math.max(0, (this.nitro || 0) - dt);
    this.recharge = Math.max(0, (this.recharge || 0) - dt);
    this.shift = Math.max(0, (this.shift || 0) - dt);
    const dragRelief = this.updateWing(dt, k, k.KeyS || k.ArrowDown);
    const downforce = s.tech ? Math.max(0, this.wingAngle - 0.21) : 0;
    const quattro = s.detail === "r8";
    const launchGain = quattro ? 0.21 : s.detail === "spyder" ? 0.36 : 0;
    const surge = launchGain * Math.max(0, 1 - this.v / 32);
    this.launch =
      surge > 0 && !!(k.KeyW || k.ArrowUp) && !(k.KeyS || k.ArrowDown);
    const ratio = 1 + engine * 0.045,
      max =
        (1 + 0.035 * dragRelief) *
        s.mph *
        0.44704 *
        (1 + engine * 0.03) *
        (this.nitro ? 1.14 : 1);
    const throttle = +!!(k.KeyW || k.ArrowUp),
      brake = k.KeyS || k.ArrowDown;
    this.heat = Math.max(
      0,
      Math.min(
        1,
        this.heat +
          dt * (brake && this.v > 10 ? 0.18 / (1 + brakes * 0.2) : -0.24),
      ),
    );
    const stopping =
      (s.braking ?? 17) *
      (1 + downforce * 0.22) *
      (1 + brakes * (0.045 + 0.025 * Math.min(1, this.v / 65))) *
      (1 - (this.heat * 0.19) / (1 + brakes * 0.35));
    this.v = Math.min(
      max,
      Math.max(
        0,
        this.v +
          dt *
            (brake
              ? -stopping * this.surface.braking
              : k.Space
                ? -7
                : throttle
                  ? (this.shift
                      ? 0
                      : s.accel * (1 + surge) + (this.nitro ? 12 : 0)) *
                    ratio *
                    (1 - (0.92 - 0.035 * dragRelief) * (this.v / max) ** 2)
                  : -1.8),
      ),
    );
    if (k.KeyR && !throttle && !brake && this.v < 0.1 && this.d > 0) {
      this.v = -Math.min(
        7,
        (this.reverseSpeed || 0) + dt * 4,
        this.d / Math.max(0.001, dt),
      );
      this.reverseSpeed = -this.v;
    } else this.reverseSpeed = 0;
    const steer = +!!(k.KeyD || k.ArrowRight) - +!!(k.KeyA || k.ArrowLeft);
    // Only the input changes road-relative x. Banking belongs to the camera and meshes.
    const speedFraction = Math.min(
      1,
      Math.max(0, (this.v / 0.44704 - 100) / 60),
    );
    const highSpeed = speedFraction ** 2 * (3 - 2 * speedFraction);
    const traction =
      this.surface.grip +
      (1 - this.surface.grip) * (suspension * 0.11 + (quattro ? 0.38 : 0));
    const { sensitivity = 1, stiffness = 1 } = t.controls || {};
    const inputRate = steer
      ? (t.persona === 0 ? 26 : 30) * sensitivity * (1 + 0.035 * suspension)
      : 32 * stiffness;
    this.steering += (steer - this.steering) * -Math.expm1(-inputRate * dt);
    const slide = k.Space ? 0.36 : 1;
    const lock =
      8.653125 *
      sensitivity *
      (1 + 0.018 * suspension) *
      (1 - 0.08 * highSpeed);
    const target =
      this.steering *
      Math.min(0.5 * this.v, lock) *
      Math.sqrt(s.grip * slide) *
      (1 - (1 - traction) * 0.32 * Math.abs(this.steering));
    const settling = steer
      ? 1
      : 1 +
        (s.detail === "charger" ? 0.22 * highSpeed : 0) +
        (aero * 0.12 * this.v) / max;
    // Steering input recenters quickly even when the tires still carry lateral speed.
    const rate =
      (steer ? 48 / Math.sqrt(stiffness) : 28 * stiffness) *
      s.grip *
      (1 + suspension * 0.045) *
      (s.i === 9
        ? 1.09 + downforce * 0.18
        : 1 + downforce * 0.22 + (quattro ? surge * 0.45 : 0)) *
      slide *
      settling *
      traction ** (1.4 + 0.55 * highSpeed);
    this.vx += (target - this.vx) * -Math.expm1(-rate * dt);
    const blend = -Math.expm1(-18 * dt);
    this.x += this.vx * dt + this.bumpX * blend;
    this.d = Math.max(0, this.d + this.v * dt + this.bumpD * blend);
    this.bumpX *= 1 - blend;
    this.bumpD *= 1 - blend;
    this.yaw =
      -Math.atan2(this.vx, Math.max(15, this.v)) *
      (k.Space ? 1.8 : s.i === 4 ? 1.1 : 0.68);
    const limit = t.four ? 6.9 : 8.8;
    if (Math.abs(this.x) > limit) {
      this.x = Math.sign(this.x) * limit;
      this.vx = 0;
      if (!this.immune) this.v *= 0.98;
    }
    const old = this.gear,
      limits =
        aero >= 4
          ? [0.19, 0.31, 0.43, 0.55, 0.69, 0.84, 1.01]
          : [0.22, 0.36, 0.5, 0.65, 0.81, 1.01];
    this.gear = 1 + limits.findIndex((n) => this.v / max < n);
    this.rpm =
      this.v < 0
        ? 0.12 - this.v * 0.08
        : Math.max(0.12, this.v / max / limits[this.gear - 1]);
    if (this.gear > old)
      this.shift =
        0.18 - Math.min(3, aero) * 0.045 - Math.max(0, aero - 3) * 0.015;
    return this.gear > old;
  }
  hits(a) {
    return (
      !this.immune &&
      Math.abs(a.x - this.x) < (this.spec.width + a.w) / 2 - 0.07 &&
      Math.abs(a.d - this.d) < (this.spec.length + a.l) / 2 - 0.14
    );
  }
  crash() {
    this.v *= 0.24;
    this.steering = 0;
    this.vx = 0;
    this.bumpX = this.bumpD = 0;
    this.immune = 2.4;
  }
}

// Dry standing start, cold brakes at 65 m/s, no nitrous.
export function measurements(spec, stages) {
  const p = new VehiclePhysics(spec, { stages, condition: "dry" });
  let ticks = 0;
  while (p.v < 26.8224 && ticks < 1200) {
    p.step(1 / 120, { KeyW: true });
    ticks++;
  }
  p.v = 65;
  p.step(1 / 120, { KeyS: true });
  return [
    spec.mph * (1 + stages[0] * 0.03),
    ticks / 120,
    spec.grip * (1 + 0.045 * stages[1]),
    (65 - p.v) * 120,
  ];
}
