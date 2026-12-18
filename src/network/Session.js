export function crewProfile(data) {
  const tag = String(data?.tag || "")
    .trim()
    .toUpperCase();
  const name = String(data?.name || "")
    .trim()
    .slice(0, 22);
  if (!/^[A-Z]{3,4}$/.test(tag) || !name) return null;
  return {
    tag,
    name,
    color: /^#[0-9a-f]{6}$/i.test(data.color) ? data.color : "#86ffe1",
  };
}
export function rank(people) {
  return [...people]
    .map(([id, d]) => ({ ...d, id, points: d.score + (d.live || 0) }))
    .sort((a, b) => b.points - a.points || a.id.localeCompare(b.id));
}
export function stacked(people, exclude) {
  let total = 0;
  for (const [id, d] of people)
    if (id !== exclude && d.live > 0) total += d.mult;
  return total;
}
export function mountSocial(party, hud, career) {
  const get = (id) => document.getElementById(id);
  const form = get("crewForm");
  function adopt(group) {
    career.crew = group;
    career.save();
    refreshCrew();
  }
  function refreshCrew() {
    const group = crewProfile(career.crew);
    hud.refresh();
    get("tag").value = group?.tag || "";
    get("crewName").value = group?.name || "";
    get("emblem").value = group?.color || "#86ffe1";
    get("currentCrew").textContent = group
      ? "[" + group.tag + "] " + group.name
      : "Independent driver";
    get("currentCrew").style.color = group?.color || "";
  }
  refreshCrew();
  form.onsubmit = (e) => {
    e.preventDefault();
    const group = crewProfile({
      tag: get("tag").value,
      name: get("crewName").value,
      color: get("emblem").value,
    });
    if (group) adopt(group);
  };
  get("dropCrew").onclick = () => adopt(null);
  const chat = get("chat");
  get("say").onsubmit = (e) => {
    e.preventDefault();
    party.chat(get("text").value);
    get("text").value = "";
    get("text").blur();
  };
  get("chatToggle").onclick = () => {
    chat.hidden = !chat.hidden;
    if (!chat.hidden) get("text").focus();
  };
  let previous = "";
  return {
    refreshCrew,
    update(racing) {
      const target = get(racing ? "runChat" : "roomChat");
      if (chat.parentNode !== target) {
        target.append(chat);
        chat.hidden = racing;
      }
      get("chatToggle").hidden = !racing || !party.code;
      const groups = new Map();
      for (const d of party.people.values())
        if (d.crew) groups.set(d.crew.tag, d.crew);
      const key = JSON.stringify([...groups]);
      if (previous !== key) {
        previous = key;
        get("partners").replaceChildren();
        for (const group of groups.values()) {
          const b = document.createElement("button");
          b.textContent = "Join [" + group.tag + "] " + group.name;
          b.style.color = group.color;
          b.onclick = () => adopt(group);
          get("partners").append(b);
        }
      }
    },
    line(text) {
      const log = get("messages"),
        row = document.createElement("div");
      row.textContent = text;
      log.append(row);
      if (log.children.length > 40) log.firstChild.remove();
      log.scrollTop = log.scrollHeight;
      if (chat.hidden) hud.show(text, true);
    },
  };
}
