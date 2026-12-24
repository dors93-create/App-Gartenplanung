// =========================================================================
// Messung: Knopf „Plan ansehen“ bzw. „Plan“ im Kopf der Flächenbilanz –
// ungünstigster Fall. Wie messe-app-varianten.mjs (App aus ist3, Port 5321,
// erfundener Garten, kein Netz). Die Texte im Kopf werden für die Messung
// auf lange Werte gesetzt: ein langer Gartenname und „2.146 m² · amtlich
// 2.149 m²“ bzw. zugeklappt mit Sommerbild „Sommerbild 2024 · 2.146 m²“.
// Gemessen: Höhe der Karte zugeklappt und aufgeklappt, ob die Unterzeile
// ganz zu sehen ist, und ob sich Knopf und Luftbild-Zeile überdecken.
// =========================================================================
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("/opt/node22/lib/node_modules/playwright");
const HIER = new URL("..", import.meta.url).pathname;
const garten = JSON.parse(readFileSync(HIER + "messungen/beispielgaerten.json", "utf8")).find((b) => b.garten.id === "g-beispiel").garten;
const GERAETE = [
  { name: "iPhone SE", ...devices["iPhone SE"] },
  { name: "iPhone 13", ...devices["iPhone 13"] },
  { name: "iPhone SE quer", ...devices["iPhone SE landscape"] },
  { name: "iPhone 13 quer", ...devices["iPhone 13 landscape"] },
  { name: "Desktop", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 },
];
const MESSE = () => {
  const ganz = (e) => e.scrollWidth <= e.clientWidth + 1;
  const r = (e) => { const x = e.getBoundingClientRect(); return { l: x.left, o: x.top, r: x.right, u: x.bottom }; };
  const knopf = document.getElementById("messung-plan");
  const lb = document.getElementById("luftbild");
  const lbSichtbar = lb && lb.getClientRects().length > 0;
  const ueber = (a, b) => a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;
  return {
    hoehe: Math.round(document.getElementById("bilanz").getBoundingClientRect().height),
    unterzeileGanz: ganz(document.getElementById("bilanz-flaeche").parentElement),
    nameGanz: ganz(document.getElementById("bilanz-name")),
    knopfBreite: knopf ? Math.round(knopf.getBoundingClientRect().width) : 0,
    luftbildZeileSichtbar: lbSichtbar,
    knopfUeberLuftbild: !!(knopf && lbSichtbar && ueber(r(knopf), r(lb))),
  };
};
const ergebnis = [];
const browser = await chromium.launch();
for (const g of GERAETE) {
  const { name, ...optionen } = g;
  const ctx = await browser.newContext({ ...optionen, locale: "de-DE" });
  const page = await ctx.newPage();
  await page.route("**/*", (r) => (new URL(r.request().url()).hostname === "127.0.0.1" ? r.continue() : r.abort()));
  await page.addInitScript((gt) => {
    if (sessionStorage.getItem("gesaet")) return;
    sessionStorage.setItem("gesaet", "1");
    localStorage.setItem("gruenriss:garten:" + gt.id, JSON.stringify({ ...gt, name: "Am Schlossgarten 117a, Rheda" }));
  }, garten);
  await page.goto("http://127.0.0.1:5321/");
  await page.waitForTimeout(1500);
  if (await page.locator("#gaerten").isHidden()) await page.locator("#gaerten-knopf").click();
  await page.evaluate(() => document.querySelector(".garten__oeffnen").click());
  await page.waitForFunction(() => !document.getElementById("ed-toolbar").hidden, null, { timeout: 15000 });
  await page.waitForTimeout(1200);
  for (const text of ["", "Plan ansehen", "Plan"]) {
    await page.evaluate((t) => {
      document.getElementById("messung-plan")?.remove();
      const kopf = document.getElementById("bilanz-kopf");
      let zeile = document.getElementById("messung-zeile");
      if (!zeile) {
        zeile = document.createElement("div");
        zeile.id = "messung-zeile";
        zeile.style.cssText = "display:flex;align-items:center;gap:4px";
        kopf.before(zeile);
        zeile.append(kopf);
        kopf.style.flex = "1";
        kopf.style.minWidth = "0";
      }
      document.getElementById("bilanz-flaeche").textContent = "2.146 m² · amtlich 2.149 m²";
      if (!t) return; // Vergleich: ohne Knopf
      const plan = document.createElement("button");
      plan.id = "messung-plan";
      plan.type = "button";
      plan.className = "btn btn--ghost";
      plan.textContent = t;
      plan.style.cssText = "flex:none;padding:8px 10px;margin-right:6px";
      zeile.append(plan);
      document.getElementById("bilanz-flaeche").textContent = "2.146 m² · amtlich 2.149 m²";
    }, text);
    await page.waitForTimeout(150);
    const zu = await page.evaluate(() => document.getElementById("bilanz-kopf").getAttribute("aria-expanded"));
    const z1 = await page.evaluate(MESSE);
    // umschalten (auf- bzw. zuklappen) und noch einmal messen
    await page.evaluate(() => document.getElementById("bilanz-kopf").click());
    await page.waitForTimeout(400);
    await page.evaluate(() => { document.getElementById("bilanz-flaeche").textContent = "2.146 m² · amtlich 2.149 m²"; });
    const z2 = await page.evaluate(MESSE);
    const offenErst = zu === "true";
    ergebnis.push({ geraet: name, text, zugeklappt: offenErst ? z2 : z1, aufgeklappt: offenErst ? z1 : z2 });
    await page.screenshot({ path: `${HIER}bilder/app-messung-bilanzkopf-${(text || "ohne").replace(/ /g, "-")}-${name.replace(/ /g, "-")}.png` });
    await page.evaluate(() => document.getElementById("bilanz-kopf").click());
    await page.waitForTimeout(300);
  }
  await ctx.close();
}
await browser.close();
const kurz = ergebnis.map((e) => `${e.geraet} – ${e.text ? "„" + e.text + "“" : "ohne Knopf"} (${e.zugeklappt.knopfBreite} px): zugeklappt ${e.zugeklappt.hoehe} px, Unterzeile ganz ${e.zugeklappt.unterzeileGanz}, Name ganz ${e.zugeklappt.nameGanz}; aufgeklappt ${e.aufgeklappt.hoehe} px, Unterzeile ganz ${e.aufgeklappt.unterzeileGanz}, Luftbild-Zeile ${e.aufgeklappt.luftbildZeileSichtbar ? "da" : "nicht da"}, Knopf überdeckt sie ${e.aufgeklappt.knopfUeberLuftbild}`).join("\n");
writeFileSync(HIER + "messungen/app-bilanzkopf.txt", "Messung Knopf im Kopf der Flächenbilanz, ungünstigster Fall (ist3, 2d71b6e) – " + new Date().toISOString() + "\n(Name „Am Schlossgarten 117a, Rheda“, Unterzeile „2.146 m² · amtlich 2.149 m²“)\n\n" + kurz + "\n");
console.log(kurz);
