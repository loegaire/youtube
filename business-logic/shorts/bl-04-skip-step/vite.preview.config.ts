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
  server: {
    watch: {
      // publicDir is the project root, so every render/QA write (log, mp4,
      // extracted frames, rebuilt bundle) otherwise triggers a full page
      // reload and kills an in-flight render with
      // "Execution context was destroyed, most likely because of a navigation".
      ignored: [
        "**/node_modules/**",
        "**/.git/**",
        "**/dist/**",
        "**/output/**",
        "**/shorts/**",
        "**/kaggle-tts/**",
        "**/qa*/**",
        "**/*.log",
        "**/*.mp4",
        "**/*.wav",
        "**/*.png",
      ],
    },
  },
});
