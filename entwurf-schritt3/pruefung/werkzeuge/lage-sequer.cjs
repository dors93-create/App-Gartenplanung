// Prüfung Schritt 3 – Welche Lage gilt bei 568 × 320 (kleinstes Handy quer)?
// Bauplan 4.8: lageQuer "(min-width: 600px) and (max-height: 480px)",
// lageBreit "(min-width: 900px) and (min-height: 560px)", sonst hochkant.
// Attrappe: quer, sobald breiter als hoch. Hier: beide Regeln auswerten und
// die Attrappe einmal in ihrer eigenen Lage, einmal (wie nach dem Bauplan)
// hochkant zeichnen lassen; gemessen wird die Größe des eingepassten
// Grundstücks. Bild: bilder/sequer-hochkant-nach-bauplan.png
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const path = require("path"), fs = require("fs");
const HIER = path.join(__dirname, "..");
(async () => {
  const b = await chromium.launch();
  const zeilen = [];
  for (const [w, h] of [[568, 320], [667, 375], [844, 390], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const s = await ctx.newPage();
    await s.goto("file://" + path.join(HIER, "../bedienung/attrappe.html"));
    await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
    const regeln = await s.evaluate(() => ({ quer: matchMedia("(min-width: 600px) and (max-height: 480px)").matches, breit: matchMedia("(min-width: 900px) and (min-height: 560px)").matches }));
    const lageBauplan = regeln.breit ? "breit" : regeln.quer ? "quer" : "hochkant";
    await s.evaluate(() => window.vorschau.oeffne("g-beispiel"));
    await s.waitForTimeout(400);
    const eigen = await s.evaluate(() => { const z = window.vorschau.zustand(); const g = z.grundstueckPx; return { lage: z.lage, s: z.ansicht.s, h: Math.round(g.y2 - g.y1), w: Math.round(g.x2 - g.x1) }; });
    let nachBauplan = eigen;
    if (lageBauplan !== eigen.lage) {
      await s.evaluate((l) => { lageVon = () => l; window.dispatchEvent(new Event("resize")); }, lageBauplan);
      await s.waitForTimeout(500);
      nachBauplan = await s.evaluate(() => { const z = window.vorschau.zustand(); const g = z.grundstueckPx; return { lage: z.lage, s: z.ansicht.s, h: Math.round(g.y2 - g.y1), w: Math.round(g.x2 - g.x1) }; });
      await s.screenshot({ path: path.join(HIER, `bilder/sequer-${w}x${h}-${lageBauplan}-nach-bauplan.png`) });
    }
    zeilen.push(`${w}×${h}: Bauplan-Regel → ${lageBauplan}; Attrappe → ${eigen.lage} (Grundstück ${eigen.w}×${eigen.h} px, ${eigen.s.toFixed(2)} px/m)` + (nachBauplan !== eigen ? `; in der Lage nach Bauplan (${nachBauplan.lage}): Grundstück ${nachBauplan.w}×${nachBauplan.h} px, ${nachBauplan.s.toFixed(2)} px/m` : ""));
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(HIER, "messungen/lage-sequer.txt"), zeilen.join("\n") + "\n");
  console.log(zeilen.join("\n"));
})();
