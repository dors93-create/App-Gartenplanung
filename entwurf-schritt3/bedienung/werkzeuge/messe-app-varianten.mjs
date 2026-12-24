// =========================================================================
// Messung: Varianten für den Weg in die Planansicht – in der heutigen App
// -------------------------------------------------------------------------
// Wie messe-app-einstieg.mjs (App aus ist3 auf Port 5321, erfundener
// Beispielgarten, kein Netz), aber mit diesen Varianten – jeweils nur im
// Browser eingesetzt, src/ bleibt unverändert:
//   Liste A  heute (Weiter planen · Als Datei sichern · Löschen)
//   Liste B  + „Plan ansehen“ als vierte kleine Aktion
//   Liste C  wie B, „Als Datei sichern“ heißt „Sichern“
//   Liste D  heute + Mini-Plan (56 × 56) rechts neben Name und Angaben
//   Bilanz   kleiner Knopf „Plan“ im Kopf der Flächenbilanz (links vom Pfeil)
// Gemessen werden die Höhe eines Garten-Eintrags, die Zeilen der Knopf-
// beschriftungen und – bei der Flächenbilanz – ihre Höhe vorher/nachher und
// ob Name und Fläche noch ganz zu sehen sind.
// Aufruf: node messe-app-varianten.mjs   (der Server muss laufen)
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

// Im Browser: Höhe des ersten Eintrags und je Aktion die Zahl der Textzeilen
const LISTE = () => {
  const eintrag = document.querySelector(".garten");
  const zeilenVon = (k) => {
    const hoehe = parseFloat(getComputedStyle(k).lineHeight) || 16;
    const innen = k.getBoundingClientRect().height - parseFloat(getComputedStyle(k).paddingTop) - parseFloat(getComputedStyle(k).paddingBottom);
    return Math.round(innen / hoehe);
  };
  return {
    eintragHoehe: Math.round(eintrag.getBoundingClientRect().height),
    aktionen: [...eintrag.querySelectorAll(".garten__aktion")].map((k) => `${k.textContent.trim()}: ${zeilenVon(k)} Z.`),
    infoZeilen: (() => { const i = eintrag.querySelector(".garten__info"); return Math.round(i.getBoundingClientRect().height / (parseFloat(getComputedStyle(i).lineHeight) || 16)); })(),
  };
};

const ergebnis = [];
const browser = await chromium.launch();
for (const g of GERAETE) {
  const { name, ...optionen } = g;
  const ctx = await browser.newContext({ ...optionen, locale: "de-DE" });
  const page = await ctx.newPage();
  const fremd = [];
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
  const datei = name.replace(/ /g, "-");
  const z = { geraet: name };

  z.listeA = await page.evaluate(LISTE);
  await page.evaluate(() => {
    const weiter = document.querySelector(".garten__aktion--weiter");
    const plan = weiter.cloneNode(false);
    plan.className = "garten__aktion garten__aktion--plan";
    plan.textContent = "Plan ansehen";
    weiter.after(plan);
  });
  z.listeB = await page.evaluate(LISTE);
  await page.evaluate(() => { document.querySelector(".garten__aktion--sichern").textContent = "Sichern"; });
  z.listeC = await page.evaluate(LISTE);
  await page.screenshot({ path: `${HIER}bilder/app-messung-liste-C-${datei}.png` });
  // D: zurück zu heute, dazu ein Mini-Plan rechts im großen Knopf
  await page.evaluate(() => {
    document.querySelector(".garten__aktion--plan").remove();
    document.querySelector(".garten__aktion--sichern").textContent = "Als Datei sichern";
    const eintrag = document.querySelector(".garten");
    const oeffnen = eintrag.querySelector(".garten__oeffnen");
    const zeile = document.createElement("div");
    zeile.style.cssText = "display:flex;align-items:flex-start;gap:8px";
    oeffnen.before(zeile);
    zeile.append(oeffnen);
    oeffnen.style.flex = "1";
    oeffnen.style.minWidth = "0";
    const mini = document.createElement("button");
    mini.type = "button";
    mini.setAttribute("aria-label", "Plan ansehen");
    mini.style.cssText = "flex:none;width:56px;height:56px;margin:8px 8px 0 0;border:0;border-radius:10px;background:#f5efe0;box-shadow:inset 0 0 0 1px #e6dcc6";
    zeile.append(mini);
  });
  z.listeD = await page.evaluate(LISTE);
  await page.screenshot({ path: `${HIER}bilder/app-messung-liste-D-${datei}.png` });

  // Editor öffnen, Flächenbilanz vorher/nachher
  await page.evaluate(() => document.querySelector(".garten__oeffnen").click());
  await page.waitForFunction(() => !document.getElementById("ed-toolbar").hidden, null, { timeout: 15000 });
  await page.waitForTimeout(1200);
  const BILANZ = () => {
    const b = document.getElementById("bilanz").getBoundingClientRect();
    const name = document.getElementById("bilanz-name");
    const flaeche = document.getElementById("bilanz-flaeche");
    const ganz = (e) => e.scrollWidth <= e.clientWidth + 1;
    const kopf = document.getElementById("bilanz-kopf").getBoundingClientRect();
    return { hoehe: Math.round(b.height), breite: Math.round(b.width), kopfHoehe: Math.round(kopf.height), nameGanz: ganz(name), flaecheText: flaeche.textContent, unterzeileGanz: ganz(flaeche.parentElement) };
  };
  z.bilanzVorher = await page.evaluate(BILANZ);
  await page.evaluate(() => {
    const kopf = document.getElementById("bilanz-kopf");
    const zeile = document.createElement("div");
    zeile.style.cssText = "display:flex;align-items:center;gap:4px";
    kopf.before(zeile);
    zeile.append(kopf);
    kopf.style.flex = "1";
    kopf.style.minWidth = "0";
    const plan = document.createElement("button");
    plan.type = "button";
    plan.className = "btn btn--ghost";
    plan.textContent = "Plan";
    plan.style.cssText = "flex:none;padding:8px 12px;margin-right:6px";
    zeile.append(plan);
  });
  await page.waitForTimeout(150);
  z.bilanzMitPlan = await page.evaluate(BILANZ);
  await page.screenshot({ path: `${HIER}bilder/app-messung-bilanz-mit-plan-${datei}.png` });
  z.fremdeAnfragenAbgebrochen = fremd.length;
  ergebnis.push(z);
  await ctx.close();
}
await browser.close();

const kurz = ergebnis.map((z) => [
  `${z.geraet}`,
  `  Eintrag „Meine Gärten“: A heute ${z.listeA.eintragHoehe} px (${z.listeA.aktionen.join(", ")}; Angaben ${z.listeA.infoZeilen} Z.)`,
  `                          B + Plan ansehen ${z.listeB.eintragHoehe} px (${z.listeB.aktionen.join(", ")})`,
  `                          C + Plan, „Sichern“ ${z.listeC.eintragHoehe} px (${z.listeC.aktionen.join(", ")})`,
  `                          D heute + Mini-Plan ${z.listeD.eintragHoehe} px (Angaben ${z.listeD.infoZeilen} Z.)`,
  `  Flächenbilanz: vorher ${z.bilanzVorher.breite} × ${z.bilanzVorher.hoehe} px (Kopf ${z.bilanzVorher.kopfHoehe}), mit „Plan“ ${z.bilanzMitPlan.breite} × ${z.bilanzMitPlan.hoehe} px (Kopf ${z.bilanzMitPlan.kopfHoehe}); Name ganz: ${z.bilanzMitPlan.nameGanz}, Unterzeile ganz: ${z.bilanzMitPlan.unterzeileGanz} („${z.bilanzMitPlan.flaecheText}“)`,
  `  Fremde Anfragen abgebrochen: ${z.fremdeAnfragenAbgebrochen}`,
].join("\n")).join("\n");
writeFileSync(HIER + "messungen/app-varianten.json", JSON.stringify(ergebnis, null, 1));
writeFileSync(HIER + "messungen/app-varianten.txt", "Messung Varianten „Plan ansehen“ (ist3, 2d71b6e) – " + new Date().toISOString() + "\n\n" + kurz + "\n");
console.log(kurz);
