// Vite-Konfiguration nur für die Vorschau-Seite des Entwurfs (nicht die App).
// Gebaut wird nach vorschau/dist (relativer Pfad „./“, damit die Seite auch
// ohne Server-Wurzel läuft).
import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: { outDir: "dist", emptyOutDir: true },
  server: { port: 5321, strictPort: true, fs: { allow: ["../../.."] } },
});
