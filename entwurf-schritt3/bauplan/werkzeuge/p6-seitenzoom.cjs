// =========================================================================
// Bauplan Schritt 3 – Nachprüfung Fund 6: Lässt sich in den Tests prüfen,
// ob ein Zwei-Finger-Zug oder ein Doppeltipp auf Kopf oder Fuß des Blatts
// die ganze Seite vergrößert?
// -------------------------------------------------------------------------
// Kleine Testseite (eigener Server, Port 5321), Handy-Format mit Touch, wie
// die App ohne „maximum-scale“ im viewport. Ein Kopf und ein Fuß mit Knöpfen,
// eine Planfläche mit touch-action: none (wie in der Attrappe). Drei Fassungen:
//   heute     nur die Planfläche hat touch-action: none (Attrappe)
//   vorschlag das ganze Blatt touch-action: none, nur die Legende pan-y
//   ohne      gar kein touch-action (zum Vergleich)
// Gemessen: window.visualViewport.scale nach einem Zwei-Finger-Zug
// (CDP Input.synthesizePinchGesture, Faktor 2) und nach einem Doppeltipp
// (zwei Tipps binnen 120 ms), jeweils auf dem Kopf, auf dem Fuß und auf der
// Planfläche. Safari selbst lässt sich hier nicht prüfen (siehe Bauplan D7).
// Aufruf: node p6-seitenzoom.cjs → ../messungen/p6-seitenzoom.txt
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 5321;
const seite = (art) => `<!doctype html><html lang="de"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<style>
  html, body { margin: 0; height: 100%; font: 16px system-ui; }
  .blatt { position: fixed; inset: 0; background: #f5efe0; ${art === "vorschlag" ? "touch-action: none;" : ""} }
  .flaeche { position: absolute; inset: 0; ${art !== "ohne" ? "touch-action: none;" : ""} }
  header, footer { position: absolute; left: 10px; right: 10px; height: 60px; background: #fff; display: flex; align-items: center; gap: 8px; padding: 0 8px; }
  header { top: 10px; } footer { bottom: 10px; }
  .legende { position: absolute; right: 10px; top: 90px; width: 150px; height: 200px; overflow-y: auto; background: #fff; ${art === "vorschlag" ? "touch-action: pan-y;" : ""} }
  button { height: 44px; }
</style>
<div class="blatt">
  <div class="flaeche" id="flaeche"></div>
  <header id="kopf"><button>Zurück</button><span>Probeweg 5</span></header>
  <div class="legende"><div style="height:600px">Legende …</div></div>
  <footer id="fuss"><button>Skizze</button><button>Sauber</button></footer>
</div></html>`;
const server = http.createServer((req, res) => {
  const art = new URL(req.url, "http://x").searchParams.get("art") || "heute";
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(seite(art));
});

(async () => {
  await new Promise((ok) => server.listen(PORT, "127.0.0.1", ok));
  const browser = await chromium.launch();
  const zeilen = [`Seitenzoom über Kopf und Fuß – Chromium ${browser.version()}, 390×844, Touch – ${new Date().toISOString()}`, "visualViewport.scale nach der Geste (1 = Seite nicht vergrößert)", ""];
  for (const art of ["ohne", "heute", "vorschlag"]) {
    const teile = [];
    for (const [ort, [x, y]] of Object.entries({ Kopf: [250, 40], Fuß: [300, 800], Planfläche: [195, 420] })) {
      for (const geste of ["Zwei-Finger-Zug", "Doppeltipp"]) {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
        const s = await ctx.newPage();
        await s.goto(`http://127.0.0.1:${PORT}/?art=${art}`);
        const cdp = await ctx.newCDPSession(s);
        if (geste === "Zwei-Finger-Zug") {
          await cdp.send("Input.synthesizePinchGesture", { x, y, scaleFactor: 2, relativeSpeed: 800, gestureSourceType: "touch" });
        } else {
          await cdp.send("Input.synthesizeTapGesture", { x, y, duration: 40, tapCount: 1, gestureSourceType: "touch" });
          await s.waitForTimeout(80);
          await cdp.send("Input.synthesizeTapGesture", { x, y, duration: 40, tapCount: 1, gestureSourceType: "touch" });
        }
        await s.waitForTimeout(600);
        const skala = await s.evaluate(() => window.visualViewport.scale);
        teile.push(`${ort}/${geste} ${skala.toFixed(2)}`);
        await ctx.close();
      }
    }
    zeilen.push(`  ${art.padEnd(9)}: ${teile.join(" · ")}`);
  }
  await browser.close();
  server.close();
  const text = zeilen.join("\n") + "\n";
  fs.writeFileSync(path.join(__dirname, "../messungen/p6-seitenzoom.txt"), text);
  process.stdout.write(text);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
