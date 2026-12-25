// =========================================================================
// Grünriss – Die Prüf-Karte: einen Vorschlag zeigen und beantworten
// -------------------------------------------------------------------------
// Während die Vorschläge der automatischen Bestandsaufnahme geprüft werden,
// steht diese Karte an Stelle der übrigen Werkzeugleiste (das Grundgerüst
// steht in index.html, „ed-pruefkarte“). Sie zeigt EINEN Vorschlag:
//
//   oben       „Vorschlag 3“ – dieselbe Nummer wie auf der Karte – und
//              rechts „Später“ (die Prüfung ruht, die Vorschläge bleiben)
//   Titel      „Baum, etwa 8 m hoch“ (der Typ fett gesetzt), rechts daneben
//              der Stand der Daten („Stand Juni 2024“)
//   Begründung höchstens zwei Zeilen („Krone rund 6,5 m breit. …“) – am
//              kleinsten Handy hochkant drei, denn zwei reichen dort für
//              keine Hecke (siehe style.css). Ist sie länger, endet sie mit
//              „…“ – ganz steht sie im Hinweis, der mit der Maus erscheint,
//              und für Vorlese-Programme
//   Knöpfe     „Stimmt“, „Ändern“, „Gibt es nicht“ – darunter „Alle n
//              übernehmen“ (nur in Runde 1, wenn noch mindestens zwei offen
//              sind) und „Überspringen“ (wenn in der Ladung noch ein anderer
//              offen ist)
//   Status     eine Zeile: „9 Vorschläge – zählen erst nach „Stimmt““,
//              „Übernommen · Vorschlag 2 von 9“ … (Vorlese-Programme sagen
//              sie an, wenn sie sich ändert)
//
// ALLE Texte kommen aus dem Baustein des Teils, der gerade geprüft wird
// (titelTeile, standAngabe, begruendung, etikett, KNOEPFE): vorschlaege.js
// für Bäume, Hecken, Gartenhäuser und Gebäude (Teil A),
// flaechenvorschlaege.js für Rasen und Wege (Teil B, Fahrplan-Schritt 4) –
// beide bieten dieselben Namen, der Editor gibt ihn als Angabe „T“ mit.
// Die Statuszeile setzt der Editor (siehe statusZeile in pruefung.js); in
// Teil B gibt es sie auch in einer kurzen Form, die die Karte nimmt, wenn
// die normale nicht in eine Zeile passt (am kleinsten Handy). Was eine
// Antwort bewirkt, entscheidet der Editor: Die Karte meldet nur, welcher
// Knopf gedrückt wurde.
// =========================================================================

import * as V from "./vorschlaege.js";
import * as FV from "./flaechenvorschlaege.js";
const { KNOEPFE, LADUNG_MAX, OFFEN_MAX } = V;

// Ein Titel aus LAENGSTE_TEXTE („Nachbarbaum, etwa 37,5 m hoch“, „Rasen,
// rund 9.000 m²“) in seine zwei Teile – den Typ (fett) und den Rest –, so
// wie titelTeile sie liefert. Der Typ endet vor dem ersten Komma bzw. vor
// „ laut Kataster“.
function titelZerlegt(text) {
  const ende = text.search(/,| laut /);
  const typ = ende < 0 ? text : text.slice(0, ende);
  return { typ, rest: text.slice(typ.length) };
}

// -------------------------------------------------------------------------
// Eine Zeile mit vielen Texten ausmessen – alle auf einmal: Von „zeile“
// entsteht je Text aus „texte“ eine Kopie (setze(text) schreibt ihn vorher
// in die Zeile), alle zusammen stehen kurz unsichtbar daneben, genauso breit
// wie die Zeile selbst. So rechnet der Browser die Anordnung nur einmal aus
// statt einmal je Text – bei Hunderten Texten merkt man das (beim Öffnen
// eines Gartens und beim Drehen des Handys). „lies“: was an einer Kopie
// gemessen wird (sonst ihre Höhe). Rückgabe: je Text ein Wert, in derselben
// Reihenfolge. Die Zeile muss dafür zu sehen sein; danach steht der letzte
// Text darin – der Aufrufer setzt den richtigen wieder ein.
// -------------------------------------------------------------------------
export function messeFassungen(zeile, texte, setze, lies = (kopie) => kopie.getBoundingClientRect().height) {
  const breite = zeile.getBoundingClientRect().width;
  const kopien = texte.map((text) => {
    setze(text);
    const kopie = zeile.cloneNode(true);
    kopie.style.width = `${breite}px`;
    return kopie;
  });
  const kiste = document.createElement("div");
  // (Aus dem Fluss genommen und ohne Höhe: Sie verschiebt nichts.)
  kiste.style.cssText = "position:absolute;height:0;overflow:hidden;visibility:hidden";
  kiste.append(...kopien);
  zeile.after(kiste);
  try {
    return kopien.map(lies);
  } finally {
    kiste.remove();
  }
}

// -------------------------------------------------------------------------
// Richtet die Karte ein. „aktionen“: was bei einem Knopf geschieht –
// { stimmt, aendern, gibtEsNicht, alle, ueberspringen, spaeter } (je eine
// Funktion ohne Angaben). Rückgabe: { zeige, fokus, verberge, zuSehen,
// missMitLaengstenTexten }.
// -------------------------------------------------------------------------
export function initVorschlagKarte(aktionen) {
  const karte = document.getElementById("ed-pruefkarte");
  const titelZeile = karte.querySelector(".pruefkarte__titelzeile");
  const elNummer = document.getElementById("pk-nummer");
  const elStand = document.getElementById("pk-stand");
  const elTyp = document.getElementById("pk-typ");
  const elRest = document.getElementById("pk-rest");
  const elBegruendung = document.getElementById("pk-begruendung");
  const elStatus = document.getElementById("pk-status");
  const knopf = {
    stimmt: document.getElementById("pk-stimmt"),
    aendern: document.getElementById("pk-aendern"),
    gibtEsNicht: document.getElementById("pk-gibt-es-nicht"),
    alle: document.getElementById("pk-alle"),
    ueberspringen: document.getElementById("pk-ueberspringen"),
    spaeter: document.getElementById("pk-spaeter"),
  };

  // Beschriftungen (aus vorschlaege.js) und was ein Tipp auslöst.
  knopf.stimmt.textContent = KNOEPFE.stimmt;
  knopf.aendern.textContent = KNOEPFE.aendern;
  knopf.gibtEsNicht.textContent = KNOEPFE.gibtEsNicht;
  knopf.ueberspringen.textContent = KNOEPFE.ueberspringen;
  knopf.spaeter.textContent = KNOEPFE.spaeter;
  Object.entries(knopf).forEach(([name, el]) => el.addEventListener("click", () => aktionen[name]()));

  const setzeTitel = ({ typ, rest }) => {
    elTyp.textContent = typ;
    elRest.textContent = rest;
  };
  const setzeBegruendung = (text) => {
    elBegruendung.textContent = text;
    // Ganz zu lesen auch dann, wenn sie abgeschnitten ist (Hinweis unter
    // der Maus).
    elBegruendung.title = text;
  };

  // Wie viele Zeilen hat ein Text gerade? (Aus seiner Höhe und der Höhe
  // einer Zeile – die Statuszeile hat eine feste Zeilenhöhe, style.css.)
  function zeilenVon(el) {
    const zeile = parseFloat(getComputedStyle(el).lineHeight);
    const hoehe = el.getBoundingClientRect().height;
    return zeile > 0 ? Math.round(hoehe / zeile) : 1;
  }
  // Die Statuszeile: die normale Form – passt sie nicht in eine Zeile (nur
  // am kleinsten Handy, 320 Bildpunkte) und gibt es eine kurze („Übernommen
  // · 2 von 3“, nur in Teil B), die kurze. Gemessen wird die Form, die zu
  // sehen ist (Bauplan 2.7). Die Karte muss dafür sichtbar sein.
  let statusJetzt = { text: "", schmal: null };
  function setzeStatus(text, schmal) {
    statusJetzt = { text, schmal };
    elStatus.textContent = text;
    if (schmal && schmal !== text && zeilenVon(elStatus) > 1) elStatus.textContent = schmal;
  }
  // Wird das Handy gedreht, passt vielleicht wieder die normale Form – oder
  // nicht mehr.
  window.addEventListener("resize", () => {
    if (!karte.hidden && statusJetzt.schmal) setzeStatus(statusJetzt.text, statusJetzt.schmal);
  });

  // Einen Vorschlag zeigen.
  //   v              der Vorschlag (aus den offenen Vorschlägen des Teils)
  //   T              der Baustein des Teils: vorschlaege.js (Teil A, so ohne
  //                  Angabe) oder flaechenvorschlaege.js (Teil B)
  //   genau          "fein" oder "grob" (wie genau die Höhen waren, siehe
  //                  titelTeile – nur Teil A)
  //   status         der Text der Statuszeile
  //   statusSchmal   ihre kurze Form (nur Teil B, sonst null)
  //   alle           wie viele „Alle n übernehmen“ übernähme (0: kein Knopf)
  //   ueberspringen  gibt es einen anderen offenen Vorschlag in der Ladung?
  function zeige(v, { T = V, genau, status, statusSchmal = null, alle = 0, ueberspringen = false }) {
    elNummer.textContent = T.etikett(v);
    elStand.textContent = T.standAngabe(v);
    setzeTitel(T.titelTeile(v, genau));
    setzeBegruendung(T.begruendung(v));
    knopf.alle.hidden = !(alle > 0);
    knopf.alle.textContent = T.KNOEPFE.alle(alle);
    knopf.ueberspringen.hidden = !ueberspringen;
    karte.hidden = false;
    setzeStatus(status, statusSchmal);
  }

  // Für platzFuerLeiste (editor.js): die Karte mit ihren längsten Texten
  // ausmessen. Alle Knöpfe sind dabei zu sehen („Alle 10 übernehmen“ – mehr
  // gibt es nicht), und je Zeile steht der Text, mit dem sie am höchsten
  // wird (die Zeilen hängen nicht voneinander ab): der breiteste Stand, der
  // Titel, die Begründung (höchstens zwei Zeilen, am kleinsten Handy drei)
  // und die Statuszeile.
  // mitB: auch die längsten Texte von Teil B (Rasen und Wege,
  // flaechenvorschlaege.js) – seine Statuszeile so, wie sie zu sehen wäre:
  // die normale, wenn sie in eine Zeile passt, sonst die kurze.
  // „messen“ misst dann die Leiste aus. Danach ist die Karte wieder genau
  // so wie vorher. (Der Browser zeichnet dazwischen nicht.)
  function missMitLaengstenTexten(messen, { mitB = false } = {}) {
    const texte = [elNummer, elStand, elTyp, elRest, elBegruendung, elStatus, knopf.alle];
    const vorher = {
      texte: texte.map((el) => el.textContent),
      titel: elBegruendung.title,
      alle: knopf.alle.hidden,
      ueberspringen: knopf.ueberspringen.hidden,
      karte: karte.hidden,
    };
    // Aus „kandidaten“ den Text, mit dem „zeile“ am höchsten wird (bei
    // gleicher Höhe der erste) – er bleibt dann stehen. „lies“: etwas
    // anderes als die Höhe vergleichen (siehe messeFassungen).
    const hoechster = (kandidaten, setze, zeile, lies) => {
      const werte = messeFassungen(zeile, kandidaten, setze, lies);
      setze(kandidaten[werte.indexOf(Math.max(...werte))]);
    };
    try {
      karte.hidden = false;
      knopf.alle.hidden = false;
      knopf.ueberspringen.hidden = false;
      knopf.alle.textContent = KNOEPFE.alle(LADUNG_MAX);
      elNummer.textContent = V.etikett({ rang: OFFEN_MAX });
      // Die Texte beider Teile (Teil B nur mit „mitB“).
      const L = V.LAENGSTE_TEXTE;
      const LB = FV.LAENGSTE_TEXTE;
      const titel = mitB ? [...L.titel, ...LB.titel] : L.titel;
      const stand = mitB ? [...new Set([...L.stand, ...LB.stand])] : L.stand;
      const begruendungen = mitB ? [...L.begruendung, ...LB.begruendung] : L.begruendung;
      // Titel und Stand stehen in einer Zeile: erst der breiteste Stand
      // (mit dem längsten Titel), dann der Titel, mit dem die Zeile am
      // höchsten wird.
      setzeTitel(titelZerlegt(titel.reduce((a, b) => (b.length > a.length ? b : a))));
      hoechster(stand, (t) => (elStand.textContent = t), titelZeile, (kopie) => kopie.lastElementChild.getBoundingClientRect().width);
      hoechster(titel, (t) => setzeTitel(titelZerlegt(t)), titelZeile);
      hoechster(begruendungen, setzeBegruendung, elBegruendung);
      // Die Statuszeile von Teil B: die normalen Formen, die in eine Zeile
      // passen – für die übrigen zeigte die Karte die kurze (siehe
      // setzeStatus), also zählen die kurzen.
      let status = L.status;
      if (mitB) {
        const zeilen = messeFassungen(elStatus, LB.status, (t) => (elStatus.textContent = t), zeilenVon);
        const passen = LB.status.filter((t, i) => zeilen[i] <= 1);
        status = [...L.status, ...passen, ...(passen.length < LB.status.length ? LB.statusSchmal : [])];
      }
      hoechster(status, (t) => (elStatus.textContent = t), elStatus);
      messen();
    } finally {
      texte.forEach((el, i) => (el.textContent = vorher.texte[i]));
      elBegruendung.title = vorher.titel;
      knopf.alle.hidden = vorher.alle;
      knopf.ueberspringen.hidden = vorher.ueberspringen;
      karte.hidden = vorher.karte;
    }
  }

  // Den Fokus in die Karte setzen: auf die Nummer („Vorschlag 3“). So
  // landen Tastatur und Vorlese-Programme beim Öffnen (und nach „Ändern“)
  // in der Prüf-Karte, nicht auf der Seite selbst – der nächste Tab geht zu
  // „Später“, dann zu den Antworten. Die Nummer ist kein Knopf: Hält man
  // die Eingabetaste gedrückt, beantwortet das nichts aus Versehen. (Mit
  // dem Finger oder der Maus sieht man davon nichts – der Fokusrahmen
  // erscheint nur bei Bedienung mit der Tastatur.)
  function fokus() {
    elNummer.focus({ preventScroll: true });
  }

  return {
    zeige,
    fokus,
    verberge() {
      karte.hidden = true;
    },
    zuSehen: () => !karte.hidden,
    missMitLaengstenTexten,
  };
}
