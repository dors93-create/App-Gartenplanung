// =========================================================================
// Test des Rechen-Bausteins src/bilanz.js (mit src/typen.js) – ohne Browser
// -------------------------------------------------------------------------
// Geprüft: die Flächenbilanz (Gruppen, Überlappungen nach Stapelfolge,
// Beschneiden auf das Grundstück, mehrere Flurstücke, Zahlen, die genau
// aufgehen, Bäume – eigene und Nachbarbäume getrennt, samt der Zeile „1 Baum · 6 beim
// Nachbarn“ –, Zaun und Hecke, die Fläche der Hecken als Grün, unbekannte Typen, dazu eine Gegenprobe durch Auszählen
// von Rasterpunkten), der Rest-Rasen (freie Fläche, Nachführen, nichts mehr
// frei, gescheiterte Verschneidung), das Umstellen älterer Gärten und die
// amtliche Fläche.
// Aufruf: npm test
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";
import proj4 from "proj4";

// Der Baustein meldet eine gescheiterte Verschneidung mit console.warn. Hier
// ist das Scheitern Absicht – die Meldungen würden die Ausgabe nur unlesbar
// machen.
console.warn = () => {};
const b = await import(new URL("../src/bilanz.js", import.meta.url).href);
const t = await import(new URL("../src/typen.js", import.meta.url).href);
let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

// -------------------------------------------------------------------------
// Bausteine für die Prüfungen
// -------------------------------------------------------------------------
// Alle Flächen werden hier in Metern beschrieben (von der linken unteren Ecke
// des Grundstücks aus) und für den Baustein in Grad umgerechnet – so, wie er
// selbst zurückrechnet (Rheda-Wiedenbrück).
const LNG0 = 8.28, LAT0 = 51.84;
const METER_X = 111320 * Math.cos((LAT0 * Math.PI) / 180), METER_Y = 111320;
const punkt = (x, y) => [LNG0 + x / METER_X, LAT0 + y / METER_Y];
// Rechteck als geschlossener Ring: linke untere Ecke (x, y), Breite, Höhe.
const rechteck = (x, y, breite, hoehe) => [punkt(x, y), punkt(x + breite, y), punkt(x + breite, y + hoehe), punkt(x, y + hoehe), punkt(x, y)];
// Objekte, wie der Editor sie anlegt.
let nr = 0;
const flaeche = (typ, ring, mehr = {}) => ({ id: "o" + ++nr, typ, art: "flaeche", coords: ring, ...mehr });
const baum = (x, y, mehr = {}) => ({ id: "o" + ++nr, typ: "baum", art: "kreis", center: punkt(x, y), radius: 3, ...mehr });
const restRasen = (form, mehr = {}) => ({ id: "o" + ++nr, typ: "rasen", art: "flaeche", rest: true, multi: form, ...mehr });
// Das Grundstück: 50 m × 20 m = 1.000 m² (als Form: ein Vieleck mit einem Ring).
const GRUNDSTUECK = [[rechteck(0, 0, 50, 20)]];
// Kleine Helfer zum Ablesen der Bilanz.
const teil = (bilanz, id) => bilanz.teile.find((x) => x.id === id) || { qm: 0, prozent: 0, anteil: 0 };
const kurz = (bilanz) => bilanz.teile.map((x) => `${x.id} ${x.qm} m² ${x.prozent} %`).join(" | ") + ` | ${bilanz.baeume} Bäume | gesamt ${bilanz.gesamt}`;
const summe = (liste) => liste.reduce((s, x) => s + x, 0);
const etwa = (a, soll, spiel = 0.01) => Math.abs(a - soll) <= spiel;
const kopie = (x) => JSON.parse(JSON.stringify(x));
// Eine Verschneidung, die immer scheitert.
const KAPUTT = { difference: () => { throw new Error("kaputt"); }, intersection: () => { throw new Error("kaputt"); } };

// -------------------------------------------------------------------------
// Typen und Gruppen
// -------------------------------------------------------------------------
pruefe("Gruppen in fester Reihenfolge: Bebaut – Befestigt – Wasser – Grün – Noch offen", t.GRUPPEN.map((g) => g.id + ":" + g.name).join(" ") === "bebaut:Bebaut befestigt:Befestigt wasser:Wasser gruen:Grün offen:Noch offen");
const zuordnung = { haus: "bebaut", gartenhaus: "bebaut", gewaechshaus: "bebaut", carport: "bebaut", terrasse: "befestigt", weg: "befestigt", stellplatz: "befestigt", pool: "wasser", rasen: "gruen", beet: "gruen" };
pruefe("jeder Flächen-Typ gehört zur vereinbarten Gruppe", Object.entries(zuordnung).every(([typ, gruppe]) => t.gruppeVon({ typ }) === gruppe), Object.keys(zuordnung).filter((typ) => t.gruppeVon({ typ }) !== zuordnung[typ]).join(", "));
pruefe("jeder Flächen- und Kreis-Typ nennt eine Gruppe, die es gibt", Object.values(t.TYPEN).filter((typ) => typ.art !== "linie").every((typ) => t.GRUPPEN.some((g) => g.id === typ.gruppe)));
// (Seit der Antwort der Nutzerin vom 25.12.2026 zählt eine Hecke als Grün.)
pruefe("Zaun und Hecke sind Linien – der Zaun ohne Gruppe, die Hecke zählt als „Grün“; der Zaun hat eine feste Strichstärke (3 Bildpunkte), die Hecke keine – sie ist so breit, wie sie ist", ["zaun", "hecke"].every((typ) => t.TYPEN[typ].art === "linie") && t.TYPEN.zaun.gruppe === null && t.TYPEN.hecke.gruppe === "gruen" && t.TYPEN.zaun.breite === 3 && !("breite" in t.TYPEN.hecke));
{
  // Die Breite einer Hecke in Metern (Rückmeldung der Nutzerin, 25.12.2026).
  const hecke = (mehr = {}) => ({ id: "h", typ: "hecke", art: "linie", coords: [[8, 51], [8.001, 51]], ...mehr });
  pruefe("Breite einer Hecke: die gespeicherte (1,5 m) – ohne Angabe 0,8 m (HECKE_BREITE_M)", t.HECKE_BREITE_M === 0.8 && t.heckenBreite(hecke({ breite: 1.5 })) === 1.5 && t.heckenBreite(hecke()) === 0.8, `${t.heckenBreite(hecke({ breite: 1.5 }))} / ${t.heckenBreite(hecke())}`);
  pruefe("… eine unbrauchbare Angabe (0, negativ, kein Zahlenwert) gilt wie keine: 0,8 m", [0, -1, NaN, Infinity, "2", null].every((breite) => t.heckenBreite(hecke({ breite })) === 0.8));
  pruefe("… alles andere hat keine Breite – auch ein Zaun nicht, der früher eine Hecke war und ihre Angabe noch trägt", t.heckenBreite(hecke({ typ: "zaun", breite: 1.5 })) === 0 && t.heckenBreite(hecke({ art: "flaeche", breite: 1.5 })) === 0 && t.heckenBreite({ typ: "baum", art: "kreis", radius: 3 }) === 0 && !t.istHecke(hecke({ typ: "zaun" })) && t.istHecke(hecke()) && !t.istHecke(null));
}
pruefe("… kommt ein Zaun doch als Fläche vor (von Hand bearbeitete Datei), zählt er als „Befestigt“ – eine Hecke als „Grün“", t.gruppeVon({ typ: "zaun" }) === "befestigt" && t.gruppeVon({ typ: "hecke" }) === "gruen");
pruefe("unbekannter Typ (auch ein Name wie „toString“): Gruppe „Befestigt“, Rang in der Mitte", t.gruppeVon({ typ: "sandkasten" }) === "befestigt" && t.gruppeVon({ typ: "toString" }) === "befestigt" && t.rangVon({ typ: "sandkasten" }) === 2 && t.rangVon({ typ: "toString" }) === 2);
pruefe("Stapelfolge wie bisher: Rasen < Beet < Terrasse < Pool < Haus < Baum", ["rasen", "beet", "terrasse", "pool", "haus", "baum"].map((typ) => t.rangVon({ typ })).join() === "0,1,2,3,4,5");
// Der Nachbarbaum (B7): ein Kreis wie der Baum – heller, gestrichelt, nicht
// in der Reihe zum Zeichnen; in der Stapelfolge zwischen Gebäuden und
// eigenen Bäumen.
const NB = t.TYPEN.nachbarbaum;
const hell = (farbe) => { const [r, g, bl] = [1, 3, 5].map((i) => parseInt(farbe.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * bl; };
pruefe("Nachbarbaum: ein eigener Typ „Nachbarbaum“ – ein Kreis wie der Baum, Gruppe „Grün“, nicht in der Reihe zum Zeichnen (wie Garage und Überdachung), mit gestricheltem Rand; nur er ist gestrichelt", !!NB && NB.name === "Nachbarbaum" && NB.art === "kreis" && NB.gruppe === "gruen" && NB.inReihe === false && NB.gestrichelt === true && t.istBekannterTyp("nachbarbaum") && t.typNameVon("nachbarbaum") === "Nachbarbaum" && Object.keys(t.TYPEN).filter((k) => t.TYPEN[k].gestrichelt).join() === "nachbarbaum", JSON.stringify(NB));
pruefe("… heller gefüllt als der Baum (#b5ddb0 statt #3f9b46), der Rand wie beim Baum", !!NB && NB.farbe === "#b5ddb0" && hell(NB.farbe) > hell(t.TYPEN.baum.farbe) + 40 && NB.rand === t.TYPEN.baum.rand, NB && `${NB.farbe} (${hell(NB.farbe).toFixed(0)}) gegen ${t.TYPEN.baum.farbe} (${hell(t.TYPEN.baum.farbe).toFixed(0)})`);
pruefe("… in der Stapelfolge zwischen Gebäuden und eigenen Bäumen: Haus < Nachbarbaum < Baum (ragt seine Krone über die eines eigenen Baums, liegt der eigene oben)", ["haus", "garage", "gartenhaus"].every((typ) => t.rangVon({ typ }) < t.rangVon({ typ: "nachbarbaum" })) && t.rangVon({ typ: "nachbarbaum" }) < t.rangVon({ typ: "baum" }), String(t.rangVon({ typ: "nachbarbaum" })));
pruefe("… in der Reihenfolge der Typen gleich hinter dem Baum (so stehen beide in der Zeile „Typ“: Baum, Nachbarbaum)", Object.keys(t.TYPEN).filter((k) => t.TYPEN[k].art === "kreis").join() === "baum,nachbarbaum");

// -------------------------------------------------------------------------
// Ganze Zahlen, die genau aufgehen (Verfahren der größten Reste)
// -------------------------------------------------------------------------
pruefe("drei gleiche Teile von 100: 34 + 33 + 33 (einfaches Runden ergäbe 99)", gleich(b.verteileGanzzahlig([1 / 3, 1 / 3, 1 / 3], 100), [34, 33, 33]), b.verteileGanzzahlig([1 / 3, 1 / 3, 1 / 3], 100).join("+"));
pruefe("… und von 2.146 m²: 716 + 715 + 715 (einfaches Runden ergäbe 2.145)", gleich(b.verteileGanzzahlig([1 / 3, 1 / 3, 1 / 3], 2146), [716, 715, 715]));
pruefe("der größte Nachkommarest bekommt den fehlenden Zähler: 20 % und 80 % von 2.146 = 429 + 1.717", gleich(b.verteileGanzzahlig([0.2, 0.8], 2146), [429, 1717]));
pruefe("einfaches Runden ergäbe hier 101: 33,5 + 33,5 + 33 wird 34 + 33 + 33", gleich(b.verteileGanzzahlig([0.335, 0.335, 0.33], 100), [34, 33, 33]) && Math.round(33.5) + Math.round(33.5) + 33 === 101, b.verteileGanzzahlig([0.335, 0.335, 0.33], 100).join("+"));
pruefe("ein Teil ohne Anteil bekommt nie etwas ab", gleich(b.verteileGanzzahlig([0.5, 0, 0.5], 101), [51, 0, 50]));
pruefe("ein sehr kleiner Teil kann 0 bekommen – die Summe stimmt trotzdem", gleich(b.verteileGanzzahlig([0.999, 0.001], 100), [100, 0]));
// Viele zufällige Aufteilungen (feste Zufallsfolge, damit der Test wiederholbar ist).
let saat = 42;
const zufall = () => (saat = (saat * 1103515245 + 12345) % 2147483648) / 2147483648;
let aufgegangen = true, nahDran = true;
for (let lauf = 0; lauf < 500; lauf++) {
  const roh = Array.from({ length: 2 + Math.floor(zufall() * 4) }, () => (zufall() < 0.2 ? 0 : zufall()));
  if (summe(roh) === 0) continue;
  const anteile = roh.map((x) => x / summe(roh));
  for (const gesamt of [100, 2146, 7]) {
    const ganze = b.verteileGanzzahlig(anteile, gesamt);
    if (summe(ganze) !== gesamt || ganze.some((x) => !Number.isInteger(x) || x < 0)) aufgegangen = false;
    if (ganze.some((x, i) => Math.abs(x - anteile[i] * gesamt) >= 1 || (anteile[i] === 0 && x !== 0))) nahDran = false;
  }
}
pruefe("500 zufällige Aufteilungen: Die ganzen Zahlen ergeben immer genau die Summe", aufgegangen);
pruefe("… und jede liegt weniger als 1 neben dem genauen Wert", nahDran);

// -------------------------------------------------------------------------
// Flächenbilanz
// -------------------------------------------------------------------------
let bilanz = b.berechneBilanz(GRUNDSTUECK, [], 1000);
pruefe("leerer Garten: alles „Noch offen“ (1.000 m², 100 %), sonst keine Gruppe", gleich(bilanz.teile.map((x) => [x.id, x.name, x.qm, x.prozent]), [["offen", "Noch offen", 1000, 100]]) && bilanz.gesamt === 1000 && bilanz.baeume === 0, kurz(bilanz));

// Haus 10 × 10 m, dazu der Rest-Rasen
const haus = flaeche("haus", rechteck(5, 5, 10, 10));
let rasen = restRasen(b.freieFlaeche(GRUNDSTUECK, [haus]));
bilanz = b.berechneBilanz(GRUNDSTUECK, [haus, rasen], 1000);
pruefe("Haus + Rest-Rasen: Bebaut 100 m² (10 %), Grün 900 m² (90 %) – „Noch offen“ fehlt (kein Rechenrest)", gleich(bilanz.teile.map((x) => [x.id, x.qm, x.prozent]), [["bebaut", 100, 10], ["gruen", 900, 90]]), kurz(bilanz));
pruefe("Gruppen ohne Anteil werden ausgelassen", bilanz.teile.every((x) => x.anteil > 0) && !bilanz.teile.some((x) => ["befestigt", "wasser", "offen"].includes(x.id)));
pruefe("die Anteile ergeben zusammen 1", etwa(summe(bilanz.teile.map((x) => x.anteil)), 1, 1e-9));

// Die m² beziehen sich auf die Grundstücksfläche der App, nicht auf das Maß der Karte
bilanz = b.berechneBilanz(GRUNDSTUECK, [haus, rasen], 2146.3);
pruefe("m² beziehen sich auf die angegebene Grundstücksfläche: 10 % von 2.146 = 215, Rest 1.931 – zusammen genau 2.146", bilanz.gesamt === 2146 && teil(bilanz, "bebaut").qm === 215 && teil(bilanz, "gruen").qm === 1931 && summe(bilanz.teile.map((x) => x.qm)) === 2146 && summe(bilanz.teile.map((x) => x.prozent)) === 100, kurz(bilanz));
bilanz = b.berechneBilanz(GRUNDSTUECK, [haus], null);
pruefe("fehlt die Grundstücksfläche, gilt die Fläche auf der Karte (1.000 m²)", bilanz.gesamt === 1000 && teil(bilanz, "bebaut").qm === 100 && teil(bilanz, "offen").qm === 900, kurz(bilanz));

// Überlappungen: Es zählt, was auf der Karte oben liegt
const terrasse = flaeche("terrasse", rechteck(0, 0, 10, 10));
const pool = flaeche("pool", rechteck(5, 0, 10, 10)); // zur Hälfte auf der Terrasse
const haus2 = flaeche("haus", rechteck(10, 0, 10, 10)); // zur Hälfte auf dem Pool
const beet = flaeche("beet", rechteck(15, 0, 10, 10)); // zur Hälfte unter dem Haus
const rasenGanz = flaeche("rasen", rechteck(0, 0, 50, 20)); // von Hand über alles gezogen
const stapel = [rasenGanz, terrasse, pool, haus2, beet];
bilanz = b.berechneBilanz(GRUNDSTUECK, stapel, 1000);
pruefe("Überlappung: Haus vor Pool vor Terrasse vor Beet vor Rasen – Bebaut 100, Befestigt 50, Wasser 50, Grün 800", gleich(bilanz.teile.map((x) => [x.id, x.qm, x.prozent]), [["bebaut", 100, 10], ["befestigt", 50, 5], ["wasser", 50, 5], ["gruen", 800, 80]]), kurz(bilanz));
pruefe("… unabhängig von der Reihenfolge, in der die Objekte angelegt wurden", gleich(b.berechneBilanz(GRUNDSTUECK, [...stapel].reverse(), 1000), bilanz) && gleich(b.berechneBilanz(GRUNDSTUECK, [pool, beet, rasenGanz, haus2, terrasse], 1000), bilanz));
pruefe("die Objektliste wird beim Rechnen nicht verändert", gleich(stapel.map((o) => o.typ), ["rasen", "terrasse", "pool", "haus", "beet"]));
bilanz = b.berechneBilanz(GRUNDSTUECK, [flaeche("beet", rechteck(0, 0, 10, 10)), flaeche("rasen", rechteck(5, 0, 10, 10))], 1000);
pruefe("Beet und Rasen überlappen: zusammen 150 m² Grün (nichts doppelt gezählt), 850 m² offen", teil(bilanz, "gruen").qm === 150 && teil(bilanz, "offen").qm === 850, kurz(bilanz));

// Beschneiden auf das Grundstück
bilanz = b.berechneBilanz(GRUNDSTUECK, [flaeche("terrasse", rechteck(-10, 5, 20, 10)), flaeche("haus", rechteck(60, 0, 10, 10))], 1000);
pruefe("was außerhalb des Grundstücks liegt, zählt nicht: halbe Terrasse = 100 m², Haus ganz draußen = keine Gruppe „Bebaut“", gleich(bilanz.teile.map((x) => [x.id, x.qm]), [["befestigt", 100], ["offen", 900]]), kurz(bilanz));
bilanz = b.berechneBilanz(GRUNDSTUECK, [flaeche("stellplatz", rechteck(-5, -5, 60, 30))], 1000);
pruefe("eine Fläche über das ganze Grundstück hinaus: 100 % Befestigt, nichts offen", gleich(bilanz.teile.map((x) => [x.id, x.qm, x.prozent]), [["befestigt", 1000, 100]]), kurz(bilanz));

// Mehrere Flurstücke (hier mit einer Lücke dazwischen, z. B. einem Weg)
const ZWEI = [[rechteck(0, 0, 20, 25)], [rechteck(30, 0, 20, 25)]];
const ueberBeide = flaeche("haus", rechteck(15, 0, 20, 10)); // 5 m links, 10 m Lücke, 5 m rechts
bilanz = b.berechneBilanz(ZWEI, [ueberBeide], 1000);
pruefe("zwei Flurstücke: Ein Haus über beide zählt nur mit den Teilen auf den Flurstücken (100 von 1.000 m²)", gleich(bilanz.teile.map((x) => [x.id, x.qm, x.prozent]), [["bebaut", 100, 10], ["offen", 900, 90]]), kurz(bilanz));
rasen = restRasen(b.freieFlaeche(ZWEI, [ueberBeide]));
pruefe("zwei Flurstücke: Der Rest-Rasen liegt auf beiden (900 m² in 2 Stücken)", rasen.multi.length === 2 && etwa(b.formFlaeche(rasen.multi), 900), `${rasen.multi.length} Stücke, ${b.formFlaeche(rasen.multi).toFixed(2)} m²`);

// Zahlen, die genau aufgehen
const drittel = [flaeche("haus", rechteck(0, 0, 10, 10)), flaeche("terrasse", rechteck(10, 0, 10, 10)), flaeche("rasen", rechteck(20, 0, 10, 10))];
bilanz = b.berechneBilanz([[rechteck(0, 0, 30, 10)]], drittel, 2146);
pruefe("drei gleiche Teile: Die Prozente ergeben genau 100 (je 33 oder 34 – einfaches Runden ergäbe 99)", summe(bilanz.teile.map((x) => x.prozent)) === 100 && bilanz.teile.length === 3 && bilanz.teile.every((x) => x.prozent === 33 || x.prozent === 34), kurz(bilanz));
pruefe("… und die m² genau die Grundstücksfläche (je 715 oder 716 – einfaches Runden ergäbe 2.145)", summe(bilanz.teile.map((x) => x.qm)) === 2146 && bilanz.teile.every((x) => x.qm === 715 || x.qm === 716), kurz(bilanz));
let immerGenau = true;
for (const gesamt of [1, 7, 99, 100, 101, 999, 2146, 2149]) {
  const x = b.berechneBilanz(GRUNDSTUECK, [haus, terrasse, pool, flaeche("beet", rechteck(30, 3, 7, 3)), flaeche("rasen", rechteck(20, 10, 13, 7))], gesamt);
  if (summe(x.teile.map((y) => y.qm)) !== gesamt || summe(x.teile.map((y) => y.prozent)) !== 100 || x.gesamt !== gesamt) immerGenau = false;
}
pruefe("gemischter Garten, verschiedene Grundstücksflächen: m² ergeben immer genau die Fläche, Prozente genau 100", immerGenau);

// Bäume: gezählt, nicht gemessen
const mitBaeumen = [haus, baum(30, 10), baum(40, 10), baum(45, 15)];
bilanz = b.berechneBilanz(GRUNDSTUECK, mitBaeumen, 1000);
pruefe("Bäume werden gezählt (3), haben aber keine Fläche: Bebaut 100, offen 900", bilanz.baeume === 3 && gleich(bilanz.teile.map((x) => [x.id, x.qm]), [["bebaut", 100], ["offen", 900]]), kurz(bilanz));
pruefe("ein Baum auf dem Haus nimmt dem Haus nichts weg", teil(b.berechneBilanz(GRUNDSTUECK, [haus, baum(10, 10)], 1000), "bebaut").qm === 100);
// Nachbarbäume: für sich gezählt, ohne Fläche
const nachbarbaum = (x, y, mehr = {}) => baum(x, y, { typ: "nachbarbaum", ...mehr });
bilanz = b.berechneBilanz(GRUNDSTUECK, [haus, baum(30, 10), nachbarbaum(40, 18), nachbarbaum(48, 2, { radius: 5 }), nachbarbaum(10, 10)], 1000);
pruefe("Nachbarbäume werden für sich gezählt (1 Baum, 3 Nachbarbäume) und haben keine Fläche – auch keiner auf dem Haus nimmt dem Haus etwas weg: Bebaut 100, offen 900", bilanz.baeume === 1 && bilanz.nachbarbaeume === 3 && gleich(bilanz.teile.map((x) => [x.id, x.qm]), [["bebaut", 100], ["offen", 900]]), kurz(bilanz) + ` | ${bilanz.nachbarbaeume} Nachbarbäume`);
pruefe("… ohne Nachbarbäume: 0 (die eigenen wie bisher); auch wenn sich die Bilanz nicht berechnen lässt, sind beide Zahlen da", b.berechneBilanz(GRUNDSTUECK, mitBaeumen, 1000).nachbarbaeume === 0 && b.berechneBilanz(GRUNDSTUECK, mitBaeumen, 1000).baeume === 3 && b.berechneBilanz(GRUNDSTUECK, [baum(1, 1), nachbarbaum(2, 2)], 1000, KAPUTT).nachbarbaeume === 1 && b.berechneBilanz(null, [baum(1, 1), nachbarbaum(2, 2)], 0).baeume === 1 && b.berechneBilanz(GRUNDSTUECK, [], 1000).nachbarbaeume === 0);
pruefe("… ein Kreis mit unbekanntem Typ (fremde Datei) zählt weiter als eigener Baum", gleich(b.zaehleBaeume([baum(1, 1, { typ: "apfel" }), nachbarbaum(2, 2), flaeche("beet", rechteck(0, 0, 2, 2))]), { baeume: 1, nachbarbaeume: 1 }));
// Die Zeile unter der Bilanz: „1 Baum“ / „3 Bäume“ – mit Nachbarbäumen „1 Baum · 6 beim Nachbarn“, ganz ohne eigene „6 Nachbarbäume“ / „1 Nachbarbaum“
const zeile = (eigene, nachbar) => b.baeumeText(eigene, nachbar);
pruefe("baeumeText: nur eigene Bäume wie bisher – „1 Baum“, „3 Bäume“; gar keine: leer", zeile(1, 0) === "1 Baum" && zeile(3, 0) === "3 Bäume" && zeile(0, 0) === "", [zeile(1, 0), zeile(3, 0), zeile(0, 0)].join(" | "));
pruefe("… mit Nachbarbäumen: „1 Baum · 6 beim Nachbarn“, „3 Bäume · 1 beim Nachbarn“", zeile(1, 6) === "1 Baum · 6 beim Nachbarn" && zeile(3, 1) === "3 Bäume · 1 beim Nachbarn" && zeile(12, 20) === "12 Bäume · 20 beim Nachbarn", [zeile(1, 6), zeile(3, 1)].join(" | "));
pruefe("… ganz ohne eigene Bäume: „6 Nachbarbäume“, „1 Nachbarbaum“", zeile(0, 6) === "6 Nachbarbäume" && zeile(0, 1) === "1 Nachbarbaum", [zeile(0, 6), zeile(0, 1)].join(" | "));

// Unbekannte Typen
bilanz = b.berechneBilanz(GRUNDSTUECK, [flaeche("sandkasten", rechteck(0, 0, 10, 10)), flaeche("pool", rechteck(5, 0, 10, 10)), flaeche("rasen", rechteck(0, 0, 20, 20))], 1000);
pruefe("unbekannter Typ zählt als „Befestigt“ – über dem Rasen, unter dem Pool: Befestigt 50, Wasser 100, Grün 250", gleich(bilanz.teile.map((x) => [x.id, x.qm]), [["befestigt", 50], ["wasser", 100], ["gruen", 250], ["offen", 600]]), kurz(bilanz));

// Der Rest-Rasen in der Bilanz, schräge Flächen, gemeinsame Kanten
const schraeg = flaeche("haus", [punkt(-3, 4), punkt(12.345, -2.5), punkt(17.89, 9.1), punkt(4.2, 13.7), punkt(-3, 4)]); // ragt über zwei Grundstückskanten
rasen = restRasen(b.freieFlaeche(GRUNDSTUECK, [schraeg, terrasse]));
bilanz = b.berechneBilanz(GRUNDSTUECK, [schraeg, terrasse, rasen], 2146);
pruefe("schräges Haus über die Grundstücksgrenze + Terrasse + Rest-Rasen: alles vergeben, „Noch offen“ erscheint nicht", gleich(bilanz.teile.map((x) => x.id), ["bebaut", "befestigt", "gruen"]) && summe(bilanz.teile.map((x) => x.qm)) === 2146, kurz(bilanz));
// (Anteil einer Form am Grundstück, beide mit demselben Bezugs-Breitengrad gemessen.)
const anteilVon = (form, grundstueck = GRUNDSTUECK) => b.formFlaeche(form, LAT0) / b.formFlaeche(grundstueck, LAT0);
pruefe("… die Fläche des Rest-Rasens passt zu seinem Anteil in der Bilanz", etwa(anteilVon(rasen.multi), teil(bilanz, "gruen").anteil, 1e-9), `${anteilVon(rasen.multi)} gegen ${teil(bilanz, "gruen").anteil}`);
// Wie im Kataster: Gebäude an der Grundstücksgrenze, Wand an Wand, dazu eine deckungsgleiche Fläche
const anDerGrenze = flaeche("haus", [punkt(0, 0), punkt(30, 0), punkt(27, 8), punkt(4, 6), punkt(0, 0)]);
const wandAnWand = flaeche("carport", [punkt(27, 8), punkt(4, 6), punkt(5, 15), punkt(26, 16), punkt(27, 8)]);
const deckungsgleich = flaeche("terrasse", kopie(wandAnWand.coords));
const quer = flaeche("weg", [punkt(-5, 12), punkt(55, 3), punkt(55, 5), punkt(-5, 14), punkt(-5, 12)]); // schräg über alles
const kanten = [anDerGrenze, wandAnWand, deckungsgleich, quer];
rasen = restRasen(b.freieFlaeche(GRUNDSTUECK, kanten));
bilanz = b.berechneBilanz(GRUNDSTUECK, [...kanten, rasen], 1000);
pruefe("Gebäude an der Grenze, Wand an Wand, deckungsgleiche Terrasse, schräger Weg + Rest-Rasen: berechenbar, nichts offen, Summen stimmen", gleich(bilanz.teile.map((x) => x.id), ["bebaut", "befestigt", "gruen"]) && summe(bilanz.teile.map((x) => x.qm)) === 1000 && summe(bilanz.teile.map((x) => x.prozent)) === 100 && etwa(anteilVon(rasen.multi), teil(bilanz, "gruen").anteil, 1e-9), kurz(bilanz));
bilanz = b.berechneBilanz(GRUNDSTUECK, kanten, 1000);
pruefe("… ohne Rest-Rasen ist dieselbe Fläche „Noch offen“", gleich(bilanz.teile.map((x) => x.id), ["bebaut", "befestigt", "offen"]) && etwa(anteilVon(rasen.multi), teil(bilanz, "offen").anteil, 1e-9), kurz(bilanz));

// Rechenreste: Was ganz verdeckt ist, hat keinen Anteil – auch keinen winzigen
bilanz = b.berechneBilanz(GRUNDSTUECK, [haus, flaeche("terrasse", rechteck(7, 7, 3, 3)), flaeche("pool", kopie(haus.coords))], 1000);
pruefe("Terrasse ganz unter dem Haus, Pool deckungsgleich darunter: weder „Befestigt“ noch „Wasser“ (kein Rechenrest)", gleich(bilanz.teile.map((x) => [x.id, x.qm]), [["bebaut", 100], ["offen", 900]]), kurz(bilanz));
bilanz = b.berechneBilanz(GRUNDSTUECK, [schraeg, flaeche("terrasse", [punkt(2, 4), punkt(10, 1), punkt(13, 8), punkt(5, 11), punkt(2, 4)]), flaeche("beet", [punkt(3, 5), punkt(9, 3), punkt(11, 7), punkt(3, 5)])], 1000);
pruefe("… dasselbe mit schrägen Flächen: Terrasse und Beet liegen ganz unter dem Haus", gleich(bilanz.teile.map((x) => x.id), ["bebaut", "offen"]), kurz(bilanz));
// Ein Fall, in dem wirklich ein Rechenrest entsteht (ohne die Grenze im Baustein erschiene „Wasser“
// mit 0,0000000000002 m²): schiefes Grundstück, der Pool liegt ganz daneben.
const SCHIEF = [[[punkt(0, 0), punkt(37.3, 4.1), punkt(46.2, 28.7), punkt(21.4, 47.9), punkt(-6.3, 22.2), punkt(0, 0)]]];
const daneben = flaeche("pool", [punkt(-2.6, 34), punkt(-0.2, 53.1), punkt(-7.6, 54), punkt(-9.9, 34.9), punkt(-2.6, 34)]);
bilanz = b.berechneBilanz(SCHIEF, [daneben], 2146);
pruefe("schiefes Grundstück, Pool ganz daneben: kein „Wasser“ – ein Rechenrest zählt nicht als Anteil", gleich(bilanz.teile.map((x) => [x.id, x.qm, x.prozent]), [["offen", 2146, 100]]), kurz(bilanz));
bilanz = b.berechneBilanz(GRUNDSTUECK, [flaeche("beet", rechteck(1, 1, 0.5, 0.5))], 1000);
pruefe("ein kleines Beet (0,25 m²) ist kein Rechenrest: „Grün“ erscheint (0 m², 0 %), die Summen stimmen", bilanz.teile.some((x) => x.id === "gruen") && summe(bilanz.teile.map((x) => x.qm)) === 1000 && summe(bilanz.teile.map((x) => x.prozent)) === 100, kurz(bilanz));

// Gegenprobe ohne die Verschneidung: Für zufällige Gärten (schiefe Vielecke, Überlappungen, Flächen
// über den Rand hinaus, zwei Flurstücke, mit und ohne Rest-Rasen) wird an vielen Rasterpunkten des
// Grundstücks nachgesehen, welches Objekt dort oben liegt – so, wie die Karte stapelt: höherer Rang
// zuerst, bei gleichem Rang das später angelegte. Die so gezählten Anteile müssen zur Bilanz passen.
const imRing = (p, ring) => { let drin = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin; } return drin; };
const inForm = (p, form) => form.some((vieleck) => imRing(p, vieleck[0]) && !vieleck.slice(1).some((loch) => imRing(p, loch)));
const zwischen = (von, bis) => von + zufall() * (bis - von);
const zufallsVieleck = (mx, my, radius) => { const ecken = 3 + Math.floor(zufall() * 4), start = zufall() * 6.28; const ring = Array.from({ length: ecken }, (_, i) => { const winkel = start + (i / ecken) * 6.283, r = radius * zwischen(0.6, 1); return punkt(mx + r * Math.cos(winkel), my + r * Math.sin(winkel)); }); return [...ring, ring[0]]; };
const ZUFALLS_TYPEN = ["haus", "carport", "terrasse", "weg", "pool", "rasen", "beet", "sandkasten"];
let groessteAbweichung = 0, offenTrotzRestRasen = 0, verglichen = 0;
for (let lauf = 0; lauf < 16; lauf++) {
  const zufallsGrundstueck = [[[punkt(0, 0), punkt(zwischen(30, 45), zwischen(-3, 4)), punkt(zwischen(32, 48), zwischen(20, 30)), punkt(zwischen(-5, 5), zwischen(18, 28)), punkt(0, 0)]]];
  if (lauf % 3 === 0) zufallsGrundstueck.push([[punkt(60, 0), punkt(80, 2), punkt(78, 20), punkt(61, 18), punkt(60, 0)]]); // ein zweites Flurstück
  let garten = Array.from({ length: 2 + Math.floor(zufall() * 8) }, () => flaeche(ZUFALLS_TYPEN[Math.floor(zufall() * ZUFALLS_TYPEN.length)], zufallsVieleck(zwischen(-5, 80), zwischen(-5, 30), zwischen(2, 14))));
  garten.push(baum(10, 10));
  const mitRestRasen = lauf % 2 === 0 && (b.freieFlaeche(zufallsGrundstueck, garten) || []).length > 0;
  if (mitRestRasen) garten = b.mitAktuellemRestRasen([...garten, restRasen(zufallsGrundstueck)], zufallsGrundstueck);
  const gerechnet = b.berechneBilanz(zufallsGrundstueck, garten, 2146);
  const vonOben = garten.filter((o) => o.art === "flaeche").map((o, i) => ({ o, i })).sort((x, y) => t.rangVon(y.o) - t.rangVon(x.o) || y.i - x.i);
  const gezaehlt = { bebaut: 0, befestigt: 0, wasser: 0, gruen: 0, offen: 0 }; let punkte = 0;
  for (let x = -6; x <= 82; x += 0.4) for (let y = -5; y <= 32; y += 0.4) {
    const p = punkt(x + 0.111, y + 0.077);
    if (!inForm(p, zufallsGrundstueck)) continue;
    punkte++;
    const oben = vonOben.find(({ o }) => inForm(p, o.multi || [[o.coords]]));
    gezaehlt[oben ? t.gruppeVon(oben.o) : "offen"]++;
  }
  for (const gruppe of Object.keys(gezaehlt)) groessteAbweichung = Math.max(groessteAbweichung, Math.abs(gezaehlt[gruppe] / punkte - teil(gerechnet, gruppe).anteil));
  if (mitRestRasen && teil(gerechnet, "offen").anteil > 0) offenTrotzRestRasen++;
  if (gerechnet.teile.length > 0) verglichen++;
}
pruefe("Gegenprobe: 16 zufällige Gärten Punkt für Punkt ausgezählt – jeder Anteil der Bilanz stimmt auf 1 Prozentpunkt", verglichen === 16 && groessteAbweichung < 0.01, `${verglichen} Gärten, größte Abweichung ${(groessteAbweichung * 100).toFixed(2)} Prozentpunkte`);
pruefe("… und mit Rest-Rasen bleibt nie etwas „Noch offen“", offenTrotzRestRasen === 0, `${offenTrotzRestRasen} Gärten mit Rest-Rasen und trotzdem „Noch offen“`);

// Störungen
let abgestuerzt = "";
try { bilanz = b.berechneBilanz(GRUNDSTUECK, [haus, terrasse, baum(1, 1)], 1000, KAPUTT); } catch (fehler) { abgestuerzt = String(fehler); }
pruefe("scheitert die Verschneidung, stürzt die Bilanz nicht ab: keine Teile (statt falscher Zahlen), Gesamtfläche und Bäume bleiben", abgestuerzt === "" && bilanz.teile.length === 0 && bilanz.gesamt === 1000 && bilanz.baeume === 1, abgestuerzt || kurz(bilanz));
bilanz = b.berechneBilanz(null, [haus, baum(1, 1)], 1000);
pruefe("ohne Grundstücksfläche: keine Teile, aber Gesamtfläche und Bäume", bilanz.teile.length === 0 && bilanz.gesamt === 1000 && bilanz.baeume === 1, kurz(bilanz));

// -------------------------------------------------------------------------
// Rest-Rasen
// -------------------------------------------------------------------------
pruefe("istRestRasen: nur ein Rasen mit „rest: true“", b.istRestRasen(restRasen(GRUNDSTUECK)) && !b.istRestRasen(flaeche("rasen", rechteck(0, 0, 5, 5))) && !b.istRestRasen(flaeche("rasen", rechteck(0, 0, 5, 5), { rest: "ja" })) && !b.istRestRasen(flaeche("haus", rechteck(0, 0, 5, 5), { rest: true })) && !b.istRestRasen(baum(1, 1, { rest: true })));

let frei = b.freieFlaeche(GRUNDSTUECK, [haus, baum(30, 10)]);
pruefe("freie Fläche = Grundstück minus Flächen; Bäume zählen nicht (900 m², das Haus als Loch)", etwa(b.formFlaeche(frei), 900) && frei.length === 1 && frei[0].length === 2, `${b.formFlaeche(frei).toFixed(3)} m²`);
pruefe("ohne Objekte ist das ganze Grundstück frei", etwa(b.formFlaeche(b.freieFlaeche(GRUNDSTUECK, [])), 1000));
pruefe("nichts mehr frei: leere Form", gleich(b.freieFlaeche(GRUNDSTUECK, [flaeche("terrasse", rechteck(-1, -1, 52, 22))]), []));
// Fast alles belegt: Nur eine Ecke von 2 cm × 2 cm (4 cm²) bzw. 10 cm × 10 cm (100 cm²) bleibt frei.
const bisAuf = (ecke) => flaeche("stellplatz", [punkt(-1, -1), punkt(51, -1), punkt(51, 21), punkt(ecke, 21), punkt(ecke, 20 - ecke), punkt(-1, 20 - ecke), punkt(-1, -1)]);
pruefe("ein hauchdünner Rest (4 cm²) gilt als „nichts frei“; ein kleines Stück (100 cm²) bleibt frei", gleich(b.freieFlaeche(GRUNDSTUECK, [bisAuf(0.02)]), []) && etwa(b.formFlaeche(b.freieFlaeche(GRUNDSTUECK, [bisAuf(0.1)])), 0.01, 1e-6));
pruefe("nicht berechenbar (kein Grundstück, gescheiterte Verschneidung): null – nicht „nichts frei“", b.freieFlaeche(null, [haus]) === null && b.freieFlaeche([], [haus]) === null && b.freieFlaeche(GRUNDSTUECK, [haus], KAPUTT) === null);

// Nachführen
rasen = restRasen(b.freieFlaeche(GRUNDSTUECK, [haus]), { id: "rest" });
const neueTerrasse = flaeche("terrasse", rechteck(20, 5, 10, 5)); // 50 m² mitten im Rasen
const vonHand = flaeche("rasen", rechteck(40, 0, 10, 10)); // von Hand gezeichneter Rasen, 100 m²
let liste = [haus, rasen, baum(35, 15), neueTerrasse, vonHand];
const listeVorher = kopie(liste);
let danach = b.mitAktuellemRestRasen(liste, GRUNDSTUECK);
let neuerRasen = danach.find(b.istRestRasen);
pruefe("neue Terrasse und von Hand gezeichneter Rasen: Der Rest-Rasen schrumpft um beide (900 -> 750 m²), der Baum ändert nichts", etwa(b.formFlaeche(neuerRasen.multi), 750), `${b.formFlaeche(neuerRasen.multi).toFixed(3)} m²`);
pruefe("… er bleibt dasselbe Objekt (Kennung, Typ, Kennzeichnung) an derselben Stelle der Liste", neuerRasen.id === "rest" && neuerRasen.typ === "rasen" && neuerRasen.art === "flaeche" && neuerRasen.rest === true && danach.indexOf(neuerRasen) === 1 && danach.length === 5);
pruefe("… alle anderen Objekte bleiben unberührt, der von Hand gezeichnete Rasen bleibt ein gewöhnliches Objekt", danach.filter((o) => o !== neuerRasen).every((o) => liste.includes(o)) && danach[4] === vonHand && !("rest" in vonHand) && !("multi" in vonHand));
pruefe("… die übergebene Liste und ihre Objekte werden nicht verändert", gleich(liste, listeVorher));
bilanz = b.berechneBilanz(GRUNDSTUECK, danach, 1000);
pruefe("… die Bilanz dazu: Bebaut 100, Befestigt 50, Grün 850, nichts offen", gleich(bilanz.teile.map((x) => [x.id, x.qm]), [["bebaut", 100], ["befestigt", 50], ["gruen", 850]]) && bilanz.baeume === 1, kurz(bilanz));
// Terrasse wieder weg: Der Rasen wächst zurück
const ohneTerrasse = b.mitAktuellemRestRasen(danach.filter((o) => o !== neueTerrasse), GRUNDSTUECK);
pruefe("Terrasse gelöscht: Der Rest-Rasen wächst zurück (800 m²)", etwa(b.formFlaeche(ohneTerrasse.find(b.istRestRasen).multi), 800));
pruefe("gleicher Stand, noch einmal gerechnet: dieselbe Form", gleich(b.mitAktuellemRestRasen(ohneTerrasse, GRUNDSTUECK), ohneTerrasse));

// Nichts mehr frei
const allesBelegt = [haus, rasen, flaeche("stellplatz", rechteck(-1, -1, 52, 22))];
danach = b.mitAktuellemRestRasen(allesBelegt, GRUNDSTUECK);
pruefe("bleibt nichts frei, fällt der Rest-Rasen weg – die anderen Objekte bleiben", danach.length === 2 && !danach.some(b.istRestRasen) && danach[0] === haus && allesBelegt.length === 3);

// Ohne Rest-Rasen entsteht keiner von selbst
liste = [haus, vonHand, baum(1, 1)];
pruefe("ohne Rest-Rasen bleibt die Liste, wie sie ist (es entsteht keiner von selbst)", b.mitAktuellemRestRasen(liste, GRUNDSTUECK) === liste);

// Gescheiterte Verschneidung: nichts geht verloren
liste = [haus, rasen, neueTerrasse];
danach = b.mitAktuellemRestRasen(liste, GRUNDSTUECK, KAPUTT);
pruefe("scheitert die Verschneidung, bleibt der Rest-Rasen in seiner bisherigen Form – nichts geht verloren", danach === liste && danach[1] === rasen && etwa(b.formFlaeche(danach[1].multi), 900));
pruefe("… dasselbe ohne bekannte Grundstücksfläche", b.mitAktuellemRestRasen(liste, null) === liste);

// Rest-Rasen aus einer fremden Datei: mit einfachem Umriss statt „multi“
const fremd = flaeche("rasen", rechteck(0, 0, 5, 5), { rest: true, id: "fremd" });
danach = b.mitAktuellemRestRasen([haus, fremd], GRUNDSTUECK);
pruefe("Rest-Rasen mit einfachem Umriss (fremde Datei): bekommt seine richtige Form als zusammengesetzte Fläche", danach[1].id === "fremd" && !("coords" in danach[1]) && etwa(b.formFlaeche(danach[1].multi), 900) && "coords" in fremd);

// -------------------------------------------------------------------------
// Ältere Gärten umstellen (beim Öffnen)
// -------------------------------------------------------------------------
const alterRasenA = { id: "a", typ: "rasen", art: "flaeche", multi: b.freieFlaeche(GRUNDSTUECK, [haus]) };
const alterRasenB = { id: "b", typ: "rasen", art: "flaeche", multi: [[rechteck(30, 0, 5, 5)]] };
const einBaum = baum(20, 10);
let alt = [haus, alterRasenA, einBaum, alterRasenB, vonHand];
const altVorher = kopie(alt);
let umgestellt = b.mitEinemRestRasen(alt);
pruefe("älterer Garten: Der erste Rasen mit zusammengesetzter Fläche wird der Rest-Rasen", umgestellt.filter(b.istRestRasen).length === 1 && umgestellt.find(b.istRestRasen).id === "a" && gleich(umgestellt.find(b.istRestRasen).multi, alterRasenA.multi));
pruefe("… weitere solche Rasen fallen weg; Haus, Baum und der von Hand gezeichnete Rasen bleiben", gleich(umgestellt.map((o) => o.id), [haus.id, "a", einBaum.id, vonHand.id]) && umgestellt[0] === haus && umgestellt[2] === einBaum && umgestellt[3] === vonHand && !("rest" in umgestellt[3]));
pruefe("… die übergebene Liste wird nicht verändert (Öffnen allein schreibt nichts)", gleich(alt, altVorher) && !("rest" in alterRasenA));
pruefe("… ein zweites Umstellen ändert nichts mehr", gleich(b.mitEinemRestRasen(umgestellt), umgestellt));
// Danach gilt das Nachführen: Ein alter Rasen lag noch unter einer später gezeichneten Terrasse
alt = [haus, alterRasenA, neueTerrasse];
danach = b.mitAktuellemRestRasen(b.mitEinemRestRasen(alt), GRUNDSTUECK);
pruefe("… und danach passt er sich an: Der alte Rasen (900 m²) lag unter einer später gezeichneten Terrasse – jetzt 850 m²", etwa(b.formFlaeche(danach.find(b.istRestRasen).multi), 850), `${b.formFlaeche(danach.find(b.istRestRasen).multi).toFixed(3)} m²`);

const restEins = restRasen([[rechteck(0, 0, 5, 5)]], { id: "eins" });
const restZwei = restRasen([[rechteck(10, 0, 5, 5)]], { id: "zwei" });
umgestellt = b.mitEinemRestRasen([haus, restEins, alterRasenB, restZwei]);
pruefe("mehrere gekennzeichnete Rest-Rasen (Datei von anderswo): Der erste bleibt, die anderen fallen weg", gleich(umgestellt.map((o) => o.id), [haus.id, "eins", "b"]) && umgestellt[1] === restEins);
pruefe("… ein Rasen ohne Kennzeichnung bleibt dabei ein gewöhnliches Objekt", umgestellt[2] === alterRasenB && !("rest" in umgestellt[2]));
const hausMitKennzeichen = flaeche("haus", rechteck(0, 0, 5, 5), { rest: true, id: "h" });
const baumMitKennzeichen = baum(3, 3, { rest: true, id: "k" });
umgestellt = b.mitEinemRestRasen([hausMitKennzeichen, baumMitKennzeichen, alterRasenA]);
pruefe("Kennzeichnung an einem Haus oder Baum: Sie wird entfernt, das Objekt bleibt – der Rest-Rasen ist der Rasen", gleich(umgestellt.map((o) => [o.id, o.typ, o.rest]), [["h", "haus", undefined], ["k", "baum", undefined], ["a", "rasen", true]]) && !("rest" in umgestellt[0]) && gleich(umgestellt[0].coords, hausMitKennzeichen.coords) && hausMitKennzeichen.rest === true);
liste = [haus, vonHand, einBaum];
pruefe("Garten ohne zusammengesetzten Rasen: Es entsteht kein Rest-Rasen, nichts fällt weg", gleich(b.mitEinemRestRasen(liste), liste) && gleich(b.mitEinemRestRasen([]), []));

// -------------------------------------------------------------------------
// Amtliche Fläche
// -------------------------------------------------------------------------
pruefe("amtliche Fläche: Summe über alle Flurstücke", b.amtlicheFlaecheVon([{ amtlicheFlaeche: 2149 }]) === 2149 && b.amtlicheFlaecheVon([{ amtlicheFlaeche: 2149 }, { amtlicheFlaeche: 351.5 }]) === 2500.5);
pruefe("… ist sie für ein Flurstück unbekannt, gibt es keine (null)", b.amtlicheFlaecheVon([{ amtlicheFlaeche: 2149 }, { amtlicheFlaeche: null }]) === null && b.amtlicheFlaecheVon([{}]) === null && b.amtlicheFlaecheVon([{ amtlicheFlaeche: "2149" }]) === null && b.amtlicheFlaecheVon([{ amtlicheFlaeche: 0 }]) === null && b.amtlicheFlaecheVon([]) === null && b.amtlicheFlaecheVon(null) === null);
pruefe("genannt wird sie nur, wenn sie gerundet von der gerechneten Fläche abweicht (2.146 gegen 2.149)", b.abweichendeAmtlicheFlaeche([{ amtlicheFlaeche: 2149 }], 2146.3) === 2149 && b.abweichendeAmtlicheFlaeche([{ amtlicheFlaeche: 2149 }], 2146) === 2149);
pruefe("… nicht bei gleicher Zahl (2.149 gegen 2.149,4 bzw. 2.148,6) und nicht, wenn sie unbekannt ist", b.abweichendeAmtlicheFlaeche([{ amtlicheFlaeche: 2149 }], 2149.4) === null && b.abweichendeAmtlicheFlaeche([{ amtlicheFlaeche: 2149 }], 2148.6) === null && b.abweichendeAmtlicheFlaeche([{ amtlicheFlaeche: null }], 2146) === null);

// -------------------------------------------------------------------------
// Was die Bausteine nach außen anbieten
// -------------------------------------------------------------------------
// -------------------------------------------------------------------------
// Zaun und Hecke: ihre Länge (die Fläche der Hecke: im Abschnitt danach)
// -------------------------------------------------------------------------
const linie = (typ, punkte, mehr = {}) => ({ id: "o" + ++nr, typ, art: "linie", coords: punkte.map(([x, y]) => punkt(x, y)), ...mehr });
const zaunA = linie("zaun", [[0, 0], [30, 0]]); // 30 m
const zaunB = linie("zaun", [[0, 20], [0, 0], [12, 0]]); // 20 m + 12 m
const hecke = linie("hecke", [[50, 0], [50, 20]]); // 20 m
const mauer = linie("mauer", [[0, 0], [5, 0]]); // unbekannter Typ, 5 m
let laengen = b.linienLaengen([zaunA, baum(5, 5), hecke, zaunB, mauer]);
pruefe("Längen je Linien-Typ zusammengezählt: Hecke 20 m, Zaun 62 m, Mauer 5 m", laengen.length === 3 && etwa(laengen.find((l) => l.typ === "zaun").meter, 62, 0.1) && etwa(laengen.find((l) => l.typ === "hecke").meter, 20, 0.1) && etwa(laengen.find((l) => l.typ === "mauer").meter, 5, 0.1), JSON.stringify(laengen));
pruefe("… in der Reihenfolge der Typen (Hecke vor Zaun), Unbekanntes dahinter – mit Namen", laengen.map((l) => l.typ + ":" + l.name).join() === "hecke:Hecke,zaun:Zaun,mauer:mauer");
pruefe("… ohne Linien eine leere Liste", gleich(b.linienLaengen([baum(5, 5), flaeche("haus", rechteck(0, 0, 10, 10))]), []) && gleich(b.linienLaengen([]), []));
// Ein unbekannter Typ, der zufällig wie ein eingebauter Name von JavaScript
// heißt (aus einer fremden Datei), ist ein unbekannter Typ wie jeder andere.
laengen = b.linienLaengen([linie("constructor", [[0, 0], [7, 0]]), zaunA, linie("toString", [[0, 0], [0, 3]])]);
pruefe("… auch unbekannte Typen namens „constructor“ oder „toString“ stehen mit ihrem Kürzel da (nicht als Programmcode)", laengen.map((l) => l.typ + ":" + l.name).join() === "zaun:Zaun,constructor:constructor,toString:toString" && laengen.every((l) => typeof l.name === "string") && etwa(laengen[1].meter, 7, 0.1), JSON.stringify(laengen));
const ohneLinien = b.berechneBilanz(GRUNDSTUECK, [flaeche("haus", rechteck(0, 0, 10, 10))], 1000);
// (Bis zur Antwort der Nutzerin vom 25.12.2026 galt das für jede Linie; jetzt
// nur noch für den Zaun – eine Hecke zählt mit ihrem Band als Grün.)
const mitLinien = b.berechneBilanz(GRUNDSTUECK, [flaeche("haus", rechteck(0, 0, 10, 10)), zaunA, { ...hecke, typ: "zaun", breite: 2 }, mauer], 1000);
pruefe("Zäune (auch einer, der früher eine 2 m breite Hecke war) und unbekannte Linien ändern die Flächenbilanz nicht – sie stehen nur mit ihrer Länge dabei", gleich(ohneLinien.teile, mitLinien.teile) && gleich(ohneLinien.linien, []) && mitLinien.linien.length === 2 && etwa(mitLinien.linien[0].meter, 50, 0.1), kurz(mitLinien));
const rest = b.mitAktuellemRestRasen([flaeche("haus", rechteck(0, 0, 10, 10)), zaunA, hecke, restRasen(GRUNDSTUECK)], GRUNDSTUECK);
pruefe("… und der Rest-Rasen bleibt, wie er ist – auch unter einer Hecke (wie unter einer Baumkrone)", etwa(b.formFlaeche(rest.find(b.istRestRasen).multi), 900));
pruefe("… auch wenn sich die Bilanz nicht berechnen lässt, stehen die Längen da", b.berechneBilanz(null, [zaunA], 0).linien.length === 1 && b.berechneBilanz(GRUNDSTUECK, [zaunA], 1000, KAPUTT).linien.length === 1);

// -------------------------------------------------------------------------
// Die Fläche der Hecken: ihr Band zählt als Grün (Antwort der Nutzerin,
// 25.12.2026)
// -------------------------------------------------------------------------
// Hier ist alles in UTM-Metern gebaut (mit proj4 selbst, ohne die Bausteine
// der App): ein Grundstück von 50 m × 20 m = 1.000 m². Jeder Fall wird auf
// zwei Wegen geprüft: mit einer von Hand gerechneten Zahl – und durch
// Auszählen (alle 10 cm ein Punkt: Welches Objekt zählt dort? In einer Hecke
// liegt, was höchstens die halbe Breite von ihrer Linie entfernt ist).
const nachGrad = proj4("+proj=utm +zone=32 +ellps=GRS80 +units=m +no_defs", "EPSG:4326");
const utm = ([x, y]) => nachGrad.forward([450300 + x, 5743900 + y]);
const G_ECKEN = [[0, 0], [50, 0], [50, 20], [0, 20]];
const zu = (ecken) => [...ecken, ecken[0]];
const G_HECKE = [[zu(G_ECKEN).map(utm)]];
const kasten = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const f = (typ, ecken) => ({ typ, ecken }); // eine Fläche
const h = (punkte, breite) => ({ typ: "hecke", punkte, breite }); // eine Hecke
// … daraus die Objekte, wie der Editor sie speichert:
const alsObjekte = (liste) => liste.map(({ typ, ecken, punkte, breite }) => (ecken ? flaeche(typ, zu(ecken).map(utm)) : { id: "o" + ++nr, typ, art: "linie", coords: punkte.map(utm), ...(breite === undefined ? {} : { breite }) }));
const abstand = (p, a, z) => { const dx = z[0] - a[0], dy = z[1] - a[1], l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
// Die Regel der Festlegung, von Hand hingeschrieben: Gebäude, dann Hecke,
// dann Pool, dann Befestigtes, dann Beet und Rasen.
const REIHENFOLGE = [["bebaut", ["haus", "garage"]], ["gruen", ["hecke"]], ["wasser", ["pool"]], ["befestigt", ["terrasse", "weg"]], ["gruen", ["beet", "rasen"]]];
const zaehle = (liste, schritt = 0.1) => {
  const qm = { bebaut: 0, befestigt: 0, wasser: 0, gruen: 0, offen: 0 };
  for (let x = schritt / 2; x < 50; x += schritt) for (let y = schritt / 2; y < 20; y += schritt) {
    const p = [x, y];
    const da = new Set(liste.filter((o) => (o.ecken ? imRing(p, zu(o.ecken)) : o.punkte.slice(1).some((q, i) => abstand(p, o.punkte[i], q) <= (o.breite === undefined ? 0.8 : o.breite) / 2))).map((o) => o.typ));
    const treffer = REIHENFOLGE.find(([, typen]) => typen.some((typ) => da.has(typ)));
    qm[treffer ? treffer[0] : "offen"] += schritt * schritt;
  }
  return qm;
};
// Die Bilanz mit allen Nachkommastellen (der Anteil an den 1.000 m²).
const messe = (liste, verschneide) => { const bi = b.berechneBilanz(G_HECKE, alsObjekte(liste), 1000, ...(verschneide ? [verschneide] : [])); return { ...Object.fromEntries(t.GRUPPEN.map((g) => [g.id, teil(bi, g.id).anteil * 1000])), summeQm: summe(bi.teile.map((x) => x.qm)), summeProzent: summe(bi.teile.map((x) => x.prozent)) }; };
const PI = Math.PI;
// Ein Fall: was von Hand gerechnet herauskommt (je Gruppe in m²; der Rest ist
// offen), auf 0,05 m² genau – und dieselben Zahlen ausgezählt (auf 0,5 m²).
function fall(name, liste, soll) {
  const ist = messe(liste), gezaehlt = zaehle(liste);
  const alles = { bebaut: 0, befestigt: 0, wasser: 0, gruen: 0, ...soll };
  alles.offen = 1000 - summe(Object.values(alles));
  const gruppen = Object.keys(alles);
  pruefe(name, gruppen.every((g) => etwa(ist[g], alles[g], 0.05)) && gruppen.every((g) => etwa(ist[g], gezaehlt[g], 0.5)) && ist.summeQm === 1000 && ist.summeProzent === 100,
    gruppen.filter((g) => ist[g] || alles[g]).map((g) => `${g} ${ist[g].toFixed(2)} (gerechnet ${alles[g].toFixed(2)}, gezählt ${gezaehlt[g].toFixed(1)})`).join(" | "));
}
fall("Hecke im Garten, 20 m lang und 1,2 m breit: Länge mal Breite und zwei halbe Kreise = 25,1 m² Grün", [h([[10, 10], [30, 10]], 1.2)], { gruen: 24 + PI * 0.36 });
fall("… schräg, und 3 m breit", [h([[10, 5], [22, 14]], 3)], { gruen: 15 * 3 + PI * 2.25 });
fall("… ohne gespeicherte Breite: 0,8 m", [h([[10, 10], [30, 10]])], { gruen: 16 + PI * 0.16 });
fall("Eine kleine Hecke zählt auch: 3 m lang, 0,8 m breit = 2,9 m² Grün", [h([[10, 10], [13, 10]])], { gruen: 2.4 + PI * 0.16 });
fall("Hecke auf der Grenze (2 m breit): Nur die Hälfte innen zählt", [h([[10, 0], [30, 0]], 2)], { gruen: 20 + PI / 2 });
fall("… von Grundstücksecke zu Grundstücksecke", [h([[0, 0], [50, 0]], 2)], { gruen: 50 });
fall("… auf der Grenze rundherum (geschlossen, 1 m breit): innen ein halber Meter ringsum", [h(zu(G_ECKEN), 1)], { gruen: 1000 - 49 * 19 });
fall("Hecke genau an der Grenze entlang, innen (1 m breit, ihr Rand liegt auf der Grenze)", [h([[0.5, 0.5], [49.5, 0.5]], 1)], { gruen: 49 + PI * 0.25 });
fall("Hecke beim Nachbarn, 2 m breit: Ragt sie einen halben Meter herein, zählt der halbe Meter", [h([[-5, -0.5], [55, -0.5]], 2)], { gruen: 25 });
fall("… steht sie ganz beim Nachbarn, zählt sie nicht (direkt an der Grenze, daneben, weit weg)", [h([[-5, -1], [55, -1]], 2), h([[10, 24], [30, 24]], 3), h([[4000, 24], [4030, 24]], 3)], {});
pruefe("… auch nicht als „Grün 0 m²“ (Rand genau auf der Grenze): Die Bilanz nennt nur „Noch offen“; ebenso eine Terrasse, die genau unter der Hecke verschwindet", gleich(b.berechneBilanz(G_HECKE, alsObjekte([h([[-5, -1], [55, -1]], 2), h([[51.5, -5], [51.5, 25]], 3)]), 1000).teile.map((x) => x.id), ["offen"]) && gleich(b.berechneBilanz(G_HECKE, alsObjekte([h([[5, 10], [45, 10]], 2), f("terrasse", kasten(5, 9, 40, 2))]), 1000).teile.map((x) => x.id), ["gruen", "offen"]));
fall("Hecke um die Ecke (rechter Winkel, 1 m breit): außen rund, innen nicht doppelt gezählt", [h([[10, 5], [20, 5], [20, 15]], 1)], { gruen: 20 - 0.25 + (PI * 0.25) / 4 + PI * 0.25 });
fall("… rechts herum gezeichnet dasselbe", [h([[20, 15], [20, 5], [10, 5]], 1)], { gruen: 20 - 0.25 + (PI * 0.25) / 4 + PI * 0.25 });
fall("… mit Zwischenpunkten auf der geraden Strecke und einem doppelten Punkt: nichts fehlt, nichts zählt doppelt", [h([[10, 10], [13, 10], [13, 10], [21, 10], [21.3, 10], [30, 10]], 1.2)], { gruen: 24 + PI * 0.36 });
fall("… auch, wenn der erste und der letzte Punkt doppelt sind (nach Norden gezeichnet): beide Enden rund", [h([[10, 4], [10, 4], [10, 14], [10, 14]], 3)], { gruen: 30 + PI * 2.25 });
fall("Hecke rundherum (geschlossen, 10 m × 8 m, 1 m breit): ein Ring – das Beet darin bleibt offen", [h(zu(kasten(20, 6, 10, 8)), 1)], { gruen: 11 * 9 - (4 - PI) * 0.25 - 9 * 7 });
fall("… läuft sie auf demselben Weg zurück, zählt sie einmal", [h([[10, 10], [30, 10], [15, 10]], 1.2)], { gruen: 24 + PI * 0.36 });
fall("Zwei Hecken, die sich kreuzen (je 10 m, 1 m breit): Die Kreuzung zählt einmal", [h([[15, 10], [25, 10]], 1), h([[20, 5], [20, 15]], 1)], { gruen: 19 + PI * 0.5 });
fall("Hecke quer über die Terrasse: Dort zählt die Hecke, nicht die Terrasse", [h([[15, 10], [35, 10]], 1), f("terrasse", kasten(20, 5, 10, 10))], { befestigt: 90, gruen: 20 + PI * 0.25 });
fall("… und über den Pool ebenso", [f("pool", kasten(20, 5, 10, 10)), h([[15, 10], [35, 10]], 1)], { wasser: 90, gruen: 20 + PI * 0.25 });
fall("Hecke über dem Haus: Dort zählt das Haus", [f("haus", kasten(20, 5, 10, 10)), h([[15, 10], [35, 10]], 1)], { bebaut: 100, gruen: 10 + PI * 0.25 });
// (Die beiden runden Enden liegen neben dem Haus – sie zählen ganz.)
fall("Hecke an der Hauswand (ihre Mitte läuft auf der Wand, 2 m breit): Neben dem Haus zählt nur die Hälfte im Garten", [h([[20, 5], [30, 5]], 2), f("haus", kasten(20, 5, 10, 10))], { bebaut: 100, gruen: 10 + PI });
fall("… steht sie dicht davor (Rand an Rand), zählt sie ganz", [h([[21, 4], [29, 4]], 2), f("haus", kasten(20, 5, 10, 10))], { bebaut: 100, gruen: 16 + PI });
fall("Hecke halb über einem Beet: Grün zählt einmal", [f("beet", kasten(20, 5, 10, 10)), h([[25, 10], [35, 10]], 1)], { gruen: 100 + 5 + PI * 0.125 });
fall("Haus, Hecke, Pool, Terrasse und Beet am selben Fleck: Haus vor Hecke vor Pool vor Terrasse vor Beet", [f("beet", kasten(5, 2, 40, 16)), f("terrasse", kasten(10, 4, 30, 12)), f("pool", kasten(15, 6, 20, 8)), h([[2, 10], [48, 10]], 2), f("haus", kasten(20, 8, 4, 4))], { bebaut: 16, wasser: 160 - 16 - 2 * 16, befestigt: 360 - 160 - 2 * 10, gruen: 640 - 360 + 2 * 26 + 2 * 6 + PI });
{
  // Zwei Flurstücke (je 10 m × 10 m), die nicht aneinander liegen: Eine Hecke,
  // die nur auf dem zweiten steht, zählt genauso.
  const zwei = [kasten(0, 0, 10, 10), kasten(40, 0, 10, 10)].map((ecken) => [zu(ecken).map(utm)]);
  const bi = b.berechneBilanz(zwei, alsObjekte([h([[42, 5], [48, 5]], 2)]), 200);
  pruefe("Grundstück aus zwei getrennten Flurstücken, die Hecke (6 m × 2 m) nur auf dem zweiten: 15 m² Grün, 185 m² noch offen", etwa(teil(bi, "gruen").anteil * 200, 12 + PI, 0.05) && teil(bi, "gruen").qm === 15 && teil(bi, "offen").qm === 185, kurz(bi));
}
{
  // Der Rest-Rasen: Unter der Hecke geht er weiter; beides ist Grün.
  const haus = f("haus", kasten(20, 5, 10, 10)), quer = h([[2, 3], [48, 3]], 1.5);
  const ohne = b.mitAktuellemRestRasen([...alsObjekte([haus]), restRasen(G_HECKE)], G_HECKE);
  const mit = b.mitAktuellemRestRasen([...alsObjekte([haus, quer]), restRasen(G_HECKE)], G_HECKE);
  const [bOhne, bMit] = [ohne, mit].map((liste) => b.berechneBilanz(G_HECKE, liste, 1000));
  pruefe("Hecke auf dem Rest-Rasen: Er behält seine Form, und die Bilanz ist dieselbe wie ohne sie (Bebaut 100, Grün 900)", gleich(ohne.find(b.istRestRasen).multi, mit.find(b.istRestRasen).multi) && gleich(bOhne.teile.map((x) => [x.id, x.qm, x.prozent]), [["bebaut", 100, 10], ["gruen", 900, 90]]) && gleich(bMit.teile.map((x) => [x.id, x.qm, x.prozent]), bOhne.teile.map((x) => [x.id, x.qm, x.prozent])) && teil(bMit, "offen").anteil === 0, kurz(bMit));
  pruefe("… ihre Länge steht wie bisher in der Zeile darunter (Hecke 46 m)", bMit.linien.length === 1 && bMit.linien[0].typ === "hecke" && etwa(bMit.linien[0].meter, 46, 0.001), JSON.stringify(bMit.linien));
  // Wird aus ihr ein Zaun, zählt ihre Breite nicht mehr.
  const alsZaun = messe([haus, { ...quer, typ: "zaun" }]);
  pruefe("Aus der Hecke wurde ein Zaun (er trägt ihre Breite noch): keine Fläche mehr", etwa(alsZaun.gruen, 0, 1e-9) && etwa(alsZaun.offen, 900, 0.01) && messe([haus, quer]).gruen > 69, `Grün ${alsZaun.gruen}`);
  const objekte = alsObjekte([haus, quer]), vorher = kopie(objekte);
  b.berechneBilanz(G_HECKE, objekte, 1000);
  pruefe("Das Messen verändert kein Objekt (eine Hecke ohne Breite bekommt keine)", gleich(objekte, vorher));
}
{
  // Breiter und schmaler, wie am Griff im Editor: Grün geht jedes Mal mit.
  const gruen = [0.3, 0.8, 0.9, 2, 6].map((breite) => messe([h([[10, 10], [30, 10]], breite)]).gruen);
  pruefe("Von 0,3 m bis 6 m Breite: Grün wächst mit (je 20 m mal Breite und das runde Ende)", gruen.every((qm, i) => { const br = [0.3, 0.8, 0.9, 2, 6][i]; return etwa(qm, 20 * br + (PI * br * br) / 4, 0.2); }), gruen.map((x) => x.toFixed(1)).join(" / "));
  // Das Etikett sagt weiter nur die Länge: objektFlaeche bleibt 0.
  const m = await import(new URL("../src/messen.js", import.meta.url).href);
  pruefe("Das Messen für die Etiketten bleibt, wie es ist: Eine Hecke hat dort keine Fläche", m.objektFlaeche(alsObjekte([h([[10, 10], [30, 10]], 2)])[0]) === 0);
}
{
  // 60 Hecken mit je 10 Punkten kreuz und quer (feste Zufallsfolge), dazu
  // Haus, Terrasse, Pool und Beet: richtig – und schnell.
  const viele = [f("haus", kasten(5, 5, 9, 8)), f("terrasse", kasten(14, 5, 6, 8)), f("pool", kasten(30, 8, 8, 4)), f("beet", kasten(40, 3, 6, 6))];
  for (let i = 0; i < 60; i++) {
    let [x, y, r] = [zwischen(-2, 52), zwischen(-2, 22), zwischen(0, 6.28)];
    const punkte = [[x, y]];
    for (let k = 1; k < 10; k++) { r += zwischen(-0.8, 0.8); x += 0.5 * Math.cos(r); y += 0.5 * Math.sin(r); punkte.push([x, y]); }
    viele.push(h(punkte, zwischen(0.3, 1.2)));
  }
  const ist = messe(viele), gezaehlt = zaehle(viele);
  pruefe("60 Hecken mit je 10 Punkten kreuz und quer: jede Gruppe wie ausgezählt (auf 1 m²), zusammen 1.000 m² und 100 %", Object.keys(gezaehlt).every((g) => etwa(ist[g], gezaehlt[g], 1)) && ist.summeQm === 1000 && ist.summeProzent === 100, Object.keys(gezaehlt).map((g) => `${g} ${ist[g].toFixed(1)} (gezählt ${gezaehlt[g].toFixed(1)})`).join(" | "));
  const objekte = alsObjekte(viele), zeiten = [];
  for (let i = 0; i < 5; i++) { const t0 = performance.now(); b.berechneBilanz(G_HECKE, objekte, 1000); zeiten.push(performance.now() - t0); }
  zeiten.sort((a, z) => a - z);
  pruefe("… und schnell genug, um nach jedem Loslassen mitzurechnen: höchstens 800 ms (der schnellste von 5 Läufen)", zeiten[0] < 800, `${zeiten[0].toFixed(0)} ms, Mitte ${zeiten[2].toFixed(0)} ms`);
}
{
  // Zufällige Gärten, Punkt für Punkt ausgezählt (wie oben für die Flächen).
  let schlimmste = 0;
  for (let lauf = 0; lauf < 12; lauf++) {
    const liste = [];
    for (let i = 0; i < 5; i++) liste.push(f(["haus", "garage", "terrasse", "pool", "beet"][Math.floor(zufall() * 5)], kasten(Math.round(zwischen(-3, 44)), Math.round(zwischen(-3, 16)), Math.round(zwischen(2, 12)), Math.round(zwischen(2, 9)))));
    for (let i = 0; i < 5; i++) liste.push(h(Array.from({ length: 2 + Math.floor(zufall() * 5) }, () => [zwischen(-4, 54), zwischen(-4, 24)]), i ? zwischen(0.3, 3) : undefined));
    const ist = messe(liste), gezaehlt = zaehle(liste, 0.2);
    for (const g of Object.keys(gezaehlt)) schlimmste = Math.max(schlimmste, Math.abs(ist[g] - gezaehlt[g]));
  }
  pruefe("Gegenprobe: 12 zufällige Gärten mit je 5 Hecken und 5 Flächen ausgezählt – jede Gruppe stimmt auf 5 m² (0,5 %)", schlimmste < 5, `größte Abweichung ${schlimmste.toFixed(1)} m²`);
}
{
  // Scheitert die Verschneidung an den Hecken, geht die Bilanz nicht verloren.
  const liste = [f("haus", kasten(20, 5, 10, 10)), h([[2, 3], [48, 3]], 1.5)];
  const { default: echt } = await import("polygon-clipping");
  let anfragen = 0;
  const einmalKaputt = { difference: (...a) => { if (++anfragen === 2) throw new Error("kaputt"); return echt.difference(...a); } };
  const zweiter = messe(liste, einmalKaputt);
  pruefe("Scheitert die Verschneidung einmal an einer Hecke, klappt der zweite Versuch – mit derselben Fläche (auf 0,1 m²)", etwa(zweiter.gruen, 46 * 1.5 + PI * 0.5625, 0.15) && etwa(zweiter.bebaut, 100, 0.01) && anfragen === 4, `Grün ${zweiter.gruen.toFixed(2)} m², ${anfragen} Verschneidungen`);
  // Und ein (erfundener) Garten, an dem die echte Verschneidung beim ersten
  // Versuch wirklich scheitert: zwei Gebäude und zwei Hecken, 1 m und 2 m
  // breit. Beim Ausprobieren zufälliger Gärten gefunden und verkleinert.
  const echterRing = [[8.28, 51.84], [8.280530496415649, 51.84014611905092], [8.28035358234198, 51.84039258075139], [8.279823085926331, 51.840246461700474], [8.28, 51.84]];
  const echte = [
    { id: "e1", typ: "carport", art: "flaeche", coords: [[8.280033865514849, 51.84010772473407], [8.280179752029152, 51.840147907473074], [8.280144369214419, 51.84019719981317], [8.279998482700115, 51.84015701707416], [8.280033865514849, 51.84010772473407]] },
    { id: "e2", typ: "haus", art: "flaeche", coords: [[8.280011745110507, 51.84016067005044], [8.280117844393637, 51.84018989386062], [8.280070667307324, 51.84025561698074], [8.279964568024194, 51.84022639317056], [8.280011745110507, 51.84016067005044]] },
    { id: "e3", typ: "hecke", art: "linie", breite: 1, coords: [[8.28009912094512, 51.840198480042176], [8.28004815519927, 51.840135570713606]] },
    { id: "e4", typ: "hecke", art: "linie", breite: 2, coords: [[8.280061026528303, 51.840201875144565], [8.280064371299328, 51.84017828892281], [8.28007989779581, 51.84015665332378], [8.280282899194551, 51.84022550200641]] },
  ];
  const stillesWarnen = console.warn;
  let warnungen = 0;
  console.warn = () => warnungen++;
  const schwierig = b.berechneBilanz([[echterRing]], echte, 1200);
  console.warn = stillesWarnen;
  // Ausgezählt (in Metern um die Südecke, alle 5 cm ein Punkt).
  const vonGrad = proj4("EPSG:4326", "+proj=utm +zone=32 +ellps=GRS80 +units=m +no_defs");
  const [e0, n0] = vonGrad.forward(echterRing[0]);
  const inMeter = (q) => { const [e, n] = vonGrad.forward([q[0], q[1]]); return [e - e0, n - n0]; };
  const inM = echte.map((o) => ({ ...o, coords: o.coords.map(inMeter) })), ringM = echterRing.map(inMeter);
  let gruenGezaehlt = 0;
  for (let x = -20; x < 45; x += 0.05) for (let y = -20; y < 45; y += 0.05) {
    const p = [x, y];
    if (inM.slice(2).some((o) => o.coords.slice(1).some((q, i) => abstand(p, o.coords[i], q) <= o.breite / 2)) && imRing(p, ringM) && !inM.slice(0, 2).some((o) => imRing(p, o.coords))) gruenGezaehlt += 0.0025;
  }
  pruefe("… auch in einem Garten, an dem die echte Verschneidung im ersten Versuch scheitert, zählen die Hecken (wie ausgezählt, auf 0,3 m²)", warnungen >= 1 && gruenGezaehlt > 2 && etwa(teil(schwierig, "gruen").anteil * 1200, gruenGezaehlt, 0.3), `${warnungen} Versuch(e) gescheitert, Grün ${(teil(schwierig, "gruen").anteil * 1200).toFixed(2)} m², gezählt ${gruenGezaehlt.toFixed(2)} m²`);
  // (Mit Hecke bekommt die Verschneidung hier mehr als Grundstück und Haus.)
  const nieMitHecke = { difference: (...a) => { if (a.length > 2) throw new Error("kaputt"); return echt.difference(...a); } };
  const ohne = messe(liste, nieMitHecke);
  pruefe("… scheitert sie immer an den Hecken, stehen alle anderen Zahlen trotzdem da (wie ohne Hecken)", etwa(ohne.bebaut, 100, 0.01) && ohne.gruen === 0 && etwa(ohne.offen, 900, 0.01) && ohne.summeQm === 1000, `Bebaut ${ohne.bebaut.toFixed(1)}, offen ${ohne.offen.toFixed(1)}`);
  const nichts = b.berechneBilanz(G_HECKE, alsObjekte(liste), 1000, KAPUTT);
  pruefe("… scheitert sie ganz, fehlt die Aufteilung (kein Absturz), die Länge der Hecke bleibt", nichts.teile.length === 0 && nichts.gesamt === 1000 && nichts.linien.length === 1);
  const punktHecke = messe([h([[10, 10], [10, 10]], 1), liste[0]]);
  pruefe("… eine Hecke aus zweimal demselben Punkt stört nichts", etwa(punktHecke.bebaut, 100, 0.01) && punktHecke.summeQm === 1000);
}

const erwartet = ["abweichendeAmtlicheFlaeche", "amtlicheFlaecheVon", "baeumeText", "berechneBilanz", "formFlaeche", "freieFlaeche", "istRestRasen", "linienLaengen", "mitAktuellemRestRasen", "mitEinemRestRasen", "verteileGanzzahlig", "zaehleBaeume"];
pruefe("alle Funktionen, die Editor und Oberfläche brauchen, sind vorhanden", erwartet.every((name) => typeof b[name] === "function") && typeof t.rangVon === "function" && typeof t.gruppeVon === "function" && typeof t.TYPEN === "object", erwartet.filter((name) => typeof b[name] !== "function").join(", "));

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
