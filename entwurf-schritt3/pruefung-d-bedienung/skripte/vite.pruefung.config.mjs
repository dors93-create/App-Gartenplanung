// Prüfserver für die Bedienungs-Prüfung (Stufe D, Planansicht).
// Liefert die Arbeitskopie ist3 aus, ohne dort etwas zu schreiben: Der
// Zwischenspeicher von Vite liegt in diesem Prüf-Ordner, nicht in
// ist3/node_modules/.vite.
import { defineConfig } from "vite";

const IST3 = "/tmp/claude-0/s/097523609901/scratchpad/ist3";
const HIER = IST3 + "/entwurf-schritt3/pruefung-d-bedienung";

export default defineConfig({
  root: IST3,
  cacheDir: HIER + "/vite-cache",
  clearScreen: false,
  server: {
    host: "127.0.0.1",
    port: Number(process.env.PRUEF_PORT || 5326),
    strictPort: true,
    // keine Dateiwächter-Nachladerei nötig – die Prüfung ändert nichts
    watch: { usePolling: false },
  },
});
