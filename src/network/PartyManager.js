import { Peer } from "peerjs";
const prefix = "slipstream-ns-v1-";
const clean = (s, n) => String(s ?? "").slice(0, n);
function driver(p) {
  const d = {};
  for (const k of ["name", "model", "plate", "status"]) d[k] = clean(p[k], 30);
  for (const k of ["mph", "score", "mult"])
    d[k] = Math.max(0, Math.min(1e10, Number(p[k]) || 0));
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
    this.connections.clear();
    this.people.clear();
    clearTimeout(this.timeout);
  }
  connect(code) {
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
        this.connections.set(id, c);
        if (this.owner) c.send({ type: "hello", value: this.code });
      });
      c.on("data", (m) => {
        if (this.peer !== peer || this.connections.get(id) !== c || !m) return;
        const { type, value: v } = m;
        if (this.owner) {
          if (type === "ping") c.send({ type: "pong", value: [v, Date.now()] });
          if (type === "stats" && v) this.people.set(id, driver(v));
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
          if (type === "board" && Array.isArray(v))
            this.people = new Map(
              v.slice(0, 4).map(([k, d]) => [k, driver(d)]),
            );
          if (type === "start") this.started = true;
          if (type === "garage") this.started = false;
          if (
            [
              "start",
              "garage",
              "finish",
              "notice",
              "order",
              "settings",
            ].includes(type)
          )
            this.event(type, v);
        }
      });
      c.on("close", () => {
        if (this.peer !== peer || this.connections.get(id) !== c) return;
        this.connections.delete(id);
        this.people.delete(id);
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
  stats(d) {
    if (this.host) {
      this.people.set(this.id, d);
      this.send("board", [...this.people]);
    } else this.send("stats", d);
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
  start(settings) {
    if (!this.host || this.started) return;
    this.started = true;
    this.broadcast("start", {
      ...settings,
      seed: crypto.getRandomValues(new Uint32Array(1))[0],
      start: this.now + (this.peer ? 4500 : 3100),
    });
  }
}
