// =========================================================================
// Malzeit des Planblatts in Chromium: Wie lange rastert der Browser das
// Blatt (Summe der „RasterTask“-Abschnitte einer Ablaufspur)? Das Rastern
// läuft in eigenen Threads – die CPU-Drosselung bremst es nicht, darum
// gesondert gemessen, ungedrosselt. Verglichen werden die Skizze mit und
// ohne Papier-/Stiftfilter und der saubere Stil. Gerastert wird nur, was im
// Fenster zu sehen ist.
// Aufruf (im Ordner zeichnen, nach dem Bauen der Vorschau):
//   node werkzeuge/malzeit.cjs
// Ergebnis: messungen/malzeit-chromium.txt
// =========================================================================
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { oeffneVorschau } = require("./seite.cjs");

const GERAETE = [
  { name: "Rechner 1100×860, Pixeldichte 1, Blatt 1000 px", kontext: { viewport: { width: 1100, height: 860 }, deviceScaleFactor: 1 }, breite: 1000 },
  { name: "Rechner 1100×860, Pixeldichte 2, Blatt 1000 px", kontext: { viewport: { width: 1100, height: 860 }, deviceScaleFactor: 2 }, breite: 1000 },
  { name: "Handy 390×844, Pixeldichte 3, Blatt 390 px", kontext: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, breite: 390 },
];
const FAELLE = [["beispiel", "skizze", false, "Beispiel  Skizze"], ["beispiel", "skizze", true, "Beispiel  Skizze ohne Filter"], ["beispiel", "sauber", false, "Beispiel  Sauber"],
  ["gross-rest", "skizze", false, "groß      Skizze"], ["gross-rest", "skizze", true, "groß      Skizze ohne Filter"], ["gross-rest", "sauber", false, "groß      Sauber"]];
const median = (w) => { const s = [...w].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

(async () => {
  const browser = await chromium.launch();
  const zeilen = [];
  const aus = (t) => { console.log(t); zeilen.push(t); };
  aus(`Malzeit (Rastern) Planblatt-Entwurf in Chromium ${browser.version()} (Software-Rastern, ohne Grafikkarte) – ${new Date().toISOString()}`);
  aus("Median aus 3 Durchgängen; Summe der RasterTask-Abschnitte nach dem Einsetzen des Blatts.");
  for (const geraet of GERAETE) {
    const { kontext, seite } = await oeffneVorschau(browser, geraet.kontext);
    const cdp = await kontext.newCDPSession(seite);
    await seite.evaluate((b) => window.planMessung("klein", "sauber", b, 1), geraet.breite); // aufwärmen
    aus("");
    aus(geraet.name);
    for (const [garten, stil, ohneFilter, titel] of FAELLE) {
      const werte = [];
      for (let i = 0; i < 3; i++) {
        const events = [];
        const sammeln = (e) => events.push(...e.value);
        cdp.on("Tracing.dataCollected", sammeln);
        const fertig = new Promise((r) => cdp.once("Tracing.tracingComplete", r));
        await cdp.send("Tracing.start", { categories: "cc,disabled-by-default-devtools.timeline", transferMode: "ReportEvents" });
        await seite.evaluate(([g, s, b, o]) => window.planMessung(g, s, b, 1, o), [garten, stil, geraet.breite, ohneFilter]);
        await seite.waitForTimeout(1200);
        await cdp.send("Tracing.end");
        await fertig;
        cdp.off("Tracing.dataCollected", sammeln);
        werte.push(events.filter((e) => e.ph === "X" && e.name === "RasterTask").reduce((s, e) => s + e.dur / 1000, 0));
      }
      aus(`  ${titel.padEnd(30)} ${median(werte).toFixed(0).padStart(6)} ms`);
    }
    await kontext.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(__dirname, "..", "messungen", "malzeit-chromium.txt"), zeilen.join("\n") + "\n");
})();
