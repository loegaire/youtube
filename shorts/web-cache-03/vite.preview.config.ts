import { defineConfig } from "vite";

export default defineConfig({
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
