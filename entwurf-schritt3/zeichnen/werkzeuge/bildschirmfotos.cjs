// =========================================================================
// Bildschirmfotos des Beispielgartens – je Stil eins (Rechner) und zur
// Kontrolle je Stil eins im Handy-Format (iPhone 13, 390 × 844).
// deviceScaleFactor 2, wie für Menschen verabredet. Dazu ein Tipp auf den
// Apfelbaum: Markierung und Steckbrief.
// Aufruf (im Ordner zeichnen, nach dem Bauen der Vorschau):
//   node werkzeuge/bildschirmfotos.cjs
// =========================================================================
const path = require("path");
const { chromium } = require("playwright");
const { oeffneVorschau } = require("./seite.cjs");
const ZIEL = path.join(__dirname, "..", "bilder");
require("fs").mkdirSync(ZIEL, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const alleFehler = [];
  for (const [format, kontext] of [
    ["rechner", { viewport: { width: 1100, height: 860 }, deviceScaleFactor: 2 }],
    ["handy", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ]) {
    for (const stil of ["skizze", "sauber"]) {
      const { kontext: k, seite, fehler } = await oeffneVorschau(browser, kontext, "?stil=" + stil);
      await seite.click("#oeffnen");
      await seite.waitForSelector("#blatt svg");
      await seite.evaluate(() => document.fonts.ready);
      await seite.waitForTimeout(300);
      const datei = path.join(ZIEL, `planblatt-${stil}-${format}.png`);
      await seite.screenshot({ path: datei, fullPage: true });
      console.log("Bild:", path.relative(process.cwd(), datei));
      if (format === "rechner" && stil === "skizze") {
        // Tipp auf den Apfelbaum: Markierung + Steckbrief
        const kasten = await seite.locator('#blatt svg g[data-id="apfel"]').boundingBox();
        await seite.mouse.click(kasten.x + kasten.width / 2, kasten.y + kasten.height / 2);
        await seite.waitForSelector("#steckbrief:not([hidden])");
        const titel = await seite.textContent("#steckbrief h2");
        const zeilen = await seite.$$eval("#steckbrief dd", (dd) => dd.map((d) => d.textContent));
        console.log("Steckbrief nach Tipp auf den Apfelbaum:", titel, "|", zeilen.join(" | "));
        const datei2 = path.join(ZIEL, `planblatt-skizze-rechner-steckbrief.png`);
        await seite.screenshot({ path: datei2 });
        console.log("Bild:", path.relative(process.cwd(), datei2));
      }
      if (format === "handy" && stil === "skizze") {
        // Handy quer gedreht: Die Planansicht zeichnet das Blatt in der
        // neuen Breite neu (ResizeObserver in planansicht.js).
        const vorher = await seite.$eval("#blatt svg", (svg) => svg.getAttribute("width"));
        await seite.setViewportSize({ width: 844, height: 390 });
        await seite.waitForFunction((alt) => document.querySelector("#blatt svg").getAttribute("width") !== alt, vorher, { timeout: 5000 });
        const nachher = await seite.$eval("#blatt svg", (svg) => svg.getAttribute("width"));
        console.log(`Handy gedreht: Blatt neu gezeichnet, Breite ${vorher} -> ${nachher} px`);
        if (Number(nachher) < 800) fehler.push("Blatt nach dem Drehen nicht neu gezeichnet");
      }
      alleFehler.push(...fehler);
      await k.close();
    }
  }
  await browser.close();
  console.log(alleFehler.length ? "FEHLER auf der Seite:\n" + alleFehler.join("\n") : "Keine Fehler auf der Seite.");
  process.exit(alleFehler.length ? 1 : 0);
})();
