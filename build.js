import { build } from "vite";
import fs from "node:fs";
import { gzipSync } from "node:zlib";
import { offlineHTML, inline } from "./offline-build.js";
const offline = await offlineHTML();
const online = await build();
fs.writeFileSync("dist/offline.html", offline);
const payload = gzipSync(offline).toString("base64");
fs.writeFileSync(
  "dist/Slipstream.html",
  inline(online.output).replace(
    "</head>",
    '<script type="application/octet-stream" id="packed">' +
      payload +
      "</script></head>",
  ),
);
