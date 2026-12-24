// =========================================================================
// Prüfung Schritt 3 – drei gezielte Nachmessungen
// -------------------------------------------------------------------------
// 1. Kopf-Unterzeile: Passt „Bestandsplan · 836 m² · 17 % noch offen“ (und mit
//    vierstelliger Fläche) hochkant bei 360, 375 und 390 px in EINE Zeile?
//    (Attrappe blendet „Bestandsplan · “ unter 400 px aus, der Bauplan 5.5
//    erst unter 360 px.) Gemessen in der Attrappe, mit eingeblendetem Zusatz.
// 2. Was verdeckt der offene Steckbrief? Für jede Lage: Ist der Mittelpunkt
//    von „Skizze“, „Sauber“, „Legende“ (und am Rechner +/−) noch antippbar
//    (elementFromPoint)?
// 3. Ein echter <dialog> mit showModal() (wie im Bauplan, W18/4.6), dazu
//    pushState und ein cancel-Handler, der zuerst „Steckbrief“ und „Legende“
//    schließt (Bauplan 5.2): Was macht Chromium bei Esc, Esc, Esc ohne Tipp
//    dazwischen? Bleibt ein Verlaufseintrag übrig?
// Aufruf: node werkzeuge/bedienung-nachmessen.cjs → messungen/bedienung-nachmessen.txt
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

  // ---- 1. Kopf-Unterzeile -------------------------------------------------
  log("1. Kopf-Unterzeile hochkant mit „Bestandsplan · “");
  for (const breite of [360, 375, 390, 414]) {
    const ctx = await browser.newContext({ viewport: { width: breite, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const s = await ctx.newPage();
    await s.goto(DATEI);
    await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
    for (const id of ["g-beispiel", "g-gross", "g-vorschlaege"]) {
      await s.evaluate((i) => window.vorschau.oeffne(i), id);
      await s.waitForTimeout(300);
      const r = await s.evaluate(() => {
        const st = document.createElement("style");
        st.textContent = ".unterzeile__art{display:inline!important}";
        document.head.append(st);
        const u = document.getElementById("blatt-unterzeile");
        const lh = parseFloat(getComputedStyle(u).lineHeight) || parseFloat(getComputedStyle(u).fontSize) * 1.2;
        const zeilenZahl = Math.round(u.getBoundingClientRect().height / lh);
        const abgeschnitten = u.scrollWidth > u.clientWidth + 1;
        const text = u.innerText.replace(/\s+/g, " ");
        st.remove();
        return { zeilenZahl, abgeschnitten, text, breite: Math.round(u.getBoundingClientRect().width) };
      });
      log(`  ${breite} px, ${id}: „${r.text}“ → ${r.zeilenZahl} Zeile(n)${r.abgeschnitten ? ", abgeschnitten" : ""} (Platz ${r.breite} px)`);
      await s.goBack(); await s.waitForTimeout(200);
    }
    await ctx.close();
  }

  // ---- 2. Was verdeckt der Steckbrief? -------------------------------------
  log("\n2. Offener Steckbrief: welche Bedienelemente sind noch antippbar?");
  const LAGEN = [
    ["320", { width: 320, height: 568 }, true], ["i13", { width: 390, height: 844 }, true],
    ["i13quer", { width: 844, height: 390 }, true], ["sequer", { width: 568, height: 320 }, true],
    ["desktop", { width: 1280, height: 800 }, false],
  ];
  for (const [name, viewport, mobil] of LAGEN) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: mobil, hasTouch: mobil });
    const s = await ctx.newPage();
    await s.goto(DATEI);
    await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
    await s.evaluate(() => window.vorschau.oeffne("g-beispiel"));
    await s.waitForTimeout(300);
    await s.evaluate(() => { const ids = [...document.querySelectorAll("#plan [data-id]")].map((g) => g.getAttribute("data-id")); window.vorschau.waehle(ids[ids.length - 1]); });
    await s.waitForTimeout(300);
    const r = await s.evaluate(() => {
      const knoepfe = [...document.querySelectorAll('#blatt .umschalter button, #blatt-legende-knopf, #zoom-rein, #zoom-raus, #blatt-zurueck')];
      return knoepfe.filter((b) => b.getBoundingClientRect().width > 0 && !b.closest("[hidden]")).map((b) => {
        const q = b.getBoundingClientRect();
        const oben = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
        const frei = oben === b || b.contains(oben);
        return `${(b.innerText || b.getAttribute("aria-label")).trim()}: ${frei ? "frei" : "VERDECKT von " + (oben && (oben.closest("section") || oben).id)}`;
      });
    });
    log(`  ${name}: ${r.join(" · ")}`);
    await ctx.close();
  }

  // ---- 3. Echter <dialog>: Esc der Reihe nach --------------------------------
  log("\n3. <dialog> mit showModal(), pushState und cancel-Handler (Chromium " + browser.version() + ")");
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const s = await ctx.newPage();
  await s.setContent(`<!doctype html><meta charset="utf-8">
    <button id="auf">Plan ansehen</button>
    <dialog id="plan"><p>Blatt</p><div id="steckbrief">Steckbrief</div><div id="legende">Legende</div><button id="obj">Objekt</button></dialog>
    <script>
      const d = document.getElementById("plan"), sb = document.getElementById("steckbrief"), lg = document.getElementById("legende");
      window.protokoll = [];
      document.getElementById("auf").onclick = () => { history.pushState({ gruenrissPlan: true }, ""); d.showModal(); sb.hidden = false; lg.hidden = false; };
      // Bauplan 5.2: Esc der Reihe nach – Steckbrief zu → Legende zu → Blatt zu
      d.addEventListener("cancel", (e) => {
        const kannAbbrechen = e.cancelable;
        if (!sb.hidden) { e.preventDefault(); sb.hidden = true; protokoll.push("cancel (abbrechbar: " + kannAbbrechen + ") → Steckbrief zu"); return; }
        if (!lg.hidden) { e.preventDefault(); lg.hidden = true; protokoll.push("cancel (abbrechbar: " + kannAbbrechen + ") → Legende zu"); return; }
        protokoll.push("cancel (abbrechbar: " + kannAbbrechen + ") → Blatt zu");
      });
      d.addEventListener("close", () => protokoll.push("close – Dialog geschlossen, Steckbrief " + (sb.hidden ? "zu" : "OFFEN") + ", Legende " + (lg.hidden ? "zu" : "OFFEN") + ", Verlaufseintrag oben: " + !!(history.state && history.state.gruenrissPlan)));
    </script>`);
  await s.click("#auf");
  for (let i = 0; i < 3; i++) { await s.keyboard.press("Escape"); await s.waitForTimeout(150); }
  let p = await s.evaluate(() => ({ protokoll, offen: document.getElementById("plan").open, verlauf: history.length }));
  log("  Esc ×3 ohne Tipp dazwischen: " + p.protokoll.join(" | ") + ` | Dialog offen: ${p.offen}`);
  // Gegenprobe: mit Tipp zwischen den Esc
  await s.evaluate(() => { protokoll.length = 0; });
  await s.click("#auf");
  for (let i = 0; i < 3; i++) { await s.keyboard.press("Escape"); await s.waitForTimeout(150); if (await s.evaluate(() => document.getElementById("plan").open)) await s.click("#obj"); }
  p = await s.evaluate(() => ({ protokoll, offen: document.getElementById("plan").open }));
  log("  Esc ×3 mit Tipp dazwischen:  " + p.protokoll.join(" | ") + ` | Dialog offen: ${p.offen}`);
  await ctx.close();
  await browser.close();
  fs.writeFileSync(path.join(HIER, "messungen/bedienung-nachmessen.txt"), zeilen.join("\n") + "\n");
})();
