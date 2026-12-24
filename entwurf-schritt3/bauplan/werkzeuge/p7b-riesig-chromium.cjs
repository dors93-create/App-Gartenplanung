// =========================================================================
// Bauplan Schritt 3 – Nachprüfung Fund 7, Teil 2: Wie lange braucht der
// Browser, um das fertige SVG eines sehr großen Gartens darzustellen?
// -------------------------------------------------------------------------
// Das SVG des ganzen Blatts erzeugt Node mit dem Entwurf „zeichnen“
// (erstellePlan, 390 px breit – so breit wie das iPhone 13); die Rechenzeit
// dafür steht in p7-riesig.txt. Hier misst Chromium nur den Teil, den Node
// nicht kennt: SVG einsetzen und bis zum übernächsten Bild darstellen
// (Buntstift- und Papier-Filter eingeschlossen) – iPhone 13 (390 × 844,
// Pixeldichte 3), CPU ungebremst und 4-fach gebremst, Median aus 3 Läufen.
// Aufruf: node p7b-riesig-chromium.cjs → ../messungen/p7b-riesig-chromium.txt
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

(async () => {
  const E = path.join(__dirname, "../..");
  const pb = await import(pathToFileURL(path.join(E, "zeichnen/planblatt.js")).href);
  const bsp = await import(pathToFileURL(path.join(E, "zeichnen/beispielgaerten.mjs")).href);
  const gaerten = {
    Beispielgarten: bsp.beispielGarten(),
    "groß (300 Objekte)": bsp.grosserGarten(true),
    "riesig (1000 Objekte)": bsp.erzeugeGarten({ breite: 200, tiefe: 200, anzahl: 1000, startwert: 11, restRasen: true }),
  };
  const svgs = [];
  for (const [name, g] of Object.entries(gaerten)) for (const stil of ["skizze", "sauber"]) svgs.push({ name, stil, svg: pb.erstellePlan(g, { stil, breite: 390 }).svg });

  const browser = await chromium.launch();
  const zeilen = [`SVG darstellen (ohne Erzeugen) – Chromium ${browser.version()} (ohne Grafikkarte), 390×844, Pixeldichte 3 – ${new Date().toISOString()}`, ""];
  for (const bremse of [1, 4]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const s = await ctx.newPage();
    await s.setContent("<!doctype html><body style='margin:0'></body>");
    const cdp = await ctx.newCDPSession(s);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
    const teile = [];
    for (const { name, stil, svg } of svgs) {
      const z = await s.evaluate(async (svg) => {
        const kasten = document.body.appendChild(document.createElement("div"));
        kasten.style.cssText = "position:fixed;inset:0;overflow:hidden";
        const zeiten = [];
        for (let i = 0; i < 3; i++) {
          kasten.innerHTML = "";
          await new Promise((w) => requestAnimationFrame(() => requestAnimationFrame(w)));
          const t0 = performance.now();
          kasten.innerHTML = svg;
          await new Promise((w) => requestAnimationFrame(() => requestAnimationFrame(w)));
          zeiten.push(performance.now() - t0);
        }
        kasten.remove();
        zeiten.sort((a, b) => a - b);
        return { median: zeiten[1], max: zeiten[2] };
      }, svg);
      teile.push(`${name} ${stil} ${z.median.toFixed(0)} ms (max ${z.max.toFixed(0)}), ${(svg.length / 1024).toFixed(0)} KB`);
    }
    zeilen.push(`CPU ×${bremse}: ${teile.join(" · ")}`);
    await ctx.close();
  }
  await browser.close();
  const text = zeilen.join("\n") + "\n";
  fs.writeFileSync(path.join(__dirname, "../messungen/p7b-riesig-chromium.txt"), text);
  process.stdout.write(text);
})().catch((e) => { console.error(e); process.exit(1); });
