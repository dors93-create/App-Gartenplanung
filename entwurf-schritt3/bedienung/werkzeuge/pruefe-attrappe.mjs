// =========================================================================
// Prüfung und Bildschirmfotos der Vorschau (attrappe.html)
// -------------------------------------------------------------------------
// Bedient die Vorschau wie ein Mensch – am iPhone SE (320 × 568), am
// iPhone 13 (390 × 664), beide auch quer, und am Desktop (1280 × 800) – und
// prüft dabei:
//   - keine Seitenfehler, keine Warnungen, keine Browser-Fenster
//   - keine Anfrage an fremde Server (alles steckt in der einen Datei)
//   - Wege hinein (Meine Gärten, Editor) und zurück (Knopf, Zurück-Taste, Esc)
//   - Skizze/Sauber, Legende, Steckbrief (Inhalt), Tipp daneben schließt
//   - zwei Finger zoomen, ein Finger verschiebt, „Einpassen“, Mausrad
//   - das eingepasste Grundstück (samt Rand für die Seitenlängen) liegt
//     unter keinem Bedienelement – in jedem Beispielgarten und jeder Lage
//   - Drehen des Handys passt neu ein
//   - Sonderfälle: leer, nur Gebäude, groß, schmal, offene Vorschläge
//   - Größe der Knöpfe, Namen für Vorlese-Programme
// und misst die Zeit zum Zeichnen (auch mit 4-fach gebremster CPU als
// grober Ersatz für ein Handy). Bildschirmfotos mit deviceScaleFactor 2.
// Aufruf: node pruefe-attrappe.mjs   (der Server auf Port 5322 muss laufen)
// =========================================================================
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("/opt/node22/lib/node_modules/playwright");

const HIER = new URL("..", import.meta.url).pathname;
const ADRESSE = "http://127.0.0.1:5322/attrappe.html";
const GERAETE = {
  se: { name: "iPhone SE", optionen: { ...devices["iPhone SE"] }, touch: true },
  i13: { name: "iPhone 13", optionen: { ...devices["iPhone 13"] }, touch: true },
  seQuer: { name: "iPhone SE quer", optionen: { ...devices["iPhone SE landscape"] }, touch: true },
  i13Quer: { name: "iPhone 13 quer", optionen: { ...devices["iPhone 13 landscape"] }, touch: true },
  desktop: { name: "Desktop", optionen: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 }, touch: false },
};
const GAERTEN = ["g-beispiel", "g-leer", "g-gebaeude", "g-gross", "g-schmal", "g-vorschlaege"];

const ergebnisse = [];
const messwerte = {};
const pruefe = (geraet, name, ok, detail = "") => {
  ergebnisse.push({ geraet, name, ok: !!ok, detail });
  console.log(`${ok ? "OK    " : "FEHLER"} [${geraet}] ${name}${detail ? "  -> " + detail : ""}`);
};
const bilder = [];

async function neueSeite(browser, g, { zoomHinweis = false } = {}) {
  const ctx = await browser.newContext({ ...g.optionen, locale: "de-DE" });
  if (!zoomHinweis) await ctx.addInitScript(() => sessionStorage.setItem("vorschau:zoomhinweis", "1"));
  const page = await ctx.newPage();
  page.fehler = [];
  page.fremd = [];
  page.on("pageerror", (e) => page.fehler.push("Seitenfehler: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") page.fehler.push(m.type() + ": " + m.text()); });
  page.on("request", (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.hostname !== "127.0.0.1") page.fremd.push(r.url()); });
  page.on("dialog", async (d) => { page.fehler.push("Browser-Fenster: " + d.message()); await d.dismiss(); });
  page.cdp = await ctx.newCDPSession(page);
  return { ctx, page };
}
const bereit = (page) => page.waitForFunction(() => document.documentElement.dataset.bereit === "1");
// Neu laden erzwingen (eine Adresse, die sich nur im #-Teil unterscheidet, lädt sonst nicht neu)
let ladeNr = 0;
const geheZu = async (page, hash) => { await page.goto(`${ADRESSE}?n=${++ladeNr}${hash}`); await bereit(page); await page.waitForTimeout(250); };
const zustand = (page) => page.evaluate(() => window.vorschau.zustand());
const sichtbar = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
const text = (page, sel) => page.evaluate((s) => (document.querySelector(s) || {}).textContent || "", sel);
const tippe = (page, g, x, y) => (g.touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
const tippeAuf = (page, g, sel) => (g.touch ? page.tap(sel) : page.click(sel));
async function foto(page, name) {
  await page.waitForTimeout(150);
  await page.screenshot({ path: HIER + "bilder/" + name });
  bilder.push(name);
}
// Zwei Finger: von Abstand d0 auf d1 um (cx, cy)
async function zweiFinger(page, cx, cy, d0, d1, schritte = 10) {
  const punkte = (d) => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: punkte(d0) });
  for (let i = 1; i <= schritte; i++) {
    await page.cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: punkte(d0 + ((d1 - d0) * i) / schritte) });
    await page.waitForTimeout(16);
  }
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(300);
}
async function einFinger(page, x0, y0, x1, y1, schritte = 10) {
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0, id: 0 }] });
  for (let i = 1; i <= schritte; i++) {
    await page.cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / schritte, y: y0 + ((y1 - y0) * i) / schritte, id: 0 }] });
    await page.waitForTimeout(16);
  }
  await page.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(300);
}
// Liegt das eingepasste Grundstück (plus 18 px Rand für die Seitenlängen)
// unter einem Bedienelement? Rückgabe: Liste der Störer (leer = frei)
async function verdeckt(page) {
  return page.evaluate(() => {
    const z = window.vorschau.zustand(), gp = z.grundstueckPx, rand = 18;
    const k = { l: gp.x1 - rand, o: gp.y1 - rand, r: gp.x2 + rand, u: gp.y2 + rand };
    const stoerer = [];
    const sel = [".blatt__kopf .pille", "#blatt-name", "#blatt-unterzeile", "#blatt-hinweis", ".umschalter", "#blatt-legende-knopf", "#rand-info svg", ".zoomknoepfe .pille"];
    if (z.legende) sel.push("#blatt-legende");
    for (const s of sel) for (const e of document.querySelectorAll(s)) {
      if (!e.getClientRects().length) continue;
      let r = e.getBoundingClientRect();
      // Bei Titel/Unterzeile zählt nur, wo wirklich Text steht
      if (e.id === "blatt-name" || e.id === "blatt-unterzeile") {
        const bereich = document.createRange(); bereich.selectNodeContents(e); const t = bereich.getBoundingClientRect();
        r = { left: t.left, top: t.top, right: Math.min(t.right, r.right), bottom: t.bottom };
      }
      if (r.left < k.r && k.l < r.right && r.top < k.u && k.o < r.bottom) stoerer.push(s);
    }
    if (k.l < 0 || k.o < 0 || k.r > innerWidth || k.u > innerHeight) stoerer.push("ragt aus dem Bild");
    return stoerer;
  });
}

const browser = await chromium.launch();

// -------------------------------------------------------------------------
// A. Handys hochkant: iPhone SE und iPhone 13 – der ganze Ablauf
// -------------------------------------------------------------------------
for (const schluessel of ["se", "i13"]) {
  const g = GERAETE[schluessel], k = schluessel === "se" ? "se" : "i13";
  const { ctx, page } = await neueSeite(browser, g);
  await geheZu(page, "");
  pruefe(g.name, "Start: Liste „Meine Gärten“ mit „Plan ansehen“ an jedem Garten", (await page.locator(".garten__aktion--plan").count()) === GAERTEN.length);
  if (k === "se") await foto(page, "se-01-meine-gaerten.png");

  // Weg 1: aus der Liste
  await tippeAuf(page, g, '.garten__aktion--plan[data-garten="g-beispiel"]');
  await page.waitForTimeout(400);
  let z = await zustand(page);
  pruefe(g.name, "Plan ansehen (Liste) öffnet das Blatt", (await sichtbar(page, "#blatt")) && z && z.lage === "hochkant");
  pruefe(g.name, "Adresse trägt #plan-… (Zurück-Taste schließt das Blatt)", page.url().endsWith("#plan-g-beispiel"));
  pruefe(g.name, "Grundstück frei von Bedienelementen (eingepasst)", (await verdeckt(page)).length === 0, (await verdeckt(page)).join(", "));
  const unterzeileGanz = await page.evaluate(() => { const e = document.getElementById("blatt-unterzeile"); return e.scrollWidth <= e.clientWidth + 1; });
  pruefe(g.name, "Unterzeile ganz zu sehen", unterzeileGanz, await text(page, "#blatt-unterzeile"));
  messwerte[`${g.name}: Maßstab eingepasst (px je m), Beispielgarten`] = Math.round(z.fit.s * 10) / 10;
  messwerte[`${g.name}: Etiketten eingepasst, Beispielgarten`] = z.zeichnung.etiketten;
  await foto(page, `${k}-03-blatt-skizze.png`);

  // Steckbrief: Haus (Kataster)
  let p = await page.evaluate(() => window.vorschau.punktVon("beispiel-1"));
  await tippe(page, g, p[0], p[1]);
  await page.waitForTimeout(250);
  const angaben = await text(page, "#steckbrief-angaben");
  pruefe(g.name, "Tipp auf das Haus: Steckbrief mit Herkunft Kataster und amtlicher Art",
    (await text(page, "#steckbrief-titel")) === "Haus" && /aus dem Kataster \(Stand Okt\. 2024\)/.test(angaben) && /Wohnhaus/.test(angaben), angaben);
  if (k === "se") await foto(page, "se-05-steckbrief-haus.png");
  // Steckbrief: Nachbarbaum (Höhenmodell)
  p = await page.evaluate(() => window.vorschau.punktVon("beispiel-18"));
  await tippe(page, g, Math.min(p[0], (await page.viewportSize()).width - 30), p[1]);
  await page.waitForTimeout(250);
  const angabenNb = await text(page, "#steckbrief-angaben");
  pruefe(g.name, "Tipp auf den Nachbarbaum: Steckbrief „Nachbarbaum“, Höhenmodell, ragt herein",
    (await text(page, "#steckbrief-titel")) === "Nachbarbaum" && /Höhenmodell/.test(angabenNb) && /ragt herein/.test(angabenNb), angabenNb);
  if (k === "i13") await foto(page, "i13-02-steckbrief-nachbarbaum.png");
  // Tipp auf leeres Papier schließt
  // Tipp auf die Hecke im Norden (eine Linie): Länge, Höhe, Breite
  p = await page.evaluate(() => window.vorschau.punktVon("beispiel-20"));
  await tippe(page, g, p[0], p[1]);
  await page.waitForTimeout(250);
  const angabenHecke = await text(page, "#steckbrief-angaben");
  pruefe(g.name, "Tipp auf die Hecke: Länge, Höhe und Breite", (await text(page, "#steckbrief-titel")) === "Hecke" && /Länge21 m/.test(angabenHecke) && /Breite0,9 m/.test(angabenHecke), angabenHecke);
  // freie Stelle: 3 m westlich der Grenze auf 22 m Höhe (dort liegt weder Nachbarhaus noch Krone;
  // 1,5 m daneben wäre am kleinsten Handy noch der Zaun gemeint – 14 Bildpunkte Spielraum)
  p = await page.evaluate(() => { const a = window.vorschau.zustand().ansicht; return [a.ox - 3 * a.s, a.oy - 22 * a.s]; });
  await tippe(page, g, p[0], p[1]);
  await page.waitForTimeout(200);
  pruefe(g.name, "Tipp auf leeres Papier schließt den Steckbrief", !(await sichtbar(page, "#steckbrief")));
  // Tipp in den Vorgarten: „Noch offen“
  p = await page.evaluate(() => { const z = window.vorschau.zustand(); const a = z.ansicht; return [a.ox + 3.2 * a.s, a.oy - 2.5 * a.s]; });
  await tippe(page, g, p[0], p[1]);
  await page.waitForTimeout(200);
  pruefe(g.name, "Tipp auf den offenen Rest: Steckbrief „Noch offen“", (await text(page, "#steckbrief-titel")) === "Noch offen", await text(page, "#steckbrief-angaben"));
  await tippeAuf(page, g, "#steckbrief-zu");

  // Sauber
  await tippeAuf(page, g, '.umschalter button[data-stil="sauber"]');
  await page.waitForTimeout(300);
  pruefe(g.name, "Umschalter: Sauber", await page.evaluate(() => document.getElementById("blatt").classList.contains("sauber") && document.querySelector('[data-stil="sauber"]').getAttribute("aria-pressed") === "true"));
  if (k === "se") await foto(page, "se-04-blatt-sauber.png");
  if (k === "se") {
    p = await page.evaluate(() => window.vorschau.punktVon("beispiel-11"));
    await tippe(page, g, p[0], p[1]);
    await page.waitForTimeout(250);
    pruefe(g.name, "Tipp auf das Gartenhaus: Herkunft Höhenmodell, Höhe", /Höhenmodell/.test(await text(page, "#steckbrief-angaben")) && /etwa 2,5 m/.test(await text(page, "#steckbrief-angaben")), await text(page, "#steckbrief-angaben"));
    await foto(page, "se-06-steckbrief-sauber.png");
    await tippeAuf(page, g, "#steckbrief-zu");
  }
  // Legende
  await tippeAuf(page, g, "#blatt-legende-knopf");
  await page.waitForTimeout(250);
  const eintraege = await page.locator("#legende-liste li").count();
  pruefe(g.name, "Legende: nur, was im Garten vorkommt (15 Typen + Nachbarhaus, Noch offen, Grundstück)", eintraege === 18, `${eintraege} Einträge`);
  const abgeschnitten = await page.evaluate(() => [...document.querySelectorAll("#legende-liste span")].filter((s) => s.scrollWidth > s.clientWidth + 1).map((s) => s.textContent));
  pruefe(g.name, "Legende: kein Name abgeschnitten", abgeschnitten.length === 0, abgeschnitten.join(", "));
  await foto(page, `${k}-07-legende-sauber.png`);
  await tippeAuf(page, g, "#legende-zu");
  await tippeAuf(page, g, '.umschalter button[data-stil="skizze"]');
  await page.waitForTimeout(300);

  // Zwei Finger zoomen, ein Finger verschieben, Einpassen
  z = await zustand(page);
  const vorher = { s: z.ansicht.s, etiketten: z.zeichnung.etiketten, teich: await page.locator('[data-etikett="beispiel-15"]').count() };
  // um den Gartenteich herum zoomen (eingepasst hat sein Name keinen Platz)
  const [cx, cy] = await page.evaluate(() => window.vorschau.punktVon("beispiel-15"));
  await zweiFinger(page, cx, cy, 50, 160);
  z = await zustand(page);
  pruefe(g.name, "Zwei Finger auseinander: vergrößert (etwa 3-fach)", z.ansicht.s > vorher.s * 2.5 && z.ansicht.s < vorher.s * 3.5, `${vorher.s.toFixed(1)} -> ${z.ansicht.s.toFixed(1)} px/m`);
  const teichDanach = await page.locator('[data-etikett="beispiel-15"]').count();
  pruefe(g.name, "Nach dem Zoomen erscheint das Etikett, das vorher keinen Platz hatte (Gartenteich)", vorher.teich === 0 && teichDanach === 1, `vorher ${vorher.teich}, danach ${teichDanach} (Etiketten im Bild: ${vorher.etiketten} -> ${z.zeichnung.etiketten})`);
  pruefe(g.name, "„Einpassen“ erscheint nach dem Zoomen", await sichtbar(page, "#blatt-einpassen"));
  messwerte[`${g.name}: Etiketten nach 3-fach Zoom, Beispielgarten`] = z.zeichnung.etiketten;
  if (k === "se") await foto(page, "se-08-gezoomt.png");
  const oxVorher = z.ansicht.ox, oyVorher = z.ansicht.oy;
  await einFinger(page, cx - 60, cy - 40, cx, cy + 40);
  z = await zustand(page);
  pruefe(g.name, "Ein Finger verschiebt (60 | 80 px)", Math.abs(z.ansicht.ox - oxVorher - 60) < 3 && Math.abs(z.ansicht.oy - oyVorher - 80) < 3, `Δ ${(z.ansicht.ox - oxVorher).toFixed(0)} | ${(z.ansicht.oy - oyVorher).toFixed(0)} px`);
  await einFinger(page, cx, cy, cx + 2000, cy + 2000, 20);
  z = await zustand(page);
  const gp = z.grundstueckPx, mitteX = z.breite / 2, mitteY = z.hoehe / 2;
  pruefe(g.name, "Weit wegschieben: Bildmitte bleibt über dem Grundstück", mitteX >= gp.x1 - 1 && mitteX <= gp.x2 + 1 && mitteY >= gp.y1 - 1 && mitteY <= gp.y2 + 1);
  await zweiFinger(page, cx, cy, 200, 20);
  z = await zustand(page);
  pruefe(g.name, "Zusammenziehen bis unter „eingepasst“: federt auf eingepasst zurück", Math.abs(z.ansicht.s - z.fit.s) < 1e-6 && !z.selbstVerschoben);
  await zweiFinger(page, cx, cy, 40, 220);
  await zweiFinger(page, cx, cy, 40, 220);
  await zweiFinger(page, cx, cy, 40, 220);
  z = await zustand(page);
  pruefe(g.name, "Hineinzoomen ist begrenzt (höchstens 80 px je m bzw. 6-fach)", z.ansicht.s <= Math.max(z.fit.s * 6, 80) + 1e-6, `${z.ansicht.s.toFixed(1)} px/m`);
  await tippeAuf(page, g, "#blatt-einpassen");
  await page.waitForTimeout(250);
  z = await zustand(page);
  pruefe(g.name, "„Einpassen“ zeigt wieder alles", Math.abs(z.ansicht.s - z.fit.s) < 1e-6 && !(await sichtbar(page, "#blatt-einpassen")));

  // Zurück (Knopf) -> Liste
  await tippeAuf(page, g, "#blatt-zurueck");
  await page.waitForTimeout(300);
  pruefe(g.name, "„Zurück“ führt zur Liste", !(await sichtbar(page, "#blatt")) && (await sichtbar(page, "#start")));

  // Weg 2: aus dem Editor
  await tippeAuf(page, g, ".garten__oeffnen >> nth=0");
  await page.waitForTimeout(300);
  pruefe(g.name, "Editor: „Plan ansehen“ neben „Schließen“, kein „Automatisch erfassen“", (await sichtbar(page, "#ed-plan")) && !(await sichtbar(page, "#ed-auto")));
  const leisteGleich = await page.evaluate(() => { const a = document.getElementById("ed-plan").getBoundingClientRect(), b = document.getElementById("ed-schliessen").getBoundingClientRect(); return Math.abs(a.top - b.top) < 1; });
  pruefe(g.name, "„Plan ansehen“ und „Schließen“ in einer Zeile", leisteGleich);
  await foto(page, `${k}-02-editor.png`);
  await tippeAuf(page, g, "#ed-plan");
  await page.waitForTimeout(400);
  pruefe(g.name, "Plan ansehen (Editor) öffnet das Blatt", await sichtbar(page, "#blatt"));
  await page.goBack();
  await page.waitForTimeout(400);
  pruefe(g.name, "Zurück-Taste des Browsers schließt das Blatt, der Editor ist wieder da", !(await sichtbar(page, "#blatt")) && (await sichtbar(page, "#editor")));
  await tippeAuf(page, g, "#ed-schliessen");
  await page.waitForTimeout(300);
  pruefe(g.name, "„Schließen“ im Editor führt zur Liste", await sichtbar(page, "#start"));

  // Sonderfälle (je über die Adresse geöffnet)
  for (const id of GAERTEN) {
    await geheZu(page, "#plan-" + id);
    z = await zustand(page);
    const stoer = await verdeckt(page);
    pruefe(g.name, `${id}: Grundstück frei von Bedienelementen`, stoer.length === 0, stoer.join(", "));
    messwerte[`${g.name}: Maßstab eingepasst (px je m), ${id}`] = Math.round(z.fit.s * 10) / 10;
    const ganz = await page.evaluate(() => { const e = document.getElementById("blatt-unterzeile"); return e.scrollWidth <= e.clientWidth + 1; });
    pruefe(g.name, `${id}: Unterzeile ganz zu sehen`, ganz, await text(page, "#blatt-unterzeile"));
    if (id === "g-leer") {
      pruefe(g.name, "Leerer Garten: Hinweis „Noch nichts eingezeichnet“ mit „Weiter planen“", await sichtbar(page, "#blatt-leer"));
      if (k === "se") await foto(page, "se-09-leer.png");
      await tippeAuf(page, g, "#leer-knopf");
      await page.waitForTimeout(300);
      pruefe(g.name, "… „Weiter planen“ öffnet den Editor (dort „Automatisch erfassen“, kein „Plan ansehen“)", (await sichtbar(page, "#editor")) && (await sichtbar(page, "#ed-auto")) && !(await sichtbar(page, "#ed-plan")));
    }
    if (id === "g-gebaeude") {
      pruefe(g.name, "Nur Gebäude: Unterzeile nennt „78 % noch offen“", /78 % noch offen/.test(await text(page, "#blatt-unterzeile")));
      if (k === "se") await foto(page, "se-10-nur-gebaeude.png");
    }
    if (id === "g-gross") {
      if (k === "se") await foto(page, "se-11-gross.png");
      // Der Name der Hoflinde passt eingepasst nicht in die Krone – unter der
      // Krone läge er auf der Scheune: dann lieber gar nicht (erst beim Zoomen)
      const linde = await page.evaluate(() => VORSCHAU_DATEN.find((d) => d.garten.id === "g-gross").garten.objekte.find((o) => o.name === "Hoflinde").id);
      const lindeEingepasst = await page.locator(`[data-etikett="${linde}"]`).count();
      const [lx, ly] = await page.evaluate((id) => window.vorschau.punktVon(id), linde);
      await page.evaluate(([x, y]) => window.vorschau.zoome(8, x, y), [lx, ly]);
      await page.waitForTimeout(250);
      const lindeGezoomt = await page.locator(`[data-etikett="${linde}"]`).count();
      pruefe(g.name, "Baumname nicht auf einem Gebäude: Hoflinde eingepasst ohne, gezoomt mit Namen", lindeEingepasst === 0 && lindeGezoomt === 1, `eingepasst ${lindeEingepasst}, gezoomt ${lindeGezoomt}`);
      await page.evaluate(() => window.vorschau.einpassen());
      z = await zustand(page);
      const vorherEt = z.zeichnung.etiketten;
      await page.evaluate(() => { const z = window.vorschau.zustand(); const a = z.ansicht; window.vorschau.zoome(6, a.ox + 36 * a.s, a.oy - 40 * a.s); });
      await page.waitForTimeout(300);
      z = await zustand(page);
      messwerte[`${g.name}: großes Grundstück, Etiketten eingepasst → 6-fach (um den Hof)`] = `${vorherEt} → ${z.zeichnung.etiketten} (Maßstab ${z.ansicht.s.toFixed(1)} px/m)`;
      if (k === "se") await foto(page, "se-12-gross-gezoomt.png");
    }
    if (id === "g-schmal" && k === "se") await foto(page, "se-13-schmal.png");
    if (id === "g-vorschlaege") {
      const hinweis = await text(page, "#blatt-hinweis-text");
      pruefe(g.name, "Offene Vorschläge: Hinweis, nicht im Plan gezeichnet", (await sichtbar(page, "#blatt-hinweis")) && /4 Vorschläge/.test(hinweis) && z.zeichnung.objekte === 5, `${hinweis} · gezeichnet: ${z.zeichnung.objekte}`);
      if (k === "se") await foto(page, "se-14-vorschlaege.png");
    }
  }

  // Drehen: hochkant -> quer -> hochkant (nicht selbst verschoben: neu eingepasst)
  await geheZu(page, "#plan-g-beispiel");
  const bild = page.viewportSize();
  await page.setViewportSize({ width: bild.height, height: bild.width });
  await page.waitForTimeout(500);
  z = await zustand(page);
  pruefe(g.name, "Handy gedreht: Lage „quer“, neu eingepasst, nichts verdeckt", z.lage === "quer" && Math.abs(z.ansicht.s - z.fit.s) < 1e-6 && (await verdeckt(page)).length === 0, (await verdeckt(page)).join(", "));
  await page.setViewportSize(bild);
  await page.waitForTimeout(500);
  z = await zustand(page);
  pruefe(g.name, "Zurückgedreht: wieder hochkant und eingepasst", z.lage === "hochkant" && Math.abs(z.ansicht.s - z.fit.s) < 1e-6);
  if (k === "i13") {
    await foto(page, "i13-01-blatt-skizze.png");
  }

  // Größe der Knöpfe und ihre Namen
  const knoepfe = await page.evaluate(() => [...document.querySelectorAll("#blatt button")].filter((b) => b.getClientRects().length).map((b) => {
    const r = b.getBoundingClientRect();
    return { name: (b.getAttribute("aria-label") || b.textContent || "").trim(), b: Math.round(r.width), h: Math.round(r.height) };
  }));
  const kleinster = knoepfe.reduce((m, x) => Math.min(m, x.h, x.b), Infinity);
  pruefe(g.name, "Knöpfe auf dem Blatt mindestens 38 px (Umschalter 38, sonst 44)", kleinster >= 38, knoepfe.map((x) => `${x.name} ${x.b}×${x.h}`).join("; "));
  pruefe(g.name, "Jeder Knopf hat einen Namen", knoepfe.every((x) => x.name.length > 0));

  // Zeit zum Zeichnen (Beispiel und groß), normal und mit 4-fach gebremster CPU
  if (k === "se") {
    for (const bremse of [1, 4]) {
      await page.cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
      for (const id of ["g-beispiel", "g-gross"]) {
        await geheZu(page, "#plan-" + id);
        for (const stil of ["skizze", "sauber"]) {
          await page.evaluate((s) => window.vorschau.stil(s), stil);
          const t = await page.evaluate(() => window.vorschau.misseBild(5));
          messwerte[`Zeichnen bis zum Bild (Median ms), iPhone SE, CPU ×${bremse}, ${id}, ${stil}`] = Math.round(t.median);
        }
        await page.evaluate(() => window.vorschau.stil("skizze"));
      }
    }
    await page.cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  }

  pruefe(g.name, "Keine Seitenfehler oder Warnungen", page.fehler.length === 0, page.fehler.join(" | "));
  pruefe(g.name, "Keine Anfragen an fremde Server", page.fremd.length === 0, page.fremd.join(", "));
  await ctx.close();
}

// -------------------------------------------------------------------------
// B. Handys quer
// -------------------------------------------------------------------------
for (const schluessel of ["seQuer", "i13Quer"]) {
  const g = GERAETE[schluessel], k = schluessel === "seQuer" ? "se" : "i13";
  const { ctx, page } = await neueSeite(browser, g);
  for (const id of GAERTEN) {
    await geheZu(page, "#plan-" + id);
    const stoer = await verdeckt(page);
    pruefe(g.name, `${id}: Grundstück frei von Bedienelementen`, stoer.length === 0, stoer.join(", "));
    messwerte[`${g.name}: Maßstab eingepasst (px je m), ${id}`] = Math.round((await zustand(page)).fit.s * 10) / 10;
  }
  await geheZu(page, "#plan-g-beispiel");
  await foto(page, `${k}-15-quer.png`);
  await tippeAuf(page, g, "#blatt-legende-knopf");
  await page.waitForTimeout(250);
  pruefe(g.name, "Legende quer: Spalte rechts", await page.evaluate(() => { const r = document.getElementById("blatt-legende").getBoundingClientRect(); return r.right > innerWidth - 20 && r.height > innerHeight * 0.8; }));
  await foto(page, `${k}-16-quer-legende.png`);
  const p = await page.evaluate(() => window.vorschau.punktVon("beispiel-16"));
  await tippe(page, g, p[0], p[1]);
  await page.waitForTimeout(250);
  pruefe(g.name, "Steckbrief quer (Apfelbaum, selbst eingezeichnet)", (await text(page, "#steckbrief-titel")) === "Apfelbaum" && /selbst eingezeichnet/.test(await text(page, "#steckbrief-angaben")));
  if (k === "i13") await foto(page, "i13-17-quer-steckbrief.png");
  pruefe(g.name, "Keine Seitenfehler oder Warnungen", page.fehler.length === 0, page.fehler.join(" | "));
  pruefe(g.name, "Keine Anfragen an fremde Server", page.fremd.length === 0, page.fremd.join(", "));
  await ctx.close();
}

// -------------------------------------------------------------------------
// C. Desktop
// -------------------------------------------------------------------------
{
  const g = GERAETE.desktop;
  const { ctx, page } = await neueSeite(browser, g);
  await geheZu(page, "");
  await foto(page, "desktop-00-meine-gaerten.png");
  await geheZu(page, "#editor-g-beispiel");
  await foto(page, "desktop-03-editor.png");
  await page.click("#ed-plan");
  await page.waitForTimeout(400);
  let z = await zustand(page);
  pruefe(g.name, "Blatt am Rechner: Legende als Spalte offen, Plan daneben", z.lage === "breit" && z.legende && (await verdeckt(page)).length === 0, (await verdeckt(page)).join(", "));
  const legendeGanz = await page.evaluate(() => { const e = document.getElementById("blatt-legende"); return e.scrollHeight <= e.clientHeight + 1; });
  pruefe(g.name, "Legende am Rechner ohne Rollen ganz zu sehen", legendeGanz);
  await foto(page, "desktop-01-blatt.png");
  // Mausrad
  const s0 = z.ansicht.s, unterMaus = (a) => [(560 - a.ox) / a.s, (a.oy - 380) / a.s];
  const m0 = unterMaus(z.ansicht);
  await page.mouse.move(560, 380);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(450);
  z = await zustand(page);
  const m1 = unterMaus(z.ansicht), versatz = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]);
  pruefe(g.name, "Mausrad vergrößert, der Punkt unter der Maus bleibt stehen", z.ansicht.s > s0 * 1.2 && versatz < 0.2, `${s0.toFixed(1)} -> ${z.ansicht.s.toFixed(1)} px/m, Versatz ${versatz.toFixed(2)} m`);
  await page.click("#zoom-raus");
  await page.click("#zoom-raus");
  await page.click("#zoom-raus");
  await page.waitForTimeout(250);
  z = await zustand(page);
  pruefe(g.name, "„−“ verkleinert bis eingepasst", Math.abs(z.ansicht.s - z.fit.s) < 1e-6);
  // Ziehen mit der Maus
  await page.click("#zoom-rein");
  z = await zustand(page);
  const ox0 = z.ansicht.ox;
  await page.mouse.move(600, 420); await page.mouse.down(); await page.mouse.move(650, 440, { steps: 6 }); await page.mouse.up();
  await page.waitForTimeout(250);
  z = await zustand(page);
  pruefe(g.name, "Ziehen mit der Maus verschiebt", Math.abs(z.ansicht.ox - ox0 - 50) < 3);
  await page.click("#blatt-einpassen");
  // Sauber + Steckbrief (Gemüsebeet)
  await page.click('.umschalter button[data-stil="sauber"]');
  await page.waitForTimeout(300);
  const p = await page.evaluate(() => window.vorschau.punktVon("beispiel-13"));
  await page.mouse.click(p[0], p[1]);
  await page.waitForTimeout(250);
  pruefe(g.name, "Steckbrief am Rechner (Gemüsebeet, 32 m², selbst eingezeichnet)", (await text(page, "#steckbrief-titel")) === "Gemüsebeet" && /32 m²/.test(await text(page, "#steckbrief-angaben")));
  await foto(page, "desktop-02-sauber-steckbrief.png");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  pruefe(g.name, "Esc schließt zuerst den Steckbrief", !(await sichtbar(page, "#steckbrief")) && (await sichtbar(page, "#blatt")));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  pruefe(g.name, "Esc schließt dann das Blatt (zurück zum Editor)", !(await sichtbar(page, "#blatt")) && (await sichtbar(page, "#editor")));
  // Großes Grundstück am Rechner
  await geheZu(page, "#plan-g-gross");
  await foto(page, "desktop-04-gross.png");
  for (const bremse of [1, 4]) {
    await page.cdp.send("Emulation.setCPUThrottlingRate", { rate: bremse });
    for (const stil of ["skizze", "sauber"]) {
      await page.evaluate((s) => window.vorschau.stil(s), stil);
      const t = await page.evaluate(() => window.vorschau.misseBild(5));
      messwerte[`Zeichnen bis zum Bild (Median ms), Desktop, CPU ×${bremse}, g-gross, ${stil}`] = Math.round(t.median);
    }
  }
  await page.cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  pruefe(g.name, "Keine Seitenfehler oder Warnungen", page.fehler.length === 0, page.fehler.join(" | "));
  pruefe(g.name, "Keine Anfragen an fremde Server", page.fremd.length === 0, page.fremd.join(", "));
  await ctx.close();
}

// -------------------------------------------------------------------------
// D. Hinweis „Mit zwei Fingern vergrößern“: einmal je Sitzung, nur am Handy
// -------------------------------------------------------------------------
{
  const g = GERAETE.se;
  const { ctx, page } = await neueSeite(browser, g, { zoomHinweis: true });
  await geheZu(page, "");
  await tippeAuf(page, g, '.garten__aktion--plan[data-garten="g-beispiel"]');
  await page.waitForTimeout(300);
  const erst = (await sichtbar(page, "#toast")) && /zwei Fingern/.test(await text(page, "#toast"));
  await foto(page, "se-17-zoomhinweis.png");
  await tippeAuf(page, g, "#blatt-zurueck");
  await page.waitForTimeout(300);
  await tippeAuf(page, g, '.garten__aktion--plan[data-garten="g-gross"]');
  await page.waitForTimeout(300);
  const zweit = await sichtbar(page, "#toast");
  pruefe(g.name, "Hinweis „Mit zwei Fingern vergrößern“ beim ersten Öffnen, danach nicht mehr", erst && !zweit);
  await ctx.close();
}
await browser.close();

// -------------------------------------------------------------------------
// Ergebnis
// -------------------------------------------------------------------------
const ok = ergebnisse.filter((e) => e.ok).length;
const zeilen = [
  `Prüfung der Vorschau attrappe.html – ${new Date().toISOString()}`,
  `${ok} von ${ergebnisse.length} Prüfungen bestanden.`,
  "",
  ...ergebnisse.map((e) => `${e.ok ? "OK    " : "FEHLER"} [${e.geraet}] ${e.name}${e.detail ? "  -> " + e.detail : ""}`),
  "",
  "Messwerte:",
  ...Object.entries(messwerte).map(([k, v]) => `  ${k}: ${v}`),
  "",
  "Bildschirmfotos (bilder/): " + bilder.join(", "),
];
writeFileSync(HIER + "messungen/attrappe-pruefung.txt", zeilen.join("\n") + "\n");
writeFileSync(HIER + "messungen/attrappe-pruefung.json", JSON.stringify({ ergebnisse, messwerte, bilder }, null, 1));
console.log(`\n${ok} von ${ergebnisse.length} bestanden`);
console.log(Object.entries(messwerte).map(([k, v]) => `  ${k}: ${v}`).join("\n"));
process.exit(ok === ergebnisse.length ? 0 : 1);
