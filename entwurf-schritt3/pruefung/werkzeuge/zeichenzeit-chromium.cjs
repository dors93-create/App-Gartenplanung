// =========================================================================
// Prüfung Schritt 3 – Zeichenzeit im Browser (Chromium, ohne Grafikkarte)
// -------------------------------------------------------------------------
// 1. Attrappe (bedienung/attrappe.html): window.vorschau.misseBild(7) misst
//    Zeichnen + Darstellen bis zum übernächsten Bild – genau wie der Entwurf
//    bedienung (messungen/zeichenzeit.txt). Lagen: 320 × 568 mit Pixeldichte
//    2, iPhone 13 mit Pixeldichte 3; CPU normal und 4-fach gebremst (CDP
//    Emulation.setCPUThrottlingRate). Gärten: Beispielgarten, groß (8.094 m²).
// 2. Ganzes Blatt aus dem Entwurf zeichnen (planblatt.js) für den großen
//    Garten mit 300 Objekten und den „riesigen“ (200 × 200 m, 1000 Objekte):
//    SVG-Text erzeugen, einsetzen, bis zum übernächsten Bild – in einer
//    eigenen Seite aus dem Näherungs-Bau (pruefung/bau/naeherung2), mit
//    Pixeldichte 3, Skizze mit Filtern.
// Vorher: werkzeuge/naeherung-anlegen.sh und node werkzeuge/bau-groessen.mjs
// (legen bau/naeherung2 und bau/dist-D-naeherung an; nach der Prüfung gelöscht).
// Aufruf: node werkzeuge/zeichenzeit-chromium.cjs → messungen/zeichenzeit-chromium.txt
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const fs = require("fs");
const path = require("path");
const HIER = path.join(__dirname, "..");
const DATEI = "file://" + path.join(HIER, "../bedienung/attrappe.html");
const zeilen = [];
const log = (...t) => { const z = t.join(" "); zeilen.push(z); console.log(z); };

(async () => {
  const browser = await chromium.launch();
  log(`Zeichenzeit, Chromium ${browser.version()} (Software-Darstellung), ${new Date().toISOString()}`);
  log("1. Attrappe – Median (min–max) aus 7 Bildern, Zeichnen bis übernächstes Bild");
  for (const [name, viewport, dpr] of [["320×568, Pixeldichte 2", { width: 320, height: 568 }, 2], ["iPhone 13, Pixeldichte 3", { width: 390, height: 844 }, 3]]) {
    for (const bremse of [1, 4]) {
      const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
      const s = await ctx.newPage();
      const cdp = await ctx.newCDPSession(s);
      await s.goto(DATEI);
      await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
      const teile = [];
      for (const id of ["g-beispiel", "g-gross"]) {
        await s.evaluate((i) => window.vorschau.oeffne(i), id);
        await s.waitForTimeout(500);
        for (const stil of ["skizze", "sauber"]) {
          await s.evaluate((st) => window.vorschau.stil(st), stil);
          await s.waitForTimeout(300);
          const m = await s.evaluate(() => window.vorschau.misseBild(7));
          teile.push(`${id} ${stil} ${m.median.toFixed(0)} (${m.min.toFixed(0)}–${m.max.toFixed(0)}) ms`);
        }
        await s.evaluate(() => window.vorschau.stil("skizze"));
        await s.goBack(); await s.waitForTimeout(200);
      }
      log(`  ${name}, CPU ×${bremse}: ${teile.join(" · ")}`);
      await ctx.close();
    }
  }

  // 2. Ganzes Blatt aus dem Entwurf zeichnen, großer und riesiger Garten
  log("\n2. Ganzes Blatt (Entwurf zeichnen, erstellePlan) – SVG erzeugen + einsetzen + 2 Bilder, Pixeldichte 3");
  const dist = path.join(HIER, "bau/dist-D-naeherung");
  const http = require("http");
  const server = http.createServer((req, res) => {
    const p = path.join(dist, decodeURIComponent(req.url.split("?")[0]).replace(/^\/$/, "/index.html"));
    if (!p.startsWith(dist) || !fs.existsSync(p)) { res.statusCode = 404; return res.end(); }
    const typ = p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".woff2") ? "font/woff2" : "text/html";
    res.setHeader("Content-Type", typ); fs.createReadStream(p).pipe(res);
  }).listen(5323, "127.0.0.1");
  // Gärten in Node erzeugen und als JSON in die Seite geben
  const { pathToFileURL } = require("url");
  const bsp = await import(pathToFileURL(path.join(HIER, "../zeichnen/beispielgaerten.mjs")).href);
  const gaerten = { gross: bsp.grosserGarten(true), riesig: bsp.erzeugeGarten({ breite: 200, tiefe: 200, anzahl: 1000, startwert: 11, restRasen: true }) };
  for (const bremse of [1, 4]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const s = await ctx.newPage();
    const cdp = await ctx.newCDPSession(s);
    await s.goto("http://127.0.0.1:5323/");
    await s.waitForFunction(() => typeof window.__plan === "function");
    await s.evaluate(async () => { window.__modul = await window.__plan(); await document.fonts.ready; });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
    const teile = [];
    for (const [name, g] of Object.entries(gaerten)) {
      for (const stil of ["skizze", "sauber"]) {
        const z = await s.evaluate(async ({ g, stil }) => {
          const kasten = document.body.appendChild(document.createElement("div"));
          kasten.style.cssText = "position:fixed;inset:0;overflow:hidden";
          const zeiten = [];
          let groesse = 0;
          for (let i = 0; i < 3; i++) {
            const t0 = performance.now();
            const plan = window.__modul.erstellePlan ? window.__modul.erstellePlan(g, { stil, breite: 390 }) : null;
            if (!plan) return { fehler: "erstellePlan fehlt im Paket" };
            kasten.innerHTML = plan.svg;
            groesse = plan.svg.length;
            await new Promise((w) => requestAnimationFrame(() => requestAnimationFrame(w)));
            zeiten.push(performance.now() - t0);
          }
          kasten.remove();
          zeiten.sort((a, b) => a - b);
          return { median: zeiten[1], max: zeiten[2], kb: Math.round(groesse / 1024) };
        }, { g, stil });
        teile.push(z.fehler ? `${name} ${stil}: ${z.fehler}` : `${name} ${stil} ${z.median.toFixed(0)} ms (max ${z.max.toFixed(0)}), ${z.kb} KB`);
      }
    }
    log(`  CPU ×${bremse}: ${teile.join(" · ")}`);
    await ctx.close();
  }
  server.close();
  await browser.close();
  fs.writeFileSync(path.join(HIER, "messungen/zeichenzeit-chromium.txt"), zeilen.join("\n") + "\n");
})();
