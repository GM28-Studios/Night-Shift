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
  flash(traffic) {
    this.beam = 0.48;
    return traffic.target(this);
  }
  step(dt, k) {
    const { spec: s, tune: t } = this;
    this.immune = Math.max(0, this.immune - dt);
    this.beam = Math.max(0, this.beam - dt);
    const ratio = 0.85 + t.ratio * 0.003,
      max = (s.mph * 0.44704) / ratio;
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
                  ? s.accel * ratio * (1 - 0.92 * (this.v / max) ** 2)
                  : -1.8),
      ),
    );
    const steer = +!!(k.KeyD || k.ArrowRight) - +!!(k.KeyA || k.ArrowLeft);
    const grip = s.grip * (0.72 + t.grip * 0.0056) * (k.Space ? 0.36 : 1);
    const target =
      steer * Math.min(this.v * 0.62, 7 + t.steer * 0.073) * Math.sqrt(grip);
    this.vx +=
      (target - this.vx) * (1 - Math.exp(-dt * grip * (5 + t.steer * 0.085)));
    this.x += this.vx * dt;
    this.d += this.v * dt;
    this.yaw =
      -Math.atan2(this.vx, Math.max(15, this.v)) *
      (k.Space ? 1.8 : s.i === 4 ? 1.1 : 0.68);
    if (Math.abs(this.x) > 8.8) {
      this.x = Math.sign(this.x) * 8.8;
      this.vx = 0;
      if (!this.immune) this.v *= 0.98;
    }
    const old = this.gear,
      limits = [0.22, 0.36, 0.5, 0.65, 0.81, 1.01];
    this.gear = 1 + limits.findIndex((n) => this.v / max < n);
    this.rpm = Math.max(0.12, this.v / max / limits[this.gear - 1]);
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
