// =========================================================================
// Messung: Wie lange braucht das Blatt zum Zeichnen?
// -------------------------------------------------------------------------
// Für iPhone SE (320 × 568) und Desktop (1280 × 800), CPU normal und 4-fach
// gebremst (grober Ersatz für ein älteres Handy – ein echtes iPhone ist
// damit nicht gemessen), Gärten Beispiel/groß/schmal, Skizze und Sauber:
// drei Runden zu je 7 Durchgängen. Gemessen wird
//   zeichnen  nur das Aufbauen der Zeichnung (JavaScript)
//   bild      Aufbauen + Darstellen bis zum übernächsten Bild (das, was man
//             nach dem Loslassen einer Zoom-Geste abwartet)
// Die Maschine wird von anderen Arbeiten mitbenutzt: Die Last steht dabei.
// Aufruf: node messe-zeichenzeit.mjs   (Server auf Port 5322)
// =========================================================================
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import os from "node:os";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("/opt/node22/lib/node_modules/playwright");
const HIER = new URL("..", import.meta.url).pathname;
const lastVorher = os.loadavg().map((x) => x.toFixed(1)).join(" / ");
const browser = await chromium.launch();
const zeilen = [];
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const [name, opt] of [["iPhone SE", devices["iPhone SE"]], ["Desktop", { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }]]) {
  const ctx = await browser.newContext({ ...opt, locale: "de-DE" });
  await ctx.addInitScript(() => sessionStorage.setItem("vorschau:zoomhinweis", "1"));
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  let n = 0;
  for (const bremse of [1, 4]) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
    for (const id of ["g-beispiel", "g-gross", "g-schmal"]) {
      await page.goto(`http://127.0.0.1:5322/attrappe.html?n=${++n}#plan-${id}`);
      await page.waitForFunction(() => document.documentElement.dataset.bereit === "1");
      for (const stil of ["skizze", "sauber"]) {
        await page.evaluate((s) => window.vorschau.stil(s), stil);
        const bild = [], js = [];
        for (let runde = 0; runde < 3; runde++) {
          bild.push((await page.evaluate(() => window.vorschau.misseBild(7))).median);
          js.push((await page.evaluate(() => window.vorschau.misseZeichnen(7))).median);
        }
        const z = await page.evaluate(() => window.vorschau.zustand().zeichnung);
        zeilen.push(`${name.padEnd(9)} CPU ×${bremse}  ${id.padEnd(12)} ${stil.padEnd(6)}  bild ${String(Math.round(median(bild))).padStart(4)} ms (Runden ${bild.map((x) => Math.round(x)).join("/")})   zeichnen ${String(Math.round(median(js))).padStart(4)} ms   ${z.objekte} Objekte, ${z.etiketten} Etiketten`);
        console.log(zeilen[zeilen.length - 1]);
      }
    }
  }
  await ctx.close();
}
await browser.close();
const text = [
  `Zeichenzeit der Planansicht (attrappe.html) – ${new Date().toISOString()}`,
  `Maschine: ${os.cpus().length} Kerne, Last (1/5/15 min) vorher ${lastVorher}, nachher ${os.loadavg().map((x) => x.toFixed(1)).join(" / ")}`,
  "Median aus 3 Runden zu je 7 Durchgängen (in Klammern die Mediane der Runden).",
  "",
  ...zeilen,
].join("\n");
writeFileSync(HIER + "messungen/zeichenzeit.txt", text + "\n");
