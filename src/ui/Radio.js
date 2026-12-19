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
