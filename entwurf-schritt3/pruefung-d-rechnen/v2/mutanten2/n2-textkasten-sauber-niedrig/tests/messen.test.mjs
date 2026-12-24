// =========================================================================
// Test des Mess-Bausteins src/messen.js – ohne Browser
// -------------------------------------------------------------------------
// Geprüft: Längen und Flächen stimmen mit dem Kataster überein (gemessen wird
// in UTM-Metern, wie beim Grundstück); Kreise (Bäume); von Hand „über Kreuz“
// gezeichnete Flächen; zusammengesetzte Flächen mit Loch (Rest-Rasen); und
// dass auch Punkte weit weg von NRW nichts zum Absturz bringen.
// Aufruf: npm test
// =========================================================================
import proj4 from "proj4";

const m = await import(new URL("../src/messen.js", import.meta.url).href);
let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

// -------------------------------------------------------------------------
// Bausteine für die Prüfungen
// -------------------------------------------------------------------------
// Alle Flächen werden hier in Metern beschrieben – im Messnetz des Katasters
// (UTM32), von einem Punkt in Rheda-Wiedenbrück aus – und für den Baustein in
// Grad umgerechnet (so kommen sie auch von der Karte).
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const OST0 = 451000, NORD0 = 5744500;
const punkt = (x, y) => proj4("EPSG:25832", "EPSG:4326", [OST0 + x, NORD0 + y]);
const ring = (...ecken) => [...ecken.map(([x, y]) => punkt(x, y)), punkt(ecken[0][0], ecken[0][1])];
const rechteck = (x, y, breite, hoehe) => ring([x, y], [x + breite, y], [x + breite, y + hoehe], [x, y + hoehe]);
const flaeche = (coords) => ({ id: "f", typ: "terrasse", art: "flaeche", coords });
const etwa = (a, soll, spiel = 0.01) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const z = (wert, stellen = 3) => (Number.isFinite(wert) ? wert.toFixed(stellen) : String(wert));
// Fläche in m² direkt aus den Metern (Gauß'sche Trapezformel) – zum Vergleich.
const sollFlaeche = (ecken) => Math.abs(ecken.reduce((s, [x, y], i) => { const [x2, y2] = ecken[(i + 1) % ecken.length]; return s + x * y2 - x2 * y; }, 0)) / 2;

// -------------------------------------------------------------------------
// Messen wie das Kataster
// -------------------------------------------------------------------------
pruefe("Abstand: 10 m nach Osten und 8 m nach Norden sind auf den Millimeter 10 m und 8 m", etwa(m.abstandMeter(punkt(0, 0), punkt(10, 0)), 10, 0.001) && etwa(m.abstandMeter(punkt(0, 0), punkt(0, 8)), 8, 0.001), `${z(m.abstandMeter(punkt(0, 0), punkt(10, 0)), 4)} m, ${z(m.abstandMeter(punkt(0, 0), punkt(0, 8)), 4)} m`);
pruefe("… auch schräg und über eine lange Strecke (34,9 m; 500 m)", etwa(m.abstandMeter(punkt(3, 4), punkt(3 + 21, 4 + 27.8)), Math.hypot(21, 27.8), 0.001) && etwa(m.abstandMeter(punkt(0, 0), punkt(300, 400)), 500, 0.001));
pruefe("Fläche: ein Rechteck 10 m × 8 m hat 80,00 m²", etwa(m.ringFlaeche(rechteck(0, 0, 10, 8)), 80), z(m.ringFlaeche(rechteck(0, 0, 10, 8))));
// Ein Grundstück wie in den Browser-Tests: neun Ecken, gut 2.000 m².
const GRUNDSTUECK = [[0, 0], [22, -3], [45, 2], [48, 28], [40, 38], [35, 40], [22, 44], [5, 40], [-4, 20]];
pruefe("Fläche: ein Grundstück mit neun Ecken – genau die Fläche, die das Kataster aus denselben Punkten rechnet", etwa(m.ringFlaeche(ring(...GRUNDSTUECK)), sollFlaeche(GRUNDSTUECK)), `${z(m.ringFlaeche(ring(...GRUNDSTUECK)))} gegen ${z(sollFlaeche(GRUNDSTUECK))} m²`);
// (Die einfache Umrechnung „Grad mal fester Faktor“ läge hier gut 1 m² daneben.)
const einfach = (r) => { const fx = 111320 * Math.cos((r[0][1] * Math.PI) / 180); let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * fx * r[i + 1][1] * 111320 - r[i + 1][0] * fx * r[i][1] * 111320; return Math.abs(s) / 2; };
pruefe("… die einfache Umrechnung in Grad läge hier mehr als 1 m² daneben (deshalb UTM)", Math.abs(einfach(ring(...GRUNDSTUECK)) - sollFlaeche(GRUNDSTUECK)) > 1, `${z(einfach(ring(...GRUNDSTUECK)), 1)} gegen ${z(sollFlaeche(GRUNDSTUECK), 1)} m²`);
pruefe("Ring mit weniger als drei Ecken: Fläche 0", m.ringFlaeche([punkt(0, 0), punkt(5, 0), punkt(0, 0)]) === 0 && m.ringFlaeche([]) === 0);
pruefe("Vieleck mit Loch: Außenring minus Loch (100 − 16 = 84 m²); ohne Ringe 0", etwa(m.polygonFlaeche([rechteck(0, 0, 10, 10), rechteck(3, 3, 4, 4)]), 84) && m.polygonFlaeche([]) === 0);
const mitte = m.ringMitte(rechteck(0, 0, 10, 8));
pruefe("Mitte eines Rings: der Schwerpunkt seiner Ecken", etwa(m.abstandMeter(mitte, punkt(5, 4)), 0, 0.001));

// -------------------------------------------------------------------------
// Kreise (Bäume)
// -------------------------------------------------------------------------
const kreis = m.kreisRing(punkt(20, 20), 3);
const abstaende = kreis.map((p) => m.abstandMeter(punkt(20, 20), p));
pruefe("Kreis: 48 Ecken und der Schlusspunkt; jede Ecke liegt auf den Millimeter 3 m vom Mittelpunkt", kreis.length === 49 && kreis[0][0] === kreis[48][0] && kreis[0][1] === kreis[48][1] && abstaende.every((a) => etwa(a, 3, 0.001)), `${z(Math.min(...abstaende), 4)} bis ${z(Math.max(...abstaende), 4)} m`);
pruefe("… seine Fläche ist die des Vielecks mit 48 Ecken (knapp π·r²)", etwa(m.ringFlaeche(kreis), 0.5 * 48 * 9 * Math.sin((2 * Math.PI) / 48)), z(m.ringFlaeche(kreis)));
const griff = m.radiusPunkt(punkt(20, 20), 4.5);
pruefe("Radius-Griff: genau östlich des Mittelpunkts, im Abstand des Radius", griff[1] === punkt(20, 20)[1] && griff[0] > punkt(20, 20)[0] && etwa(m.abstandMeter(punkt(20, 20), griff), 4.5, 0.001), z(m.abstandMeter(punkt(20, 20), griff), 4));
pruefe("Fläche eines Baums: π·r²", etwa(m.objektFlaeche({ art: "kreis", center: punkt(0, 0), radius: 3 }), Math.PI * 9, 1e-9));

// -------------------------------------------------------------------------
// Von Hand gezeichnete Flächen – auch „über Kreuz“
// -------------------------------------------------------------------------
const lForm = ring([0, 0], [10, 0], [10, 4], [4, 4], [4, 8], [0, 8]);
pruefe("gewöhnliche Fläche (L-Form): ein Teilstück, 56 m²", m.teilstuecke(lForm).length === 1 && etwa(m.objektFlaeche(flaeche(lForm)), 56), z(m.objektFlaeche(flaeche(lForm))));
// Vier Ecken in der Reihenfolge einer „Fliege“: Die Kanten kreuzen sich.
const fliege = ring([0, 0], [10, 0], [0, 8], [10, 8]);
pruefe("über Kreuz gezeichnetes Viereck: zwei Dreiecke, zusammen 40 m² (halb so groß wie das Rechteck)", m.teilstuecke(fliege).length === 2 && etwa(m.objektFlaeche(flaeche(fliege)), 40), `${m.teilstuecke(fliege).length} Teile, ${z(m.objektFlaeche(flaeche(fliege)))} m²`);
pruefe("… die einfache Formel hätte dafür 0 m² ergeben", etwa(m.ringFlaeche(fliege), 0));
// Eine kleine Schlaufe an einer Ecke: Sie zählt dazu, statt abgezogen zu werden.
const schlaufe = ring([0, 0], [10, 0], [10, 8], [6, 8], [8, 10], [8, 6], [0, 8]);
pruefe("Fläche mit einer kleinen Schlaufe: Die Schlaufe zählt dazu (72 + 2 = 74 m²)", etwa(m.objektFlaeche(flaeche(schlaufe)), 74), z(m.objektFlaeche(flaeche(schlaufe))));
// Alle Ecken auf einer Linie (hier: auf demselben Breitengrad): keine Fläche –
// und kein Absturz.
const strich = [[8.29, 51.85], [8.2901, 51.85], [8.2902, 51.85], [8.29, 51.85]];
pruefe("alle Ecken auf einer Linie: (so gut wie) 0 m²; als Teilstück bleibt die Fläche, wie sie ist", m.objektFlaeche(flaeche(strich)) < 0.001 && m.teilstuecke(strich).length === 1 && m.teilstuecke(strich)[0][0] === strich, z(m.objektFlaeche(flaeche(strich)), 6));
// Der Rest-Rasen: zusammengesetzt aus zwei Vielecken, eines mit Loch.
const rest = { id: "r", typ: "rasen", art: "flaeche", rest: true, multi: [[rechteck(0, 0, 10, 10), rechteck(3, 3, 4, 4)], [rechteck(20, 0, 5, 5)]] };
pruefe("zusammengesetzte Fläche (Rest-Rasen): Summe der Vielecke, Löcher abgezogen (84 + 25 = 109 m²)", etwa(m.objektFlaeche(rest), 109), z(m.objektFlaeche(rest)));

// -------------------------------------------------------------------------
// Weit weg von NRW: Hauptsache, es kommt immer eine Zahl heraus
// -------------------------------------------------------------------------
// (So etwas kann aus einer von Hand bearbeiteten Datei kommen. Dort kann das
// Messnetz UTM32 nicht mehr rechnen – der Baustein darf trotzdem nicht
// abbrechen, sonst ließe sich der ganze Garten nicht öffnen.)
const endlich = (wert) => (Array.isArray(wert) ? wert.every(endlich) : Number.isFinite(wert));
const alles = (p) => {
  const dreieck = [p, [p[0] + 0.001, p[1]], [p[0], Math.max(-90, Math.min(90, p[1] + 0.001))], p];
  return [m.abstandMeter(p, [p[0] + 0.001, p[1]]), m.kreisRing(p, 3), m.radiusPunkt(p, 3), m.ringFlaeche(dreieck), m.ringMitte(dreieck), m.objektFlaeche(flaeche(dreieck)), m.teilstuecke(dreieck)];
};
const ORTE = [[-89, 0], [-81, 0], [99, 0], [100, 45], [180, 0], [-180, 0], [0, 90], [0, -90], [180, 90], [-180, -90], [9, 0], [8.29, 51.85], [370, 10]];
let fehler = "";
try { for (const ort of ORTE) if (!endlich(alles(ort))) fehler += ` [${ort}]`; } catch (e) { fehler += " Abbruch: " + e.message; }
pruefe("am Äquator, am Pol, an der Datumsgrenze, bei 89° West: alles liefert Zahlen, nichts bricht ab", fehler === "", fehler);
const fern = m.kreisRing([-89, 0], 3);
pruefe("Baum bei 89° West: ein geschlossener Ring mit 49 Punkten um den Mittelpunkt (rund 3 m)", fern.length === 49 && endlich(fern) && fern.every((p) => Math.abs(p[0] + 89) < 0.001 && Math.abs(p[1]) < 0.001) && etwa(m.abstandMeter([-89, 0], fern[0]), 3, 0.05), z(m.abstandMeter([-89, 0], fern[0])));
// 3.000 zufällige Punkte auf der ganzen Welt (fester Zufall: jedes Mal dieselben).
let saat = 7;
const zufall = () => { saat = (saat * 1664525 + 1013904223) % 4294967296; return saat / 4294967296; };
fehler = "";
try { for (let i = 0; i < 3000 && !fehler; i++) { const ort = [zufall() * 360 - 180, zufall() * 180 - 90]; if (!endlich(alles(ort))) fehler = ` [${ort}]`; } } catch (e) { fehler = " Abbruch: " + e.message; }
pruefe("3.000 zufällige Punkte auf der ganzen Welt: alles liefert Zahlen, nichts bricht ab", fehler === "", fehler);

// -------------------------------------------------------------------------
// Was der Baustein nach außen anbietet
// -------------------------------------------------------------------------
pruefe("eine Linie (Zaun, Hecke) hat keine Fläche", m.objektFlaeche({ typ: "zaun", art: "linie", coords: [[8.28, 51.84], [8.2802, 51.84], [8.2802, 51.8402]] }) === 0);
const erwartet = ["abstandMeter", "kreisRing", "linienLaenge", "linienMitte", "meterJeGrad", "objektFlaeche", "polygonFlaeche", "radiusPunkt", "ringFlaeche", "ringMitte", "teilstuecke"];
pruefe("alle Funktionen, die der Editor braucht, sind vorhanden", erwartet.every((name) => typeof m[name] === "function"), erwartet.filter((name) => typeof m[name] !== "function").join(", "));

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
