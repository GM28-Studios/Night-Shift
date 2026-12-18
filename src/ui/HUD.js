import { roster } from "../physics/VehiclePhysics.js";
import { Career, prices, lights, stages, catalog } from "../Career.js";
let store;
try {
  store = window.localStorage;
} catch {}
export const career = new Career(store);
export const $ = (id) => document.getElementById(id);
const el = (tag, text, parent) => {
  const o = document.createElement(tag);
  o.textContent = text;
  parent.append(o);
  return o;
};
export function defaults(s) {
  return {
    color: s.color,
    finish: 0,
    hood: false,
    wing: [0, 1, 1, 1, 0, 0, 0, 0][s.i],
    split: true,
    tint: 26,
    rim: 0,
    caliper: "#ff3828",
    ride: 40,
    camber: 2,
    lit: false,
    neon: "#23fff0",
    plate: "SHIFT",
    banner: "NIGHT SHIFT",
    lamp: 0,
  };
}
const panels = {
  Paint: [
    ["color", "Body paint", "color"],
    [
      "finish",
      "Finish",
      ["Gloss metallic", "Satin matte", "Midnight pearlescent", "Chrome wrap"],
    ],
    ["lit", "Neon underglow", "checkbox"],
    ["neon", "Glow color", "color"],
  ],
  Body: [
    ["hood", "Carbon fiber hood", "checkbox"],
    ["split", "Splitter & canards", "checkbox"],
    ["wing", "Rear aero", ["Ducktail", "GT swan-neck"]],
    ["tint", "Glass transmission %", 100, 5],
    ["plate", "License plate", "text", 8],
    ["banner", "Windshield banner", "text", 22],
  ],
  Wheels: [
    [
      "rim",
      "Rim style",
      ["5-spoke forged", "Deep-dish mesh", "Multi-spoke track"],
    ],
    ["caliper", "Brake calipers", "color"],
    ["ride", "Ride height · low → track", 80],
    ["camber", "Camber °", 10],
  ],
  Tune: [],
  Driver: [],
};
export class HUD {
  constructor(change) {
    this.change = change;
    let data;
    try {
      data = JSON.parse(localStorage.getItem("nightshift-v1"));
    } catch {}
    this.builds = roster.map((s, i) => ({
      ...defaults(s),
      ...data?.builds?.[i],
    }));
    $("nick").value = data?.nick || "Driver" + Math.floor(Math.random() * 999);
    $("nick").oninput = () => {
      this.save();
      this.refresh();
    };
    roster.forEach((s, i) => {
      const btn = el("button", "", $("cars"));
      el("small", "0" + (i + 1), btn);
      btn.append(s.make + " " + s.id);
      btn.onclick = () => this.select(i);
    });
    this.tab = "Paint";
    for (const key in panels)
      el("button", key, document.querySelector("nav")).onclick = () => {
        this.tab = key;
        this.panel();
      };
    $("career").onclick = () => {
      this.tab = "Driver";
      this.panel();
    };
    $("identity").onclick = $("career").onclick;
    $("route").onchange = () => this.panel();
    this.select(career.owned["car" + data?.i] ? data.i : 0);
  }
  get spec() {
    return roster[this.i];
  }
  get tune() {
    return this.builds[this.i];
  }
  save() {
    try {
      localStorage.setItem(
        "nightshift-v1",
        JSON.stringify({
          i: this.i,
          builds: this.builds,
          nick: $("nick").value,
        }),
      );
    } catch {
      $("saved").textContent = "SESSION ONLY";
    }
  }
  select(i) {
    this.i = i;
    const s = this.spec;
    $("make").textContent =
      "0" + (i + 1) + "　 /　 " + s.make + "　 •　 " + s.id;
    $("model").textContent = s.name;
    $("spec").textContent =
      s.engine + "　 /　 " + s.hp + " HP　 /　 " + s.mph + " MPH";
    [...$("cars").children].forEach((btn, j) =>
      btn.classList.toggle("on", i === j),
    );
    this.panel();
    this.save();
    this.change();
  }
  refresh() {
    const c = career;
    $("career").textContent =
      "LV " +
      c.level +
      "   ·   " +
      Math.floor(c.xp) +
      " XP   /   " +
      Math.floor(c.coins) +
      " COINS" +
      (c.heat ? "   •   HEAT " + c.heat + "/3" : "");
    $("identity").hidden = !this.owner;
    $("identity").textContent =
      "♛ [OWNER] " + $("nick").value + " • " + this.tune.plate;
    for (const [j, b] of [...$("cars").children].entries()) {
      b.textContent = roster[j].make + " " + roster[j].id;
      el("small", c.owned["car" + j] ? "OWNED" : prices[j] + " C", b);
    }
    for (const j of [3, 4])
      $("route").options[j].textContent =
        (j === 3 ? "A9 · Black Forest" : "Bay Bridge · Pacific") +
        (c.owned["map" + j] ? "" : " • " + catalog["map" + j] + " C");
  }
  panel() {
    const t = this.tune;
    document
      .querySelectorAll("nav button")
      .forEach((b) => b.classList.toggle("on", b.textContent === this.tab));
    const panel = $("options");
    panel.replaceChildren();
    this.refresh();
    const c = career,
      i = this.i;
    const button = (text, act, price = 0) => {
      const b = el("button", text + (price ? " · " + price + " C" : ""), panel);
      b.className = "purchase";
      b.disabled = price > c.coins;
      b.onclick = () => {
        act();
        this.save();
        this.change();
        this.panel();
      };
      return b;
    };
    const buy = (key, title) => button(title, () => c.buy(key), catalog[key]);
    if (c.unsaved) el("p", "Storage unavailable · Session only", panel);
    if (c.heat) {
      el(
        "p",
        c.banned
          ? "Party suspended · Finish a clean timed solo run of 1 km or more, or clear your record."
          : "Party heat " + c.heat + "/3",
        panel,
      );
      buy("clear", "Clear record");
    }
    const route = "map" + $("route").value;
    if (catalog[route] && !c.owned[route]) buy(route, "Unlock route");
    if (!c.owned["car" + i]) {
      buy("car" + i, "Unlock " + this.spec.name);
      el(
        "p",
        "Preview only · Earn coins in the BMW or another owned car.",
        panel,
      );
    }
    if (this.tab === "Tune") {
      if (!c.owned["car" + i]) return;
      const levels = c.upgrades[i] || [0, 0, 0];
      ["Engine & Turbo", "Suspension & Tires", "Transmission & Aero"].forEach(
        (title, k) => {
          const n = levels[k];
          el("label", title + " · " + (n ? "Stage " + n : "Stock"), panel);
          const bar = el("progress", "", panel);
          bar.max = 3;
          bar.value = n;
          el(
            "small",
            [
              "+3% speed · +4.5% acceleration",
              "+7% grip · faster lane changes",
              "45 ms faster shifts · steadier at speed",
            ][k],
            panel,
          );
          if (n < 3)
            button("Buy stage " + (n + 1), () => c.upgrade(i, k), stages[n]);
        },
      );
      el(
        "p",
        "Stage 1 · 300 C   /   Stage 2 · 700 C   /   Stage 3 · 1400 C",
        panel,
      );
    }
    if (this.tab === "Driver") {
      el("label", "Persona", panel);
      const a = el("select", "", panel);
      for (const name of [
        "The Surgeon · smooth steering, wider passes",
        "Adrenaline Junkie · +1 multiplier per event",
        "Night Owl · +25% Midnight rewards",
      ])
        el("option", name, a);
      a.selectedIndex = c.persona;
      a.onchange = () => {
        c.persona = a.selectedIndex;
        c.save();
        this.change();
      };
      if (c.owned.night) el("label", "Midnight Protocol · Owned", panel);
      else buy("night", "Midnight Protocol");
      el("p", "N · Midnight for 30s · 1.5× rewards · 90s recharge", panel);
      if (this.owner) {
        el("label", "Owner panel", panel);
        button("Grant 10,000 test coins", () => {
          c.coins += 10000;
          c.save();
        });
        button("Reset recharge", () => {
          c.ready = c.end = 0;
          c.save();
        });
      }
    }
    if (this.tab === "Paint") {
      el("label", "Headlights & DRLs", panel);
      const a = el("select", "", panel);
      [
        "OEM Xenon White",
        "8000K Ice Blue",
        "Golden Yellow GT",
        "Demon Crimson",
        "Electric Violet",
      ].forEach((name, j) =>
        el(
          "option",
          name +
            (c.owned["light" + j] ? "" : " · " + catalog["light" + j] + " C"),
          a,
        ),
      );
      a.selectedIndex = t.lamp;
      const b = button("Unlock & equip", () => {
        if (c.buy("light" + a.selectedIndex)) t.lamp = a.selectedIndex;
      });
      b.hidden = true;
      a.onchange = () => {
        const j = a.selectedIndex;
        b.hidden = !!c.owned["light" + j];
        b.disabled = c.coins < catalog["light" + j];
        if (b.hidden) {
          t.lamp = j;
          this.save();
          this.change();
        }
      };
    }
    document.querySelector("aside").scrollTop = 0;
    for (const [key, name, type, extra] of panels[this.tab]) {
      const l = el("label", name, panel),
        range = typeof type === "number",
        select = Array.isArray(type),
        check = type === "checkbox";
      const out = el("output", "", l),
        a = el(select ? "select" : "input", "", l);
      a.id = key;
      if (select) type.forEach((v, j) => (el("option", v, a).value = j));
      else a.type = range ? "range" : type;
      if (range) {
        a.min = extra || 0;
        a.max = type;
        out.value = t[key];
      }
      if (type === "text") a.maxLength = extra;
      if (key === "banner") {
        const list = el("datalist", "", panel);
        list.id = "decals";
        for (const text of ["NO HESI", "NIGHT RUNNER", "STATIC", "NIGHT SHIFT"])
          el("option", text, list).value = text;
        a.setAttribute("list", "decals");
      }
      if (check) {
        a.checked = t[key];
        l.prepend(a);
      } else a.value = t[key];
      a.oninput = () => {
        t[key] = check ? a.checked : range || select ? +a.value : a.value;
        if (range) out.value = t[key];
        this.refresh();
        this.save();
        if (this.tab !== "Tune") this.change();
      };
      if (key === "color") {
        const row = el("div", "", panel);
        row.className = "choices";
        for (const color of [
          "#53e6c9",
          "#ff344a",
          "#ff8429",
          "#dec64c",
          "#8561ff",
          "#367bff",
          "#ecf5ff",
          "#12131c",
        ]) {
          const btn = el("button", "", row);
          btn.title = color;
          btn.style.background = color;
          btn.classList.toggle("on", color === t.color);
          btn.onclick = () => {
            a.value = color;
            a.oninput();
            this.panel();
          };
        }
      }
    }
  }
  show(text, feed = false) {
    const o = el("div", text, $(feed ? "feed" : "events"));
    setTimeout(() => o.remove(), feed ? 3600 : 1450);
  }
  board(people) {
    const list = [...people.values()].sort((a, b) => b.score - a.score);
    const key = JSON.stringify(list);
    if (key === this.key) return;
    this.key = key;
    for (const id of ["members", "board", "podium"]) {
      const panel = $(id);
      panel.replaceChildren();
      el("small", "Crew standings　 " + list.length + " / 4", panel);
      list.forEach((d, i) => {
        const row = el("div", "", panel);
        row.className = "driver";
        el("b", i + 1 + "　" + d.name + " · " + d.model + "　", row);
        if (d.owner) el("span", "♛ [OWNER] ", row).className = "crown";
        el("em", d.plate, row);
        el(
          "div",
          d.mph +
            " MPH　" +
            d.mult +
            "×　" +
            d.score.toLocaleString() +
            " PTS　" +
            d.status,
          row,
        );
      });
    }
  }
  tick(p, c, seconds) {
    $("speed").firstElementChild.textContent = Math.round(p.v * 2.23694);
    $("speed").querySelector("div").textContent =
      "G" + p.gear + "　 /　 " + (p.d / 1609.344).toFixed(2) + " MI";
    $("speed").querySelector("progress").value = p.rpm;
    $("combo").style.setProperty("--pct", c.time * 20 + "%");
    $("combo").firstElementChild.textContent = c.mult + "×";
    $("bank").textContent =
      "+" +
      c.chain.toLocaleString() +
      " LIVE\n" +
      c.total.toLocaleString() +
      " BANKED";
    $("timer").textContent =
      seconds === Infinity
        ? "∞"
        : Math.floor(seconds / 60) +
          ":" +
          String(seconds % 60).padStart(2, "0");
  }
}
