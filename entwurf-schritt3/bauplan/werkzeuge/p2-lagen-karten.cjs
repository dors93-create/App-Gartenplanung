// =========================================================================
// Bauplan Schritt 3 – Nachprüfung der Funde 2, 4 und 5 an der Attrappe
// (entwurf-schritt3/bedienung/attrappe.html, nur gelesen)
// -------------------------------------------------------------------------
// Fund 2 – Welche Lage bekommt welches Fenster, und wie groß ist dann das
//   eingepasste Grundstück? Drei Regeln:
//     bauplan:     breit = (min-width 900 und min-height 560),
//                  quer  = (min-width 600 und max-height 480), sonst hochkant
//     orientierung:quer  = (orientation: landscape) und (max-height 480)
//     attrappe:    quer  = breiter als hoch (und nicht breit)
//   Maß „Anteil“: eingepasster Maßstab geteilt durch den Maßstab, den das
//   Grundstück ohne jedes Bedienelement hätte (ganzes Fenster minus 26 px
//   Rand für die Seitenlängen, höchstens 60 px/m wie beim Einpassen).
// Fund 4 – Werden Name oder Unterzeile im Kopf gekürzt? (scrollWidth >
//   clientWidth) – in jeder Lage und jedem Garten; dazu am Rechner der Garten
//   mit offenen Vorschlägen noch einmal mit der Hinweis-Karte in einer
//   eigenen Zeile unter dem Kopf (per CSS nachgestellt).
// Fund 5 – Was verdecken Steckbrief, Legende und der Zoom-Hinweis?
//   a) Steckbrief offen: sind Zurück, Skizze, Sauber, Legende-Knopf noch
//      antippbar (elementFromPoint in ihrer Mitte)?
//   b) Anteil des eingepassten Grundstücks, der unter Karten oder Hinweis
//      liegt: Steckbrief + Legende + Hinweis (heute quer möglich) gegen nur
//      eine Karte (Vorschlag).
// Aufruf: node p2-lagen-karten.cjs → ../messungen/p2-lagen-karten.txt
//         Bilder (Pixeldichte 2): ../messungen/bilder/p2-*.png
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const path = require("path");
const fs = require("fs");

const ATTRAPPE = "file://" + path.join(__dirname, "../../bedienung/attrappe.html");
const BILDER = path.join(__dirname, "../messungen/bilder");
fs.mkdirSync(BILDER, { recursive: true });

const LAGEN = [
  { name: "320×568 (kleinstes Handy)", w: 320, h: 568, touch: true },
  { name: "390×844 (iPhone 13)", w: 390, h: 844, touch: true },
  { name: "844×390 (iPhone 13 quer)", w: 844, h: 390, touch: true },
  { name: "568×320 (kleinstes Handy quer)", w: 568, h: 320, touch: true },
  { name: "667×375 (iPhone SE 2/3 quer)", w: 667, h: 375, touch: true },
  { name: "800×500 (kleines Fenster)", w: 800, h: 500, touch: false },
  { name: "1280×800 (Rechner)", w: 1280, h: 800, touch: false },
];
const GAERTEN = ["g-beispiel", "g-leer", "g-gebaeude", "g-gross", "g-schmal", "g-vorschlaege"];
const REGELN = {
  bauplan: (W, H) => (W >= 900 && H >= 560 ? "breit" : W >= 600 && H <= 480 ? "quer" : "hochkant"),
  orientierung: (W, H) => (W >= 900 && H >= 560 ? "breit" : W > H && H <= 480 ? "quer" : "hochkant"),
  attrappe: (W, H) => (W >= 900 && H >= 560 ? "breit" : W > H ? "quer" : "hochkant"),
};
const RAND = 26, HOECHSTENS = 60;

async function neueSeite(browser, L) {
  const ctx = await browser.newContext({ viewport: { width: L.w, height: L.h }, deviceScaleFactor: 2, isMobile: L.touch, hasTouch: L.touch });
  const s = await ctx.newPage();
  const fehler = [];
  s.on("pageerror", (e) => fehler.push(String(e)));
  await s.goto(ATTRAPPE);
  await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
  // Den Zoom-Hinweis gibt es je Sitzung nur einmal – für die Messung aus
  await s.evaluate(() => sessionStorage.setItem("vorschau:zoomhinweis", "1"));
  return { ctx, s, fehler };
}

// Lage erzwingen (die Attrappe fragt lageVon bei jedem Öffnen/Größenwechsel)
async function oeffne(s, id, lage) {
  await s.evaluate(([id, lage]) => {
    lageVon = () => lage; // eslint-disable-line no-global-assign
    if (!document.getElementById("blatt").hidden) schliesseBlatt();
    window.vorschau.oeffne(id);
  }, [id, lage]);
  await s.waitForTimeout(250);
  return s.evaluate(([RAND, HOECHSTENS]) => {
    const z = window.vorschau.zustand();
    const u = B.plan.rahmen, bw = u.x2 - u.x1, bh = u.y2 - u.y1;
    const ideal = Math.min((z.breite - 2 * RAND) / bw, (z.hoehe - 2 * RAND) / bh, HOECHSTENS);
    const gekuerzt = ["blatt-name", "blatt-unterzeile"].filter((id) => {
      const e = document.getElementById(id);
      return e.offsetParent && e.scrollWidth > e.clientWidth + 1;
    });
    const g = z.grundstueckPx;
    return { lage: z.lage, s: z.fit.s, ideal, anteil: z.fit.s / ideal, w: Math.round(g.x2 - g.x1), h: Math.round(g.y2 - g.y1), gekuerzt };
  }, [RAND, HOECHSTENS]);
}

// Welche Bedienelemente sind antippbar (nicht verdeckt)?
const KNOEPFE = { Zurück: "#blatt-zurueck", Skizze: '.umschalter [data-stil="skizze"]', Sauber: '.umschalter [data-stil="sauber"]', "Legende-Knopf": "#blatt-legende-knopf", Einpassen: "#blatt-einpassen" };
function frei(s) {
  return s.evaluate((KNOEPFE) => {
    const r = {};
    for (const [name, sel] of Object.entries(KNOEPFE)) {
      const e = document.querySelector(sel);
      if (!e || e.hidden || !e.getClientRects().length) continue;
      const b = e.getBoundingClientRect();
      const oben = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      r[name] = oben && (oben === e || e.contains(oben)) ? "frei" : "VERDECKT" + (oben && oben.closest("[id]") ? " von " + oben.closest("[id]").id : "");
    }
    return r;
  }, KNOEPFE);
}
// Anteil des eingepassten Grundstücks (im Bild), der nicht auf der Planfläche liegt
function verdeckt(s) {
  return s.evaluate(() => {
    const z = window.vorschau.zustand(), g = z.grundstueckPx;
    const x1 = Math.max(0, g.x1), x2 = Math.min(innerWidth, g.x2), y1 = Math.max(0, g.y1), y2 = Math.min(innerHeight, g.y2);
    let alle = 0, zu = 0;
    for (let x = x1 + 2; x < x2; x += 4) for (let y = y1 + 2; y < y2; y += 4) {
      alle++;
      const e = document.elementFromPoint(x, y);
      if (!e || !e.closest(".blatt__flaeche")) zu++;
    }
    return alle ? zu / alle : 0;
  });
}

(async () => {
  const browser = await chromium.launch();
  const zeilen = [`Lagen, Kopf und Karten an der Attrappe – Chromium ${browser.version()} – ${new Date().toISOString()}`, ""];
  const fehlerAlle = [];

  // ---- Fund 2 und 4: Lagen, Anteil, Kürzungen ---------------------------
  zeilen.push("1. Lage und Größe des eingepassten Grundstücks (Anteil = Maßstab / Maßstab ohne Bedienelemente)");
  const anteile = { bauplan: [], orientierung: [], attrappe: [] };
  for (const L of LAGEN) {
    const { ctx, s, fehler } = await neueSeite(browser, L);
    const lagen = Object.fromEntries(Object.entries(REGELN).map(([n, f]) => [n, f(L.w, L.h)]));
    zeilen.push(`  ${L.name}: Lage nach Bauplan ${lagen.bauplan} · nach Orientierung ${lagen.orientierung} · nach Attrappe ${lagen.attrappe}`);
    const gemessen = {};
    for (const lage of new Set(Object.values(lagen))) {
      const teile = [];
      for (const id of GAERTEN) {
        const m = await oeffne(s, id, lage);
        teile.push(`${id.slice(2)} ${m.w}×${m.h} px ${m.s.toFixed(2)} px/m Anteil ${m.anteil.toFixed(2)}${m.gekuerzt.length ? " GEKÜRZT: " + m.gekuerzt.join("+") : ""}`);
        gemessen[lage] = gemessen[lage] || [];
        gemessen[lage].push(m.anteil);
      }
      zeilen.push(`    als ${lage.padEnd(8)}: ${teile.join(" | ")}`);
    }
    for (const [regel, lage] of Object.entries(lagen)) anteile[regel].push(...gemessen[lage].map((a) => [a, L.name]));
    // Bild: kleinstes Handy quer in beiden Lagen
    if (L.w === 568) {
      for (const lage of ["hochkant", "quer"]) {
        await oeffne(s, "g-beispiel", lage);
        await s.screenshot({ path: path.join(BILDER, `p2-568x320-als-${lage}.png`) });
      }
    }
    fehlerAlle.push(...fehler);
    await ctx.close();
  }
  zeilen.push("");
  zeilen.push("  Kleinster Anteil je Regel (alle Lagen, alle Gärten):");
  for (const [regel, liste] of Object.entries(anteile)) {
    const [a, wo] = liste.reduce((m, x) => (x[0] < m[0] ? x : m), [9, ""]);
    zeilen.push(`    ${regel.padEnd(12)} ${a.toFixed(2)} (${wo})`);
  }
  zeilen.push("");

  // ---- Fund 4: Hinweis-Karte am Rechner in eigener Zeile ----------------
  zeilen.push("2. Rechner 1280×800, Garten mit 4 offenen Vorschlägen: Kopf");
  {
    const L = LAGEN.find((l) => l.w === 1280);
    const { ctx, s } = await neueSeite(browser, L);
    const kopf = async () => s.evaluate(() => {
      const t = document.querySelector(".blatt__titel").getBoundingClientRect(), k = document.getElementById("blatt-hinweis").getBoundingClientRect();
      const gek = ["blatt-name", "blatt-unterzeile"].filter((id) => { const e = document.getElementById(id); return e.scrollWidth > e.clientWidth + 1; });
      return { gek, hinweisDarunter: k.top >= t.bottom - 1, titelBreite: Math.round(t.width) };
    });
    let m = await oeffne(s, "g-vorschlaege", "breit");
    let k = await kopf();
    zeilen.push(`  heute (Karte daneben): gekürzt ${k.gek.join(", ") || "nichts"}, Titel ${k.titelBreite} px breit, Karte unter dem Titel: ${k.hinweisDarunter ? "ja" : "nein"}`);
    await s.screenshot({ path: path.join(BILDER, "p2-rechner-vorschlaege-heute.png") });
    await s.addStyleTag({ content: ".hinweis-karte { flex: 0 0 100%; max-width: none; }" });
    m = await oeffne(s, "g-vorschlaege", "breit");
    k = await kopf();
    zeilen.push(`  Karte in eigener Zeile (CSS nachgestellt): gekürzt ${k.gek.join(", ") || "nichts"}, Titel ${k.titelBreite} px breit, Karte unter dem Titel: ${k.hinweisDarunter ? "ja" : "nein"}, Grundstück ${m.w}×${m.h} px, Anteil ${m.anteil.toFixed(2)}`);
    await s.screenshot({ path: path.join(BILDER, "p2-rechner-vorschlaege-karte-darunter.png") });
    await ctx.close();
  }
  zeilen.push("");

  // ---- Fund 5: Karten ------------------------------------------------------
  zeilen.push("3. Steckbrief (Rasen, beispiel-8) und Legende im Beispielgarten");
  for (const L of LAGEN.filter((l) => l.touch || l.w === 1280)) {
    const { ctx, s } = await neueSeite(browser, L);
    const lage = REGELN.attrappe(L.w, L.h);
    await oeffne(s, "g-beispiel", lage);
    const ohne = await verdeckt(s);
    await s.evaluate(() => window.vorschau.waehle("beispiel-8"));
    await s.waitForTimeout(150);
    const knoepfe = await frei(s);
    const nurSteckbrief = await verdeckt(s);
    let text = `  ${L.name} (${lage}): mit Steckbrief ${Object.entries(knoepfe).map(([n, v]) => n + " " + v).join(" · ")}; vom Grundstück verdeckt: ohne Karte ${(100 * ohne).toFixed(0)} %, nur Steckbrief ${(100 * nurSteckbrief).toFixed(0)} %`;
    // Legende dazu (die Attrappe lässt das quer und breit zu) und der Zoom-Hinweis
    await s.evaluate(() => { window.vorschau.legende(true); meldung("Mit zwei Fingern vergrößern", 60000); });
    await s.waitForTimeout(150);
    const zustand = await s.evaluate(() => ({ steckbrief: !document.getElementById("steckbrief").hidden, legende: !document.getElementById("blatt-legende").hidden }));
    const beide = await verdeckt(s);
    const hinweisUeberKarte = await s.evaluate(() => {
      const t = document.getElementById("toast").getBoundingClientRect();
      return ["steckbrief", "blatt-legende"].filter((id) => {
        const e = document.getElementById(id);
        if (e.hidden) return false;
        const k = e.getBoundingClientRect();
        return t.left < k.right && t.right > k.left && t.top < k.bottom && t.bottom > k.top;
      });
    });
    text += `; Legende + Zoom-Hinweis dazu: Steckbrief ${zustand.steckbrief ? "bleibt offen" : "geht zu"}, verdeckt ${(100 * beide).toFixed(0)} %, Hinweis liegt über: ${hinweisUeberKarte.join(", ") || "nichts"}`;
    if (L.w === 568) await s.screenshot({ path: path.join(BILDER, "p2-568x320-steckbrief-legende-hinweis.png") });
    zeilen.push(text);
    await ctx.close();
  }
  zeilen.push("");
  zeilen.push(`Seitenfehler: ${fehlerAlle.length ? fehlerAlle.join(" | ") : "keine"}`);
  await browser.close();
  const text = zeilen.join("\n") + "\n";
  fs.writeFileSync(path.join(__dirname, "../messungen/p2-lagen-karten.txt"), text);
  process.stdout.write(text);
})().catch((e) => { console.error(e); process.exit(1); });
