import { prices } from "./cars/CarCatalog.js";
export { prices };
export const stages = [300, 700, 1400, 2500, 4200];
export const lights = ["#bceaff", "#50ceff", "#ffcb36", "#ff1840", "#ad55ff"];
export const catalog = {
  nitro: 100,
  night: 900,
  map3: 1400,
  map4: 2000,
  clear: 400,
};
prices.forEach((price, i) => (catalog["car" + i] = price));
lights.forEach((_, i) => (catalog["light" + i] = i * 100));
const allItems = Object.fromEntries(
  Object.keys(catalog)
    .filter((k) => k !== "clear")
    .map((k) => [k, true]),
);
export const GARAGE_SAVE_KEY = "nightshift-v1";
const stockCareer = () => ({
  garageVersion: 2,
  coins: 0,
  xp: 0,
  level: 1,
  heat: 0,
  persona: 0,
  crew: null,
  owned: { car0: true, car1: true, car6: true, light0: true },
  upgrades: {},
  ready: 0,
  end: 0,
  standardProgression: false,
});
export class Career {
  constructor(storage, tester = false) {
    this.tester = tester;
    this.storage = storage;
    this.unsaved = !storage;
    let saved;
    try {
      saved = JSON.parse(storage?.getItem("shift-career"));
    } catch {}
    const initial = stockCareer();
    for (const key of Object.keys(initial))
      this[key] = saved?.[key] ?? initial[key];
    if (saved && !saved.garageVersion) {
      delete this.owned.car8;
      delete this.upgrades[8];
      this.save();
    }
    if (tester && !saved?.tester) {
      this.coins += 50000;
      this.save();
    }
    for (const levels of Object.values(this.upgrades)) levels[3] ??= 0;
    Object.assign(this.owned, { car0: true, car1: true, car6: true });
    Object.defineProperty(this, "full", { value: false, writable: true });
  }
  resetStock() {
    Object.assign(this, stockCareer(), {
      full: false,
      standardProgression: true,
    });
    try {
      this.storage?.removeItem(GARAGE_SAVE_KEY);
    } catch {
      this.unsaved = true;
    }
    this.save();
  }
  get access() {
    return this.full
      ? allItems
      : this.tester
        ? { ...this.owned, map3: true, map4: true }
        : this.owned;
  }
  levels(i) {
    return this.full ? [5, 5, 5, 5] : this.upgrades[i] || [0, 0, 0, 0];
  }
  save() {
    try {
      this.storage?.setItem(
        "shift-career",
        JSON.stringify({ ...this, storage: undefined, unsaved: undefined }),
      );
    } catch {
      this.unsaved = true;
    }
  }
  get banned() {
    return this.heat >= 3;
  }
  buy(key) {
    const price = catalog[key];
    if (!Number.isInteger(price) || this.owned[key] || price > this.coins)
      return false;
    if (key === "clear") {
      if (!this.heat) return false;
      this.heat = 0;
    } else this.owned[key] = true;
    this.coins -= price;
    this.save();
    return true;
  }
  upgrade(i, k) {
    if (!this.owned["car" + i] || ![0, 1, 2, 3].includes(k)) return false;
    const levels = (this.upgrades[i] ??= [0, 0, 0, 0]),
      price = stages[levels[k]];
    if (!price || price > this.coins) return false;
    levels[k]++;
    this.coins -= price;
    this.save();
    return true;
  }
  award(base, now = Date.now()) {
    const value =
      base * (now < this.end ? (this.persona === 2 ? 1.875 : 1.5) : 1);
    this.xp += value;
    const level = 1 + Math.floor(this.xp / 500);
    this.coins += value * 0.5 + (level - this.level) * 200;
    this.level = level;
    this.save();
  }
  activate(now = Date.now()) {
    if (!this.access.night || now < this.ready) return false;
    this.end = now + 30000;
    this.ready = this.end + 90000;
    this.save();
    return true;
  }
  penalty() {
    this.heat = Math.min(3, this.heat + 1);
    this.save();
  }
  complete(cleanSolo) {
    if (cleanSolo) this.heat = 0;
    this.end = 0;
    this.save();
  }
}
