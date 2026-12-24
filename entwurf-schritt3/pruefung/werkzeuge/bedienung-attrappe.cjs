// =========================================================================
// Prüfung Schritt 3 – die Attrappe (bedienung/attrappe.html) selbst bedienen
// -------------------------------------------------------------------------
// Fünf Lagen: 320 × 568 (kleinstes Handy), iPhone 13 hochkant und quer,
// iPhone SE quer (568 × 320), Rechner 1280 × 800. Je Lage: Blatt aus der
// Liste öffnen, Bedienelemente vermessen (Größe, Überdeckung mit dem
// Grundstück, abgeschnittener Text), Etiketten zählen und ihre Schriftgröße
// messen, ein Objekt antippen (Steckbrief), Legende, Sauber, Zwei-Finger-
// Zoom (echte Berührungen über CDP), Esc, Zurück. Bildschirmfotos mit
// Pixeldichte 2 nach pruefung/bilder/. Nur lokale Datei, kein Netz.
// Aufruf: node werkzeuge/bedienung-attrappe.cjs → messungen/bedienung-attrappe.txt
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const fs = require("fs");
const path = require("path");

const HIER = path.join(__dirname, "..");
const DATEI = "file://" + path.join(HIER, "../bedienung/attrappe.html");
const BILDER = path.join(HIER, "bilder");
const LAGEN = [
  { name: "320", viewport: { width: 320, height: 568 }, mobil: true },
  { name: "i13", viewport: { width: 390, height: 844 }, mobil: true },
  { name: "i13quer", viewport: { width: 844, height: 390 }, mobil: true },
  { name: "sequer", viewport: { width: 568, height: 320 }, mobil: true },
  { name: "desktop", viewport: { width: 1280, height: 800 }, mobil: false },
];
const zeilen = [];
const log = (...t) => { const z = t.join(" "); zeilen.push(z); console.log(z); };

// Alles Sichtbare im Blatt vermessen (läuft in der Seite)
function vermesse() {
  const blatt = document.getElementById("blatt");
  const sichtbar = (el) => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none" && !el.closest("[hidden]"); };
  const knoepfe = [...blatt.querySelectorAll("button")].filter(sichtbar).map((b) => {
    const r = b.getBoundingClientRect();
    return { text: (b.innerText || b.getAttribute("aria-label") || "").trim().replace(/\s+/g, " "), name: b.getAttribute("aria-label") || (b.innerText || "").trim(), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) };
  });
  const abgeschnitten = [...blatt.querySelectorAll("h1, h2, p, button, span, li, dd, dt")].filter(sichtbar).filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== "visible").map((el) => (el.id || el.className || el.tagName) + ": „" + el.innerText.trim().slice(0, 50) + "“");
  // Etiketten im Plan: Schriftgröße in Bildschirm-Pixeln
  const texte = [...document.querySelectorAll("#plan text")].filter((t) => t.getBoundingClientRect().width > 0);
  const groessen = texte.map((t) => { const s = parseFloat(getComputedStyle(t).fontSize); const m = t.getScreenCTM(); return s * Math.hypot(m.a, m.b); });
  const z = window.vorschau.zustand();
  const g = z.grundstueckPx;
  // Bedienelemente, die das Grundstück überdecken
  const elemente = ["blatt-kopf", "rand-info", "zoomknoepfe", "blatt__fuss", "hinweis-karte"].flatMap((k) => [...document.querySelectorAll("." + k.replace("blatt-kopf", "blatt__kopf"))]).filter(sichtbar);
  const ueber = elemente.map((el) => { const r = el.getBoundingClientRect(); const x = Math.max(0, Math.min(r.right, g.x2) - Math.max(r.left, g.x1)); const y = Math.max(0, Math.min(r.bottom, g.y2) - Math.max(r.top, g.y1)); return x * y > 4 ? `${el.className.split(" ")[0]} überdeckt ${Math.round(x)}×${Math.round(y)} px` : null; }).filter(Boolean);
  return {
    knoepfe, abgeschnitten, ueber,
    etiketten: texte.length,
    schrift: groessen.length ? [Math.min(...groessen).toFixed(1), Math.max(...groessen).toFixed(1)] : null,
    massstab: z.ansicht.s.toFixed(2), fit: z.fit && z.fit.s ? z.fit.s.toFixed(2) : String(z.fit),
    grundstueck: `${Math.round(g.x1)},${Math.round(g.y1)} – ${Math.round(g.x2)},${Math.round(g.y2)}`,
    kopf: document.getElementById("blatt-name").innerText + " | " + document.getElementById("blatt-unterzeile").innerText,
    text: blatt.innerText,
  };
}

async function zweiFingerZoom(seite, cdp, mitte, von, bis, schritte = 12) {
  const [cx, cy] = mitte;
  const punkte = (d) => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: punkte(von) });
  for (let i = 1; i <= schritte; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: punkte(von + ((bis - von) * i) / schritte) });
    await seite.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await seite.waitForTimeout(400);
}

(async () => {
  const browser = await chromium.launch();
  const englisch = /\b(Back|Close|Legend|Zoom in|Zoom out|Loading|Cancel|Open|Plan view|Sketch|Clean|Fit)\b/;
  for (const lage of LAGEN) {
    const ctx = await browser.newContext({ viewport: lage.viewport, deviceScaleFactor: 2, isMobile: lage.mobil, hasTouch: lage.mobil, locale: "de-DE" });
    const seite = await ctx.newPage();
    const fehler = [];
    seite.on("pageerror", (e) => fehler.push(e.message));
    seite.on("request", (r) => { if (!r.url().startsWith("file:") && !r.url().startsWith("data:")) fehler.push("fremde Anfrage: " + r.url()); });
    await seite.goto(DATEI);
    await seite.waitForFunction(() => document.documentElement.dataset.bereit === "1");
    log(`\n=== Lage ${lage.name} (${lage.viewport.width} × ${lage.viewport.height}) ===`);
    // Liste
    await seite.screenshot({ path: path.join(BILDER, `${lage.name}-00-liste.png`) });
    const liste = await seite.evaluate(() => [...document.querySelectorAll(".garten__aktion, .garten button")].filter((b) => b.offsetParent).map((b) => `${b.innerText.trim().replace(/\s+/g, " ")} (${Math.round(b.getBoundingClientRect().width)}×${Math.round(b.getBoundingClientRect().height)})`).slice(0, 6));
    log("Liste, erste Aktionen:", liste.join(" · "));
    // Blatt aus der Liste
    await seite.evaluate(() => window.vorschau.oeffne("g-beispiel"));
    await seite.waitForTimeout(600);
    await seite.screenshot({ path: path.join(BILDER, `${lage.name}-01-blatt-skizze.png`) });
    let m = await seite.evaluate(vermesse);
    log("Kopf:", m.kopf);
    log(`Maßstab ${m.massstab} px/m (eingepasst ${m.fit}); Grundstück ${m.grundstueck}; Etiketten ${m.etiketten}, Schrift ${m.schrift ? m.schrift.join("–") + " px" : "–"}`);
    log("Knöpfe:", m.knoepfe.map((k) => `${k.text || k.name} ${k.w}×${k.h}`).join(" · "));
    const klein = m.knoepfe.filter((k) => k.h < 44 || k.w < 44);
    log("unter 44 px:", klein.length ? klein.map((k) => `${k.text || k.name} ${k.w}×${k.h}`).join(" · ") : "keiner");
    log("überdeckt Grundstück:", m.ueber.length ? m.ueber.join(" · ") : "nichts");
    log("abgeschnitten:", m.abgeschnitten.length ? m.abgeschnitten.join(" · ") : "nichts");
    if (englisch.test(m.text)) log("ENGLISCH im Blatt:", m.text.match(englisch)[0]);
    // Antippen: das Haus
    const p = await seite.evaluate(() => window.vorschau.punktVon(window.__hausId || "haus") || null);
    const hausId = await seite.evaluate(() => { const ids = []; document.querySelectorAll("#plan [data-id]").forEach((g) => ids.push(g.getAttribute("data-id"))); return ids; });
    const kandidat = hausId.find((i) => /haus/.test(i)) || hausId[0];
    const pk = await seite.evaluate((id) => window.vorschau.punktVon(id), kandidat);
    if (pk) {
      if (lage.mobil) await seite.touchscreen.tap(pk[0], pk[1]); else await seite.mouse.click(pk[0], pk[1]);
      await seite.waitForTimeout(400);
      const sb = await seite.evaluate(() => { const k = document.getElementById("steckbrief"); if (k.hidden) return null; const r = k.getBoundingClientRect(); return { titel: document.getElementById("steckbrief-titel").innerText, text: k.innerText.replace(/\s+/g, " ").slice(0, 160), y: Math.round(r.y), h: Math.round(r.height) }; });
      log(`Tipp auf ${kandidat} bei ${pk.map(Math.round)}:`, sb ? `Steckbrief „${sb.titel}“ (y ${sb.y}, h ${sb.h}): ${sb.text}` : "kein Steckbrief");
      await seite.screenshot({ path: path.join(BILDER, `${lage.name}-02-steckbrief.png`) });
    }
    // Legende
    await seite.evaluate(() => window.vorschau.legende(true));
    await seite.waitForTimeout(300);
    const leg = await seite.evaluate(() => { const l = document.getElementById("blatt-legende"); const r = l.getBoundingClientRect(); const sb = document.getElementById("steckbrief"); return { offen: !l.hidden, eintraege: l.querySelectorAll("li").length, h: Math.round(r.height), rollt: l.scrollHeight > l.clientHeight + 1 || document.getElementById("legende-liste").scrollHeight > document.getElementById("legende-liste").clientHeight + 1, steckbriefNoch: !sb.hidden, text: l.innerText.replace(/\s+/g, " ").slice(0, 300) }; });
    log(`Legende: offen ${leg.offen}, ${leg.eintraege} Einträge, Höhe ${leg.h} px, rollt ${leg.rollt}, Steckbrief zugleich offen: ${leg.steckbriefNoch}`);
    log("  Legende Text:", leg.text);
    await seite.screenshot({ path: path.join(BILDER, `${lage.name}-03-legende.png`) });
    await seite.evaluate(() => window.vorschau.legende(false));
    // Sauber
    await seite.evaluate(() => window.vorschau.stil("sauber"));
    await seite.waitForTimeout(400);
    m = await seite.evaluate(vermesse);
    log(`Sauber: Etiketten ${m.etiketten}, Schrift ${m.schrift ? m.schrift.join("–") + " px" : "–"}`);
    await seite.screenshot({ path: path.join(BILDER, `${lage.name}-04-sauber.png`) });
    await seite.evaluate(() => window.vorschau.stil("skizze"));
    await seite.waitForTimeout(300);
    // Zwei-Finger-Zoom (nur Handy)
    if (lage.mobil) {
      const cdp = await ctx.newCDPSession(seite);
      const vor = await seite.evaluate(() => ({ s: window.vorschau.zustand().ansicht.s, etiketten: document.querySelectorAll("#plan text").length }));
      const mitte = [lage.viewport.width / 2, lage.viewport.height / 2];
      await zweiFingerZoom(seite, cdp, mitte, 50, 160);
      const nach = await seite.evaluate(() => ({ s: window.vorschau.zustand().ansicht.s, etiketten: document.querySelectorAll("#plan text").length, einpassen: !document.getElementById("blatt-einpassen").hidden, seitenZoom: window.visualViewport ? window.visualViewport.scale : 1 }));
      log(`Zoom 50→160 px: Maßstab ${vor.s.toFixed(2)} → ${nach.s.toFixed(2)} (×${(nach.s / vor.s).toFixed(2)}), Etiketten ${vor.etiketten} → ${nach.etiketten}, „Einpassen“ da: ${nach.einpassen}, Seitenzoom ${nach.seitenZoom}`);
      await seite.screenshot({ path: path.join(BILDER, `${lage.name}-05-gezoomt.png`) });
    } else {
      await seite.mouse.move(640, 400);
      await seite.mouse.wheel(0, -300);
      await seite.waitForTimeout(500);
      const nach = await seite.evaluate(() => ({ s: window.vorschau.zustand().ansicht.s, einpassen: !document.getElementById("blatt-einpassen").hidden }));
      log(`Mausrad: Maßstab ${nach.s.toFixed(2)}, „Einpassen“ da: ${nach.einpassen}`);
    }
    // Esc und Zurück
    await seite.keyboard.press("Escape");
    await seite.waitForTimeout(300);
    const nachEsc = await seite.evaluate(() => ({ blatt: !document.getElementById("blatt").hidden, steckbrief: !document.getElementById("steckbrief").hidden }));
    log(`Esc: Blatt offen ${nachEsc.blatt}, Steckbrief offen ${nachEsc.steckbrief}`);
    if (nachEsc.blatt) { await seite.goBack(); await seite.waitForTimeout(400); }
    const nachZurueck = await seite.evaluate(() => ({ blatt: !document.getElementById("blatt").hidden, start: !document.getElementById("start").hidden }));
    log(`Zurück: Blatt offen ${nachZurueck.blatt}, Liste da ${nachZurueck.start}`);
    // Weitere Gärten: Kopf und Hinweise
    for (const id of ["g-leer", "g-gross", "g-schmal", "g-vorschlaege"]) {
      await seite.evaluate((i) => window.vorschau.oeffne(i), id);
      await seite.waitForTimeout(500);
      const w = await seite.evaluate(vermesse);
      const hinweis = await seite.evaluate(() => { const h = document.getElementById("blatt-hinweis"); const l = document.getElementById("blatt-leer"); return (h.hidden ? "" : "Hinweis: " + h.innerText.replace(/\s+/g, " ")) + (l.hidden ? "" : " Leer-Karte: " + l.innerText.replace(/\s+/g, " ")); });
      log(`${id}: Kopf „${w.kopf}“, Maßstab ${w.massstab} px/m, Etiketten ${w.etiketten}, Schrift ${w.schrift ? w.schrift.join("–") : "–"} px; überdeckt: ${w.ueber.join(" · ") || "nichts"}; abgeschnitten: ${w.abgeschnitten.join(" · ") || "nichts"} ${hinweis}`);
      await seite.screenshot({ path: path.join(BILDER, `${lage.name}-06-${id}.png`) });
      await seite.goBack(); await seite.waitForTimeout(300);
    }
    log("Seitenfehler/fremde Anfragen:", fehler.length ? fehler.join(" | ") : "keine");
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(HIER, "messungen/bedienung-attrappe.txt"), zeilen.join("\n") + "\n");
})();
