// =========================================================================
// Gemeinsam für die Browser-Werkzeuge: die gebaute Vorschau-Seite
// (vorschau/dist) in Chromium öffnen – ohne Server: Playwright beantwortet
// jede Anfrage an http://planblatt.test/ selbst aus dem Ordner dist. Andere
// Adressen werden abgewiesen (kein Netz).
// =========================================================================
const fs = require("fs");
const path = require("path");
const DIST = path.join(__dirname, "..", "vorschau", "dist");
const ARTEN = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".svg": "image/svg+xml" };

async function oeffneVorschau(browser, kontextOptionen, suche = "") {
  const kontext = await browser.newContext(kontextOptionen);
  const seite = await kontext.newPage();
  const fehler = [];
  seite.on("pageerror", (e) => fehler.push("Seitenfehler: " + e.message));
  seite.on("console", (m) => { if (m.type() === "error") fehler.push("Konsole: " + m.text()); });
  await seite.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.host !== "planblatt.test") return route.abort();
    const datei = path.join(DIST, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
    if (!datei.startsWith(DIST) || !fs.existsSync(datei)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: fs.readFileSync(datei), contentType: ARTEN[path.extname(datei)] || "application/octet-stream" });
  });
  await seite.goto("http://planblatt.test/" + suche);
  await seite.waitForFunction(() => window.planBereit === true);
  return { kontext, seite, fehler };
}
module.exports = { oeffneVorschau };
