import { build } from "vite";
import fs from "node:fs";

const icon =
  "data:image/svg+xml;base64," +
  fs.readFileSync("public/favicon.svg").toString("base64");
const notices = fs
  .readFileSync("public/THIRD_PARTY.txt", "utf8")
  .replaceAll("--", "- -");
export function inline(files) {
  const html = files.find((f) => f.fileName === "index.html").source;
  const js = files.find((f) => f.type === "chunk").code;
  const css = files.find((f) => f.fileName.endsWith(".css")).source;
  return (
    html
      .replace(
        /<script type="module"[^>]*><\/script>/,
        () =>
          '<script type="module">' +
          js.replaceAll("</script", "<\\/script") +
          "</script>",
      )
      .replace(
        /<link rel="stylesheet"[^>]*>/,
        () => "<style>" + css + "</style>",
      )
      .replace(/href="[^"]*favicon.svg"/, 'href="' + icon + '"') +
    "\n<!--" +
    notices +
    "-->"
  );
}
export async function offlineHTML() {
  const lite = await build({
    configFile: false,
    base: "./",
    mode: "lite",
    build: {
      write: false,
      rollupOptions: { treeshake: { moduleSideEffects: false } },
    },
  });
  const offline = inline(lite.output).replace(
    /<button id="radioToggle"[\s\S]*?<section id="run"/,
    '<section id="run"',
  );
  if (
    /peerjs\.com|UnrealBloomPass|<iframe/i.test(
      offline.split("<!--" + notices)[0],
    )
  )
    throw Error(offline.match(/peerjs\.com|UnrealBloomPass|<iframe/i)[0]);
  return offline;
}
