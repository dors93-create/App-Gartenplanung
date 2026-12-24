// Prüfung Schritt 3 – sehr langer Gartenname (gaerten.js erlaubt 80 Zeichen)
// und Name mit Emojis im Kopf des Blatts (Attrappe). Gemessen: Höhe des
// Kopfs, ob der Name mit „…“ endet (text-overflow) oder umbricht, und ob der
// Kopf dann ins Grundstück ragt.
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const path = require("path"), fs = require("fs");
const HIER = path.join(__dirname, "..");
const NAME = "Kleingartenanlage „Am Mühlenbach“ e. V., Parzelle 117 – Hinterhof 🌻🇩🇪👨‍🌾";
(async () => {
  const b = await chromium.launch();
  const zeilen = [`Gartenname mit ${[...new Intl.Segmenter("de", { granularity: "grapheme" }).segment(NAME)].length} Zeichen: „${NAME}“`];
  for (const [n, w, h, mobil] of [["320", 320, 568, true], ["i13", 390, 844, true], ["i13quer", 844, 390, true], ["desktop", 1280, 800, false]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mobil, hasTouch: mobil });
    const s = await ctx.newPage();
    await s.goto("file://" + path.join(HIER, "../bedienung/attrappe.html"));
    await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
    await s.evaluate(() => window.vorschau.oeffne("g-beispiel"));
    await s.waitForTimeout(300);
    const r = await s.evaluate((name) => {
      const h1 = document.getElementById("blatt-name");
      const kopf = document.querySelector(".blatt__kopf");
      const vorher = kopf.getBoundingClientRect().height;
      h1.textContent = name;
      const st = getComputedStyle(h1);
      const z = window.vorschau.zustand().grundstueckPx;
      const k = kopf.getBoundingClientRect();
      return { vorher: Math.round(vorher), nachher: Math.round(k.height), unten: Math.round(k.bottom), grundstueckOben: Math.round(z.y1), ellipsis: st.textOverflow, weiss: st.whiteSpace, abgeschnitten: h1.scrollWidth > h1.clientWidth + 1, zeilen: Math.round(h1.getBoundingClientRect().height / (parseFloat(st.lineHeight) || parseFloat(st.fontSize) * 1.2)) };
    }, NAME);
    zeilen.push(`${n}: Kopf ${r.vorher} → ${r.nachher} px hoch (unten bei ${r.unten} px, Grundstück beginnt bei ${r.grundstueckOben} px), Name ${r.zeilen} Zeile(n), text-overflow ${r.ellipsis}, white-space ${r.weiss}${r.abgeschnitten ? ", mit „…“ gekürzt" : ""}${r.unten > r.grundstueckOben ? "  ← Kopf ragt ins Grundstück" : ""}`);
    await s.screenshot({ path: path.join(HIER, `bilder/${n}-07-langer-name.png`) });
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(path.join(HIER, "messungen/langer-name.txt"), zeilen.join("\n") + "\n");
  console.log(zeilen.join("\n"));
})();
