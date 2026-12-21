import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_TARGET = process.env.VITE_API_TARGET || "http://localhost:5000";
const PROXY_CONFIG = {
  "/api": API_TARGET,
  "/uploads": API_TARGET,
  "/ads.txt": API_TARGET,
  "/robots.txt": API_TARGET,
  "/sitemap.xml": API_TARGET,
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    port: Number(process.env.VITE_PORT || 5173),
    proxy: PROXY_CONFIG,
  },
  preview: {
    proxy: PROXY_CONFIG,
  },
});
