// =========================================================================
// Grünriss – Die Prüfung der Vorschläge: der Ablauf (nur das Rechnen)
// -------------------------------------------------------------------------
// Was die automatische Bestandsaufnahme findet, wartet als Vorschlag, bis
// es geprüft ist (siehe vorschlaege.js – dort stehen die Regeln und ALLE
// Texte). Geprüft wird der Reihe nach: erst die sicheren Vorschläge
// (Runde 1, mit „Alle übernehmen“), dann der Rest (Runde 2), immer eine
// Ladung von höchstens 10 auf der Karte.
//
// Hier steht, was eine Antwort mit dem Plan und den Vorschlägen macht und
// welcher Vorschlag danach an der Reihe ist. Die Prüf-Karte mit den Knöpfen
// zeigt vorschlagkarte.js; der Editor (editor.js) verbindet beides mit der
// Karte. Diese Datei kennt weder Karte noch Oberfläche – geprüft wird sie
// ohne Browser in tests/pruefung.test.mjs.
//
// Ein „Zustand“ ist hier { objekte, vorschlaege }: die Objekte des Plans
// und die Vorschläge des Gartens ({ stand, genau, offen, erledigt }, siehe
// gaerten.js). Jede Funktion liefert einen neuen Zustand; der alte bleibt
// unverändert.
//
// Zwei Teile werden so geprüft (Fahrplan-Schritt 4): Teil A – Bäume,
// Hecken, Gartenhäuser aus dem Höhenmodell und Gebäude aus dem Kataster
// (Regeln und Texte in vorschlaege.js) – und Teil B – Rasen, Terrassen,
// Wege, Stellplätze und Pools aus dem Luftbild (flaechenvorschlaege.js).
// Beide Bausteine bieten dieselben Namen (ladung, erledige, ortVon,
// entfallenDurch, status, LEISTE …). Darum bekommt die Prüfung ihren
// Baustein als Angabe „T“: pruefungMit(T) gibt alle Funktionen unten für
// diesen Teil. Fest an vorschlaege.js gebunden nähme „Alle n übernehmen“ in
// Teil B auch Pool und Stellplatz mit (gegen die Entscheidung F2 der
// Nutzerin: die nur einzeln), und nach „Rückgängig“ fände verlaufFolgen
// die Antwort eines Wegs nicht wieder (Teil B merkt sich den Innenpunkt,
// Teil A die Mitte – Fund der Prüfung von Schritt 4).
//   const PA = pruefungMit(V), PB = pruefungMit(FV);
// Die Funktionen ohne pruefungMit (uebernimm, verwirf, …, unten exportiert)
// sind die von Teil A – so wie bisher.
//
//   uebernimm           „Stimmt“ (und der Anfang von „Ändern“): Der
//                       Vorschlag wird ein Objekt des Plans
//   verwirf             „Gibt es nicht“
//   alleUebernehmen     „Alle n übernehmen“ – die ganze Ladung der Runde 1
//   schliesseAenderung  das Ende von „Ändern“ (übernommen oder gelöscht)
//   handAenderungen,    was die Nutzerin von Hand gezeichnet oder geändert
//   ohneEntfallene      hat – und welche Vorschläge es überflüssig macht
//   weiterNach, …       welcher Vorschlag als nächster gezeigt wird
//   statusZeile, …      die Zahlen für die Texte aus vorschlaege.js
// =========================================================================

import { istRestRasen } from "./bilanz.js";
// Teil A – der Baustein, den die Funktionen ohne pruefungMit nehmen.
import * as V from "./vorschlaege.js";

// -------------------------------------------------------------------------
// Kleine Hilfen
// -------------------------------------------------------------------------
const liste = (x) => (Array.isArray(x) ? x : []);
const offenVon = (vorschlaege) => liste(vorschlaege && vorschlaege.offen);
const nachRang = (a, b) => a.rang - b.rang;

// Ein Objekt als Text, bei dem die Reihenfolge der Angaben keine Rolle
// spielt ({ a, b } und { b, a } ergeben denselben Text).
function alsText(x) {
  const geordnet = (wert) => {
    if (Array.isArray(wert)) return wert.map(geordnet);
    if (wert && typeof wert === "object") {
      return Object.keys(wert)
        .sort()
        .reduce((neu, schluessel) => ((neu[schluessel] = geordnet(wert[schluessel])), neu), {});
    }
    return wert;
  };
  return JSON.stringify(geordnet(x));
}

// Sind zwei Objekte gleich – in allem, auch im Namen?
export const gleichesObjekt = (a, b) => alsText(a) === alsText(b);

// Die Form eines Objekts – ohne Typ, Name und alles andere. (Ein neuer
// Name oder Typ ändert die Form nicht.)
const formVon = (o) =>
  alsText({ art: o.art, coords: o.coords || null, center: o.center || null, radius: o.radius ?? null, multi: o.multi || null });

// -------------------------------------------------------------------------
// Was die Nutzerin von Hand ändert (für beide Teile gleich)
// -------------------------------------------------------------------------
// Welche Objekte hat die Nutzerin eben selbst gezeichnet oder in ihrer Form
// geändert (gezogen, gedreht, eine Ecke dazu oder weg)? Verglichen wird der
// Plan vorher und nachher. Rückgabe: je Objekt { vorher, nachher } –
// vorher ist null bei einem neuen Objekt. Nicht dabei: was gelöscht wurde
// (es deckt nichts mehr ab), ein neuer Name oder Typ (die Form bleibt) und
// der Rest-Rasen (er passt sich von selbst an – und Rasen macht keinen
// Vorschlag überflüssig, siehe vorschlaege.js; in Teil B ruft der Editor
// für „Restfläche als Rasen“ entfallenDurch eigens auf, siehe editor.js).
// Wichtig (siehe entfallenDurch): Aufrufen nur nach einer Änderung von
// Hand – nie nach „Stimmt“, „Alle übernehmen“, „Rückgängig“ oder
// „Wiederholen“.
export function handAenderungen(vorher, nachher) {
  const alt = new Map(liste(vorher).filter(Boolean).map((o) => [o.id, o]));
  const aenderungen = [];
  for (const o of liste(nachher)) {
    if (!o || istRestRasen(o)) continue;
    const a = alt.get(o.id);
    if (!a) aenderungen.push({ vorher: null, nachher: o });
    else if (formVon(a) !== formVon(o)) aenderungen.push({ vorher: a, nachher: o });
  }
  return aenderungen;
}

// -------------------------------------------------------------------------
// Die Prüfung eines Teils: pruefungMit(T)
// -------------------------------------------------------------------------
// T ist der Baustein des Teils – vorschlaege.js (Teil A) oder
// flaechenvorschlaege.js (Teil B). Gebraucht wird von ihm: ladung,
// erledige, alsObjekt, entfallenDurch, ortVon, gesamtzahl, status,
// antwortZahlen und LEISTE (alleUebernommen, allesGeprueft). Rückgabe:
// alle Funktionen der Abschnitte 1 bis 5 für diesen Teil (dazu
// handAenderungen und gleichesObjekt, die für beide gleich sind).
export function pruefungMit(T) {
  // -----------------------------------------------------------------------
  // 1. Antworten
  // -----------------------------------------------------------------------

  // „Stimmt“: Der Vorschlag „id“ wird ein Objekt des Plans (mit einer neuen
  // Kennung von „neueId“ und seiner Herkunft, siehe alsObjekt) und steht
  // mit der Antwort unter „erledigt“. „antwort“ ist "stimmt" – oder
  // "geaendert" am Anfang von „Ändern“: Dann ist das Objekt schon im Plan,
  // während die Nutzerin es anpasst (gespeichert wird es dabei so, dass es
  // nach einem Neuladen nicht doppelt dasteht: im Plan und noch einmal als
  // Vorschlag). Rückgabe: { objekte, vorschlaege, objekt } – oder null,
  // wenn „id“ kein offener Vorschlag ist.
  function uebernimm(zustand, id, antwort, neueId) {
    const v = offenVon(zustand.vorschlaege).find((x) => x && x.id === id);
    if (!v) return null;
    const objekt = T.alsObjekt(v, neueId());
    if (!objekt) return null;
    return {
      objekte: [...liste(zustand.objekte), objekt],
      vorschlaege: T.erledige(zustand.vorschlaege, id, antwort),
      objekt,
    };
  }

  // „Gibt es nicht“: Die Antwort wird gemerkt – so kommt der Vorschlag auch
  // bei der nächsten Suche nicht wieder. Rückgabe: { objekte, vorschlaege }.
  function verwirf(zustand, id) {
    return { objekte: liste(zustand.objekte), vorschlaege: T.erledige(zustand.vorschlaege, id, "gibt-es-nicht") };
  }

  // Wie viele Vorschläge „Alle n übernehmen“ übernähme – 0, wenn es den
  // Knopf nicht gibt: Es gibt ihn nur in Runde 1 und nur, wenn dort noch
  // mindestens zwei offen sind (sonst wäre er dasselbe wie „Stimmt“, siehe
  // KNOEPFE). In Teil B sind in Runde 1 nur sichere Rasenflächen
  // (Entscheidung F1) – Terrassen, Wege, Stellplätze und Pools nie (F2,
  // siehe ladung in flaechenvorschlaege.js).
  function alleAnzahl(offen) {
    const l = T.ladung(offen);
    return l.runde === 1 && l.ids.length >= 2 ? l.ids.length : 0;
  }

  // „Alle n übernehmen“: alle offenen Vorschläge der Runde 1 auf einmal –
  // in der Folge ihrer Nummern. Auch zwei Bäume, deren Kronen sich
  // überlappen, kommen beide in den Plan. Rückgabe: { objekte, vorschlaege,
  // anzahl } – oder null, wenn gerade nicht Runde 1 ist.
  function alleUebernehmen(zustand, neueId) {
    const l = T.ladung(offenVon(zustand.vorschlaege));
    if (l.runde !== 1) return null;
    let objekte = [...liste(zustand.objekte)];
    let vorschlaege = zustand.vorschlaege;
    let anzahl = 0;
    for (const id of l.ids) {
      const r = uebernimm({ objekte, vorschlaege }, id, "stimmt", neueId);
      if (!r) continue;
      objekte = r.objekte;
      vorschlaege = r.vorschlaege;
      anzahl++;
    }
    return { objekte, vorschlaege, anzahl };
  }

  // Das Ende von „Ändern“. Am Anfang kam das Objekt schon in den Plan
  // (siehe uebernimm, Antwort "geaendert"); jetzt steht fest, wie es
  // geworden ist:
  //   objekte            der Plan jetzt (mit dem angepassten Objekt)
  //   vorschlaegeVorher  die Vorschläge, wie sie VOR „Ändern“ waren
  //   vorschlag          der Vorschlag, um den es geht
  //   objektId           die Kennung des Objekts im Plan
  //   loeschen           true: Die Nutzerin hat es gelöscht („Ändern“, dann
  //                      „Löschen“ – das zählt als „Gibt es nicht“)
  // Die Antwort: „geaendert“ – oder „stimmt“, wenn das Objekt am Ende genau
  // so ist wie vorgeschlagen (nur angesehen, nichts geändert).
  // Was die Änderung NEU abdeckt, braucht keinen Vorschlag mehr (etwa ein
  // Baum, auf den das Objekt gezogen wurde). Was schon der Vorschlag selbst
  // abdeckte, bleibt aber offen – vor allem die Krone eines Nachbarbaums,
  // die sich mit der des übernommenen Baums überlappt: Eine kleine
  // Korrektur darf ihn nicht still verschwinden lassen (siehe
  // ohneEntfallene).
  // Rückgabe: { objekte, vorschlaege, art } – art für die Statuszeile:
  // "stimmt", "geaendert" oder "geloescht".
  function schliesseAenderung({ objekte, vorschlaegeVorher, vorschlag, objektId, loeschen = false }) {
    const plan = liste(objekte);
    const objekt = plan.find((o) => o && o.id === objektId);
    if (loeschen || !objekt) {
      return {
        objekte: plan.filter((o) => !o || o.id !== objektId),
        vorschlaege: T.erledige(vorschlaegeVorher, vorschlag.id, "gibt-es-nicht"),
        art: "geloescht",
      };
    }
    const unveraendert = gleichesObjekt(objekt, T.alsObjekt(vorschlag, objekt.id));
    const art = unveraendert ? "stimmt" : "geaendert";
    let vorschlaege = T.erledige(vorschlaegeVorher, vorschlag.id, art);
    const offen = ohneEntfallene(vorschlaege.offen, [{ vorher: vorschlag.objekt, nachher: objekt }]);
    if (offen.length !== vorschlaege.offen.length) vorschlaege = { ...vorschlaege, offen };
    return { objekte: plan, vorschlaege, art };
  }

  // -----------------------------------------------------------------------
  // 2. Was die Nutzerin von Hand ändert
  // -----------------------------------------------------------------------
  // Die offenen Vorschläge nach Änderungen von Hand (aus handAenderungen):
  // Ein Vorschlag entfällt, wenn das geänderte Objekt ihn JETZT abdeckt
  // (Regeln: entfallenDurch im Baustein T) – aber nicht, wenn dasselbe
  // Objekt ihn schon VORHER abdeckte. Das ist der Fall zweier echter Bäume
  // mit überlappender Krone: Der eine wurde mit „Stimmt“ übernommen, der
  // andere (oft ein Nachbarbaum) wartet noch. Wird der übernommene danach
  // ein wenig verschoben oder größer gezogen, macht das den anderen nicht
  // überflüssig – die Überlappung war ja schon da. Zieht die Nutzerin ein
  // Objekt dagegen dorthin, wo ein Vorschlag liegt, oder zeichnet sie es
  // dort neu, entfällt er (er käme auch bei der nächsten Suche nicht
  // wieder: das Objekt hält ihn fern).
  function ohneEntfallene(offen, aenderungen) {
    let rest = liste(offen);
    for (const { vorher, nachher } of liste(aenderungen)) {
      if (!nachher || !rest.length) continue;
      const bleibtJetzt = new Set(T.entfallenDurch(rest, [nachher]).map((v) => v.id));
      const bliebVorher = vorher ? new Set(T.entfallenDurch(rest, [vorher]).map((v) => v.id)) : null;
      // Er entfällt nur, wenn er jetzt abgedeckt ist und vorher nicht.
      rest = rest.filter((v) => bleibtJetzt.has(v.id) || (bliebVorher !== null && !bliebVorher.has(v.id)));
    }
    return rest;
  }

  // -----------------------------------------------------------------------
  // 3. Welcher Vorschlag ist an der Reihe?
  // -----------------------------------------------------------------------
  // Die Vorschläge der Ladung, die gerade auf die Karte gehört (siehe
  // ladung im Baustein) – nach Nummer geordnet.
  function aufDerKarte(offen) {
    const alle = liste(offen);
    return T.ladung(alle)
      .ids.map((id) => alle.find((v) => v.id === id))
      .filter(Boolean);
  }

  // Der erste Vorschlag der Ladung (oder null, wenn nichts offen ist).
  const ersterDerLadung = (offen) => T.ladung(liste(offen)).ids[0] || null;

  // Gehört „id“ zur Ladung, die gerade auf der Karte steht?
  const inDerLadung = (offen, id) => T.ladung(liste(offen)).ids.includes(id);

  // „Überspringen“: der nächste Vorschlag derselben Ladung nach „id“ (nach
  // Nummer, am Ende wieder von vorn) – oder null, wenn kein anderer offen
  // ist. (Die Ladung bleibt dabei beisammen, siehe ladung.)
  function naechsterInLadung(offen, id) {
    const dran = aufDerKarte(offen);
    const hier = dran.find((v) => v.id === id);
    const rang = hier ? hier.rang : 0;
    const weiter = dran.find((v) => v.rang > rang && v.id !== id) || dran.find((v) => v.id !== id);
    return weiter ? weiter.id : null;
  }

  // Nach einer Antwort auf den Vorschlag mit der Nummer „rang“: Welcher
  // kommt jetzt? Der nächste offene derselben Ladung (nach Nummer; am Ende
  // wieder von vorn – zu einem übersprungenen). Ist die Ladung durch, der
  // erste der neuen Ladung: Dann ist „neueLadung“ true, und in Runde 2 sagt
  // die Statuszeile „Weitere, etwas unsicherer · …“ (in Teil B „Einzeln
  // prüfen · …“).
  // Rückgabe: { id, neueLadung, runde } – id null, wenn nichts mehr offen
  // ist.
  function weiterNach(offenVorher, offenNachher, rang) {
    const jetzt = T.ladung(liste(offenNachher));
    if (!jetzt.ids.length) return { id: null, neueLadung: false, runde: null };
    const vorher = new Set(T.ladung(liste(offenVorher)).ids);
    const neueLadung = jetzt.ids.some((id) => !vorher.has(id));
    if (neueLadung) return { id: jetzt.ids[0], neueLadung, runde: jetzt.runde };
    const dran = aufDerKarte(offenNachher);
    const danach = dran.find((v) => v.rang > rang) || dran[0];
    return { id: danach.id, neueLadung: false, runde: jetzt.runde };
  }

  // -----------------------------------------------------------------------
  // 4. Zahlen für die Texte (die Texte selbst stehen im Baustein)
  // -----------------------------------------------------------------------
  // Die Statuszeile der Prüf-Karte (siehe status im Baustein):
  //   art "start"   „9 Vorschläge – zählen erst nach „Stimmt““ – offen:
  //                 alle offenen Vorschläge
  //   sonst         „Übernommen · Vorschlag 2 von 9“ – rang: die Nummer, um
  //                 die es geht; gesamt: wie viele Vorschläge die letzte
  //                 Suche brachte („gesamt“ in den Vorschlägen des
  //                 Gartens, siehe gaerten.js) – so bleibt die Zahl hinter
  //                 „von“ während der Prüfung gleich, auch wenn der
  //                 Vorschlag mit der höchsten Nummer schon beantwortet ist
  //                 (Fund der Prüfung von Schritt 2: auf „Vorschlag 6 von
  //                 6“ folgte sonst „Vorschlag 4 von 5“). Fehlt sie (ein
  //                 Garten von vorher), kommt die Zahl aus „offen“: die
  //                 höchste Nummer darin (siehe gesamtzahl). Nach einer
  //                 Antwort sind das die offenen VOR der Antwort: Sonst
  //                 stünde nach einer Antwort auf den letzten Vorschlag
  //                 „Vorschlag 9 von 8“ da.
  // optionen: wird an status weitergereicht – in Teil B { schmal: true }
  // für die kurze Form am kleinsten Handy („Übernommen · 2 von 3“, siehe
  // status in flaechenvorschlaege.js; Teil A kennt sie nicht).
  function statusZeile(art, { rang, offen, gesamt = 0 } = {}, optionen) {
    const alle = liste(offen);
    if (art === "start") return T.status("start", { gesamt: alle.length }, optionen);
    const zahl = Math.max(Number.isInteger(gesamt) ? gesamt : 0, T.gesamtzahl(alle));
    return T.status(art, { nummer: rang, gesamt: zahl }, optionen);
  }

  // Der Hinweis der Leiste, wenn nichts mehr offen ist: nach „Alle n
  // übernehmen“ (alle: wie viele es waren) „n Vorschläge übernommen –
  // „Rückgängig“ nimmt sie zurück.“, sonst die Zahlen aller Antworten
  // dieser Prüfung (eintraege: ihre Einträge unter „erledigt“) – „Alle
  // Vorschläge geprüft: 3 übernommen, 2 verworfen.“ (Teil B: „3
  // Rasenflächen übernommen – …“ bzw. „Rasen und Wege geprüft: …“.)
  function endeHinweis({ eintraege, alle = 0 } = {}) {
    if (alle > 0) return T.LEISTE.alleUebernommen(alle);
    const { uebernommen, verworfen } = T.antwortZahlen(eintraege);
    return T.LEISTE.allesGeprueft(uebernommen, verworfen);
  }

  // -----------------------------------------------------------------------
  // 5. Nach „Rückgängig“ und „Wiederholen“
  // -----------------------------------------------------------------------
  // Was hat sich an den Vorschlägen geändert? vorher/nachher: die
  // Vorschläge des Gartens (oder null). Rückgabe:
  //   zurueck              wieder offen (nach Nummer)
  //   weg                  nicht mehr offen (nach Nummer)
  //   beantwortetZurueck   davon die, deren ANTWORT zurückgenommen wurde –
  //                        ihr Eintrag unter „erledigt“ ist weg
  //   beantwortetWieder    die, deren Antwort wiederhergestellt wurde
  // (Kommt ein Vorschlag zurück, ohne dass eine Antwort fehlt, war er durch
  // etwas entfallen, das von Hand gezeichnet war – etwa einen Baum, dessen
  // Zeichnen zurückgenommen wurde.)
  function verlaufFolgen(vorher, nachher) {
    const offenV = offenVon(vorher);
    const offenN = offenVon(nachher);
    const idsV = new Set(offenV.map((v) => v.id));
    const idsN = new Set(offenN.map((v) => v.id));
    const zurueck = offenN.filter((v) => !idsV.has(v.id)).sort(nachRang);
    const weg = offenV.filter((v) => !idsN.has(v.id)).sort(nachRang);
    // Die Einträge unter „erledigt“, die nur auf einer Seite stehen (als
    // Text verglichen; jeder Eintrag zählt so oft, wie er vorkommt).
    const ohne = (a, b) => {
      const rest = [...b];
      return a.filter((x) => {
        const i = rest.indexOf(x);
        if (i < 0) return true;
        rest.splice(i, 1);
        return false;
      });
    };
    const eintraege = (z) => liste(z && z.erledigt).map((e) => JSON.stringify(e));
    const entfernt = ohne(eintraege(vorher), eintraege(nachher)).map((t) => JSON.parse(t));
    const dazu = ohne(eintraege(nachher), eintraege(vorher)).map((t) => JSON.parse(t));
    // Gehört ein Eintrag zu diesem Vorschlag? Typ und Ort (so merkt erledige
    // sich die Antwort – in Teil B mit dem Innenpunkt der Fläche, darum
    // T.ortVon).
    const gehoertZu = (v, e) => {
      const ort = T.ortVon(v.objekt);
      return !!e && !!ort && Array.isArray(e.ort) && e.typ === v.objekt.typ && e.ort[0] === ort[0] && e.ort[1] === ort[1];
    };
    return {
      zurueck,
      weg,
      beantwortetZurueck: zurueck.filter((v) => entfernt.some((e) => gehoertZu(v, e))),
      beantwortetWieder: weg.filter((v) => dazu.some((e) => gehoertZu(v, e))),
    };
  }

  return {
    uebernimm,
    verwirf,
    alleAnzahl,
    alleUebernehmen,
    schliesseAenderung,
    handAenderungen,
    ohneEntfallene,
    aufDerKarte,
    ersterDerLadung,
    inDerLadung,
    naechsterInLadung,
    weiterNach,
    statusZeile,
    endeHinweis,
    verlaufFolgen,
    gleichesObjekt,
  };
}

// -------------------------------------------------------------------------
// Teil A – so wie bisher (mit vorschlaege.js)
// -------------------------------------------------------------------------
const TEIL_A = pruefungMit(V);
export const {
  uebernimm,
  verwirf,
  alleAnzahl,
  alleUebernehmen,
  schliesseAenderung,
  ohneEntfallene,
  aufDerKarte,
  ersterDerLadung,
  inDerLadung,
  naechsterInLadung,
  weiterNach,
  statusZeile,
  endeHinweis,
  verlaufFolgen,
} = TEIL_A;
