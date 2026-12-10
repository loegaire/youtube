import { defineConfig } from "vite";
// private dep-optimizer cache: node_modules is a shared symlink and another
// agent's pre-bundle poisons the shared .vite cache (Player klass TypeError)
const CACHE = "/home/thinh/proj/youtube/scene-compiler-upload/.vite-cache";

export default defineConfig({
  cacheDir: CACHE,
  root: "preview",
  base: "./",
  // serve the project root too, so /narration-real.wav (and any other audio
  // referenced by project.ts) resolves on the preview player page
  publicDir: "..",
  build: {
    target: "es2022",
    outDir: "../dist",
    emptyOutDir: false,
  },
});
