// Eigene Vite-Konfiguration nur für die Prüfung: Wurzel und Zwischenspeicher
// kommen aus Umgebungsvariablen (der Zwischenspeicher liegt in meinem
// Prüfordner, nicht in ist3/node_modules/.vite). Die Mutanten-Kopien haben
// node_modules nur als Verknüpfung zur Arbeitskopie – die muss Vite
// ausliefern dürfen (sonst fehlen die Schriften, 403).
export default {
  root: process.env.WURZEL,
  cacheDir: process.env.CACHE,
  server: { host: "127.0.0.1", hmr: false, fs: { allow: [process.env.WURZEL, "/tmp/claude-0/s/097523609901/scratchpad/ist3/node_modules"] } },
  logLevel: "warn",
  clearScreen: false,
};
