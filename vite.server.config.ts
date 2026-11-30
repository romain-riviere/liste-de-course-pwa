import { defineConfig } from "vite";

// Bundles server/ (and the shared src/state + src/lib code it imports) into dist-server/index.js.
export default defineConfig({
  publicDir: false,
  build: {
    ssr: "server/index.ts",
    outDir: "dist-server",
    target: "node22",
    emptyOutDir: true,
  },
});
