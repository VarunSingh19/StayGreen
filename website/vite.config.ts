import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = import.meta.dirname;
const { version } = JSON.parse(readFileSync(resolve(here, "../package.json"), "utf8"));

export default defineConfig({
  root: here,
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    // The page runs the app's own window. Only its calls to Rust are answered here instead.
    {
      name: "demo-api",
      enforce: "pre",
      resolveId: (source) => (/\/lib\/api$/.test(source) ? resolve(here, "demoApi.ts") : null),
    },
    react(),
    tailwindcss(),
  ],
  server: { port: 1440, strictPort: true, fs: { allow: [resolve(here, "..")] } },
  build: { target: "baseline-widely-available" },
});
