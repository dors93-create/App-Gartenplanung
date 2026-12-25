// =========================================================================
// Grünriss – Luftbild-Zeile in der Flächenbilanz: Flugdatum und Sommerbild
// -------------------------------------------------------------------------
// Solange der Editor offen ist, steht in der Flächenbilanz eine kleine
// Zeile: von wann das Luftbild ist, z. B. „Luftbild vom 27.02.2026 · ohne
// Laub“. Ist es nicht im Sommer aufgenommen, legt der Knopf „Sommerbild“
// das jüngste belaubte Luftbild aus dem Archiv des Landes über das aktuelle;
// ein zweiter Tipp nimmt es wieder weg. (Der Knopf heißt immer gleich; ob
// das Sommerbild zu sehen ist, zeigt sein grüner Rand – und für
// Vorlese-Programme „aria-pressed“.) Gibt es kein Sommerbild oder antwortet
// das Archiv nicht, sagt das der hintere Teil der Zeile – an Stelle des
// Laub-Teils, das Datum bleibt stehen: „Luftbild vom 05.03.2026 · kein
// Sommerbild“. Ein eigenes Stockwerk bekommt die Meldung nicht: Die
// Flächenbilanz würde sonst höher, nachdem das Grundstück schon passend zu
// ihr eingepasst ist.
//
// Ist die Flächenbilanz zugeklappt (am Handy, solange man zeichnet), ist
// die Zeile nicht zu sehen. Damit man trotzdem merkt, dass die Karte gerade
// das ältere Bild aus dem Archiv zeigt, steht dann im Kopf der Flächenbilanz
// „Sommerbild 2024 · 2.146 m²“ (die Gestaltung dazu steht in style.css).
//
// Das Sommerbild ist eine eigene Ebene der Karte, direkt über dem aktuellen
// Luftbild. Beim Zurückschalten wird sie samt ihrer Quelle entfernt – dabei
// bricht die Karte auch Kacheln ab, die noch unterwegs sind. (Würde man
// stattdessen nur die Kacheln der einen Luftbild-Quelle austauschen, könnte
// eine verspätete Kachel des falschen Jahrgangs stehen bleiben.) Kommen
// Kacheln des Sommerbilds nicht an (der Dienst meldet einen Fehler), nimmt
// die Zeile das Sommerbild wieder weg und sagt es – sonst schiene darunter
// unbemerkt das aktuelle Luftbild durch, während die Zeile „Sommerbild“
// sagt.
//
// Gefragt wird der Dienst erst, wenn ein Garten offen ist, das Archiv erst
// beim ersten Tipp auf „Sommerbild“. Die Antworten merkt sich die Zeile je
// Luftbild-Kachel des Landes (1 km × 1 km) – öffnet man denselben Garten
// noch einmal, fragt sie nicht neu. Gemerkt wird nur eine echte Antwort des
// Dienstes, keine Fehlermeldung. Beim Schließen des Editors zeigt die Karte
// wieder das aktuelle Luftbild.
//
// Während der Prüfung der Vorschläge (editor.js) kommt das Sommerbild von
// selbst, wenn das aktuelle Luftbild ohne Laub ist – und geht danach
// wieder (siehe pruefungBeginnt und pruefungEndet unten). Hat die Nutzerin
// es selbst eingeschaltet, bleibt es an.
//
// Rasen und Wege (Fahrplan-Schritt 4) werden dagegen auf dem AKTUELLEN
// Luftbild geprüft (Entscheidung F4 der Nutzerin) – ebenso der Zauberstab:
// Für sie beginnt die Prüfung mit pruefungBeginnt({ sommerbild: false }),
// dann kommt das Sommerbild nicht von selbst (auch nicht, wenn das
// Flugdatum erst später ankommt), und zeigeAktuelles() nimmt eines weg, das
// gerade zu sehen ist – auch ein von Hand eingeschaltetes. Die Flugdaten,
// die die Zeile schon kennt, gibt flugdaten() weiter: So fragt die Analyse
// des Luftbilds (analysebild.js) für diese Kacheln nicht noch einmal.
//
// Das Rechnen (Anfragen bauen, Antworten lesen) steht in luftbild.js.
// =========================================================================

import {
  EBENE_INFO_AKTUELL,
  EBENE_INFO_ARCHIV,
  infoAdresse,
  leseFluege,
  aktuellesFlugdatum,
  juengstesSommerbild,
  istSommer,
  datumText,
  laubText,
  ohneLaub,
} from "./luftbild.js";

// So lange (Millisekunden) warten wir höchstens auf eine Antwort.
const WARTEZEIT_MS = 15000;

// Name von Quelle und Ebene des Sommerbilds auf der Karte.
const SOMMERBILD = "nrw-dop-sommer";

// Geschützte Leerzeichen: „05.03.2026 · ohne Laub“ bricht nie mittendurch um
// (sonst stünde „Laub“ allein in der nächsten Zeile, oder der Punkt am Ende
// einer Zeile). Umbrechen kann die Zeile dann nur nach „Luftbild vom“.
const NBSP = "\u00a0";
const ungetrennt = (text) => text.replace(/ /g, NBSP);

// Die Meldungen nach einem Tipp auf „Sommerbild“. Sie stehen hinten in der
// Zeile, an Stelle des Laub-Teils. Vor ihnen darf die Zeile umbrechen, in
// der langen auch zwischen den Wörtern – sonst ragte sie am kleinsten Handy
// über den Knopf. Nur das letzte Wort hält ein geschütztes Leerzeichen beim
// vorigen: Es soll nicht allein in der nächsten Zeile stehen.
const MELDUNG_KEIN_SOMMERBILD = `kein${NBSP}Sommerbild`;
const MELDUNG_ARCHIV_FEHLT = `Sommerbild gerade nicht${NBSP}abrufbar`;

// Die Mitte des Grundstücks in Metern (EPSG:25832): die Mitte des Rahmens
// um alle Flurstücke – oder null, wenn kein Umriss bekannt ist.
function mitteIn25832(parcels) {
  let minO = Infinity, minN = Infinity, maxO = -Infinity, maxN = -Infinity;
  for (const p of parcels || []) {
    for (const [o, n] of p.ring25832 || []) {
      if (o < minO) minO = o;
      if (n < minN) minN = n;
      if (o > maxO) maxO = o;
      if (n > maxN) maxN = n;
    }
  }
  return Number.isFinite(minO) ? [(minO + maxO) / 2, (minN + maxN) / 2] : null;
}

// Die Kachel des Landes (1 km × 1 km), in der ein Punkt liegt – als Schlüssel
// für die gemerkten Antworten (derselbe Schlüssel wie kachelVon in
// analysebild.js).
const kachelVon = ([o, n]) => `${Math.floor(o / 1000)}_${Math.floor(n / 1000)}`;

// Ein Datum { jahr, monat, tag } als Text „JJJJ-MM-TT“ – so rechnen die
// Bausteine von Fahrplan-Schritt 4 damit (analysebild.js,
// flaechenvorschlaege.js).
const alsTag = (d) => `${d.jahr}-${String(d.monat).padStart(2, "0")}-${String(d.tag).padStart(2, "0")}`;

// Eine Antwort holen – mit Zeitgrenze. Rückgabe: der Text der Antwort. Nur
// eine echte Auskunft des Dienstes (GML, „msGMLOutput“) gilt; eine
// Fehlermeldung (sie kommt beim Kartendienst oft mit Status 200) oder eine
// abgeschnittene Antwort ist ein Fehler – sie wird nicht gemerkt, beim
// nächsten Mal fragt die App neu.
async function hole(adresse) {
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), WARTEZEIT_MS);
  try {
    const antwort = await fetch(adresse, { signal: abbruch.signal });
    if (!antwort.ok) throw new Error("Status " + antwort.status);
    const text = await antwort.text();
    if (!/<msGMLOutput[\s>]/.test(text) || !/<\/msGMLOutput>/.test(text)) {
      throw new Error("Keine Auskunft des Dienstes");
    }
    return text;
  } finally {
    clearTimeout(uhr);
  }
}

// -------------------------------------------------------------------------
// Richtet die Zeile ein. „dienste“: die Adressen aus main.js –
//   ebene          die Ebene der Karte mit dem aktuellen Luftbild (das
//                  Sommerbild kommt direkt darüber)
//   quellenangabe  die Quellenangabe des Luftbilds
//   kachelnArchiv  (jahrgang) => Kachel-Adresse eines Jahrgangs im Archiv
//   infoAktuell    der Dienst des aktuellen Luftbilds (für das Flugdatum)
//   infoArchiv     der Dienst des Archivs (für die Sommerbilder)
// Rückgabe: { zeige(parcels), verberge(), pruefungBeginnt({ sommerbild }),
// pruefungEndet(), zeigeAktuelles(), flugdatum(), flugdaten() } (siehe
// ganz unten).
// -------------------------------------------------------------------------
export function initLuftbildZeile(map, dienste) {
  const zeile = document.getElementById("luftbild");
  const elText = document.getElementById("luftbild-text");
  const knopf = document.getElementById("luftbild-sommer");
  // Die Flächenbilanz und der Vermerk in ihrem Kopf (siehe oben)
  const karte = document.getElementById("bilanz");
  const elVermerk = document.getElementById("bilanz-vermerk");

  // Gemerkte Antworten je Kachel: { aktuell: Datum|null, archiv: Liste }
  const gemerkt = new Map();
  let punkt = null; // Mitte des offenen Grundstücks (EPSG:25832)
  let sommerAn = false; // liegt gerade das Sommerbild über dem aktuellen?
  let sommerJahr = null; // aus welchem Jahr das Sommerbild ist (für den Vermerk)
  let aktuell = null; // Flugdatum des aktuellen Luftbilds
  // Die Prüfung der Vorschläge (siehe weiter unten): Läuft sie gerade? Darf
  // sie das Sommerbild von selbst einschalten (nicht bei Rasen und Wegen,
  // siehe pruefungBeginnt)? Hat sie es selbst eingeschaltet? Hat sie es in
  // dieser Prüfung schon einmal versucht?
  let pruefungLaeuft = false;
  let mitSommerbild = true;
  let vonSelbst = false;
  let versucht = false;
  // Wird gerade im Archiv nach dem Sommerbild gesucht? Und welche Bitte ist
  // die neueste? (Jedes Einschalten zählt „wunsch“ hoch, ebenso
  // zeigeAktuelles: Eine ältere Suche, die erst danach ankommt, bringt das
  // Sommerbild dann nicht mehr.)
  let sucht = false;
  let wunsch = 0;
  // Jede neue Anzeige bekommt eine Nummer. Kommt eine Antwort erst, wenn
  // schon ein anderer Garten offen ist, gehört sie nicht mehr hierher.
  let nr = 0;

  // ---- das Sommerbild auf der Karte ----
  function entferneSommerbild() {
    if (map.getLayer(SOMMERBILD)) map.removeLayer(SOMMERBILD);
    if (map.getSource(SOMMERBILD)) map.removeSource(SOMMERBILD);
  }
  function zeigeSommerbild(jahrgang) {
    entferneSommerbild();
    map.addSource(SOMMERBILD, {
      type: "raster",
      tiles: [dienste.kachelnArchiv(jahrgang)],
      tileSize: 256,
      attribution: dienste.quellenangabe,
    });
    // Direkt über das aktuelle Luftbild – unter alles andere (die weiße
    // Abdeckung um das Grundstück, die Objekte, die Maße): also vor die
    // Ebene, die jetzt gleich über dem Luftbild liegt (gibt es keine, kommt
    // das Sommerbild ganz nach oben).
    const ebenen = map.getLayersOrder();
    const i = ebenen.indexOf(dienste.ebene);
    const darueber = i >= 0 && i + 1 < ebenen.length ? ebenen[i + 1] : undefined;
    map.addLayer({ id: SOMMERBILD, type: "raster", source: SOMMERBILD }, darueber);
  }

  // ---- Kacheln des Sommerbilds, die nicht ankommen ----
  // Meldet der Dienst für eine Kachel des Sommerbilds einen Fehler (etwa
  // Status 500, eine Zeitüberschreitung oder eine Fehlermeldung statt eines
  // Bilds), zeichnet die Karte dort nichts – darunter schiene das aktuelle
  // Luftbild durch, während Zeile und Knopf „Sommerbild“ sagen. Dann nehmen
  // wir das Sommerbild ganz weg und sagen es in der Zeile, so wie bei einem
  // Archiv, das nicht antwortet; der Knopf bleibt für einen neuen Versuch.
  // Ist das Sommerbild schon aus, ist eine späte Meldung ohne Belang.
  //
  // Wichtig: Sobald jemand auf die Fehler der Karte hört, schreibt MapLibre
  // sie nicht mehr selbst in die Konsole. Alle anderen Fehler schreiben wir
  // deshalb genau so hinein, wie MapLibre es sonst täte – sie sollen nicht
  // still verschwinden.
  map.on("error", (ereignis) => {
    if (ereignis.sourceId !== SOMMERBILD) {
      console.error(ereignis.error);
      return;
    }
    if (!sommerAn) return;
    sommerAn = false;
    vonSelbst = false;
    entferneSommerbild();
    schreibeAktuell("an", MELDUNG_ARCHIV_FEHLT);
  });

  // ---- die Zeile ----
  // text: was in der Zeile steht. knopfZustand: "an" (bedienbar), "aus"
  // (ausgegraut – solange das Sommerbild gesucht wird oder wenn es keines
  // gibt) oder null (kein Knopf).
  function schreibe(text, knopfZustand) {
    elText.textContent = text;
    knopf.hidden = knopfZustand === null;
    knopf.setAttribute("aria-disabled", knopfZustand === "aus" ? "true" : "false");
    knopf.setAttribute("aria-pressed", sommerAn ? "true" : "false");
    vermerkeImKopf();
  }
  const knopfAus = () => knopf.getAttribute("aria-disabled") === "true";

  // Der Vermerk im Kopf der Flächenbilanz: „Sommerbild 2024 · “ vor der
  // Grundstücksfläche. Hier steht nur, ob und aus welchem Jahr; zu sehen ist
  // er allein in der zugeklappten Karte (dort fehlt die Zeile) – das regelt
  // style.css über die Klasse „zeigt-sommerbild“.
  function vermerkeImKopf() {
    karte.classList.toggle("zeigt-sommerbild", sommerAn);
    elVermerk.textContent = sommerAn ? `Sommerbild ${sommerJahr} · ` : "";
  }

  // „Luftbild vom 05.03.2026 · ohne Laub“ – oder, nach einem Tipp auf
  // „Sommerbild“, mit einer Meldung an Stelle des Laub-Teils: „Luftbild vom
  // 05.03.2026 · kein Sommerbild“. (Vor der Meldung darf die Zeile umbrechen,
  // der Punkt bleibt aber beim Datum.)
  function textAktuell(meldung = "") {
    if (!aktuell) return "Luftbild: Flugdatum nicht abrufbar";
    const datum = datumText(aktuell);
    if (meldung) return `Luftbild vom ${datum}${NBSP}· ${meldung}`;
    const laub = laubText(aktuell);
    return `Luftbild vom ${ungetrennt(datum + (laub ? " · " + laub : ""))}`;
  }

  // Die Zeile für das aktuelle Luftbild – mit Knopf „Sommerbild“, wenn das
  // Bild nicht ohnehin im Sommer aufgenommen ist.
  function schreibeAktuell(knopfZustand = "an", meldung = "") {
    const mitKnopf = !!aktuell && !istSommer(aktuell);
    schreibe(textAktuell(meldung), mitKnopf ? knopfZustand : null);
  }

  // Das Flugdatum des aktuellen Luftbilds holen (oder aus dem Gedächtnis).
  async function frageAktuell(meineNr) {
    const kachel = kachelVon(punkt);
    const bekannt = gemerkt.get(kachel);
    if (bekannt && "aktuell" in bekannt) return bekannt.aktuell;
    const text = await hole(infoAdresse(dienste.infoAktuell, EBENE_INFO_AKTUELL, punkt, 5));
    const datum = aktuellesFlugdatum(leseFluege(text));
    if (meineNr === nr) gemerkt.set(kachel, { ...(gemerkt.get(kachel) || {}), aktuell: datum });
    return datum;
  }

  // Die Flüge im Archiv holen (oder aus dem Gedächtnis).
  async function frageArchiv(meineNr) {
    const kachel = kachelVon(punkt);
    const bekannt = gemerkt.get(kachel);
    if (bekannt && bekannt.archiv) return bekannt.archiv;
    const text = await hole(infoAdresse(dienste.infoArchiv, EBENE_INFO_ARCHIV, punkt, 100));
    const fluege = leseFluege(text);
    if (meineNr === nr) gemerkt.set(kachel, { ...(gemerkt.get(kachel) || {}), archiv: fluege });
    return fluege;
  }

  // ---- Sommerbild an und aus ----
  // Wieder das aktuelle Luftbild: Es liegt unter dem Sommerbild bereit.
  function sommerbildAus() {
    sommerAn = false;
    vonSelbst = false;
    entferneSommerbild();
    schreibeAktuell();
  }

  // Das Sommerbild suchen und zeigen. „selbst“: Die Prüfung der Vorschläge
  // schaltet es ein (siehe unten) – nicht die Nutzerin.
  async function sommerbildEin(selbst = false) {
    const meineNr = nr;
    const meinWunsch = ++wunsch;
    sucht = true;
    schreibe("Sommerbild wird gesucht …", "aus");
    try {
      const fluege = await frageArchiv(meineNr);
      if (meineNr !== nr) return;
      // Soll die Karte inzwischen das aktuelle Luftbild zeigen
      // (zeigeAktuelles – Rasen und Wege, Zauberstab), kommt das Sommerbild
      // nicht mehr. (Die Zeile hat zeigeAktuelles schon geschrieben.)
      if (meinWunsch !== wunsch) return;
      sucht = false;
      // Wollte die Prüfung das Sommerbild, ist sie aber inzwischen vorbei
      // („Später“, alles geprüft) – oder läuft jetzt eine Prüfung, die es
      // nicht will (Rasen und Wege, siehe pruefungBeginnt) –, kommt es nicht
      // mehr.
      if (selbst && !(pruefungLaeuft && mitSommerbild)) {
        schreibeAktuell();
        return;
      }
      const sommerbild = juengstesSommerbild(fluege);
      if (!sommerbild) {
        // Das Datum bleibt stehen, der Knopf bleibt ausgegraut da.
        schreibeAktuell("aus", MELDUNG_KEIN_SOMMERBILD);
        return;
      }
      sommerAn = true;
      vonSelbst = selbst;
      sommerJahr = sommerbild.datum.jahr;
      zeigeSommerbild(sommerbild.jahrgang);
      schreibe(`Sommerbild vom ${ungetrennt(datumText(sommerbild.datum) + " · mit Laub")}`, "an");
    } catch {
      if (meineNr !== nr || meinWunsch !== wunsch) return;
      sucht = false;
      // Der Knopf bleibt bedienbar – für einen neuen Versuch.
      schreibeAktuell("an", MELDUNG_ARCHIV_FEHLT);
    }
  }

  knopf.addEventListener("click", () => {
    // Ausgegraut (es wird schon gesucht, oder es gibt kein Sommerbild): nichts tun.
    if (!punkt || knopfAus()) return;
    // Was die Nutzerin selbst wählt, gilt – auch während der Prüfung: Schaltet
    // sie das Sommerbild aus, bleibt es aus; schaltet sie es ein, bleibt es
    // auch nach der Prüfung an.
    if (sommerAn) sommerbildAus();
    else sommerbildEin(false);
  });

  // ---- Während der Prüfung der Vorschläge (editor.js) ----
  // Bäume und Hecken erkennt man auf einem Luftbild ohne Laub schlecht. Ist
  // das aktuelle Luftbild ohne Laub aufgenommen (siehe ohneLaub in
  // luftbild.js), schaltet die Prüfung deshalb von selbst auf das
  // Sommerbild – und danach wieder zurück. Hat die Nutzerin es schon selbst
  // eingeschaltet, bleibt es nach der Prüfung an. Kommt das Flugdatum erst,
  // während schon geprüft wird, schaltet es dann um. Versucht wird das
  // einmal je Prüfung: Schaltet die Nutzerin es aus, bleibt es aus. Nie in
  // einer Prüfung, die das Sommerbild nicht will (Rasen und Wege, siehe
  // pruefungBeginnt).
  function vielleichtVonSelbst() {
    if (!pruefungLaeuft || !mitSommerbild || versucht || !punkt || sommerAn || knopfAus()) return;
    if (!aktuell || !ohneLaub(aktuell)) return;
    versucht = true;
    sommerbildEin(true);
  }

  // Wie das Flugdatum ankommt, ist oben beschrieben (zeige). Danach: siehe
  // vielleichtVonSelbst.
  function datumDa(meineNr, datum) {
    if (meineNr !== nr) return;
    aktuell = datum;
    schreibeAktuell();
    vielleichtVonSelbst();
  }

  return {
    // Die Zeile für einen geöffneten Garten zeigen und das Flugdatum holen.
    // Die Zeile ist sofort da (mit „wird abgefragt“) und gleich hoch wie mit
    // Knopf (siehe style.css), und auch die Meldungen nach einem Tipp auf
    // „Sommerbild“ stehen in ihr: So ändert die Flächenbilanz ihre Höhe
    // nicht, wenn eine Antwort kommt – das Grundstück wurde ja schon passend
    // zu ihr eingepasst. (Nur am Handy hochkant kann die aufgeklappte Karte
    // dabei höher werden – am kleinsten mit der langen Meldung um eine
    // Zeile; dort ist das Grundstück aber passend zur zugeklappten Karte
    // eingepasst.)
    zeige(parcels) {
      const meineNr = ++nr;
      entferneSommerbild();
      sommerAn = false;
      vonSelbst = false;
      pruefungLaeuft = false;
      mitSommerbild = true;
      sucht = false;
      aktuell = null;
      punkt = mitteIn25832(parcels);
      zeile.hidden = false;
      if (!punkt) {
        schreibeAktuell();
        return;
      }
      schreibe("Luftbild: Flugdatum wird abgefragt …", null);
      frageAktuell(meineNr)
        .then((datum) => datumDa(meineNr, datum))
        .catch(() => datumDa(meineNr, null));
    },

    // Beim Schließen des Editors: wieder nur das aktuelle Luftbild.
    verberge() {
      nr++;
      entferneSommerbild();
      sommerAn = false;
      vonSelbst = false;
      pruefungLaeuft = false;
      mitSommerbild = true;
      sucht = false;
      vermerkeImKopf();
      punkt = null;
    },

    // Die Prüfung der Vorschläge beginnt: Ist das aktuelle Luftbild ohne
    // Laub, kommt das Sommerbild (siehe vielleichtVonSelbst).
    // Mit { sommerbild: false } – für Rasen und Wege und den Zauberstab
    // (Fahrplan-Schritt 4, Entscheidung F4: geprüft auf dem aktuellen
    // Luftbild) – kommt es während dieser Prüfung nicht von selbst: auch
    // nicht, wenn das Flugdatum erst später ankommt, und auch nicht aus
    // einer Suche, die eine frühere Prüfung (Bäume und Hecken) begonnen hat.
    // Ein Sommerbild, das schon zu sehen ist, bleibt dabei – das nimmt
    // zeigeAktuelles() weg.
    pruefungBeginnt({ sommerbild = true } = {}) {
      pruefungLaeuft = true;
      mitSommerbild = sommerbild !== false;
      versucht = false;
      vielleichtVonSelbst();
    },

    // Die Prüfung ist vorbei („Später“, alles geprüft): Hat sie das
    // Sommerbild selbst eingeschaltet, kommt wieder das aktuelle Luftbild.
    // Hat die Nutzerin es eingeschaltet, bleibt es.
    pruefungEndet() {
      pruefungLaeuft = false;
      if (sommerAn && vonSelbst) sommerbildAus();
      vonSelbst = false;
    },

    // Wieder das aktuelle Luftbild (Fahrplan-Schritt 4: Rasen und Wege und
    // der Zauberstab werden darauf geprüft, Entscheidung F4). Ein
    // Sommerbild, das gerade zu sehen ist – auch eines, das die Nutzerin
    // selbst eingeschaltet hat –, kommt weg wie nach einem zweiten Tipp auf
    // „Sommerbild“. Sucht die Zeile gerade im Archiv danach, bringt diese
    // Suche keins mehr. Der Knopf bleibt: Wer es danach selbst wieder
    // einschaltet, bekommt es.
    zeigeAktuelles() {
      wunsch++;
      if (sommerAn) sommerbildAus();
      else if (sucht) {
        sucht = false;
        schreibeAktuell();
      }
    },

    // Das Flugdatum des aktuellen Luftbilds am offenen Garten als
    // „JJJJ-MM-TT“ – oder null (noch nicht da, nicht abrufbar oder kein
    // Garten offen). Für die Bausteine von Fahrplan-Schritt 4 (etwa
    // neuerZustand in flaechenvorschlaege.js).
    flugdatum() {
      return punkt && aktuell ? alsTag(aktuell) : null;
    },

    // Alle Flugdaten, die die Zeile schon kennt – je Luftbild-Kachel des
    // Landes, z. B. { "451_5744": "2025-06-18" }. ladeAnalysebild in
    // analysebild.js nimmt sie als „bekannteDaten“ und fragt für diese
    // Kacheln nicht noch einmal (sonst ginge dieselbe Frage zweimal hinaus).
    // Nur echte Antworten mit einem Datum (siehe frageAktuell); eine Kachel
    // ohne Datum fehlt – dann fragt die Analyse selbst.
    flugdaten() {
      const daten = {};
      for (const [kachel, bekannt] of gemerkt) {
        if (bekannt && bekannt.aktuell) daten[kachel] = alsTag(bekannt.aktuell);
      }
      return daten;
    },
  };
}
