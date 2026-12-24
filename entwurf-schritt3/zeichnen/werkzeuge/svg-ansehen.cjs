// =========================================================================
// SVG-Dateien des Planblatts in Chromium als Bild ansehen (zum Entwickeln)
// Aufruf: node werkzeuge/svg-ansehen.cjs <datei.svg> … [--faktor 2]
// Die Schriften kommen aus node_modules; Playwright beantwortet die
// Anfragen selbst (kein Server, kein Netz).
// =========================================================================
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const ORDNER = path.join(__dirname, "..");
const IST3 = path.join(ORDNER, "..", "..");
const SCHRIFTEN = {
  "/caveat.woff2": path.join(ORDNER, "node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2"),
  "/geist.woff2": path.join(IST3, "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"),
};
const args = process.argv.slice(2);
const faktor = args.includes("--faktor") ? Number(args[args.indexOf("--faktor") + 1]) : 1;
const dateien = args.filter((a, i) => a.endsWith(".svg"));
(async () => {
  const browser = await chromium.launch();
  for (const datei of dateien) {
    const svg = fs.readFileSync(datei, "utf8");
    const breite = Number((svg.match(/width="(\d+)"/) || [])[1] || 1000);
    const page = await browser.newPage({ viewport: { width: breite, height: 600 }, deviceScaleFactor: faktor });
    await page.route("http://ansehen.test/**", (route) => {
      const p = new URL(route.request().url()).pathname;
      if (SCHRIFTEN[p]) return route.fulfill({ body: fs.readFileSync(SCHRIFTEN[p]), contentType: "font/woff2" });
      return route.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><style>
        @font-face { font-family: "Caveat Variable"; font-weight: 400 700; src: url(/caveat.woff2) format("woff2"); }
        @font-face { font-family: "Geist Variable"; font-weight: 100 900; src: url(/geist.woff2) format("woff2"); }
        body { margin: 0 } svg { display: block }</style>
        <body><span style="font-family:'Caveat Variable';font-weight:500">x</span><span style="font-family:'Caveat Variable';font-weight:700">x</span><span style="font-family:'Geist Variable'">x</span>${svg}</body>` });
    });
    await page.goto("http://ansehen.test/");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const ziel = datei.replace(/\.svg$/, ".png");
    await page.locator("svg").first().screenshot({ path: ziel });
    console.log("Bild:", ziel);
    await page.close();
  }
  await browser.close();
})();
