// =========================================================================
// Test der Bausteine src/plandaten.js und src/beschriftung.js – ohne Browser
// -------------------------------------------------------------------------
// Geprüft wird, was die Planansicht („Plan ansehen“, Schritt 3) rechnet –
// die Nummern sind die des Bauplans (Abschnitt 6.1):
//   P1  Zahlen wie die Flächenbilanz        P10 Norden oben (Drehung)
//   P2  Garten bleibt unverändert           P11 Antippen wie im Editor
//   P3  Rest-Rasen mit Löchern              P12 Texte der Etiketten
//   P4  über Kreuz gezeichnete Fläche       P13 Beschriftung wie im Editor
//   P5  Gärten von früher                   P14 Steckbrief
//   P6  Garten ohne Umriss                  P15 Legende und ihr Fuß
//   P7  Vorschläge (nur gezählt)            P16 Kopf und Fuß
//   P8  Objekte weit weg                    P17 Rechenzeit
//   P9  Nachbarbaum                         P18 STANDARD
// Dazu: die Vorbereitung für Z6 (jedes Zeichen der Etiketten steht in der
// Tabelle der Schriftbreiten oder ist ein Emoji) und einige Sonderfälle.
// Alle Gärten sind erfunden (tests/daten/plan-beispiele.mjs).
//
// Vorher prüft tests/plan-pakete.mjs, ob rough.js und die Handschrift
// Caveat installiert sind (sie stehen in package.json). Fehlen sie, im
// Projektordner ausführen: npm install
//
// Aufruf: node tests/plandaten.test.mjs
// =========================================================================
import { readFileSync } from "node:fs";
import { stellePlanPaketeSicher } from "./plan-pakete.mjs";

stellePlanPaketeSicher();

// Ein Speicher, der nur mitzählt: Der Plan darf nie etwas speichern.
const speicher = { schreiben: 0 };
globalThis.localStorage = {
  getItem: () => null,
  setItem: () => void speicher.schreiben++,
  removeItem: () => void speicher.schreiben++,
  clear: () => void speicher.schreiben++,
  key: () => null,
  get length() {
    return 0;
  },
};

const quelle = (pfad) => new URL(pfad, import.meta.url).href;
const pd = await import(quelle("../src/plandaten.js"));
const bs = await import(quelle("../src/beschriftung.js"));
const messen = await import(quelle("../src/messen.js"));
const bilanz = await import(quelle("../src/bilanz.js"));
const gaerten = await import(quelle("../src/gaerten.js"));
const typen = await import(quelle("../src/typen.js"));
const schriftmasse = await import(quelle("../src/schriftmasse.js"));
const B = await import(quelle("./daten/plan-beispiele.mjs"));
const { default: proj4 } = await import("proj4");
const { default: polygonClipping } = await import("polygon-clipping");

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const abschnitt = (titel) => console.log("\n--- " + titel + " ---");
const etwa = (a, soll, spiel = 0.01) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const z = (w, s = 3) => (Number.isFinite(w) ? w.toFixed(s) : String(w));
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Fläche einer Form in Metern (Gaußsche Trapezformel, Löcher abgezogen).
const ringQm = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const formQm = (form) => form.reduce((s, v) => s + ringQm(v[0]) - v.slice(1).reduce((t, loch) => t + ringQm(loch), 0), 0);
// Seitenlängen einer Punktfolge (Meter)
const seiten = (punkte) => punkte.slice(1).map((p, i) => Math.hypot(p[0] - punkte[i][0], p[1] - punkte[i][1]));
const objektNach = (plan, id) => plan.objekte.find((o) => o.id === id);

// So rechnet der Editor die Flächenbilanz eines Gartens – unabhängig von
// plandaten.js nachgebaut: das Grundstück aus den Flurstücken mit proj4 wie
// grundstueck.js („ringLngLat“) und vereinigt wie editor.js („parcelGeom“),
// die Objekte wie beim Öffnen (mitEinemRestRasen, dann fuehreNach mit
// mitAktuellemRestRasen), die Bilanz wie bilanzkarte.js (berechneBilanz mit
// der Fläche aus flaecheVon).
function editorGrundstueck(garten) {
  return polygonClipping.union(...garten.flurstuecke.map((f) => [f.ring25832.map(([e, n]) => proj4("EPSG:25832", "EPSG:4326", [e, n]))]));
}
function editorObjekte(garten) {
  return bilanz.mitAktuellemRestRasen(bilanz.mitEinemRestRasen(garten.objekte), editorGrundstueck(garten));
}
function bilanzWieImEditor(garten) {
  return bilanz.berechneBilanz(editorGrundstueck(garten), editorObjekte(garten), gaerten.flaecheVon({ flurstuecke: garten.flurstuecke }));
}
const offenTeil = (b) => b.teile.find((t) => t.id === "offen") || { qm: 0, prozent: 0 };

// Alle Beispielgärten (für die Prüfungen, die jeden Garten betreffen)
const VERGLEICH = B.vergleichsGaerten(); // die 35 Gärten des Bauplans
const WEITERE = [
  ["Probeweg 5 (Beispielgarten)", B.beispielGarten()],
  ["Probeweg 5 mit Emoji-Namen", B.beispielGarten({ emoji: true })],
  ["Probeweg 7 (leer)", B.leererGarten()],
  ["Probeweg 9 (nur Gebäude)", B.nurGebaeudeGarten()],
  ["Hofweg 2 (zwei Flurstücke, Rest-Rasen)", B.hofGarten()],
  ["Probeweg 11 (schmal)", B.schmalerGarten()],
  ["Probeweg 13 (4 Vorschläge)", B.vorschlaegeGarten()],
  ["Lindenweg 7 mit Emoji-Namen", B.lindenwegGarten({ emoji: true })],
  ["Lochweg 1 (301 Objekte)", B.lochGarten()],
  ["riesig (1000 Objekte)", B.riesigerGarten()],
  ["Winkelweg 4 (gedrehtes L-Haus)", B.lHausGarten()],
  ["Kreuzweg 2 (über Kreuz)", B.kreuzGarten()],
  ["Fernweg 1 (1 Objekt weit weg)", B.fernerGarten(1)],
  ["Westrand 1 (Aachen)", B.aachenGarten()],
  ["Ostrand 1 (Höxter)", B.hoexterGarten()],
  ["Tippweg 3", B.antippGarten()],
  ["Etikettweg 1", B.etikettGarten()],
];
const ALLE = [...VERGLEICH, ...WEITERE];
const PLAENE = new Map(ALLE.map(([name, g]) => [name, pd.planAusGarten(g)]));
const planVon = (name) => PLAENE.get(name);

// =========================================================================
abschnitt("P1 Zahlen wie die Flächenbilanz");
// =========================================================================
{
  const abweichungen = (liste) => liste.filter(([name, g]) => {
    const p = planVon(name), b = bilanzWieImEditor(g), t = offenTeil(b);
    return !(p.flaeche === b.gesamt && p.offenQm === t.qm && p.offenProzent === t.prozent);
  }).map(([name]) => name);
  const in35 = abweichungen(VERGLEICH);
  pruefe(`in allen ${VERGLEICH.length} Gärten des Bauplans: Grundstücksfläche, „noch offen“ in m² und % genau wie die Flächenbilanz des Editors`, VERGLEICH.length === 35 && in35.length === 0, in35.join(", "));
  const inWeiteren = abweichungen(WEITERE);
  pruefe(`… ebenso in den ${WEITERE.length} weiteren Beispielgärten (leer, nur Gebäude, zwei Flurstücke, riesig, Aachen, Höxter …)`, inWeiteren.length === 0, inWeiteren.join(", "));
  // Gegenprobe: Die eigene Summe der freien Flächen (so rechnete der Entwurf
  // „zeichnen“) wiche in einigen Gärten um 1 m² ab – die Bilanz verteilt
  // ganze m² nach größten Resten. Die Prüfung oben erkennt das also.
  const eigeneSumme = (g) => {
    const objekte = editorObjekte(g);
    if (objekte.some(bilanz.istRestRasen)) return 0;
    const frei = bilanz.freieFlaeche(editorGrundstueck(g), objekte) || [];
    return Math.round(frei.reduce((s, v) => s + messen.polygonFlaeche(v), 0));
  };
  const daneben = VERGLEICH.filter(([name, g]) => eigeneSumme(g) !== planVon(name).offenQm);
  pruefe("Gegenprobe: mit einer eigenen Summe statt der Zahl der Bilanz lägen Gärten um 1 m² daneben (der Bauplan maß 6 von 35) – die Prüfung oben ist also scharf", daneben.length > 0, `${daneben.length} von ${VERGLEICH.length}: ` + daneben.map(([name, g]) => `${name} ${eigeneSumme(g)} statt ${planVon(name).offenQm} m²`).join("; "));
  const p5 = planVon("Probeweg 5 (Beispielgarten)");
  // (Im Bauplan standen 141 m² = 17 % – damals hatten Hecken keine Fläche.
  // Seit der Antwort der Nutzerin vom 25.12.2026 zählen sie als Grün.)
  pruefe("Beispielgarten Probeweg 5: 836 m², noch offen 134 m² = 16 %", p5.flaeche === 836 && p5.offenQm === 134 && p5.offenProzent === 16, `${p5.flaeche} m², ${p5.offenQm} m², ${p5.offenProzent} %`);
  {
    // Die 7 m² Unterschied, von Hand gerechnet: Die Ligusterhecke (5,7 m lang,
    // 0,6 m breit) steht ganz im offenen Vorgarten: 5,7 · 0,6 + π · 0,3² =
    // 3,70 m². Die Hecke hinten (21 m lang, 0,9 m breit) steht auf dem Rasen;
    // offen ist dort nur ein Streifen von 20 cm bis zur Grenze, davon bedeckt
    // sie 15 cm: 21 · 0,15 = 3,15 m² – und mit ihren runden Enden, hinter dem
    // Rasen und links und rechts von ihm, drei Kreisabschnitte (15 cm hoch)
    // von je 0,07 m².
    const g = B.beispielGarten();
    const abschnittQm = 0.45 ** 2 * Math.acos(0.3 / 0.45) - 0.3 * Math.sqrt(0.45 ** 2 - 0.3 ** 2);
    const soll = 5.7 * 0.6 + Math.PI * 0.3 ** 2 + 21 * 0.15 + 3 * abschnittQm;
    const offenQm = (garten) => { const b = bilanzWieImEditor(garten); return offenTeil(b).anteil * gaerten.flaecheVon({ flurstuecke: garten.flurstuecke }); };
    const ohneHecken = { ...g, objekte: g.objekte.filter((o) => o.typ !== "hecke") };
    const weniger = offenQm(ohneHecken) - offenQm(g);
    pruefe("… so viel weniger ist offen, wie die beiden Hecken vom offenen Rest bedecken (gerechnet 7,06 m²); ohne sie bleibt es bei 141 m² = 17 %", etwa(weniger, soll, 0.03) && etwa(soll, 7.06, 0.01) && pd.planAusGarten(ohneHecken).offenQm === 141 && pd.planAusGarten(ohneHecken).offenProzent === 17, `${z(weniger, 3)} m² gegen ${z(soll, 3)} m²`);
    pruefe("… die Form des offenen Rests bleibt dabei, wie sie ist (die Hecke liegt auf dem Blatt darüber)", gleich(p5.offen, pd.planAusGarten(ohneHecken).offen) && p5.offen.length > 0);
  }
  const hof = planVon("Hofweg 2 (zwei Flurstücke, Rest-Rasen)");
  pruefe("mit Rest-Rasen: nichts offen – 0 m², 0 %, keine Form", hof.offenQm === 0 && hof.offenProzent === 0 && hof.offen.length === 0);
  const b5 = bilanzWieImEditor(B.beispielGarten());
  pruefe("Bäume und Linien wie in der Flächenbilanz (2 eigene Bäume, 2 Nachbarbäume; Hecke und Zaun mit ihren Längen)", p5.baeume === 2 && p5.nachbarbaeume === 2 && gleich(p5.linien, b5.linien), `${p5.baeume} / ${p5.nachbarbaeume} · ${JSON.stringify(p5.linien.map((l) => [l.typ, z(l.meter, 2)]))}`);
}

// =========================================================================
abschnitt("P2 Garten unverändert, nichts gespeichert");
// =========================================================================
{
  const veraendert = ALLE.filter(([, g]) => {
    const vorher = JSON.stringify(g);
    pd.planAusGarten(g);
    return JSON.stringify(g) !== vorher;
  }).map(([name]) => name);
  pruefe(`alle ${ALLE.length} Gärten: nach planAusGarten Zeichen für Zeichen wie vorher`, veraendert.length === 0, veraendert.join(", "));
  pruefe("der Speicher des Browsers wurde nie beschrieben (localStorage)", speicher.schreiben === 0, String(speicher.schreiben));
}

// =========================================================================
abschnitt("P3 Rest-Rasen mit Löchern");
// =========================================================================
{
  for (const name of ["Lochweg 1 (301 Objekte)", "Hofweg 2 (zwei Flurstücke, Rest-Rasen)", "riesig (1000 Objekte)"]) {
    const g = ALLE.find(([n]) => n === name)[1];
    const p = planVon(name);
    const rest = p.objekte.find((o) => o.rest);
    const soll = editorObjekte(g).find(bilanz.istRestRasen);
    const loecher = rest ? rest.form.reduce((s, v) => s + v.length - 1, 0) : 0;
    pruefe(`${name}: der Rest-Rasen ist eine Form mit Löchern (${loecher}), seine Fläche genau objektFlaeche (messen.js)`, !!rest && loecher > 0 && rest.flaeche === messen.objektFlaeche(soll), rest && `${z(rest.flaeche, 2)} gegen ${z(messen.objektFlaeche(soll), 2)} m²`);
    pruefe(`… auf dem Blatt (gedreht, in Blattmetern) nachgemessen dieselbe Fläche (± 0,01 m²)`, !!rest && etwa(formQm(rest.form), rest.flaeche, 0.01), rest && `${z(formQm(rest.form), 3)} m²`);
  }
  const loch = planVon("Lochweg 1 (301 Objekte)");
  const rest = loch.objekte.find((o) => o.rest);
  pruefe("Lochweg 1: 301 Objekte auf dem Blatt, der Rest-Rasen hat genau 100 Löcher (die 100 Beete und Terrassen) und liegt ganz unten", loch.objekte.length === 301 && rest.form.length === 1 && rest.form[0].length === 101 && loch.objekte[0] === rest, `${loch.objekte.length} Objekte, ${rest.form.length} Vieleck(e), ${rest.form[0].length} Ringe`);
}

// =========================================================================
abschnitt("P4 über Kreuz gezeichnete Fläche");
// =========================================================================
{
  const g = B.kreuzGarten();
  const k = objektNach(planVon("Kreuzweg 2 (über Kreuz)"), "kreuz");
  const soll = messen.objektFlaeche(g.objekte.find((o) => o.id === "kreuz"));
  pruefe("in ihre zwei Schleifen zerlegt (wie der Editor sie füllt), Fläche = objektFlaeche = 50 m² (nicht 0)", k.form.length === 2 && k.flaeche === soll && etwa(k.flaeche, 50, 0.01) && etwa(formQm(k.form), 50, 0.01), `${k.form.length} Schleifen, ${z(k.flaeche)} m²`);
  pruefe("… ihr Etikett nennt die ganze Fläche: „Beet · 50 m²“", pd.etikettText(k) === "Beet · 50 m²", pd.etikettText(k));
}

// =========================================================================
abschnitt("P5 Gärten von früher");
// =========================================================================
{
  // Ein Garten aus der Zeit vor der Kennzeichnung „rest“: zwei Rasen mit
  // zusammengesetzter Fläche („multi“), keiner gekennzeichnet.
  const neu = B.etikettGarten();
  const restAlt = neu.objekte.find((o) => o.rest);
  const { rest: _ohne, ...ohneKennzeichen } = restAlt;
  const alt = { ...neu, version: 2, objekte: [...neu.objekte.filter((o) => !o.rest), { ...ohneKennzeichen, id: "alt-1" }, { ...ohneKennzeichen, id: "alt-2" }] };
  const vorher = JSON.stringify(alt);
  const schreibenVorher = speicher.schreiben;
  const p = pd.planAusGarten(alt);
  const rasen = p.objekte.filter((o) => o.typ === "rasen");
  pruefe("genau ein Rest-Rasen auf dem Blatt (der erste; der zweite gehört ohnehin dazu) – wie beim Öffnen im Editor", rasen.length === 1 && rasen[0].rest === true && rasen[0].id === "alt-1", rasen.map((o) => o.id + (o.rest ? " (Rest)" : "")).join(", "));
  pruefe("… gespeichert wird nichts: der Garten ist unverändert, der Speicher unberührt", JSON.stringify(alt) === vorher && speicher.schreiben === schreibenVorher);
  pruefe("… die Zahlen wie in der Flächenbilanz des Editors für diesen Garten", p.flaeche === bilanzWieImEditor(alt).gesamt && p.offenQm === offenTeil(bilanzWieImEditor(alt)).qm, `${p.flaeche} m², offen ${p.offenQm} m²`);
  // Ein veralteter Rest-Rasen (die Terrasse wurde in einem anderen Fenster
  // verschoben): Das Blatt zeigt ihn auf aktuellem Stand – wie der Editor.
  const G = B.ort(453400, 5744500);
  const veraltet = { ...neu, objekte: neu.objekte.map((o) => (o.id === "terrasse" ? { ...o, coords: G.ring(B.R(2, 8, 9, 12)) } : o)) };
  const pv = pd.planAusGarten(veraltet);
  const restNeu = pv.objekte.find((o) => o.rest);
  pruefe("veralteter Rest-Rasen: auf aktuellem Stand gerechnet (er spart die Terrasse an ihrer neuen Stelle aus, weiter 412 m²)", etwa(restNeu.flaeche, 412, 0.01) && !pd.objektBei(pv, pd.blattPunkt(pv, G.punkt(5, 10)), 20).rest && pd.objektBei(pv, pd.blattPunkt(pv, G.punkt(5, 4)), 20).rest === true, `${z(restNeu.flaeche, 2)} m²`);
}

// =========================================================================
abschnitt("P6 Garten ohne Umriss");
// =========================================================================
{
  pruefe("ein übernommener alter Plan ohne Umriss des Flurstücks: { fehler: \"kein-umriss\" } – sonst nichts", gleich(pd.planAusGarten(B.alterPlanOhneUmriss()), { fehler: "kein-umriss" }), JSON.stringify(pd.planAusGarten(B.alterPlanOhneUmriss())));
  const beide = B.beispielGarten();
  const einer = { ...beide, flurstuecke: [...beide.flurstuecke, { id: "OHNE", info: "", lage: "", amtlicheFlaeche: null, ring25832: null }] };
  pruefe("… auch wenn nur eines von zwei Flurstücken keinen Umriss hat", gleich(pd.planAusGarten(einer), { fehler: "kein-umriss" }));
  const p = planVon("Probeweg 5 (Beispielgarten)");
  pruefe("ein Garten mit Umriss hat kein Feld „fehler“", !("fehler" in p));
}

// =========================================================================
abschnitt("P7 Vorschläge");
// =========================================================================
{
  const g = B.vorschlaegeGarten();
  const p = planVon("Probeweg 13 (4 Vorschläge)");
  const ids = new Set(g.objekte.map((o) => o.id));
  pruefe("vorschlaegeOffen = 4", p.vorschlaegeOffen === 4, String(p.vorschlaegeOffen));
  pruefe("kein Vorschlag unter den Objekten: genau die 5 Objekte des Gartens, keins mit der Kennung eines Vorschlags", p.objekte.length === 5 && p.objekte.every((o) => ids.has(o.id)) && !p.objekte.some((o) => g.vorschlaege.offen.some((v) => v.id === o.id)), p.objekte.map((o) => o.id).join(", "));
  pruefe("… und die Zahlen wie ohne Vorschläge (die Bilanz bekommt sie nicht zu sehen)", gleich(pd.planAusGarten({ ...g, vorschlaege: undefined }).objekte, p.objekte) && pd.planAusGarten({ ...g, vorschlaege: undefined }).offenQm === p.offenQm);
  pruefe("ein Garten ohne Vorschläge: vorschlaegeOffen = 0", planVon("Probeweg 5 (Beispielgarten)").vorschlaegeOffen === 0);
  // Fahrplan-Schritt 4: Die Vorschläge für Rasen und Wege aus dem Luftbild
  // stehen in einem eigenen Feld („flaechenvorschlaege“, Speicherformat 6).
  // Sie zählen im Hinweis mit – gezeichnet werden auch sie nicht.
  const O = B.ort(451800, 5744700); // der Ursprung von Probeweg 13
  const vorschlagB = (nr, typ, ecken, stand = "2026-03-05") => ({ id: `vb-${nr}`, rang: nr, quelle: "luftbild", sicherheit: 0.7, merkmale: [], objekt: { typ, art: "flaeche", coords: O.ring(ecken), herkunft: { quelle: "luftbild", stand } }, ort: O.punkt(ecken[0][0] + 0.5, ecken[0][1] + 0.5) });
  const mitB = (offenB, mehr = {}) => gaerten.bereinigeGarten({ ...g, flaechenvorschlaege: { stand: "2026-03-05", offen: offenB, erledigt: [] }, ...mehr });
  const gB = mitB([vorschlagB(1, "rasen", B.R(1, 18, 10, 28)), vorschlagB(2, "weg", B.R(11, 13, 12, 17)), vorschlagB(3, "pool", B.R(14, 18, 17, 21))]);
  const pB = pd.planAusGarten(gB);
  pruefe("Vorschläge für Rasen und Wege (flaechenvorschlaege, Fahrplan-Schritt 4) zählen mit: 4 aus dem Höhenmodell + 3 aus dem Luftbild = 7 – „7 Vorschläge noch nicht geprüft – nicht im Plan.“", !!gB && gB.flaechenvorschlaege.offen.length === 3 && pB.vorschlaegeOffen === 7 && pd.hinweisVorschlaege(pB) === "7 Vorschläge noch nicht geprüft – nicht im Plan.", `${gB && gB.flaechenvorschlaege.offen.length} · ${pB.vorschlaegeOffen}: ${pd.hinweisVorschlaege(pB)}`);
  pruefe("… auch sie kommen nicht aufs Blatt: dieselben Objekte und dieselben Zahlen wie ohne sie", gleich(pB.objekte, p.objekte) && pB.offenQm === p.offenQm && pB.flaeche === p.flaeche && !pB.objekte.some((o) => /^vb-/.test(o.id)));
  const nurB = pd.planAusGarten(mitB([vorschlagB(1, "rasen", B.R(1, 18, 10, 28))], { vorschlaege: undefined }));
  pruefe("… nur einer für Rasen und Wege (keiner aus dem Höhenmodell): „1 Vorschlag noch nicht geprüft – nicht im Plan.“", nurB.vorschlaegeOffen === 1 && pd.hinweisVorschlaege(nurB) === "1 Vorschlag noch nicht geprüft – nicht im Plan.", `${nurB.vorschlaegeOffen}: ${pd.hinweisVorschlaege(nurB)}`);
  const keineB = pd.planAusGarten(mitB([], { vorschlaege: undefined }));
  pruefe("… alle geprüft (offen leer) und keine aus dem Höhenmodell: kein Hinweis (null); ein Feld ohne Liste „offen“ zählt 0", keineB.vorschlaegeOffen === 0 && pd.hinweisVorschlaege(keineB) === null && pd.planAusGarten({ ...g, vorschlaege: undefined, flaechenvorschlaege: { offen: "x" } }).vorschlaegeOffen === 0 && pd.planAusGarten({ ...g, flaechenvorschlaege: null }).vorschlaegeOffen === 4);
}

// =========================================================================
abschnitt("P8 Objekte weit weg");
// =========================================================================
{
  const p = planVon("Fernweg 1 (1 Objekt weit weg)");
  const um = (form) => { const pk = form.flat(2); return { x1: Math.min(...pk.map((q) => q[0])), y1: Math.min(...pk.map((q) => q[1])), x2: Math.max(...pk.map((q) => q[0])), y2: Math.max(...pk.map((q) => q[1])) }; };
  const g = um(p.grundstueck), r = p.rahmen, grenze = pd.STANDARD.umgebungM + pd.STANDARD.randM + 1e-9;
  pruefe("ein Baum 5 km weg: nicht auf dem Blatt, aber gezählt (ausserhalb = 1)", p.ausserhalb === 1 && p.objekte.length === 1 && p.objekte[0].id === "beet", `${p.ausserhalb}, ${p.objekte.map((o) => o.id).join(", ")}`);
  pruefe("Rahmen höchstens Grundstück + 15 m + 1 m je Seite (der Baum zieht ihn nicht weg)", r.x1 >= g.x1 - grenze && r.y1 >= g.y1 - grenze && r.x2 <= g.x2 + grenze && r.y2 <= g.y2 + grenze, JSON.stringify(r, (k, v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v)));
  pruefe("fussVon nennt ihn: „1 Objekt liegt weit außerhalb des Grundstücks und ist nicht gezeichnet.“", pd.fussVon(p).includes("1 Objekt liegt weit außerhalb des Grundstücks und ist nicht gezeichnet."), JSON.stringify(pd.fussVon(p)));
  const p3 = pd.planAusGarten(B.fernerGarten(3));
  pruefe("mit 3 solchen Objekten die Mehrzahl: „3 Objekte liegen weit außerhalb des Grundstücks und sind nicht gezeichnet.“", p3.ausserhalb === 3 && pd.fussVon(p3).includes("3 Objekte liegen weit außerhalb des Grundstücks und sind nicht gezeichnet."), JSON.stringify(pd.fussVon(p3)));
  // Ganz weit weg (89° West – nur aus einer von Hand bearbeiteten Datei)
  const welt = { ...B.fernerGarten(1), objekte: [...B.fernerGarten(1).objekte, { id: "welt", typ: "beet", art: "flaeche", coords: [[-89, 0], [-88.9999, 0], [-88.9999, 0.0001], [-89, 0]] }] };
  const pw = pd.planAusGarten(welt);
  pruefe("… auch ein Beet bei 89° West: gezählt (2), keine kaputten Zahlen im Rahmen", pw.ausserhalb === 2 && Object.values(pw.rahmen).every(Number.isFinite) && gleich(pw.rahmen, p.rahmen), String(pw.ausserhalb));
  pruefe("ohne solche Objekte steht im Fuß nur die erste Zeile", pd.fussVon(planVon("Probeweg 5 (Beispielgarten)")).length === 1);
  // Die Krone eines Nachbarbaums ragt herein: Sie gehört in den Rahmen.
  const nb = planVon("Etikettweg 1");
  const kreis = objektNach(nb, "nachbar");
  pruefe("ein Nachbarbaum, der hereinragt, zieht den Rahmen bis über seine Krone (+1 m)", etwa(nb.rahmen.x2, kreis.umriss.x2 + 1, 1e-9), `${z(nb.rahmen.x2, 2)} gegen ${z(kreis.umriss.x2, 2)} + 1`);
  // Die Grenze der Umgebung genau (Prüfung D: Ein Fehler „Objekte bis 150 m
  // statt 15 m aufs Blatt“ oder „Rahmen nicht auf die Umgebung begrenzt“
  // bestand sonst alle Prüfungen – es gab kein Objekt zwischen 15 und 150 m
  // und keins, das über 15 m hinausragt): ein Baum 40 m östlich des
  // Grundstücks, ein Zaun, der 100 m weit nach Osten läuft.
  const pu = pd.planAusGarten(B.umgebungGarten()), gu = um(pu.grundstueck), ru = pu.rahmen;
  const ids = pu.objekte.map((o) => o.id);
  pruefe("ein Baum 40 m östlich des Grundstücks (weiter als die 15 m der Umgebung): nicht auf dem Blatt, gezählt (ausserhalb = 1), im Fuß genannt – der 100 m lange Zaun ist auf dem Blatt", pu.ausserhalb === 1 && !ids.includes("baum-40m") && ids.includes("zaun-100m") && pd.fussVon(pu).includes("1 Objekt liegt weit außerhalb des Grundstücks und ist nicht gezeichnet."), `${pu.ausserhalb}, ${ids.join(", ")}`);
  pruefe("… der Zaun zieht den Rahmen nur bis an den Rand der Umgebung: im Osten genau 15 m + 1 m über das Grundstück hinaus, an den anderen Seiten 1 m", etwa(ru.x2 - gu.x2, 16, 1e-9) && etwa(gu.x1 - ru.x1, 1, 1e-9) && etwa(gu.y1 - ru.y1, 1, 1e-9) && etwa(ru.y2 - gu.y2, 1, 1e-9), `Osten ${z(ru.x2 - gu.x2, 4)} m, Westen ${z(gu.x1 - ru.x1, 4)} m, Süden ${z(gu.y1 - ru.y1, 4)} m, Norden ${z(ru.y2 - gu.y2, 4)} m`);
}

// =========================================================================
abschnitt("P9 Nachbarbaum");
// =========================================================================
{
  const p = planVon("Probeweg 5 (Beispielgarten)");
  const nb = p.objekte.filter((o) => o.typ === "nachbarbaum");
  const reihe = p.objekte.map((o) => o.typ);
  // Name und Rang kommen aus typen.js – dort steht der Nachbarbaum seit
  // Schritt 2. Den Ersatz in STANDARD („ersatzTypen“, bis zum Einbau) gibt
  // es seit Stufe E3 nicht mehr.
  const ausTypen = typen.istBekannterTyp("nachbarbaum") ? { name: typen.typNameVon("nachbarbaum"), rang: typen.rangVon({ typ: "nachbarbaum" }), art: typen.TYPEN.nachbarbaum.art } : null;
  pruefe("Name „Nachbarbaum“, Rang 4,5 – aus typen.js (seit E3 ohne Ersatz in STANDARD)", !!ausTypen && ausTypen.name === "Nachbarbaum" && ausTypen.rang === 4.5 && nb.length === 2 && nb.every((o) => o.typName === ausTypen.name && o.rang === ausTypen.rang) && !("ersatzTypen" in pd.STANDARD), nb.map((o) => `${o.typName} ${o.rang}`).join(", ") + (ausTypen ? ` · typen.js: ${ausTypen.name} ${ausTypen.rang}` : " · typen.js kennt ihn nicht"));
  pruefe("liegt unter den eigenen Bäumen, über Haus und Beeten", Math.max(...nb.map((o) => reihe.lastIndexOf(o.typ))) < reihe.indexOf("baum") && reihe.lastIndexOf("haus") < reihe.indexOf("nachbarbaum") && reihe.lastIndexOf("beet") < reihe.indexOf("nachbarbaum"), reihe.join(" "));
  pruefe("Stapelfolge sonst wie auf der Karte: Rasen unten, Beete, Beläge, Pool, Gebäude, Bäume, Linien oben", reihe.indexOf("rasen") === 0 && reihe.lastIndexOf("rasen") < reihe.indexOf("beet") && reihe.lastIndexOf("beet") < reihe.indexOf("terrasse") && reihe.lastIndexOf("weg") < reihe.indexOf("pool") && reihe.indexOf("pool") < reihe.indexOf("haus") && reihe.lastIndexOf("baum") < reihe.indexOf("hecke") && reihe.lastIndexOf("hecke") < reihe.length - 1 && reihe[reihe.length - 1] === "zaun", reihe.join(" "));
  const beete = p.objekte.filter((o) => o.typ === "beet");
  pruefe("bei gleichem Rang liegt das kleinere oben (Gemüsebeet 32 m², Staudenbeet 14 m², Kräuterbeet 6 m²)", beete.map((o) => o.name).join(",") === "Gemüsebeet,Staudenbeet,Kräuterbeet", beete.map((o) => `${o.name} ${z(o.flaeche, 1)}`).join(", "));
  pruefe("ein Nachbarbaum ist ein Kreis (Art wie in typen.js)", nb.every((o) => o.art === "kreis") && !!ausTypen && ausTypen.art === "kreis");
}

// =========================================================================
abschnitt("P10 Norden oben");
// =========================================================================
{
  // Meridianbogen: so viele Meter misst ein Grad Breite an dieser Stelle
  // (Ellipsoid GRS80) – damit liegt der Prüfpunkt wirklich 100 m genau
  // nördlich, ohne die Umrechnung des Plans zu benutzen.
  const meterJeGradBreite = (breite) => {
    const a = 6378137, e2 = 0.00669438002290, s = Math.sin((breite * Math.PI) / 180);
    return ((a * (1 - e2)) / Math.pow(1 - e2 * s * s, 1.5)) * (Math.PI / 180);
  };
  for (const [name, sollWinkel] of [["Westrand 1 (Aachen)", 2.26], ["Ostrand 1 (Höxter)", -0.3]]) {
    const p = planVon(name);
    const g = ALLE.find(([n]) => n === name)[1];
    pruefe(`${name}: Drehwinkel ${String(sollWinkel).replace(".", ",")}° ± 0,02°`, etwa(p.nordWinkel, sollWinkel, 0.02), `${z(p.nordWinkel, 3)}°`);
    const [laenge, breite] = proj4("EPSG:25832", "EPSG:4326", p.ursprung);
    const mitte = pd.blattPunkt(p, [laenge, breite]);
    const nord = pd.blattPunkt(p, [laenge, breite + 100 / meterJeGradBreite(breite)]);
    pruefe("… ein Punkt 100 m geografisch nördlich der Mitte liegt genau darüber (|Δx| ≤ 0,01 m); die Mitte ist (0, 0)", Math.abs(nord[0] - mitte[0]) <= 0.01 && etwa(nord[1] - mitte[1], 100, 0.2) && Math.hypot(...mitte) < 1e-6, `Δx ${z(nord[0] - mitte[0], 4)} m, Δy ${z(nord[1] - mitte[1], 3)} m`);
    // Die Südgrenze läuft im Messnetz genau nach Osten – auf dem Blatt ist
    // sie um den Drehwinkel gegen den Uhrzeigersinn gedreht.
    const [a, b] = p.flurstuecke[0].ring;
    const kante = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    pruefe("… gedreht gegen den Uhrzeigersinn: die Südgrenze (im Messnetz genau nach Osten) steigt auf dem Blatt um den Drehwinkel", etwa(kante, p.nordWinkel, 1e-6), `${z(kante, 4)}°`);
    const soll = seiten(g.flurstuecke[0].ring25832), ist = seiten(p.flurstuecke[0].ring);
    pruefe("… Seitenlängen des Grundstücks wie ungedreht (± 1 mm), Fläche wie ungedreht (± 0,01 m²)", soll.every((l, i) => Math.abs(l - ist[i]) <= 0.001) && etwa(formQm(p.grundstueck), ringQm(g.flurstuecke[0].ring25832), 0.01), `${ist.map((l) => z(l, 3)).join(" / ")} m, ${z(formQm(p.grundstueck), 3)} m²`);
    const haus = objektNach(p, "haus"), zaun = objektNach(p, "zaun");
    pruefe("… Haus und Zaun: Fläche und Länge auf dem Blatt wie gemessen (messen.js, ± 0,01 m² bzw. 1 mm)", etwa(formQm(haus.form), haus.flaeche, 0.01) && etwa(haus.flaeche, 80, 0.01) && etwa(seiten(zaun.punkte)[0], zaun.laenge, 0.001), `${z(formQm(haus.form))} / ${z(haus.flaeche)} m², ${z(seiten(zaun.punkte)[0])} / ${z(zaun.laenge)} m`);
  }
  // Gedrehtes L-Haus: jede Seite auf dem Blatt so lang wie im Messnetz
  const g = B.lHausGarten();
  const p = planVon("Winkelweg 4 (gedrehtes L-Haus)");
  const haus = objektNach(p, "lhaus");
  const umfang = (punkte) => seiten(punkte).reduce((s, l) => s + l, 0);
  const sollUmfang = umfang([...B.L_HAUS_ECKEN, B.L_HAUS_ECKEN[0]]);
  pruefe("gedrehtes L-Haus: Fläche 108 m² und Umfang 48 m wie gezeichnet (± 0,01)", etwa(haus.flaeche, 108, 0.01) && etwa(formQm(haus.form), 108, 0.01) && etwa(umfang(haus.form[0][0]), sollUmfang, 0.01) && etwa(sollUmfang, 48, 1e-9), `${z(haus.flaeche)} m², ${z(umfang(haus.form[0][0]))} m`);
  const ecke = pd.blattPunkt(p, g.objekte[0].coords[0]); // die erste Ecke des L-Hauses
  pruefe("… blattPunkt rechnet einen Punkt genau so um wie planAusGarten (die Ecke des Hauses liegt auf dem Nanometer gleich)", haus.form[0][0].some((q) => Math.hypot(q[0] - ecke[0], q[1] - ecke[1]) < 1e-9));
  // Die Umrechnung nach UTM kommt seit dem Einbau (Stufe E2) aus messen.js:
  // plandaten.js importiert nachUtm und hat keine eigene Kopie mehr (bis
  // dahin stand dort eine als VORLÄUFIG markierte Kopie).
  const plandatenText = readFileSync(new URL("../src/plandaten.js", import.meta.url), "utf8");
  const importiert = /^import \{[^}]*\bnachUtm\b[^}]*\} from "\.\/messen\.js";/m.test(plandatenText);
  const eigeneKopie = /function nachUtm\s*\(|VORLÄUFIG|from "proj4"|proj4\(/.test(plandatenText);
  pruefe("nachUtm kommt aus messen.js (seit E2): plandaten.js importiert es und hat keine eigene Kopie (auch kein eigenes proj4) mehr", typeof messen.nachUtm === "function" && importiert && !eigeneKopie, `importiert: ${importiert}, eigene Kopie: ${eigeneKopie}`);
  // … und rechnet damit: Die Ecke des Hauses liegt auf dem Blatt genau dort,
  // wo messen.js sie im Messnetz sieht (gedreht um den Nordwinkel um die Mitte).
  const [ost, nord] = messen.nachUtm(g.objekte[0].coords[0]);
  const dx = ost - p.ursprung[0], dy = nord - p.ursprung[1], w = (p.nordWinkel * Math.PI) / 180;
  const soll = [dx * Math.cos(w) - dy * Math.sin(w), dx * Math.sin(w) + dy * Math.cos(w)];
  pruefe("… und rechnet damit: blattPunkt = messen.nachUtm, um die Mitte gedreht (auf den Nanometer)", Math.hypot(ecke[0] - soll[0], ecke[1] - soll[1]) < 1e-9, `${z(ecke[0], 6)} / ${z(ecke[1], 6)} gegen ${z(soll[0], 6)} / ${z(soll[1], 6)}`);
}

// =========================================================================
abschnitt("P11 Antippen (Regel des Editors)");
// =========================================================================
{
  const p = planVon("Tippweg 3");
  const G = B.ANTIPP_ORT;
  const halb = pd.STANDARD.zaunBreiteM / 2, hecke = pd.STANDARD.heckeBreiteM / 2;
  for (const s of [8, 40]) {
    const tipp = (x, y) => pd.objektBei(p, pd.blattPunkt(p, G.punkt(x, y)), s);
    const id = (t) => (t ? (t.offen ? "offen" : t.id) : null);
    // „k px neben dem Zaun“: gemessen ab seinem gezeichneten Rand (der Zaun
    // läuft bei x = 20 von Süden nach Norden, gezeichnet 0,15 m breit)
    const nebenZaun = (k, y) => tipp(20 - halb - k / s, y);
    const ergebnisse = {
      "Baum auf Rasen": id(tipp(10, 16)),
      "3 px neben dem Zaun auf dem Beet": id(nebenZaun(3, 5)),
      "6 px neben dem Zaun auf dem Beet": id(nebenZaun(6, 5)),
      "8 px neben dem Zaun auf Rasen": id(nebenZaun(8, 16)),
      "12 px neben dem Zaun auf Rasen": id(nebenZaun(12, 16)),
      "auf dem offenen Rest": id(tipp(25, 12)),
      "außerhalb": id(tipp(-5, -5)),
    };
    const soll = { "Baum auf Rasen": "baum", "3 px neben dem Zaun auf dem Beet": "zaun", "6 px neben dem Zaun auf dem Beet": "beet", "8 px neben dem Zaun auf Rasen": "zaun", "12 px neben dem Zaun auf Rasen": "rasen", "auf dem offenen Rest": "offen", "außerhalb": null };
    pruefe(`bei ${s} px/m: Baum auf Rasen → Baum; 3 px neben dem Zaun auf dem Beet → Zaun; 6 px → Beet; 8 px neben dem Zaun auf Rasen → Zaun; 12 px → Rasen; offener Rest → offen; außerhalb → nichts`, gleich(ergebnisse, soll), JSON.stringify(ergebnisse));
    // Gemessen ab dem gezeichneten Rand: Die Hecke ist 0,8 m breit gezeichnet.
    // 9 px neben ihrem Rand (auf dem Rasen) trifft sie noch – vom Strich in
    // ihrer Mitte wären das schon über 10 px.
    const y = B.ANTIPP_HECKE_Y;
    const nebenHecke = (k) => tipp(8, y - hecke - k / s);
    pruefe(`… bei ${s} px/m: 9 px neben dem Rand der 0,8 m breiten Hecke (auf Rasen) → Hecke, 11 px → Rasen`, id(nebenHecke(9)) === "hecke" && id(nebenHecke(11)) === "rasen", `${id(nebenHecke(9))} / ${id(nebenHecke(11))}`);
  }
  const offen = pd.objektBei(p, pd.blattPunkt(p, G.punkt(25, 12)), 8);
  pruefe("der offene Rest kommt als { offen: true } mit der Zahl der Flächenbilanz", offen && offen.offen === true && offen.flaeche === p.offenQm && offen.flaeche > 0, offen && JSON.stringify({ offen: offen.offen, flaeche: offen.flaeche }));
  pruefe("ein Tipp ohne Zahlen (NaN) liefert nichts – kein Absturz", pd.objektBei(p, [Number.NaN, 1], 8) === null);
}

// =========================================================================
abschnitt("P12 Texte der Etiketten");
// =========================================================================
{
  const p = planVon("Etikettweg 1");
  const text = (id) => pd.etikettText(objektNach(p, id));
  const ist = { terrasse: text("terrasse"), kraeuter: text("kraeuter"), baum: text("baum"), apfel: text("apfel"), nachbar: text("nachbar"), zaun: text("zaun"), rest: text("rest"), thuja: text("thuja"), weg: text("weg") };
  const soll = { terrasse: "Terrasse · 28 m²", kraeuter: "Kräuterbeet · 12 m²", baum: "Ø 6 m", apfel: "Apfelbaum · Ø 6 m", nachbar: "Nachbarbaum · Ø 7 m", zaun: "Zaun · 32,1 m", rest: "Rasen · 412 m²", thuja: "Thujahecke · 9 m", weg: "Weg · 8 m²" };
  pruefe("„Terrasse · 28 m²“, „Kräuterbeet · 12 m²“, „Ø 6 m“, „Apfelbaum · Ø 6 m“, „Nachbarbaum · Ø 7 m“, „Zaun · 32,1 m“, „Rasen · 412 m²“ (dazu Hecke und Weg)", gleich(ist, soll), JSON.stringify(ist));
  const p5 = planVon("Probeweg 5 (Beispielgarten)");
  pruefe("der noch offene Rest: „noch offen · 134 m²“ (die Zahl der Flächenbilanz)", pd.etikettText(pd.offenEintrag(p5)) === "noch offen · 134 m²", pd.etikettText(pd.offenEintrag(p5)));
  pruefe("Gebäude ohne Namen mit ihrem Typ („Garage · 33 m²“), mit Namen der Name („Scheune · 252 m²“)", pd.etikettText(p5.objekte.find((o) => o.typ === "garage")) === "Garage · 33 m²" && pd.etikettText(planVon("Hofweg 2 (zwei Flurstücke, Rest-Rasen)").objekte.find((o) => o.name === "Scheune")) === "Scheune · 252 m²");
  // Gemessen wie im Editor: dieselben Zahlen wie messen.js
  const g = B.etikettGarten();
  const zaunG = g.objekte.find((o) => o.id === "zaun");
  pruefe("Länge und Fläche gemessen wie im Editor (linienLaenge, objektFlaeche aus messen.js)", objektNach(p, "zaun").laenge === messen.linienLaenge(zaunG.coords) && objektNach(p, "kraeuter").flaeche === messen.objektFlaeche(g.objekte.find((o) => o.id === "kraeuter")));
  // Ein langer Name wird gekürzt (20 ganze Zeichen), der Emoji-Name nicht
  const lang = { ...objektNach(p, "kraeuter"), name: "Kräuterspirale am Südhang hinten" };
  const emoji = planVon("Probeweg 5 mit Emoji-Namen").objekte.find((o) => o.name === B.EMOJI_NAME);
  pruefe("ein langer Name wird gekürzt („Kräuterspirale am S… · 12 m²“), der Name mit Flagge, Familie und Daumen bleibt ganz", pd.etikettText(lang) === "Kräuterspirale am S… · 12 m²" && pd.etikettText(emoji) === B.EMOJI_NAME + " · 32 m²", `${pd.etikettText(lang)} | ${pd.etikettText(emoji)}`);
  // Das Zeichen für den Durchmesser: überall STANDARD.durchmesser, nie
  // gemischt – auf allen Etiketten und in allen Steckbriefen aller Gärten.
  const zeichen = pd.STANDARD.durchmesser;
  const anderes = zeichen === "Ø" ? "⌀" : "Ø";
  const texte = [];
  for (const [, plan] of PLAENE) {
    for (const o of plan.objekte) {
      texte.push(pd.etikettText(o));
      for (const [, wert] of pd.steckbriefVon(o, plan).zeilen) texte.push(wert);
    }
  }
  const kreise = [...PLAENE.values()].flatMap((plan) => plan.objekte.filter((o) => o.art === "kreis"));
  pruefe(`Durchmesser: jedes Baum-Etikett und jede Zeile „Krone“ mit „${zeichen}“ (STANDARD.durchmesser), nirgends „${anderes}“ (${texte.length} Texte)`, kreise.length > 1000 && kreise.every((o) => pd.etikettText(o).includes(zeichen + " ")) && !texte.some((t) => t.includes(anderes)), `${kreise.length} Kreise`);
}

// =========================================================================
abschnitt("Vorbereitung Z6 – Zeichen der Etiketten und Tabelle der Schriftbreiten");
// =========================================================================
{
  // Ein Emoji (wird beim Setzen geschätzt): ein ganzes Zeichen mit einem
  // Bildzeichen oder einer Flagge (Regionalbuchstaben).
  const istEmoji = (z) => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(z);
  const schnitte = Object.keys(schriftmasse.BREITEN);
  const fehlend = new Map();
  let anzahl = 0;
  for (const [, plan] of PLAENE) {
    const texte = [...plan.objekte.map((o) => pd.etikettText(o)), pd.etikettText(pd.offenEintrag(plan))];
    for (const t of texte) {
      for (const z of bs.ganzeZeichen(t)) {
        anzahl++;
        if (istEmoji(z)) continue;
        for (const s of schnitte) if (!schriftmasse.BREITEN[s].zeichen.includes(z)) fehlend.set(z, s);
      }
    }
  }
  pruefe(`Tabelle mit den Schnitten caveat400/500/700 und geist400/500/600`, gleich(schnitte.sort(), ["caveat400", "caveat500", "caveat700", "geist400", "geist500", "geist600"]), schnitte.join(", "));
  pruefe(`jedes Zeichen aller Etiketten aller Beispielgärten (${anzahl}) steht in jedem Schnitt der Tabelle oder ist ein Emoji – auch mit Flagge, Familie und Daumen mit Hautfarbe`, fehlend.size === 0, [...fehlend].map(([z, s]) => `„${z}“ fehlt in ${s}`).join(", "));
  pruefe("„Ø“, „²“, „·“, „…“, „–“, „„“, „““, Umlaute und ß stehen in jedem Schnitt; „⌀“ in keinem (es fehlt beiden Schriften)", schnitte.every((s) => Array.from("Ø²·…–„“äöüÄÖÜß").every((z) => schriftmasse.BREITEN[s].zeichen.includes(z)) && !schriftmasse.BREITEN[s].zeichen.includes("⌀")));
  pruefe("Zeichen und Breiten passen zueinander (je Zeichen eine Zahl über 0, kein Zeichen doppelt)", schnitte.every((s) => { const { zeichen, breiten } = schriftmasse.BREITEN[s]; const liste = Array.from(zeichen); return liste.length === breiten.length && new Set(liste).size === liste.length && breiten.every((w) => Number.isInteger(w) && w > 0 && w < 2000); }));
  // Die Tabelle gehört zu genau den Schriften, die installiert sind.
  const fassung = (paket) => JSON.parse(readFileSync(new URL(`../node_modules/${paket}/package.json`, import.meta.url), "utf8")).version;
  const passt = Object.values(schriftmasse.SCHRIFTEN).every((s) => s.fassung === fassung(s.paket));
  pruefe("die Tabelle ist aus den installierten Schriften erzeugt (sonst: node werkzeuge/schriftmasse-erzeugen.cjs)", passt, Object.values(schriftmasse.SCHRIFTEN).map((s) => `${s.paket} ${s.fassung} (installiert ${fassung(s.paket)})`).join(", "));
}

// =========================================================================
abschnitt("P13 Beschriftung wie im Editor");
// =========================================================================
{
  const { FLAGGE, FAMILIE, DAUMEN, EMOJI_NAME } = B;
  const n25 = "ABCDEFGHIJKLMNOPQRSTUVWXY";
  pruefe("ein Name mit 25 Zeichen: die ersten 19 + „…“", n25.length === 25 && bs.kurzName(n25) === "ABCDEFGHIJKLMNOPQRS…", bs.kurzName(n25));
  pruefe("20 Zeichen bleiben ganz, 21 werden gekürzt (ETIKETT_NAME_MAX = 20)", bs.ETIKETT_NAME_MAX === 20 && bs.kurzName("12345678901234567890") === "12345678901234567890" && bs.kurzName("123456789012345678901") === "1234567890123456789…");
  pruefe("Flagge, Familie und Daumen mit Hautfarbe sind je EIN Zeichen", bs.ganzeZeichen(FLAGGE).length === 1 && bs.ganzeZeichen(FAMILIE).length === 1 && bs.ganzeZeichen(DAUMEN).length === 1 && gleich(bs.ganzeZeichen(EMOJI_NAME), [FLAGGE, " ", FAMILIE, " ", DAUMEN, " ", "B", "e", "e", "t"]), JSON.stringify(bs.ganzeZeichen(EMOJI_NAME)));
  pruefe("… beim Kürzen wird keine Flagge zerschnitten (25 Flaggen → 19 + „…“)", bs.kurzName(FLAGGE.repeat(25)) === FLAGGE.repeat(19) + "…" && bs.kurzName(FAMILIE.repeat(21)) === FAMILIE.repeat(19) + "…");
  pruefe("fMeter(6.44) = „6,4 m“, fQm(1234.4) = „1.234 m²“", bs.fMeter(6.44) === "6,4 m" && bs.fQm(1234.4) === "1.234 m²", `${bs.fMeter(6.44)} | ${bs.fQm(1234.4)}`);

  // Gegenprobe mit dem Code des Editors selbst: Die Regeln werden aus
  // src/editor.js gelesen und mit denselben Beispielen aufgerufen. (Ab dem
  // Einbau, Stufe E7, importiert der Editor beschriftung.js – dann genügt
  // es, dass er keine eigenen Kopien mehr hat.)
  const editorText = readFileSync(new URL("../src/editor.js", import.meta.url), "utf8");
  if (/from\s+["']\.\/beschriftung\.js["']/.test(editorText)) {
    pruefe("der Editor benutzt beschriftung.js und hat keine eigenen Kopien mehr (ETIKETT_NAME_MAX, ganzeZeichen, kurzName, fMeter, fQm)", !/const (ETIKETT_NAME_MAX|zeichenZerleger|ganzeZeichen|kurzName|fMeter|fQm) = /.test(editorText));
    // Frage F3 („Ø“ auch im Editor): Der Editor schreibt den Durchmesser mit
    // demselben Zeichen wie das Blatt – nie beide gemischt.
    const dm = pd.STANDARD.durchmesser;
    pruefe(`der Editor schreibt den Durchmesser mit „${dm}“ wie das Blatt (STANDARD.durchmesser) – „⌀“ steht nirgends mehr in ihm`, editorText.includes(`"${dm} " + fMeter(`) && !editorText.includes("⌀"));
  } else {
    const muster = [
      /const ETIKETT_NAME_MAX = \d+;/,
      /const zeichenZerleger =[\s\S]*?;\n/,
      /const ganzeZeichen = \(text\) =>[\s\S]*?;\n/,
      /const fMeter = \(w\) =>[\s\S]*?;\n/,
      /const fQm = \(w\) =>[\s\S]*?;\n/,
      /const kurzName = \(name\) => \{[\s\S]*?\n {2}\};/,
    ];
    const stuecke = muster.map((m) => (editorText.match(m) || [null])[0]);
    pruefe("die Regeln im Editor gefunden (ETIKETT_NAME_MAX, ganzeZeichen, kurzName, fMeter, fQm)", !stuecke.includes(null), muster.filter((m, i) => !stuecke[i]).map(String).join(", "));
    if (!stuecke.includes(null)) {
      const ed = new Function(stuecke.join("\n") + "\nreturn { ETIKETT_NAME_MAX, ganzeZeichen, kurzName, fMeter, fQm };")();
      const namen = ["Kräuterbeet", n25, "12345678901234567890", "123456789012345678901", "Kräuterspirale am Südhang hinten", "Rosenbeet beim Hau und so weiter", EMOJI_NAME, FLAGGE.repeat(25), FAMILIE.repeat(21), DAUMEN.repeat(30), "Rosen 🌹 und Lavendel 💜 am Gartenzaun", "Cafe\u0301-Ecke unter der großen Linde", "Łąka przy płocie i drzewie", "Ελιά στον κήπο της γιαγιάς μας", "x".repeat(40), "  Beet  ", "„Omas“ Rosen – 1985 gepflanzt …"];
      const meter = [6.44, 6.45, 6.449999, 0, 0.04, 0.05, 0.8, 1.8, 9.95, 12, 32.10465, 1234.56, 100000.04, 2.5e-7, 7];
      const qm = [1234.4, 1234.5, 0, 0.4, 0.5, 2.5, 141.49999, 836, 12000.7, 8094.000001, 999999.6, 28.0000001];
      const unterschiede = [
        ...namen.filter((n) => bs.kurzName(n) !== ed.kurzName(n) || !gleich(bs.ganzeZeichen(n), ed.ganzeZeichen(n))).map((n) => `Name „${n}“`),
        ...meter.filter((w) => bs.fMeter(w) !== ed.fMeter(w)).map((w) => `fMeter(${w})`),
        ...qm.filter((w) => bs.fQm(w) !== ed.fQm(w)).map((w) => `fQm(${w})`),
        ...(bs.ETIKETT_NAME_MAX !== ed.ETIKETT_NAME_MAX ? ["ETIKETT_NAME_MAX"] : []),
      ];
      pruefe(`beschriftung.js liefert für ${namen.length} Namen (mit Emojis, Flaggen, Familie, Hautfarbe, Akzent zum Aufsetzen) und ${meter.length + qm.length} Zahlen genau dasselbe wie der Editor`, unterschiede.length === 0, unterschiede.join(", "));
    }
  }
}

// =========================================================================
abschnitt("P14 Steckbrief");
// =========================================================================
{
  const p = planVon("Probeweg 5 (Beispielgarten)");
  const sb = (o) => pd.steckbriefVon(o, p);
  const garage = sb(p.objekte.find((o) => o.typ === "garage"));
  pruefe("Gebäude aus dem Kataster: Fläche, „aus dem Kataster (Stand 15.10.2024)“, „Im Kataster: Gebäude zum Parken“", gleich(garage, { titel: "Garage", typ: "", zeilen: [["Fläche", "33 m²"], ["Herkunft", "aus dem Kataster (Stand 15.10.2024)"], ["Im Kataster", "Gebäude zum Parken"]] }), JSON.stringify(garage));
  const haus = sb(p.objekte.find((o) => o.typ === "haus"));
  pruefe("das Haus ebenso: „Im Kataster: Wohnhaus“", gleich(haus.zeilen, [["Fläche", "110 m²"], ["Herkunft", "aus dem Kataster (Stand 15.10.2024)"], ["Im Kataster", "Wohnhaus"]]), JSON.stringify(haus.zeilen));
  const nb = sb(p.objekte.find((o) => o.typ === "nachbarbaum" && o.hoehe === 12));
  pruefe("Nachbarbaum aus dem Höhenmodell: Krone Ø 7,2 m, „Höhe etwa 12 m“, sein Satz, Herkunft mit Stand", gleich(nb, { titel: "Nachbarbaum", typ: "", zeilen: [["Krone", "Ø 7,2 m"], ["Höhe", "etwa 12 m"], ["", "Der Stamm steht beim Nachbarn, die Krone ragt herein."], ["Herkunft", "aus dem Höhenmodell (Stand 29.06.2024)"]] }), JSON.stringify(nb));
  const baum = sb(p.objekte.find((o) => o.typ === "baum" && o.hoehe));
  pruefe("eigener Baum aus dem Höhenmodell: „Höhe etwa 9,5 m“", gleich(baum.zeilen, [["Krone", "Ø 5,2 m"], ["Höhe", "etwa 9,5 m"], ["Herkunft", "aus dem Höhenmodell (Stand 29.06.2024)"]]), JSON.stringify(baum.zeilen));
  const hecke = sb(p.objekte.find((o) => o.typ === "hecke" && !o.name));
  pruefe("Hecke: Länge, Höhe und Breite", gleich(hecke.zeilen, [["Länge", "21 m"], ["Höhe", "etwa 1,8 m"], ["Breite", "0,9 m"], ["Herkunft", "aus dem Höhenmodell (Stand 29.06.2024)"]]), JSON.stringify(hecke.zeilen));
  const liguster = sb(p.objekte.find((o) => o.name === "Ligusterhecke"));
  pruefe("benannte Hecke, selbst eingezeichnet: Titel = Name, darunter der Typ; Höhe ohne „etwa“", gleich(liguster, { titel: "Ligusterhecke", typ: "Hecke", zeilen: [["Länge", "5,7 m"], ["Höhe", "1 m"], ["Breite", "0,6 m"], ["Herkunft", "selbst eingezeichnet"]] }), JSON.stringify(liguster));
  const gh = sb(p.objekte.find((o) => o.typ === "gartenhaus"));
  pruefe("Gartenhaus: „Höhe (Dach)“", gh.zeilen.some(([n, w]) => n === "Höhe (Dach)" && w === "etwa 2,6 m"), JSON.stringify(gh.zeilen));
  const apfel = sb(p.objekte.find((o) => o.name === "Apfelbaum"));
  pruefe("Apfelbaum: Titel Apfelbaum, Typ Baum, Krone Ø 5 m, selbst eingezeichnet", gleich(apfel, { titel: "Apfelbaum", typ: "Baum", zeilen: [["Krone", "Ø 5 m"], ["Herkunft", "selbst eingezeichnet"]] }), JSON.stringify(apfel));
  const hof = planVon("Hofweg 2 (zwei Flurstücke, Rest-Rasen)");
  const rest = pd.steckbriefVon(hof.objekte.find((o) => o.rest), hof);
  const restQm = messen.objektFlaeche(editorObjekte(B.hofGarten()).find(bilanz.istRestRasen));
  pruefe("Rest-Rasen: Fläche (gemessen wie im Editor) und sein Satz – keine Herkunft (seine Form rechnet die App)", gleich(rest, { titel: "Rasen", typ: "", zeilen: [["Fläche", bs.fQm(restQm)], ["", "Füllt den freien Rest des Grundstücks und passt sich selbst an."]] }) && bs.fQm(restQm) === "6.735 m²", JSON.stringify(rest));
  const offen = pd.steckbriefVon(pd.offenEintrag(p), p);
  pruefe("noch offen: Fläche (wie die Bilanz) und sein Satz", gleich(offen, { titel: "Noch offen", typ: "", zeilen: [["Fläche", "134 m²"], ["", "Hier ist noch nichts eingezeichnet."]] }), JSON.stringify(offen));
  // Herkunft in allen Spielarten
  const mit = (herkunft, mehr = {}) => pd.steckbriefVon({ ...objektNach(planVon("Etikettweg 1"), "apfel"), herkunft, ...mehr }, p).zeilen.find(([n]) => n === "Herkunft")[1];
  const herkuenfte = [
    mit({ quelle: "hoehenmodell", stand: "2024-06-29", genau: "grob" }),
    mit({ quelle: "luftbild", stand: "2026-02-27" }),
    mit({ quelle: "kataster" }),
    mit({ quelle: "hoehenmodell", genau: "grob" }),
    mit(undefined),
  ];
  pruefe("Herkunft: „… (Stand 29.06.2024, grobe Höhen)“, „aus dem Luftbild (Stand 27.02.2026)“, ohne Stand nur „aus dem Kataster“", gleich(herkuenfte, ["aus dem Höhenmodell (Stand 29.06.2024, grobe Höhen)", "aus dem Luftbild (Stand 27.02.2026)", "aus dem Kataster", "aus dem Höhenmodell (grobe Höhen)", "selbst eingezeichnet"]), JSON.stringify(herkuenfte));
  pruefe("ohne Treffer kein Steckbrief (null)", pd.steckbriefVon(null, p) === null);
  // Objekte aus dem Luftbild (Fahrplan-Schritt 4): ein übernommener
  // Vorschlag für Rasen und Wege (mit dem Flugdatum) und eine Fläche aus dem
  // Zauberstab ohne Flugdatum – so, wie sie im Garten stehen (Speicherformat
  // 6), durch planAusGarten.
  const O = B.ort(451800, 5744700); // der Ursprung von Probeweg 13
  const roh = B.vorschlaegeGarten();
  const gLB = gaerten.bereinigeGarten({ ...roh, objekte: [...roh.objekte, { id: "lb-rasen", typ: "rasen", art: "flaeche", coords: O.ring(B.R(1, 18, 9, 27)), herkunft: { quelle: "luftbild", stand: "2026-03-05" } }, { id: "lb-weg", typ: "weg", art: "flaeche", coords: O.ring(B.R(11, 13, 12, 17)), herkunft: { quelle: "luftbild" } }] });
  const pLB = pd.planAusGarten(gLB);
  const qmVon = (id) => bs.fQm(messen.objektFlaeche(gLB.objekte.find((o) => o.id === id)));
  const sbRasen = pd.steckbriefVon(objektNach(pLB, "lb-rasen"), pLB);
  const sbWeg = pd.steckbriefVon(objektNach(pLB, "lb-weg"), pLB);
  pruefe("Objekt aus dem Luftbild (Fahrplan-Schritt 4): „Herkunft: aus dem Luftbild (Stand 05.03.2026)“ – das Flugdatum als Stand, wie bei Kataster und Höhenmodell; die Fläche gemessen wie im Editor; keine Höhe", !!gLB && gleich(sbRasen, { titel: "Rasen", typ: "", zeilen: [["Fläche", qmVon("lb-rasen")], ["Herkunft", "aus dem Luftbild (Stand 05.03.2026)"]] }) && qmVon("lb-rasen") === "72 m²", JSON.stringify(sbRasen));
  pruefe("… ohne Flugdatum (etwa aus dem Zauberstab) nur „aus dem Luftbild“", gleich(sbWeg, { titel: "Weg", typ: "", zeilen: [["Fläche", qmVon("lb-weg")], ["Herkunft", "aus dem Luftbild"]] }), JSON.stringify(sbWeg));
  pruefe("… und ihr Etikett wie bei jeder Fläche („Rasen · 72 m²“)", pd.etikettText(objektNach(pLB, "lb-rasen")) === "Rasen · 72 m²", pd.etikettText(objektNach(pLB, "lb-rasen")));
}

// =========================================================================
abschnitt("P15 Legende");
// =========================================================================
{
  const p = planVon("Probeweg 5 (Beispielgarten)");
  const typenListe = pd.legendeVon(p).map((e) => e.typ);
  pruefe("nur die vorkommenden Typen, in der festen Folge, dann „noch offen“ und „Grundstück (amtlich)“", gleich(typenListe, ["haus", "garage", "ueberdachung", "gartenhaus", "gewaechshaus", "stellplatz", "terrasse", "weg", "pool", "beet", "rasen", "baum", "nachbarbaum", "hecke", "zaun", "offen", "grundstueck"]), typenListe.join(", "));
  pruefe("… die Folge ist STANDARD.legendeFolge, die Texte sind die Typnamen", gleich(typenListe.slice(0, -2), pd.STANDARD.legendeFolge.filter((t) => typenListe.includes(t))) && gleich(pd.legendeVon(p).slice(-3).map((e) => e.text), ["Zaun", "noch offen", "Grundstück (amtlich)"]) && pd.legendeVon(p).find((e) => e.typ === "nachbarbaum").text === "Nachbarbaum");
  pruefe("… mit der Art jedes Eintrags (für sein Symbol)", pd.legendeVon(p).every((e) => ["flaeche", "kreis", "linie"].includes(e.art)) && pd.legendeVon(p).find((e) => e.typ === "baum").art === "kreis" && pd.legendeVon(p).find((e) => e.typ === "zaun").art === "linie");
  const hof = pd.legendeVon(planVon("Hofweg 2 (zwei Flurstücke, Rest-Rasen)")).map((e) => e.typ);
  pruefe("ist nichts offen (Rest-Rasen), fehlt „noch offen“", !hof.includes("offen") && hof[hof.length - 1] === "grundstueck", hof.join(", "));
  const leer = pd.legendeVon(planVon("Probeweg 7 (leer)")).map((e) => e.text);
  pruefe("leerer Garten: nur „noch offen“ und „Grundstück (amtlich)“", gleich(leer, ["noch offen", "Grundstück (amtlich)"]), leer.join(", "));
  const fremd = { ...B.fernerGarten(0), objekte: [...B.fernerGarten(0).objekte, { id: "x", typ: "teich", art: "flaeche", coords: B.fernerGarten(0).objekte[0].coords }] };
  const lf = pd.legendeVon(pd.planAusGarten(fremd)).map((e) => e.text);
  pruefe("ein unbekannter Typ aus einer fremden Datei steht hinter den bekannten, unter seinem Namen", gleich(lf, ["Beet", "teich", "noch offen", "Grundstück (amtlich)"]), lf.join(", "));
  const fuss = pd.fussVon(p);
  pruefe("Fuß: „Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026“", gleich(fuss, ["Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026"]), JSON.stringify(fuss));
  const k1 = pd.planAusGarten(B.kaputterGarten(1)), k2 = pd.planAusGarten(B.kaputterGarten(2));
  pruefe("Objekte mit kaputten Zahlen: nicht gezeichnet, gezählt – „1 Objekt ließ sich nicht zeichnen.“ / „2 Objekte ließen sich nicht zeichnen.“", k1.fehlerhaft === 1 && k2.fehlerhaft === 2 && pd.fussVon(k1)[1] === "1 Objekt ließ sich nicht zeichnen." && pd.fussVon(k2)[1] === "2 Objekte ließen sich nicht zeichnen." && k2.objekte.length === 1, `${k1.fehlerhaft}/${k2.fehlerhaft}: ${JSON.stringify(pd.fussVon(k2))}`);
  const k3 = pd.planAusGarten(B.kaputterGarten(3));
  pruefe("… ihre Bilanz bleibt die des Gartens ohne sie (nichts scheitert), auch mit 3 kaputten", k3.fehlerhaft === 3 && k3.flaeche === 600 && k3.offenQm === planVon("Fernweg 1 (1 Objekt weit weg)").offenQm, `${k3.fehlerhaft}, ${k3.flaeche} m², offen ${k3.offenQm} m²`);
  const beide = pd.planAusGarten({ ...B.kaputterGarten(1), objekte: [...B.kaputterGarten(1).objekte, ...B.fernerGarten(3).objekte.filter((o) => o.id.startsWith("fern"))] });
  pruefe("Fuß mit beiden Sätzen: erst die kaputten, dann die weit weg", gleich(pd.fussVon(beide).slice(1), ["1 Objekt ließ sich nicht zeichnen.", "3 Objekte liegen weit außerhalb des Grundstücks und sind nicht gezeichnet."]), JSON.stringify(pd.fussVon(beide)));
}

// =========================================================================
abschnitt("P16 Kopf und Fuß");
// =========================================================================
{
  const p = planVon("Probeweg 5 (Beispielgarten)");
  pruefe("Kopf: Titel = Gartenname, Unterzeile „Bestandsplan · 836 m² · 16 % noch offen“", gleich(pd.kopfVon(p), { titel: "Probeweg 5", unterzeile: "Bestandsplan · 836 m² · 16 % noch offen" }), JSON.stringify(pd.kopfVon(p)));
  pruefe("schmal (unter 360 px): ohne „Bestandsplan · “", pd.kopfVon(p, { schmal: true }).unterzeile === "836 m² · 16 % noch offen", pd.kopfVon(p, { schmal: true }).unterzeile);
  const leer = planVon("Probeweg 7 (leer)");
  pruefe("leer: „Bestandsplan · 540 m² · noch leer“ (nicht „100 % noch offen“)", leer.leer === true && pd.kopfVon(leer).unterzeile === "Bestandsplan · 540 m² · noch leer", pd.kopfVon(leer).unterzeile);
  const hof = planVon("Hofweg 2 (zwei Flurstücke, Rest-Rasen)");
  pruefe("bei 0 % noch offen ohne den Prozent-Teil: „Bestandsplan · 8.094 m²“", pd.kopfVon(hof).unterzeile === "Bestandsplan · 8.094 m²", pd.kopfVon(hof).unterzeile);
  pruefe("amtliche Fläche nur, wenn sie abweicht: 838 neben 836 – bei 540 neben 540 nicht", p.amtlich === 838 && leer.amtlich === null && pd.fussVon(leer)[0] === "Grundstück 540 m² · geändert am 18.12.2026", `${p.amtlich} / ${leer.amtlich} · ${pd.fussVon(leer)[0]}`);
  pruefe("das Wort „Stand“ steht weder im Kopf noch im Fuß – nur im Steckbrief (für das Datum der Daten)", ![...PLAENE.values()].some((plan) => JSON.stringify(pd.kopfVon(plan)).includes("Stand") || pd.fussVon(plan).some((t) => t.includes("Stand"))) && pd.steckbriefVon(p.objekte.find((o) => o.typ === "garage"), p).zeilen.some(([, w]) => w.includes("Stand 15.10.2024")));
  pruefe("das Änderungsdatum wie in „Meine Gärten“ (toLocaleDateString)", pd.fussVon(p)[0].endsWith("geändert am " + new Date(B.beispielGarten().geaendert).toLocaleDateString("de-DE")));
  pruefe("Hinweis auf offene Vorschläge: „4 Vorschläge noch nicht geprüft – nicht im Plan.“; einer: Einzahl; keine: null", pd.hinweisVorschlaege(planVon("Probeweg 13 (4 Vorschläge)")) === "4 Vorschläge noch nicht geprüft – nicht im Plan." && pd.hinweisVorschlaege({ vorschlaegeOffen: 1 }) === "1 Vorschlag noch nicht geprüft – nicht im Plan." && pd.hinweisVorschlaege(p) === null);
  pruefe("für Vorlese-Programme: „Bestandsplan Probeweg 5: 23 Objekte, 836 m²“; leer „… noch leer, 540 m²“", pd.vorleseText(p) === "Bestandsplan Probeweg 5: 23 Objekte, 836 m²" && pd.vorleseText(leer) === "Bestandsplan Probeweg 7: noch leer, 540 m²", `${pd.vorleseText(p)} | ${pd.vorleseText(leer)}`);
}

// =========================================================================
abschnitt("P17 Rechenzeit");
// =========================================================================
{
  // Je Garten: einmal zum Aufwärmen, dann 5 Läufe – geprüft wird der
  // langsamste.
  const miss = (g) => {
    pd.planAusGarten(g);
    const zeiten = [];
    for (let i = 0; i < 5; i++) {
      const t0 = performance.now();
      pd.planAusGarten(g);
      zeiten.push(performance.now() - t0);
    }
    zeiten.sort((a, b) => a - b);
    return { langsamster: zeiten[4], mitte: zeiten[2] };
  };
  for (const [name, g] of [["groß (95 m × 95 m, 300 Objekte, Rest-Rasen)", B.grosserGarten(true)], ["groß (95 m × 95 m, 300 Objekte, ohne Rest-Rasen)", B.grosserGarten(false)], ["Lochweg 1 (95 m × 95 m, 301 Objekte, 100 Löcher)", B.lochGarten()]]) {
    const t = miss(g);
    pruefe(`${name}: höchstens 200 ms`, t.langsamster <= 200, `langsamster ${t.langsamster.toFixed(0)} ms, Mitte ${t.mitte.toFixed(0)} ms`);
  }
  const t = miss(B.riesigerGarten());
  pruefe("riesig (200 m × 200 m, 1000 Objekte, Rest-Rasen): höchstens 300 ms", t.langsamster <= 300, `langsamster ${t.langsamster.toFixed(0)} ms, Mitte ${t.mitte.toFixed(0)} ms`);
  const r = planVon("riesig (1000 Objekte)");
  pruefe("… dabei alle 1000 Objekte auf dem Blatt", r.objekte.length === 1000 && r.ausserhalb === 0 && r.fehlerhaft === 0, `${r.objekte.length} Objekte`);
}

// =========================================================================
abschnitt("P18 STANDARD");
// =========================================================================
{
  // Genau die Werte aus Abschnitt 4.8 des Bauplans (mit den Änderungen nach
  // der Rückmeldung D7: Ruckeln am iPhone) – ohne „ersatzTypen“: Den Ersatz
  // für den Nachbarbaum braucht es seit dem Einbau nicht mehr (Stufe E3,
  // typen.js kennt ihn).
  const SOLL = {
    umgebungM: 15, randM: 1, nordOben: true, heckeBreiteM: 0.8, zaunBreiteM: 0.15,
    linieTrefferPx: 10, linieGenauPx: 4, zugAbPx: { touch: 8, pen: 5, mouse: 3 },
    durchmesser: "Ø",
    schrift: {
      skizze: { familie: '"Caveat Variable", cursive', etikett: [19, 500], klein: [15.5, 500], zahl: [16, 500] },
      sauber: { familie: '"Geist Variable", system-ui, sans-serif', etikett: [12.5, 500], klein: [11, 400], zahl: [11, 500] },
    },
    schriftWartenMs: 2000,
    legendeFolge: ["haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus", "stellplatz", "terrasse", "weg", "pool", "beet", "rasen", "baum", "nachbarbaum", "hecke", "zaun"],
    papier: { skizze: "#f5efe0", sauber: "#fbfaf7" }, offenSauber: "#e3e6ea", auswahlFarbe: "#16a34a",
    // Nach der Rückmeldung D7 (Ruckeln am iPhone): Kulisse 240 statt 120 px
    // (bei sehr vielen Objekten im Bild weiter 120 px), Körnung „kachel“
    // statt „filter“ (keine SVG-Filter, kein Mischmodus)
    etikettRandPx: 26, kulissePx: 240, kulisseDichtPx: 120, nachzeichnenImZugMs: 120, vereinfachtUnterPxJeM: 3, koernung: "kachel",
    stilBeimStart: "skizze", einpassenHoechstensPxJeM: 60, zoomFaktor: 6, zoomBisPxJeM: 80, gesteSpielraum: [0.85, 1.15],
    tastenZoom: 1.5, mausradZoom: 1.2,
    lageBreit: "(min-width: 900px) and (min-height: 560px)", lageQuer: "(orientation: landscape)",
    zoomHinweisMs: 2400, ladeHinweisAbMs: 300, knopfMindestPx: 44,
  };
  const schluessel = (o) => Object.keys(o).sort().join(",");
  const tiefGleich = (a, b) => gleich(a, b) && (typeof a !== "object" || a === null || (schluessel(a) === schluessel(b) && Object.keys(a).every((k) => tiefGleich(a[k], b[k]))));
  pruefe("alle Werte aus Abschnitt 4.8 vorhanden – genau diese, mit genau diesen Werten", tiefGleich(pd.STANDARD, SOLL), Object.keys(SOLL).filter((k) => !gleich(pd.STANDARD[k], SOLL[k])).join(", "));
  const alleGefroren = (o) => Object.isFrozen(o) && Object.values(o).every((w) => typeof w !== "object" || w === null || alleGefroren(w));
  pruefe("eingefroren – bis in jede Ebene (auch Listen und innere Objekte)", alleGefroren(pd.STANDARD));
  let geaendert = false;
  try {
    pd.STANDARD.schrift.skizze.etikett[0] = 99;
    pd.STANDARD.randM = 5;
  } catch {
    // Im strengen Modus wirft das Ändern einen Fehler – gut so.
  }
  geaendert = pd.STANDARD.schrift.skizze.etikett[0] !== 19 || pd.STANDARD.randM !== 1;
  pruefe("… ein Versuch, einen Wert zu ändern, ändert nichts", !geaendert);
  pruefe("Umgebung wie das Höhenmodell (RAND_M in hoehen.js: 15 m), Antippen wie der Editor (LINIEN_TREFFER_PX 10, LINIE_GENAU_PX 4)", /export const RAND_M = 15;/.test(readFileSync(new URL("../src/hoehen.js", import.meta.url), "utf8")) && /const LINIEN_TREFFER_PX = 10;/.test(readFileSync(new URL("../src/editor.js", import.meta.url), "utf8")) && /const LINIE_GENAU_PX = 4;/.test(readFileSync(new URL("../src/editor.js", import.meta.url), "utf8")));
}

// =========================================================================
abschnitt("Weitere Fälle");
// =========================================================================
{
  const p = planVon("Probeweg 5 (Beispielgarten)");
  pruefe("Häuser der Nachbarn: standardmäßig keine auf dem Blatt und keine in der Legende", gleich(p.nachbarhaeuser, []) && !pd.legendeVon(p).some((e) => e.typ === "nachbarhaus"));
  const G = B.ort(451200, 5744700);
  const nachbar = G.ringUtm(B.R(-12, 5, -3, 15)), weitWeg = G.ringUtm(B.R(500, 5, 510, 15));
  const mitNachbarn = pd.planAusGarten(B.beispielGarten(), { nachbarhaeuser: [nachbar, { ring25832: weitWeg }] });
  const tipp = pd.objektBei(mitNachbarn, pd.blattPunkt(mitNachbarn, G.punkt(-7, 10)), 8);
  pruefe("… mitgegeben: das nahe Haus kommt aufs Blatt (das ferne nicht), in die Legende und in den Steckbrief beim Antippen", mitNachbarn.nachbarhaeuser.length === 1 && pd.legendeVon(mitNachbarn).some((e) => e.text === "Nachbarhaus") && tipp && tipp.nachbarhaus === true && pd.steckbriefVon(tipp, mitNachbarn).titel === "Nachbarhaus", `${mitNachbarn.nachbarhaeuser.length} Haus/Häuser`);
  pruefe("… und es ändert weder die Zahlen noch den Rahmen", mitNachbarn.flaeche === p.flaeche && mitNachbarn.offenQm === p.offenQm && gleich(mitNachbarn.rahmen, p.rahmen));
  const zwei = planVon("Hofweg 2 (zwei Flurstücke, Rest-Rasen)");
  pruefe("zwei Flurstücke: zusammen ein Grundstück (ein Vieleck), dazu jedes Flurstück einzeln mit seiner Kennung", zwei.grundstueck.length === 1 && zwei.flurstuecke.length === 2 && zwei.flurstuecke.every((f, i) => f.id === B.hofGarten().flurstuecke[i].id) && etwa(formQm(zwei.grundstueck), formQm(zwei.flurstuecke.map((f) => [f.ring])), 0.01), `${zwei.grundstueck.length} Vieleck(e), ${z(formQm(zwei.grundstueck), 1)} m²`);
  const hecke = p.objekte.find((o) => o.typ === "hecke" && !o.name), zaun = p.objekte.find((o) => o.typ === "zaun");
  const ohneBreite = pd.planAusGarten({ ...B.beispielGarten(), objekte: B.beispielGarten().objekte.map((o) => (o.typ === "hecke" ? (({ breite, ...rest }) => rest)(o) : o)) });
  pruefe("gezeichnete Breite: Hecke so breit, wie sie ist (0,9 m), ohne Angabe 0,8 m; ein Zaun 0,15 m", hecke.zeichenBreite === 0.9 && ohneBreite.objekte.filter((o) => o.typ === "hecke").every((o) => o.zeichenBreite === 0.8 && o.breite === undefined) && zaun.zeichenBreite === 0.15);
  // Aus der Hecke wurde ein Zaun (Zeile „Typ“ im Editor): Er trägt ihre
  // Breite noch, sie zählt aber nicht – ein dünner Zaun wie jeder andere.
  const umgestellt = pd.planAusGarten({ ...B.beispielGarten(), objekte: B.beispielGarten().objekte.map((o) => (o.typ === "hecke" ? { ...o, typ: "zaun", breite: 2.5 } : o)) });
  const zaeune = umgestellt.objekte.filter((o) => o.typ === "zaun");
  const zaunAlt = zaeune.find((o) => o.id === hecke.id);
  pruefe("aus einer 2,5 m breiten Hecke wurde ein Zaun: gezeichnet dünn (0,15 m), der Steckbrief nennt keine Breite", zaeune.length > 1 && zaeune.every((o) => o.zeichenBreite === 0.15 && o.breite === undefined) && !pd.steckbriefVon(zaunAlt, umgestellt).zeilen.some(([n]) => n === "Breite") && etwa(zaunAlt.umriss.x2 - zaunAlt.umriss.x1, hecke.umriss.x2 - hecke.umriss.x1 - 0.9 + 0.15, 1e-6), JSON.stringify(pd.steckbriefVon(zaunAlt, umgestellt).zeilen));
  pruefe("die Hecke selbst: der Steckbrief nennt ihre Breite („0,9 m“) wie bisher; ohne Angabe keine", pd.steckbriefVon(hecke, p).zeilen.some(([n, wert]) => n === "Breite" && wert === "0,9 m") && ohneBreite.objekte.filter((o) => o.typ === "hecke").every((o) => !pd.steckbriefVon(o, ohneBreite).zeilen.some(([n]) => n === "Breite")));
  // Die Zahl steht nur in typen.js – weder plandaten.js noch editor.js hat
  // eine eigene (Kommentare zählen nicht).
  const ohneKommentare = (datei) => readFileSync(new URL("../src/" + datei, import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
  const eigeneZahl = ["plandaten.js", "editor.js"].filter((d) => /heck\w*breite\w*\s*[:=]\s*\d/i.test(ohneKommentare(d)));
  pruefe("die Breite ohne Angabe (0,8 m) steht an EINER Stelle: HECKE_BREITE_M in typen.js – Planansicht und Editor haben keine eigene Zahl dafür", typen.HECKE_BREITE_M === 0.8 && pd.STANDARD.heckeBreiteM === typen.HECKE_BREITE_M && eigeneZahl.length === 0, eigeneZahl.join(", "));
  const jedes = [...PLAENE.values()].every((plan) => plan.objekte.every((o) => ["id", "typ", "art", "typName", "rang", "umriss", "flaeche"].every((k) => k in o) && (o.art !== "kreis" || (o.mitte && o.radius > 0 && o.durchmesser === 2 * o.radius)) && (o.art !== "linie" || (o.punkte.length >= 2 && o.laenge > 0)) && (o.art !== "flaeche" || (o.form.length > 0 && o.gruppe))));
  pruefe("jedes Objekt jedes Plans trägt die Felder aus Abschnitt 3.3 (Kennung, Typ, Art, Typname, Rang, Umriss, Fläche; je Art Form, Mitte und Radius oder Punkte und Länge)", jedes);
  const unbekannt = pd.planAusGarten({ ...B.fernerGarten(0), objekte: [...B.fernerGarten(0).objekte, { id: "x", typ: "teich", art: "flaeche", coords: B.fernerGarten(0).objekte[0].coords }] }).objekte.find((o) => o.id === "x");
  pruefe("ein unbekannter Typ heißt, wie er in der Datei steht, und liegt in der Mitte der Stapelfolge (wie im Editor)", unbekannt.typName === "teich" && unbekannt.rang === 2 && pd.etikettText(unbekannt) === "teich · 24 m²", `${unbekannt.typName}, Rang ${unbekannt.rang}, ${pd.etikettText(unbekannt)}`);
  const mitEigenschaften = pd.planAusGarten({ ...B.fernerGarten(0), objekte: ["constructor", "toString"].map((typ, i) => ({ id: "e" + i, typ, art: "flaeche", coords: B.fernerGarten(0).objekte[0].coords })) });
  const eigenschaften = mitEigenschaften.objekte;
  pruefe("ein Typ mit dem Namen einer eingebauten Eigenschaft („constructor“, „toString“) bleibt ein unbekannter Typ: heißt so und liegt in der Mitte", eigenschaften.length === 2 && eigenschaften.every((o) => o.typName === o.typ && o.rang === 2) && pd.legendeVon(mitEigenschaften).some((e) => e.typ === "constructor" && e.text === "constructor"), eigenschaften.map((o) => `${o.typName} ${o.rang}`).join(", "));
  const ohneObjekte = pd.planAusGarten({ ...B.leererGarten(), objekte: undefined });
  pruefe("ein Garten ganz ohne Liste der Objekte: leer, kein Absturz", ohneObjekte.leer === true && ohneObjekte.objekte.length === 0 && ohneObjekte.offenQm === 540);
  pruefe("planAusGarten ohne Garten oder ohne Flurstücke: { fehler: \"kein-umriss\" }", gleich(pd.planAusGarten(null), { fehler: "kein-umriss" }) && gleich(pd.planAusGarten({ flurstuecke: [] }), { fehler: "kein-umriss" }));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
