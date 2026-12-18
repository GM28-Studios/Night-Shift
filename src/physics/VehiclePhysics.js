// Reference power in mechanical hp and approximate maximum speed in mph.
export const roster = [
  [
    "BMW",
    "M4 Competition",
    "G82",
    "Twin-turbo I6",
    503,
    180,
    4.79,
    1.89,
    1.39,
    8.6,
    1.07,
    "#53e6c9",
  ],
  [
    "Nissan",
    "GT-R NISMO",
    "R35",
    "Twin-turbo V6",
    600,
    191,
    4.69,
    1.9,
    1.37,
    10,
    0.94,
    "#e6eaf4",
  ],
  [
    "Lamborghini",
    "Huracán Performante",
    "LP640",
    "V10",
    631,
    202,
    4.51,
    1.92,
    1.17,
    10.6,
    1.04,
    "#ff7623",
  ],
  [
    "Porsche",
    "911 GT3 RS",
    "992",
    "Flat-six",
    518,
    184,
    4.57,
    1.9,
    1.32,
    9.6,
    1.22,
    "#ad94ff",
  ],
  [
    "Dodge",
    "Challenger SRT Hellcat",
    "Redeye",
    "Supercharged V8",
    797,
    203,
    5.02,
    1.99,
    1.45,
    8.9,
    0.82,
    "#ff2144",
  ],
  [
    "Audi",
    "RS6 Avant",
    "C8",
    "Twin-turbo V8",
    591,
    190,
    4.99,
    1.95,
    1.49,
    9.1,
    0.98,
    "#6395ce",
  ],
  [
    "Toyota",
    "GR Supra",
    "A90",
    "B58 turbo I6",
    382,
    155,
    4.38,
    1.85,
    1.29,
    8.1,
    1.18,
    "#ffbe27",
  ],
  [
    "Chevrolet",
    "Corvette Z06",
    "C8",
    "Flat-plane V8",
    670,
    195,
    4.69,
    2.02,
    1.23,
    10.4,
    1.13,
    "#e94720",
  ],
].map(
  (
    [
      make,
      name,
      id,
      engine,
      hp,
      mph,
      length,
      width,
      height,
      accel,
      grip,
      color,
    ],
    i,
  ) => ({
    make,
    name,
    id,
    engine,
    hp,
    mph,
    length,
    width,
    height,
    accel,
    grip,
    color,
    i,
  }),
);
export class VehiclePhysics {
  constructor(spec, tune) {
    Object.assign(this, {
      spec,
      tune,
      x: 0,
      d: 0,
      v: 0,
      vx: 0,
      gear: 1,
      rpm: 0.12,
      immune: 0,
      beam: 0,
      yaw: 0,
    });
  }
  boost() {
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
    const [engine, suspension, aero] = t.stages || [0, 0, 0];
    this.nitro = Math.max(0, (this.nitro || 0) - dt);
    this.recharge = Math.max(0, (this.recharge || 0) - dt);
    this.shift = Math.max(0, (this.shift || 0) - dt);
    const ratio = 1 + engine * 0.045,
      max = s.mph * 0.44704 * (1 + engine * 0.03) * (this.nitro ? 1.14 : 1);
    const throttle = +!!(k.KeyW || k.ArrowUp),
      brake = k.KeyS || k.ArrowDown;
    this.v = Math.min(
      max,
      Math.max(
        0,
        this.v +
          dt *
            (brake
              ? -17
              : k.Space
                ? -7
                : throttle
                  ? (this.shift ? 0 : s.accel + (this.nitro ? 12 : 0)) *
                    ratio *
                    (1 - 0.92 * (this.v / max) ** 2)
                  : -1.8),
      ),
    );
    const steer = +!!(k.KeyD || k.ArrowRight) - +!!(k.KeyA || k.ArrowLeft);
    const grip = s.grip * (1 + suspension * 0.07) * (k.Space ? 0.36 : 1);
    const target =
      steer *
      Math.min(this.v * 0.62, 10.65 + suspension * 0.48) *
      Math.sqrt(grip);
    this.vx +=
      (target - this.vx) *
      (1 -
        Math.exp(
          -dt *
            grip *
            (9.25 + suspension * 0.7) *
            (t.persona === 0 ? 0.83 : 1) *
            (!steer ? 1 + (aero * 0.17 * this.v) / max : 1),
        ));
    this.x += this.vx * dt;
    this.d += this.v * dt;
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
      limits = [0.22, 0.36, 0.5, 0.65, 0.81, 1.01];
    this.gear = 1 + limits.findIndex((n) => this.v / max < n);
    this.rpm = Math.max(0.12, this.v / max / limits[this.gear - 1]);
    if (this.gear > old) this.shift = 0.18 - aero * 0.045;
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
    this.vx = 0;
    this.immune = 2.4;
  }
}
