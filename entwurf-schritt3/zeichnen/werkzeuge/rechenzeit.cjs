// =========================================================================
// Rechenzeit des Planblatts in Chromium – am Rechner und mit 4- und
// 6-facher CPU-Drosselung (so, wie die Entwicklerwerkzeuge langsamere
// Geräte nachahmen)
// -------------------------------------------------------------------------
// Je Gerät, Drosselung, Garten und Stil: 1 Durchgang zum Aufwärmen, dann 5
// (gedrosselt 3) gemessene; es zählt der Median. Gemessen werden drei Teile:
//   rechnen    erstellePlan() – das reine Rechnen (planblatt.js)
//   einsetzen  das SVG in die Seite setzen und aufbauen lassen
//   malen      bis zum übernächsten Bild (Näherung: Das Rastern der Filter
//              läuft zum Teil in eigenen Threads, die die Drosselung nicht
//              bremst – am iPhone kann es länger dauern)
// Geräte: „Rechner“ 1100 × 860, Blatt 1000 px, Pixeldichte 1;
//         „Handy“ 390 × 844 (iPhone 13), Blatt 390 px, Pixeldichte 3.
// Aufruf (im Ordner zeichnen, nach dem Bauen der Vorschau):
//   node werkzeuge/rechenzeit.cjs
// Ergebnis: messungen/rechenzeit-chromium.txt und .json
// =========================================================================
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { oeffneVorschau } = require("./seite.cjs");

const GERAETE = [
  { name: "Rechner", kontext: { viewport: { width: 1100, height: 860 }, deviceScaleFactor: 1 }, breite: 1000 },
  { name: "Handy", kontext: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, breite: 390 },
];
const GAERTEN = [["klein", "klein (12 Obj.)"], ["mittel", "mittel (60 Obj.)"], ["gross", "groß (300 Obj.)"], ["gross-rest", "groß+Rest (300)"]];
const median = (w) => { const s = [...w].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

(async () => {
  const browser = await chromium.launch();
  const zeilen = [], daten = [];
  const aus = (t) => { console.log(t); zeilen.push(t); };
  aus(`Rechenzeit Planblatt (Entwurf) in Chromium ${browser.version()} – Stand ${new Date().toISOString()}`);
  aus("Median in Millisekunden; „gesamt“ = rechnen + einsetzen + malen.");
  for (const geraet of GERAETE) {
    for (const drossel of [1, 4, 6]) {
      const { kontext, seite, fehler } = await oeffneVorschau(browser, geraet.kontext);
      const cdp = await kontext.newCDPSession(seite);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: drossel });
      aus("");
      aus(`${geraet.name} (Blatt ${geraet.breite} px, Pixeldichte ${geraet.kontext.deviceScaleFactor}), CPU ${drossel}× gedrosselt`);
      aus("  Garten            Stil              rechnen  einsetzen   malen   gesamt     SVG");
      const laeufe = drossel === 1 ? 5 : 3;
      const reihen = [];
      for (const [schluessel, name] of GAERTEN) {
        for (const [stil, ohneFilter, titel] of [["skizze", false, "Skizze"], ["skizze", true, "Skizze o. Filter"], ["sauber", false, "Sauber"]]) {
          if (ohneFilter && schluessel !== "gross-rest" && schluessel !== "mittel") continue;
          const ergebnis = await seite.evaluate(([g, s, b, n, o]) => window.planMessung(g, s, b, n, o), [schluessel, stil, geraet.breite, laeufe + 1, ohneFilter]);
          const gemessen = ergebnis.slice(1);
          const m = { rechnen: median(gemessen.map((x) => x.rechnen)), einsetzen: median(gemessen.map((x) => x.einsetzen)), malen: median(gemessen.map((x) => x.malen)) };
          const gesamt = m.rechnen + m.einsetzen + m.malen;
          aus(`  ${name.padEnd(17)} ${titel.padEnd(16)} ${m.rechnen.toFixed(0).padStart(7)} ${m.einsetzen.toFixed(0).padStart(10)} ${m.malen.toFixed(0).padStart(7)} ${gesamt.toFixed(0).padStart(8)} ${gemessen[0].kb.toFixed(0).padStart(6)} KB`);
          reihen.push({ garten: schluessel, stil: titel, ...m, gesamt, kb: gemessen[0].kb, objekte: gemessen[0].objekte });
        }
      }
      daten.push({ geraet: geraet.name, breite: geraet.breite, pixeldichte: geraet.kontext.deviceScaleFactor, drossel, reihen });
      if (fehler.length) aus("  FEHLER auf der Seite: " + fehler.join(" | "));
      await kontext.close();
    }
  }
  await browser.close();
  const ziel = path.join(__dirname, "..", "messungen");
  fs.writeFileSync(path.join(ziel, "rechenzeit-chromium.txt"), zeilen.join("\n") + "\n");
  fs.writeFileSync(path.join(ziel, "rechenzeit-chromium.json"), JSON.stringify(daten, null, 1));
})();
