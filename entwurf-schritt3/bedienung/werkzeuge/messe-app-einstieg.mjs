// =========================================================================
// Messung: Wo passt der Knopf „Plan ansehen“ in die heutige App?
// -------------------------------------------------------------------------
// Öffnet die App (Stand ist3 = 2d71b6e, lokal auf Port 5321) mit einem
// erfundenen Beispielgarten im Speicher und misst
//   1. in „Meine Gärten“ die Zeile der kleinen Aktionen eines Gartens –
//      wie sie ist und mit einem zusätzlichen „Plan ansehen“ (nur im
//      Browser eingesetzt, src/ bleibt unverändert);
//   2. im Editor die Werkzeugleiste im Ruhezustand – wie sie ist, mit
//      „Plan ansehen“ vor „Schließen“ und zusätzlich mit den Knöpfen, die
//      Schritt 2 dort bringt („Automatisch ergänzen“, „Vorschläge prüfen“);
//   3. zum Vergleich die Leiste beim Bearbeiten eines Objekts (die höchste,
//      nach ihr richtet der Editor das Einpassen des Grundstücks aus).
// Kein Netz: Jede Anfrage, die nicht an 127.0.0.1 geht, wird abgebrochen
// und gezählt (Luftbild, Kataster, Adresssuche).
// Aufruf: node messe-app-einstieg.mjs   (der Server muss laufen)
// =========================================================================
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("/opt/node22/lib/node_modules/playwright");

const HIER = new URL("..", import.meta.url).pathname;
const APP = "http://127.0.0.1:5321/";
const beispiele = JSON.parse(readFileSync(HIER + "messungen/beispielgaerten.json", "utf8"));
const garten = beispiele.find((b) => b.garten.id === "g-beispiel").garten;

const GERAETE = [
  { name: "iPhone SE", ...devices["iPhone SE"] },
  { name: "iPhone 13", ...devices["iPhone 13"] },
  { name: "iPhone SE quer", ...devices["iPhone SE landscape"] },
  { name: "Desktop", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
];

// Rahmen eines Elements (gerundet) oder null
const RAHMEN = (e) => {
  if (!e || !e.getClientRects().length) return null;
  const r = e.getBoundingClientRect();
  return { l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), b: Math.round(r.width), h: Math.round(r.height) };
};

async function misst(page, wo) {
  return page.evaluate(({ wo, rahmenText }) => {
    const rahmen = new Function("return " + rahmenText)();
    const knoepfe = [...document.querySelectorAll(wo + " button")].filter((k) => k.getClientRects().length);
    const zeilen = new Set(knoepfe.map((k) => Math.round(k.getBoundingClientRect().top)));
    return { rahmen: rahmen(document.querySelector(wo)), zeilen: zeilen.size, knoepfe: knoepfe.map((k) => ({ text: k.textContent.trim(), ...rahmen(k) })) };
  }, { wo, rahmenText: RAHMEN.toString() });
}

const ergebnis = [];
const browser = await chromium.launch();
for (const g of GERAETE) {
  const { name, ...optionen } = g;
  const ctx = await browser.newContext({ ...optionen, locale: "de-DE" });
  const page = await ctx.newPage();
  const fremd = [];
  const fehler = [];
  page.on("pageerror", (e) => fehler.push(e.message));
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === "127.0.0.1") return r.continue();
    fremd.push(u.hostname);
    return r.abort();
  });
  await page.addInitScript((gt) => {
    if (sessionStorage.getItem("gesaet")) return;
    sessionStorage.setItem("gesaet", "1");
    localStorage.setItem("gruenriss:garten:" + gt.id, JSON.stringify(gt));
  }, garten);
  await page.goto(APP);
  await page.waitForTimeout(1500);
  if (await page.locator("#gaerten").isHidden()) await page.locator("#gaerten-knopf").click();
  await page.waitForTimeout(300);

  const zeile = { geraet: name, bild: optionen.viewport };
  // --- 1. Gärtenliste ---------------------------------------------------
  zeile.liste = await misst(page, ".garten__aktionen");
  await page.screenshot({ path: `${HIER}bilder/app-heute-liste-${name.replace(/ /g, "-")}.png` });
  // „Plan ansehen“ hinter „Weiter planen“ einsetzen (nur zur Messung)
  await page.evaluate(() => {
    const weiter = document.querySelector(".garten__aktion--weiter");
    const plan = weiter.cloneNode(false);
    plan.className = "garten__aktion garten__aktion--plan";
    plan.textContent = "Plan ansehen";
    weiter.after(plan);
  });
  zeile.listeMitPlan = await misst(page, ".garten__aktionen");
  await page.screenshot({ path: `${HIER}bilder/app-messung-liste-mit-plan-${name.replace(/ /g, "-")}.png` });
  // Variante: „Als Datei sichern“ kürzer als „Sichern“
  await page.evaluate(() => { document.querySelector(".garten__aktion--sichern").textContent = "Sichern"; });
  zeile.listeMitPlanKurz = await misst(page, ".garten__aktionen");

  // --- 2. Editor im Ruhezustand ------------------------------------------
  await page.evaluate(() => document.querySelector(".garten__oeffnen").click());
  await page.waitForFunction(() => !document.getElementById("ed-toolbar").hidden, null, { timeout: 15000 });
  await page.waitForTimeout(1200);
  zeile.leisteRuhe = await misst(page, "#ed-toolbar");
  zeile.bilanz = await page.evaluate((t) => new Function("return " + t)()(document.getElementById("bilanz")), RAHMEN.toString());
  await page.screenshot({ path: `${HIER}bilder/app-heute-editor-${name.replace(/ /g, "-")}.png` });
  await page.evaluate(() => {
    const zu = document.getElementById("ed-close");
    const plan = zu.cloneNode(false);
    plan.id = "messung-plan";
    plan.textContent = "Plan ansehen";
    zu.before(plan);
  });
  await page.waitForTimeout(100);
  zeile.leisteRuheMitPlan = await misst(page, "#ed-toolbar");
  await page.screenshot({ path: `${HIER}bilder/app-messung-editor-mit-plan-${name.replace(/ /g, "-")}.png` });
  // Dazu die Knöpfe aus Schritt 2 (so wie sie dort im Ruhezustand stehen
  // könnten): „Automatisch ergänzen“ und „Vorschläge prüfen (12)“
  await page.evaluate(() => {
    const plan = document.getElementById("messung-plan");
    for (const [text, art] of [["Vorschläge prüfen (12)", "btn btn--primary"], ["Automatisch ergänzen", "btn btn--ghost"]]) {
      const k = plan.cloneNode(false);
      k.removeAttribute("id");
      k.className = art + " messung-schritt2";
      k.textContent = text;
      plan.before(k);
    }
  });
  await page.waitForTimeout(100);
  zeile.leisteRuheMitPlanUndSchritt2 = await misst(page, "#ed-toolbar");
  await page.screenshot({ path: `${HIER}bilder/app-messung-editor-schritt2-mit-plan-${name.replace(/ /g, "-")}.png` });
  await page.evaluate(() => document.querySelectorAll(".messung-schritt2").forEach((k) => k.remove()));
  // Ohne „Plan ansehen“, nur Schritt 2 – zum Vergleich
  await page.evaluate(() => {
    const plan = document.getElementById("messung-plan");
    for (const [text, art] of [["Vorschläge prüfen (12)", "btn btn--primary"], ["Automatisch ergänzen", "btn btn--ghost"]]) {
      const k = plan.cloneNode(false);
      k.removeAttribute("id");
      k.className = art + " messung-schritt2";
      k.textContent = text;
      plan.before(k);
    }
    plan.remove();
  });
  await page.waitForTimeout(100);
  zeile.leisteRuheNurSchritt2 = await misst(page, "#ed-toolbar");
  await page.evaluate(() => document.querySelectorAll(".messung-schritt2").forEach((k) => k.remove()));

  // --- 3. Leiste beim Bearbeiten (Haus antippen) --------------------------
  const haus = await page.evaluate(() => {
    const e = [...document.querySelectorAll(".masslabel--wert")].find((x) => x.getClientRects().length && /Haus/.test(x.textContent));
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: e.textContent };
  });
  if (haus) {
    if (optionen.hasTouch) await page.touchscreen.tap(haus.x, haus.y);
    else await page.mouse.click(haus.x, haus.y);
    await page.waitForTimeout(800);
    zeile.leisteBearbeiten = await misst(page, "#ed-toolbar");
  }
  zeile.fremdeAnfragenAbgebrochen = fremd.length;
  zeile.fremdeZiele = [...new Set(fremd)];
  zeile.seitenfehler = fehler;
  ergebnis.push(zeile);
  await ctx.close();
}
await browser.close();

// Kurzfassung
const kurz = ergebnis.map((z) => {
  const h = (m) => (m && m.rahmen ? m.rahmen.h : "–");
  return [
    `${z.geraet} (${z.bild.width} × ${z.bild.height})`,
    `  Gärtenliste: Aktionen heute ${z.liste.zeilen} Zeile(n), Breite ${z.liste.rahmen.b} px; mit „Plan ansehen“ ${z.listeMitPlan.zeilen} Zeile(n); dazu „Sichern“ statt „Als Datei sichern“: ${z.listeMitPlanKurz.zeilen} Zeile(n)`,
    `    Knöpfe mit Plan: ${z.listeMitPlan.knoepfe.map((k) => `${k.text} ${k.b}px@${k.o}`).join(" | ")}`,
    `  Leiste Ruhe heute: ${h(z.leisteRuhe)} px hoch, Knopfzeilen ${z.leisteRuhe.zeilen}; mit „Plan ansehen“: ${h(z.leisteRuheMitPlan)} px, Knopfzeilen ${z.leisteRuheMitPlan.zeilen}`,
    `  Leiste Ruhe mit Schritt-2-Knöpfen: ohne Plan ${h(z.leisteRuheNurSchritt2)} px (${z.leisteRuheNurSchritt2.zeilen} Zeilen), mit Plan ${h(z.leisteRuheMitPlanUndSchritt2)} px (${z.leisteRuheMitPlanUndSchritt2.zeilen} Zeilen)`,
    `  Leiste beim Bearbeiten (Haus): ${h(z.leisteBearbeiten)} px; Flächenbilanz ${z.bilanz ? z.bilanz.b + " × " + z.bilanz.h : "–"} px`,
    `  Fremde Anfragen abgebrochen: ${z.fremdeAnfragenAbgebrochen} (${z.fremdeZiele.join(", ")}); Seitenfehler: ${z.seitenfehler.length}`,
  ].join("\n");
}).join("\n");
writeFileSync(HIER + "messungen/app-einstieg.json", JSON.stringify(ergebnis, null, 1));
writeFileSync(HIER + "messungen/app-einstieg.txt", "Messung „Plan ansehen“ in der heutigen App (ist3, 2d71b6e) – " + new Date().toISOString() + "\n\n" + kurz + "\n");
console.log(kurz);
