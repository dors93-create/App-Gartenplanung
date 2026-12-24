// =========================================================================
// Prüfung Schritt 3 – „Plan ansehen“ im Probe-Einbau: Klick bis fertiges Blatt
// -------------------------------------------------------------------------
// Liefert den selbst gebauten Stand B (bau/dist-B-probe-einbau, siehe
// werkzeuge/bau-groessen.mjs) über einen kleinen eigenen Server auf Port 5326
// aus, legt erfundene Gärten (zeichnen/beispielgaerten.mjs: Beispielgarten und
// großer Garten mit 300 Objekten) in den Speicher, sperrt alle fremden
// Anfragen (Luftbild, Kataster, Adresssuche) und misst in der Liste „Meine
// Gärten“: Klick auf „Plan ansehen“ bis das Blatt gezeichnet ist
// (dataset.fertig am Dialog <dialog id="plan">, gesetzt vom Probe-Baustein), erstes und zweites
// Öffnen; dazu, welche Dateien nachgeladen werden. Rechner 1280 × 800 und
// iPhone 13 (Pixeldichte 3), CPU normal und 4-fach gebremst.
// Vorher: node werkzeuge/bau-groessen.mjs (legt bau/dist-B-probe-einbau an;
// nach der Prüfung gelöscht).
// Aufruf: node werkzeuge/oeffnen-probe.cjs → messungen/oeffnen-probe.txt
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const HIER = path.join(__dirname, "..");
const DIST = path.join(HIER, "bau/dist-B-probe-einbau");
const PORT = 5326;
const zeilen = [];
const log = (...t) => { const z = t.join(" "); zeilen.push(z); console.log(z); };

const typ = (p) => ({ ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".html": "text/html", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json" })[path.extname(p)] || "application/octet-stream";
const server = http.createServer((req, res) => {
  let p = path.join(DIST, decodeURIComponent(req.url.split("?")[0]));
  if (p.endsWith("/")) p += "index.html";
  if (!p.startsWith(DIST) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader("Content-Type", typ(p)); fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((w) => server.listen(PORT, "127.0.0.1", w));
  const bsp = await import(pathToFileURL(path.join(HIER, "../zeichnen/beispielgaerten.mjs")).href);
  const gaerten = [bsp.beispielGarten(), bsp.grosserGarten(true)];
  const browser = await chromium.launch();
  log(`Probe-Einbau (eigener Bau B), Chromium ${browser.version()} – ${new Date().toISOString()}`);
  for (const [name, opt] of [["Rechner 1280×800", { viewport: { width: 1280, height: 800 } }], ["iPhone 13, Pixeldichte 3", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
    for (const bremse of [1, 4]) {
      const ctx = await browser.newContext(opt);
      const s = await ctx.newPage();
      const geladen = [];
      await s.route("**/*", (r) => (r.request().url().startsWith(`http://127.0.0.1:${PORT}/`) ? r.continue() : r.abort()));
      s.on("request", (r) => { if (/planblatt|caveat/.test(r.url())) geladen.push(r.url().split("/").pop()); });
      await s.addInitScript((liste) => {
        if (localStorage.getItem("pruefung:gesaet")) return;
        localStorage.setItem("pruefung:gesaet", "1");
        for (const g of liste) localStorage.setItem("gruenriss:garten:" + g.id, JSON.stringify(g));
      }, gaerten);
      await s.goto(`http://127.0.0.1:${PORT}/`);
      await s.waitForSelector(".garten__aktion--plan", { state: "visible", timeout: 15000 });
      const cdp = await ctx.newCDPSession(s);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
      const teile = [];
      for (const g of gaerten) {
        for (const mal of [1, 2]) {
          const knoepfe = await s.$$(".garten__aktion--plan");
          const idx = await s.evaluate((id) => [...document.querySelectorAll(".gaerten__liste > li, .garten")].findIndex((li) => li.innerHTML.includes(id) || li.textContent.includes(id)), g.name);
          const knopf = knoepfe[Math.max(0, idx)] || knoepfe[0];
          await s.evaluate(() => { const d = document.getElementById("plan"); if (d) delete d.dataset.fertig; });
          const t0 = Date.now();
          await knopf.click();
          // Der Probe-Baustein setzt dataset.fertig am Dialog, sobald das Blatt gezeichnet ist
          await s.waitForFunction(() => { const d = document.getElementById("plan"); return d && d.open && d.dataset.fertig; }, null, { timeout: 30000 }).catch(() => null);
          const ms = Date.now() - t0;
          teile.push(`${g.objekte.length} Obj. ${mal}. Mal ${ms} ms`);
          await s.keyboard.press("Escape");
          await s.waitForTimeout(300);
          if (await s.evaluate(() => document.getElementById("plan").open)) { await s.click("#plan-zu").catch(() => {}); await s.waitForTimeout(300); }
        }
      }
      log(`  ${name}, CPU ×${bremse}: ${teile.join(" · ")}; nachgeladen: ${[...new Set(geladen)].join(", ") || "–"}`);
      await ctx.close();
    }
  }
  await browser.close();
  server.close();
  fs.writeFileSync(path.join(HIER, "messungen/oeffnen-probe.txt"), zeilen.join("\n") + "\n");
})();
