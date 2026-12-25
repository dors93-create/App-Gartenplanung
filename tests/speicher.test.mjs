// =========================================================================
// Test des Speicher-Bausteins src/gaerten.js – ohne Browser
// -------------------------------------------------------------------------
// Der Speicher des Browsers (localStorage) wird hier nachgebaut. Geprüft:
// Übernahme alter Pläne (auch nach einem gescheiterten Versuch), Speichern und
// Wiederfinden, Prüfung von Objekten und Flurstücken, die Suche nach dem
// passenden Garten, eindeutige Namen, beschädigte Einträge, Sichern und Laden
// als Datei, voller oder gesperrter Speicher – das Speicherformat 5:
// Vorschläge im Garten (offen und erledigt – auch so, wie vorschlaege.js sie
// liefert: mit Ort, die Quelle vielleicht nur in der Herkunft des Objekts),
// Höhe und Breite an Objekten, Herkunft aus dem Höhenmodell (auch grob),
// Umstellen eines Gartens auf andere Flurstücke (auch auf gleich viele,
// aber andere) und der Typ Nachbarbaum (Lesen, Datei, Speicher, Umstellen)
// – und das Speicherformat 6 (Fahrplan-Schritt 4): die Vorschläge für Rasen
// und Wege aus dem Luftbild (flaechenvorschlaege – so, wie
// flaechenvorschlaege.js sie liefert), ihre Merkmale, Objekte mit Herkunft
// aus dem Luftbild, das Umstellen auf andere Flurstücke, die Versionen 2
// bis 7 – und dass eine Fassung, die nur Version 5 kennt, einen Garten der
// Version 6 ablehnt.
// Aufruf: npm test
// =========================================================================
import { isDeepStrictEqual as gleich } from "node:util";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

// Der nachgebaute Speicher. Störungen lassen sich einschalten:
//   globalThis.__voll = true      jedes Schreiben scheitert (Speicher voll)
//   globalThis.__gesperrt = true  jeder Zugriff scheitert (Speicher gesperrt)
//   stoerung = (was, schluessel) => true/false
//                                 einzelne Zugriffe scheitern lassen; „was“ ist
//                                 "schreiben" oder "entfernen"
const speicher = new Map();
let stoerung = null;
const stoere = (was, k) => { if (globalThis.__gesperrt || (was === "schreiben" && globalThis.__voll) || (stoerung && was !== "lesen" && stoerung(was, k))) throw new Error("QuotaExceededError"); };
globalThis.localStorage = new Proxy({
  getItem: (k) => { stoere("lesen", k); return speicher.has(k) ? speicher.get(k) : null; },
  setItem: (k, v) => { stoere("schreiben", k); speicher.set(k, String(v)); },
  removeItem: (k) => { stoere("entfernen", k); speicher.delete(k); },
}, { ownKeys: () => { stoere("lesen", null); return [...speicher.keys()]; }, getOwnPropertyDescriptor: (t, k) => (speicher.has(k) ? { enumerable: true, configurable: true, value: speicher.get(k) } : Reflect.getOwnPropertyDescriptor(t, k)) });
// Der Baustein meldet jedes gescheiterte Schreiben mit console.warn. Hier ist
// das Scheitern Absicht – die Meldungen würden die Ausgabe nur unlesbar machen.
console.warn = () => {};
// (Zum Gegenprüfen lässt sich eine andere Fassung des Bausteins angeben:
//  node tests/speicher.test.mjs /pfad/zu/gaerten.js)
const g = await import(process.argv[2] || new URL("../src/gaerten.js", import.meta.url).href);
let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

// Die Schlüssel im Speicher
const GARTEN = "gruenriss:garten:", ALT = "gruenriss:plan:", ARCHIV = "gruenriss:archiv:";
// Umriss eines Flurstücks in Metern (EPSG:25832, Rheda-Wiedenbrück): 10 m × 20 m
const ring = [[451000, 5744000], [451010, 5744000], [451010, 5744020], [451000, 5744020], [451000, 5744000]];
// … und ein zweites daneben mit krummen Werten: 12,5 m × 20,5 m = 256,25 m²
const ring2 = [[451010.5, 5744000.25], [451023, 5744000.25], [451023, 5744020.75], [451010.5, 5744020.75], [451010.5, 5744000.25]];
// Ein Vieleck auf der Karte (Länge, Breite in Grad), geschlossen
const ringLL = [[8.28, 51.84], [8.2801, 51.84], [8.2801, 51.8401], [8.28, 51.84]];
// Zwei echte Flurstückskennzeichen (20 Stellen) – und eines mit derselben
// Flurstücksnummer 544 in einer anderen Flur
const K544 = "05254002600544______", K271 = "05254002600271______", K544B = "05254002700544______";

// Kleine Helfer
const schluesselMit = (anfang) => [...speicher.keys()].filter((k) => k.startsWith(anfang));
const kennungen = (liste) => liste.map((x) => x.id).join(",");
const abbild = () => JSON.stringify([...speicher.entries()]); // der ganze Speicher als Text, zum Vergleichen
const flurstueck = (id, mehr = {}) => ({ id, info: "", lage: "", amtlicheFlaeche: null, ring25832: ring, ...mehr });
const rohGarten = (mehr = {}) => ({ format: "gruenriss-garten", version: 2, id: "g-test", name: "Test", geaendert: 1, flurstuecke: [flurstueck("A")], objekte: [], ...mehr });
// Legt einen Garten direkt in den Speicher – mit festem Änderungsdatum.
const lege = (id, flurstueckIds, geaendert, mehr = {}) => speicher.set(GARTEN + id, JSON.stringify(rohGarten({ id, name: id, geaendert, flurstuecke: flurstueckIds.map((f) => flurstueck(f)), ...mehr })));
const kreis = (mehr = {}) => ({ id: "k", typ: "baum", art: "kreis", center: [8.28, 51.84], radius: 3, ...mehr });
const flaeche = (coords, mehr = {}) => ({ id: "f", typ: "beet", art: "flaeche", coords, ...mehr });
// Ein einzelnes Objekt prüfen lassen: bleibt es – oder fällt es weg und wird gezählt?
const bleibt = (o) => { const e = g.pruefeObjekte([o]); return e.objekte.length === 1 && e.verworfen === 0; };
const faelltWeg = (o) => { const e = g.pruefeObjekte([o]); return e.objekte.length === 0 && e.verworfen === 1; };
const istZu = (r) => r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1];

// -------------------------------------------------------------------------
// Alte Pläne übernehmen
// -------------------------------------------------------------------------
speicher.set(ALT + K544, JSON.stringify([{ id: "a", typ: "haus", art: "flaeche", coords: ringLL }, { id: "b", typ: "baum", art: "punkt", coords: [8.28, 51.84] }, null, { typ: "x" }]));
speicher.set(ALT + K271 + "|" + K544, JSON.stringify([{ id: "c", typ: "rasen", art: "flaeche", multi: [[ringLL]] }]));
speicher.set(ALT + "05254002600999______", "[]");
speicher.set(ALT + "05254002600888______", "{kaputt");
speicher.set(ALT + "default", JSON.stringify([{ id: "d", typ: "baum", art: "kreis", center: [8.28, 51.84], radius: 2 }]));
speicher.set("anderes:spiel", "bleibt");
const n = g.uebernehmeAltePlaene();
let alle = g.alleGaerten();
pruefe("2 alte Pläne mit Inhalt werden Gärten", n === 2 && alle.length === 2, `übernommen ${n}, Gärten ${alle.length}`);
const eins = alle.find((x) => x.flurstuecke.length === 1), zwei = alle.find((x) => x.flurstuecke.length === 2);
pruefe("Name aus dem Kennzeichen", eins.name === "Flurstück 544" && zwei.name === "Flurstück 271 u. a.", `${eins.name} | ${zwei.name}`);
pruefe("unlesbare Objekte eines alten Plans verschwinden nicht stumm: Beim Lesen werden sie gezählt (und so beim ersten Öffnen gemeldet)", g.ladeGarten("g-alt-" + K544).verworfen === 2 && g.ladeGarten("g-alt-" + K544).objekte.length === 2, `verworfen ${g.ladeGarten("g-alt-" + K544).verworfen}`);
pruefe("nach der Übernahme liegt kein alter Plan mehr herum (altePlaeneUebrig)", g.altePlaeneUebrig() === false);
pruefe("gültige Objekte übernommen, alter Punkt-Baum wird Kreis, Schrott fällt weg", eins.objekte.length === 2 && eins.objekte[1].art === "kreis" && eins.objekte[1].radius === 3, JSON.stringify(eins.objekte.map((o) => o.art)));
pruefe("Umriss fehlt zunächst (wird beim Öffnen nachgeladen)", eins.flurstuecke[0].ring25832 === null && g.flaecheVon(eins) === null);
pruefe("alte Einträge liegen im Archiv, nichts ist verloren", schluesselMit(ALT).length === 0 && schluesselMit(ARCHIV + ALT).length === 5 && speicher.get(ARCHIV + ALT + "05254002600888______") === "{kaputt");
pruefe("fremde Einträge bleiben unberührt", speicher.get("anderes:spiel") === "bleibt");
pruefe("die Kennung des Gartens wird aus dem alten Schlüssel gebildet (so entsteht er nie doppelt)", eins.id === "g-alt-" + K544 && zwei.id === "g-alt-" + K271 + "|" + K544, `${eins.id} | ${zwei.id}`);
pruefe("übernommener Garten wird über seine Flurstücke gefunden", kennungen(g.sucheGaertenFuer([K544, K271]).genau) === zwei.id && kennungen(g.sucheGaertenFuer([K544]).genau) === eins.id);
let vorher = abbild();
pruefe("zweiter Aufruf übernimmt nichts doppelt", g.uebernehmeAltePlaene() === 0 && g.alleGaerten().length === 2);
pruefe("… und auch ein dritter ändert am Speicher gar nichts mehr (das Archiv gilt nicht als alter Plan)", g.uebernehmeAltePlaene() === 0 && abbild() === vorher);
zwei.objekte.push(kreis());
pruefe("übernommener Garten (Kennung mit „|“) lässt sich speichern, wieder lesen und löschen", g.speichereGarten(zwei) === true && g.ladeGarten(zwei.id).objekte.length === 2 && (g.loescheGarten(zwei.id), g.ladeGarten(zwei.id) === null));
pruefe("gelöschter Garten kommt durch eine erneute Übernahme nicht zurück", g.uebernehmeAltePlaene() === 0 && g.ladeGarten(zwei.id) === null && g.alleGaerten().length === 1);

// -------------------------------------------------------------------------
// Übernahme alter Pläne ist wiederholungssicher – auch wenn ein Schritt scheitert
// -------------------------------------------------------------------------
const altPlan = JSON.stringify([{ id: "a", typ: "haus", art: "flaeche", coords: ringLL }]);
const ID544 = "g-alt-" + K544, ID271 = "g-alt-" + K271;

// (a) Die Kopie ins Archiv lässt sich nicht schreiben.
speicher.clear();
speicher.set(ALT + K544, altPlan);
speicher.set(ALT + K271, altPlan);
stoerung = (was, k) => was === "schreiben" && k === ARCHIV + ALT + K544;
let m = g.uebernehmeAltePlaene();
pruefe("Archiv-Kopie scheitert: das Original bleibt unberührt liegen, es entsteht kein Garten", speicher.get(ALT + K544) === altPlan && !speicher.has(GARTEN + ID544) && !speicher.has(ARCHIV + ALT + K544));
pruefe("… und das lässt sich abfragen, damit die Oberfläche darauf hinweisen kann (altePlaeneUebrig)", g.altePlaeneUebrig() === true);
pruefe("… der andere Plan wird davon nicht aufgehalten", m === 1 && kennungen(g.alleGaerten()) === ID271 && !speicher.has(ALT + K271), `übernommen ${m}`);
stoerung = null;
m = g.uebernehmeAltePlaene();
pruefe("… der nächste Start holt den liegengebliebenen Plan nach: genau ein Garten je Plan, Original im Archiv", m === 1 && g.alleGaerten().length === 2 && schluesselMit(GARTEN).length === 2 && g.ladeGarten(ID544).objekte.length === 1 && schluesselMit(ALT).length === 0 && speicher.get(ARCHIV + ALT + K544) === altPlan, `übernommen ${m}, Gärten ${schluesselMit(GARTEN).length}`);
pruefe("… danach liegt kein alter Plan mehr herum", g.altePlaeneUebrig() === false);

// (b) Die Kopie klappt, aber der Garten lässt sich nicht schreiben.
speicher.clear();
speicher.set(ALT + K544, altPlan);
stoerung = (was, k) => was === "schreiben" && k.startsWith(GARTEN);
m = g.uebernehmeAltePlaene();
pruefe("Garten lässt sich nicht schreiben: das Original bleibt liegen, nichts wird als übernommen gezählt", m === 0 && speicher.get(ALT + K544) === altPlan && speicher.get(ARCHIV + ALT + K544) === altPlan && schluesselMit(GARTEN).length === 0, `übernommen ${m}`);
m = g.uebernehmeAltePlaene();
pruefe("… auch ein weiterer gescheiterter Versuch ändert daran nichts", m === 0 && speicher.get(ALT + K544) === altPlan && schluesselMit(GARTEN).length === 0 && schluesselMit(ARCHIV).length === 1);
stoerung = null;
m = g.uebernehmeAltePlaene();
const m2 = g.uebernehmeAltePlaene();
pruefe("… später entsteht genau ein Garten (kein doppelter), das Original ist weg", m === 1 && m2 === 0 && kennungen(g.alleGaerten()) === ID544 && schluesselMit(GARTEN).length === 1 && schluesselMit(ALT).length === 0 && schluesselMit(ARCHIV).length === 1, `übernommen ${m}, dann ${m2}, Gärten ${schluesselMit(GARTEN).length}`);

// (c) Den Garten gibt es von einem früheren Versuch schon – und er wurde
//     inzwischen weiterbearbeitet. (Hier ließ sich das Original nicht entfernen.)
speicher.clear();
speicher.set(ALT + K544, altPlan);
stoerung = (was, k) => was === "entfernen" && k === ALT + K544;
m = g.uebernehmeAltePlaene();
stoerung = null;
pruefe("Original lässt sich nicht entfernen: der Garten entsteht trotzdem, das Original liegt noch da", m === 1 && g.ladeGarten(ID544) !== null && speicher.get(ALT + K544) === altPlan);
const bearbeitet = g.ladeGarten(ID544);
bearbeitet.name = "Mozartstraße 3";
bearbeitet.objekte.push(kreis());
g.speichereGarten(bearbeitet);
const stand = speicher.get(GARTEN + ID544);
m = g.uebernehmeAltePlaene();
pruefe("inzwischen bearbeiteter Garten wird von der erneuten Übernahme nicht überschrieben", m === 0 && speicher.get(GARTEN + ID544) === stand && g.ladeGarten(ID544).name === "Mozartstraße 3" && g.ladeGarten(ID544).objekte.length === 2, `übernommen ${m}`);
pruefe("… das Original wird dabei entfernt, die Kopie liegt im Archiv", !speicher.has(ALT + K544) && speicher.get(ARCHIV + ALT + K544) === altPlan && schluesselMit(GARTEN).length === 1);
// Liegt unter der Kennung ein Eintrag, den diese Version nicht lesen kann
// (z. B. aus einer neueren Version), darf er ebenfalls nicht ersetzt werden.
speicher.clear();
speicher.set(ALT + K544, altPlan);
speicher.set(GARTEN + ID544, '{"format":"gruenriss-garten","version":99}');
m = g.uebernehmeAltePlaene();
pruefe("auch ein hier nicht lesbarer Eintrag unter derselben Kennung wird nicht überschrieben", m === 0 && speicher.get(GARTEN + ID544) === '{"format":"gruenriss-garten","version":99}' && !speicher.has(ALT + K544) && speicher.get(ARCHIV + ALT + K544) === altPlan);

// (d) Zweimal hintereinander – und gleiche Flurstücksnummern in zwei Fluren.
speicher.clear();
speicher.set(ALT + K544, altPlan);
speicher.set(ALT + K544B, altPlan);
m = g.uebernehmeAltePlaene();
vorher = abbild();
pruefe("zweimal übernehmen verdoppelt nichts: Gärten, Archiv und Inhalt bleiben gleich", m === 2 && g.uebernehmeAltePlaene() === 0 && abbild() === vorher && schluesselMit(GARTEN).length === 2 && schluesselMit(ARCHIV).length === 2);
pruefe("zwei alte Pläne mit derselben Flurstücksnummer (andere Flur) bekommen verschiedene Namen", new Set(g.alleGaerten().map((x) => x.name)).size === 2 && g.alleGaerten().every((x) => /^Flurstück 544/.test(x.name)), g.alleGaerten().map((x) => x.name).join(" | "));

// -------------------------------------------------------------------------
// Neuer Garten, speichern, wiederfinden
// -------------------------------------------------------------------------
speicher.clear();
const fl = [{ id: "A", info: "Gemarkung X, Flur 1, Flurstück 5", lage: "Mozartstraße 3", amtlicheFlaeche: 201, ring25832: ring, ringLngLat: ringLL }];
const neu = g.neuerGarten(fl, "Mozartstraße 3");
pruefe("neuer Garten ist noch nicht gespeichert (das geschieht erst mit dem ersten Objekt)", speicher.size === 0 && g.alleGaerten().length === 0 && neu.objekte.length === 0);
neu.objekte.push({ id: "o1", typ: "baum", art: "kreis", center: [8.28, 51.84], radius: 3 });
neu.geaendert = 1;
const jetzt = Date.now();
pruefe("speichern klappt", g.speichereGarten(neu) === true);
pruefe("speichern setzt das Änderungsdatum", neu.geaendert >= jetzt && g.ladeGarten(neu.id).geaendert === neu.geaendert);
const wieder = g.ladeGarten(neu.id);
pruefe("gespeicherter Garten kommt vollständig zurück (ohne Lat/Lon-Ballast)", wieder && wieder.name === "Mozartstraße 3" && wieder.objekte.length === 1 && gleich(wieder.flurstuecke[0].ring25832, ring) && wieder.flurstuecke[0].lage === "Mozartstraße 3" && wieder.flurstuecke[0].amtlicheFlaeche === 201 && !("ringLngLat" in wieder.flurstuecke[0]) && wieder.verworfen === 0);
pruefe("Fläche aus dem Umriss", g.flaecheVon(wieder) === 200, String(g.flaecheVon(wieder)));
pruefe("im Speicher steht kein Feld „verworfen“", !speicher.get(GARTEN + neu.id).includes("verworfen"));
pruefe("Garten wird über genau seine Flurstücke gefunden", kennungen(g.sucheGaertenFuer(["A"]).genau) === neu.id && g.sucheGaertenFuer(["Z"]).genau.length === 0);
lege("alt", ["Q"], 5);
pruefe("der zuletzt geänderte steht vorn", kennungen(g.alleGaerten()) === neu.id + ",alt");
const gespeichertesFlurstueck = g.alsGespeichertesFlurstueck(fl[0]);
pruefe("gespeichert wird eine eigene Kopie des Umrisses (spätere Änderungen an der Auswahl ändern den Garten nicht)", gleich(gespeichertesFlurstueck, { id: "A", info: "Gemarkung X, Flur 1, Flurstück 5", lage: "Mozartstraße 3", amtlicheFlaeche: 201, ring25832: ring }) && gespeichertesFlurstueck.ring25832 !== ring && gespeichertesFlurstueck.ring25832[0] !== ring[0]);
const zweiFlurstuecke = g.neuerGarten([fl[0], flurstueck("B", { ring25832: ring2 })], "  ");
pruefe("Flächen mehrerer Flurstücke werden addiert; fehlt ein Umriss, gibt es keine Fläche", Math.abs(g.flaecheVon(zweiFlurstuecke) - 456.25) < 0.01 && g.flaecheVon(g.neuerGarten([fl[0], { id: "B" }], "x")) === null, String(g.flaecheVon(zweiFlurstuecke)));
pruefe("Name eines neuen Gartens: ohne Angabe „Mein Garten“, höchstens 80 Zeichen, ohne Leerzeichen am Rand", zweiFlurstuecke.name === "Mein Garten" && g.neuerGarten(fl, "N".repeat(90)).name.length === 80 && g.neuerGarten(fl, "  Am Bach 1 ").name === "Am Bach 1");
pruefe("jeder neue Garten bekommt eine eigene Kennung", g.neuerGarten(fl, "x").id !== g.neuerGarten(fl, "x").id && /^g-/.test(neu.id));

// -------------------------------------------------------------------------
// Objekte prüfen: Was die Karte nicht zeichnen kann, fällt weg und wird gezählt
// -------------------------------------------------------------------------
const offen = [[8.28, 51.84], [8.2801, 51.84], [8.2801, 51.8401]]; // drei Ecken, Schlusspunkt fehlt
pruefe("Breite 95 Grad: Objekt fällt weg und wird gezählt", faelltWeg(kreis({ center: [8.28, 95] })) && faelltWeg(flaeche([[8.28, 51.84], [8.2801, 95], [8.2801, 51.8401], [8.28, 51.84]])) && faelltWeg({ id: "p", typ: "baum", art: "punkt", coords: [8.28, 95] }));
pruefe("Länge 181 Grad: Objekt fällt weg und wird gezählt", faelltWeg(kreis({ center: [181, 51.84] })) && faelltWeg(flaeche([[8.28, 51.84], [181, 51.84], [8.2801, 51.8401], [8.28, 51.84]])) && faelltWeg(kreis({ center: [-181, 51.84] })) && faelltWeg(kreis({ center: [8.28, -95] })));
pruefe("der Rand des Gradnetzes (±180 / ±90) ist noch gültig", bleibt(kreis({ center: [180, 90] })) && bleibt(kreis({ center: [-180, -90] })));
pruefe("Koordinaten, die keine Zahlen sind, fallen weg", faelltWeg(kreis({ center: ["8.28", "51.84"] })) && faelltWeg(kreis({ center: [8.28, NaN] })) && faelltWeg(kreis({ center: [Infinity, 51.84] })) && faelltWeg(kreis({ center: [8.28] })) && faelltWeg(kreis({ center: null })) && faelltWeg(flaeche([[8.28, 51.84], [8.2801, null], [8.2801, 51.8401]])));
pruefe("Kreis mit Radius 0 fällt weg", faelltWeg(kreis({ radius: 0 })));
pruefe("Kreis mit negativem Radius fällt weg", faelltWeg(kreis({ radius: -3 })));
pruefe("Kreis mit Radius 501 m fällt weg", faelltWeg(kreis({ radius: 501 })) && faelltWeg(kreis({ radius: 500.01 })));
pruefe("Kreis mit Radius 500 m bleibt (auch ein ganz kleiner)", bleibt(kreis({ radius: 500 })) && bleibt(kreis({ radius: 0.2 })) && g.pruefeObjekte([kreis({ radius: 500 })]).objekte[0].radius === 500);
pruefe("Radius, der keine Zahl ist, fällt weg", faelltWeg(kreis({ radius: "3" })) && faelltWeg(kreis({ radius: NaN })) && faelltWeg(kreis({ radius: Infinity })) && faelltWeg(kreis({ radius: undefined })));
let e = g.pruefeObjekte([flaeche(offen)]);
pruefe("offener Ring wird geschlossen: der erste Punkt wird angehängt", e.verworfen === 0 && e.objekte.length === 1 && e.objekte[0].coords.length === 4 && gleich(e.objekte[0].coords, [...offen, offen[0]]), JSON.stringify(e.objekte[0] && e.objekte[0].coords));
pruefe("… die übergebenen Daten selbst bleiben dabei unverändert", offen.length === 3);
e = g.pruefeObjekte([flaeche(ringLL)]);
pruefe("geschlossener Ring bleibt, wie er ist (kein zweiter Schlusspunkt)", e.objekte.length === 1 && gleich(e.objekte[0].coords, ringLL));
pruefe("Ring mit weniger als drei Ecken fällt weg (auch wenn er „geschlossen“ ist)", faelltWeg(flaeche([[8.28, 51.84], [8.2801, 51.84]])) && faelltWeg(flaeche([[8.28, 51.84], [8.2801, 51.84], [8.28, 51.84]])) && faelltWeg(flaeche([[8.28, 51.84]])) && faelltWeg(flaeche([])) && faelltWeg(flaeche(undefined)) && faelltWeg(flaeche("Ring")));
pruefe("Ring aus lauter gleichen Punkten ist keine Fläche und fällt weg (ließe sich im Editor nicht einmal antippen)", faelltWeg(flaeche([[8.28, 51.84], [8.28, 51.84], [8.28, 51.84], [8.28, 51.84]])) && faelltWeg(flaeche([[8.28, 51.84], [8.2801, 51.84], [8.2801, 51.84], [8.28, 51.84]])) && bleibt(flaeche([[8.28, 51.84], [8.2801, 51.84], [8.2801, 51.8401]])));
// Linien (Zaun, Hecke): eine offene Punktfolge
const linie = (coords, mehr = {}) => ({ id: "l", typ: "zaun", art: "linie", coords, ...mehr });
const zweiPunkte = [[8.28, 51.84], [8.2802, 51.84]];
e = g.pruefeObjekte([linie(zweiPunkte)]);
pruefe("Linie mit zwei Punkten bleibt – offen, ohne angehängten Schlusspunkt", e.verworfen === 0 && e.objekte.length === 1 && e.objekte[0].art === "linie" && gleich(e.objekte[0].coords, zweiPunkte), JSON.stringify(e.objekte[0] && e.objekte[0].coords));
e = g.pruefeObjekte([linie([[8.28, 51.84, 70], [8.2802, 51.84], [8.2802, 51.8401]])]);
pruefe("… auch mit mehr Punkten; Zusätze an Punkten (z. B. Höhe) fallen weg", e.objekte.length === 1 && e.objekte[0].coords.length === 3 && e.objekte[0].coords.every((p) => p.length === 2));
pruefe("Linie mit nur einem Punkt, lauter gleichen Punkten oder ohne Punkte fällt weg", faelltWeg(linie([[8.28, 51.84]])) && faelltWeg(linie([[8.28, 51.84], [8.28, 51.84], [8.28, 51.84]])) && faelltWeg(linie([])) && faelltWeg(linie(undefined)) && faelltWeg(linie("Zaun")));
pruefe("Linie mit einem unbrauchbaren Punkt fällt weg", faelltWeg(linie([[8.28, 51.84], [8.2802, 95]])) && faelltWeg(linie([[8.28, 51.84], ["8.2802", 51.84]])) && faelltWeg(linie([[8.28, 51.84], [NaN, 51.84]])));
pruefe("… eine Linie aus einer fremden Datei (unbekannter Typ) bleibt – wie bei Flächen", bleibt(linie(zweiPunkte, { typ: "mauer" })));
// Namen der Objekte
const benannt = (name) => g.pruefeObjekte([flaeche(ringLL, { name })]).objekte[0];
pruefe("Name eines Objekts bleibt (an Fläche, Baum und Linie)", benannt("Kräuterbeet").name === "Kräuterbeet" && g.pruefeObjekte([kreis({ name: "Apfelbaum" })]).objekte[0].name === "Apfelbaum" && g.pruefeObjekte([linie(zweiPunkte, { name: "Thujahecke" })]).objekte[0].name === "Thujahecke");
pruefe("… Leerzeichen am Rand fallen weg, zu lange Namen werden auf 40 Zeichen gekürzt", benannt("  Beet am Zaun  ").name === "Beet am Zaun" && benannt("x".repeat(60)).name === "x".repeat(40));
pruefe("… ein leerer Name oder einer, der kein Text ist, fällt weg – das Objekt bleibt", !("name" in benannt("   ")) && !("name" in benannt("")) && !("name" in benannt(7)) && !("name" in benannt({ a: 1 })) && !("name" in benannt(null)) && g.pruefeObjekte([flaeche(ringLL, { name: 7 })]).objekte.length === 1);
e = g.pruefeObjekte([flaeche(undefined, { multi: [[offen, offen.map(([x, y]) => [x + 0.00001, y + 0.00001])], [ringLL]] })]);
pruefe("zusammengesetzte Fläche (multi): auch ihre Ringe werden geschlossen", e.verworfen === 0 && e.objekte.length === 1 && e.objekte[0].multi.length === 2 && e.objekte[0].multi[0].length === 2 && e.objekte[0].multi.every((vieleck) => vieleck.every((r) => r.length === 4 && istZu(r))) && gleich(e.objekte[0].multi[0][0], [...offen, offen[0]]) && gleich(e.objekte[0].multi[1][0], ringLL), JSON.stringify(e.objekte[0] && e.objekte[0].multi));
pruefe("zusammengesetzte Fläche mit einem unbrauchbaren Ring fällt ganz weg", faelltWeg(flaeche(undefined, { multi: [[ringLL], [[[8.28, 51.84], [8.2801, 51.84]]]] })) && faelltWeg(flaeche(undefined, { multi: [[ringLL, [[8.28, 95], [8.2801, 51.84], [8.2801, 51.8401]]]] })) && faelltWeg(flaeche(undefined, { multi: [[]] })) && faelltWeg(flaeche(undefined, { multi: [ringLL] })) && faelltWeg(flaeche(ringLL, { multi: "x" })));
pruefe("unbekannte Art oder fehlender Typ fällt weg", faelltWeg({ id: "x", typ: "weg", art: "kurve", coords: ringLL }) && faelltWeg({ id: "x", art: "flaeche", coords: ringLL }) && faelltWeg({ id: "x", typ: "beet", coords: ringLL }) && faelltWeg(null) && faelltWeg("Baum") && faelltWeg(7));
e = g.pruefeObjekte([kreis({ id: "1" }), kreis({ id: "2", radius: 0 }), flaeche(ringLL, { id: "3" }), null, flaeche(offen, { id: "4" }), kreis({ id: "5", center: [8.28, 95] }), { id: "6", typ: "x" }]);
pruefe("„verworfen“ zählt genau das Unlesbare, die Reihenfolge der übrigen bleibt", e.verworfen === 4 && kennungen(e.objekte) === "1,3,4", `verworfen ${e.verworfen}, übrig ${kennungen(e.objekte)}`);
pruefe("keine Liste: leerer Plan (fehlt sie ganz, gilt nichts als verworfen)", gleich(g.pruefeObjekte(undefined), { objekte: [], verworfen: 0 }) && gleich(g.pruefeObjekte(null), { objekte: [], verworfen: 0 }) && gleich(g.pruefeObjekte([]), { objekte: [], verworfen: 0 }) && gleich(g.pruefeObjekte("kaputt"), { objekte: [], verworfen: 1 }));
e = g.pruefeObjekte([kreis({ hoehe: 12, notiz: "Apfelbaum" }), flaeche(ringLL, { rechteck: true })]);
pruefe("weitere Angaben eines Objekts bleiben erhalten", e.objekte[0].hoehe === 12 && e.objekte[0].notiz === "Apfelbaum" && e.objekte[0].typ === "baum" && e.objekte[1].rechteck === true);

// Doppelte Kennungen („Löschen“ träfe sonst mehrere Objekte auf einmal)
e = g.pruefeObjekte([kreis({ id: "x" }), flaeche(ringLL, { id: "x" }), kreis({ id: "y" }), kreis({ id: "x", radius: 5 }), kreis({ id: "y", radius: 6 })]);
pruefe("doppelte Kennungen: danach sind alle verschieden", new Set(e.objekte.map((o) => o.id)).size === 5 && e.objekte.every((o) => typeof o.id === "string" && o.id), kennungen(e.objekte));
pruefe("… das jeweils erste Objekt behält seine Kennung", e.objekte[0].id === "x" && e.objekte[2].id === "y");
pruefe("… dabei geht kein Objekt verloren, Inhalt und Reihenfolge bleiben", e.verworfen === 0 && e.objekte.length === 5 && e.objekte.map((o) => o.art + (o.radius || "")).join(",") === "kreis3,flaeche,kreis3,kreis5,kreis6");
e = g.pruefeObjekte([kreis({ id: undefined }), kreis({ id: "" }), kreis({ id: 7 }), kreis({ id: "k" })]);
pruefe("Objekte ohne brauchbare Kennung bekommen je eine eigene", e.verworfen === 0 && new Set(e.objekte.map((o) => o.id)).size === 4 && e.objekte.every((o) => typeof o.id === "string" && o.id) && e.objekte[3].id === "k", kennungen(e.objekte));
speicher.clear();
speicher.set(GARTEN + "doppelt", JSON.stringify(rohGarten({ id: "doppelt", objekte: [kreis({ id: "x" }), kreis({ id: "x" })] })));
pruefe("auch im gespeicherten Garten: doppelte Kennungen sind nach dem Lesen verschieden, nichts gilt als verworfen", new Set(g.ladeGarten("doppelt").objekte.map((o) => o.id)).size === 2 && g.ladeGarten("doppelt").verworfen === 0);

// -------------------------------------------------------------------------
// Flurstücke prüfen
// -------------------------------------------------------------------------
const mitUmriss = (ring25832) => g.bereinigeGarten(rohGarten({ flurstuecke: [flurstueck("A", { ring25832 })] }));
const umrissFaelltWeg = (ring25832) => { const garten = mitUmriss(ring25832); return garten !== null && garten.flurstuecke.length === 1 && garten.flurstuecke[0].id === "A" && garten.flurstuecke[0].ring25832 === null && g.flaecheVon(garten) === null; };
pruefe("plausibler Umriss bleibt erhalten", gleich(mitUmriss(ring).flurstuecke[0].ring25832, ring) && gleich(mitUmriss(ring2).flurstuecke[0].ring25832, ring2));
pruefe("Umriss mit unmöglichen Werten wird verworfen (und beim Öffnen neu geholt) – der Garten bleibt gültig", umrissFaelltWeg([[0, 0], [10, 0], [10, 20], [0, 20], [0, 0]]) && umrissFaelltWeg(ringLL) && umrissFaelltWeg(ring.map(([ost, nord]) => [nord, ost])) && umrissFaelltWeg([[451000, 5744000], [451010, 5744000], [451010, 99999999], [451000, 5744020], [451000, 5744000]]));
pruefe("… ebenso knapp außerhalb des Bereichs um NRW (Ost 200000–700000, Nord 5400000–5900000)", umrissFaelltWeg(ring.map(([ost, nord]) => [ost - 251001, nord])) && umrissFaelltWeg(ring.map(([ost, nord]) => [ost + 249000, nord])) && umrissFaelltWeg(ring.map(([ost, nord]) => [ost, nord - 344001])) && umrissFaelltWeg(ring.map(([ost, nord]) => [ost, nord + 156000])));
pruefe("… ebenso ein Umriss, der keine Zahlen enthält, zu kurz ist oder gar keine Liste ist", umrissFaelltWeg(ring.map(([ost, nord]) => [String(ost), String(nord)])) && umrissFaelltWeg([[451000, NaN], ...ring.slice(1)]) && umrissFaelltWeg(ring.slice(0, 3)) && umrissFaelltWeg("Umriss") && umrissFaelltWeg(undefined));
pruefe("offener Umriss (Schlusspunkt fehlt) wird verworfen statt eine falsche Fläche zu liefern", umrissFaelltWeg(ring.slice(0, 4)), String(g.flaecheVon(mitUmriss(ring.slice(0, 4)))));
let garten = g.bereinigeGarten(rohGarten({ flurstuecke: [flurstueck("K".repeat(101)), flurstueck("A")] }));
pruefe("Flurstück mit überlangem Kennzeichen (über 100 Zeichen) ist ungültig, das gültige daneben bleibt", garten !== null && kennungen(garten.flurstuecke) === "A");
pruefe("… ein Garten ganz ohne gültiges Flurstück ist keiner", g.bereinigeGarten(rohGarten({ flurstuecke: [flurstueck("K".repeat(101))] })) === null && g.bereinigeGarten(rohGarten({ flurstuecke: [] })) === null && g.bereinigeGarten(rohGarten({ flurstuecke: "A" })) === null && g.bereinigeGarten(rohGarten({ flurstuecke: [{ id: 544 }, { id: "" }, null] })) === null);
pruefe("… genau 100 Zeichen sind noch erlaubt", g.bereinigeGarten(rohGarten({ flurstuecke: [flurstueck("K".repeat(100))] })) !== null && g.alsGespeichertesFlurstueck({ id: "K".repeat(101) }) === null);
garten = g.bereinigeGarten(rohGarten({ flurstuecke: [flurstueck("A"), flurstueck("B", { ring25832: ring2 }), flurstueck("A")] }));
pruefe("doppelt genanntes Flurstück zählt nur einmal (sonst stimmte die Fläche nicht)", kennungen(garten.flurstuecke) === "A,B" && Math.abs(g.flaecheVon(garten) - 456.25) < 0.01, `${kennungen(garten.flurstuecke)}, Fläche ${g.flaecheVon(garten)}`);
garten = g.bereinigeGarten(rohGarten({ flurstuecke: [{ id: "A", info: 5, lage: null, amtlicheFlaeche: "201", ring25832: ring, ringLngLat: ringLL, fremd: true }] }));
pruefe("unbrauchbare Angaben eines Flurstücks werden geleert, Fremdes fällt weg", gleich(garten.flurstuecke[0], { id: "A", info: "", lage: "", amtlicheFlaeche: null, ring25832: ring }));
garten = g.bereinigeGarten({ format: "gruenriss-garten", version: 1, flurstuecke: [{ id: "A" }] });
pruefe("fehlende Angaben eines Gartens werden ergänzt (Name, Kennung, Datum, leerer Plan)", garten !== null && garten.name === "Mein Garten" && /^g-/.test(garten.id) && garten.version === 6 && typeof garten.geaendert === "number" && gleich(garten.objekte, []) && garten.verworfen === 0);
pruefe("kein Garten: fremdes Format, neuere Version, Version fehlt, gar kein Objekt", g.bereinigeGarten(rohGarten({ format: "anderes" })) === null && g.bereinigeGarten(rohGarten({ version: 7 })) === null && g.bereinigeGarten(rohGarten({ version: "2" })) === null && g.bereinigeGarten(null) === null && g.bereinigeGarten([rohGarten()]) === null && g.bereinigeGarten("Garten") === null);
pruefe("Name wird gekürzt (80 Zeichen) und von Leerzeichen am Rand befreit", g.bereinigeGarten(rohGarten({ name: "  " + "N".repeat(90) })).name === "N".repeat(80) && g.bereinigeGarten(rohGarten({ name: "   " })).name === "Mein Garten" && g.bereinigeGarten(rohGarten({ name: 5 })).name === "Mein Garten");

// -------------------------------------------------------------------------
// Den passenden Garten suchen (sucheGaertenFuer)
// -------------------------------------------------------------------------
// Zwei Gärten teilen sich das Flurstück A – der größere ist der neuere.
speicher.clear();
lege("nurA", ["A"], 1000);
lege("AundB", ["A", "B"], 2000);
let s = g.sucheGaertenFuer(["A"]);
pruefe("Gärten {A} und {A, B}: zur Auswahl [A] passt genau nur {A} – {A, B} überschneidet sich bloß (obwohl er neuer ist)", kennungen(s.genau) === "nurA" && kennungen(s.teilweise) === "AundB", `genau ${kennungen(s.genau)} | teilweise ${kennungen(s.teilweise)}`);
s = g.sucheGaertenFuer(["A", "B"]);
pruefe("… zur Auswahl [A, B] ist es umgekehrt", kennungen(s.genau) === "AundB" && kennungen(s.teilweise) === "nurA", `genau ${kennungen(s.genau)} | teilweise ${kennungen(s.teilweise)}`);
s = g.sucheGaertenFuer(["B", "A"]);
pruefe("… die Reihenfolge der Auswahl spielt keine Rolle", kennungen(s.genau) === "AundB" && kennungen(s.teilweise) === "nurA");
s = g.sucheGaertenFuer(["B"]);
pruefe("… zur Auswahl [B] passt keiner genau; nur {A, B} überschneidet sich", s.genau.length === 0 && kennungen(s.teilweise) === "AundB", `genau ${kennungen(s.genau)} | teilweise ${kennungen(s.teilweise)}`);
s = g.sucheGaertenFuer(["A", "B", "C"]);
pruefe("… zur Auswahl [A, B, C] passt keiner genau (ein Flurstück mehr ist nicht „genau“)", s.genau.length === 0 && kennungen(s.teilweise) === "AundB,nurA", `genau ${kennungen(s.genau)} | teilweise ${kennungen(s.teilweise)}`);
s = g.sucheGaertenFuer(["Z"]);
const leer = g.sucheGaertenFuer([]);
pruefe("keine Überschneidung: beide Listen leer (auch bei leerer Auswahl)", s.genau.length === 0 && s.teilweise.length === 0 && leer.genau.length === 0 && leer.teilweise.length === 0);
s = g.sucheGaertenFuer(["A", "A"]);
const s2 = g.sucheGaertenFuer(["B", "A", "B", "A"]);
pruefe("doppelt genannte Flurstücke in der Auswahl bringen den Vergleich nicht durcheinander", kennungen(s.genau) === "nurA" && kennungen(s.teilweise) === "AundB" && kennungen(s2.genau) === "AundB" && kennungen(s2.teilweise) === "nurA", `[A,A]: genau ${kennungen(s.genau)} | teilweise ${kennungen(s.teilweise)}`);
speicher.set(GARTEN + "AA", JSON.stringify(rohGarten({ id: "AA", geaendert: 500, flurstuecke: [flurstueck("A"), flurstueck("A")] })));
s = g.sucheGaertenFuer(["A"]);
pruefe("… ebenso wenig ein Garten, der ein Flurstück doppelt nennt", kennungen(s.genau) === "nurA,AA" && kennungen(s.teilweise) === "AundB", `genau ${kennungen(s.genau)} | teilweise ${kennungen(s.teilweise)}`);
vorher = abbild();
g.sucheGaertenFuer(["A", "B"]);
pruefe("die Suche ändert nichts am Speicher (Flurstücke eines Gartens werden nie still umgeschrieben)", abbild() === vorher);

// Mehrere Gärten mit genau derselben Auswahl: der zuletzt geänderte zuerst.
speicher.clear();
lege("mittel", ["A", "B"], 7000);
lege("neuester", ["B", "A"], 9000);
lege("aeltester", ["A", "B"], 5000);
s = g.sucheGaertenFuer(["A", "B"]);
pruefe("mehrere genau passende Gärten: der zuletzt geänderte steht vorn", kennungen(s.genau) === "neuester,mittel,aeltester" && s.teilweise.length === 0, kennungen(s.genau));

// Reihenfolge der Überschneidungen zur Auswahl [A, B, C]. Die Änderungsdaten
// laufen der erwarteten Reihenfolge absichtlich entgegen, wo ein anderes
// Merkmal entscheidet.
speicher.clear();
lege("einsFern", ["C", "X", "Y"], 9000); // 1 gemeinsam, 4 fremd – der neueste von allen
lege("einsAlt", ["A"], 3000); //            1 gemeinsam, 2 fremd
lege("zweiFern", ["A", "B", "D", "E"], 8000); // 2 gemeinsam, 3 fremd
lege("fremd", ["Z"], 9500); //              nichts gemeinsam
lege("einsNeu", ["B"], 4000); //            1 gemeinsam, 2 fremd, neuer als einsAlt
lege("zweiNah", ["A", "B"], 2000); //       2 gemeinsam, 1 fremd
lege("viel", ["A", "B", "C", "D"], 1000); // 3 gemeinsam, 1 fremd – der älteste von allen
s = g.sucheGaertenFuer(["A", "B", "C"]);
pruefe("Überschneidungen: zuerst der Garten mit den meisten gemeinsamen Flurstücken", s.teilweise[0].id === "viel" && s.teilweise.map((x) => x.id).indexOf("zweiFern") < s.teilweise.map((x) => x.id).indexOf("einsNeu"), kennungen(s.teilweise));
pruefe("… bei gleich vielen gemeinsamen der mit weniger fremden Flurstücken", s.teilweise.map((x) => x.id).indexOf("zweiNah") < s.teilweise.map((x) => x.id).indexOf("zweiFern") && s.teilweise.map((x) => x.id).indexOf("einsAlt") < s.teilweise.map((x) => x.id).indexOf("einsFern"), kennungen(s.teilweise));
pruefe("… bei Gleichstand der zuletzt geänderte", s.teilweise.map((x) => x.id).indexOf("einsNeu") < s.teilweise.map((x) => x.id).indexOf("einsAlt"), kennungen(s.teilweise));
pruefe("… insgesamt: ähnlichster zuerst, Gärten ohne gemeinsames Flurstück fehlen", s.genau.length === 0 && kennungen(s.teilweise) === "viel,zweiNah,zweiFern,einsNeu,einsAlt,einsFern", kennungen(s.teilweise));

// -------------------------------------------------------------------------
// Eindeutige Namen (freierName)
// -------------------------------------------------------------------------
speicher.clear();
pruefe("freier Name bleibt, wie er ist", g.freierName("Mozartstraße 3") === "Mozartstraße 3");
lege("g1", ["A"], 1, { name: "Mozartstraße 3" });
pruefe("vergebener Name bekommt „ (2)“", g.freierName("Mozartstraße 3") === "Mozartstraße 3 (2)", g.freierName("Mozartstraße 3"));
pruefe("… ein anderer Name bleibt frei", g.freierName("Mozartstraße 5") === "Mozartstraße 5");
lege("g2", ["B"], 2, { name: "Mozartstraße 3 (2)" });
pruefe("ist auch „ (2)“ vergeben, wird es „ (3)“", g.freierName("Mozartstraße 3") === "Mozartstraße 3 (3)", g.freierName("Mozartstraße 3"));
pruefe("der Garten selbst (ausserId) versperrt seinen eigenen Namen nicht", g.freierName("Mozartstraße 3", "g1") === "Mozartstraße 3" && g.freierName("Mozartstraße 3 (2)", "g2") === "Mozartstraße 3 (2)");
pruefe("… ein anderer Garten als der genannte aber sehr wohl", g.freierName("Mozartstraße 3", "g2") === "Mozartstraße 3 (2)" && g.freierName("Mozartstraße 3", "gibt-es-nicht") === "Mozartstraße 3 (3)");
lege("g4", ["C"], 3, { name: "Mozartstraße 3 (4)" });
pruefe("es wird die erste freie Nummer genommen", g.freierName("Mozartstraße 3") === "Mozartstraße 3 (3)");
speicher.set(GARTEN + "kaputt", JSON.stringify({ format: "gruenriss-garten", version: 99, name: "Am Bach 1" }));
pruefe("ein unlesbarer Eintrag versperrt keinen Namen", g.freierName("Am Bach 1") === "Am Bach 1");
vorher = abbild();
g.freierName("Mozartstraße 3");
pruefe("die Namenssuche ändert nichts am Speicher", abbild() === vorher);
// Sehr lange Namen: Ein Name ist höchstens 80 Zeichen lang. Der Vorschlag
// muss auch nach dem Speichern noch ein eigener Name sein.
const lang = "Lange Straße ".repeat(7).slice(0, 80);
lege("lang", ["L"], 4, { name: lang });
let vorschlag = g.freierName(lang);
pruefe("sehr langer Name: auch mit „ (2)“ passt der Vorschlag in die 80 Zeichen und bleibt nach dem Speichern eigen", vorschlag.length <= 80 && vorschlag !== lang && / \(2\)$/.test(vorschlag) && g.neuerGarten(fl, vorschlag).name === vorschlag, `${vorschlag.length} Zeichen: ${vorschlag}`);
vorschlag = g.freierName(lang + " und noch mehr");
pruefe("überlanger Wunschname wird wie beim Speichern gekürzt – und dann als vergeben erkannt", vorschlag.length <= 80 && vorschlag !== lang && g.neuerGarten(fl, vorschlag).name === vorschlag, `${vorschlag.length} Zeichen: ${vorschlag}`);

// Beim ersten Speichern wird der Name noch einmal geprüft: Er wurde beim
// Anlegen vergeben, und seither kann ein gleichnamiger Garten dazugekommen sein.
speicher.clear();
const entwurf = g.neuerGarten([flurstueck("A")], "Mozartstraße 3"); // noch nicht gespeichert
lege("g-datei", ["B"], 5, { name: "Mozartstraße 3" }); // inzwischen kommt ein gleichnamiger dazu (z. B. aus einer Datei)
g.speichereGarten(entwurf);
pruefe("erstes Speichern: Heißt inzwischen ein anderer Garten so, bekommt der neue „ (2)“", entwurf.name === "Mozartstraße 3 (2)" && g.ladeGarten(entwurf.id).name === "Mozartstraße 3 (2)" && g.ladeGarten("g-datei").name === "Mozartstraße 3", entwurf.name);
g.speichereGarten(entwurf);
pruefe("… weiteres Speichern ändert den Namen nicht mehr", g.ladeGarten(entwurf.id).name === "Mozartstraße 3 (2)" && g.alleGaerten().length === 2, g.ladeGarten(entwurf.id).name);

// -------------------------------------------------------------------------
// Beschädigte Einträge
// -------------------------------------------------------------------------
speicher.clear();
g.speichereGarten(wieder);
lege("zweiter", ["Q"], 5);
speicher.set(GARTEN + "kaputt1", "hallo");
speicher.set(GARTEN + "kaputt2", JSON.stringify({ format: "gruenriss-garten", version: 2, objekte: [] }));
speicher.set(GARTEN + "kaputt3", JSON.stringify({ format: "gruenriss-garten", version: 99, flurstuecke: [{ id: "A" }], objekte: [] }));
speicher.set(GARTEN + "teil", JSON.stringify({ format: "gruenriss-garten", version: 2, id: "falsch", name: "  Teil  ", flurstuecke: [{ id: "T", ring25832: ring }, null], objekte: [{ id: "o", typ: "beet", art: "flaeche" }, { id: "p", typ: "beet", art: "flaeche", coords: ringLL }, "x"] }));
vorher = abbild();
alle = g.alleGaerten();
const teil = alle.find((x) => x.name === "Teil");
pruefe("beschädigte Einträge werden übersprungen statt zu blockieren", alle.length === 3 && g.ladeGarten("kaputt1") === null && g.ladeGarten("kaputt2") === null && g.ladeGarten("kaputt3") === null && g.ladeGarten("gibt-es-nicht") === null, "Gärten: " + alle.length);
pruefe("teilweise lesbarer Garten: Gutes bleibt, Unlesbares wird gezählt", teil && teil.objekte.length === 1 && teil.verworfen === 2 && teil.flurstuecke.length === 1 && teil.id === "teil", JSON.stringify(teil && { o: teil.objekte.length, v: teil.verworfen, id: teil.id }));
g.sucheGaertenFuer(["T"]);
pruefe("Lesen allein ändert nichts: beschädigte Einträge und unlesbare Objekte bleiben im Speicher liegen", abbild() === vorher);
g.loescheGarten("zweiter");
pruefe("löschen entfernt genau diesen einen Eintrag", g.ladeGarten("zweiter") === null && speicher.size === 5 && g.alleGaerten().length === 2 && g.ladeGarten(wieder.id) !== null);

// -------------------------------------------------------------------------
// Datei sichern und laden
// -------------------------------------------------------------------------
const text = g.alsDateiText(wieder);
pruefe("Dateiname ohne Sonderzeichen", g.dateiName(wieder) === "gruenriss-mozartstrasse-3.json" && g.dateiName({ name: "Ärger & Öl – Übung 7!" }) === "gruenriss-aerger-oel-uebung-7.json" && g.dateiName({ name: "???" }) === "gruenriss-garten.json", g.dateiName(wieder));
vorher = abbild();
const zurueck = g.ausDateiText(text);
pruefe("Datei lässt sich wieder laden", zurueck.garten && !zurueck.fehler && zurueck.garten.id === wieder.id && zurueck.garten.objekte.length === 1);
pruefe("sichern und wieder laden ergibt denselben Garten", gleich(zurueck.garten, wieder) && zurueck.garten.verworfen === 0 && g.alsDateiText(zurueck.garten) === text);
pruefe("in der Datei steht kein Feld „verworfen“; das Lesen einer Datei schreibt noch nichts in den Speicher", !text.includes("verworfen") && abbild() === vorher);
const reich = rohGarten({ id: "g-reich", name: "Großer Garten", geaendert: 1234567890123, flurstuecke: [flurstueck("A", { info: "Flur 26", lage: "Mozartstraße 3", amtlicheFlaeche: 2149 }), flurstueck("B", { ring25832: null })], objekte: [flaeche(ringLL, { id: "h", typ: "haus" }), flaeche(undefined, { id: "r", typ: "rasen", multi: [[ringLL, ringLL], [ringLL]] }), kreis({ id: "b" })] });
delete reich.objekte[1].coords;
const reichZurueck = g.ausDateiText(g.alsDateiText(g.bereinigeGarten(reich))).garten;
// (reich ist ein Garten der Version 2; zurück kommt er als aktuelle Version 6)
pruefe("… auch mit mehreren Flurstücken, zusammengesetzter Fläche und Baum", gleich(reichZurueck, { ...reich, version: 6, verworfen: 0 }), JSON.stringify(reichZurueck));
const ohneId = rohGarten();
delete ohneId.id;
pruefe("Datei ohne Kennung wird abgelehnt (sonst entstünde bei jedem Laden ein weiterer Garten)", g.ausDateiText(JSON.stringify(ohneId)).fehler === "Die Datei enthält keinen lesbaren Garten." && !g.ausDateiText(JSON.stringify(ohneId)).garten && /keinen lesbaren Garten/.test(g.ausDateiText(JSON.stringify(rohGarten({ id: "" }))).fehler) && /keinen lesbaren Garten/.test(g.ausDateiText(JSON.stringify(rohGarten({ id: 7 }))).fehler));
pruefe("Datei mit Kennung wird ein Garten mit genau dieser Kennung", g.ausDateiText(JSON.stringify(rohGarten({ id: "g-meiner" }))).garten.id === "g-meiner" && !g.ausDateiText(JSON.stringify(rohGarten({ id: "g-meiner" }))).fehler);
pruefe("Datei aus einer neueren Version wird mit Meldung abgelehnt", /neueren Version/.test(g.ausDateiText(JSON.stringify(rohGarten({ version: 7 }))).fehler) && !g.ausDateiText(JSON.stringify(rohGarten({ version: 7 }))).garten && /neueren Version/.test(g.ausDateiText(JSON.stringify({ format: "gruenriss-garten", version: 7 })).fehler));
// Version 3 kam mit Zaun und Hecke. Ältere Gärten und Dateien (Version 2)
// werden weiter gelesen – gespeichert wird immer die aktuelle Version (6), damit eine ältere
// Fassung von Grünriss einen Garten mit Linien ablehnt, statt die Linien
// stillschweigend wegzulassen.
const mitZaun = rohGarten({ id: "g-zaun", objekte: [{ id: "z", typ: "zaun", art: "linie", coords: [[8.28, 51.84], [8.2802, 51.84]] }] });
const ausV2 = g.ausDateiText(JSON.stringify(mitZaun));
pruefe("Garten und Datei der Version 2 werden weiter gelesen (samt Linie)", !!g.bereinigeGarten(mitZaun) && !!ausV2.garten && ausV2.garten.objekte.length === 1 && ausV2.garten.objekte[0].art === "linie", JSON.stringify(ausV2.fehler || ""));
pruefe("… gespeichert und gesichert wird als Version 6", g.speichereGarten(ausV2.garten) === true && JSON.parse(speicher.get(GARTEN + "g-zaun")).version === 6 && JSON.parse(g.alsDateiText(ausV2.garten)).version === 6);
g.loescheGarten("g-zaun");
// Linie und Baum mit Namen: als Datei sichern und wieder laden.
const mitNamen = rohGarten({ id: "g-namen", objekte: [{ id: "h", typ: "hecke", art: "linie", coords: [[8.28, 51.84], [8.2802, 51.8401], [8.2804, 51.84]], name: "Thujahecke" }, { id: "b", typ: "baum", art: "kreis", center: [8.2801, 51.8401], radius: 2.5, name: "Apfelbaum" }] });
const namenZurueck = g.ausDateiText(g.alsDateiText(g.bereinigeGarten(mitNamen))).garten;
pruefe("Hecke und Baum mit Namen: als Datei gesichert und wieder geladen – dieselben Objekte samt Namen", !!namenZurueck && gleich(namenZurueck.objekte, mitNamen.objekte) && namenZurueck.version === 6, JSON.stringify(namenZurueck && namenZurueck.objekte));

// Version 4 kam mit Garage, Überdachung und der Herkunft der Objekte (Gebäude
// aus dem Kataster). Gärten der Version 3 werden weiter gelesen.
{
  const gebaeude = (id, typ, herkunft) => ({ id, typ, art: "flaeche", coords: ringLL, ...(herkunft === undefined ? {} : { herkunft }) });
  const herkunft = { quelle: "kataster", stand: "2024-10-15", kennung: "DENW36AL1000K6mQBL", art: "Gebäude zum Parken" };
  const v3 = rohGarten({ version: 3, id: "g-v3", objekte: [gebaeude("h", "haus")] });
  const gelesenV3 = g.bereinigeGarten(v3);
  pruefe("Garten der Version 3 wird weiter gelesen – zurück kommt er als Version 6", !!gelesenV3 && gelesenV3.version === 6 && gelesenV3.objekte.length === 1 && !("herkunft" in gelesenV3.objekte[0]), JSON.stringify(gelesenV3 && gelesenV3.objekte));
  const mitHerkunft = g.bereinigeGarten(rohGarten({ version: 4, id: "g-v4", objekte: [gebaeude("ga", "garage", herkunft), gebaeude("ue", "ueberdachung", { quelle: "kataster" })] }));
  const zurueck = mitHerkunft && g.ausDateiText(g.alsDateiText(mitHerkunft)).garten;
  pruefe("Garage und Überdachung mit Herkunft: gelesen, als Datei gesichert und wieder geladen – alles bleibt", !!zurueck && gleich(zurueck.objekte, mitHerkunft.objekte) && zurueck.objekte[0].typ === "garage" && gleich(zurueck.objekte[0].herkunft, herkunft) && gleich(zurueck.objekte[1].herkunft, { quelle: "kataster" }), JSON.stringify(zurueck && zurueck.objekte));
  const geprueft = g.pruefeObjekte([
    gebaeude("a", "haus", { quelle: "nachbar", stand: "2024-10-15" }), // unbekannte Quelle
    gebaeude("b", "haus", "kataster"), // kein Objekt
    gebaeude("c", "haus", { quelle: "kataster", stand: "15.10.2024", kennung: "", art: "x".repeat(81) }), // falsches Datum, leere Kennung, zu lange Art
    gebaeude("d", "haus", { quelle: "kataster", stand: "2024-10-15", kennung: " DENW1 ", art: " Wohngebäude ", mehr: "weg" }),
    gebaeude("e", "haus", null),
  ]);
  const h = Object.fromEntries(geprueft.objekte.map((o) => [o.id, o.herkunft]));
  pruefe("unbrauchbare Herkunft fällt weg (fremde Quelle, kein Objekt, null) – das Objekt bleibt", geprueft.objekte.length === 5 && geprueft.verworfen === 0 && h.a === undefined && h.b === undefined && h.e === undefined, JSON.stringify(h));
  pruefe("… fehlerhafte Einzelangaben fallen weg, der Rest bleibt (getrimmt, ohne fremde Felder)", gleich(h.c, { quelle: "kataster" }) && gleich(h.d, { quelle: "kataster", stand: "2024-10-15", kennung: "DENW1", art: "Wohngebäude" }), JSON.stringify({ c: h.c, d: h.d }));
  // Schon vorbereitet: Höhenmodell und Luftbild als Quelle, eine Höhe am Objekt.
  const baum = (id, mehr) => ({ id, typ: "baum", art: "kreis", center: [8.28, 51.84], radius: 3, ...mehr });
  const vorbereitet = g.pruefeObjekte([
    baum("t1", { hoehe: 9.5, herkunft: { quelle: "hoehenmodell", stand: "2024-06-25" } }),
    baum("t2", { hoehe: 0 }), baum("t3", { hoehe: -2 }), baum("t4", { hoehe: 101 }), baum("t5", { hoehe: "9" }), baum("t6", { hoehe: null }),
    gebaeude("l1", "rasen", { quelle: "luftbild" }),
  ]);
  const v = Object.fromEntries(vorbereitet.objekte.map((o) => [o.id, o]));
  pruefe("Höhenmodell und Luftbild gelten als Quelle; eine Höhe bleibt erhalten", gleich(v.t1.herkunft, { quelle: "hoehenmodell", stand: "2024-06-25" }) && v.t1.hoehe === 9.5 && gleich(v.l1.herkunft, { quelle: "luftbild" }), JSON.stringify([v.t1, v.l1]));
  pruefe("… eine unbrauchbare Höhe (0, negativ, über 100 m, Text, null) fällt weg – das Objekt bleibt", vorbereitet.objekte.length === 7 && ["t2", "t3", "t4", "t5", "t6"].every((id) => v[id] && !("hoehe" in v[id])), JSON.stringify(["t2", "t3", "t4", "t5", "t6"].map((id) => v[id])));
}
pruefe("kaputter Text wird mit Meldung abgelehnt", /nicht lesen/.test(g.ausDateiText("kein json").fehler) && /nicht lesen/.test(g.ausDateiText(text.slice(0, text.length / 2)).fehler) && /nicht lesen/.test(g.ausDateiText("").fehler));
pruefe("fremde Datei wird mit Meldung abgelehnt", /keine Garten-Datei/.test(g.ausDateiText('{"a":1}').fehler) && /keine Garten-Datei/.test(g.ausDateiText("[1,2]").fehler) && /keine Garten-Datei/.test(g.ausDateiText("null").fehler) && /keine Garten-Datei/.test(g.ausDateiText('"Garten"').fehler));
pruefe("Datei ohne brauchbares Flurstück oder ohne Versionsangabe enthält keinen lesbaren Garten", /keinen lesbaren Garten/.test(g.ausDateiText(JSON.stringify({ format: "gruenriss-garten", version: 2 })).fehler) && /keinen lesbaren Garten/.test(g.ausDateiText(JSON.stringify(rohGarten({ flurstuecke: [] }))).fehler) && /keinen lesbaren Garten/.test(g.ausDateiText(JSON.stringify(rohGarten({ version: undefined }))).fehler));
const mitSchrott = g.ausDateiText(JSON.stringify(rohGarten({ objekte: [kreis({ id: "1" }), kreis({ id: "2", radius: 0 }), flaeche(ringLL, { id: "3" }), "x", kreis({ id: "4", center: [8.28, 95] })] })));
pruefe("„verworfen“ nennt die Zahl der unlesbaren Objekte der Datei", mitSchrott.garten && mitSchrott.garten.verworfen === 3 && kennungen(mitSchrott.garten.objekte) === "1,3", JSON.stringify(mitSchrott.garten && { v: mitSchrott.garten.verworfen, o: kennungen(mitSchrott.garten.objekte) }));
pruefe("… bei genau einem unlesbaren Objekt ist es 1, bei keinem 0", g.ausDateiText(JSON.stringify(rohGarten({ objekte: [kreis(), null] }))).garten.verworfen === 1 && g.ausDateiText(JSON.stringify(rohGarten({ objekte: [kreis()] }))).garten.verworfen === 0);

// -------------------------------------------------------------------------
// Speicher voll oder gesperrt
// -------------------------------------------------------------------------
const standVorher = speicher.get(GARTEN + wieder.id);
wieder.objekte.push(kreis({ id: "o2" }));
globalThis.__voll = true;
pruefe("voller Speicher wird gemeldet statt verschluckt", g.speichereGarten(wieder) === false);
pruefe("… der zuletzt gespeicherte Stand bleibt dabei erhalten", speicher.get(GARTEN + wieder.id) === standVorher && g.ladeGarten(wieder.id).objekte.length === 1);
globalThis.__voll = false;
pruefe("… sobald wieder Platz ist, klappt das Speichern", g.speichereGarten(wieder) === true && g.ladeGarten(wieder.id).objekte.length === 2);
stoerung = (was, k) => was === "schreiben" && k === GARTEN + wieder.id;
pruefe("scheitert das Schreiben nur für einen Garten, lassen sich die anderen weiter speichern", g.speichereGarten(wieder) === false && g.speichereGarten(g.neuerGarten(fl, "Nachbar")) === true);
stoerung = null;
speicher.set(ALT + K544, altPlan);
vorher = abbild();
globalThis.__gesperrt = true;
let abgestuerzt = "";
let gesperrt = null;
try {
  gesperrt = { alle: g.alleGaerten().length, einer: g.ladeGarten(wieder.id), gespeichert: g.speichereGarten(g.neuerGarten(fl, "x")), suche: g.sucheGaertenFuer(["A"]), name: g.freierName("Mozartstraße 3"), alt: g.uebernehmeAltePlaene() };
  g.loescheGarten(wieder.id);
} catch (fehler) {
  abgestuerzt = String(fehler);
}
globalThis.__gesperrt = false;
pruefe("gesperrter Speicher (z. B. privater Modus) bringt nichts zum Absturz: keine Gärten, Speichern meldet „nein“", abgestuerzt === "" && gesperrt.alle === 0 && gesperrt.einer === null && gesperrt.gespeichert === false && gesperrt.suche.genau.length === 0 && gesperrt.suche.teilweise.length === 0 && gesperrt.name === "Mozartstraße 3" && gesperrt.alt === 0, abgestuerzt || JSON.stringify(gesperrt));
pruefe("… und am Speicher ändert sich nichts", abbild() === vorher);
g.loescheGarten(neu.id);
pruefe("löschen entfernt den Garten", g.ladeGarten(neu.id) === null);

// -------------------------------------------------------------------------
// Version 5: Vorschläge im Garten, Breite einer Hecke, Herkunft aus dem
// Höhenmodell (auch „grob“), Umstellen auf andere Flurstücke
// -------------------------------------------------------------------------
{
  speicher.clear();
  // Die Herkunft aus dem Höhenmodell – fein (Normalfall) und grob (Rückfall)
  const HM = { quelle: "hoehenmodell", stand: "2024-06-29" };
  const HM_GROB = { ...HM, genau: "grob" };
  // Baum, Hecke und Gartenhaus, wie „Stimmt“ sie in den Plan legt
  const baumHM = { id: "t", typ: "baum", art: "kreis", center: [8.28, 51.84], radius: 3.8, hoehe: 7, herkunft: HM };
  const heckeHM = { id: "h", typ: "hecke", art: "linie", coords: [[8.28, 51.84], [8.2801, 51.8401]], hoehe: 1.9, breite: 1.3, herkunft: HM };
  const hausHM = { id: "g", typ: "gartenhaus", art: "flaeche", coords: ringLL, hoehe: 7.5, herkunft: HM_GROB };
  // Offene und erledigte Vorschläge wie im Bauplan (Abschnitt 3.2) – der Baum
  // dazu mit seinem Ort (der Kreismitte), wie ihn Abschnitt 4.4 nennt
  const offenerBaum = { id: "v-1", rang: 1, quelle: "hoehenmodell", sicherheit: 0.89, merkmale: ["an-grenze"], objekt: { typ: "baum", art: "kreis", center: [8.2802, 51.8402], radius: 3.8, hoehe: 7, herkunft: HM }, ort: [8.2802, 51.8402] };
  const offeneHecke = { id: "v-2", rang: 2, quelle: "hoehenmodell", sicherheit: 0.7, merkmale: ["grenze"], objekt: { typ: "hecke", art: "linie", coords: [[8.2803, 51.84], [8.2803, 51.8402]], hoehe: 1.8, breite: 1.2, herkunft: HM } };
  const offeneGarage = { id: "v-3", rang: 3, quelle: "kataster", sicherheit: 1, merkmale: [], objekt: { typ: "garage", art: "flaeche", coords: ringLL, herkunft: { quelle: "kataster", stand: "2024-10-15", kennung: "DENW36AL1000K6mQBL", art: "Garage" } } };
  const erledigtBaum = { typ: "baum", ort: [8.2801, 51.8401], antwort: "gibt-es-nicht", stand: "2024-06-29" };
  const erledigtHecke = { typ: "hecke", ort: [8.2804, 51.8403], antwort: "stimmt", stand: "2024-06-29" };
  const VORSCHLAEGE = { stand: "2024-06-29", genau: "fein", offen: [offenerBaum, offeneHecke, offeneGarage], erledigt: [erledigtBaum, erledigtHecke] };
  const v5 = (mehr = {}) => rohGarten({ version: 5, id: "g-v5", objekte: [baumHM, heckeHM, hausHM], vorschlaege: VORSCHLAEGE, ...mehr });
  // Nur die offenen bzw. nur die erledigten Vorschläge prüfen lassen
  const offenMit = (...liste) => g.bereinigeVorschlaege({ offen: liste }).offen;
  const erledigtMit = (...liste) => g.bereinigeVorschlaege({ erledigt: liste }).erledigt;
  // Ein Objekt ohne seine Herkunft (dann sagt nur noch der Vorschlag selbst,
  // woher er stammt)
  const ohneHerkunft = ({ herkunft, ...rest }) => rest;

  // --- Versionen: 6 wird geschrieben (seit Fahrplan-Schritt 4, siehe den
  // Block „Version 6“ unten), 2 bis 5 werden gelesen, 7 wird abgelehnt
  const neu6 = g.neuerGarten([flurstueck("A")], "Neu");
  neu6.objekte.push(kreis());
  pruefe("Version 6 wird geschrieben: ein neuer Garten, im Speicher und in der Datei", g.FORMAT_VERSION === 6 && neu6.version === 6 && g.speichereGarten(neu6) === true && JSON.parse(speicher.get(GARTEN + neu6.id)).version === 6 && JSON.parse(g.alsDateiText(neu6)).version === 6);
  [2, 3, 4, 5].forEach((version) => lege("g-alt" + version, ["A"], 1000 + version, { version, objekte: [kreis()] }));
  const ausDateien = [2, 3, 4, 5].map((version) => g.ausDateiText(JSON.stringify(rohGarten({ version, id: "g-datei" + version, objekte: [kreis()] }))));
  pruefe("Gärten der Versionen 2, 3, 4 und 5 werden weiter gelesen – aus dem Speicher und aus einer Datei; zurück kommen sie als Version 6", [2, 3, 4, 5].every((version) => { const garten = g.ladeGarten("g-alt" + version); return garten && garten.version === 6 && garten.objekte.length === 1; }) && ausDateien.every((d) => d.garten && !d.fehler && d.garten.version === 6 && d.garten.objekte.length === 1), JSON.stringify(ausDateien.map((d) => d.fehler || d.garten.version)));
  const v7 = JSON.stringify(rohGarten({ version: 7, id: "g-v7", name: "Aus der Zukunft" }));
  speicher.set(GARTEN + "g-v7", v7);
  pruefe("Version 7 wird abgelehnt: im Speicher übersprungen – der Eintrag bleibt unberührt liegen", g.ladeGarten("g-v7") === null && !g.alleGaerten().some((x) => x.id === "g-v7") && g.alleGaerten().length === 5 && speicher.get(GARTEN + "g-v7") === v7 && g.bereinigeGarten(JSON.parse(v7)) === null);
  pruefe("… und als Datei mit Meldung", /neueren Version/.test(g.ausDateiText(v7).fehler) && !g.ausDateiText(v7).garten);

  // --- Objekte: Herkunft aus dem Höhenmodell, Höhe, Breite
  pruefe("Baum, Hecke und Gartenhaus aus dem Höhenmodell (mit Höhe, Breite und Herkunft) bleiben, wie sie sind", gleich(g.pruefeObjekte([baumHM, heckeHM, hausHM]), { objekte: [baumHM, heckeHM, hausHM], verworfen: 0 }));
  const herkunftVon = (herkunft) => g.pruefeObjekte([{ ...baumHM, herkunft }]).objekte[0].herkunft;
  pruefe("Herkunft aus dem Höhenmodell bleibt – auch mit „genau: grob“ (Rückfall auf grobe Höhenklassen)", gleich(herkunftVon(HM), HM) && gleich(herkunftVon(HM_GROB), HM_GROB), JSON.stringify(herkunftVon(HM_GROB)));
  pruefe("… „genau“ gilt nur als „grob“: alles andere fällt weg, die Herkunft bleibt", ["fein", "Grob", 1, null, true, { grob: 1 }].every((genau) => gleich(herkunftVon({ ...HM, genau }), HM)));
  const hoeheVon = (hoehe) => g.pruefeObjekte([{ ...baumHM, hoehe }]).objekte[0].hoehe;
  pruefe("Höhe: über 0 bis 100 m bleibt (auch 0,1 und genau 100), sonst fällt sie weg – das Objekt bleibt", hoeheVon(7) === 7 && hoeheVon(0.1) === 0.1 && hoeheVon(100) === 100 && [0, -1, 100.5, "7", null, NaN, Infinity, [7]].every((hoehe) => hoeheVon(hoehe) === undefined));
  const mitBreite = (o, breite) => g.pruefeObjekte([{ ...o, breite }]).objekte[0];
  pruefe("Breite einer Hecke: über 0 bis 20 m bleibt (auch 0,1 und genau 20), sonst fällt sie weg – die Hecke bleibt", mitBreite(heckeHM, 1.3).breite === 1.3 && mitBreite(heckeHM, 0.1).breite === 0.1 && mitBreite(heckeHM, 20).breite === 20 && [0, -1.3, 20.5, "1.3", null, NaN, Infinity].every((breite) => { const o = mitBreite(heckeHM, breite); return o && !("breite" in o) && o.hoehe === 1.9; }));
  pruefe("… am Zaun (auch eine Linie, etwa nach dem Umstellen des Typs) bleibt sie; an einem Baum oder einer Fläche hat sie keine Bedeutung und fällt weg", mitBreite({ ...heckeHM, typ: "zaun" }, 1.3).breite === 1.3 && !("breite" in mitBreite(baumHM, 2)) && !("breite" in mitBreite(hausHM, 2)) && mitBreite(hausHM, 2).hoehe === 7.5);

  // --- Vorschläge: gelesen, gesichert, gespeichert
  const garten5 = g.bereinigeGarten(v5());
  pruefe("Vorschläge: ein Garten mit offenen und erledigten Vorschlägen wird genau so gelesen, wie er gespeichert ist", !!garten5 && gleich(garten5.vorschlaege, VORSCHLAEGE) && gleich(garten5.objekte, [baumHM, heckeHM, hausHM]) && garten5.verworfen === 0, JSON.stringify(garten5 && garten5.vorschlaege));
  const text5 = g.alsDateiText(garten5);
  const zurueck5 = g.ausDateiText(text5);
  pruefe("… als Datei gesichert und wieder geladen bleibt alles: Objekte mit Höhe, Breite und Herkunft, Vorschläge offen und erledigt – auch Zeichen für Zeichen", !zurueck5.fehler && gleich(zurueck5.garten, garten5) && g.alsDateiText(zurueck5.garten) === text5 && gleich(JSON.parse(text5).vorschlaege, VORSCHLAEGE) && JSON.parse(text5).version === 6 && !text5.includes("verworfen"));
  pruefe("… ebenso im Speicher: gespeichert und wieder gelesen ist er derselbe", g.speichereGarten(garten5) === true && gleich(g.ladeGarten("g-v5"), garten5) && gleich(JSON.parse(speicher.get(GARTEN + "g-v5")).vorschlaege, VORSCHLAEGE));
  const ohne = g.bereinigeGarten(rohGarten({ version: 5, id: "g-ohne", objekte: [kreis()] }));
  const neuOhne = g.neuerGarten([flurstueck("B")], "Ohne Vorschläge");
  neuOhne.objekte.push(kreis());
  g.speichereGarten(neuOhne);
  pruefe("fehlen die Vorschläge, bleibt das Feld weg: beim Lesen, in der Datei und im Speicher – auch ein neuer Garten hat keins (in ihm wurde nie gesucht)", !("vorschlaege" in ohne) && !g.alsDateiText(ohne).includes("vorschlaege") && !("vorschlaege" in g.neuerGarten([flurstueck("B")], "x")) && !speicher.get(GARTEN + neuOhne.id).includes("vorschlaege") && !("vorschlaege" in g.ladeGarten(neuOhne.id)));
  pruefe("… auch, wenn es am Garten auf „nichts“ steht (null oder undefined)", !g.alsDateiText({ ...ohne, vorschlaege: null }).includes("vorschlaege") && !g.alsDateiText({ ...ohne, vorschlaege: undefined }).includes("vorschlaege"));

  // --- Vorschläge: Unlesbares fällt still weg
  pruefe("Vorschläge, die gar kein Objekt sind (Text, Zahl, Liste, null, ja), fallen still weg – der Garten bleibt, nichts gilt als verworfen", ["kaputt", 7, [offenerBaum], null, true].every((vorschlaege) => { const garten = g.bereinigeGarten(rohGarten({ version: 5, vorschlaege })); return garten && !("vorschlaege" in garten) && garten.verworfen === 0; }));
  const kaputte = [
    { ...offeneHecke, id: undefined }, { ...offeneHecke, id: "" }, { ...offeneHecke, id: "   " }, { ...offeneHecke, id: "x".repeat(81) }, { ...offeneHecke, id: 7 },
    { ...offeneHecke, id: "r0", rang: 0 }, { ...offeneHecke, id: "r1", rang: -1 }, { ...offeneHecke, id: "r2", rang: 1.5 }, { ...offeneHecke, id: "r3", rang: "2" }, { ...offeneHecke, id: "r4", rang: undefined },
    // ohne Quelle: weder am Vorschlag (fehlt oder unbekannt) noch in der
    // Herkunft seines Objekts (fehlt oder unbekannt)
    { ...offeneHecke, id: "q1", quelle: "nachbar", objekt: ohneHerkunft(offeneHecke.objekt) }, { ...offeneHecke, id: "q2", quelle: undefined, objekt: ohneHerkunft(offeneHecke.objekt) },
    { ...offeneHecke, id: "q3", quelle: undefined, objekt: { ...offeneHecke.objekt, herkunft: { quelle: "nachbar", stand: "2024-06-29" } } },
    { ...offeneHecke, id: "o1", objekt: { ...offeneHecke.objekt, coords: [[8.28, 51.84]] } }, { ...offenerBaum, id: "o2", objekt: { ...offenerBaum.objekt, radius: 0 } }, { ...offenerBaum, id: "o3", objekt: { ...offenerBaum.objekt, center: [8.28, 95] } }, { ...offenerBaum, id: "o4", objekt: undefined }, { ...offenerBaum, id: "o5", objekt: "Baum" },
    null, "v-9", 7, [offenerBaum],
  ];
  const mitKaputten = g.ausDateiText(JSON.stringify(v5({ vorschlaege: { ...VORSCHLAEGE, offen: [offenerBaum, ...kaputte, offeneGarage] } })));
  pruefe("unlesbare offene Vorschläge fallen still weg (ohne brauchbare Kennung, mit falschem Rang, ohne Quelle – weder am Vorschlag noch in der Herkunft seines Objekts – oder mit unbrauchbarem Objekt) – die übrigen bleiben in ihrer Reihenfolge", !!mitKaputten.garten && !mitKaputten.fehler && kennungen(mitKaputten.garten.vorschlaege.offen) === "v-1,v-3", JSON.stringify(mitKaputten.fehler || kennungen(mitKaputten.garten.vorschlaege.offen)));
  pruefe("… „verworfen“ zählt weiter nur Objekte (hier keines)", mitKaputten.garten.verworfen === 0 && mitKaputten.garten.objekte.length === 3);
  pruefe("… eine Kennung mit genau 80 Zeichen ist noch kurz genug", offenMit({ ...offeneHecke, id: "k".repeat(80) }).length === 1);
  // Ein Vorschlag muss sich zeigen und prüfen lassen: ein bekannter Typ und
  // eine einfache Form. Sonst stünde „Vorschläge prüfen (1)“ da, und die
  // Prüf-Karte fände nichts zu zeigen (Fund der Prüfung von Schritt 2).
  const teich = { ...offeneGarage, id: "t1", quelle: "hoehenmodell", objekt: { typ: "teich", art: "flaeche", coords: ringLL, herkunft: HM } };
  const vielteilig = { ...offeneGarage, id: "t2", quelle: "hoehenmodell", objekt: { typ: "rasen", art: "flaeche", multi: [[ringLL]], herkunft: HM } };
  pruefe("ein offener Vorschlag mit unbekanntem Typ („teich“) oder mit einer zusammengesetzten Fläche (Rasen als „multi“, wie der Rest-Rasen) fällt still weg – die Prüf-Karte könnte ihn nicht zeigen; die übrigen bleiben", offenMit(teich).length === 0 && offenMit(vielteilig).length === 0 && kennungen(offenMit(offenerBaum, teich, vielteilig, offeneGarage)) === "v-1,v-3", kennungen(offenMit(offenerBaum, teich, vielteilig, offeneGarage)));
  const ausDatei = g.ausDateiText(JSON.stringify(v5({ vorschlaege: { ...VORSCHLAEGE, offen: [teich] } })));
  pruefe("… auch aus einer Datei: Der Garten kommt ohne diesen Vorschlag", !!ausDatei.garten && !ausDatei.fehler && ausDatei.garten.vorschlaege.offen.length === 0, JSON.stringify(ausDatei.fehler || ausDatei.garten.vorschlaege.offen));
  speicher.set(GARTEN + "g-kaputt", JSON.stringify(v5({ id: "g-kaputt", vorschlaege: { stand: "gestern", genau: "mittel", offen: [...kaputte, offenerBaum], erledigt: "nichts" } })));
  vorher = abbild();
  const geoeffnet = g.ladeGarten("g-kaputt");
  pruefe("beschädigte Vorschläge im Speicher: Der Garten öffnet sich mit dem Lesbaren, und das Lesen allein ändert nichts am Speicher", !!geoeffnet && gleich(geoeffnet.vorschlaege, { offen: [offenerBaum], erledigt: [] }) && geoeffnet.objekte.length === 3 && abbild() === vorher, JSON.stringify(geoeffnet && geoeffnet.vorschlaege));
  const sicherheiten = offenMit(...[0, 1, 0.42, 1.2, -0.1, "0.8", undefined, NaN, null].map((sicherheit, i) => ({ ...offenerBaum, id: "s" + i, sicherheit }))).map((v) => v.sicherheit);
  pruefe("Sicherheit: eine Zahl von 0 bis 1 bleibt (auch genau 0 und 1), sonst gilt 0,5", gleich(sicherheiten, [0, 1, 0.42, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]), JSON.stringify(sicherheiten));
  const merkmaleVon = (merkmale) => offenMit({ ...offenerBaum, merkmale })[0].merkmale;
  pruefe("Merkmale: nur bekannte, jedes einmal, in ihrer Reihenfolge; keine Liste heißt keine Merkmale", gleich(merkmaleVon(["am-haus", "laenglich", "rund", 7, "am-haus", null, "nachbar", "Flach"]), ["am-haus", "laenglich", "nachbar"]) && gleich(merkmaleVon("nachbar"), []) && gleich(merkmaleVon(undefined), []) && gleich(merkmaleVon({ 0: "nachbar" }), []), JSON.stringify(merkmaleVon(["am-haus", "laenglich", "rund", 7, "am-haus", null, "nachbar", "Flach"])));
  pruefe("… bekannt sind genau die zehn Kennwörter der Erkennung und – seit Version 6 – die sieben von Rasen und Wege (VORSCHLAG_MERKMALE) – sie alle bleiben", gleich(g.VORSCHLAG_MERKMALE, ["nachbar", "an-grenze", "am-haus", "laenglich", "flach", "eckig", "innen", "grenze", "aussen", "anbau", "winterbild", "ohne-infrarot", "gemischt", "schatten", "kies", "unter-baum", "geteilt"]) && gleich(merkmaleVon(g.VORSCHLAG_MERKMALE), g.VORSCHLAG_MERKMALE));
  const [mitNamenUndKennung] = offenMit({ ...offenerBaum, objekt: { id: "o-7", name: "Apfelbaum", ...offenerBaum.objekt, hoehe: 101, breite: 2, herkunft: { quelle: "hoehenmodell", stand: "29.06.2024", genau: "fein", mehr: 1 } } });
  pruefe("das Objekt eines Vorschlags wird geprüft wie jedes Objekt – ohne Kennung (die bekommt es erst mit „Stimmt“) und ohne Namen", gleich(mitNamenUndKennung.objekt, { typ: "baum", art: "kreis", center: [8.2802, 51.8402], radius: 3.8, herkunft: { quelle: "hoehenmodell" } }), JSON.stringify(mitNamenUndKennung.objekt));
  pruefe("… ein Objekt ohne Kennung bekommt beim Lesen auch keine (sonst ergäbe jedes Lesen eine andere)", !("id" in offenMit(offenerBaum)[0].objekt) && gleich(offenMit(offenerBaum), offenMit(offenerBaum)));
  pruefe("jede Kennung eines Vorschlags nur einmal: ein zweiter mit derselben Kennung fällt weg", kennungen(offenMit(offenerBaum, { ...offeneHecke, id: "v-1" }, offeneGarage)) === "v-1,v-3" && offenMit(offenerBaum, { ...offeneHecke, id: "v-1" })[0].objekt.typ === "baum");
  const viele = offenMit(...Array.from({ length: 250 }, (_, i) => ({ ...offenerBaum, id: "n" + i, rang: i + 1 })));
  pruefe("höchstens 200 offene Vorschläge – die vorderen bleiben (die Liste beginnt mit den sichersten)", viele.length === 200 && viele[0].id === "n0" && viele[199].id === "n199", String(viele.length));
  const erledigte = erledigtMit(
    erledigtBaum,
    { ...erledigtBaum, typ: "mauer" }, { ...erledigtBaum, typ: "constructor" }, { ...erledigtBaum, typ: undefined },
    { ...erledigtBaum, ort: [181, 51.84] }, { ...erledigtBaum, ort: [8.28] }, { ...erledigtBaum, ort: "8.28, 51.84" }, { ...erledigtBaum, ort: undefined },
    { ...erledigtBaum, antwort: "vielleicht" }, { ...erledigtBaum, antwort: "aendern" }, { ...erledigtBaum, antwort: undefined },
    null, "erledigt", 7,
    erledigtHecke,
    { typ: "gartenhaus", ort: [8.2805, 51.8404], antwort: "geaendert", stand: "2024-06-29" },
  );
  pruefe("erledigte Vorschläge brauchen einen bekannten Typ, einen Punkt als Ort und eine der drei Antworten – sonst fallen sie still weg", erledigte.length === 3 && gleich(erledigte[0], erledigtBaum) && gleich(erledigte[1], erledigtHecke) && erledigte[2].antwort === "geaendert", JSON.stringify(erledigte));
  const [ohneStand] = erledigtMit({ ...erledigtBaum, stand: "29.06.2024", ort: [8.2801, 51.8401, 70], mehr: "weg" });
  pruefe("… ein Stand, der kein Datum ist, fällt weg – der Eintrag bleibt (ohne fremde Angaben, der Ort ohne Zusätze)", gleich(ohneStand, { typ: "baum", ort: [8.2801, 51.8401], antwort: "gibt-es-nicht" }), JSON.stringify(ohneStand));
  const lange = erledigtMit(...Array.from({ length: 1100 }, (_, i) => ({ ...erledigtBaum, ort: [8 + i / 10000, 51.84] })));
  pruefe("höchstens 1.000 erledigte Vorschläge – die hinteren bleiben (neue Antworten kommen ans Ende, so bleiben die neuesten)", lange.length === 1000 && lange[0].ort[0] === 8 + 100 / 10000 && lange[999].ort[0] === 8 + 1099 / 10000, String(lange.length));
  const gesamtVon = (gesamt) => g.bereinigeVorschlaege({ ...VORSCHLAEGE, gesamt }).gesamt;
  pruefe("„gesamt“ (wie viele Vorschläge die letzte Suche brachte): eine ganze Zahl von 1 bis 200 bleibt – sonst fällt sie weg, die Vorschläge bleiben", gesamtVon(9) === 9 && gesamtVon(1) === 1 && gesamtVon(200) === 200 && [0, 201, 2.5, "9", null, -1, NaN].every((x) => gesamtVon(x) === undefined && g.bereinigeVorschlaege({ ...VORSCHLAEGE, gesamt: x }).offen.length === 3));
  const mitGesamt = g.ausDateiText(JSON.stringify(v5({ vorschlaege: { ...VORSCHLAEGE, gesamt: 9 } })));
  pruefe("… sie übersteht Datei und Speicher", !!mitGesamt.garten && mitGesamt.garten.vorschlaege.gesamt === 9 && JSON.parse(g.alsDateiText(mitGesamt.garten)).vorschlaege.gesamt === 9);
  const umgestellt = { flurstuecke: [g.alsGespeichertesFlurstueck(flurstueck("A"))], vorschlaege: { ...VORSCHLAEGE, gesamt: 9 } };
  g.setzeFlurstuecke(umgestellt, [flurstueck("B")]);
  pruefe("… auf andere Flurstücke umgestellt, fällt sie mit den offenen Vorschlägen weg (die Antworten bleiben)", umgestellt.vorschlaege.offen.length === 0 && !("gesamt" in umgestellt.vorschlaege) && umgestellt.vorschlaege.erledigt.length === 2, JSON.stringify(umgestellt.vorschlaege));
  pruefe("Stand und Genauigkeit der Suche: nur ein Datum bzw. „fein“ oder „grob“, sonst fallen sie weg; fehlen die Listen, sind sie leer", gleich(g.bereinigeVorschlaege({ stand: "2024-6-29", genau: "mittel" }), { offen: [], erledigt: [] }) && gleich(g.bereinigeVorschlaege({ stand: "2024-06-29", genau: "grob", offen: "x", erledigt: { 0: erledigtBaum } }), { stand: "2024-06-29", genau: "grob", offen: [], erledigt: [] }) && gleich(g.bereinigeVorschlaege({}), { offen: [], erledigt: [] }) && g.bereinigeVorschlaege(undefined) === null && g.bereinigeVorschlaege([]) === null);
  const roh = JSON.stringify(v5({ vorschlaege: { ...VORSCHLAEGE, offen: [offenerBaum, ...kaputte], erledigt: [erledigtBaum, { ...erledigtBaum, stand: "gestern" }] } }));
  const daten = JSON.parse(roh);
  g.bereinigeGarten(daten);
  pruefe("das Prüfen ändert die übergebenen Daten nicht", JSON.stringify(daten) === roh);

  // --- Vorschläge so, wie vorschlaege.js sie liefert (Bauplan 4.4): mit
  // ihrem Ort – und vielleicht ohne eigene Quelle (dann steht sie nur in der
  // Herkunft des Objekts)
  const ort44 = [8.2806, 51.8406];
  const nach44 = { id: "v-4", rang: 4, sicherheit: 0.66, merkmale: ["laenglich"], ort: ort44, objekt: { typ: "baum", art: "kreis", center: ort44, radius: 2.5, hoehe: 6.5, herkunft: HM } };
  const erwartet44 = { ...nach44, quelle: "hoehenmodell" };
  const garten44 = g.bereinigeGarten(v5({ id: "g-44", vorschlaege: { stand: "2024-06-29", genau: "fein", offen: [nach44], erledigt: [] } }));
  g.speichereGarten(garten44);
  const neuGeladen44 = g.ladeGarten("g-44");
  const ausDatei44 = g.ausDateiText(g.alsDateiText(garten44)).garten;
  pruefe("ein Vorschlag, wie der Bauplan (4.4) ihn beschreibt – mit Ort, ohne eigene Quelle –, übersteht Speichern und Neuladen und das Laden aus einer Datei: Er bleibt samt Ort, als Quelle gilt die Herkunft seines Objekts", gleich(neuGeladen44.vorschlaege.offen, [erwartet44]) && gleich(ausDatei44.vorschlaege.offen, [erwartet44]), JSON.stringify(neuGeladen44.vorschlaege.offen));
  // Nach dem Neuladen „Gibt es nicht“: Der erledigte Eintrag nimmt den Ort
  // des Vorschlags. (Fehlt der Vorschlag, bleibt der Eintrag leer – dann
  // scheitert die Prüfung, statt dass der Test abbricht.)
  const [v44 = { objekt: {} }] = neuGeladen44.vorschlaege.offen;
  neuGeladen44.vorschlaege = { ...neuGeladen44.vorschlaege, offen: [], erledigt: [{ typ: v44.objekt.typ, ort: v44.ort, antwort: "gibt-es-nicht", stand: "2024-06-29" }] };
  g.speichereGarten(neuGeladen44);
  pruefe("… so beantwortet („Gibt es nicht“), bleibt die Antwort auch über das nächste Neuladen erhalten – Verworfenes kommt nicht wieder", gleich(g.ladeGarten("g-44").vorschlaege.erledigt, [{ typ: "baum", ort: ort44, antwort: "gibt-es-nicht", stand: "2024-06-29" }]), JSON.stringify(g.ladeGarten("g-44").vorschlaege.erledigt));
  const quelleVon = (vorschlag) => (offenMit(vorschlag)[0] || {}).quelle;
  pruefe("Quelle: eine bekannte am Vorschlag bleibt; fehlt sie oder ist sie unbekannt, gilt die Herkunft seines Objekts (Höhenmodell bzw. Kataster); fehlt auch die, fällt der Vorschlag still weg", quelleVon(offenerBaum) === "hoehenmodell" && quelleVon(offeneGarage) === "kataster" && quelleVon({ ...offenerBaum, quelle: "nachbar" }) === "hoehenmodell" && quelleVon({ ...offeneGarage, quelle: undefined }) === "kataster" && offenMit({ ...offenerBaum, quelle: undefined, objekt: ohneHerkunft(offenerBaum.objekt) }).length === 0);
  const mitOrt = (ort) => offenMit({ ...offenerBaum, ort })[0];
  pruefe("Ort: ein Punkt [Länge, Breite] bleibt (ohne Zusätze); alles andere fällt weg – der Vorschlag bleibt", gleich((mitOrt([8.2802, 51.8402, 70]) || {}).ort, [8.2802, 51.8402]) && [[181, 51.84], [8.28, 95], [8.28], "8.2802, 51.8402", { lng: 8.28, lat: 51.84 }, [451000, 5744000], null, undefined].every((ort) => { const v = mitOrt(ort); return !!v && v.id === "v-1" && !("ort" in v); }));
  const [mitSeite = {}] = offenMit({ ...offeneHecke, seite: "grenze", begruendung: "Hecke an der Grenze", lauf: 2 });
  pruefe("… mehr merkt sich ein Vorschlag nicht: Kennung, Rang, Quelle, Sicherheit, Merkmale, Objekt und Ort – was sonst an ihm hängt (etwa „seite“ einer Hecke, dafür gibt es das Merkmal), fehlt nach dem Lesen", gleich(Object.keys(mitSeite).sort(), ["id", "merkmale", "objekt", "quelle", "rang", "sicherheit"]) && gleich(Object.keys(offenMit(offenerBaum)[0] || {}).sort(), ["id", "merkmale", "objekt", "ort", "quelle", "rang", "sicherheit"]) && gleich(mitSeite.merkmale, ["grenze"]), JSON.stringify(Object.keys(mitSeite)));

  // --- Umstellen auf andere Flurstücke (setzeFlurstuecke, aufgerufen von main.js)
  const umzug = g.bereinigeGarten(v5({ id: "g-umzug" }));
  g.setzeFlurstuecke(umzug, [{ id: "A", info: "Flur 26", lage: "Mozartstraße 3", amtlicheFlaeche: 200, ring25832: ring, ringLngLat: ringLL }]);
  pruefe("dieselben Flurstücke neu gesetzt (Umriss und Angaben frisch vom Kataster, wie beim Öffnen): die offenen Vorschläge bleiben", gleich(umzug.vorschlaege, VORSCHLAEGE) && umzug.flurstuecke.length === 1 && umzug.flurstuecke[0].lage === "Mozartstraße 3" && !("ringLngLat" in umzug.flurstuecke[0]));
  g.setzeFlurstuecke(umzug, [flurstueck("A"), flurstueck("B", { ring25832: ring2 })]);
  pruefe("Garten auf andere Flurstücke umgestellt: die offenen Vorschläge fallen weg, die erledigten bleiben (samt Stand und Genauigkeit)", kennungen(umzug.flurstuecke) === "A,B" && gleich(umzug.vorschlaege, { ...VORSCHLAEGE, offen: [] }), JSON.stringify(umzug.vorschlaege));
  pruefe("… so wird er auch gespeichert (die Objekte bleiben)", g.speichereGarten(umzug) === true && gleich(g.ladeGarten("g-umzug").vorschlaege, { ...VORSCHLAEGE, offen: [] }) && g.ladeGarten("g-umzug").objekte.length === 3);
  const umzug2 = g.bereinigeGarten(v5({ flurstuecke: [flurstueck("A"), flurstueck("B")] }));
  g.setzeFlurstuecke(umzug2, [flurstueck("B"), flurstueck("A")]);
  pruefe("… dieselben Flurstücke in anderer Reihenfolge sind kein Umstellen: die offenen Vorschläge bleiben", gleich(umzug2.vorschlaege, VORSCHLAEGE));
  g.setzeFlurstuecke(umzug2, [flurstueck("B")]);
  pruefe("… ein Flurstück weniger ist auch ein Umstellen", gleich(umzug2.vorschlaege.offen, []) && umzug2.vorschlaege.erledigt.length === 2 && kennungen(umzug2.flurstuecke) === "B");
  // Gleich viele Flurstücke, aber eines getauscht – so kommt es zur Rückfrage
  // „Garten auf diese Auswahl umstellen“ (die Auswahl überschneidet sich mit
  // dem Garten nur zum Teil).
  const umzug3 = g.bereinigeGarten(v5({ id: "g-umzug3", flurstuecke: [flurstueck("A"), flurstueck("B")] }));
  g.setzeFlurstuecke(umzug3, [flurstueck("A"), flurstueck("C")]);
  pruefe("… gleich viele, aber andere Flurstücke (A und B → A und C) sind auch ein Umstellen: die offenen Vorschläge fallen weg, die erledigten bleiben (samt Stand und Genauigkeit)", kennungen(umzug3.flurstuecke) === "A,C" && gleich(umzug3.vorschlaege, { ...VORSCHLAEGE, offen: [] }) && umzug3.objekte.length === 3, JSON.stringify(umzug3.vorschlaege));
  const ohneVorschlaege = g.bereinigeGarten(rohGarten({ version: 5 }));
  g.setzeFlurstuecke(ohneVorschlaege, [flurstueck("B")]);
  pruefe("… ein Garten ohne Vorschläge bekommt beim Umstellen keine", !("vorschlaege" in ohneVorschlaege) && kennungen(ohneVorschlaege.flurstuecke) === "B");

  // --- Der Nachbarbaum (B7): ein eigener Typ seit Format 5 – damals ohne
  // neue Versionsnummer (5 war noch nicht veröffentlicht). Ein Kreis wie der
  // Baum.
  const nachbarbaumHM = { id: "nb", typ: "nachbarbaum", art: "kreis", center: [8.2803, 51.8403], radius: 4, name: "Walnuss", hoehe: 14, herkunft: HM };
  const offenerNachbarbaum = { id: "v-5", rang: 5, quelle: "hoehenmodell", sicherheit: 0.8, merkmale: ["nachbar"], objekt: { typ: "nachbarbaum", art: "kreis", center: [8.2807, 51.8407], radius: 3.5, hoehe: 12.5, herkunft: HM }, ort: [8.2807, 51.8407] };
  const erledigtNachbarbaum = { typ: "nachbarbaum", ort: [8.2808, 51.8408], antwort: "gibt-es-nicht", stand: "2024-06-29" };
  const VORSCHLAEGE_NB = { stand: "2024-06-29", genau: "fein", offen: [offenerNachbarbaum, offeneHecke], erledigt: [erledigtNachbarbaum, erledigtBaum] };
  const nb5 = g.bereinigeGarten(rohGarten({ version: 5, id: "g-nb", name: "Mit Nachbarbaum", objekte: [nachbarbaumHM, baumHM], vorschlaege: VORSCHLAEGE_NB }));
  pruefe("Nachbarbaum (seit Format 5): ein Objekt vom Typ „nachbarbaum“ wird gelesen, wie es ist – Kreis, Name, Höhe, Herkunft; ebenso ein offener Vorschlag und eine erledigte Antwort mit diesem Typ", !!nb5 && nb5.version === g.FORMAT_VERSION && gleich(nb5.objekte, [nachbarbaumHM, baumHM]) && gleich(nb5.vorschlaege, VORSCHLAEGE_NB) && nb5.verworfen === 0, JSON.stringify(nb5 && { objekte: nb5.objekte, vorschlaege: nb5.vorschlaege }));
  const textNb = g.alsDateiText(nb5);
  const zurueckNb = g.ausDateiText(textNb);
  pruefe("… als Datei gesichert und wieder geladen: derselbe Garten, Zeichen für Zeichen (der Typ „nachbarbaum“ steht in der Datei)", !zurueckNb.fehler && gleich(zurueckNb.garten, nb5) && g.alsDateiText(zurueckNb.garten) === textNb && JSON.parse(textNb).objekte[0].typ === "nachbarbaum" && JSON.parse(textNb).version === 6);
  pruefe("… im Speicher: gespeichert und wieder gelesen derselbe – auch in der Liste „Meine Gärten“", g.speichereGarten(nb5) === true && gleich(g.ladeGarten("g-nb"), nb5) && gleich(g.alleGaerten().find((x) => x.id === "g-nb").objekte[0], nachbarbaumHM));
  const nbUmzug = g.ladeGarten("g-nb");
  g.setzeFlurstuecke(nbUmzug, [flurstueck("A"), flurstueck("C")]);
  pruefe("… auf andere Flurstücke umgestellt: Der Nachbarbaum bleibt im Plan, die erledigte Antwort mit seinem Typ bleibt – nur die offenen Vorschläge fallen weg (wie bei jedem Typ); so wird er auch gespeichert", gleich(nbUmzug.objekte, [nachbarbaumHM, baumHM]) && gleich(nbUmzug.vorschlaege, { ...VORSCHLAEGE_NB, offen: [] }) && g.speichereGarten(nbUmzug) === true && gleich(g.ladeGarten("g-nb").objekte[0], nachbarbaumHM) && gleich(g.ladeGarten("g-nb").vorschlaege.erledigt, [erledigtNachbarbaum, erledigtBaum]) && kennungen(g.ladeGarten("g-nb").flurstuecke) === "A,C", JSON.stringify(nbUmzug.vorschlaege));
  pruefe("… eine erledigte Antwort braucht einen bekannten Typ: „nachbarbaum“ ist einer (ohne ihn fiele sie weg), „Nachbarbaum“ (anders geschrieben) nicht", gleich(erledigtMit(erledigtNachbarbaum), [erledigtNachbarbaum]) && erledigtMit({ ...erledigtNachbarbaum, typ: "Nachbarbaum" }).length === 0);
  pruefe("… ein Nachbarbaum, der kein Kreis ist (ohne Radius) oder außerhalb des Gradnetzes liegt, fällt weg und wird gezählt – wie jeder Baum", faelltWeg({ ...nachbarbaumHM, radius: undefined }) && faelltWeg({ ...nachbarbaumHM, center: [8.28, 95] }) && bleibt({ ...nachbarbaumHM, name: undefined, hoehe: undefined, herkunft: undefined }));
}

// -------------------------------------------------------------------------
// Version 6 (Fahrplan-Schritt 4): Vorschläge für Rasen und Wege aus dem
// Luftbild (flaechenvorschlaege) – so, wie flaechenvorschlaege.js sie
// liefert –, ihre Merkmale, Objekte aus dem Luftbild, das Umstellen auf
// andere Flurstücke; und eine Fassung, die nur Version 5 kennt, lehnt einen
// Garten der Version 6 ab.
// -------------------------------------------------------------------------
{
  speicher.clear();
  const FV = await import(new URL("../src/flaechenvorschlaege.js", import.meta.url).href);
  const FLUG = "2026-03-05"; // Flugdatum eines Winterbilds (März)
  const SOMMER = "2025-06-18"; // … und eines Sommerbilds
  // Ein Punkt dx Meter östlich und dy Meter nördlich von (8,28° | 51,84°) –
  // dort liegt auch das Flurstück dieses Tests – und ein Rechteck daraus.
  const LL = (dx, dy) => [8.28 + dx / 68900, 51.84 + dy / 111200];
  const rechteck = (x0, y0, x1, y1) => [LL(x0, y0), LL(x1, y0), LL(x1, y1), LL(x0, y1), LL(x0, y0)];
  // Ein Kandidat, wie ausFlaechen ihn liefert (Quelle „luftbild“, Herkunft
  // mit dem Flugdatum – ohne Flugdatum ohne „stand“)
  const kandidat = (typ, x0, y0, x1, y1, { merkmale = [], sicherheit = 0.8, stand = FLUG } = {}) => ({
    quelle: "luftbild",
    sicherheit,
    merkmale,
    objekt: { typ, art: "flaeche", coords: rechteck(x0, y0, x1, y1), herkunft: stand ? { quelle: "luftbild", stand } : { quelle: "luftbild" } },
  });
  // Acht Vorschläge: ein sicherer Sommer-Rasen (Runde 1), drei Rasen, die
  // einzeln zu prüfen sind (Winterbild, ohne Infrarot, zwei Flüge), dazu
  // Terrasse, Weg, Stellplatz und Pool – zusammen tragen sie alle sieben
  // Merkmale von Teil B und „am-haus“ und „an-grenze“ aus Teil A.
  const offenB = FV.ordne([
    kandidat("rasen", 0, 0, 12, 10, { sicherheit: 0.9, stand: SOMMER }),
    kandidat("rasen", 14, 0, 24, 8, { merkmale: ["winterbild", "geteilt"], sicherheit: 0.55 }),
    kandidat("rasen", 26, 0, 32, 6, { merkmale: ["ohne-infrarot", "schatten", "unter-baum"], sicherheit: 0.5 }),
    kandidat("rasen", 34, 0, 40, 6, { merkmale: ["gemischt"], sicherheit: 0.45 }),
    kandidat("terrasse", 0, 12, 6, 16, { merkmale: ["am-haus", "kies"] }),
    kandidat("weg", 8, 12, 9, 22, { merkmale: ["kies", "geteilt"] }),
    kandidat("stellplatz", 12, 12, 17, 18, { merkmale: ["an-grenze"] }),
    kandidat("pool", 20, 12, 24, 16, { merkmale: ["ohne-infrarot"] }),
  ], { objekte: [], erledigt: [] });
  // (ordne nummeriert neu: Runde 1 zuerst, dann nach Sicherheit und Fläche –
  // darum sucht der Test jeden Vorschlag nach Typ und Merkmal.)
  const nach = (liste, typ, merkmal) => liste.find((v) => v.objekt.typ === typ && (!merkmal || v.merkmale.includes(merkmal)));
  // Zwei Antworten (erledigt): ein verworfener Pool mit Flugdatum und ein
  // übernommener Rasen ohne (dann ohne Stand – nie das Datum der Höhen)
  const beantwortet = FV.ordne([kandidat("pool", 50, 0, 54, 4), kandidat("rasen", 56, 0, 66, 8, { stand: null })], { objekte: [], erledigt: [] });
  const poolWeg = nach(beantwortet, "pool"), rasenOhneFlug = nach(beantwortet, "rasen");
  let zustand = { ...FV.neuerZustand(FLUG), gesamt: offenB.length, offen: [...offenB, ...beantwortet] };
  zustand = FV.erledige(zustand, poolWeg.id, "gibt-es-nicht");
  zustand = FV.erledige(zustand, rasenOhneFlug.id, "stimmt");
  const FLAECHEN = zustand;
  // Teil A daneben (Bäume, Hecken, Gartenhäuser aus dem Höhenmodell)
  const HM = { quelle: "hoehenmodell", stand: "2024-06-29" };
  const VORSCHLAEGE_A = { stand: "2024-06-29", genau: "fein", offen: [{ id: "v-1", rang: 1, quelle: "hoehenmodell", sicherheit: 0.8, merkmale: ["an-grenze"], objekt: { typ: "baum", art: "kreis", center: LL(30, 30), radius: 3, hoehe: 7, herkunft: HM }, ort: LL(30, 30) }], erledigt: [] };
  // Objekte aus dem Luftbild im Plan: ein übernommener Rasen (mit dem
  // Flugdatum) und eine Terrasse aus dem Zauberstab ohne Flugdatum
  const rasenLB = FV.alsObjekt(rasenOhneFlug, "lb-rasen");
  const terrasseLB = { id: "lb-terrasse", typ: "terrasse", art: "flaeche", coords: rechteck(0, 24, 6, 28), herkunft: { quelle: "luftbild" } };
  const sommerRasen = FV.alsObjekt(nach(offenB, "rasen"), "lb-sommer"); // Nummer 1: der sichere Sommer-Rasen
  const v6 = (mehr = {}) => rohGarten({ version: 6, id: "g-v6", name: "Rasenweg 6", objekte: [rasenLB, terrasseLB, sommerRasen], vorschlaege: VORSCHLAEGE_A, flaechenvorschlaege: FLAECHEN, ...mehr });
  const flaechenMit = (...liste) => g.bereinigeFlaechenvorschlaege({ offen: liste }).offen;

  pruefe("Version 6 – Vorschläge für Rasen und Wege (so, wie flaechenvorschlaege.js sie liefert): acht offene, zwei erledigte (mit und ohne Stand), Stand = Flugdatum, „gesamt“", offenB.length === 8 && FLAECHEN.offen.length === 8 && FLAECHEN.erledigt.length === 2 && FLAECHEN.stand === FLUG && FLAECHEN.gesamt === 8 && FLAECHEN.erledigt[0].stand === FLUG && !("stand" in FLAECHEN.erledigt[1]), JSON.stringify({ offen: FLAECHEN.offen.length, erledigt: FLAECHEN.erledigt }));
  const garten6 = g.bereinigeGarten(v6());
  pruefe("… ein Garten mit ihnen wird genau so gelesen, wie er gespeichert ist: Kennung, Nummer, Quelle „luftbild“, Sicherheit, Merkmale, Ort und Objekt samt Flugdatum – und die Vorschläge aus dem Höhenmodell daneben unverändert", !!garten6 && gleich(garten6.flaechenvorschlaege, FLAECHEN) && gleich(garten6.vorschlaege, VORSCHLAEGE_A) && garten6.verworfen === 0 && garten6.version === 6, JSON.stringify(garten6 && garten6.flaechenvorschlaege).slice(0, 300));
  const text6 = g.alsDateiText(garten6);
  const zurueck6 = g.ausDateiText(text6);
  pruefe("… als Datei gesichert und wieder geladen bleibt alles – Zeichen für Zeichen; in der Datei steht das Feld „flaechenvorschlaege“ und Version 6", !zurueck6.fehler && gleich(zurueck6.garten, garten6) && g.alsDateiText(zurueck6.garten) === text6 && gleich(JSON.parse(text6).flaechenvorschlaege, FLAECHEN) && JSON.parse(text6).version === 6);
  pruefe("… ebenso im Speicher: gespeichert und wieder gelesen ist er derselbe – auch in der Liste „Meine Gärten“", g.speichereGarten(garten6) === true && gleich(g.ladeGarten("g-v6"), garten6) && gleich(JSON.parse(speicher.get(GARTEN + "g-v6")).flaechenvorschlaege, FLAECHEN) && gleich(g.alleGaerten().find((x) => x.id === "g-v6").flaechenvorschlaege, FLAECHEN));

  // --- Die Merkmale von Teil B (bis Version 5 fielen sie beim Lesen weg)
  const alleMerkmaleB = [...new Set([...FV.MERKMALE_B, ...Object.values(FV.MERKMALE_JE_TYP).flat()])];
  pruefe("Merkmale: gaerten.js kennt alle Merkmale von Rasen und Wege (MERKMALE_B und alle aus MERKMALE_JE_TYP, auch „am-haus“ und „an-grenze“)", alleMerkmaleB.every((m) => g.VORSCHLAG_MERKMALE.includes(m)) && FV.MERKMALE_B.length === 7, alleMerkmaleB.filter((m) => !g.VORSCHLAG_MERKMALE.includes(m)).join(", "));
  const gelesenB = garten6.flaechenvorschlaege.offen;
  pruefe("… nach dem Lesen trägt jeder Vorschlag noch genau seine Merkmale – alle sieben von Teil B kommen darin vor", gelesenB.every((v, i) => gleich(v.merkmale, offenB[i].merkmale)) && FV.MERKMALE_B.every((m) => gelesenB.some((v) => v.merkmale.includes(m))), JSON.stringify(gelesenB.map((v) => v.merkmale)));
  const winterRasen = nach(gelesenB, "rasen", "winterbild");
  pruefe("… darum lautet jede Begründung nach dem Lesen genau wie vorher (etwa beim Rasen aus dem Winterbild)", gelesenB.every((v, i) => FV.begruendung(v) === FV.begruendung(offenB[i])) && !!winterRasen && /Winterbild|Sommer/.test(FV.begruendung(winterRasen)), winterRasen && FV.begruendung(winterRasen));
  pruefe("… und die Runden bleiben: Runde 1 nur der sichere Sommer-Rasen, alles andere einzeln (Runde 2)", gleich(gelesenB.map((v) => FV.runde(v)), offenB.map((v) => FV.runde(v))) && gleich(gelesenB.map((v) => FV.runde(v)), [1, 2, 2, 2, 2, 2, 2, 2]) && gleich(FV.ladung(gelesenB), FV.ladung(offenB)), JSON.stringify(gelesenB.map((v) => FV.runde(v))));

  // --- Fehlt das Feld, bleibt es weg; die beiden Felder sind unabhängig
  const nurA = g.bereinigeGarten(v6({ id: "g-nur-a", flaechenvorschlaege: undefined }));
  const nurB = g.bereinigeGarten(v6({ id: "g-nur-b", vorschlaege: undefined }));
  pruefe("fehlen die Vorschläge für Rasen und Wege, bleibt das Feld weg – beim Lesen, in der Datei und im Speicher; die Vorschläge aus dem Höhenmodell sind davon unberührt (und umgekehrt)", !("flaechenvorschlaege" in nurA) && gleich(nurA.vorschlaege, VORSCHLAEGE_A) && !g.alsDateiText(nurA).includes("flaechenvorschlaege") && g.speichereGarten(nurA) === true && !speicher.get(GARTEN + "g-nur-a").includes("flaechenvorschlaege") && !("vorschlaege" in nurB) && gleich(nurB.flaechenvorschlaege, FLAECHEN) && !g.alsDateiText(nurB).includes('"vorschlaege"'));
  pruefe("… auch ein neuer Garten hat keins, und „nichts“ am Garten (null, undefined) wird nicht geschrieben", !("flaechenvorschlaege" in g.neuerGarten([flurstueck("B")], "x")) && !g.alsDateiText({ ...nurA, flaechenvorschlaege: null }).includes("flaechenvorschlaege") && !g.alsDateiText({ ...nurA, flaechenvorschlaege: undefined }).includes("flaechenvorschlaege"));
  pruefe("Gärten bis Version 5 haben das Feld nicht – auch wenn eines darin stünde, wird es gelesen (Version 5 wird ja als 6 gespeichert)", !("flaechenvorschlaege" in g.bereinigeGarten(rohGarten({ version: 5 }))) && gleich(g.bereinigeGarten(rohGarten({ version: 5, flaechenvorschlaege: FLAECHEN })).flaechenvorschlaege, FLAECHEN));

  // --- Strenger als bei Teil A: nur Flächen aus dem Luftbild in den fünf
  // Typen von Teil B. Andere könnte die Prüfung von Teil B nicht zeigen.
  const rasenV = nach(offenB, "rasen"), terrasseV = nach(offenB, "terrasse"), wegV = nach(offenB, "weg");
  const baumHM = { ...VORSCHLAEGE_A.offen[0], id: "f-baum" };
  const beetLB = { ...terrasseV, id: "f-beet", objekt: { ...terrasseV.objekt, typ: "beet" } };
  const hausKat = { ...terrasseV, id: "f-haus", quelle: "kataster", objekt: { ...terrasseV.objekt, typ: "haus", herkunft: { quelle: "kataster" } } };
  const rasenAusHM = { ...rasenV, id: "f-hm", quelle: "hoehenmodell" };
  const vielteilig = { ...rasenV, id: "f-multi", objekt: { typ: "rasen", art: "flaeche", multi: [[rechteck(0, 0, 4, 4)]], herkunft: { quelle: "luftbild" } } };
  pruefe("ein offener Vorschlag, der keine Fläche aus dem Luftbild in einem der Typen Rasen, Terrasse, Weg, Stellplatz, Pool ist (ein Baum aus dem Höhenmodell, ein Beet, ein Haus aus dem Kataster, eine Quelle „hoehenmodell“, ein Rasen als „multi“), fällt still weg – die übrigen bleiben in ihrer Reihenfolge", kennungen(flaechenMit(rasenV, baumHM, beetLB, hausKat, rasenAusHM, vielteilig, wegV)) === `${rasenV.id},${wegV.id}`, kennungen(flaechenMit(rasenV, baumHM, beetLB, hausKat, rasenAusHM, vielteilig, wegV)));
  pruefe("… jeder der fünf Typen von Teil B bleibt (TYPEN_B in flaechenvorschlaege.js)", gleich(flaechenMit(...offenB).map((v) => v.objekt.typ), offenB.map((v) => v.objekt.typ)) && FV.TYPEN_B.every((typ) => offenB.some((v) => v.objekt.typ === typ)));
  const ohneQuelle = { ...wegV, quelle: undefined };
  pruefe("… fehlt die Quelle am Vorschlag, gilt die Herkunft seines Objekts (Luftbild) – er bleibt, mit Quelle „luftbild“", flaechenMit(ohneQuelle).length === 1 && flaechenMit(ohneQuelle)[0].quelle === "luftbild");
  const mitKaputtenB = g.ausDateiText(JSON.stringify(v6({ flaechenvorschlaege: { ...FLAECHEN, offen: [rasenV, null, "x", { ...wegV, id: "" }, { ...wegV, id: "r0", rang: 0 }, beetLB, wegV], erledigt: [...FLAECHEN.erledigt, { typ: "mauer", ort: LL(1, 1), antwort: "stimmt" }, null] } })));
  pruefe("unlesbare Vorschläge für Rasen und Wege fallen still weg (aus Datei und Speicher) – der Garten bleibt, „verworfen“ zählt nur Objekte, die Vorschläge aus dem Höhenmodell bleiben", !!mitKaputtenB.garten && kennungen(mitKaputtenB.garten.flaechenvorschlaege.offen) === `${rasenV.id},${wegV.id}` && gleich(mitKaputtenB.garten.flaechenvorschlaege.erledigt, FLAECHEN.erledigt) && mitKaputtenB.garten.verworfen === 0 && gleich(mitKaputtenB.garten.vorschlaege, VORSCHLAEGE_A), JSON.stringify(mitKaputtenB.fehler || kennungen(mitKaputtenB.garten.flaechenvorschlaege.offen)));
  pruefe("… ein Feld, das gar kein Objekt ist (Text, Zahl, Liste, null), fällt still weg", ["kaputt", 7, [rasenV], null].every((flaechenvorschlaege) => { const x = g.bereinigeGarten(v6({ flaechenvorschlaege })); return x && !("flaechenvorschlaege" in x) && x.verworfen === 0; }) && g.bereinigeFlaechenvorschlaege(undefined) === null && gleich(g.bereinigeFlaechenvorschlaege({}), { offen: [], erledigt: [] }));

  // --- Objekte aus dem Luftbild: die Herkunft bleibt (mit dem Flugdatum)
  pruefe("Objekte aus dem Luftbild (Rasen aus einem Vorschlag, Terrasse aus dem Zauberstab ohne Flugdatum) bleiben samt Herkunft – mit Flugdatum als „stand“", gleich(garten6.objekte, [rasenLB, terrasseLB, sommerRasen]) && gleich(sommerRasen.herkunft, { quelle: "luftbild", stand: SOMMER }) && gleich(rasenLB.herkunft, { quelle: "luftbild" }) && gleich(g.pruefeObjekte([sommerRasen]).objekte[0].herkunft, { quelle: "luftbild", stand: SOMMER }));

  // --- Umstellen auf andere Flurstücke (setzeFlurstuecke)
  const umzug = g.bereinigeGarten(v6({ id: "g-umzug6" }));
  g.setzeFlurstuecke(umzug, [{ ...flurstueck("A"), lage: "Rasenweg 6" }]);
  pruefe("dieselben Flurstücke neu gesetzt: die Vorschläge für Rasen und Wege bleiben, wie sie sind", gleich(umzug.flaechenvorschlaege, FLAECHEN) && gleich(umzug.vorschlaege, VORSCHLAEGE_A));
  g.setzeFlurstuecke(umzug, [flurstueck("A"), flurstueck("C")]);
  const { gesamt: _ohneGesamt, ...ohneGesamt } = FLAECHEN;
  pruefe("auf andere Flurstücke umgestellt: die offenen Vorschläge für Rasen und Wege fallen weg – samt „gesamt“; die Antworten und das Flugdatum bleiben (ebenso bei den Vorschlägen aus dem Höhenmodell)", gleich(umzug.flaechenvorschlaege, { ...ohneGesamt, offen: [] }) && gleich(umzug.vorschlaege, { ...VORSCHLAEGE_A, offen: [] }) && umzug.objekte.length === 3, JSON.stringify(umzug.flaechenvorschlaege));
  pruefe("… so wird er auch gespeichert", g.speichereGarten(umzug) === true && gleich(g.ladeGarten("g-umzug6").flaechenvorschlaege, { ...ohneGesamt, offen: [] }));
  const ohneB = g.bereinigeGarten(v6({ id: "g-ohne-b", flaechenvorschlaege: undefined }));
  g.setzeFlurstuecke(ohneB, [flurstueck("B")]);
  pruefe("… ein Garten ohne Vorschläge für Rasen und Wege bekommt beim Umstellen keine", !("flaechenvorschlaege" in ohneB) && gleich(ohneB.vorschlaege, { ...VORSCHLAEGE_A, offen: [] }));

  // --- Eine Fassung, die nur Version 5 kennt (so die veröffentlichte bis
  // Fahrplan-Schritt 3), lehnt einen Garten der Version 6 ab – beim Öffnen
  // aus dem Speicher und aus einer Datei – und lässt den Eintrag unberührt:
  // Sie ließe sonst die Vorschläge für Rasen und Wege still fallen.
  // Nachgestellt mit genau diesem Baustein, nur mit FORMAT_VERSION 5 (Lesen
  // und Ablehnen sind dort gleich gebaut: „version > FORMAT_VERSION“).
  const bausteinUrl = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL("../src/gaerten.js", import.meta.url);
  const quelltext = fs.readFileSync(bausteinUrl, "utf8");
  const alsFuenf = quelltext
    .replace(/export const FORMAT_VERSION = \d+;/, "export const FORMAT_VERSION = 5;")
    .replace('from "./typen.js"', `from "${new URL("./typen.js", bausteinUrl).href}"`);
  const g5 = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(alsFuenf));
  const eintrag6 = speicher.get(GARTEN + "g-v6");
  lege("g-fuenf", ["A"], 1, { version: 5, objekte: [kreis()] });
  pruefe("eine Fassung mit Version 5 (nachgestellt) liest Gärten der Version 5 – und lehnt den Garten der Version 6 im Speicher ab: nicht geöffnet, nicht in „Meine Gärten“, der Eintrag bleibt Zeichen für Zeichen", g5.FORMAT_VERSION === 5 && !!g5.ladeGarten("g-fuenf") && g5.ladeGarten("g-v6") === null && !g5.alleGaerten().some((x) => x.id === "g-v6") && speicher.get(GARTEN + "g-v6") === eintrag6 && JSON.parse(eintrag6).version === 6);
  pruefe("… und die Datei der Version 6 mit Meldung („neueren Version“)", /neueren Version/.test(g5.ausDateiText(text6).fehler || "") && !g5.ausDateiText(text6).garten);
}

// -------------------------------------------------------------------------
// Was der Baustein nach außen anbietet
// -------------------------------------------------------------------------
pruefe("findeGartenFuer gibt es nicht mehr (ersetzt durch sucheGaertenFuer)", !("findeGartenFuer" in g) && typeof g.sucheGaertenFuer === "function");
const erwartet = ["alleGaerten", "alsDateiText", "alsGespeichertesFlurstueck", "ausDateiText", "bereinigeFlaechenvorschlaege", "bereinigeGarten", "bereinigeVorschlaege", "dateiName", "flaecheVon", "freierName", "ladeGarten", "loescheGarten", "neuerGarten", "pruefeObjekte", "setzeFlurstuecke", "speichereGarten", "sucheGaertenFuer", "uebernehmeAltePlaene"];
pruefe("alle Funktionen, die die Oberfläche braucht, sind vorhanden", erwartet.every((name) => typeof g[name] === "function") && g.FORMAT_NAME === "gruenriss-garten" && g.FORMAT_VERSION === 6 && Array.isArray(g.VORSCHLAG_MERKMALE), erwartet.filter((name) => typeof g[name] !== "function").join(", "));

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
