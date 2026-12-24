import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "local-offline-download",
      configureServer(server) {
        server.middlewares.use("/offline.html", async (req, res, next) => {
          try {
            const { offlineHTML } = await import("./offline-build.js");
            const html = await offlineHTML();
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.setHeader(
              "Content-Disposition",
              "attachment; filename=offline.html",
            );
            res.end(html);
          } catch (error) {
            next(error);
          }
        });
      },
    },
  ],
});
