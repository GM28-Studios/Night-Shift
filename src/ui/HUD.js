import { testerProfile } from "../QA.js";
import { matches } from "../cars/CarCatalog.js";
import { measurements } from "../physics/VehiclePhysics.js";
import { visors } from "../cars/CarBuilder.js";
import { plateText, globalClaim } from "../network/PlateRegistry.js";
import { plateEndpoint } from "../config.js";
import { rank, stacked } from "../network/Session.js";
import { roster, vehicle, nitroLevel } from "../physics/VehiclePhysics.js";
import {
  Career,
  prices,
  lights,
  stages,
  catalog,
  GARAGE_SAVE_KEY,
} from "../Career.js";
let store;
let tester = false;
try {
  const url = new URL(window.location.href);
  const profile = testerProfile(
    url,
    window.sessionStorage,
    window.localStorage,
  );
  ({ storage: store, enabled: tester } = profile);
} catch {}
export const career = new Career(store, tester);
export const $ = (id) => document.getElementById(id);
const stockName = () => "Driver" + Math.floor(Math.random() * 999);
const el = (tag, text, parent) => {
  const o = document.createElement(tag);
  o.textContent = text;
  parent.append(o);
  return o;
};
export function defaults(s) {
  return {
    color: s.color,
    kit: 0,
    finish: 0,
    swap: 0,
    blower: false,
    exhaust: 0,
    livery: 0,
    ink: "#f1f7ff",
    cleanGlass: false,
    hood: ["black", "camaro"].includes(s.detail),
    wing: s.wing,
    split: true,
    tint: 26,
    rim: s.detail === "rally" ? 3 : 0,
    caliper: "#ff3828",
    ride: 40,
    camber: 2,
    lit: false,
    neon: "#23fff0",
    plate: "SHIFT",
    visor: 1,
    shell: 0,
    accent: "#ff395a",
    banner: "NIGHT SHIFT",
    lamp: 0,
  };
}
export function restoreBuilds(data) {
  return roster.map((s, i) => {
    const base = defaults(s);
    const saved = i === 8 && !data?.garageVersion ? null : data?.builds?.[i];
    for (const k in base)
      if (typeof saved?.[k] === typeof base[k]) base[k] = saved[k];
    return base;
  });
}
const panels = {
  Paint: [
    [
      "livery",
      "Vinyl",
      [
        "Solid paint",
        "Dual center racing stripes",
        "Side flames",
        "疾走 · Street decals",
        "Two-tone roof & hood",
        "Geometric camo",
      ],
    ],
    ["ink", "Decal color", "color"],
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
    [
      "swap",
      "Engine swap",
      [
        "Original engine",
        "Twin-Turbo I6",
        "High-Revving Flat-6",
        "Naturally Aspirated V10",
        "Supercharged V8",
      ],
    ],
    ["blower", "Exposed V8 blower", "checkbox"],
    [
      "exhaust",
      "Exhaust",
      [
        "Factory",
        "Quad titanium burnt",
        "Dual oval RS",
        "Center-exit exotic",
        "Straight-pipe blast",
      ],
    ],
    ["cleanGlass", "No Banner (Clean Glass)", "checkbox"],
    ["hood", "Carbon fiber hood", "checkbox"],
    ["split", "Splitter & canards", "checkbox"],
    [
      "kit",
      "Body kit",
      [
        "Stock OEM",
        "Street Carbon",
        "Widebody Flare",
        "Time Attack / GT Track",
      ],
    ],
    ["wing", "Rear aero", ["Ducktail", "GT swan-neck"]],
    ["tint", "Glass transmission %", 100, 5],
    ["plate", "License plate", "text", 8],
    ["banner", "Windshield banner", "text", 22],
  ],
  Wheels: [
    [
      "rim",
      "Rim style",
      ["5-spoke forged", "Deep-dish mesh", "Multi-spoke track", "Rally gold"],
    ],
    ["caliper", "Brake calipers", "color"],
    ["ride", "Ride height · low → track", 80],
    ["camber", "Camber °", 10],
  ],
  Tune: [],
  Driver: [
    ["visor", "Helmet visor", visors.map(([name]) => name)],
    [
      "shell",
      "Helmet shell",
      ["Carbon Weave", "Gloss White", "Matte Black", "Custom Accent"],
    ],
    ["accent", "Helmet accent", "color"],
  ],
};
export class HUD {
  constructor(change) {
    this.change = change;
    this.badge = true;
    try {
      this.badge = sessionStorage.getItem("shift-badge") !== "hidden";
    } catch {}
    let data;
    try {
      data = JSON.parse(store?.getItem(GARAGE_SAVE_KEY));
    } catch {}
    this.builds = restoreBuilds(data);
    this.plate = data?.plate ?? data?.builds?.[data.i]?.plate ?? "SHIFT";
    for (const build of this.builds) build.plate = this.plate;
    $("nick").value = data?.nick || stockName();
    $("nick").oninput = () => {
      this.save();
      this.refresh();
    };
    this.group = "all";
    for (const [id, name] of Object.entries({
      all: "All Cars",
      owned: "Owned",
      street: "Street / Sport",
      euro: "JDM / Euro",
      muscle: "Muscle",
      super: "Supercars",
      hyper: "Hypercars",
    })) {
      const b = el("button", name, $("filters"));
      b.dataset.group = id;
      b.onclick = () => {
        this.group = id;
        this.refresh();
        $("cars").scrollTop = 0;
      };
    }
    for (const s of roster) {
      const b = el("button", "", $("cars"));
      b.title = s.make + " " + s.name;
      el("small", "", b);
      const pic = el("canvas", "", b);
      pic.width = 320;
      pic.height = 160;
      el("b", s.short || s.name, b);
      b.onclick = () => this.select(s.i);
      b.ondblclick = () => this.enterBay?.();
    }
    $("customize").onclick = () => this.enterBay();
    $("choose").onclick = () => {
      if (career.access["car" + this.i]) $("drive").click();
      else if (career.buy("car" + this.i)) {
        this.clickFX?.();
        this.panel();
        this.save();
        this.change();
      }
    };
    this.tab = "Paint";
    for (const key in panels)
      el("button", key, document.querySelector("nav")).onclick = () => {
        this.tab = key;
        this.panel();
      };
    $("career").onclick = () => {
      this.enterBay?.();
      this.tab = "Driver";
      this.panel();
    };
    $("identity").onclick = $("career").onclick;
    $("route").onchange = () => this.panel();
    this.savedSlot = roster[data?.i] ? data.i : undefined;
    this.select(career.access["car" + data?.i] ? data.i : 0);
  }
  resetStock() {
    career.resetStock();
    this.builds = roster.map(defaults);
    this.savedSlot = 0;
    this.assignment = null;
    this.claim = null;
    this.plate = this.builds[0].plate;
    $("nick").value = stockName();
    if (!$("route").disabled) $("route").value = "0";
    this.select(0);
    this.onStockReset?.();
    this.show("Stock save restored", true);
  }
  get activePlate() {
    return this.assignment || plateText(this.plate);
  }
  assignPlate(row, party) {
    const requested = plateText(this.plate);
    const next = party
      ? row?.requested === requested
        ? row.plate
        : this.assignment
      : null;
    const message =
      row?.requested === requested && next && next !== requested
        ? "Plate [" + requested + "] is already claimed in this lobby"
        : "";
    if (message && message !== $("duplicate").textContent)
      this.show(message, true);
    $("duplicate").textContent = message;
    if (this.assignment !== next) {
      this.assignment = next;
      this.change();
      this.refresh();
    }
    this.waiting = party && row?.requested !== requested;
    this.claimStatus();
  }
  claimStatus() {
    const el = $("claimStatus");
    if (!el) return;
    const text = this.activePlate;
    const status = this.claim?.text === text ? this.claim.status : null;
    el.textContent =
      text +
      " · " +
      (this.waiting
        ? "Waiting for host"
        : text !== plateText(this.plate)
          ? "Temporary party plate"
          : status === "verified"
            ? "1 OF 1 VERIFIED · GLOBAL"
            : status === "taken"
              ? "Globally claimed by another driver"
              : status === "pending"
                ? "Checking registry…"
                : status === "offline"
                  ? "Registry unavailable · local only"
                  : this.assignment
                    ? "1 OF 1 VERIFIED · ROOM"
                    : "Local plate");
  }
  get spec() {
    return vehicle({ ...this.tune, i: this.i });
  }
  get tune() {
    return this.builds[this.i];
  }
  save() {
    try {
      store?.setItem(
        GARAGE_SAVE_KEY,
        JSON.stringify({
          garageVersion: 2,
          i: this.i,
          plate: this.plate,
          builds: this.builds,
          nick: $("nick").value,
        }),
      );
    } catch {
      $("saved").textContent = "SESSION ONLY";
    }
    this.onSave?.();
  }
  select(i) {
    this.i = i;
    this.describe();
    this.panel();
    this.save();
    this.change();
  }
  describe() {
    const i = this.i;
    const s = this.spec;
    $("make").textContent =
      String(i + 1).padStart(2, "0") + "　 /　 " + s.make + "　 •　 " + s.id;
    $("model").textContent = s.name;
    $("spec").textContent =
      s.engine + "　 /　 " + s.hp + " HP　 /　 " + s.mph + " MPH";
    [...$("cars").children].forEach((btn, j) =>
      btn.classList.toggle("on", i === j),
    );
  }
  refresh() {
    this.galleryRevision = (this.galleryRevision || 0) + 1;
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
    $("crewBadge").hidden = !c.crew;
    $("crewBadge").textContent = c.crew
      ? "[" + c.crew.tag + "] " + $("nick").value
      : "";
    $("crewBadge").style.color = c.crew?.color || "";
    $("testerBadge").hidden = !career.tester;
    $("identity").hidden = !this.owner || !this.badge;
    $("identity").textContent =
      "♛ [OWNER] " + $("nick").value + " • " + this.activePlate;

    for (const b of $("filters").children)
      b.classList.toggle("on", this.group === b.dataset.group);
    let count = 0;
    for (const s of roster) {
      const b = $("cars").children[s.i],
        owned = c.access["car" + s.i];
      b.hidden = !matches(s, this.group, c.access);
      if (!b.hidden) count++;
      b.firstChild.textContent =
        (s.tech ? "SPECIAL TECH · " : "") +
        (!s.price ? "STARTER" : owned ? "OWNED" : "▣ " + s.price + " C");
      b.classList.toggle("locked", !owned);
      b.setAttribute("aria-pressed", this.i === s.i);
    }
    $("carCount").textContent =
      String(count).padStart(2, "0") + " / " + roster.length;
    const i = this.i,
      s = this.spec,
      owned = c.access["car" + i];
    $("choose").textContent = owned
      ? "Drive / Select"
      : "Unlock for " + prices[i].toLocaleString() + " coins";
    $("choose").disabled = owned ? $("drive").disabled : c.coins < prices[i];
    $("power").textContent = [s.engine, s.drive, s.tech]
      .filter(Boolean)
      .join(" · ");
    const techDescription = $("techDescription");
    techDescription.textContent = s.techDescription ?? "";
    techDescription.hidden = !s.techDescription;
    $("inspectName").textContent = s.name;
    $("inspectMake").textContent = s.make + "   /   " + s.id;
    const key = [i, this.tune.swap, ...c.levels(i)].join("-");
    if (this.lastStats === key) return;
    this.lastStats = key;
    const stats = measurements(s, c.levels(i));
    $("stats").replaceChildren();
    ["Top speed", "0–60 MPH", "Handling", "Braking"].forEach((label, k) => {
      const row = el("div", label, $("stats"));
      const bar = el("span", "", row);
      bar.style.setProperty(
        "--fill",
        Math.min(
          100,
          (k === 1 ? 1.6 / stats[k] : stats[k] / [290, 1, 1.55, 28][k]) * 100,
        ) + "%",
      );
      el(
        "b",
        stats[k].toFixed([1, 2, 2, 1][k]) + [" MPH", " s", " grip", " m/s²"][k],
        row,
      );
    });
    for (const j of [3, 4])
      $("route").options[j].textContent =
        (j === 3 ? "A9 · Black Forest" : "Bay Bridge · Pacific") +
        (c.access["map" + j] ? "" : " • " + catalog["map" + j] + " C");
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
        this.clickFX?.();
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
    if (catalog[route] && !c.access[route]) buy(route, "Unlock route");
    if (!c.access["car" + i]) {
      buy("car" + i, "Unlock " + this.spec.name);
      el(
        "p",
        "Preview only · Earn coins in the BMW or another owned car.",
        panel,
      );
    }
    if (this.tab === "Tune") {
      if (!c.access["car" + i]) return;
      const levels = c.levels(i);
      [
        "Engine & Turbo",
        "Suspension & Tires",
        "Transmission & Aero",
        "Brakes",
      ].forEach((title, k) => {
        const n = levels[k];
        el("label", title + " · " + (n ? "Stage " + n : "Stock"), panel);
        const bar = el("progress", "", panel);
        bar.max = 5;
        bar.value = n;
        el(
          "small",
          [
            "+3% speed · +4.5% acceleration",
            "+4.5% response · better wet grip",
            "Faster shifts · steadier at speed",
            "Larger rotors · shorter stops · less fade",
          ][k],
          panel,
        );
        if (n < 5)
          button("Buy stage " + (n + 1), () => c.upgrade(i, k), stages[n]);
      });
      el("p", stages.join(" / ") + " C", panel);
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
      if (!document.body.classList.contains("lite"))
        button("Crew Partners", () => {
          $("partnersPanel").open = true;
          $("lobby").showModal();
        });
      if (!c.access.nitro) buy("nitro", "Nitrous · Shift");
      else el("label", "Nitrous · Shift · Owned", panel);
      if (c.access.night) el("label", "Midnight Protocol · Owned", panel);
      else buy("night", "Midnight Protocol");
      el("p", "N · Midnight for 30s · 1.5× rewards · 90s recharge", panel);
      if (this.owner) {
        el("label", "Owner panel", panel);
        const toggle = (title, enabled, action) => {
          const label = el("label", title, panel);
          label.className = "ownerControl";
          const check = document.createElement("input");
          check.type = "checkbox";
          check.setAttribute("role", "switch");
          check.checked = enabled;
          label.prepend(check);
          check.onchange = () => {
            const scroller = document.querySelector("aside"),
              scroll = scroller.scrollTop;
            action(check.checked);
            this.panel();
            this.change();
            this.onIdentity?.();
            scroller.scrollTop = scroll;
          };
        };
        toggle(
          "Owner Mode · " + (c.full ? "Active" : "Disabled"),
          c.full,
          (on) => {
            c.full = on;
            c.standardProgression = !on;
            c.save();
            if (!on && !c.access["car" + this.i]) this.select(0);
            if (
              !on &&
              !$("route").disabled &&
              +$("route").value >= 3 &&
              !c.access["map" + $("route").value]
            )
              $("route").value = 0;
          },
        );
        toggle(
          "Show [OWNER] Badge · " + (this.badge ? "Visible" : "Hidden"),
          this.badge,
          (on) => {
            this.badge = on;
            try {
              sessionStorage.setItem("shift-badge", on ? "visible" : "hidden");
            } catch {}
          },
        );
        if (c.full) {
          button("Grant 10,000 test coins", () => {
            c.coins += 10000;
            c.save();
          });
          button("Reset recharge", () => {
            c.ready = c.end = 0;
            c.save();
          });
        }
        const resetLabel = "Reset Save / Back to Stock";
        const reset = el("button", resetLabel, panel);
        reset.className = "purchase";
        reset.type = "button";
        let armedUntil = 0,
          cancel;
        reset.onclick = (event) => {
          if (event.detail > 1) return;
          clearTimeout(cancel);
          if (performance.now() < armedUntil) {
            reset.disabled = true;
            this.resetStock();
            return;
          }
          armedUntil = performance.now() + 8000;
          reset.textContent = "Click again to confirm reset";
          cancel = setTimeout(() => {
            armedUntil = 0;
            reset.textContent = resetLabel;
          }, 8000);
        };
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
            (c.access["light" + j] ? "" : " · " + catalog["light" + j] + " C"),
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
        b.hidden = !!c.access["light" + j];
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
      if (this.spec.tech && this.spec.detail !== "r8" && key === "wing") {
        el("label", this.spec.tech + " · G / Shift", panel);
        continue;
      }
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
      if (type === "text" && key !== "plate") a.maxLength = extra;
      if (key === "plate") {
        el("small", "", panel).id = "claimStatus";
        this.claimStatus();
        if (plateEndpoint) {
          const claim = el("button", "Claim globally", panel);
          claim.className = "purchase";
          claim.onclick = async () => {
            const text = this.activePlate;
            if (text !== plateText(this.plate))
              return this.show("Choose a unique party plate first", true);
            const record = (this.claim = { text, status: "pending" });
            this.claimStatus();
            try {
              record.status = await globalClaim(text);
            } catch {
              record.status = "offline";
            }
            this.claimStatus();
          };
        }
      }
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
        if (type !== "text") this.clickFX?.();
        t[key] = check ? a.checked : range || select ? +a.value : a.value;
        if (key === "plate") {
          a.value = Array.from(a.value).slice(0, 8).join("");
          this.plate = t.plate = a.value;
          this.claimStatus();
          for (const build of this.builds) build.plate = this.plate;
        }
        if (key === "blower" && t.blower) {
          t.swap = 4;
          $("swap").value = 4;
        }
        if (key === "swap" && t.swap !== 4) {
          t.blower = false;
          $("blower").checked = false;
        }
        if (key === "swap" || key === "blower") this.describe();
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
  clearEvents() {
    for (const node of $("events").children) clearTimeout(node.dismiss);
    this.pending = [];
    $("events").replaceChildren();
  }
  pauseStats(player, combo, session) {
    const values = [
      ["Current score", (combo.total + combo.chain).toLocaleString()],
      ["Active combo", combo.mult + "×"],
      ["Top speed", Math.round(player.peakSpeed / 0.44704) + " MPH"],
      ["Near misses", combo.nearMissCount],
      ["Route", $("route").options[session.route]?.textContent.split(" • ")[0]],
      [
        "Weather",
        $("condition").selectedOptions[0]?.textContent.split(" · ")[0],
      ],
    ];
    const list = $("pauseStats");
    const signature = JSON.stringify(values);
    if (list.dataset.signature === signature) return;
    list.dataset.signature = signature;
    list.replaceChildren();
    for (const [label, value] of values) {
      const cell = el("div", "", list);
      el("dt", label, cell);
      el("dd", String(value), cell);
    }
  }
  graphicsToast() {
    const results = $("results");
    const toast = el(
      "div",
      "Graphics auto-tuned for smoother FPS on your device · Change anytime in Settings",
      results.open ? results : $("garage"),
    );
    toast.className = "glass graphicsToast";
    toast.setAttribute("role", "status");
    const move = () => $("garage").append(toast);
    if (results.open) results.addEventListener("close", move, { once: true });
    setTimeout(() => {
      results.removeEventListener("close", move);
      toast.remove();
    }, 5000);
  }
  show(text, feed = false, tier = "") {
    if (feed) {
      const line = el("div", text, $("feed"));
      setTimeout(() => line.remove(), 3600);
      return;
    }
    this.pending ??= [];
    const previous = this.pending.at(-1);
    if (previous && previous.text === text) previous.count++;
    else this.pending.push({ text, tier, count: 1 });
    if (this.pending.length > 3) {
      const index = this.pending.findIndex((item) => item.tier === "common");
      this.pending.splice(Math.max(0, index), 1);
    }
    this.displayNext();
  }
  displayNext() {
    const panel = $("events");
    if (!this.pending.length || panel.childElementCount >= 2) return;
    const item = this.pending.shift();
    const node = el(
      "div",
      item.text + (item.count > 1 ? " ×" + item.count : ""),
      panel,
    );
    node.className = item.tier;
    node.dismiss = setTimeout(() => {
      node.remove();
      this.displayNext();
    }, 1450);
  }
  board(people, team) {
    const list = rank(people),
      key = JSON.stringify([team, list]);
    if (key === this.key) return;
    this.key = key;
    const total = list.reduce((sum, d) => sum + d.points, 0);
    for (const id of ["members", "board", "podium"]) {
      const panel = $(id),
        prior = new Map(
          [...panel.querySelectorAll(".driver")].map((row) => [
            row.dataset.id,
            row.getBoundingClientRect().top,
          ]),
        );
      panel.replaceChildren();
      el(
        "small",
        team
          ? "Team " +
              total.toLocaleString() +
              " PTS · " +
              Math.max(1, stacked(people)) +
              "× Team Combo"
          : "Session points · " + list.length + "/4",
        panel,
      );
      list.forEach((d, i) => {
        const row = el("div", "", panel);
        row.className = "driver";
        row.dataset.id = d.id;
        el("b", "#" + (i + 1) + " ", row);
        if (d.crew)
          el("span", "[" + d.crew.tag + "] ", row).style.color = d.crew.color;
        if (d.tester && !d.owner)
          el("span", "[TESTER] ", row).className = "tester";
        if (d.owner) el("span", "♛ [OWNER] ", row).className = "crown";
        el("b", d.name + " · " + d.model + " ", row);
        el("em", d.plate, row);
        const detail = el("div", d.mph + " MPH · " + d.status + "　", row);
        el("b", d.mult + "×　" + d.points.toLocaleString() + " PTS", detail);
        const delta = prior.get(d.id) - row.getBoundingClientRect().top;
        if (delta)
          row.animate(
            [
              { transform: "translateY(" + delta + "px)" },
              { transform: "translateY(0)" },
            ],
            160,
          );
      });
    }
  }
  tick(p, c, seconds) {
    $("speed").firstElementChild.textContent = Math.round(
      Math.abs(p.v) * 2.23694,
    );
    $("speed").querySelector("div").textContent =
      (p.v < 0 ? "R" : p.v < 0.1 ? "N" : "G" + p.gear) +
      "　 /　 " +
      (p.d / 1609.344).toFixed(2) +
      " MI";
    $("speed").querySelector("progress").value = p.rpm;
    const coverage = c.seen
      .map((t) => (c.clock - t <= 9 ? "▰" : "▱"))
      .join(" ");
    $("flow").textContent = coverage + "　" + c.flow + "× FLOW";
    const ala = $("ala");
    ala.hidden = !p.spec.tech;
    if (!ala.hidden) {
      ala.dataset.mode = p.lowDrag
        ? "drag"
        : p.wingAngle > 0.35
          ? "load"
          : "auto";
      ala.textContent =
        p.spec.detail === "r8"
          ? p.launch
            ? "QUATTRO · LAUNCH"
            : "QUATTRO · GRIP"
          : p.spec.detail === "spyder" && p.launch
            ? "HYBRID · E-BOOST"
            : p.spec.i !== 9
              ? (p.spec.detail === "huayra" ? "QUAD FLAPS" : "REAR WING") +
                (p.wingAngle > 0.35
                  ? " · AIRBRAKE"
                  : p.wingAngle > 0.12
                    ? " · DEPLOYED"
                    : " · AUTO")
              : p.lowDrag
                ? "ALA ACTIVE · LOW DRAG"
                : p.wingAngle > 0.7
                  ? "ALA · AIRBRAKE"
                  : p.wingAngle > 0.35
                    ? "ALA · DOWNFORCE"
                    : "G · ALA AUTO";
    }
    $("nitrous").hidden = !p.tune.nitro;
    const fill = nitroLevel(p);
    $("chargeArc").style.strokeDashoffset = 100 * (1 - fill);
    $("nitrous").classList.toggle("cooling", !!p.recharge && !p.nitro);
    $("boostText").textContent = p.nitro
      ? "BOOST " + p.nitro.toFixed(1)
      : p.recharge
        ? "N₂O · " + Math.ceil(p.recharge) + "s"
        : "SHIFT · N₂O";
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
