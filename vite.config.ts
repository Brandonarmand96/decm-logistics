import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  server: {
    proxy: {
      "/api": "http://127.0.0.1:4174",
      
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["logo-globe.png", "logo-word.png", "logo-word-white.png", "decm-nexus-app-icon.png"],
      manifest: {
        name: "DECM Nexus",
        short_name: "Nexus",
        description: "Shipments, documents and delivery sign-off",
        theme_color: "#0B3D91",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "/app",
        icons: [
          {
            src: "/decm-nexus-app-icon.png",
            sizes: "1080x1080",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/decm-nexus-app-icon.png",
            sizes: "1080x1080",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: { navigateFallback: "/index.html", navigateFallbackDenylist: [/^\/api\//] },
    }),
  ],
});
