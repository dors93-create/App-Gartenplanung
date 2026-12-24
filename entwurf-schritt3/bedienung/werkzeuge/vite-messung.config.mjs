// Vite-Konfiguration nur für die Messungen dieses Entwurfs.
// Sie startet die App aus ist3 (Stand 2d71b6e), legt aber den Zwischenspeicher
// von Vite in diesen Entwurfsordner – so wird in ist3 nichts geschrieben.
// Aufruf: node <ist3>/node_modules/vite/bin/vite.js --config <diese Datei>
const IST3 = "/tmp/claude-0/s/097523609901/scratchpad/ist3";
const HIER = "/tmp/claude-0/s/097523609901/scratchpad/ist3/entwurf-schritt3/bedienung";
export default {
  root: IST3,
  cacheDir: HIER + "/.vite-zwischenspeicher",
  logLevel: "warn",
  server: { host: "127.0.0.1", port: 5321, strictPort: true },
};
