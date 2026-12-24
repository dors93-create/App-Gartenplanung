// Prüfung Schritt 3 – Verschieben mit einem Finger in der Attrappe (iPhone 13):
// erst 3,2-fach hineinzoomen, dann 180 px nach rechts ziehen. Bildschirmfoto
// MITTEN in der Geste (Finger liegt noch) und nach dem Loslassen. Gezählt
// wird, wie viele Objekt-Gruppen im SVG stehen und wie weit links das am
// weitesten links gezeichnete Objekt beginnt (zeigt, ob am Rand leeres Papier
// erscheint, solange nur der Ausschnitt + 60 px gezeichnet ist).
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const path = require("path"), fs = require("fs");
const HIER = path.join(__dirname, "..");
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const s = await ctx.newPage();
  await s.goto("file://" + path.join(HIER, "../bedienung/attrappe.html"));
  await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
  await s.evaluate(() => window.vorschau.oeffne("g-beispiel"));
  await s.waitForTimeout(2800); // Zoom-Hinweis abwarten
  const cdp = await ctx.newCDPSession(s);
  const tp = (pts) => pts.map(([x, y], i) => ({ x, y, id: i + 1 }));
  // Zoom 50 → 160 px um die Mitte
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp([[170, 420], [220, 420]]) });
  for (let i = 1; i <= 10; i++) { const d = 50 + 11 * i; await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp([[195 - d / 2, 420], [195 + d / 2, 420]]) }); await s.waitForTimeout(16); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await s.waitForTimeout(600);
  const info = () => s.evaluate(() => {
    const gruppen = [...document.querySelectorAll("#plan [data-id]")];
    const links = Math.min(...gruppen.map((g) => g.getBoundingClientRect().left));
    return { gruppen: gruppen.length, links: Math.round(links), s: window.vorschau.zustand().ansicht.s.toFixed(1) };
  });
  const vor = await info();
  // Ein Finger: 180 px nach rechts, Bild in der Geste
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: tp([[100, 500]]) });
  for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: tp([[100 + 15 * i, 500]]) }); await s.waitForTimeout(16); }
  await s.waitForTimeout(100);
  const inGeste = await info();
  await s.screenshot({ path: path.join(HIER, "bilder/i13-08-verschieben-in-der-geste.png") });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await s.waitForTimeout(600);
  const nach = await info();
  await s.screenshot({ path: path.join(HIER, "bilder/i13-09-verschieben-danach.png") });
  const z = `Zoom auf ${vor.s} px/m: ${vor.gruppen} Objekt-Gruppen, linkes Ende bei ${vor.links} px | in der Geste (+180 px): ${inGeste.gruppen} Gruppen, linkes Ende bei ${inGeste.links} px | nach dem Loslassen: ${nach.gruppen} Gruppen, linkes Ende bei ${nach.links} px`;
  console.log(z);
  fs.writeFileSync(path.join(HIER, "messungen/verschieben.txt"), z + "\n");
  await b.close();
})();
