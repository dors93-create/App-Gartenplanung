// =========================================================================
// Test des Bausteins src/plandaten.js – ohne Browser            [ENTWURF]
// -------------------------------------------------------------------------
// Geprüft: Aus einem gespeicherten Garten (Format 5) wird das Blatt der
// Planansicht – in Metern auf dem Grundstück, mit denselben Zahlen wie im
// Editor (Etiketten, Flächenbilanz). Der Garten bleibt dabei unverändert.
// Dazu: Rest-Rasen (mit Löchern), der noch offene Rest, über Kreuz
// gezeichnete Flächen, Gärten von früher, ein Garten ohne Umriss, Vorschläge
// (nur gezählt), ein Objekt weit weg, der Nachbarbaum (Schritt 2), das
// Antippen – und wie lange ein großer Garten braucht.
// Aufruf: node tests/plandaten.test.mjs
// =========================================================================
import proj4 from "proj4";

const pd = await import(new URL("../src/plandaten.js", import.meta.url).href);
const messen = await import(new URL("../src/messen.js", import.meta.url).href);
const bilanz = await import(new URL("../src/bilanz.js", import.meta.url).href);
let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const etwa = (a, soll, spiel = 0.01) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const z = (w, s = 3) => (Number.isFinite(w) ? w.toFixed(s) : String(w));

// -------------------------------------------------------------------------
// Ein erfundener Garten wie im Browser-Test „zeichnen“: 40 m × 30 m im
// Messnetz des Katasters (UTM32), bei Rheda-Wiedenbrück.
// -------------------------------------------------------------------------
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const OST0 = 451000, NORD0 = 5744500;
const grad = ([x, y]) => proj4("EPSG:25832", "EPSG:4326", [OST0 + x, NORD0 + y]);
const ring = (...ecken) => [...ecken.map(grad), grad(ecken[0])];
const rechteck = (x, y, b, h) => ring([x, y], [x + b, y], [x + b, y + h], [x, y + h]);
const FLURSTUECK = { id: "TEST-0001", info: "Flurstück 1", lage: "Probeweg 1", amtlicheFlaeche: 1203, ring25832: [[OST0, NORD0], [OST0 + 40, NORD0], [OST0 + 40, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0]] };
const objekt = (id, typ, art, mehr) => ({ id, typ, art, ...mehr });
const OBJEKTE = [
  objekt("haus", "haus", "flaeche", { coords: rechteck(5, 10, 10, 12), herkunft: { quelle: "kataster", stand: "2024-10-15", kennung: "DENWTEST0000HAUS", art: "Wohngebäude" } }),
  objekt("terrasse", "terrasse", "flaeche", { coords: rechteck(15, 10, 6, 4), name: "Terrasse Süd" }),
  objekt("beet", "beet", "flaeche", { coords: rechteck(25, 2, 10, 3), name: "Kräuterbeet" }),
  objekt("baum", "baum", "kreis", { center: grad([30, 20]), radius: 3, hoehe: 8 }),
  // Ein Nachbarbaum (Schritt 2): Stamm 2 m jenseits der Ostgrenze, Krone ragt herein.
  objekt("nachbar", "nachbarbaum", "kreis", { center: grad([42, 25]), radius: 4, herkunft: { quelle: "hoehenmodell", stand: "2024-06-29" } }),
  objekt("hecke", "hecke", "linie", { coords: [grad([0, 0.4]), grad([40, 0.4])], breite: 0.8, hoehe: 1.6 }),
  objekt("zaun", "zaun", "linie", { coords: [grad([39.9, 0]), grad([39.9, 30])] }),
  // Weit weg (5 km): bleibt vom Blatt fern, wird aber gezählt.
  objekt("fern", "baum", "kreis", { center: grad([5000, 0]), radius: 2 }),
  // Ganz weit weg (89° West, aus einer von Hand bearbeiteten Datei): ebenso.
  objekt("welt", "beet", "flaeche", { coords: [[-89, 0], [-88.9999, 0], [-88.9999, 0.0001], [-89, 0]] }),
];
const garten = (objekte = OBJEKTE, mehr = {}) => ({ format: "gruenriss-garten", version: 5, id: "g-probe", name: "Probegarten", geaendert: 1765000000000, flurstuecke: [JSON.parse(JSON.stringify(FLURSTUECK))], objekte: JSON.parse(JSON.stringify(objekte)), verworfen: 0, ...mehr });

// Fläche einer Form in Metern (Gaußsche Trapezformel, Löcher abgezogen).
const ringQm = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const formQm = (form) => form.reduce((s, vieleck) => s + ringQm(vieleck[0]) - vieleck.slice(1).reduce((t, loch) => t + ringQm(loch), 0), 0);

// -------------------------------------------------------------------------
// Grundstück, Zahlen, unverändert
// -------------------------------------------------------------------------
const g = garten();
const vorher = JSON.stringify(g);
const plan = pd.planAusGarten(g);
pruefe("Der Garten bleibt unverändert (nichts wird umgestellt oder gespeichert)", JSON.stringify(g) === vorher);
pruefe("Grundstücksfläche wie in der Flächenbilanz: 1.200 m², amtlich 1.203 m² (weicht ab, steht dabei)", plan.flaeche === 1200 && plan.amtlich === 1203, `${plan.flaeche} / ${plan.amtlich}`);
const sw = plan.grundstueck[0][0].reduce((m, q) => (q[0] + q[1] < m[0] + m[1] ? q : m));
pruefe("Grundstück in Metern: ein Vieleck, 1.200 m², Südwest-Ecke 1 m vom Rand des Rahmens (Ursprung = Rahmen minus Rand)", plan.grundstueck.length === 1 && etwa(formQm(plan.grundstueck), 1200, 0.01) && etwa(sw[0], pd.RAND_M, 1e-6) && etwa(sw[1], pd.RAND_M, 1e-6), `${z(formQm(plan.grundstueck))} m², SW ${sw.map((v) => z(v)).join("/")}`);
pruefe("Rahmen: reicht bis zur Krone des Nachbarbaums (x bis 46 m + Rand), nicht bis zum Baum 5 km weiter", etwa(plan.rahmen.x2, 46 + 2 * pd.RAND_M, 0.01) && plan.rahmen.x2 < 100, JSON.stringify(plan.rahmen, (k, v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v)));
pruefe("Objekte weit weg (5 km; 89° West) kommen nicht aufs Blatt, werden aber gezählt („ausserhalb“: 2) – keine kaputten Zahlen im Rahmen", plan.ausserhalb === 2 && !plan.objekte.some((o) => o.id === "fern" || o.id === "welt") && Object.values(plan.rahmen).every(Number.isFinite), String(plan.ausserhalb));

const nach = (id) => plan.objekte.find((o) => o.id === id);
const haus = nach("haus");
pruefe("Haus: Fläche in Metern 120 m² – genau die Zahl des Editors (objektFlaeche)", etwa(formQm(haus.form), 120, 0.01) && etwa(haus.flaeche, messen.objektFlaeche(OBJEKTE[0]), 1e-9) && etwa(haus.flaeche, 120, 0.01), `${z(formQm(haus.form))} / ${z(haus.flaeche)}`);
pruefe("Haus: Typ-Name, Gruppe „bebaut“ und Herkunft (Kataster, Stand) kommen mit", haus.typName === "Haus" && haus.gruppe === "bebaut" && haus.herkunft.quelle === "kataster" && haus.herkunft.stand === "2024-10-15");
const baum = nach("baum");
pruefe("Baum: Mitte auf den Millimeter an der richtigen Stelle, Durchmesser 6 m, Höhe 8 m", etwa(baum.mitte[0], 30 + pd.RAND_M, 0.001) && etwa(baum.mitte[1], 20 + pd.RAND_M, 0.001) && baum.durchmesser === 6 && baum.hoehe === 8, baum.mitte.map((v) => z(v)).join("/"));
pruefe("Zaun: Länge 30,0 m (wie die Flächenbilanz misst), Hecke: 40 m, Breite 0,8 m, Höhe 1,6 m", etwa(nach("zaun").laenge, 30, 0.001) && etwa(nach("hecke").laenge, 40, 0.001) && nach("hecke").breite === 0.8 && nach("hecke").hoehe === 1.6);
pruefe("Namen kommen mit („Kräuterbeet“, „Terrasse Süd“)", nach("beet").name === "Kräuterbeet" && nach("terrasse").name === "Terrasse Süd");

const nb = nach("nachbar");
pruefe("Nachbarbaum (Typ aus Schritt 2, in typen.js noch unbekannt): Name „Nachbarbaum“, liegt in der Stapelfolge bei den Bäumen", nb && nb.typName === "Nachbarbaum" && nb.rang === baum.rang, nb && `${nb.typName}, Rang ${nb.rang}`);
const reihe = plan.objekte.map((o) => o.typ);
pruefe("Stapelfolge wie auf der Karte: Beet unten, dann Terrasse, Haus, Bäume, zuletzt Hecke und Zaun", reihe.indexOf("beet") < reihe.indexOf("terrasse") && reihe.indexOf("terrasse") < reihe.indexOf("haus") && reihe.indexOf("haus") < reihe.indexOf("baum") && reihe.indexOf("baum") < reihe.indexOf("hecke") && reihe.indexOf("nachbarbaum") < reihe.indexOf("zaun"), reihe.join(", "));
pruefe("Bäume getrennt gezählt: 1 eigener, 1 beim Nachbarn", plan.baeume === 1 && plan.nachbarbaeume === 1, `${plan.baeume} / ${plan.nachbarbaeume}`);

// -------------------------------------------------------------------------
// Der noch offene Rest – und der Rest-Rasen
// -------------------------------------------------------------------------
const flaechenQm = 120 + 24 + 30; // Haus, Terrasse, Beet
pruefe("Noch offen: Grundstück minus alle Flächen (1.200 − 174 = 1.026 m²) – als Form und als Zahl der Flächenbilanz", etwa(formQm(plan.offen), 1200 - flaechenQm, 0.05) && plan.offenQm === 1026, `${z(formQm(plan.offen), 2)} m², Bilanz ${plan.offenQm} m²`);
const grundstueckGrad = [[FLURSTUECK.ring25832.map((p) => messen.nachLngLat(p))]];
const mitRest = [...OBJEKTE.slice(0, 7), { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: bilanz.freieFlaeche(grundstueckGrad, OBJEKTE) }];
const planRest = pd.planAusGarten(garten(mitRest));
const rest = planRest.objekte.find((o) => o.rest);
pruefe("Mit Rest-Rasen: nichts mehr offen; der Rest-Rasen liegt ganz unten und hat Löcher (Haus, Terrasse, Beet)", planRest.offen.length === 0 && planRest.offenQm === 0 && rest && planRest.objekte[0] === rest && rest.form.some((v) => v.length > 1) && etwa(rest.flaeche, 1026, 0.05), rest && `${rest.form.length} Vieleck(e), Ringe ${rest.form.map((v) => v.length).join("+")}, ${z(rest.flaeche, 2)} m²`);
// Ein Garten von früher: Rasen mit „multi“, aber ohne Kennzeichnung „rest“.
const alt = mitRest.map((o) => (o.id === "rest" ? { id: "alt", typ: "rasen", art: "flaeche", multi: o.multi } : o));
const gAlt = garten(alt, { version: 2 });
const vorherAlt = JSON.stringify(gAlt);
const planAlt = pd.planAusGarten(gAlt);
pruefe("Garten von früher: sein Rasen gilt auf dem Blatt als Rest-Rasen (wie beim Öffnen im Editor) – gespeichert wird nichts", planAlt.objekte.some((o) => o.id === "alt" && o.rest) && JSON.stringify(gAlt) === vorherAlt);
// Ein veralteter Rest-Rasen (das Haus wurde in einem anderen Fenster verschoben):
// Das Blatt zeigt ihn in seiner aktuellen Form – wie der Editor.
const veraltet = mitRest.map((o) => (o.id === "haus" ? { ...o, coords: rechteck(5, 15, 10, 12) } : o));
const planVeraltet = pd.planAusGarten(garten(veraltet));
pruefe("Rest-Rasen auf aktuellem Stand gerechnet (das Haus liegt jetzt woanders – der Rasen spart es dort aus)", etwa(planVeraltet.objekte.find((o) => o.rest).flaeche, 1026, 0.05));

// -------------------------------------------------------------------------
// Sonderfälle
// -------------------------------------------------------------------------
const kreuz = [objekt("kreuz", "beet", "flaeche", { coords: ring([0, 0], [10, 10], [10, 0], [0, 10]) })];
const planKreuz = pd.planAusGarten(garten(kreuz));
const k = planKreuz.objekte[0];
pruefe("Über Kreuz gezeichnete Fläche: beide Schleifen, zusammen 50 m² (nicht 0) – wie im Editor", k.form.length === 2 && etwa(k.flaeche, 50, 0.01) && etwa(formQm(k.form), 50, 0.01), `${k.form.length} Schleifen, ${z(k.flaeche)} m²`);
const ohneUmriss = garten(OBJEKTE, { flurstuecke: [{ ...FLURSTUECK, ring25832: null }] });
pruefe("Ohne gespeicherten Umriss (übernommener alter Plan): kein Blatt, sondern { fehler: \"kein-umriss\" }", pd.planAusGarten(ohneUmriss).fehler === "kein-umriss");
const mitVorschlaegen = garten(OBJEKTE, { vorschlaege: { stand: "2024-06-29", genau: "fein", offen: [{ id: "v1", rang: 1, sicherheit: 0.8, merkmale: [], objekt: { typ: "baum", art: "kreis", center: grad([10, 5]), radius: 2 } }, { id: "v2", rang: 2, sicherheit: 0.4, merkmale: [], objekt: { typ: "hecke", art: "linie", coords: [grad([0, 29]), grad([20, 29])] } }], erledigt: [] } });
const planV = pd.planAusGarten(mitVorschlaegen);
pruefe("Vorschläge kommen nicht aufs Blatt, sie werden nur gezählt (2 noch zu prüfen)", planV.vorschlaegeOffen === 2 && planV.objekte.length === plan.objekte.length, `${planV.vorschlaegeOffen} offen, ${planV.objekte.length} Objekte`);
const zwei = garten(OBJEKTE.slice(0, 3), { flurstuecke: [{ ...FLURSTUECK, id: "A", ring25832: [[OST0, NORD0], [OST0 + 20, NORD0], [OST0 + 20, NORD0 + 30], [OST0, NORD0 + 30], [OST0, NORD0]] }, { ...FLURSTUECK, id: "B", amtlicheFlaeche: 600, ring25832: [[OST0 + 20, NORD0], [OST0 + 40, NORD0], [OST0 + 40, NORD0 + 30], [OST0 + 20, NORD0 + 30], [OST0 + 20, NORD0]] }] });
const planZwei = pd.planAusGarten(zwei);
pruefe("Zwei Flurstücke: zusammen ein Grundstück (ein Vieleck, 1.200 m²), dazu jedes Flurstück einzeln (für die innere Grenze)", planZwei.grundstueck.length === 1 && etwa(formQm(planZwei.grundstueck), 1200, 0.01) && planZwei.flurstuecke.length === 2, `${planZwei.grundstueck.length} Vieleck(e), ${z(formQm(planZwei.grundstueck))} m²`);

// -------------------------------------------------------------------------
// Antippen (wie im Editor: das kleinste Objekt unter dem Finger)
// -------------------------------------------------------------------------
const B = (x, y) => [x + pd.RAND_M, y + pd.RAND_M]; // Meter auf dem Grundstück -> Meter auf dem Blatt
pruefe("Antippen: der Baum in seiner Krone, das Beet, die Terrasse – nichts auf freier Fläche", pd.objektBei(plan, B(30, 20))?.id === "baum" && pd.objektBei(plan, B(30, 3))?.id === "beet" && pd.objektBei(plan, B(17, 12))?.id === "terrasse" && pd.objektBei(plan, B(20, 27)) === null);
pruefe("Antippen auf dem Rest-Rasen: der Rasen – im Haus (Loch im Rasen) aber das Haus", pd.objektBei(planRest, B(20, 27))?.rest === true && pd.objektBei(planRest, B(8, 15))?.id === "haus");
pruefe("Antippen knapp neben dem Zaun (0,3 m): der Zaun", pd.objektBei(plan, B(39.6, 15))?.id === "zaun");

// -------------------------------------------------------------------------
// Ein großer Garten: wie lange braucht das Blatt? (95 m × 95 m, 300 Objekte –
// so groß, wie das Höhenmodell gerade noch sucht)
// -------------------------------------------------------------------------
const GROSS = { ...FLURSTUECK, ring25832: [[OST0, NORD0], [OST0 + 95, NORD0], [OST0 + 95, NORD0 + 95], [OST0, NORD0 + 95], [OST0, NORD0]] };
const viele = [];
for (let i = 0; i < 100; i++) viele.push(objekt("b" + i, "baum", "kreis", { center: grad([5 + (i % 10) * 9, 5 + Math.floor(i / 10) * 9]), radius: 2.5 }));
for (let i = 0; i < 100; i++) viele.push(objekt("f" + i, i % 3 ? "beet" : "terrasse", "flaeche", { coords: rechteck(1 + (i % 10) * 9.4, 1 + Math.floor(i / 10) * 9.4, 3, 2) }));
for (let i = 0; i < 100; i++) viele.push(objekt("l" + i, i % 2 ? "hecke" : "zaun", "linie", { coords: [grad([1 + (i % 10) * 9.4, 4 + Math.floor(i / 10) * 9.4]), grad([4 + (i % 10) * 9.4, 6 + Math.floor(i / 10) * 9.4]), grad([7 + (i % 10) * 9.4, 4 + Math.floor(i / 10) * 9.4])] }));
const gGross = garten(viele, { flurstuecke: [GROSS] });
gGross.objekte.push({ id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: bilanz.freieFlaeche([[GROSS.ring25832.map((p) => messen.nachLngLat(p))]], gGross.objekte) });
const t0 = performance.now();
const planGross = pd.planAusGarten(gGross);
const dauer = performance.now() - t0;
pruefe("Großer Garten (95 m × 95 m, 301 Objekte, Rest-Rasen mit 100 Löchern): Blatt in unter 1 s gerechnet", dauer < 1000 && planGross.objekte.length === 301, `${Math.round(dauer)} ms`);

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
