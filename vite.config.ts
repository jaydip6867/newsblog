import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const API_TARGET = process.env.VITE_API_TARGET || "http://localhost:5000";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    port: Number(process.env.VITE_PORT || 5173),
    proxy: {
      "/api": API_TARGET,
      "/uploads": API_TARGET,
      "/ads.txt": API_TARGET,
      "/robots.txt": API_TARGET,
      "/sitemap.xml": API_TARGET,
    },
  },
});
