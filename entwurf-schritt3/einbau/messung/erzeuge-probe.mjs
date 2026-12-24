// =========================================================================
// Erzeugt aus dem Prototyp (prototyp.html) ein ES-Modul für die Messungen:
//   kopie/src/planblatt-probe.js
// Nur für die Messung von Bündelgröße und Zeichenzeit – NICHT der spätere
// Baustein der App (den baut der Entwurf „zeichnen“). Der Zeichen-Code des
// Prototyps bleibt dabei unverändert; geändert wird nur, was die Testseite
// an die eigene Seite band (globale Namen, Adresszeile, Schriften von
// Google, rough.js von jsdelivr), und unten kommt eine kleine Brücke dazu:
// plandaten.js (Garten im Speicherformat 5) -> Objekte im Meter-Format des
// Prototyps.
// Aufruf: node messung/erzeuge-probe.mjs <prototyp.html> <ziel.js>
// =========================================================================
import fs from "node:fs";

const [quelle, ziel] = process.argv.slice(2);
const html = fs.readFileSync(quelle, "utf8");
const anfang = html.lastIndexOf("<script>");
const ende = html.lastIndexOf("</script>");
let js = html.slice(anfang + "<script>".length, ende);

const ersetze = (alt, neu, alle = false) => {
  if (!js.includes(alt)) throw new Error("nicht gefunden: " + alt.slice(0, 60));
  js = alle ? js.split(alt).join(neu) : js.replace(alt, neu);
};

// Hülle der Testseite weg (eigene Funktion, "use strict" – ein Modul ist das ohnehin)
ersetze('"use strict";\n', "");
ersetze("(() => {\n", "");
js = js.slice(0, js.lastIndexOf("})();"));
// Garten und Ansicht werden pro Garten neu gesetzt
ersetze("const GARTEN = {", "let GARTEN = {");
ersetze("const ANSICHT = macheAnsicht([268, 722], 55);", "let ANSICHT = macheAnsicht([268, 722], 55);");
// Schriften aus dem Bündel der App (Fontsource), nicht von Google
ersetze(`familie: 'Caveat, "Bradley Hand", "Segoe Print", cursive'`, `familie: '"Caveat Variable", "Bradley Hand", "Segoe Print", cursive'`);
ersetze(`familie: "Geist, system-ui, sans-serif"`, `familie: '"Geist Variable", system-ui, sans-serif'`);
// Nichts an der Seite der App verändern: Klasse am Blatt statt am <body>,
// keine Adresszeile, kein data-Feld an <html>
ersetze(`document.body.classList.toggle("sauber", stil === "sauber");`, `document.getElementById("plan").classList.toggle("sauber", stil === "sauber");`);
ersetze(`document.documentElement.dataset.fertig = stil;`, `document.getElementById("plan").dataset.fertig = stil;`);
ersetze(`if (!document.documentElement.dataset.fertig) return;`, `if (!document.getElementById("plan").dataset.fertig) return;`);
ersetze(`try { history.replaceState(null, "", stil === "sauber" ? "#sauber" : "#skizze"); } catch (e) { /* egal */ }`, "");
// Titelzeile mit dem Namen des Gartens
ersetze("`Entwurf nach der Handskizze · Grundstück ca. ${flaeche} m²`", "`${GARTEN.name} · Grundstück ${flaeche.toLocaleString(\"de-DE\")} m²`", true);
// Start der Testseite weg – das macht oeffnePlan (unten)
const start = js.indexOf("// Start: erst wenn die Schriften da sind");
js = js.slice(0, start);

const kopf = `// =========================================================================
// PROBE (nur Messung): Zeichen-Code des Prototyps „Gartenplan Prototyp“ als
// Modul – erzeugt von messung/erzeuge-probe.mjs. Nicht von Hand ändern.
// =========================================================================
import rough from "roughjs";
import "@fontsource-variable/caveat";
import "./planblatt-probe.css";
import { planAusGarten, objektBei } from "./plandaten.js";
`;

const bruecke = `
// =========================================================================
// Brücke (nur Probe): Blatt aus plandaten.js -> Objekte des Prototyps
// =========================================================================
const SYMBOL_FUER = {
  haus: "gartenhaus", garage: "gartenhaus", carport: "gartenhaus", ueberdachung: "gartenhaus",
  gartenhaus: "gartenhaus", gewaechshaus: "gartenhaus",
  stellplatz: "terrasse", terrasse: "terrasse", weg: "weg", pool: "wasserbecken",
  beet: "beet", rasen: "rasen", baum: "baum", nachbarbaum: "baum", hecke: "hecke", zaun: "zaun",
};
function symbolZaun(o, z) {
  const { stift: s, a } = z, g = el("g");
  g.append(s.linie(ringPx(o, a), { strich: FARBE.holzDunkel, staerke: 1.3, strichDeckkraft: 0.9, rau: 0.5, seed: z.n() }));
  return g;
}
SYMBOLE.zaun = { name: "Zaun", rang: 8, zeichne: symbolZaun };

function alsProtoGarten(plan) {
  const objekte = [];
  for (const o of plan.objekte) {
    const typ = SYMBOL_FUER[o.typ];
    if (!typ) continue;
    const name = o.name || o.typName;
    if (o.art === "flaeche") {
      o.form.forEach((vieleck, i) => objekte.push({
        id: o.id + "-" + i, quelle: o.id, typ, art: "flaeche", name, standort: "sonne", coords: vieleck[0],
        etikett: i === 0 && o.flaeche > 8 && !o.rest ? { lage: "innen" } : undefined,
      }));
    } else if (o.art === "kreis") {
      objekte.push({ id: o.id, quelle: o.id, typ, art: "kreis", name, form: o.radius >= 2.5 ? "solitaer" : "kugel", center: o.mitte, radius: o.radius });
    } else {
      objekte.push({ id: o.id, quelle: o.id, typ, art: "linie", name, coords: o.punkte, breite: o.breite || 0.6, hoehe: o.hoehe || 1.5, enden: ["rund", "rund"] });
    }
  }
  const groesstes = plan.grundstueck.slice().sort((a, b) => flaecheVon(b[0]) - flaecheVon(a[0]))[0];
  return { name: plan.name, grundstueck: groesstes[0], objekte };
}
// Das Grundstück in den Platz des Prototyps einpassen (x 268–826, y 117–722)
function passendeAnsicht(g) {
  const u = umrissVon(g.grundstueck), b = u.x2 - u.x1, h = u.y2 - u.y1;
  const m = Math.min(558 / b, 605 / h);
  return macheAnsicht([268 + (558 - b * m) / 2 - u.x1 * m, 722 - (605 - h * m) / 2 + u.y1 * m], m);
}

let aktuellerPlan = null;
const blattDialog = document.getElementById("plan");
blattDialog.addEventListener("close", () => { blattDialog.hidden = true; zeigeSteckbrief(null); });
document.getElementById("plan-zu").addEventListener("click", () => blattDialog.close());

// Öffnet das Blatt für einen Garten (Speicherformat 5). Rückgabe: das Blatt
// aus plandaten.js (oder { fehler }).
export async function oeffnePlan(garten) {
  const t0 = performance.now();
  const plan = planAusGarten(garten);
  const t1 = performance.now();
  if (plan.fehler) return plan;
  aktuellerPlan = plan;
  GARTEN = alsProtoGarten(plan);
  ANSICHT = passendeAnsicht(GARTEN);
  blattDialog.hidden = false;
  if (blattDialog.showModal) blattDialog.showModal(); else blattDialog.setAttribute("open", "");
  await Promise.all([
    document.fonts.load('500 20px "Caveat Variable"'), document.fonts.load('700 20px "Caveat Variable"'),
    document.fonts.load('400 13px "Geist Variable"'), document.fonts.load('650 13px "Geist Variable"'),
  ]).catch(() => {});
  const t2 = performance.now();
  zeichneBlatt(aktuellerStil);
  const t3 = performance.now();
  window.__planMessung = { daten: t1 - t0, schriften: t2 - t1, zeichnen: t3 - t2, elemente: document.getElementById("blatt").querySelectorAll("*").length };
  return plan;
}
// Für die Messung: einen Stil zeichnen und die Zeit zurückgeben
export function zeichneStil(stil) {
  const t = performance.now();
  zeichneBlatt(stil);
  return { ms: performance.now() - t, elemente: document.getElementById("blatt").querySelectorAll("*").length };
}
`;

fs.writeFileSync(ziel, kopf + js + bruecke);
console.log("geschrieben:", ziel, (kopf + js + bruecke).length, "Zeichen");
