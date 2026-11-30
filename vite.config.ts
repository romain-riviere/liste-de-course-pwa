import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./", // relative paths: works at the site root and behind Home Assistant ingress
  // `npm run dev:server` runs the API on :3000 (see server/index.ts)
  server: { proxy: { "/api": "http://localhost:3000" } },
  preview: { proxy: { "/api": "http://localhost:3000" } },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon-192.png"],
      manifest: {
        name: "Mes courses",
        short_name: "Courses",
        description: "Liste de courses triée par rayon, utilisable hors ligne.",
        lang: "fr",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#0f5c5a",
        theme_color: "#0f5c5a",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/\/api\//], // the shared database API is never served from cache
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
