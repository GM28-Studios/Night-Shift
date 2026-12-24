import { contact, vehicle } from "../physics/VehiclePhysics.js";
import { ownerPin } from "../config.js";
import { conditionKey } from "../Conditions.js";
import { crewProfile } from "./Session.js";
import { Peer } from "peerjs";
import { verify, proofFor } from "./Owner.js";
import { PlateRegistry, plateText } from "./PlateRegistry.js";
import { motion, appearance } from "./Motion.js";
const prefix = "slipstream-ns-v38-";
const payload = (code, id, d) =>
  JSON.stringify([code, id, d.name, d.requested]);
let lastProof = new Map();
function validate(code, id, d) {
  const message = payload(code, id, d);
  if (!d.proof) return;
  const previous = lastProof.get(id);
  if (previous?.message === message && previous.proof === d.proof) {
    if (previous.valid) {
      if (d.active) d.priority = 2;
      d.owner = d.show;
    }
    return;
  }
  const record = { message, proof: d.proof, valid: false };
  lastProof.set(id, record);
  verify(message, d.proof).then((valid) => {
    record.valid = valid;
    if (valid) {
      if (d.active) d.priority = 2;
      d.owner = d.show;
    }
  });
}
const clean = (s, n) => String(s ?? "").slice(0, n);
function driver(p) {
  const d = { crew: crewProfile(p.crew), proof: clean(p.proof, 100) };
  for (const k of ["name", "model", "plate", "status"]) d[k] = clean(p[k], 30);
  for (const k of ["mph", "score", "mult", "live"])
    d[k] = Math.max(0, Math.min(1e10, Number(p[k]) || 0));
  d.requested = plateText(p.requested ?? p.plate);
  d.plate = plateText(p.plate);
  d.owner = !!p.owner;
  d.tester = !!p.tester && !d.owner && !p.active;
  d.priority = p.active ? 1 : 0;
  d.look = appearance(p.look || {});
  return d;
}
export class PartyManager {
  constructor(event, options = {}) {
    this.options = options;
    this.event = event;
    this.connections = new Map();
    this.people = new Map();
    this.leave();
  }
  get host() {
    return !this.peer || this.owner;
  }
  get now() {
    return Date.now() + this.offset;
  }
  leave() {
    const old = this.peer;
    this.peer = null;
    old?.destroy();
    this.offset = 0;
    this.code = "";
    this.owner = false;
    this.started = false;
    this.id = "solo";
    lastProof.clear();
    this.connections.clear();
    this.people.clear();
    this.registry = new PlateRegistry();
    this.positions = new Map();
    this.garageSignature = "";
    this.refreshAt = 0;
    clearTimeout(this.timeout);
  }
  connect(code) {
    if (import.meta.env.MODE === "lite") return;
    this.leave();
    this.owner = !code;
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    this.code =
      code ||
      Array.from(
        crypto.getRandomValues(new Uint8Array(4)),
        (n) => alphabet[n % 32],
      ).join("");
    const peer = (this.peer = this.owner
      ? new Peer(prefix + this.code, this.options)
      : new Peer(this.options));
    const fail = (msg) => {
      if (peer !== this.peer) return;
      this.leave();
      this.event("error", msg);
    };
    this.timeout = setTimeout(() => fail("Connection timed out"), 18000);
    peer.on("error", (e) => {
      if (!this.owner || !peer.open) fail(e.type);
      else this.event("notice", e.type);
    });
    peer.on("open", (id) => {
      if (this.peer !== peer) return;
      this.id = id;
      if (this.owner) {
        clearTimeout(this.timeout);
        this.event("ready", this.code);
      } else bind(peer.connect(prefix + this.code, { reliable: true }));
    });
    peer.on("connection", (c) => {
      if (this.owner) bind(c);
      else c.close();
    });
    const bind = (c) => {
      const id = c.peer;
      c.on("open", () => {
        if (this.peer !== peer) return c.close();
        if (
          this.owner &&
          (this.connections.size >= 3 ||
            this.started ||
            this.connections.has(id))
        ) {
          c.send({ type: "reject", value: "Room full or racing" });
          setTimeout(() => c.close(), 400);
          return;
        }
        this.garageSignature = "";
        this.connections.set(id, c);
        if (this.owner) c.send({ type: "hello", value: this.code });
      });
      c.on("data", (m) => {
        if (this.peer !== peer || this.connections.get(id) !== c || !m) return;
        const { type, value: v } = m;
        if (this.owner) {
          if (type === "ping") c.send({ type: "pong", value: [v, Date.now()] });
          if (type === "motion" && this.started && v?.run === this.run) {
            const p = motion(v);
            this.positions.set(id, p);
            for (const other of this.connections.values())
              if (other !== c && other.open)
                other.send({ type: "motion", value: [id, p] });
          }
          if (type === "stats" && v) {
            const d = driver(v);
            d.active = !!v.active;
            d.show = d.owner;
            if (!ownerPin) {
              d.priority = 0;
              d.owner = false;
            }
            if (v.active || d.show) validate(this.code, id, d);
            this.people.set(id, d);
            this.registry.resolve(this.people);
          }
          if (type === "chat") this.chat(v, id);
          if (type === "bank" && v?.run === this.run) this.bonus(v);
          if (type === "feed") this.broadcast("notice", clean(v, 100));
          if (type === "flash" && Number.isInteger(v?.key)) this.flash(v);
        } else {
          if (type === "reject") return fail(v);
          if (type === "hello") {
            clearTimeout(this.timeout);
            this.event("ready", v);
            this.send("ping", Date.now());
          }
          if (type === "pong") {
            this.offset = v[1] - (Date.now() + v[0]) / 2;
          }
          if (
            type === "motion" &&
            this.started &&
            v?.[1]?.run === this.run &&
            this.people.has(v[0])
          )
            this.positions.set(v[0], motion(v[1]));
          if (type === "board" && Array.isArray(v))
            this.people = new Map(
              v.slice(0, 4).map(([k, d]) => {
                const row = driver(d);

                return [k, row];
              }),
            );
          if (type === "settings" || type === "start")
            v.condition = conditionKey(v.condition);
          if (type === "start") {
            this.started = true;
            this.team = !!v.team;
            this.run = v.start;
          }
          if (type === "garage") this.started = false;
          if (
            [
              "start",
              "garage",
              "finish",
              "notice",
              "order",
              "settings",
              "chat",
              "bonus",
              "bump",
            ].includes(type)
          )
            this.event(type, v);
        }
      });
      c.on("close", () => {
        if (this.peer !== peer || this.connections.get(id) !== c) return;
        this.connections.delete(id);
        this.people.delete(id);
        this.positions.delete(id);
        this.registry.resolve(this.people);
        if (!this.owner) fail("Host disconnected");
      });
    };
  }
  send(type, value) {
    for (const c of this.connections.values())
      if (c.open) c.send({ type, value });
  }
  broadcast(type, v) {
    this.send(type, v);
    this.event(type, v);
  }
  resolveContacts() {
    const now = this.now;
    const cars = [];
    for (const [id, d] of this.people) {
      const frame = this.positions.get(id);
      if (
        !d.look ||
        frame?.run !== this.run ||
        now - frame.time > 350 ||
        frame.immune
      )
        continue;
      const age = Math.min(0.15, Math.max(0, (now - frame.time) / 1000));
      cars.push({
        id,
        spec: vehicle(d.look),
        ...frame,
        d: frame.d + frame.speed * age,
        x: frame.x + frame.vx * age,
      });
    }
    for (let i = 0; i < cars.length; i++)
      for (const b of cars.slice(i + 1)) {
        const a = cars[i],
          key = JSON.stringify([a.id, b.id]);
        const hit = contact(a, b, a.spec, b.spec);

        if (!hit || this.contacts.get(key) > now) continue;
        this.contacts.set(key, now + 130);
        this.broadcast("bump", { run: this.run, a: a.id, b: b.id, ...hit });
      }
  }
  move(p) {
    if (!this.started || !this.peer) return;
    const frame = motion({ ...p, run: this.run, time: this.now });
    if (this.team && this.host) {
      this.positions.set(this.id, frame);
      this.resolveContacts();
    }
    this.send("motion", this.host ? [this.id, frame] : frame);
  }
  stats(d) {
    if (this.peer && this.id === "solo") return;
    d.requested = plateText(d.plate);
    d.active = !!(d.active ?? d.owner);
    if (d.active || d.owner) d.proof = proofFor(payload(this.code, this.id, d));
    if (this.host) {
      d.priority = d.active ? (d.proof ? 2 : 1) : 0;
      this.people.set(this.id, d);
      this.registry.resolve(this.people);
      if (this.needsUpdate([...this.people]))
        this.send(
          "board",
          [...this.people].map(
            ([id, { priority, proof, active, show, ...row }]) => [id, row],
          ),
        );
    } else if (this.needsUpdate(d)) this.send("stats", d);
  }
  needsUpdate(data) {
    if (this.started) {
      this.garageSignature = "";
      return true;
    }
    const signature = JSON.stringify(data);
    if (signature === this.garageSignature && this.now < this.refreshAt)
      return false;
    this.garageSignature = signature;
    this.refreshAt = this.now + 30000;
    return true;
  }
  chat(text, id = this.id) {
    const line = clean(text, 120).trim();
    if (!line || !this.peer) return;
    if (this.host)
      this.broadcast(
        "chat",
        (this.people.get(id)?.owner ? "[OWNER] " : "") +
          (this.people.get(id)?.name || "Driver") +
          " · " +
          line,
      );
    else this.send("chat", line);
  }
  bonus(value) {
    if (
      !this.team ||
      !this.started ||
      value.run !== this.run ||
      !Number.isSafeInteger(value.points) ||
      value.points <= 0
    )
      return;
    if (this.host) this.broadcast("bonus", value);
    else this.send("bank", value);
  }
  feed(message) {
    if (this.host) this.broadcast("notice", message);
    else this.send("feed", message);
  }
  flash(a) {
    if (!a) return;
    if (this.host)
      this.broadcast("order", {
        key: a.key,
        dest: +!!a.dest,
        at: this.now + 150,
      });
    else this.send("flash", a);
  }
  start(settings, restart = false) {
    if (!this.host || (this.started && !restart)) return;
    this.started = true;
    this.contacts = new Map();
    this.team = !!settings.team;
    this.run = this.now + (this.peer ? 4500 : 3100);
    this.broadcast("start", {
      ...settings,
      restart,
      grid: [this.id, ...this.connections.keys()],
      condition: conditionKey(settings.condition),
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
      start: this.run,
    });
  }
}
