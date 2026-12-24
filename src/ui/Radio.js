export function embedURL(raw) {
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol)) return null;
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const path = url.pathname.replace(/^\/intl-[^/]+\//, "/");
  if (
    host === "open.spotify.com" &&
    /^\/(track|album|playlist)\/[a-zA-Z0-9]{22}\/?$/.test(path)
  )
    return "https://open.spotify.com/embed" + path + "?theme=0";
  if (host === "soundcloud.com" && /^\/[\w-]+\/(sets\/)?[\w-]+\/?$/.test(path))
    return (
      "https://w.soundcloud.com/player/?color=%235dffdc&url=" +
      encodeURIComponent("https://soundcloud.com" + path)
    );
  if (
    [
      "youtube.com",
      "youtube-nocookie.com",
      "music.youtube.com",
      "youtu.be",
    ].includes(host)
  ) {
    const id =
      host === "youtu.be"
        ? path.slice(1)
        : url.searchParams.get("v") ||
          path.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    const list = url.searchParams.get("list");
    const base = "https://www.youtube-nocookie.com/embed/";
    if (/^[a-zA-Z0-9_-]{11}$/.test(id || "")) return base + id + "?autoplay=1";
    if (/^[a-zA-Z0-9_-]{10,100}$/.test(list || ""))
      return base + "videoseries?list=" + list;
  }
  return null;
}

const stations = [
  {
    name: "Nightride FM",
    genre: "Night drive / Synthwave",
    homepage: "https://nightride.fm/",
  },
  {
    name: "Lofi Girl",
    genre: "Lo-fi beats",
    homepage: "https://lofigirl.com/",
  },
  {
    name: "Power 105.1",
    genre: "Hip-hop / Rap",
    homepage: "https://power1051.iheart.com/",
  },
  {
    name: "SomaFM Beat Blender",
    genre: "Electronic / House",
    homepage: "https://somafm.com/beatblender/",
  },
  {
    name: "Q104.3",
    genre: "Classic rock",
    homepage: "https://q1043.iheart.com/",
  },
  {
    name: "Z100 New York",
    genre: "Pop hits",
    homepage: "https://z100.iheart.com/",
  },
];

function httpsAddress(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function stationResults(data) {
  const results = [];
  const seen = new Set();
  for (const item of Array.isArray(data) ? data : []) {
    const name = typeof item?.name === "string" ? item.name.trim() : "";
    const homepage = httpsAddress(item?.homepage);
    if (!name || !homepage || !httpsAddress(item.url_resolved)) continue;
    const key = name.toLowerCase() + homepage;
    if (seen.has(key)) continue;
    seen.add(key);
    const genre = String(item.tags ?? "")
      .split(",")
      .filter(Boolean)
      .slice(0, 2)
      .join(" · ");
    results.push({
      name: name.slice(0, 80),
      homepage,
      genre: genre.slice(0, 80) || "Live station",
    });
    if (results.length === 12) break;
  }
  return results;
}

function mountStationDirectory(get, resume) {
  const input = get("radioQuery");
  const list = get("radioMatches");
  const link = get("radioHomepage");
  const status = get("radioStatus");
  let dial = stations;
  let position = 0;
  let pending;
  let debounce;
  function select(index) {
    position = (index + dial.length) % dial.length;
    const station = dial[position];
    get("radioName").textContent = station.name;
    get("radioGenre").textContent = station.genre;
    link.href = station.homepage;
  }
  select(0);
  get("radioPrev").onclick = () => {
    select(position - 1);
    resume();
  };
  get("radioNext").onclick = () => {
    select(position + 1);
    resume();
  };
  link.addEventListener("click", resume);
  async function search(query) {
    const request = new AbortController();
    pending = request;
    status.textContent = "Searching Radio Browser…";
    const timeout = setTimeout(() => request.abort(), 7500);
    try {
      const url = new URL(
        "https://de1.api.radio-browser.info/json/stations/search",
      );
      url.search = new URLSearchParams({
        name: query,
        hidebroken: "true",
        order: "votes",
        reverse: "true",
        limit: "60",
      });
      const response = await fetch(url, {
        signal: request.signal,
        credentials: "omit",
      });
      if (!response.ok) throw new Error("Station search failed");
      const results = stationResults(await response.json());
      if (pending !== request) return;
      list.replaceChildren();
      status.textContent = results.length
        ? "Select a station to put it on the dial."
        : "No stations found with an HTTPS stream and website.";
      results.forEach((station, index) => {
        const row = document.createElement("li");
        const choice = document.createElement("button");
        choice.type = "button";
        choice.textContent = station.name + " · " + station.genre;
        choice.onclick = () => {
          dial = results;
          select(index);
          resume();
        };
        row.append(choice);
        list.append(row);
      });
    } catch {
      if (pending === request)
        status.textContent =
          "Station search unavailable. Try again or use the presets.";
    } finally {
      clearTimeout(timeout);
      if (pending === request) pending = null;
    }
  }
  function schedule(immediate) {
    clearTimeout(debounce);
    pending?.abort();
    pending = null;
    list.replaceChildren();
    status.textContent = "";
    const query = input.value.trim();
    if (!query) {
      dial = stations;
      select(0);
      return;
    }
    if (query.length < 2) {
      status.textContent = "Enter at least two characters.";
      return;
    }
    debounce = setTimeout(() => search(query), immediate ? 0 : 350);
  }
  input.oninput = () => schedule(false);
  get("radioSearch").onsubmit = (event) => {
    event.preventDefault();
    schedule(true);
    resume();
  };
}

export function mountRadio(get) {
  const panel = get("radio"),
    button = get("radioToggle"),
    play = get("player"),
    input = get("mediaURL");

  const handle = get("dragRadio");
  let pos, drag;
  try {
    pos = JSON.parse(localStorage.getItem("shift-radio"));
  } catch {}
  function place() {
    if (panel.hidden) return;
    const box = panel.getBoundingClientRect();
    const x = Math.max(0, Math.min(pos?.x ?? box.left, innerWidth - box.width));
    const y = Math.max(
      0,
      Math.min(pos?.y ?? box.top, innerHeight - box.height),
    );
    Object.assign(panel.style, {
      left: x + "px",
      top: y + "px",
      right: "auto",
    });
  }
  handle.onpointerdown = (e) => {
    const r = panel.getBoundingClientRect();
    drag = { x: e.clientX - r.left, y: e.clientY - r.top };
    handle.setPointerCapture(e.pointerId);
  };
  handle.onpointermove = (e) => {
    if (!drag) return;
    pos = { x: e.clientX - drag.x, y: e.clientY - drag.y };
    place();
  };
  handle.onlostpointercapture = () => {
    drag = null;
    pos = { x: panel.offsetLeft, y: panel.offsetTop };
    try {
      localStorage.setItem("shift-radio", JSON.stringify(pos));
    } catch {}
  };
  new ResizeObserver(place).observe(panel);
  window.addEventListener("resize", place);
  function resume() {
    document.activeElement?.blur();
    if (!get("run").hidden) get("view").focus({ preventScroll: true });
  }
  mountStationDirectory(get, resume);
  get("resume").onclick = () => {
    toggle();
    resume();
  };
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!panel.hidden && !panel.contains(e.target) && e.target !== button)
        resume();
    },
    true,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (
        e.key === "Escape" &&
        !panel.hidden &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggle();
        resume();
      }
    },
    true,
  );
  // Cross-origin players consume key events. Give pointer clicks time to complete.
  window.addEventListener("blur", () =>
    setTimeout(() => {
      if (!get("run").hidden && play.contains(document.activeElement)) resume();
    }, 350),
  );
  function toggle() {
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
    if (panel.hidden) resume();
    else place();
  }
  button.onclick = get("minimize").onclick = toggle;
  get("stopRadio").onclick = () => {
    play.replaceChildren();
    get("radioError").textContent = "";
  };
  function load(raw) {
    const url = embedURL(raw);
    get("radioError").textContent = url
      ? ""
      : "Use a full Spotify, SoundCloud or YouTube link.";
    if (!url) return;
    input.value = raw;
    const iframe = document.createElement("iframe");
    iframe.title = "Night Shift Radio";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.height = url.includes("youtube-nocookie") ? 202 : 152;
    iframe.src = url;
    play.replaceChildren(iframe);
    input.blur();
  }
  get("station").onsubmit = (e) => {
    e.preventDefault();
    load(input.value);
  };
  get("lofi").onclick = () =>
    load("https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn");
  get("nightDrive").onclick = () =>
    load("https://open.spotify.com/playlist/0iAeUtwINlqfjwAyQ4ykur");
}
