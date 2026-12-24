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
// ALLE Texte kommen aus vorschlaege.js (titelTeile, standAngabe,
// begruendung, etikett, KNOEPFE); die Statuszeile setzt der Editor (siehe
// statusZeile in pruefung.js). Was eine Antwort bewirkt, entscheidet der
// Editor: Die Karte meldet nur, welcher Knopf gedrückt wurde.
// =========================================================================

import { KNOEPFE, LADUNG_MAX, LAENGSTE_TEXTE, OFFEN_MAX, begruendung, etikett, standAngabe, titelTeile } from "./vorschlaege.js";

// Ein Titel aus LAENGSTE_TEXTE („Nachbarbaum, etwa 37,5 m hoch“) in seine
// zwei Teile – den Typ (fett) und den Rest –, so wie titelTeile sie liefert.
// Der Typ endet vor dem ersten Komma bzw. vor „ laut Kataster“.
function titelZerlegt(text) {
  const ende = text.search(/,| laut /);
  const typ = ende < 0 ? text : text.slice(0, ende);
  return { typ, rest: text.slice(typ.length) };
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

  // Einen Vorschlag zeigen.
  //   v              der Vorschlag (aus vorschlaege.offen)
  //   genau          "fein" oder "grob" (wie genau die Höhen waren, siehe
  //                  titelTeile)
  //   status         der Text der Statuszeile
  //   alle           wie viele „Alle n übernehmen“ übernähme (0: kein Knopf)
  //   ueberspringen  gibt es einen anderen offenen Vorschlag in der Ladung?
  function zeige(v, { genau, status, alle = 0, ueberspringen = false }) {
    elNummer.textContent = etikett(v);
    elStand.textContent = standAngabe(v);
    setzeTitel(titelTeile(v, genau));
    setzeBegruendung(begruendung(v));
    elStatus.textContent = status;
    knopf.alle.hidden = !(alle > 0);
    knopf.alle.textContent = KNOEPFE.alle(alle);
    knopf.ueberspringen.hidden = !ueberspringen;
    karte.hidden = false;
  }

  // Für platzFuerLeiste (editor.js): die Karte mit ihren längsten Texten
  // ausmessen. Alle Knöpfe sind dabei zu sehen („Alle 10 übernehmen“ – mehr
  // gibt es nicht), und je Zeile steht der Text, mit dem sie am höchsten
  // wird (die Zeilen hängen nicht voneinander ab): der breiteste Stand, der
  // Titel, die Begründung (höchstens zwei Zeilen, am kleinsten Handy drei)
  // und die Statuszeile.
  // „messen“ misst dann die Leiste aus. Danach ist die Karte wieder genau
  // so wie vorher. (Der Browser zeichnet dazwischen nicht.)
  function missMitLaengstenTexten(messen) {
    const texte = [elNummer, elStand, elTyp, elRest, elBegruendung, elStatus, knopf.alle];
    const vorher = {
      texte: texte.map((el) => el.textContent),
      titel: elBegruendung.title,
      alle: knopf.alle.hidden,
      ueberspringen: knopf.ueberspringen.hidden,
      karte: karte.hidden,
    };
    // Aus „kandidaten“ den Text, mit dem „zeile“ am höchsten wird (bei
    // gleicher Höhe der erste) – er bleibt dann stehen.
    const hoechster = (kandidaten, setze, zeile) => {
      let bester = kandidaten[0];
      let hoehe = -1;
      for (const k of kandidaten) {
        setze(k);
        const h = zeile.getBoundingClientRect().height;
        if (h > hoehe) {
          hoehe = h;
          bester = k;
        }
      }
      setze(bester);
    };
    // Ebenso, aber nach der Breite von „el“ (der Stand ist immer eine Zeile).
    const hoechsterNachBreite = (kandidaten, setze, el) => {
      let bester = kandidaten[0];
      let breite = -1;
      for (const k of kandidaten) {
        setze(k);
        const b = el.getBoundingClientRect().width;
        if (b > breite) {
          breite = b;
          bester = k;
        }
      }
      setze(bester);
    };
    try {
      karte.hidden = false;
      knopf.alle.hidden = false;
      knopf.ueberspringen.hidden = false;
      knopf.alle.textContent = KNOEPFE.alle(LADUNG_MAX);
      elNummer.textContent = etikett({ rang: OFFEN_MAX });
      // Titel und Stand stehen in einer Zeile: erst der breiteste Stand
      // (mit dem längsten Titel), dann der Titel, mit dem die Zeile am
      // höchsten wird.
      setzeTitel(titelZerlegt(LAENGSTE_TEXTE.titel.reduce((a, b) => (b.length > a.length ? b : a))));
      hoechsterNachBreite(LAENGSTE_TEXTE.stand, (t) => (elStand.textContent = t), elStand);
      hoechster(LAENGSTE_TEXTE.titel, (t) => setzeTitel(titelZerlegt(t)), titelZeile);
      hoechster(LAENGSTE_TEXTE.begruendung, setzeBegruendung, elBegruendung);
      hoechster(LAENGSTE_TEXTE.status, (t) => (elStatus.textContent = t), elStatus);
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
