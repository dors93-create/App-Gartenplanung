// =========================================================================
// Test des Bausteins src/pruefung.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Der Ablauf der Prüfung der Vorschläge, so wie ihn der Editor und die
// Prüf-Karte benutzen. Geprüft:
//   - „Stimmt“ (das Objekt kommt mit Herkunft und Höhe in den Plan, die
//     Antwort steht unter „erledigt“), „Gibt es nicht“, „Alle n übernehmen“
//     (nur Runde 1, auch zwei Bäume mit überlappender Krone), der Knopf nur
//     ab zwei;
//   - das Ende von „Ändern“: nichts geändert → „stimmt“, geändert →
//     „geaendert“, gelöscht → „gibt-es-nicht“; eine kleine Korrektur lässt
//     den Vorschlag eines Baums mit überlappender Krone NICHT verschwinden
//     (der Fehler aus dem ersten Bau) – wohl aber einen Vorschlag, auf den
//     das Objekt gezogen wurde; einen Nachbarbaum macht von Hand nur ein
//     Baum über seinem Stamm überflüssig, kein kleiner Baum unter seiner
//     Krone;
//   - was von Hand geändert ist (neu, gezogen; nicht: Name, Typ, Löschen,
//     Rest-Rasen) und welche Vorschläge es überflüssig macht;
//   - welcher Vorschlag als nächster kommt (in der Ladung, am Ende wieder von
//     vorn, Runde 1 → Runde 2, Zehner für Zehner, „Überspringen“);
//   - die Zahlen der Statuszeile (nach einer Antwort auf den letzten nicht
//     „Vorschlag 9 von 8“) und der Hinweis am Ende;
//   - was „Rückgängig“ und „Wiederholen“ an den Vorschlägen ändern (welche
//     Antwort zurückkam – auch, wenn dabei ein entfallener Vorschlag mitkam);
//   - Teil B (Rasen und Wege, Fahrplan-Schritt 4): dieselbe Prüfung mit dem
//     Baustein T = flaechenvorschlaege.js (pruefungMit) – „Alle n
//     übernehmen“ nur für sichere Rasen (F1), nie Befestigtes oder Pool
//     (F2), jedes Rasen-Stück ein eigenes Objekt (F6); Herkunft und Stand
//     (das Flugdatum, nie ein Ersatz); die Runden; „Rückgängig“ findet die
//     Antwort eines L-förmigen Wegs wieder (mit T.ortVon – mit dem Baustein
//     von Teil A nicht); was von Hand gezeichnet ist und der Rest-Rasen;
//     die Statuszeile auch in der kurzen Form; der Hinweis am Ende.
// Aufruf: npm test (oder node tests/pruefung.test.mjs)
// =========================================================================
import proj4 from "proj4";

const R = await import(new URL("../src/pruefung.js", import.meta.url).href);
const V = await import(new URL("../src/vorschlaege.js", import.meta.url).href);
const FV = await import(new URL("../src/flaechenvorschlaege.js", import.meta.url).href);
const M = await import(new URL("../src/messen.js", import.meta.url).href);

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const kopie = (x) => JSON.parse(JSON.stringify(x));
const text = (x) => JSON.stringify(x);

// -------------------------------------------------------------------------
// Bausteine: örtliche Meter auf dem erfundenen Grundstück (40 m × 30 m bei
// Rheda-Wiedenbrück, wie im Browser-Test), umgerechnet wie in der App.
// -------------------------------------------------------------------------
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const OST0 = 451000, NORD0 = 5744500;
const P = (x, y) => proj4("EPSG:25832", "EPSG:4326", [OST0 + x, NORD0 + y]);
const ring = (x0, y0, x1, y1) => [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), P(x0, y0)];
const H = { quelle: "hoehenmodell", stand: "2024-06-29" };
const vor = (id, rang, sicherheit, merkmale, objekt, quelle = "hoehenmodell") => ({ id, rang, quelle, sicherheit, merkmale, objekt });
const baumV = (id, rang, x, y, radius, mehr = {}) => vor(id, rang, mehr.sicherheit ?? 0.85, mehr.merkmale || [], { typ: mehr.typ || "baum", art: "kreis", center: P(x, y), radius, hoehe: mehr.hoehe ?? 8, herkunft: H });
const neueIds = () => { let n = 0; return () => "neu-" + ++n; };

// Ein Garten mit sieben Vorschlägen – Runde 1: 1 bis 3, Runde 2: 4 bis 7.
// Der Baum Nr. 2 und der Nachbarbaum Nr. 5 haben überlappende Kronen: Die
// Mitte des Baums liegt in der Krone des Nachbarbaums. Übernommen und von
// Hand verschoben, schlösse der Nachbarbaum darum den Baum aus (siehe
// entfallenDurch) – umgekehrt nicht: Den Nachbarbaum macht von Hand nur ein
// Baum überflüssig, in dem sein Stamm (seine Mitte) liegt.
const SIEBEN = () => [
  vor("v-garage", 1, 1, [], { typ: "garage", art: "flaeche", coords: ring(5, 5, 11, 11), herkunft: { quelle: "kataster", stand: "2024-10-15" } }, "kataster"),
  baumV("v-baum", 2, 36, 27.5, 3.5),
  vor("v-hecke", 3, 0.8, ["innen"], { typ: "hecke", art: "linie", coords: [P(39, 4.5), P(39, 21.5)], hoehe: 1.4, breite: 1.5, herkunft: H }),
  baumV("v-grenzbaum", 4, 20, 30.3, 2.75, { merkmale: ["nachbar", "an-grenze"], sicherheit: 0.75 }),
  baumV("v-nachbar", 5, 37, 31.5, 5, { typ: "nachbarbaum", merkmale: ["nachbar"], sicherheit: 0.7, hoehe: 9 }),
  vor("v-haeuschen", 6, 0.55, [], { typ: "gartenhaus", art: "flaeche", coords: ring(30.5, 7.75, 33.5, 10.25), hoehe: 2.4, herkunft: H }),
  baumV("v-kegel", 7, 24, 9, 2, { sicherheit: 0.5, hoehe: 4.5 }),
];
const zustand = (offen = SIEBEN(), objekte = [], erledigt = []) => ({ objekte, vorschlaege: { stand: "2024-06-29", genau: "fein", offen, erledigt } });
const ranks = (offen) => offen.map((v) => v.rang).join(",");

// Die Annahmen über die Runden stimmen (sonst prüfte der Rest das Falsche).
{
  const l = V.ladung(SIEBEN());
  pruefe("Vorbereitung: Runde 1 sind Nr. 1 bis 3 (Kataster, sicherer Baum, Hecke auf der eigenen Seite)", l.runde === 1 && text(l.ids) === text(["v-garage", "v-baum", "v-hecke"]), text(l));
  const vb = SIEBEN()[1], vn = SIEBEN()[4];
  pruefe("Vorbereitung: Der Nachbarbaum Nr. 5 schlösse nach entfallenDurch den Baum Nr. 2 aus (die Mitte des Baums liegt in der Krone des Nachbarbaums)", V.entfallenDurch([vb], [V.alsObjekt(vn, "x")]).length === 0);
  pruefe("Vorbereitung: … umgekehrt nicht – sein Stamm liegt nicht im Baum Nr. 2 (von Hand macht nur ein Baum über seinem Stamm einen Nachbarbaum überflüssig)", V.entfallenDurch([vn], [V.alsObjekt(vb, "x")]).length === 1);
}

// -------------------------------------------------------------------------
// 1. „Stimmt“, „Gibt es nicht“, „Alle n übernehmen“
// -------------------------------------------------------------------------
{
  const z = zustand();
  const vorher = text(z);
  const r = R.uebernimm(z, "v-baum", "stimmt", neueIds());
  const o = r && r.objekt;
  pruefe("„Stimmt“: Der Baum kommt in den Plan – mit neuer Kennung, Typ, Form, Höhe und Herkunft (Höhenmodell, Juni 2024), ohne Feld „vorschlag“", !!o && o.id === "neu-1" && o.typ === "baum" && o.art === "kreis" && o.radius === 3.5 && o.hoehe === 8 && text(o.herkunft) === text(H) && !("vorschlag" in o) && r.objekte.length === 1, text(o));
  const e = r.vorschlaege.erledigt[0];
  pruefe("… er ist nicht mehr offen und steht unter „erledigt“ (Typ, Ort, „stimmt“, Stand)", ranks(r.vorschlaege.offen) === "1,3,4,5,6,7" && r.vorschlaege.erledigt.length === 1 && e.typ === "baum" && e.antwort === "stimmt" && e.stand === "2024-06-29" && text(e.ort) === text(P(36, 27.5)), text(e));
  pruefe("… der alte Zustand bleibt unverändert", text(z) === vorher);
  pruefe("Ein Vorschlag, der nicht offen ist: null", R.uebernimm(z, "v-gibt-es-nicht", "stimmt", neueIds()) === null);
  const w = R.verwirf(z, "v-hecke");
  pruefe("„Gibt es nicht“: nicht mehr offen, unter „erledigt“ mit „gibt-es-nicht“ – der Plan bleibt", ranks(w.vorschlaege.offen) === "1,2,4,5,6,7" && w.vorschlaege.erledigt[0].antwort === "gibt-es-nicht" && w.vorschlaege.erledigt[0].typ === "hecke" && w.objekte.length === 0);
}
{
  pruefe("„Alle n übernehmen“ gibt es in Runde 1 ab zwei offenen (hier 3)", R.alleAnzahl(SIEBEN()) === 3);
  pruefe("… nicht bei nur einem offenen in Runde 1 (dann wäre er dasselbe wie „Stimmt“)", R.alleAnzahl(SIEBEN().filter((v) => v.rang !== 1 && v.rang !== 2)) === 0);
  pruefe("… und nicht in Runde 2", R.alleAnzahl(SIEBEN().filter((v) => v.rang > 3)) === 0);
  // Zwei Bäume mit überlappender Krone in Runde 1: Beide kommen in den Plan.
  const zwei = [baumV("a", 1, 10, 15, 4), baumV("b", 2, 12, 15, 4), baumV("c", 11, 30, 20, 3, { merkmale: ["nachbar", "an-grenze"] })];
  const r = R.alleUebernehmen(zustand(zwei), neueIds());
  pruefe("„Alle 2 übernehmen“: beide Bäume – obwohl sich ihre Kronen überlappen – in der Folge ihrer Nummern; der Vorschlag aus Runde 2 bleibt offen", r.anzahl === 2 && r.objekte.length === 2 && text(r.objekte.map((o) => o.center)) === text([P(10, 15), P(12, 15)]) && ranks(r.vorschlaege.offen) === "11" && r.vorschlaege.erledigt.every((e) => e.antwort === "stimmt"), text({ anzahl: r.anzahl, offen: ranks(r.vorschlaege.offen) }));
  pruefe("… in Runde 2 gibt es nichts „alle“ zu übernehmen (null)", R.alleUebernehmen(zustand(SIEBEN().filter((v) => v.rang > 3)), neueIds()) === null);
}

// -------------------------------------------------------------------------
// 2. Das Ende von „Ändern“
// -------------------------------------------------------------------------
{
  const z0 = zustand();
  // Anfang: wie „Stimmt“, mit der vorläufigen Antwort „geaendert“
  const start = R.uebernimm(z0, "v-baum", "geaendert", neueIds());
  const vb = z0.vorschlaege.offen.find((v) => v.id === "v-baum");
  const ende = (objekte, loeschen = false) => R.schliesseAenderung({ objekte, vorschlaegeVorher: z0.vorschlaege, vorschlag: vb, objektId: start.objekt.id, loeschen });
  pruefe("Anfang von „Ändern“: Das Objekt ist schon im Plan, der Vorschlag nicht mehr offen (vorläufig „geaendert“) – nach einem Neuladen stünde er nicht doppelt da", start.objekte.length === 1 && !start.vorschlaege.offen.some((v) => v.id === "v-baum") && start.vorschlaege.erledigt[0].antwort === "geaendert");

  const nichts = ende(kopie(start.objekte));
  pruefe("Nichts geändert, „Fertig“: Antwort „stimmt“ (Statuszeile „Übernommen“)", nichts.art === "stimmt" && nichts.vorschlaege.erledigt.length === 1 && nichts.vorschlaege.erledigt[0].antwort === "stimmt" && nichts.objekte.length === 1, text(nichts.vorschlaege.erledigt));

  // Eine kleine Korrektur: 30 cm größer – die Krone überlappt weiter die des
  // Nachbarbaums Nr. 5.
  const klein = kopie(start.objekte);
  klein[0].radius = 3.8;
  const k = ende(klein);
  pruefe("Kleine Korrektur (Krone 30 cm größer): Antwort „geaendert“ – und der Nachbarbaum Nr. 5 mit überlappender Krone bleibt offen (der Fehler aus dem ersten Bau: er verschwand still)", k.art === "geaendert" && k.vorschlaege.erledigt[0].antwort === "geaendert" && k.vorschlaege.offen.some((v) => v.id === "v-nachbar") && ranks(k.vorschlaege.offen) === "1,3,4,5,6,7", ranks(k.vorschlaege.offen));
  // Umgekehrt: „Ändern“ auf den Nachbarbaum Nr. 5. Seine Krone deckte die
  // Mitte des Baums Nr. 2 schon vorher – eine kleine Korrektur (30 cm
  // größer) lässt Nr. 2 darum offen.
  const vn = z0.vorschlaege.offen.find((v) => v.id === "v-nachbar");
  const startN = R.uebernimm(z0, "v-nachbar", "geaendert", neueIds());
  const kleinN = kopie(startN.objekte);
  kleinN[0].radius = 5.3;
  const kN = R.schliesseAenderung({ objekte: kleinN, vorschlaegeVorher: z0.vorschlaege, vorschlag: vn, objektId: startN.objekt.id });
  const ohneSchutz = V.entfallenDurch(z0.vorschlaege.offen.filter((v) => v.id !== "v-nachbar"), [kleinN[0]]);
  pruefe("… ebenso umgekehrt: „Ändern“ auf den Nachbarbaum Nr. 5, Krone 30 cm größer – der Baum Nr. 2, dessen Mitte schon vorher in dieser Krone lag, bleibt offen", kN.art === "geaendert" && kN.vorschlaege.offen.some((v) => v.id === "v-baum") && ranks(kN.vorschlaege.offen) === "1,2,3,4,6,7", ranks(kN.vorschlaege.offen));
  pruefe("… (Gegenprobe: entfallenDurch allein hätte ihn entfernt – die Prüfung oben ist nicht blind)", !ohneSchutz.some((v) => v.id === "v-baum"));
  // Auch ein Name ist eine Änderung, ebenso ein anderer Typ (Nachbarbaum).
  const benannt = kopie(start.objekte);
  benannt[0].name = "Walnuss";
  const umgestellt = kopie(start.objekte);
  umgestellt[0].typ = "nachbarbaum";
  const kn = ende(benannt), ku = ende(umgestellt);
  pruefe("Ein Name oder ein anderer Typ (Nachbarbaum) gilt als „geaendert“ – auch dann bleibt der Nachbarbaum Nr. 5 offen", kn.art === "geaendert" && ku.art === "geaendert" && kn.vorschlaege.offen.some((v) => v.id === "v-nachbar") && ku.vorschlaege.offen.some((v) => v.id === "v-nachbar"));
  // Weit gezogen – auf den Kegelbaum Nr. 7: Der ist jetzt abgedeckt.
  const weit = kopie(start.objekte);
  weit[0].center = P(24.5, 9.5);
  const kw = ende(weit);
  pruefe("Auf einen anderen Vorschlag gezogen (den Baum Nr. 7): der entfällt (ohne Antwort) – der Nachbarbaum Nr. 5 ist frei und bleibt", kw.art === "geaendert" && !kw.vorschlaege.offen.some((v) => v.id === "v-kegel") && kw.vorschlaege.offen.some((v) => v.id === "v-nachbar") && kw.vorschlaege.erledigt.length === 1, ranks(kw.vorschlaege.offen));
  const weg = ende(kopie(start.objekte), true);
  pruefe("„Ändern“, dann „Löschen“: Das Objekt ist weg, die Antwort „gibt-es-nicht“ (Statuszeile „Gelöscht“)", weg.art === "geloescht" && weg.objekte.length === 0 && weg.vorschlaege.erledigt[0].antwort === "gibt-es-nicht" && ranks(weg.vorschlaege.offen) === "1,3,4,5,6,7");
  pruefe("… der Zustand vor „Ändern“ bleibt unverändert", z0.vorschlaege.offen.length === 7 && z0.vorschlaege.erledigt.length === 0);
}

// -------------------------------------------------------------------------
// 3. Von Hand gezeichnet oder geändert
// -------------------------------------------------------------------------
{
  const haus = { id: "haus", typ: "haus", art: "flaeche", coords: ring(4, 17, 15, 26) };
  const baum = { id: "b1", typ: "baum", art: "kreis", center: P(10, 10), radius: 3 };
  const rest = { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: [[ring(0, 0, 40, 30)]] };
  const vorher = [haus, baum, rest];
  const neu = { id: "b2", typ: "baum", art: "kreis", center: P(20, 20), radius: 2 };
  const gezogen = { ...baum, center: P(11, 10) };
  const nachher = [{ ...haus, name: "Wohnhaus", typ: "garage" }, gezogen, { ...rest, multi: [[ring(0, 0, 39, 30)]] }, neu];
  const a = R.handAenderungen(vorher, nachher);
  pruefe("Von Hand: der neue Baum (vorher null) und der gezogene – nicht das Haus mit neuem Namen und Typ, nicht der Rest-Rasen", a.length === 2 && a[0].vorher && a[0].vorher.id === "b1" && a[0].nachher.id === "b1" && a[1].vorher === null && a[1].nachher.id === "b2", text(a.map((x) => [x.vorher && x.vorher.id, x.nachher.id])));
  pruefe("Ein gelöschtes Objekt ist keine Änderung, die etwas abdeckt", R.handAenderungen(vorher, [haus, rest]).length === 0);
}
{
  const offen = SIEBEN();
  const baumHand = { id: "h1", typ: "baum", art: "kreis", center: P(24.3, 9.2), radius: 2.5 };
  pruefe("Ein Baum, von Hand auf den Vorschlag Nr. 7 gesetzt: der entfällt", ranks(R.ohneEntfallene(offen, [{ vorher: null, nachher: baumHand }])) === "1,2,3,4,5,6");
  const haeuschenHand = { id: "h2", typ: "gartenhaus", art: "flaeche", coords: ring(30, 7.5, 34, 10.5) };
  pruefe("Ein Gartenhaus, von Hand über den Vorschlag Nr. 6 gezeichnet: der entfällt", ranks(R.ohneEntfallene(offen, [{ vorher: null, nachher: haeuschenHand }])) === "1,2,3,4,5,7");
  const zaun = { id: "h3", typ: "zaun", art: "linie", coords: [P(39.5, 3), P(39.5, 23)] };
  pruefe("Ein Zaun, von Hand an der Hecke Nr. 3 entlang: die entfällt", ranks(R.ohneEntfallene(offen, [{ vorher: null, nachher: zaun }])) === "1,2,4,5,6,7");
  // Der übernommene Baum Nr. 2 (überlappt den Nachbarbaum Nr. 5) – danach
  // von Hand ein wenig verschoben: Der Nachbarbaum bleibt.
  const uebernommen = V.alsObjekt(offen[1], "b-ueb");
  const rest = offen.filter((v) => v.id !== "v-baum");
  const etwas = { ...uebernommen, center: P(36.2, 27.4) };
  pruefe("Ein übernommener Baum, der den Nachbarbaum Nr. 5 schon überlappte, wird ein wenig verschoben: Nr. 5 bleibt offen", R.ohneEntfallene(rest, [{ vorher: uebernommen, nachher: etwas }]).some((v) => v.id === "v-nachbar"));
  const fern = { ...uebernommen, center: P(30, 20) };
  const zurueck = { ...uebernommen, center: P(36, 27.5) };
  const nachFern = R.ohneEntfallene(rest, [{ vorher: uebernommen, nachher: fern }]);
  const nachZurueck = R.ohneEntfallene(nachFern, [{ vorher: fern, nachher: zurueck }]);
  pruefe("… weit weg gezogen und wieder zurück: Nr. 5 bleibt offen – ein eigener Baum unter seiner Krone deckt seinen Stamm nicht (Fund der Prüfung von Schritt 2)", nachFern.some((v) => v.id === "v-nachbar") && nachZurueck.some((v) => v.id === "v-nachbar"));
  // Umgekehrt: der übernommene Nachbarbaum Nr. 5 – seine Krone deckt die
  // Mitte des Baums Nr. 2.
  const nachbarUeb = V.alsObjekt(offen[4], "n-ueb");
  const restN = offen.filter((v) => v.id !== "v-nachbar");
  const etwasN = { ...nachbarUeb, center: P(37.2, 31.4) };
  pruefe("Ein übernommener Nachbarbaum, dessen Krone die Mitte des Baums Nr. 2 schon deckte, wird ein wenig verschoben: Nr. 2 bleibt offen", R.ohneEntfallene(restN, [{ vorher: nachbarUeb, nachher: etwasN }]).some((v) => v.id === "v-baum"));
  const fernN = { ...nachbarUeb, center: P(30, 45) };
  const zurueckN = { ...nachbarUeb, center: P(37, 31.5) };
  const nachFernN = R.ohneEntfallene(restN, [{ vorher: nachbarUeb, nachher: fernN }]);
  const nachZurueckN = R.ohneEntfallene(nachFernN, [{ vorher: fernN, nachher: zurueckN }]);
  pruefe("… weit weg gezogen (Nr. 2 bleibt) und wieder auf ihn zurück: Jetzt deckt die Änderung ihn neu ab – er entfällt", nachFernN.some((v) => v.id === "v-baum") && !nachZurueckN.some((v) => v.id === "v-baum"));
  // Ein kleiner eigener Baum, von Hand unter die hereinragende Krone des
  // Nachbarbaums Nr. 5 gesetzt (seine Mitte innen, 3,5 m vom Stamm): Nr. 5
  // bleibt offen (Fund der Prüfung von Schritt 2 – er verschwand still).
  const unterKrone = { id: "h4", typ: "baum", art: "kreis", center: P(37, 28), radius: 2 };
  pruefe("Ein kleiner eigener Baum, von Hand unter die Krone des Nachbarbaums Nr. 5 gesetzt: Nr. 5 bleibt offen", R.ohneEntfallene(offen, [{ vorher: null, nachher: unterKrone }]).some((v) => v.id === "v-nachbar"));
}

// -------------------------------------------------------------------------
// 4. Welcher Vorschlag ist an der Reihe?
// -------------------------------------------------------------------------
{
  const offen = SIEBEN();
  pruefe("Auf der Karte: die Ladung der Runde 1 (Nr. 1 bis 3), der erste ist Nr. 1", text(R.aufDerKarte(offen).map((v) => v.rang)) === "[1,2,3]" && R.ersterDerLadung(offen) === "v-garage");
  pruefe("„Überspringen“: nach Nr. 1 kommt Nr. 2, nach Nr. 3 wieder Nr. 1", R.naechsterInLadung(offen, "v-garage") === "v-baum" && R.naechsterInLadung(offen, "v-hecke") === "v-garage");
  pruefe("… ist nur einer offen, gibt es nichts zu überspringen (null)", R.naechsterInLadung(offen.filter((v) => v.rang === 3 || v.rang > 3), "v-hecke") === null);
  pruefe("Gehört zur Ladung: Nr. 2 ja, Nr. 5 (Runde 2) nein", R.inDerLadung(offen, "v-baum") && !R.inDerLadung(offen, "v-nachbar"));
  const ohne = (liste, id) => liste.filter((v) => v.id !== id);
  let w = R.weiterNach(offen, ohne(offen, "v-garage"), 1);
  pruefe("Nach der Antwort auf Nr. 1: weiter mit Nr. 2 (dieselbe Ladung)", w.id === "v-baum" && !w.neueLadung && w.runde === 1, text(w));
  const ohne2 = ohne(offen, "v-baum");
  w = R.weiterNach(ohne2, ohne(ohne2, "v-hecke"), 3);
  pruefe("Nr. 2 übersprungen, Nr. 3 beantwortet: wieder von vorn – Nr. 1", w.id === "v-garage" && !w.neueLadung, text(w));
  const nurR1 = offen.filter((v) => v.rang === 3 || v.rang > 3);
  w = R.weiterNach(nurR1, ohne(nurR1, "v-hecke"), 3);
  pruefe("Runde 1 ist durch: Nr. 4 kommt – eine neue Ladung in Runde 2", w.id === "v-grenzbaum" && w.neueLadung && w.runde === 2, text(w));
  // Zehner für Zehner in Runde 2
  const viele = Array.from({ length: 14 }, (_, i) => baumV("r" + (i + 1), i + 1, 2 + 2.5 * (i % 7), 3 + 9 * Math.floor(i / 7), 1, { merkmale: ["nachbar", "an-grenze"] }));
  pruefe("Runde 2 mit 14 Vorschlägen: auf der Karte erst Nr. 1 bis 10", text(R.aufDerKarte(viele).map((v) => v.rang)) === text([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
  const nur10 = viele.filter((v) => v.rang >= 10);
  w = R.weiterNach(nur10, ohne(nur10, "r10"), 10);
  pruefe("… ist Nr. 10 als letzter der Ladung beantwortet: Nr. 11 – neue Ladung", w.id === "r11" && w.neueLadung && w.runde === 2, text(w));
  w = R.weiterNach([offen[0]], [], 1);
  pruefe("Nichts mehr offen: id null", w.id === null && !w.neueLadung);
}

// -------------------------------------------------------------------------
// 5. Statuszeile und Hinweis am Ende
// -------------------------------------------------------------------------
{
  const offen = SIEBEN();
  pruefe("Start: „7 Vorschläge – zählen erst nach „Stimmt““", R.statusZeile("start", { offen }) === "7 Vorschläge – zählen erst nach „Stimmt“");
  pruefe("Start mit einem: „1 Vorschlag – zählt erst nach „Stimmt““", R.statusZeile("start", { offen: [offen[0]] }) === "1 Vorschlag – zählt erst nach „Stimmt“");
  // Der letzte (Nr. 7) wird beantwortet, Nr. 6 ist noch offen: Die Zahl
  // hinter „von“ kommt von VOR der Antwort.
  const vorher = offen.filter((v) => v.rang >= 6);
  pruefe("Antwort auf den letzten (Nr. 7 von 7, Nr. 6 noch offen): „Übernommen · Vorschlag 7 von 7“ – nicht „7 von 6“", R.statusZeile("stimmt", { rang: 7, offen: vorher }) === "Übernommen · Vorschlag 7 von 7", R.statusZeile("stimmt", { rang: 7, offen: vorher }));
  pruefe("Weitere Statuszeilen: „Verworfen · …“, „Geändert übernommen · …“, „Gelöscht · …“, „Weitere, etwas unsicherer · Vorschlag 4 von 7“, „Vorschlag 5 von 7“",
    R.statusZeile("gibt-es-nicht", { rang: 2, offen }) === "Verworfen · Vorschlag 2 von 7" &&
    R.statusZeile("geaendert", { rang: 2, offen }) === "Geändert übernommen · Vorschlag 2 von 7" &&
    R.statusZeile("geloescht", { rang: 2, offen }) === "Gelöscht · Vorschlag 2 von 7" &&
    R.statusZeile("runde2", { rang: 4, offen }) === "Weitere, etwas unsicherer · Vorschlag 4 von 7" &&
    R.statusZeile("nummer", { rang: 5, offen }) === "Vorschlag 5 von 7");
  // Die Zahl hinter „von“ bleibt gleich, auch wenn der Vorschlag mit der
  // höchsten Nummer schon beantwortet ist – dafür merkt sich der Garten,
  // wie viele die Suche brachte („gesamt“; Fund der Prüfung von Schritt 2:
  // nach „Vorschlag 6 von 6“ kam „Vorschlag 4 von 5“).
  const vierFuenf = offen.filter((v) => v.rang === 4 || v.rang === 5);
  pruefe("Nr. 6 und 7 schon beantwortet, „Gibt es nicht“ auf Nr. 4, die Suche brachte 7: „Verworfen · Vorschlag 4 von 7“ – nicht „4 von 5“", R.statusZeile("gibt-es-nicht", { rang: 4, offen: vierFuenf, gesamt: 7 }) === "Verworfen · Vorschlag 4 von 7" && R.statusZeile("nummer", { rang: 5, offen: vierFuenf, gesamt: 7 }) === "Vorschlag 5 von 7", R.statusZeile("gibt-es-nicht", { rang: 4, offen: vierFuenf, gesamt: 7 }));
  pruefe("… ohne „gesamt“ (ein Garten von vorher) oder mit einem unbrauchbaren Wert: wie bisher die höchste offene Nummer", R.statusZeile("gibt-es-nicht", { rang: 4, offen: vierFuenf }) === "Verworfen · Vorschlag 4 von 5" && R.statusZeile("gibt-es-nicht", { rang: 4, offen: vierFuenf, gesamt: "7" }) === "Verworfen · Vorschlag 4 von 5" && R.statusZeile("gibt-es-nicht", { rang: 4, offen: vierFuenf, gesamt: 3 }) === "Verworfen · Vorschlag 4 von 5");
  pruefe("Am Ende nach „Alle 3 übernehmen“: „3 Vorschläge übernommen – „Rückgängig“ nimmt sie zurück.“", R.endeHinweis({ eintraege: [], alle: 3 }) === "3 Vorschläge übernommen – „Rückgängig“ nimmt sie zurück.");
  const eintraege = [{ antwort: "stimmt" }, { antwort: "geaendert" }, { antwort: "gibt-es-nicht" }, { antwort: "stimmt" }];
  pruefe("Sonst die Zahlen: „Alle Vorschläge geprüft: 3 übernommen, 1 verworfen.“ (geändert zählt als übernommen)", R.endeHinweis({ eintraege }) === "Alle Vorschläge geprüft: 3 übernommen, 1 verworfen.");
}

// -------------------------------------------------------------------------
// 6. Nach „Rückgängig“ und „Wiederholen“
// -------------------------------------------------------------------------
{
  const z = zustand();
  const nach = R.uebernimm(z, "v-baum", "stimmt", neueIds());
  const f = R.verlaufFolgen(nach.vorschlaege, z.vorschlaege); // „Rückgängig“
  pruefe("„Rückgängig“ nach „Stimmt“ auf Nr. 2: Nr. 2 ist wieder offen – seine Antwort wurde zurückgenommen", text(f.zurueck.map((v) => v.rang)) === "[2]" && text(f.beantwortetZurueck.map((v) => v.rang)) === "[2]" && f.weg.length === 0);
  const g = R.verlaufFolgen(z.vorschlaege, nach.vorschlaege); // „Wiederholen“
  pruefe("„Wiederholen“: Nr. 2 ist wieder beantwortet", text(g.weg.map((v) => v.rang)) === "[2]" && text(g.beantwortetWieder.map((v) => v.rang)) === "[2]");
  // Ein Vorschlag, der durch einen von Hand gezeichneten Baum entfallen war,
  // kommt mit „Rückgängig“ zurück – ohne dass eine Antwort fehlt.
  const entfallen = { ...z.vorschlaege, offen: z.vorschlaege.offen.filter((v) => v.id !== "v-kegel") };
  const h = R.verlaufFolgen(entfallen, z.vorschlaege);
  pruefe("Zurück kommt ein Vorschlag, der durch Handarbeit entfallen war: wieder offen, aber keine zurückgenommene Antwort", text(h.zurueck.map((v) => v.rang)) === "[7]" && h.beantwortetZurueck.length === 0);
  // „Ändern“ auf Nr. 2, auf Nr. 7 gezogen (der entfiel): „Rückgängig“ bringt
  // beide zurück – die zurückgenommene Antwort ist die auf Nr. 2.
  const start = R.uebernimm(z, "v-baum", "geaendert", neueIds());
  const objekte = kopie(start.objekte);
  objekte[0].center = P(24.5, 9.5);
  const ende = R.schliesseAenderung({ objekte, vorschlaegeVorher: z.vorschlaege, vorschlag: z.vorschlaege.offen[1], objektId: start.objekt.id });
  const i = R.verlaufFolgen(ende.vorschlaege, z.vorschlaege);
  pruefe("„Ändern“ (auf Nr. 7 gezogen, der entfiel), dann „Rückgängig“: beide wieder offen – die Antwort zurückgenommen hat nur Nr. 2", text(i.zurueck.map((v) => v.rang)) === "[2,7]" && text(i.beantwortetZurueck.map((v) => v.rang)) === "[2]", text({ zurueck: i.zurueck.map((v) => v.rang), beantwortet: i.beantwortetZurueck.map((v) => v.rang) }));
  pruefe("Ohne Vorschläge (nie gesucht): nichts", text(R.verlaufFolgen(null, null)) === text({ zurueck: [], weg: [], beantwortetZurueck: [], beantwortetWieder: [] }));
}

// -------------------------------------------------------------------------
// 7. Teil B – Rasen und Wege (T = flaechenvorschlaege.js)
// -------------------------------------------------------------------------
{
  const PB = R.pruefungMit(FV);
  const PA = R.pruefungMit(V);
  pruefe("pruefungMit(T) gibt alle Funktionen der Prüfung – die ohne pruefungMit sind die von Teil A (vorschlaege.js), so wie bisher", ["uebernimm", "verwirf", "alleAnzahl", "alleUebernehmen", "schliesseAenderung", "handAenderungen", "ohneEntfallene", "aufDerKarte", "ersterDerLadung", "inDerLadung", "naechsterInLadung", "weiterNach", "statusZeile", "endeHinweis", "verlaufFolgen", "gleichesObjekt"].every((n) => typeof PB[n] === "function" && typeof PA[n] === "function") && R.statusZeile("start", { offen: SIEBEN() }) === PA.statusZeile("start", { offen: SIEBEN() }));
  const FLUG = "2025-06-18";
  const L = { quelle: "luftbild", stand: FLUG };
  const flaeche = (typ, coords, herkunft = L) => ({ typ, art: "flaeche", coords, herkunft });
  const vb = (id, rang, sicherheit, merkmale, objekt) => ({ id, rang, quelle: "luftbild", sicherheit, merkmale, objekt, ort: FV.ortVon(objekt) });
  // Ein L-förmiger Weg: Die Mitte seiner Ecken liegt NEBEN ihm.
  const lWeg = flaeche("weg", [P(20, 0), P(29, 0), P(29, 8), P(28, 8), P(28, 1), P(20, 1), P(20, 0)]);
  // Drei sichere Rasen-Stücke eines Rasens (Runde 1), ein Pool und eine
  // Terrasse – so sicher wie möglich –, ein Winter-Rasen und der L-Weg.
  const B = () => [
    vb("vb-r1", 1, 0.9, ["geteilt"], flaeche("rasen", ring(0, 10, 12, 20))),
    vb("vb-r2", 2, 0.9, ["geteilt"], flaeche("rasen", ring(12, 10, 20, 20))),
    vb("vb-r3", 3, 0.9, ["geteilt"], flaeche("rasen", ring(0, 20, 20, 25))),
    vb("vb-pool", 4, 1, [], flaeche("pool", ring(30, 20, 34, 24))),
    vb("vb-terrasse", 5, 1, ["am-haus"], flaeche("terrasse", ring(4, 26, 10, 29))),
    vb("vb-winter", 6, 0.55, ["winterbild"], flaeche("rasen", ring(30, 5, 38, 12), { quelle: "luftbild", stand: "2026-03-05" })),
    vb("vb-weg", 7, 0.8, [], lWeg),
  ];
  const zB = (offen = B(), objekte = [], erledigt = []) => ({ objekte, vorschlaege: { ...FV.neuerZustand(FLUG), offen, erledigt } });
  pruefe("Teil B, Vorbereitung: Runde 1 sind nur die drei sicheren Rasen-Stücke (Nr. 1 bis 3) – Pool und Terrasse trotz Sicherheit 1 nicht (F2)", FV.ladung(B()).runde === 1 && text(FV.ladung(B()).ids) === text(["vb-r1", "vb-r2", "vb-r3"]));
  pruefe("Teil B: „Alle 3 übernehmen“ (alleAnzahl 3)", PB.alleAnzahl(B()) === 3);
  const alle = PB.alleUebernehmen(zB(), neueIds());
  pruefe("„Alle 3 übernehmen“ mit T = Teil B: genau die drei Rasen-Stücke, jedes ein eigenes Objekt (F6) mit Herkunft „luftbild“ und Flugdatum; Pool, Terrasse, Winter-Rasen und Weg bleiben offen (F1, F2) – EIN Ergebnis für einen Schritt", alle.anzahl === 3 && alle.objekte.length === 3 && alle.objekte.every((o) => o.typ === "rasen" && o.art === "flaeche" && text(o.herkunft) === text(L)) && new Set(alle.objekte.map((o) => o.id)).size === 3 && ranks(alle.vorschlaege.offen) === "4,5,6,7", ranks(alle.vorschlaege.offen));
  pruefe("… danach Runde 2 – einzeln: kein „Alle n übernehmen“, die Ladung beginnt mit dem Pool (Nr. 4)", PB.alleAnzahl(alle.vorschlaege.offen) === 0 && PB.ersterDerLadung(alle.vorschlaege.offen) === "vb-pool" && PB.alleUebernehmen({ objekte: alle.objekte, vorschlaege: alle.vorschlaege }, neueIds()) === null);
  // Zum Vergleich: Mit dem Baustein von Teil A nähme „Alle übernehmen“ auch
  // den Pool und die Terrasse mit (gegen F2) – darum T.
  const mitA = PA.alleUebernehmen(zB(), neueIds());
  pruefe("… mit dem Baustein von Teil A (vorschlaege.js) nähme dieselbe Liste auch Pool und Terrasse mit – darum bekommt die Prüfung ihren Baustein als T", !!mitA && mitA.objekte.some((o) => o.typ === "pool" || o.typ === "terrasse"), mitA ? mitA.objekte.map((o) => o.typ).join(", ") : "null");
  // „Stimmt“ auf den Weg: Herkunft, Eintrag mit dem Innenpunkt und dem
  // Flugdatum.
  const st = PB.uebernimm(zB(), "vb-weg", "stimmt", neueIds());
  const e = st.vorschlaege.erledigt[0];
  pruefe("Teil B, „Stimmt“ auf den L-förmigen Weg: Er kommt mit Herkunft (luftbild, 18.06.2025) in den Plan; unter „erledigt“ steht er mit seinem Innenpunkt (in der Fläche) und dem Flugdatum", st.objekt.typ === "weg" && text(st.objekt.herkunft) === text(L) && e.typ === "weg" && e.antwort === "stimmt" && e.stand === FLUG && text(e.ort) === text(FV.ortVon(lWeg)) && text(e.ort) !== text(V.ortVon(lWeg)));
  const ohneStand = PB.uebernimm(zB([vb("vb-x", 1, 0.9, [], flaeche("rasen", ring(0, 0, 5, 5), { quelle: "luftbild" }))]), "vb-x", "stimmt", neueIds());
  pruefe("… ohne Flugdatum: kein Stand im Eintrag – nie ein Ersatz (etwa das Datum der Höhen)", !("stand" in ohneStand.vorschlaege.erledigt[0]));
  // „Rückgängig“ (verlaufFolgen): Die Antwort des Wegs wird wiedergefunden –
  // mit T.ortVon. Mit dem Baustein von Teil A (Mitte der Ecken) nicht.
  const fB = PB.verlaufFolgen(st.vorschlaege, zB().vorschlaege);
  const fA = PA.verlaufFolgen(st.vorschlaege, zB().vorschlaege);
  pruefe("„Rückgängig“ nach „Stimmt“ auf den L-Weg: Teil B findet seine Antwort wieder (beantwortetZurueck) – mit dem Baustein von Teil A nicht (Fund der Prüfung von Schritt 4)", text(fB.beantwortetZurueck.map((v) => v.id)) === text(["vb-weg"]) && fA.beantwortetZurueck.length === 0);
  const wB = PB.verlaufFolgen(zB().vorschlaege, st.vorschlaege);
  pruefe("… „Wiederholen“: wieder beantwortet", text(wB.beantwortetWieder.map((v) => v.id)) === text(["vb-weg"]));
  // Weiter nach einer Antwort: in Runde 1 der nächste Rasen, danach Runde 2
  const ohne = (liste, id) => liste.filter((v) => v.id !== id);
  const nachR3 = PB.weiterNach(ohne(ohne(B(), "vb-r1"), "vb-r2"), ohne(ohne(ohne(B(), "vb-r1"), "vb-r2"), "vb-r3"), 3);
  pruefe("Teil B, weiter nach dem letzten Rasen der Runde 1: der Pool (Nr. 4) – eine neue Ladung in Runde 2", nachR3.id === "vb-pool" && nachR3.neueLadung && nachR3.runde === 2, text(nachR3));
  // Die Statuszeile – normal und kurz (für das kleinste Handy)
  pruefe("Teil B, Statuszeile: „Rasen und Wege: 7 Vorschläge – zählen nach „Stimmt““, „Übernommen · Rasen und Wege 2 von 7“, „Einzeln prüfen · Rasen und Wege 4 von 7“; kurz: „Rasen und Wege: 7 Vorschläge“, „Übernommen · 2 von 7“",
    PB.statusZeile("start", { offen: B() }) === "Rasen und Wege: 7 Vorschläge – zählen nach „Stimmt“" &&
    PB.statusZeile("stimmt", { rang: 2, offen: B() }) === "Übernommen · Rasen und Wege 2 von 7" &&
    PB.statusZeile("runde2", { rang: 4, offen: B() }) === "Einzeln prüfen · Rasen und Wege 4 von 7" &&
    PB.statusZeile("start", { offen: B() }, { schmal: true }) === "Rasen und Wege: 7 Vorschläge" &&
    PB.statusZeile("stimmt", { rang: 2, offen: B(), gesamt: 9 }, { schmal: true }) === "Übernommen · 2 von 9" &&
    PA.statusZeile("stimmt", { rang: 2, offen: SIEBEN() }, { schmal: true }) === "Übernommen · Vorschlag 2 von 7");
  // Der Hinweis am Ende
  pruefe("Teil B, Hinweis am Ende: nach „Alle 3 übernehmen“ „3 Rasenflächen übernommen – „Rückgängig“ nimmt sie zurück.“, sonst „Rasen und Wege geprüft: 2 übernommen, 1 verworfen.“", PB.endeHinweis({ eintraege: [], alle: 3 }) === "3 Rasenflächen übernommen – „Rückgängig“ nimmt sie zurück." && PB.endeHinweis({ eintraege: [{ antwort: "stimmt" }, { antwort: "geaendert" }, { antwort: "gibt-es-nicht" }] }) === "Rasen und Wege geprüft: 2 übernommen, 1 verworfen.");
  // Von Hand: ein Rasen über einem Rasen-Vorschlag, ein Beet darin
  const handRasen = { id: "h1", typ: "rasen", art: "flaeche", coords: ring(0, 10, 12, 20) };
  const handBeet = { id: "h2", typ: "beet", art: "flaeche", coords: ring(1, 11, 3, 13) };
  const nachHand = PB.ohneEntfallene(B(), R.handAenderungen([], [handRasen, handBeet]));
  pruefe("Teil B, von Hand ein Rasen über das Rasen-Stück Nr. 1 gezeichnet: Nr. 1 entfällt; ein kleines Beet in Nr. 1 allein ließe es offen (höchstens die Hälfte bedeckt)", ranks(nachHand) === "2,3,4,5,6,7" && ranks(PB.ohneEntfallene(B(), R.handAenderungen([], [handBeet]))) === "1,2,3,4,5,6,7");
  // „Restfläche als Rasen“: handAenderungen lässt den Rest-Rasen aus – der
  // Editor ruft darum FV.entfallenDurch eigens mit ihm auf.
  const rest = { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: [[ring(-1, -1, 41, 31)]] };
  pruefe("Teil B, „Restfläche als Rasen“: handAenderungen zählt den Rest-Rasen nicht (keine Änderung von Hand) – FV.entfallenDurch mit ihm nimmt alle Rasen-Vorschläge weg, Pool, Terrasse und Weg bleiben", R.handAenderungen([], [rest]).length === 0 && ranks(FV.entfallenDurch(B(), [rest])) === "4,5,7");
  // Das Ende von „Ändern“ in Teil B: der Weg ein Stück verschoben
  const start = PB.uebernimm(zB(), "vb-weg", "geaendert", neueIds());
  const verschoben = kopie(start.objekte);
  verschoben[0].coords = verschoben[0].coords.map(([x, y]) => [x + 0.00001, y]);
  const ende = PB.schliesseAenderung({ objekte: verschoben, vorschlaegeVorher: zB().vorschlaege, vorschlag: B()[6], objektId: start.objekt.id });
  const loesch = PB.schliesseAenderung({ objekte: kopie(start.objekte), vorschlaegeVorher: zB().vorschlaege, vorschlag: B()[6], objektId: start.objekt.id, loeschen: true });
  pruefe("Teil B, „Ändern“ am Weg: verschoben → „geaendert“ (Eintrag mit dem Innenpunkt des Vorschlags), gelöscht → „gibt-es-nicht“ und nicht im Plan", ende.art === "geaendert" && ende.vorschlaege.erledigt[0].antwort === "geaendert" && text(ende.vorschlaege.erledigt[0].ort) === text(FV.ortVon(lWeg)) && loesch.art === "geloescht" && loesch.objekte.length === 0 && loesch.vorschlaege.erledigt[0].antwort === "gibt-es-nicht");
  // Jedes Rasen-Stück ein eigenes Objekt mit seiner eigenen Fläche (F6)
  const flaechen = alle.objekte.map((o) => Math.round(M.objektFlaeche(o)));
  pruefe("F6: Die drei Rasen-Stücke bleiben drei Objekte mit ihren Flächen (120, 80, 100 m²) – nichts wird zusammengelegt", text(flaechen) === text([120, 80, 100]), text(flaechen));
}

// -------------------------------------------------------------------------
// 8. Kleinigkeiten
// -------------------------------------------------------------------------
pruefe("gleichesObjekt: Die Reihenfolge der Angaben zählt nicht, ein anderer Wert schon", R.gleichesObjekt({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 }) && !R.gleichesObjekt({ a: 1 }, { a: 2 }));

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
