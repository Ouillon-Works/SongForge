import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";

// Only the static web distribution has an offline shell. Keep desktop and
// the development server independent of browser caches and service workers.
function offlineShell(): Plugin {
  return {
    name: "songforge-web-shell",
    apply: (_, env) => env.command === "build" && env.mode === "web",
    enforce: "post",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const entry = bundle["index.html"];
        if (entry?.type !== "asset" || typeof entry.source !== "string")
          this.error("Missing web entry page");
        // Avoid a render-blocking stylesheet request on the initial visit.
        let html = entry.source;
        const scripts: Record<string, string> = {};
        for (const output of Object.values(bundle)) {
          if (output.type === "chunk") {
            scripts[output.fileName] =
              "sha256-" +
              createHash("sha256").update(output.code).digest("base64");
          }
          if (output.type === "asset" && output.fileName.endsWith(".css")) {
            html = html.replace(
              /<link\b[^>]*rel="stylesheet"[^>]*>/g,
              (link) =>
                link.includes(`/${output.fileName}"`)
                  ? `<style>${output.source}</style>`
                  : link,
            );
          }
        }
        if (!Object.keys(scripts).length || html.includes('rel="stylesheet"'))
          this.error("Unexpected web shell assets");
        const worker = readFileSync(
          new URL("./offline-worker.js", import.meta.url),
          "utf8",
        );
        const revision = createHash("sha256")
          .update(html)
          .update(worker)
          .digest("hex")
          .slice(0, 16);
        entry.source = html.replace(
          "</head>",
          `<meta name="songforge-build" content="${revision}"></head>`,
        );
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `self.shell = ${JSON.stringify({ revision, scripts })};\n${worker}`,
        });
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), offlineShell()],
  server: {
    proxy: { "/api": "http://127.0.0.1:8765" },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/setupTests.ts",
  },
});
