// =========================================================================
// Grünriss – Planansicht „Plan ansehen“ (Schritt 3): die Bedienung des Blatts
// -------------------------------------------------------------------------
// Zeigt einen gespeicherten Garten als Bestandsplan auf Papier – als
// Buntstift-Skizze oder sauber und flächig, mit Legende, Maßstab,
// Nordpfeil, einfachen Etiketten und einem Steckbrief beim Antippen. Am
// Handy mit zwei Fingern zoombar, am Rechner mit Mausrad, + und −.
//
// Nur zum Ansehen: Der Garten bleibt unverändert, gespeichert wird nichts,
// es gibt keinen neuen Speicher-Schlüssel. Die Wahl Skizze/Sauber und
// „Zoom-Hinweis schon gezeigt“ leben nur im Arbeitsspeicher, bis die Seite
// neu geladen wird. Dieser Baustein greift auf keinen Speicher des Browsers
// zu (weder localStorage noch sessionStorage); was hier scheitern kann – der
// Eintrag im Verlauf des Browsers –, steht in try/catch.
//
// Drei Bausteine mit je einer Aufgabe (Bauplan, Abschnitt 4):
//   plandaten.js   rechnet: Garten -> Plan in Metern, Antippen, Texte
//   planblatt.js   zeichnet: Plan + Ansicht -> SVG (rough.js, Etiketten)
//   planansicht.js bedient: dieser Baustein – Blatt öffnen und schließen,
//                  Zoomen und Verschieben, Steckbrief, Legende, Lagen
//
// Was hier steht:
//   oeffnePlan(garten, optionen)  das Blatt öffnen (siehe dort; mit dem
//                                 Klick, der es öffnet, zählt ein zweiter
//                                 Tipp eines Doppeltipps nicht, siehe
//                                 DOPPELTIPP_MS)
//   schliessePlan()               das Blatt von außen schließen
//   istPlanOffen()                ist das Blatt gerade offen?
//   planZustand()                 nur für die Prüfungen: was das Blatt
//                                 gerade zeigt (liest nur)
//
// Aufbau: Das Blatt ist der <dialog id="plan"> aus index.html (dort steht
// er leer; fehlt er, legt dieser Baustein ihn selbst an). Beim ersten Öffnen
// baut planansicht.js den Inhalt hinein – so funktioniert auch die Testseite
// der Browser-Tests (tests/planansicht-seite.html), ganz ohne die App.
// Mit showModal() liegt das Blatt über allem; der Rest der Seite ist
// solange gesperrt, auch die Tasten des Editors (der fragt, ob ein
// <dialog> offen ist). Kennt der Browser kein showModal (Safari vor 15.4),
// erscheint das Blatt mit dem Attribut „open“ (siehe dialogAuf).
//
// Für Vorlese-Programme: Öffnet sich ein Steckbrief, sagt ein unsichtbarer
// Bereich (role="status") seinen Titel und seine erste Angabe an.
//
// Die drei Lagen (Bauplan 5.3):
//   breit     Rechner und Tablet (STANDARD.lageBreit): Kopf und Umschalter
//             oben, Legende von Anfang an als Spalte rechts, Steckbrief
//             links unten, + und − unten rechts
//   quer      sonst, wenn das Fenster breiter als hoch ist
//             (STANDARD.lageQuer) – auch das kleinste Handy quer: links eine
//             Spalte mit Kopf und Umschalter, rechts Legende-Knopf, Maßstab
//             und „Einpassen“; der Plan nutzt die ganze Höhe
//   hochkant  sonst: Kopf oben, unten im Daumenbereich Umschalter und
//             Legende-Knopf, darüber Nordpfeil mit Maßstab und „Einpassen“
// Am Handy (hochkant und quer) ist höchstens eine Karte offen – Steckbrief
// oder Legende –, und keine Karte verdeckt „‹ Zurück“, den Umschalter oder
// den Legende-Knopf.
//
// Zoomen und Verschieben: Während einer Geste wird nur das fertige Bild per
// CSS verschoben und vergrößert (flüssig); danach wird neu gezeichnet –
// Striche und Schrift sind dann wieder scharf, und Etiketten, die vorher
// keinen Platz hatten, erscheinen. Das Plan-Bild ist in jede Richtung
// STANDARD.kulissePx (240 px) größer als der Bildschirm, die „Kulisse“: Beim
// Ziehen mit einem Finger (gleicher Maßstab) kommt am Rand gemalter Plan
// herein statt leeres Papier. Nachgezeichnet wird schon während der Geste,
// aber erst, wenn drei Viertel der Kulisse aufgebraucht sind – ein üblicher
// Zug kommt ohne Neuzeichnen aus, auch ein schneller Wischer (siehe
// nachzeichnenImZug).
//
// Am iPhone muss alles, was sich bewegt, billig zu malen sein (Rückmeldung
// D7: „beim Zoomen und Bewegen extrem verruckelt“). Darum gibt es im Plan
// keine SVG-Filter und keinen Mischmodus mehr (STANDARD.koernung „kachel“);
// die Körnung des Papiers ist eine kleine Rasterkachel (Abschnitt 14).
// Beim Antippen erscheint der Steckbrief, bevor neu gezeichnet wird. Und
// solange das Blatt offen ist, ist die App darunter unsichtbar (Klasse
// „plan-offen“ am <html>, siehe appDarunterVerstecken) – sonst malte der
// Browser die Etiketten des Editors bei jedem Bild mit.
//
// Doppeltipps (aus Gewohnheit, wie in Karten-Apps) zählen einmal: auf
// „Plan ansehen“, auf die Knöpfe, die das Blatt schließen, und auf den Plan
// selbst (siehe DOPPELTIPP_MS und merkeTipp). Mit der Tastatur zählt eine
// festgehaltene Enter-Taste einmal.
//
// Verlauf und Esc (in Chromium nachgemessen, Bauplan 1.3): Beim Öffnen legt
// das Blatt einen Eintrag im Verlauf an (ohne neue Adresse). Die
// Zurück-Geste oder -Taste des Browsers schließt dann das Blatt, statt die
// App zu verlassen. Esc behandelt das Blatt selbst (der Reihe nach
// Steckbrief, Legende, Blatt), und jedes Schließen räumt den eigenen Eintrag
// wieder ab – nach keinem Schließweg bleibt einer zurück.
// =========================================================================

// Die Handschrift Caveat (OFL) kommt aus dem Bündel der App – erst mit
// diesem Baustein geladen, also beim ersten „Plan ansehen“.
import "@fontsource-variable/caveat";
import "./planansicht.css";
// Rechnen: Plan-Daten, Antippen und was das Blatt über den Garten sagt.
import {
  STANDARD,
  etikettText,
  fussVon,
  hinweisVorschlaege,
  kopfVon,
  legendeVon,
  objektBei,
  offenEintrag,
  planAusGarten,
  steckbriefVon,
} from "./plandaten.js";
// Zeichnen: der Plan als SVG und die kleinen Bilder dazu.
import { auswahlUmriss, eingepassteAnsicht, legendenSymbol, papierSvg, randInfo, zeichnePlan } from "./planblatt.js";

// =========================================================================
// 1. Einstellungen, die nur die Bedienung betreffen
// -------------------------------------------------------------------------
// (Alle übrigen Werte stehen in STANDARD, oben in plandaten.js.)
// =========================================================================

// Ab so vielen Objekten steht vor dem ersten Zeichnen kurz „Plan wird
// gezeichnet …“ da. Das Zeichnen läuft am Stück und hält die Seite so lange
// an – ein Hinweis, der erst nach einer gewissen Zeit erscheinen soll, käme
// darum nie zum Zug. Also entscheidet die Größe des Gartens vorher: Der
// große Testgarten (300 Objekte) braucht in Chromium rund 0,2 s, am Handy
// eher mehr; der Beispielgarten (23 Objekte) ist sofort da.
const ZEICHNEN_HINWEIS_AB_OBJEKTEN = 200;

// Ein Tipp dauert höchstens so lange (Millisekunden) – wer länger drückt,
// wählt nichts aus.
const TIPP_HOECHSTENS_MS = 700;

// Nach dem letzten Dreh am Mausrad wird so lange gewartet, bevor neu
// gezeichnet wird (vorher nur die flüssige Vorschau).
const MAUSRAD_RUHE_MS = 160;

// So lange wartet das Blatt auf die Antwort des Verlaufs (history.back()
// wirkt nicht sofort, sondern ein paar Millisekunden später).
const VERLAUF_WARTEN_MS = 300;

// So lang darf die Maßstabsleiste höchstens sein (Bildpunkte) – quer
// kürzer, damit die rechte Spalte schmal bleibt und der Plan Platz hat.
// Nordpfeil und Maßstab bekommen eine feste Fläche (Pfeil 40 px, Leiste,
// Platz für die Zahl am Ende; 46 px hoch): So belegen sie immer denselben
// Platz, gleich bei welchem Zoom – auch schon beim ersten Einpassen, bevor
// sie gezeichnet sind.
const MASSSTAB_MAX_PX = { hochkant: 110, quer: 80, breit: 140 };
const RANDINFO_PX = (lage) => ({ breite: 40 + MASSSTAB_MAX_PX[lage] + 30, hoehe: 46 });

// Abstand (Bildpunkte) zwischen den Bedienelementen und dem Bereich, in dem
// der Plan eingepasst wird und Etiketten stehen dürfen.
const LUFT_PX = { hochkant: 4, quer: 6, breit: 8 };

// Abstand zwischen einem gewählten Objekt und der Karte des Steckbriefs,
// wenn das Objekt neben die Karte rückt.
const KARTE_LUFT_PX = 12;

// Ein Tipp auf ein Etikett – oder höchstens so viele Bildpunkte daneben –
// wählt das Objekt, zu dem das Etikett gehört. (Viele Etiketten stehen neben
// ihrem Objekt, und am Handy tippt man gern auf die Schrift.)
const ETIKETT_TREFFER_PX = 6;

// Zwei Finger, die gemeinsam schieben, ändern ihren Abstand kaum. Solange er
// sich um höchstens diesen Anteil ändert (3 %), verschieben sie nur – dann
// wird wie beim Ziehen mit einem Finger schon in der Geste nachgezeichnet,
// und am Rand erscheint kein leerer Streifen. Erst danach zoomen sie
// (stetig von dort aus, ohne Sprung).
const ZWEI_FINGER_RUHIG = 0.03;

// Der zweite Tipp eines Doppeltipps: Wer „Plan ansehen“ aus Gewohnheit
// doppelt antippt (oder doppelt klickt), trifft mit dem zweiten Tipp schon
// das Blatt – ist der Baustein einmal geladen, steht es nach dem ersten Tipp
// sofort da. Ein Tipp oder Klick so kurz danach (Millisekunden) und so nah
// an der Stelle des ersten (Bildpunkte) zählt auf dem Blatt darum nicht: Er
// öffnete sonst den Steckbrief des Objekts, das dort liegt, oder träfe einen
// Knopf des Blatts (gefunden beim Einbau, Stufe E8). Dieselben Werte wie im
// Editor (DOPPELKLICK_MS und DOPPELTIPP_PX in editor.js).
// Ebenso auf dem Blatt selbst: Ein Doppeltipp auf ein Objekt zählt einmal
// (siehe merkeTipp). Liegt das Objekt unter der Karte des Steckbriefs, rückt
// der Plan schon nach dem ersten Tipp – der zweite träfe sonst das Objekt,
// das jetzt an der Stelle liegt, und öffnete dessen Steckbrief (gefunden bei
// der Prüfung nach dem Einmischen der Ruckel-Behebung).
const DOPPELTIPP_MS = 500;
const DOPPELTIPP_PX = 12;

// Dasselbe beim Schließen: Wer „‹ Zurück“, „Prüfen“ oder „Weiter planen“
// doppelt antippt, trifft mit dem zweiten Tipp die App unter dem Blatt –
// es ist nach dem ersten Tipp sofort zu. Dort klappte er sonst die
// Flächenbilanz auf, setzte den Fokus ins Suchfeld (am Handy ginge die
// Tastatur auf) oder wählte auf der Karte einen Vorschlag (gefunden bei der
// Prüfung des Einbaus). Ein Tipp binnen DOPPELTIPP_MS und höchstens
// DOPPELTIPP_PX neben dem ersten zählt darum auch dort nicht (siehe
// schuetzeNachSchliessen) – mit allen Ereignissen, die zu einem Tipp
// gehören.
const TIPP_EREIGNISSE = ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "dblclick"];
// Mit diesen Ereignissen beginnt ein Tipp.
const TIPP_ANFANG = new Set(["pointerdown", "mousedown", "touchstart"]);
// Spätestens nach so vielen Millisekunden fällt der Schutz weg, auch wenn
// kein Tipp mehr kommt (entschieden wird vorher nach dem Augenblick jedes
// Tipps, siehe schuetzeNachSchliessen).
const SCHUTZ_HOECHSTENS_MS = 3000;

// Kennungen der Bilder im SVG (zwei Bilder auf einer Seite dürfen keine
// gleichen Kennungen haben): Plan, Papier-Ebene, Maßstab, Legende,
// Steckbrief-Symbol.
const ID = { plan: "pa", papier: "pp", rand: "pr", legende: "pl", steckbrief: "ps" };

// Körnung des Papiers als Rasterkachel (STANDARD.koernung „kachel“, siehe
// Abschnitt 14): zwei kleine Bilder mit Rauschen, das sich nahtlos
// wiederholt – wie die zwei Rauschen des Papier-Filters im Prototyp.
//   korn    feine Flecken (wie im Prototyp: baseFrequency 0,55, 3
//           Oktaven), dazu helle Pünktchen in Papierfarbe, wo der Buntstift
//           das Papier nicht ganz getroffen hat (wie der Stift-Filter, nur
//           zarter – die Kachel liegt auch über der Schrift). Die Kachel ist
//           px CSS-Pixel groß, gerechnet in doppelter Pixeldichte.
//   wolken  große, weiche Flecken (wie im Prototyp: baseFrequency 0,006, 2
//           Oktaven): grob gerechnet (rechenPx Bildpunkte) und vom Browser
//           weich auf px CSS-Pixel vergrößert
const KORN = { px: 96 };
const WOLKEN = { px: 640, rechenPx: 80 };

// Ziehen: Nachgezeichnet wird erst, wenn von der Kulisse nur noch dieser
// Anteil übrig ist (siehe nachzeichnenImZug) – bei 240 px Kulisse nach
// 180 px Zug, ganz gleich, wie schnell der Finger ist. Der Rest ist die
// Reserve für die Strecke, die der Finger bis zum nächsten Ereignis schafft.
const KULISSE_RESERVE = 0.25;

// =========================================================================
// 2. Zustand des Blatts
// -------------------------------------------------------------------------
// Es gibt nur ein Blatt. Alles, was es gerade zeigt, steht in Z.
// =========================================================================
const Z = {
  dialog: null, // der <dialog id="plan">
  el: null, // die Teile des Blatts (Kopf, Fuß, Karten …), siehe baueBlatt
  garten: null,
  plan: null, // Plan-Daten aus planAusGarten
  quelle: "liste", // "liste" (Meine Gärten) oder "editor"
  rueckrufe: {}, // beimWeiterPlanen, beimPruefen
  stil: STANDARD.stilBeimStart,
  lage: "hochkant",
  breite: 0, // Größe der Planfläche in Bildpunkten
  hoehe: 0,
  ursprung: { x: 0, y: 0 }, // Lage der Planfläche im Fenster
  frei: { links: 0, rechts: 0, oben: 0, unten: 0 }, // so viel belegen die Bedienelemente
  fit: null, // die eingepasste Ansicht { s, ox, oy }
  ansicht: null, // die gezeichnete Ansicht { s, ox, oy }
  selbstVerschoben: false, // selbst gezoomt oder verschoben (dann „Einpassen“)
  // So weit ist der Plan gerückt, damit das gewählte Objekt neben der Karte
  // des Steckbriefs zu sehen ist ({ dx, dy } in Bildpunkten) – oder null.
  // Das hat die Nutzerin nicht selbst getan: Es zeigt kein „Einpassen“, und
  // geht der Steckbrief zu, rückt der Plan wieder zurück.
  ausweichen: null,
  css: { k: 1, tx: 0, ty: 0 }, // vorläufige Vergrößerung während einer Geste
  wahl: null, // das angetippte Objekt (Treffer von objektBei)
  legendeOffen: false,
  letzte: null, // das Ergebnis der letzten Zeichnung (zeichnePlan)
  etikettenVeraltet: false, // beim Ziehen nachgezeichnet, Etiketten nur mitgewandert
  letzteZeichnungUm: 0,
  zeichnungen: 0,
  // Steht ein Neuzeichnen aus, das bis nach dem nächsten Bild warten darf?
  // (Der Plan ist dann nur per CSS verschoben – siehe spaeterZeichnen.)
  spaeter: false,
  vorherFokus: null, // der Knopf, der das Blatt geöffnet hat
  // Der Klick, der das Blatt geöffnet hat: { x, y, bis } – wo er war und bis
  // wann ein zweiter Tipp dort nicht zählt (siehe DOPPELTIPP_MS). Oder null.
  ersterTipp: null,
  // Ebenso der letzte Tipp auf den Plan (oder auf „ד einer Karte): Ein
  // Tipp bis „bis“ an (fast) derselben Stelle ist der zweite eines
  // Doppeltipps und zählt nicht als Tipp (siehe merkeTipp). Oder null.
  letzterTipp: null,
  nachSchliessen: null, // was nach dem Schließen geschehen soll (Weiter planen, Prüfen)
  eintrag: false, // hat das Blatt einen Eintrag im Verlauf angelegt?
  schriftDa: false,
  meldungArt: null, // "zoom" | "laden" | null
  meldungUhr: 0,
  radUhr: 0,
  groesseUhr: 0,
};

// Bis zum Neuladen merkt sich das Blatt die Wahl Skizze/Sauber und ob der
// Zoom-Hinweis schon da war – nur hier, nicht im Speicher des Browsers.
let stilWahl = STANDARD.stilBeimStart;
let zoomHinweisGezeigt = false;

// Jedes Öffnen bekommt eine Nummer: Wird das Blatt inzwischen geschlossen
// oder ein anderer Garten geöffnet, bricht das ältere Öffnen ab.
let oeffnenNr = 0;

// Das Blatt öffnen und schließen – auch in Browsern, die <dialog> nicht
// kennen (Safari vor 15.4): Dort fehlen showModal() und close(); das Blatt
// erscheint dann einfach mit dem Attribut „open“ (wie die Rückfrage,
// rueckfrage.js), und das Aufräumen (beimSchliessen) ruft dialogZu selbst
// auf, weil dort kein „close“-Ereignis kommt. Ob es offen ist, sagt in jedem
// Browser das Attribut „open“.
const dialogOffen = () => !!Z.dialog && Z.dialog.hasAttribute("open");
function dialogAuf() {
  if (typeof Z.dialog.showModal === "function") Z.dialog.showModal();
  else Z.dialog.setAttribute("open", "");
}
function dialogZu() {
  if (!dialogOffen()) return;
  if (typeof Z.dialog.close === "function") Z.dialog.close();
  else {
    Z.dialog.removeAttribute("open");
    beimSchliessen();
  }
}

// Solange das Blatt offen ist, ist die App darunter unsichtbar: Klasse
// „plan-offen“ am <html>, die Regel dazu steht in planansicht.css. Zu sehen
// war darunter ohnehin nichts – das Blatt deckt das ganze Fenster zu. Aber
// der Browser malte alles weiter mit: Im Editor ist jedes Etikett auf der
// Karte eine eigene Ebene (je Objekt eine, im großen Testgarten 305), und
// das Blatt kam beim Zoomen und Ziehen messbar schlechter mit als auf der
// Testseite (gefunden bei der Prüfung nach dem Einmischen der
// Ruckel-Behebung). Gesetzt wird die Klasse von einem Beobachter am
// Attribut „open“ des Dialogs (siehe baueBlatt): So stimmt sie nach jedem
// Weg, auf dem das Blatt auf- oder zugeht, schon bevor der Browser das
// nächste Bild malt – auch nach close() von außen oder einem Abbrechen
// durch den Browser (dort kommt das Ereignis „close“ erst etwas später).
function appDarunterVerstecken() {
  document.documentElement.classList.toggle("plan-offen", dialogOffen());
}

// Kleine Helfer
const klemme = (v, min, max) => Math.min(max, Math.max(min, v));
const warte = (ms) => new Promise((weiter) => setTimeout(weiter, ms));
const naechstesBild = () => new Promise((weiter) => requestAnimationFrame(() => weiter()));
const istHandy = () => Z.lage !== "breit"; // hochkant oder quer

// Wann wurde getippt oder geklickt? Es zählt der Augenblick des Tipps –
// nicht der, zu dem der Browser ihn abarbeitet (während das Blatt zeichnet,
// kommt ein Tipp leicht verspätet an). Wie tippZeit im Editor.
function tippZeit(ereignis) {
  const jetzt = performance.now();
  return ereignis && ereignis.timeStamp > 0 ? Math.min(ereignis.timeStamp, jetzt) : jetzt;
}
// Der Klick, der das Blatt öffnet (siehe DOPPELTIPP_MS): wo und bis wann –
// oder null. Ohne Klick (etwa mit der Tastatur geöffnet: Dann meldet der
// Browser „detail“ 0) gibt es keinen zweiten Tipp abzufangen.
function ersterTippAus(klick) {
  if (!klick || !(klick.detail > 0) || !Number.isFinite(klick.clientX) || !Number.isFinite(klick.clientY)) return null;
  return { x: klick.clientX, y: klick.clientY, bis: tippZeit(klick) + DOPPELTIPP_MS };
}
// Ist dieser Tipp oder Klick der zweite eines Doppeltipps auf „Plan
// ansehen“ – kurz nach dem ersten und an (fast) derselben Stelle?
function istZweiterTipp(ereignis) {
  const erster = Z.ersterTipp;
  if (!erster || !ereignis) return false;
  if (tippZeit(ereignis) > erster.bis) {
    Z.ersterTipp = null; // vorbei – ab jetzt zählt jeder Tipp
    return false;
  }
  return Math.hypot(ereignis.clientX - erster.x, ereignis.clientY - erster.y) <= DOPPELTIPP_PX;
}

// Ein Tipp auf den Plan (oder ein Klick auf „ד einer Karte) ist zu Ende:
// Merken, wo und wann er war. Ein Tipp gleich danach an derselben Stelle ist
// der zweite eines Doppeltipps (aus Gewohnheit, wie in Karten-Apps, in
// denen er hineinzoomt) – er zählt nicht als Tipp. Warum: Nach dem ersten
// Tipp liegt dort oft schon etwas anderes. Der Plan rückt, damit das
// gewählte Objekt neben der Karte des Steckbriefs zu sehen ist (und rückt
// zurück, wenn der Steckbrief zugeht), und eine Karte geht auf oder zu. Der
// zweite Tipp öffnete dann den Steckbrief des Objekts, das jetzt dort liegt
// – oder träfe das „ד der eben erschienenen Karte. Ein Zug, der dort
// beginnt, bleibt ein Zug. (Ohne Lage – mit der Tastatur – gibt es nichts zu
// merken.)
function merkeTipp(ereignis) {
  const mitLage = !!ereignis && Number.isFinite(ereignis.clientX) && Number.isFinite(ereignis.clientY);
  Z.letzterTipp = mitLage ? { x: ereignis.clientX, y: ereignis.clientY, bis: tippZeit(ereignis) + DOPPELTIPP_MS } : null;
}
// Ist dieser Tipp der zweite eines Doppeltipps auf dem Plan – kurz nach dem
// letzten (merkeTipp) und an (fast) derselben Stelle?
function istDoppeltippAufPlan(ereignis) {
  const letzter = Z.letzterTipp;
  if (!letzter || !ereignis || tippZeit(ereignis) > letzter.bis) return false;
  return Math.hypot(ereignis.clientX - letzter.x, ereignis.clientY - letzter.y) <= DOPPELTIPP_PX;
}

// Der Schutz beim Schließen (siehe TIPP_EREIGNISSE): „tipp“ ist der Tipp,
// der das Blatt schließt ({ x, y, bis } aus ersterTippAus) – oder null (mit
// der Tastatur geschlossen: nichts abzufangen). Ein Lauscher ganz vorn am
// Dokument („capture“) verwirft jedes Ereignis eines zweiten Tipps an
// (fast) derselben Stelle, bevor ein Knopf oder die Karte es sieht – auch,
// solange das Blatt noch zugeht. Ob ein Tipp noch zum Doppeltipp gehört,
// entscheidet der Augenblick, in dem er begann (tippZeit) – nicht der, zu
// dem der Browser ihn abarbeitet: Öffnet „Prüfen“ aus der Liste erst den
// Editor, kommt der zweite Tipp verspätet an. Beginnt ein Tipp nach der
// Frist, zählt er – und ab dann jeder (der Lauscher geht weg).
// Mit der Tastatur geschlossen (Enter auf „‹ Zurück“, „Prüfen“, „Weiter
// planen“) gibt es keinen zweiten Tipp, aber die Tastenwiederholung: Hält
// man Enter fest, schickt der Browser nach einer halben Sekunde weitere
// Tastendrücke. Der nächste träfe „Plan ansehen“ – der Knopf hat nach dem
// Schließen wieder den Fokus –, und das Blatt ginge gleich wieder auf
// (gefunden bei der Prüfung nach dem Einmischen der Ruckel-Behebung). Darum
// zählen Wiederholungen von Enter nicht, bis die Taste losgelassen ist – wie
// im Editor: Eine festgehaltene Taste zählt einmal. (Die Leertaste löst
// erst beim Loslassen aus; ihre Wiederholungen tun nichts.)
let schutzWeg = null; // nimmt den Schutz wieder weg – oder null
function schuetzeNachSchliessen(tipp) {
  if (schutzWeg) schutzWeg();
  if (!tipp) {
    schuetzeVorTastenwiederholung();
    return;
  }
  const fang = (ev) => {
    const punkt = ev.changedTouches ? ev.changedTouches[0] : ev;
    if (!punkt) return;
    // Die übrigen Ereignisse eines Tipps, der rechtzeitig begann (Finger
    // hoch, Klick), dürfen etwas später kommen – höchstens so lange, wie
    // ein Tipp dauern darf.
    const frist = tipp.bis + (TIPP_ANFANG.has(ev.type) ? 0 : TIPP_HOECHSTENS_MS);
    if (tippZeit(ev) > frist) {
      weg();
      return;
    }
    if (Math.hypot(punkt.clientX - tipp.x, punkt.clientY - tipp.y) > DOPPELTIPP_PX) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
  };
  const uhr = setTimeout(() => weg(), SCHUTZ_HOECHSTENS_MS);
  function weg() {
    for (const art of TIPP_EREIGNISSE) document.removeEventListener(art, fang, true);
    clearTimeout(uhr);
    if (schutzWeg === weg) schutzWeg = null;
  }
  for (const art of TIPP_EREIGNISSE) document.addEventListener(art, fang, { capture: true, passive: false });
  schutzWeg = weg;
}
// Nach einem Schließen mit der Tastatur: Wiederholungen von Enter verwerfen
// (siehe oben), ganz vorn am Dokument – bevor ein Knopf oder der Editor sie
// sieht. Ein neuer Druck auf Enter zählt wie immer; der Schutz endet, sobald
// Enter losgelassen wird (oder das Blatt wieder aufgeht).
function schuetzeVorTastenwiederholung() {
  const taste = (ev) => {
    if (ev.key !== "Enter") return;
    if (ev.type === "keyup") {
      weg();
      return;
    }
    if (!ev.repeat) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
  };
  function weg() {
    document.removeEventListener("keydown", taste, true);
    document.removeEventListener("keyup", taste, true);
    if (schutzWeg === weg) schutzWeg = null;
  }
  document.addEventListener("keydown", taste, true);
  document.addEventListener("keyup", taste, true);
  schutzWeg = weg;
}

// So viele Bildpunkte über den Rand hinaus ist der Plan gemalt (aus der
// letzten Zeichnung – in großen, dicht belegten Gärten ist die Kulisse
// schmaler, siehe kulisseFuer in planblatt.js)
const kulisse = () => (Z.letzte ? Z.letzte.kulisse : STANDARD.kulissePx);
const passt = (abfrage) => typeof matchMedia === "function" && matchMedia(abfrage).matches;

// HTML-Element bauen: h("button", { class: "plan-pille", type: "button" }, "Text", kind, …)
// Texte kommen immer als Text hinein (nie als HTML) – ein Gartenname mit
// „<“ bleibt so ein Name.
function h(tag, attribute = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [name, wert] of Object.entries(attribute)) {
    if (wert !== undefined && wert !== null && wert !== false) e.setAttribute(name, wert === true ? "" : String(wert));
  }
  for (const kind of kinder) if (kind !== null && kind !== undefined) e.append(kind);
  return e;
}

// =========================================================================
// 3. Das Blatt aufbauen (einmal, beim ersten Öffnen)
// =========================================================================
function baueBlatt() {
  if (Z.el) return;
  let dialog = document.getElementById("plan");
  if (!dialog) {
    // Fehlt das Grundgerüst in der Seite, legen wir es selbst an – genau so,
    // wie es in index.html stehen soll.
    dialog = h("dialog", { id: "plan", class: "planblatt", hidden: true, "aria-label": "Planansicht" });
    document.body.append(dialog);
  }
  // Eigene Klasse für die Gestaltung. (Die Klasse „planblatt“ aus index.html
  // trägt auch das SVG des Plans – planansicht.css gestaltet darum nur über
  // „planansicht“ und die Klassen „plan-…“.)
  dialog.classList.add("planansicht");
  if (!dialog.hasAttribute("aria-label")) dialog.setAttribute("aria-label", "Planansicht");
  // Der Dialog selbst darf den Fokus haben: Tippt man auf den Plan, landet
  // der Fokus im Blatt, und Esc kommt bei dessen keydown an. (Beim Öffnen
  // bekommt das Blatt selbst den Fokus, siehe oeffnePlan.)
  dialog.setAttribute("tabindex", "-1");
  dialog.replaceChildren();

  const el = {};
  // --- Planfläche: feste Papier-Ebene, darüber das Bild des Plans ---------
  el.papier = h("div", { class: "plan-papier", "aria-hidden": "true" });
  el.auswahl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  el.auswahl.setAttribute("class", "plan-auswahl");
  el.auswahl.setAttribute("aria-hidden", "true");
  el.plan = h("div", { class: "plan-plan" }); // hier steht das SVG aus zeichnePlan
  el.bild = h("div", { class: "plan-bild" }, el.plan, el.auswahl);
  // Die Körnung des Papiers als Rasterkachel (nur Skizze mit STANDARD.koernung
  // „kachel“, Abschnitt 14): eine feste Ebene über der ganzen Planfläche,
  // über dem Plan und unter den Bedienelementen. Sie bewegt sich nie und
  // wird darum nie neu gemalt – weder beim Zoomen und Ziehen noch beim
  // Neuzeichnen des Plans darunter.
  el.korn = h("div", { class: "plan-korn", "aria-hidden": "true" });
  el.flaeche = h("div", { class: "plan-flaeche" }, el.papier, el.bild, el.korn);

  // --- Kopf: Zurück, Name und Unterzeile, darunter ggf. der Hinweis -------
  el.zurueck = h("button", { class: "plan-pille plan-zurueck", type: "button", "aria-label": "Zurück" },
    h("span", { class: "plan-zurueck__pfeil", "aria-hidden": "true" }, "‹"), " Zurück");
  el.name = h("h1", { class: "plan-titel__name", id: "plan-name" });
  el.unterzeile = h("p", { class: "plan-titel__unterzeile" });
  el.titel = h("div", { class: "plan-titel" }, el.name, el.unterzeile);
  el.hinweisText = h("span", { class: "plan-hinweis__text" });
  el.pruefen = h("button", { class: "plan-hinweis__knopf", type: "button" }, "Prüfen");
  el.hinweis = h("div", { class: "plan-hinweis", hidden: true }, el.hinweisText, el.pruefen);
  el.kopf = h("header", { class: "plan-kopf" }, el.zurueck, el.titel, el.hinweis);

  // --- Nordpfeil und Maßstab; „Einpassen“ (und am Rechner + und −) --------
  el.randinfo = h("div", { class: "plan-randinfo" });
  el.einpassen = h("button", { class: "plan-pille plan-einpassen", type: "button", hidden: true }, "Einpassen");
  el.raus = h("button", { class: "plan-pille plan-rund", type: "button", "aria-label": "Verkleinern", title: "Verkleinern" }, "−");
  el.rein = h("button", { class: "plan-pille plan-rund", type: "button", "aria-label": "Vergrößern", title: "Vergrößern" }, "+");
  el.zoom = h("div", { class: "plan-zoom" }, el.einpassen, el.raus, el.rein);

  // --- Fuß: Umschalter Skizze/Sauber und „Legende“ -------------------------
  el.skizze = h("button", { type: "button", "data-stil": "skizze", "aria-pressed": "true" }, "Skizze");
  el.sauber = h("button", { type: "button", "data-stil": "sauber", "aria-pressed": "false" }, "Sauber");
  el.umschalter = h("div", { class: "plan-umschalter", role: "group", "aria-label": "Darstellung" }, el.skizze, el.sauber);
  el.legendeKnopf = h("button", {
    class: "plan-pille plan-legendeknopf", type: "button", "aria-expanded": "false", "aria-controls": "plan-legende",
  });
  // kleines Bild: zwei Zeilen einer Legende (Symbol und Strich)
  el.legendeKnopf.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="5" height="5" rx="1"></rect>' +
    '<line x1="12" y1="7.5" x2="20" y2="7.5"></line><circle cx="6.5" cy="16.5" r="2.5"></circle>' +
    '<line x1="12" y1="16.5" x2="20" y2="16.5"></line></svg>';
  el.legendeKnopf.append("Legende");
  el.fuss = h("div", { class: "plan-fuss" }, el.umschalter, el.legendeKnopf);

  // --- Karten: Legende und Steckbrief --------------------------------------
  el.legendeZu = h("button", { class: "plan-karte__zu", type: "button", "aria-label": "Legende schließen" }, "×");
  el.legendeListe = h("ul", { class: "plan-legende__liste" });
  el.legendeFuss = h("div", { class: "plan-legende__fuss" });
  el.legende = h("section", { class: "plan-karte plan-legende", id: "plan-legende", hidden: true, "aria-label": "Legende" },
    h("div", { class: "plan-karte__kopf" }, h("h2", { class: "plan-karte__titel" }, "Legende"), el.legendeZu),
    el.legendeListe, el.legendeFuss);

  el.sbSymbol = h("span", { class: "plan-steckbrief__symbol", "aria-hidden": "true" });
  el.sbTitel = h("h2", { class: "plan-karte__titel plan-steckbrief__titel" });
  el.sbTyp = h("p", { class: "plan-steckbrief__typ" });
  el.sbZu = h("button", { class: "plan-karte__zu", type: "button", "aria-label": "Steckbrief schließen" }, "×");
  el.sbAngaben = h("dl", { class: "plan-steckbrief__angaben" });
  el.steckbrief = h("section", { class: "plan-karte plan-steckbrief", hidden: true, "aria-label": "Steckbrief" },
    h("div", { class: "plan-karte__kopf" }, el.sbSymbol, h("div", { class: "plan-steckbrief__namen" }, el.sbTitel, el.sbTyp), el.sbZu),
    el.sbAngaben);

  // --- Leerer Garten und kurze Meldungen -----------------------------------
  el.leerWeiter = h("button", { class: "plan-knopf-haupt", type: "button" }, "Weiter planen");
  el.leer = h("div", { class: "plan-leer", hidden: true }, h("p", {}, "Noch nichts eingezeichnet."), el.leerWeiter);
  el.meldung = h("div", { class: "plan-meldung", role: "status", hidden: true });
  // Für Vorlese-Programme (unsichtbar): Öffnet sich ein Steckbrief, steht
  // hier sein Titel mit der ersten Angabe – „Steckbrief Garage: Fläche 33 m²“.
  el.ansage = h("p", { class: "plan-ansage", role: "status", "aria-live": "polite" });

  dialog.append(el.flaeche, el.kopf, el.randinfo, el.zoom, el.fuss, el.legende, el.steckbrief, el.leer, el.meldung, el.ansage);
  Z.dialog = dialog;
  Z.el = el;
  // Körnung als Rasterkachel: die zwei Bilder einmal erzeugen und dem Blatt
  // als CSS-Variablen geben (planansicht.css legt sie in der Skizze auf die
  // Ebene „plan-korn“)
  const mitKachel = STANDARD.koernung === "kachel" && !!koernKacheln();
  dialog.classList.toggle("koernung-kachel", mitKachel);
  if (mitKachel) {
    dialog.style.setProperty("--plan-korn", `url("${kacheln.korn}")`);
    dialog.style.setProperty("--plan-wolken", `url("${kacheln.wolken}")`);
    dialog.style.setProperty("--plan-korn-px", KORN.px + "px");
    dialog.style.setProperty("--plan-wolken-px", WOLKEN.px + "px");
  }

  // --- Was die Knöpfe tun ----------------------------------------------------
  // Der zweite Tipp eines Doppeltipps auf „Plan ansehen“ trifft keinen Knopf
  // des Blatts (siehe DOPPELTIPP_MS) – abgefangen, bevor er ankommt. Ebenso
  // der zweite Tipp eines Doppeltipps auf den Plan: Er träfe sonst etwa das
  // „ד der Karte, die mit dem ersten Tipp erschienen ist (siehe merkeTipp).
  // (Ein Klick mit der Tastatur – Zählung 0 – ist nie der zweite Tipp.)
  dialog.addEventListener("click", (ev) => {
    if (istZweiterTipp(ev) || (ev.detail > 0 && istDoppeltippAufPlan(ev))) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  }, true);
  // „‹ Zurück“, „Prüfen“ und „Weiter planen“ schließen das Blatt – ein
  // zweiter Tipp gleich danach trifft nicht die App darunter (siehe
  // schuetzeNachSchliessen).
  el.zurueck.addEventListener("click", (ev) => {
    schuetzeNachSchliessen(ersterTippAus(ev));
    zurueck();
  });
  el.umschalter.addEventListener("click", (ev) => {
    const knopf = ev.target.closest("button[data-stil]");
    if (knopf) setzeStil(knopf.dataset.stil);
  });
  el.legendeKnopf.addEventListener("click", () => setzeLegende(!Z.legendeOffen));
  // „ד einer Karte: Danach liegt dort, wo der Finger war, der Plan (beim
  // Steckbrief rückt er dabei auch zurück) – ein zweiter Tipp gleich danach
  // öffnet dort keinen Steckbrief (siehe merkeTipp).
  el.legendeZu.addEventListener("click", (ev) => {
    if (ev.detail > 0) merkeTipp(ev);
    setzeLegende(false);
  });
  el.sbZu.addEventListener("click", (ev) => {
    if (ev.detail > 0) merkeTipp(ev);
    schliesseSteckbrief();
  });
  el.einpassen.addEventListener("click", () => einpassen());
  el.rein.addEventListener("click", () => zoomUm(STANDARD.tastenZoom));
  el.raus.addEventListener("click", () => zoomUm(1 / STANDARD.tastenZoom));
  el.pruefen.addEventListener("click", (ev) => {
    schuetzeNachSchliessen(ersterTippAus(ev));
    schliesseUndRufe(Z.rueckrufe.beimPruefen);
  });
  el.leerWeiter.addEventListener("click", (ev) => {
    schuetzeNachSchliessen(ersterTippAus(ev));
    schliesseUndRufe(Z.rueckrufe.beimWeiterPlanen);
  });

  // --- Finger, Stift und Maus auf der Planfläche ----------------------------
  el.flaeche.addEventListener("pointerdown", beimZeigerRunter);
  el.flaeche.addEventListener("pointermove", beimZeigerBewegen);
  el.flaeche.addEventListener("pointerup", (ev) => beimZeigerEnde(ev, false));
  el.flaeche.addEventListener("pointercancel", (ev) => beimZeigerEnde(ev, true));
  el.flaeche.addEventListener("wheel", beimMausrad, { passive: false });

  // --- Tasten, Schließen, Verlauf --------------------------------------------
  dialog.addEventListener("keydown", beimTastendruck);
  dialog.addEventListener("cancel", beimAbbrechen);
  dialog.addEventListener("close", beimSchliessen);
  window.addEventListener("popstate", beimVerlauf);
  // Die App unter dem offenen Blatt unsichtbar machen (siehe
  // appDarunterVerstecken) – bei jedem Wechsel des Attributs „open“
  new MutationObserver(appDarunterVerstecken).observe(dialog, { attributes: true, attributeFilter: ["open"] });
}

// =========================================================================
// 4. Öffnen und Schließen
// =========================================================================

// Öffnet das Blatt über der App.
//   garten   ein Garten im Speicherformat 6 (aus „Meine Gärten“: ladeGarten,
//            aus dem Editor: der Stand im Editor)
//   quelle   "liste" oder "editor" (woher das Blatt geöffnet wurde)
//   beimWeiterPlanen  im leeren Garten der Knopf „Weiter planen“: wird nach
//            dem Schließen aufgerufen (ohne diese Angabe kein Knopf)
//   beimPruefen  „Prüfen“ beim Hinweis auf offene Vorschläge – nur, wenn
//            Schritt 2 die Prüf-Karte öffnen kann (sonst kein Knopf)
//   klick    der Klick (oder Tipp) auf „Plan ansehen“, der das Blatt öffnet:
//            Ein zweiter Tipp kurz danach an derselben Stelle zählt auf dem
//            Blatt nicht (siehe DOPPELTIPP_MS). Ohne Angabe zählt jeder Tipp.
//            Sein Knopf bekommt beim Schließen den Fokus zurück – auch in
//            Safari, wo ein angetippter Knopf keinen Fokus hat.
// Rückgabe: null, wenn das Blatt offen ist (oder ein neueres Öffnen dieses
// abgelöst hat), sonst { fehler: "kein-umriss" } (alter Plan ohne Umriss –
// das Blatt geht gar nicht erst auf) oder { fehler: "zeichnen" }. Die
// Meldung dazu zeigt, wer gefragt hat (Texte im Bauplan, 5.5).
export async function oeffnePlan(garten, { quelle = "liste", beimWeiterPlanen, beimPruefen, klick } = {}) {
  const nr = ++oeffnenNr;
  const ersterTipp = ersterTippAus(klick);
  // Geht das Blatt wieder auf, gilt der Schutz vom letzten Schließen nicht
  // mehr (siehe schuetzeNachSchliessen) – jetzt zählt der fürs Öffnen.
  if (schutzWeg) schutzWeg();
  // Ist das Blatt eben erst zugegangen (close() von außen, schliessePlan()),
  // aber das „close“-Ereignis – und mit ihm das Aufräumen – kommt erst einen
  // Augenblick später? Dann jetzt aufräumen. Sonst bliebe der alte Eintrag
  // im Verlauf unter dem neuen liegen, und nach dem nächsten Schließen läge
  // noch einer oben.
  if (Z.dialog && !dialogOffen() && Z.eintrag) beimSchliessen();
  // Schließt das Blatt gerade über den Verlauf (oder räumt es seinen Eintrag
  // ab)? Dann erst die Antwort abwarten – sonst nähme sie den neuen Eintrag
  // gleich wieder mit.
  await warteAufVerlauf();
  if (nr !== oeffnenNr) return null;

  let plan;
  try {
    plan = planAusGarten(garten);
  } catch (fehler) {
    console.warn("Planansicht: Plan-Daten nicht berechenbar", fehler);
    return { fehler: "zeichnen" };
  }
  if (!plan || plan.fehler) return { fehler: plan && plan.fehler === "kein-umriss" ? "kein-umriss" : "zeichnen" };

  baueBlatt();
  const { el } = Z;
  Z.garten = garten;
  Z.plan = plan;
  Z.quelle = quelle === "editor" ? "editor" : "liste";
  Z.rueckrufe = {
    beimWeiterPlanen: typeof beimWeiterPlanen === "function" ? beimWeiterPlanen : null,
    beimPruefen: typeof beimPruefen === "function" ? beimPruefen : null,
  };
  Z.nachSchliessen = null;
  Z.ersterTipp = ersterTipp;
  Z.letzterTipp = null;
  Z.stil = stilWahl;
  Z.wahl = null;
  Z.fit = null; // bis neu eingepasst ist, nimmt die Planfläche keine Geste an
  Z.ansicht = null;
  Z.selbstVerschoben = false;
  Z.ausweichen = null;
  Z.css = { k: 1, tx: 0, ty: 0 };
  spaeterAbbrechen();
  Z.letzte = null;
  Z.etikettenVeraltet = false;
  Z.zeichnungen = 0;
  Z.dialog.dataset.quelle = Z.quelle;
  el.plan.replaceChildren();
  el.auswahl.replaceChildren();
  el.steckbrief.hidden = true;
  el.ansage.textContent = "";
  el.einpassen.hidden = true;
  versteckeMeldung();

  // Öffnen (ist es schon offen – ein anderer Garten –, bleibt der Eintrag
  // im Verlauf derselbe)
  if (!dialogOffen()) {
    // Wer bekommt beim Schließen den Fokus zurück? Der Knopf, der das Blatt
    // geöffnet hat. Safari (iPhone und Mac) gibt einem Knopf beim Antippen
    // und Anklicken aber keinen Fokus – dort steht er noch auf der Seite
    // selbst, und Vorlese-Programme fingen nach dem Schließen oben auf der
    // Seite an (gefunden bei der Prüfung nach dem Einmischen der
    // Ruckel-Behebung). Darum zählt zuerst der Knopf aus dem Klick; ohne
    // Klick (etwa auf der Testseite) das Element mit dem Fokus.
    const ausKlick = klick && klick.target && typeof klick.target.closest === "function" ? klick.target.closest("button") : null;
    const aktiv = document.activeElement;
    Z.vorherFokus = ausKlick || (aktiv && aktiv !== document.body ? aktiv : null);
    Z.dialog.hidden = false;
    dialogAuf();
    // Den Fokus bekommt das Blatt selbst – nicht „‹ Zurück“ (das trüge sonst
    // gleich einen Fokus-Rahmen); mit der Tab-Taste geht es zu den Knöpfen.
    try {
      Z.dialog.focus({ preventScroll: true });
    } catch {
      // egal
    }
    legeEintragAn();
    lauscheAn();
  }
  setzeLage();
  Z.legendeOffen = Z.lage === "breit"; // am Rechner von Anfang an als Spalte
  zeigeStil();
  fuelleKopf();
  fuelleLegende();
  el.legende.hidden = !Z.legendeOffen;
  el.legendeKnopf.setAttribute("aria-expanded", String(Z.legendeOffen));
  el.leer.hidden = !plan.leer;
  el.leerWeiter.hidden = !Z.rueckrufe.beimWeiterPlanen;
  ordneAn(); // vorläufig (Ort für Meldungen); nach der Schrift noch einmal

  // Auf die Handschrift warten (höchstens STANDARD.schriftWartenMs): Kopf
  // und Etiketten sollen gleich in ihrer Schrift erscheinen, und der Kopf
  // bestimmt mit, wie groß das Grundstück eingepasst wird.
  await warteAufSchrift();
  if (nr !== oeffnenNr || !dialogOffen()) return null;

  ordneAn();
  Z.fit = eingepassteAnsicht(plan, { breite: Z.breite, hoehe: Z.hoehe, frei: Z.frei });
  Z.ansicht = { ...Z.fit };
  zeichnePapier();
  if (plan.objekte.length >= ZEICHNEN_HINWEIS_AB_OBJEKTEN) {
    // Großer Garten: erst den Hinweis zeigen (zwei Bilder Zeit zum Malen),
    // dann zeichnen
    zeigeMeldung("Plan wird gezeichnet …", 0, "laden");
    await naechstesBild();
    await naechstesBild();
    if (nr !== oeffnenNr || !dialogOffen()) return null;
  }
  try {
    zeichne();
  } catch (fehler) {
    console.warn("Planansicht: Zeichnen gescheitert", fehler);
    dialogZu();
    return { fehler: "zeichnen" };
  }
  if (Z.meldungArt === "laden") versteckeMeldung();
  zeigeZoomHinweis();
  return null;
}

// Schließt das Blatt von außen (etwa, wenn der Editor zugeht). Der eigene
// Eintrag im Verlauf wird dabei abgeräumt (siehe beimSchliessen).
export function schliessePlan() {
  oeffnenNr++; // ein Öffnen, das noch wartet, bricht ab
  if (Z.dialog) dialogZu();
}

// Ist das Blatt gerade offen?
export function istPlanOffen() {
  return dialogOffen();
}

// „‹ Zurück“, Esc und Wischgeste: Liegt der eigene Eintrag oben, geht es im
// Verlauf einen Schritt zurück – das schließt das Blatt (beimVerlauf). Sonst
// (kein Eintrag, etwa in einer eingebetteten Ansicht) schließt es direkt.
function zurueck() {
  if (Z.eintrag && eigenerEintragOben()) {
    if (erwarteVerlauf("schliessen")) return;
  }
  dialogZu();
}

// Im leeren Garten „Weiter planen“, beim Hinweis „Prüfen“: erst das Blatt
// schließen, dann die Aufgabe des Aufrufers erledigen (Editor öffnen,
// Prüf-Karte zeigen).
function schliesseUndRufe(rueckruf) {
  if (typeof rueckruf !== "function") return;
  Z.nachSchliessen = rueckruf;
  zurueck();
}

// Das Blatt ist zu (über welchen Weg auch immer: Knopf, Esc, Zurück-Geste,
// close() von außen, der Browser selbst). Hier wird aufgeräumt.
function beimSchliessen() {
  // Ein verspätetes „close“, während das Blatt schon wieder offen ist
  // (gleich wieder geöffnet): nichts tun.
  if (dialogOffen()) return;
  Z.dialog.hidden = true;
  lauscheAus();
  // Eine Geste, die noch lief (zugegangen mitten im Zug oder Zoom – mit Esc
  // oder der Zurück-Geste): ganz vergessen, auch die Vorschau. Sonst zeigte
  // der Mauszeiger über dem Plan beim nächsten Öffnen die greifende Hand,
  // bis der nächste Zug endet (gefunden bei der Prüfung nach dem Einmischen
  // der Ruckel-Behebung).
  gesteVergessen();
  setzeCss(1, 0, 0);
  clearTimeout(Z.radUhr);
  spaeterAbbrechen();
  versteckeMeldung();
  Z.wahl = null;
  Z.ersterTipp = null;
  Z.letzterTipp = null;
  Z.legendeOffen = false;
  Z.el.steckbrief.hidden = true;
  Z.el.ansage.textContent = "";
  Z.el.legende.hidden = true;
  Z.el.plan.replaceChildren(); // das große SVG freigeben
  Z.el.auswahl.replaceChildren();
  Z.letzte = null;
  // Plan-Daten freigeben (an ihnen hängt auch der Zwischenspeicher des
  // Planblatts – beim riesigen Garten über 1 MB Text)
  Z.plan = null;
  Z.garten = null;
  Z.fit = null;
  Z.ansicht = null;
  // Liegt der eigene Eintrag noch oben (Esc über den Browser, close() von
  // außen, ein Abbrechen, das sich nicht aufhalten ließ), räumen wir ihn ab.
  // So tut der nächste Druck auf „Zurück“ wieder, was man erwartet.
  if (Z.eintrag && eigenerEintragOben()) erwarteVerlauf("aufraeumen");
  Z.eintrag = false;
  // Die App darunter ist wieder zu sehen (das macht sonst der Beobachter am
  // Attribut „open“ – hier sofort, denn ein unsichtbarer Knopf nimmt den
  // Fokus nicht an; ohne showModal kommt dieser Aufruf vor dem Beobachter).
  appDarunterVerstecken();
  // Der Fokus geht zurück auf den Knopf, der das Blatt geöffnet hat.
  const fokus = Z.vorherFokus;
  Z.vorherFokus = null;
  if (fokus && fokus.isConnected && typeof fokus.focus === "function") {
    try {
      fokus.focus({ preventScroll: true });
    } catch {
      // nicht fokussierbar – egal
    }
  }
  const weiter = Z.nachSchliessen;
  Z.nachSchliessen = null;
  if (weiter) {
    try {
      weiter();
    } catch (fehler) {
      console.warn("Planansicht: Aufgabe nach dem Schließen gescheitert", fehler);
    }
  }
}

// =========================================================================
// 5. Verlauf (Zurück-Geste und -Taste)
// -------------------------------------------------------------------------
// Beim Öffnen ein eigener Eintrag ohne neue Adresse: Neuladen öffnet nichts,
// die Zurück-Geste schließt das Blatt. history.back() wirkt nicht sofort –
// darum merkt sich das Blatt, dass die Antwort (popstate) noch aussteht und
// wofür: „schliessen“ (das popstate schließt das Blatt) oder „aufraeumen“
// (das Blatt ist schon zu, das popstate schließt nichts). Ein Öffnen wartet
// so lange (höchstens VERLAUF_WARTEN_MS).
// =========================================================================
let ausstehend = null; // { art, seit }
const wartende = []; // wer auf das popstate wartet

function eigenerEintragOben() {
  try {
    return !!(history.state && history.state.gruenrissPlan === true);
  } catch {
    return false;
  }
}

function legeEintragAn() {
  Z.eintrag = false;
  try {
    // Liegt schon ein Eintrag des Blatts oben, obwohl das Blatt zu ist, hat
    // ihn ein Öffnen vor dem Neuladen der Seite hinterlassen (Safari lädt
    // einen Tab gern neu, wenn man in einer anderen App war). In der App
    // räumt main.js ihn schon beim Start ab (raeumeAltenPlanEintragAb);
    // hier bleibt der Fall vor allem für die Testseite, die main.js nicht
    // lädt. Er wird ein gewöhnlicher Eintrag (ohne „gruenrissPlan“), der
    // neue kommt darüber – so liegt nach dem Schließen kein Eintrag des
    // Blatts mehr oben.
    if (eigenerEintragOben()) history.replaceState(null, "");
    history.pushState({ gruenrissPlan: true }, "");
    Z.eintrag = true;
  } catch {
    // Eingebettete Ansicht ohne Verlauf: Schließen geht dann über den Knopf
    // und Esc.
  }
}

// Einen Schritt zurück im Verlauf. Rückgabe: true, wenn das geklappt hat.
function erwarteVerlauf(art) {
  const merker = { art, seit: performance.now() };
  ausstehend = merker;
  try {
    history.back();
  } catch {
    ausstehend = null;
    return false;
  }
  // Kommt die Antwort nicht (sollte nicht vorkommen), schließt das Blatt
  // trotzdem – und wer wartet, wartet nicht länger.
  setTimeout(() => {
    if (ausstehend !== merker) return;
    wartende.splice(0).forEach((weiter) => weiter());
    if (art === "schliessen") dialogZu();
  }, VERLAUF_WARTEN_MS);
  return true;
}

function warteAufVerlauf() {
  if (!ausstehend || performance.now() - ausstehend.seit > 2000) return Promise.resolve();
  return new Promise((weiter) => {
    wartende.push(weiter);
    setTimeout(weiter, VERLAUF_WARTEN_MS);
  });
}

function beimVerlauf() {
  const art = ausstehend && performance.now() - ausstehend.seit < 2000 ? ausstehend.art : null;
  ausstehend = null;
  wartende.splice(0).forEach((weiter) => weiter());
  if (!Z.dialog) return;
  if (art === "aufraeumen") return; // nur unser eigenes Aufräumen
  if (dialogOffen()) {
    // Zurück-Geste, Zurück-Taste, „‹ Zurück“ oder Esc: das Blatt schließt.
    // Der eigene Eintrag ist damit schon weg.
    Z.eintrag = false;
    dialogZu();
    return;
  }
  // „Vorwärts“ in einen alten Eintrag des Blatts (das Blatt ist zu): gleich
  // wieder einen Schritt zurück – sonst bliebe ein Eintrag, bei dem „Zurück“
  // nichts tut.
  if (eigenerEintragOben()) erwarteVerlauf("aufraeumen");
}

// =========================================================================
// 6. Tasten und Abbrechen
// =========================================================================

// Esc behandelt das Blatt selbst (nicht über „cancel“ – das lässt sich nicht
// verlässlich aufhalten, Bauplan 1.3): erst Steckbrief zu, dann (hochkant
// und quer) die Legende, dann wie „‹ Zurück“. Am Rechner zoomen + und −.
function beimTastendruck(ev) {
  if (ev.key === "Escape") {
    ev.preventDefault(); // kein „cancel“ des Browsers
    if (ev.repeat) return; // eine festgehaltene Taste zählt einmal
    if (!Z.el.steckbrief.hidden) schliesseSteckbrief();
    else if (Z.legendeOffen && istHandy()) setzeLegende(false);
    else zurueck();
    return;
  }
  if (ev.ctrlKey || ev.metaKey || ev.altKey || !Z.ansicht) return;
  if (ev.key === "+" || ev.key === "=") {
    ev.preventDefault();
    zoomUm(STANDARD.tastenZoom);
  } else if (ev.key === "-" || ev.key === "_") {
    ev.preventDefault();
    zoomUm(1 / STANDARD.tastenZoom);
  }
}

// Andere Wünsche, das Blatt zu schließen (etwa die Zurück-Taste unter
// Android am offenen Dialog): Erlaubt der Browser das Aufhalten, schließt
// erst eine Karte; sonst darf das Blatt zugehen (beimSchliessen räumt auf).
function beimAbbrechen(ev) {
  const karteOffen = !Z.el.steckbrief.hidden || (Z.legendeOffen && istHandy());
  if (ev.cancelable && karteOffen) {
    ev.preventDefault();
    if (!Z.el.steckbrief.hidden) schliesseSteckbrief();
    else setzeLegende(false);
  }
}

// Solange das Blatt offen ist: Fenstergröße, Gesten von Safari, Schrift.
function lauscheAn() {
  window.addEventListener("resize", beimGroessenwechsel);
  // Safari vergrößert mit zwei Fingern sonst die ganze Seite – auch auf
  // Knöpfen und Karten. Die Gesten-Ereignisse gibt es nur dort.
  for (const art of ["gesturestart", "gesturechange", "gestureend"]) {
    document.addEventListener(art, verhindere, { passive: false });
  }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", beimSchriftGeladen);
}
function lauscheAus() {
  window.removeEventListener("resize", beimGroessenwechsel);
  for (const art of ["gesturestart", "gesturechange", "gestureend"]) {
    document.removeEventListener(art, verhindere, { passive: false });
  }
  if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener("loadingdone", beimSchriftGeladen);
  clearTimeout(Z.groesseUhr);
}
function verhindere(ev) {
  ev.preventDefault();
}

// =========================================================================
// 7. Lage, Kopf, Legende, Stil
// =========================================================================

// Welche Lage gilt? breit, sonst quer (breiter als hoch), sonst hochkant.
function setzeLage() {
  Z.lage = passt(STANDARD.lageBreit) ? "breit" : passt(STANDARD.lageQuer) ? "quer" : "hochkant";
  for (const lage of ["hochkant", "quer", "breit"]) Z.dialog.classList.toggle("lage-" + lage, Z.lage === lage);
  // Die Tab-Taste geht der Reihe nach durch das Blatt – die Reihenfolge der
  // Teile folgt darum der Lage: Am Rechner stehen „Einpassen“, − und + unten
  // rechts – sie kommen nach Umschalter, Legende-Knopf und Karten; am Handy
  // steht „Einpassen“ über dem Fuß – es kommt vor ihm.
  const vor = Z.lage === "breit" ? Z.el.leer : Z.el.fuss;
  if (Z.el.zoom.nextElementSibling !== vor) {
    const fokus = Z.el.zoom.contains(document.activeElement) ? document.activeElement : null;
    Z.dialog.insertBefore(Z.el.zoom, vor);
    if (fokus) fokus.focus({ preventScroll: true });
  }
  const rand = RANDINFO_PX(Z.lage);
  Z.el.randinfo.style.width = rand.breite + "px";
  Z.el.randinfo.style.height = rand.hoehe + "px";
}

// Stil an Blatt und Umschalter zeigen (Papierfarbe, Schrift des Kopfs).
function zeigeStil() {
  Z.dialog.classList.toggle("stil-skizze", Z.stil === "skizze");
  Z.dialog.classList.toggle("stil-sauber", Z.stil === "sauber");
  Z.dialog.style.setProperty("--plan-papier", STANDARD.papier[Z.stil]);
  Z.el.skizze.setAttribute("aria-pressed", String(Z.stil === "skizze"));
  Z.el.sauber.setAttribute("aria-pressed", String(Z.stil === "sauber"));
}

// Kopf: Name, darunter „Bestandsplan · 836 m² · 17 % noch offen“ (schmal
// ohne „Bestandsplan · “), darunter ggf. der Hinweis auf offene Vorschläge.
// Die Teile der Unterzeile brechen nie mitten durch um, nur dazwischen.
function fuelleKopf() {
  const { el, plan } = Z;
  const kopf = kopfVon(plan, { schmal: window.innerWidth < 360 });
  el.name.textContent = kopf.titel || "Garten";
  el.name.title = kopf.titel || "";
  el.unterzeile.replaceChildren();
  kopf.unterzeile.split(" · ").forEach((teil, i) => {
    if (i > 0) el.unterzeile.append(" · ");
    el.unterzeile.append(h("span", { class: "plan-titel__teil" }, teil));
  });
  const hinweis = hinweisVorschlaege(plan);
  el.hinweis.hidden = !hinweis;
  el.hinweisText.textContent = hinweis || "";
  el.pruefen.hidden = !Z.rueckrufe.beimPruefen;
}

// Legende: nur, was auf dem Blatt vorkommt, mit denselben Symbolen; darunter
// Grundstücksfläche, „geändert am …“ und ggf. die Sätze zu Objekten, die
// nicht gezeichnet sind.
function fuelleLegende() {
  const { el, plan } = Z;
  el.legendeListe.replaceChildren();
  for (const eintrag of legendeVon(plan)) {
    const symbol = h("span", { class: "plan-legende__symbol", "aria-hidden": "true" });
    symbol.innerHTML = legendenSymbol(eintrag, Z.stil, [44, 30], ID.legende);
    el.legendeListe.append(h("li", {}, symbol, h("span", { class: "plan-legende__text" }, eintrag.text)));
  }
  el.legendeFuss.replaceChildren(...fussVon(plan).map((zeile) => h("p", {}, zeile)));
}

// Skizze oder Sauber
function setzeStil(stil) {
  stil = stil === "sauber" ? "sauber" : "skizze";
  if (stil === Z.stil || !Z.plan) return;
  Z.stil = stilWahl = stil;
  zeigeStil();
  fuelleLegende();
  if (Z.wahl) zeigeSteckbriefSymbol();
  // Der Kopf hat jetzt eine andere Schrift – Platz neu bestimmen
  neuEinpassen({ papier: true });
}

// Legende auf oder zu. Am Handy geht dabei ein offener Steckbrief zu; am
// Rechner ist die Legende eine Spalte, und der Plan passt sich neu ein.
function setzeLegende(offen) {
  if (!Z.plan) return;
  Z.legendeOffen = !!offen;
  if (!Z.legendeOffen) fokusAus(Z.el.legende);
  Z.el.legende.hidden = !Z.legendeOffen;
  Z.el.legendeKnopf.setAttribute("aria-expanded", String(Z.legendeOffen));
  if (Z.legendeOffen) {
    versteckeZoomHinweis();
    if (istHandy() && Z.wahl) schliesseSteckbrief();
    Z.el.legende.scrollTop = 0;
  }
  if (Z.lage === "breit" && Z.ansicht) neuEinpassen();
}

// =========================================================================
// 8. Platz: Wo liegen die Bedienelemente, wo darf der Plan hin?
// -------------------------------------------------------------------------
// Misst die Bedienelemente und bestimmt Z.frei – so viele Bildpunkte
// belegen sie an jedem Rand. Dort wird das Grundstück nicht eingepasst, und
// dort stehen keine Etiketten. Karten (Steckbrief, Legende am Handy) zählen
// nicht dazu: Sie liegen nur zeitweise darüber, und ein gewähltes Objekt
// rückt neben sie.
// =========================================================================
function ordneAn() {
  const { el } = Z;
  passeTitelAn();
  Z.breite = el.flaeche.clientWidth;
  Z.hoehe = el.flaeche.clientHeight;
  const W = Z.breite, H = Z.hoehe;
  const flaeche = el.flaeche.getBoundingClientRect();
  Z.ursprung = { x: flaeche.left, y: flaeche.top }; // für punktVon (ändert sich nur mit dem Fenster)
  // Rechteck eines Elements, bezogen auf die Planfläche (null, wenn nicht zu sehen)
  const r = (e) => {
    if (!e || e.hidden || !e.getClientRects().length) return null;
    const b = e.getBoundingClientRect();
    if (b.width === 0 && b.height === 0) return null;
    return { left: b.left - flaeche.left, right: b.right - flaeche.left, top: b.top - flaeche.top, bottom: b.bottom - flaeche.top };
  };
  const kopf = r(el.kopf), umschalter = r(el.umschalter), legendeKnopf = r(el.legendeKnopf);
  const rand = r(el.randinfo), zoom = r(el.zoom);
  const luft = LUFT_PX[Z.lage];
  const kleinstes = (liste, feld, sonst) => (liste.filter(Boolean).length ? Math.min(...liste.filter(Boolean).map((x) => x[feld])) : sonst);
  const groesstes = (liste, feld, sonst) => (liste.filter(Boolean).length ? Math.max(...liste.filter(Boolean).map((x) => x[feld])) : sonst);
  const f = { links: 10, rechts: 10, oben: 10, unten: 10 };
  if (Z.lage === "hochkant") {
    // oben der Kopf (mit Hinweis), unten Fuß, Maßstab (und „Einpassen“ –
    // er steht neben dem Maßstab und zählt darum nicht extra)
    f.links = kopf ? kopf.left : 10;
    f.rechts = kopf ? W - kopf.right : 10;
    f.oben = (kopf ? kopf.bottom : 60) + luft;
    f.unten = H - kleinstes([umschalter, legendeKnopf, rand], "top", H - 110) + luft;
  } else if (Z.lage === "quer") {
    // links die Spalte mit Kopf und Umschalter, rechts Legende-Knopf und
    // Maßstab; der Plan nutzt die ganze Höhe
    f.links = groesstes([kopf, umschalter], "right", 190) + luft;
    f.rechts = W - kleinstes([legendeKnopf, rand], "left", W - 170) + luft;
    f.oben = kopf ? kopf.top : 10;
    f.unten = legendeKnopf ? H - legendeKnopf.bottom : 10;
  } else {
    // oben Kopf und Fuß, unten Maßstab und + −, rechts die Legende (wenn offen)
    const legende = Z.legendeOffen ? r(el.legende) : null;
    f.links = kopf ? kopf.left : 16;
    f.oben = groesstes([kopf, umschalter, legendeKnopf], "bottom", 60) + luft;
    f.unten = H - kleinstes([rand, zoom], "top", H - 70) + luft;
    f.rechts = legende ? W - legende.left + 12 : legendeKnopf ? W - legendeKnopf.right : 16;
  }
  Z.frei = f;
  // Für die Gestaltung (planansicht.css): Karten passen sich an den Platz an
  const stil = Z.dialog.style;
  stil.setProperty("--plan-frei-links", f.links + "px");
  stil.setProperty("--plan-frei-rechts", f.rechts + "px");
  stil.setProperty("--plan-frei-oben", f.oben + "px");
  stil.setProperty("--plan-frei-unten", f.unten + "px");
  // Quer steht der Steckbrief unten zwischen der linken Spalte (Kopf und
  // Umschalter) und dem Legende-Knopf – so breit, wie dort Platz ist
  stil.setProperty("--plan-karte-links", groesstes([kopf, umschalter], "right", f.links) + 8 + "px");
  stil.setProperty("--plan-karte-rechts", (legendeKnopf ? W - legendeKnopf.left : f.rechts) + 8 + "px");
  // Leerer Garten: die Karte mitten im freien Bereich
  const [mx, my] = freieMitte();
  el.leer.style.left = mx + "px";
  el.leer.style.top = my + "px";
  setzeMeldungsOrt();
}

// Ein langer Name, der neben „‹ Zurück“ nicht ganz zu lesen wäre, bekommt
// eine eigene Zeile darunter (über die ganze Breite des Kopfs) – „…“ steht
// nur, wenn er auch dafür zu lang ist. (Quer steht ohnehin alles
// untereinander.)
function passeTitelAn() {
  const { el } = Z;
  el.kopf.classList.remove("plan-kopf--lang");
  if (Z.lage === "quer") return;
  if (el.name.scrollWidth > el.name.clientWidth + 1) el.kopf.classList.add("plan-kopf--lang");
}

// Mitte des freien Bereichs (Bildpunkte der Planfläche)
function freieMitte() {
  const f = Z.frei;
  return [(f.links + Z.breite - f.rechts) / 2, (f.oben + Z.hoehe - f.unten) / 2];
}

// Neu einpassen, nachdem sich der Platz geändert hat (Stil, Legende am
// Rechner, Schrift). Hat die Nutzerin selbst gezoomt oder verschoben,
// bleibt ihre Ansicht.
function neuEinpassen({ papier = false } = {}) {
  ohneAusweichen(); // gerechnet wird ohne das Rücken für den Steckbrief
  ordneAn();
  Z.fit = eingepassteAnsicht(Z.plan, { breite: Z.breite, hoehe: Z.hoehe, frei: Z.frei });
  if (!Z.selbstVerschoben) Z.ansicht = { ...Z.fit };
  if (papier) zeichnePapier();
  zeichneSicher();
  // Ein offener Steckbrief: sein Objekt wieder neben die Karte
  rueckeNebenKarte(Z.wahl);
}

// Fenstergröße geändert oder Handy gedreht: neu einpassen – außer man hat
// selbst gezoomt oder verschoben (dann bleibt die Mitte, wie im Editor).
// Läuft dabei noch eine Geste (das Handy wird gedreht, während ein Finger
// zieht oder zwei zoomen), endet sie hier – wie bei einem Abbruch durch den
// Browser: Was sie bis jetzt bewegt hat, gilt, und wer weiterziehen will,
// setzt den Finger neu auf. Bis zur Prüfung wartete das Blatt das Ende der
// Geste ab und zeichnete bis dahin im alten Format weiter – nach dem Drehen
// blieb ein breiter Streifen ohne Plan, und der Kopf stand über der
// Zeichnung, bis der Finger abhob (gefunden bei der Prüfung nach dem
// Einmischen der Ruckel-Behebung).
function beimGroessenwechsel() {
  clearTimeout(Z.groesseUhr);
  // (Mitten in einer Geste gleich – sonst stünde bis zum Neuzeichnen das
  // alte Bild im neuen Format da; danach wieder mit kurzer Pause, falls der
  // Browser beim Drehen mehrmals meldet)
  if (geste) nachGroessenwechsel();
  else Z.groesseUhr = setTimeout(nachGroessenwechsel, 120);
}
function nachGroessenwechsel() {
  if (!istPlanOffen() || !Z.plan || !Z.ansicht) return;
  if (geste) {
    gesteVergessen();
    vorschauInAnsicht(); // (gezeichnet wird unten, im neuen Format)
  }
  ohneAusweichen(); // gerechnet wird ohne das Rücken für den Steckbrief
  const [mx, my] = freieMitte();
  const mitte = zuMeter([mx, my]);
  const vorher = Z.lage;
  setzeLage();
  if (Z.lage !== vorher) {
    // Am Rechner ist die Legende eine Spalte (von Anfang an offen), am Handy
    // eine Karte: Kommt man vom Rechner-Format, ist sie zu. Zwischen
    // hochkant und quer bleibt sie, wie sie war – quer liest man sie als
    // Spalte neben dem Plan besonders bequem. (Am Handy höchstens eine
    // Karte: Ist der Steckbrief offen, ist sie ohnehin zu.)
    if (Z.lage === "breit") Z.legendeOffen = true;
    else if (vorher === "breit") Z.legendeOffen = false;
    if (istHandy() && Z.legendeOffen && !Z.el.steckbrief.hidden) Z.legendeOffen = false;
    Z.el.legende.hidden = !Z.legendeOffen;
    Z.el.legendeKnopf.setAttribute("aria-expanded", String(Z.legendeOffen));
  }
  fuelleKopf(); // schmal oder nicht
  ordneAn();
  Z.fit = eingepassteAnsicht(Z.plan, { breite: Z.breite, hoehe: Z.hoehe, frei: Z.frei });
  if (!Z.selbstVerschoben) {
    Z.ansicht = { ...Z.fit };
  } else {
    // dieselbe Stelle des Plans in der Mitte, im erlaubten Maßstab
    const s = Z.ansicht.s;
    const [nx, ny] = freieMitte();
    const a = begrenze({ s, ox: nx - mitte[0] * s, oy: ny + mitte[1] * s });
    Z.selbstVerschoben = !a.eingepasst;
    Z.ansicht = { s: a.s, ox: a.ox, oy: a.oy };
  }
  zeichnePapier();
  zeichneSicher();
  // Ein offener Steckbrief: sein Objekt wieder neben die Karte (die Karte
  // steht in der neuen Lage woanders)
  rueckeNebenKarte(Z.wahl);
}

// =========================================================================
// 9. Zeichnen
// =========================================================================

// Den Plan in der aktuellen Ansicht zeichnen. etikettenBehalten: nur beim
// Ziehen – die Etiketten der letzten Zeichnung wandern mit, statt neu
// gesetzt zu werden (spart Zeit; nach dem Loslassen werden sie neu gesetzt).
function zeichne({ etikettenBehalten = false } = {}) {
  const f = Z.frei;
  // Beim Ziehen wird höchstens alle STANDARD.nachzeichnenImZugMs neu
  // gezeichnet – gezählt ab dem Beginn der letzten Zeichnung (nicht ab ihrem
  // Ende: sonst käme ihre Dauer jedes Mal obendrauf, und bei einem zügigen
  // Zug reichte die Kulisse nicht mehr)
  const beginn = performance.now();
  const ergebnis = zeichnePlan(Z.plan, {
    stil: Z.stil,
    ansicht: Z.ansicht,
    breite: Z.breite,
    hoehe: Z.hoehe,
    etikettRahmen: { x1: f.links, y1: f.oben, x2: Z.breite - f.rechts, y2: Z.hoehe - f.unten },
    idPraefix: ID.plan,
    etikettenBehalten: etikettenBehalten && Z.letzte ? Z.letzte : undefined,
  });
  // Altes Bild weg, neues Bild hin und die Vorschau-Verschiebung zurück –
  // alles im selben Augenblick, damit nichts springt.
  spaeterAbbrechen(); // (ein aufgeschobenes Neuzeichnen ist damit erledigt)
  Z.el.plan.innerHTML = ergebnis.svg;
  Z.letzte = ergebnis;
  setzeCss(1, 0, 0);
  Z.etikettenVeraltet = etikettenBehalten;
  Z.letzteZeichnungUm = beginn;
  Z.zeichnungen++;
  markiereAuswahl();
  if (!etikettenBehalten) zeichneRandInfo();
  if (!Z.selbstVerschoben) fokusAus(Z.el.einpassen); // (geht gleich weg)
  Z.el.einpassen.hidden = !Z.selbstVerschoben;
  Z.dialog.dataset.gezeichnet = String(Z.zeichnungen);
}

// Zeichnen, ohne dass ein Fehler die Bedienung anhält (nach Gesten, beim
// Drehen …). Scheitert es, bleibt das alte Bild stehen.
function zeichneSicher(optionen) {
  try {
    zeichne(optionen);
    return true;
  } catch (fehler) {
    console.warn("Planansicht: Zeichnen gescheitert", fehler);
    setzeCss(1, 0, 0);
    return false;
  }
}

// Die feste Papier-Ebene hinter dem Plan (Farbe und Körnung über die ganze
// Planfläche): Erscheint beim schnellen Ziehen doch einmal ein Streifen ohne
// Zeichnung, zeigt er Papier statt einer glatten Fläche. Mit der Körnung als
// Rasterkachel braucht sie kein Bild: Papierfarbe hat das Blatt selbst, die
// Körnung liegt als eigene Ebene über allem (auch über einem solchen
// Streifen).
function zeichnePapier() {
  if (Z.dialog.classList.contains("koernung-kachel")) Z.el.papier.replaceChildren();
  else Z.el.papier.innerHTML = papierSvg(Z.stil, Z.breite, Z.hoehe, { idPraefix: ID.papier });
}

// Nordpfeil und Maßstab (der Maßstab passt sich dem Zoom an)
function zeichneRandInfo() {
  Z.el.randinfo.innerHTML = randInfo(Z.stil, Z.ansicht.s, { maxPx: MASSSTAB_MAX_PX[Z.lage], idPraefix: ID.rand }).svg;
}

// Die grüne, gestrichelte Markierung des angetippten Objekts. Sie steht in
// einem eigenen kleinen SVG über dem Plan: So muss der Browser beim Antippen
// nicht das ganze Plan-Bild mit seinen Buntstift-Filtern neu malen.
function markiereAuswahl() {
  Z.el.auswahl.setAttribute("width", Z.breite);
  Z.el.auswahl.setAttribute("height", Z.hoehe);
  Z.el.auswahl.innerHTML = Z.wahl ? auswahlUmriss(Z.wahl, Z.ansicht) : "";
}

// =========================================================================
// 10. Steckbrief
// =========================================================================

// Was ist das für ein Symbol? (noch offen und Nachbarhaus haben eigene)
const symbolTyp = (o) => (o.offen ? "offen" : o.nachbarhaus ? "nachbarhaus" : o.typ);

// Das Symbol im Steckbrief ist je Stil, Typ und Art immer dasselbe: einmal
// gezeichnet, danach aus dem Zwischenspeicher (spart beim Antippen Zeit).
const steckbriefSymbole = new Map();
function zeigeSteckbriefSymbol() {
  const o = Z.wahl;
  if (!o) {
    Z.el.sbSymbol.innerHTML = "";
    return;
  }
  const eintrag = { typ: symbolTyp(o), art: o.art || "flaeche" };
  const schluessel = `${Z.stil}|${eintrag.typ}|${eintrag.art}`;
  if (!steckbriefSymbole.has(schluessel)) steckbriefSymbole.set(schluessel, legendenSymbol(eintrag, Z.stil, [40, 28], ID.steckbrief));
  Z.el.sbSymbol.innerHTML = steckbriefSymbole.get(schluessel);
}

function zeigeSteckbrief(treffer) {
  const sb = steckbriefVon(treffer, Z.plan);
  if (!sb) return;
  verschiebungNachholen(); // (ein Tipp gleich nach dem vorigen)
  const { el } = Z;
  Z.wahl = treffer;
  el.sbTitel.textContent = sb.titel;
  el.sbTyp.textContent = sb.typ;
  el.sbTyp.hidden = !sb.typ;
  el.sbAngaben.replaceChildren();
  for (const [bezeichnung, wert] of sb.zeilen) {
    if (bezeichnung) el.sbAngaben.append(h("dt", {}, bezeichnung), h("dd", {}, wert));
    else el.sbAngaben.append(h("dd", { class: "plan-steckbrief__satz" }, wert));
  }
  zeigeSteckbriefSymbol();
  // Ansage für Vorlese-Programme: Titel (mit Typ, wenn er einen Namen hat)
  // und die erste Angabe. Erst leeren, dann setzen – so wird auch derselbe
  // Steckbrief ein zweites Mal angesagt.
  const erste = sb.zeilen.find(([bezeichnung]) => bezeichnung);
  el.ansage.textContent = "";
  el.ansage.textContent = `Steckbrief ${sb.titel}${sb.typ ? ` (${sb.typ})` : ""}${erste ? `: ${erste[0]} ${erste[1]}` : ""}`;
  // Am Handy ist höchstens eine Karte offen
  if (istHandy() && Z.legendeOffen) setzeLegende(false);
  versteckeZoomHinweis();
  el.steckbrief.hidden = false;
  el.steckbrief.scrollTop = 0;
  markiereAuswahl();
  // Liegt das Objekt unter der Karte, rückt der Plan – erst nur per CSS,
  // neu gezeichnet wird nach dem nächsten Bild (so ist der Steckbrief
  // sofort da, Rückmeldung D7)
  rueckeNebenKarte(treffer, { spaeter: true });
}

function schliesseSteckbrief() {
  const warOffen = !Z.el.steckbrief.hidden;
  if (warOffen) Z.el.ansage.textContent = "";
  Z.wahl = null;
  fokusAus(Z.el.steckbrief);
  Z.el.steckbrief.hidden = true;
  markiereAuswahl();
  if (warOffen) rueckeZurueck();
}

// Geht eine Karte zu oder verschwindet ein Knopf („×“ einer Karte,
// „Einpassen“), der gerade den Fokus hat, holen wir den Fokus ins Blatt
// zurück – sonst landete er außerhalb: Die Tasten + und − zoomten nicht
// mehr, und das nächste Esc schlösse über den Browser gleich das ganze
// Blatt.
function fokusAus(element) {
  if (!element.contains(document.activeElement)) return;
  try {
    Z.dialog.focus({ preventScroll: true });
  } catch {
    // egal
  }
}

// Das Rechteck eines Objekts auf dem Bildschirm (Bildpunkte der Planfläche)
function bildschirmKasten(o) {
  let u = o.umriss;
  if (!u && o.form) {
    const punkte = o.form.flat(2);
    if (!punkte.length) return null;
    u = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
    for (const [x, y] of punkte) {
      u.x1 = Math.min(u.x1, x);
      u.y1 = Math.min(u.y1, y);
      u.x2 = Math.max(u.x2, x);
      u.y2 = Math.max(u.y2, y);
    }
  }
  if (!u) return null;
  const { s, ox, oy } = Z.ansicht;
  return { x1: ox + u.x1 * s, x2: ox + u.x2 * s, y1: oy - u.y2 * s, y2: oy - u.y1 * s };
}

// Läge das gewählte Objekt unter der Karte des Steckbriefs, rückt der Plan
// so weit, dass es daneben (darüber, am Rechner auch rechts davon) zu sehen
// ist. Große Flächen (Rasen, „noch offen“), die gar nicht neben die Karte
// passen, bleiben, wo sie sind. Das Rücken merkt sich Z.ausweichen: Es gilt
// nicht als „selbst verschoben“ (kein „Einpassen“, beim Drehen wird neu
// eingepasst), und geht der Steckbrief zu, rückt der Plan zurück.
// (Am Handy quer steht die Karte unten über die ganze freie Breite – dort
// geht es nur nach oben, nicht zur Seite.)
// spaeter: true (beim Antippen) – der Plan wird erst nur per CSS
// verschoben, neu gezeichnet wird nach dem nächsten Bild (spaeterZeichnen);
// so gehört das Neuzeichnen nicht zur Zeit zwischen Tipp und Steckbrief.
// Nur, solange die Verschiebung in der gemalten Kulisse bleibt – sonst
// erschiene kurz ein Streifen ohne Plan.
function rueckeNebenKarte(o, { spaeter = false } = {}) {
  if (!o || !Z.ansicht || Z.el.steckbrief.hidden) return;
  const box = bildschirmKasten(o);
  if (!box) return;
  const flaeche = Z.el.flaeche.getBoundingClientRect();
  const k = Z.el.steckbrief.getBoundingClientRect();
  const karte = { left: k.left - flaeche.left, right: k.right - flaeche.left, top: k.top - flaeche.top, bottom: k.bottom - flaeche.top };
  const ueberdeckt = box.x1 < karte.right && box.x2 > karte.left && box.y1 < karte.bottom && box.y2 > karte.top;
  if (!ueberdeckt) return;
  let dx = 0, dy = 0;
  if (Z.lage === "breit") {
    // rechts neben die Karte, wenn dort im freien Bereich Platz ist
    const verschiebung = karte.right + KARTE_LUFT_PX - box.x1;
    if (box.x2 + verschiebung <= Z.breite - Z.frei.rechts) dx = verschiebung;
  }
  if (!dx) {
    // nach oben: das Objekt endet über der Karte – wenn es dort hinpasst
    const oben = Z.frei.oben, unten = karte.top - KARTE_LUFT_PX;
    if (box.y2 - box.y1 > unten - oben) return;
    dy = unten - box.y2;
  }
  const bisher = Z.ausweichen || { dx: 0, dy: 0 };
  Z.ausweichen = { dx: bisher.dx + dx, dy: bisher.dy + dy };
  const K = kulisse(), css = Z.css;
  if (spaeter && css.k === 1 && Math.abs(css.tx + dx) <= K && Math.abs(css.ty + dy) <= K) {
    setzeCss(1, css.tx + dx, css.ty + dy);
    spaeterZeichnen();
    return;
  }
  Z.ansicht = { ...Z.ansicht, ox: Z.ansicht.ox + dx, oy: Z.ansicht.oy + dy };
  zeichneSicher();
}

// Ein Neuzeichnen, das bis nach dem nächsten Bild warten darf (beim
// Antippen, siehe rueckeNebenKarte): Bis dahin steht die Verschiebung nur in
// Z.css, noch nicht in Z.ansicht – wie während einer Geste. Wer vorher etwas
// mit der Ansicht vorhat (ein Finger auf dem Plan, Zoomen, der Steckbrief
// geht zu …), holt es zuerst nach (verschiebungNachholen).
let spaeterNr = 0;
function spaeterZeichnen() {
  const nr = ++spaeterNr;
  Z.spaeter = true;
  // requestAnimationFrame: vor dem nächsten Bild; setTimeout darin: gleich
  // nachdem es gemalt ist
  requestAnimationFrame(() => setTimeout(() => {
    if (nr === spaeterNr) verschiebungNachholen();
  }, 0));
}
function spaeterAbbrechen() {
  if (!Z.spaeter) return;
  Z.spaeter = false;
  spaeterNr++;
}
// Die aufgeschobene Verschiebung in die Ansicht übernehmen und neu zeichnen
// (zeichnen: false, wenn der Aufrufer ohnehin gleich neu zeichnet).
function verschiebungNachholen({ zeichnen = true } = {}) {
  if (!Z.spaeter) return;
  spaeterAbbrechen();
  if (!Z.ansicht) return;
  Z.ansicht = { s: Z.ansicht.s, ox: Z.ansicht.ox + Z.css.tx, oy: Z.ansicht.oy + Z.css.ty };
  if (zeichnen) zeichneSicher();
  else setzeCss(1, 0, 0);
}

// Die Ansicht ohne das Ausweichen (wie vor dem Rücken) – noch ohne neu zu
// zeichnen. Rückgabe: true, wenn der Plan gerückt war.
function ohneAusweichen() {
  verschiebungNachholen({ zeichnen: false }); // (die Aufrufer zeichnen gleich neu)
  const a = Z.ausweichen;
  Z.ausweichen = null;
  if (!a || !Z.ansicht) return false;
  Z.ansicht = { ...Z.ansicht, ox: Z.ansicht.ox - a.dx, oy: Z.ansicht.oy - a.dy };
  return true;
}
// Geht der Steckbrief zu, rückt der Plan dorthin zurück, wo er vor dem
// Ausweichen stand – hat die Nutzerin inzwischen selbst gezoomt oder
// verschoben, gilt ihre Ansicht (dann ist Z.ausweichen schon leer).
function rueckeZurueck() {
  if (ohneAusweichen()) zeichneSicher();
}

// =========================================================================
// 11. Zoomen und Verschieben
// =========================================================================

// So weit lässt sich hineinzoomen: max(6 × eingepasst, 80 px/m)
const sMax = () => Math.max(Z.fit.s * STANDARD.zoomFaktor, STANDARD.zoomBisPxJeM);

// Bildschirmpunkt (Planfläche) -> Blattmeter in der gezeichneten Ansicht
function zuMeter([x, y]) {
  const { s, ox, oy } = Z.ansicht;
  return [(x - ox) / s, (oy - y) / s];
}

// Die vorläufige Verschiebung/Vergrößerung während einer Geste (nur CSS)
function setzeCss(k, tx, ty) {
  Z.css = { k, tx, ty };
  Z.el.bild.style.transform = k === 1 && tx === 0 && ty === 0 ? "" : `translate(${tx}px, ${ty}px) scale(${k})`;
}

// Faktor einer Geste begrenzen: Der Maßstab darf in der Geste etwas über die
// Grenzen hinaus (STANDARD.gesteSpielraum) – danach federt er zurück.
function grenzeK(k) {
  const [unten, oben] = STANDARD.gesteSpielraum;
  const s = Z.ansicht.s * k;
  return klemme(s, Z.fit.s * unten, sMax() * oben) / Z.ansicht.s;
}

// Grenzen nach einer Geste: nie kleiner als eingepasst, höchstens sMax, und
// die Bildmitte bleibt über dem Grundstück (man verliert den Plan nicht).
function begrenze(a) {
  if (a.s <= Z.fit.s * 1.0005) return { ...Z.fit, eingepasst: true };
  let { s, ox, oy } = a;
  const [cx, cy] = freieMitte();
  if (s > sMax()) {
    // um die Bildmitte verkleinern
    const mx = (cx - ox) / s, my = (oy - cy) / s;
    s = sMax();
    ox = cx - mx * s;
    oy = cy + my * s;
  }
  const mitteX = (cx - ox) / s, mitteY = (oy - cy) / s;
  const [zx, zy] = naechsterPunktImGrundstueck([mitteX, mitteY]);
  return { s, ox: ox - (zx - mitteX) * s, oy: oy + (zy - mitteY) * s, eingepasst: false };
}

// Liegt ein Punkt (Blattmeter) über dem Grundstück, bleibt er, wie er ist;
// sonst kommt der nächste Punkt auf dem Rand des Grundstücks heraus. (Nur
// die Umgebung zu nehmen, die der Plan zeigt – bis 15 m um das Grundstück –,
// reicht nicht: Ganz hineingezoomt läge das Grundstück dann ganz außerhalb
// des Bildes.)
function naechsterPunktImGrundstueck([x, y]) {
  let drin = false, naechster = null, abstand = Infinity;
  for (const vieleck of Z.plan.grundstueck) {
    for (const ring of vieleck) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        // drin? (gerade/ungerade Zahl von Kanten links des Punkts – so
        // zählen auch Löcher und mehrere Teile richtig)
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
        // der nächste Punkt dieser Kante
        const dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy;
        const t = l2 ? klemme(((x - xi) * dx + (y - yi) * dy) / l2, 0, 1) : 0;
        const px = xi + t * dx, py = yi + t * dy, d = Math.hypot(x - px, y - py);
        if (d < abstand) {
          abstand = d;
          naechster = [px, py];
        }
      }
    }
  }
  return drin || !naechster ? [x, y] : naechster;
}

// Die Vorschau der Geste übernehmen: begrenzen und neu zeichnen
function uebernehmeCss() {
  if (vorschauInAnsicht()) zeichneSicher();
}
// Die Vorschau der Geste in die Ansicht übernehmen (begrenzt) – noch ohne
// neu zu zeichnen: Bis der Aufrufer zeichnet, steht das alte Bild mit der
// Vorschau da. Rückgabe: false, wenn sich nichts geändert hat.
function vorschauInAnsicht() {
  if (!Z.ansicht) return false;
  const { k, tx, ty } = Z.css;
  if (k === 1 && tx === 0 && ty === 0 && !Z.etikettenVeraltet) return false; // nichts geändert
  const a = begrenze({ s: Z.ansicht.s * k, ox: k * Z.ansicht.ox + tx, oy: k * Z.ansicht.oy + ty });
  Z.selbstVerschoben = !a.eingepasst;
  Z.ausweichen = null; // jetzt gilt, was die Nutzerin selbst getan hat
  Z.ansicht = { s: a.s, ox: a.ox, oy: a.oy };
  return true;
}

// Steht noch eine Vorschau des Mausrads aus? Dann zuerst übernehmen.
function mausradFertig() {
  if (!Z.radUhr) return;
  clearTimeout(Z.radUhr);
  Z.radUhr = 0;
  uebernehmeCss();
}

// Um einen Faktor zoomen (Knöpfe + und −, Tasten); der Punkt (mx, my)
// bleibt stehen – ohne Angabe die Mitte des freien Bereichs.
function zoomUm(faktor, mx, my) {
  if (!Z.ansicht || geste) return;
  mausradFertig();
  verschiebungNachholen({ zeichnen: false }); // (uebernehmeCss zeichnet gleich neu)
  if (mx === undefined) [mx, my] = freieMitte();
  const k = grenzeK(faktor);
  setzeCss(k, mx - k * mx, my - k * my);
  uebernehmeCss();
}

// „Einpassen“: wieder das ganze Grundstück. Ist ein Steckbrief offen, rückt
// sein Objekt danach wieder neben die Karte.
function einpassen() {
  if (!Z.fit) return;
  mausradFertig();
  Z.selbstVerschoben = false;
  Z.ausweichen = null;
  Z.ansicht = { ...Z.fit };
  zeichneSicher();
  rueckeNebenKarte(Z.wahl);
}

// --- Finger, Stift und Maus ------------------------------------------------
// Ein Finger (oder die Maus) verschiebt, zwei Finger zoomen. Ein Zug beginnt
// ab STANDARD.zugAbPx (Finger 8, Stift 5, Maus 3 Bildpunkte) – darunter ist
// es ein Tipp. Kein Doppeltipp-Zoom.
const zeiger = new Map(); // Kennung des Zeigers -> { x, y }
let geste = null;

// Punkt eines Ereignisses in Bildpunkten der Planfläche (ihre Lage im
// Fenster misst ordneAn – nicht bei jeder Bewegung neu)
function punktVon(ev) {
  return { x: ev.clientX - Z.ursprung.x, y: ev.clientY - Z.ursprung.y };
}
const basis = () => ({ k0: Z.css.k, tx0: Z.css.tx, ty0: Z.css.ty });

// Eine laufende Geste beenden, ohne dass ein Finger abhebt (das Blatt geht
// zu, das Handy wird gedreht): Was noch aufliegt, zählt erst wieder, wenn es
// neu aufsetzt – weder als Tipp noch als Zug. Die Vorschau der Geste (Z.css)
// bleibt stehen; wer sie braucht, übernimmt sie selbst.
function gesteVergessen() {
  if (geste && geste.bild) cancelAnimationFrame(geste.bild);
  geste = null;
  zeiger.clear();
  if (Z.el) Z.el.flaeche.classList.remove("plan-zieht");
}

function beimZeigerRunter(ev) {
  // Der zweite Tipp eines Doppeltipps auf „Plan ansehen“ zählt nicht (siehe
  // DOPPELTIPP_MS): kein Steckbrief, kein Zug.
  if (istZweiterTipp(ev)) return;
  if (!Z.ansicht) return;
  if (ev.pointerType === "mouse" && ev.button !== 0) return;
  versteckeZoomHinweis();
  // Der Fokus gehört ins Blatt (Safari setzt ihn beim Antippen nicht selbst)
  if (!Z.dialog.contains(document.activeElement)) {
    try {
      Z.dialog.focus({ preventScroll: true });
    } catch {
      // egal
    }
  }
  if (zeiger.size >= 2) return; // ein dritter Finger zählt nicht
  mausradFertig();
  // (steht vom Antippen noch ein Neuzeichnen aus – nur im ersten Bild danach –,
  // kommt es jetzt, damit die Geste von der richtigen Ansicht ausgeht)
  verschiebungNachholen();
  try {
    Z.el.flaeche.setPointerCapture(ev.pointerId);
  } catch {
    // ohne Festhalten geht es auch
  }
  const p = punktVon(ev);
  zeiger.set(ev.pointerId, p);
  if (zeiger.size === 1) {
    // zweiter: der zweite Tipp eines Doppeltipps auf den Plan – bleibt er
    // ein Tipp, zählt er nicht (siehe merkeTipp); ein Zug zählt wie immer
    geste = { art: "tipp", typ: ev.pointerType, x0: p.x, y0: p.y, t0: performance.now(), zweiter: istDoppeltippAufPlan(ev), ...basis() };
  } else {
    const [a, b] = [...zeiger.values()];
    geste = { art: "zwei", d0: Math.hypot(b.x - a.x, b.y - a.y) || 1, m0: [(a.x + b.x) / 2, (a.y + b.y) / 2], ...basis() };
  }
}

function beimZeigerBewegen(ev) {
  if (!zeiger.has(ev.pointerId) || !geste) return;
  const p = punktVon(ev);
  zeiger.set(ev.pointerId, p);
  if (geste.art === "zwei" && zeiger.size >= 2) {
    // Zwei Finger: Der Browser meldet jeden Finger einzeln – einmal ist der
    // eine schon weiter, der andere noch nicht. Darum wird erst im nächsten
    // Bild gerechnet, wenn beide gemeldet sind (zweiFingerSchritt).
    if (!geste.bild) geste.bild = requestAnimationFrame(zweiFingerSchritt);
  } else if (zeiger.size === 1 && geste.art !== "zwei") {
    const dx = p.x - geste.x0, dy = p.y - geste.y0;
    const ab = STANDARD.zugAbPx[geste.typ] || STANDARD.zugAbPx.touch;
    if (geste.art === "tipp" && Math.hypot(dx, dy) >= ab) {
      geste.art = "ziehen";
      Z.el.flaeche.classList.add("plan-zieht"); // (einmal je Geste, nicht bei jeder Bewegung)
    }
    if (geste.art === "ziehen") {
      // Je Bewegung nur das: das fertige Bild per CSS verschieben – und
      // prüfen, ob die Kulisse fast aufgebraucht ist
      setzeCss(geste.k0, geste.tx0 + dx, geste.ty0 + dy);
      nachzeichnenImZug(p);
    }
  }
}

// Zwei Finger, einmal je Bild: Der Punkt unter der Anfangsmitte bleibt unter
// der Mitte der Finger, der Abstand bestimmt die Vergrößerung. Ändert er sich
// kaum (ZWEI_FINGER_RUHIG), verschieben die Finger nur – dann wird wie beim
// Ziehen mit einem Finger schon in der Geste nachgezeichnet.
function zweiFingerSchritt() {
  if (!geste || geste.art !== "zwei") return;
  geste.bild = 0;
  if (zeiger.size < 2) return;
  const [a, b] = [...zeiger.values()];
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  if (!geste.zoomt && Math.abs(d / geste.d0 - 1) > ZWEI_FINGER_RUHIG) {
    // Jetzt zoomen sie – gerechnet ab der Grenze, damit nichts springt
    geste.zoomt = true;
    geste.d0 *= d > geste.d0 ? 1 + ZWEI_FINGER_RUHIG : 1 - ZWEI_FINGER_RUHIG;
  }
  const k = geste.zoomt ? grenzeK((geste.k0 * d) / geste.d0) : geste.k0;
  const qx = (geste.m0[0] - geste.tx0) / geste.k0, qy = (geste.m0[1] - geste.ty0) / geste.k0;
  // Je Bild nur das: das fertige Bild per CSS verschieben und vergrößern
  // (kein Neuzeichnen, kein Lesen von Maßen). Nur solange die Finger
  // gemeinsam schieben, kann wie beim Ziehen nachgezeichnet werden.
  setzeCss(k, m[0] - k * qx, m[1] - k * qy);
  if (!geste.klasse) {
    Z.el.flaeche.classList.add("plan-zieht");
    geste.klasse = true;
  }
  if (!geste.zoomt) nachzeichnenImZug({ x: m[0], y: m[1] });
}

// Beim Ziehen im gleichen Maßstab wird erst nachgezeichnet, wenn von der
// Kulisse nur noch ein Viertel übrig ist (KULISSE_RESERVE) – bei 240 px
// Kulisse nach 180 px Zug, ganz gleich, wie schnell der Finger ist.
// Warum so spät:
//   - Jedes Nachzeichnen ersetzt das ganze Bild, und bis es gemalt ist,
//     steht das Bild still: Der Zug läuft über die Ereignisse des Fingers,
//     und die warten so lange (Rückmeldung D7: „beim Bewegen extrem
//     verruckelt“).
//   - Früher nachzuzeichnen brächte nichts: Solange das Bild still steht,
//     läuft es auch nicht aus der Kulisse heraus, und das neue Bild ist um
//     die Stelle gemalt, an der der Zug gerade ist – mit der ganzen Kulisse
//     ringsum. (Bis zur Prüfung zeichnete ein schneller Finger darum schon
//     nach 15 px neu: Ein kurzer, schneller Wischer ruckelte, ohne dass er
//     die Kulisse je gebraucht hätte.)
// So kommt jeder kürzere Zug ganz ohne Nachzeichnen aus, auch ein schneller
// Wischer. Zwischen zwei Zeichnungen liegen mindestens
// STANDARD.nachzeichnenImZugMs. Die Objekte bleiben Strich für Strich
// gleich, neue kommen am Rand dazu; die Etiketten wandern nur mit.
// (Bei einem sehr schnellen, langen Zug kann am Rand kurz Papier ohne
// Zeichnung erscheinen – mit Körnung; das stört weniger als ein Ruck, und
// nach dem Loslassen ist alles da.)
function nachzeichnenImZug(p) {
  if (Z.css.k !== 1) return; // nur reines Verschieben (nach zwei Fingern nicht)
  if (performance.now() - Z.letzteZeichnungUm < STANDARD.nachzeichnenImZugMs) return;
  // so weit darf das Bild verschoben sein, bevor nachgezeichnet wird
  const bis = kulisse() * (1 - KULISSE_RESERVE);
  if (Math.abs(Z.css.tx) < bis && Math.abs(Z.css.ty) < bis) return;
  const vorher = Z.ansicht;
  Z.ansicht = { s: vorher.s, ox: vorher.ox + Z.css.tx, oy: vorher.oy + Z.css.ty };
  if (!zeichneSicher({ etikettenBehalten: true })) {
    Z.ansicht = vorher;
    return;
  }
  // Die Geste rechnet ab jetzt von hier aus weiter (ein Finger: von seinem
  // Punkt aus, zwei Finger: von ihrer Mitte aus)
  geste.x0 = p.x;
  geste.y0 = p.y;
  geste.m0 = [p.x, p.y];
  geste.k0 = 1;
  geste.tx0 = 0;
  geste.ty0 = 0;
}

function beimZeigerEnde(ev, abgebrochen) {
  if (!zeiger.has(ev.pointerId)) return;
  const p = punktVon(ev);
  // Steht für zwei Finger noch ein Bild aus, zählt es noch (mit beiden)
  if (geste && geste.art === "zwei" && geste.bild) {
    cancelAnimationFrame(geste.bild);
    zweiFingerSchritt();
  }
  zeiger.delete(ev.pointerId);
  if (!geste) return;
  if (geste.art === "zwei" && zeiger.size === 1) {
    // Ein Finger bleibt liegen: Was die zwei Finger gezoomt haben, gilt
    // jetzt (begrenzen, neu zeichnen) – danach verschiebt der übrige Finger
    // im neuen Maßstab, und beim Ziehen wird wieder nachgezeichnet (sonst
    // bliebe die Vorschau vergrößert, und am Rand erschiene leeres Papier).
    uebernehmeCss();
    const [rest] = [...zeiger.values()];
    geste = { art: "ziehen", typ: "touch", x0: rest.x, y0: rest.y, ...basis() };
    return;
  }
  if (zeiger.size > 0) return;
  const g = geste;
  geste = null;
  Z.el.flaeche.classList.remove("plan-zieht");
  if (g.art === "tipp") {
    if (!abgebrochen && performance.now() - g.t0 < TIPP_HOECHSTENS_MS) {
      // Der zweite Tipp eines Doppeltipps zählt nicht (siehe merkeTipp).
      // Gemerkt wird jeder Tipp – auch der zweite: So zählt auch ein
      // dritter gleich danach an derselben Stelle nicht.
      if (!g.zweiter) tippe(p.x, p.y);
      merkeTipp(ev);
    }
  } else {
    uebernehmeCss();
  }
}

// Mausrad (am Trackpad auch das Aufziehen mit zwei Fingern, dann mit
// Strg-Taste): STANDARD.mausradZoom je Rastung, der Punkt unter der Maus
// bleibt stehen. Neu gezeichnet wird erst, wenn das Rad ruht.
function beimMausrad(ev) {
  ev.preventDefault(); // weder die Seite rollen noch den Browser zoomen
  if (!Z.ansicht || geste) return;
  versteckeZoomHinweis();
  verschiebungNachholen();
  let dy = ev.deltaY;
  if (ev.deltaMode === 1) dy *= 33; // Zeilen
  else if (ev.deltaMode === 2) dy *= 300; // Seiten
  const rasten = -dy / (ev.ctrlKey ? 15 : 100);
  const k = grenzeK(Z.css.k * Math.pow(STANDARD.mausradZoom, rasten));
  const f = k / Z.css.k;
  const p = punktVon(ev);
  setzeCss(k, p.x - f * (p.x - Z.css.tx), p.y - f * (p.y - Z.css.ty));
  clearTimeout(Z.radUhr);
  Z.radUhr = setTimeout(() => {
    Z.radUhr = 0;
    uebernehmeCss();
  }, MAUSRAD_RUHE_MS);
}

// Ein Tipp: Was liegt dort? Ein Etikett (oder bis ETIKETT_TREFFER_PX
// daneben) gilt seinem Objekt; sonst die Regel wie im Editor – das kleinste
// unter dem Finger, Linien bis 10 Bildpunkte daneben (siehe objektBei).
function tippe(x, y) {
  const { k, tx, ty } = Z.css;
  const bx = (x - tx) / k, by = (y - ty) / k; // in Bildpunkten der Zeichnung
  const treffer = etikettBei(bx, by) || objektBei(Z.plan, zuMeter([bx, by]), Z.ansicht.s);
  if (treffer) zeigeSteckbrief(treffer);
  else schliesseSteckbrief();
}

// Das Objekt des Etiketts, das an diesem Punkt steht (das nächste, wenn
// mehrere bis ETIKETT_TREFFER_PX nah sind) – oder null. Gemessen am
// Etikett selbst, so schräg, wie es dasteht (seine vier Ecken).
function etikettBei(x, y) {
  const z = Z.letzte;
  if (!z || !Z.plan) return null;
  let beste = null, naechste = Infinity;
  for (const e of z.etiketten.gesetzt) {
    const d = abstandZumViereck([x, y], e.ecken);
    if (d <= ETIKETT_TREFFER_PX && d < naechste) [beste, naechste] = [e, d];
  }
  if (!beste) return null;
  return beste.id === "offen" ? offenEintrag(Z.plan) : Z.plan.objekte.find((o) => o.id === beste.id) || null;
}
// Abstand eines Punkts zu einem Viereck (0, wenn er darin liegt)
function abstandZumViereck([x, y], ecken) {
  let drin = false, d = Infinity;
  for (let i = 0, j = ecken.length - 1; i < ecken.length; j = i++) {
    const [xi, yi] = ecken[i], [xj, yj] = ecken[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
    const dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy;
    const t = l2 ? klemme(((x - xi) * dx + (y - yi) * dy) / l2, 0, 1) : 0;
    d = Math.min(d, Math.hypot(x - xi - t * dx, y - yi - t * dy));
  }
  return drin ? 0 : d;
}

// =========================================================================
// 12. Schrift und Meldungen
// =========================================================================

// Die Schriften, die das Blatt braucht (Etiketten und Kopf)
const SCHRIFTEN = ['500 19px "Caveat Variable"', '700 28px "Caveat Variable"', '500 12.5px "Geist Variable"'];
// Die Zeichen, die auf dem Blatt stehen (Name, Etiketten, Zahlen): Die
// Schriften liegen in mehreren Dateien (Latein, Kyrillisch …), und der
// Browser lädt eine erst, wenn ein Zeichen aus ihr gebraucht wird. Ohne
// diese Angabe stünde ein Name wie „Огород у забора“ zuerst in einer
// breiteren Ersatzschrift da – breiter, als das Planblatt gerechnet hat.
function zeichenDesBlatts() {
  if (!Z.plan) return "";
  const texte = [Z.plan.name || "", ...Z.plan.objekte.map(etikettText), "0123456789 m²·Ø…"];
  return [...new Set(Array.from(texte.join("")))].join("");
}
const schriftenDa = () => {
  try {
    const zeichen = zeichenDesBlatts();
    return SCHRIFTEN.every((s) => document.fonts.check(s, zeichen || undefined));
  } catch {
    return true;
  }
};

// Auf die Schriften warten – höchstens STANDARD.schriftWartenMs. Dauert es
// länger als STANDARD.ladeHinweisAbMs, steht „Plan wird geladen …“ da.
async function warteAufSchrift() {
  Z.schriftDa = schriftenDa();
  if (Z.schriftDa || !document.fonts) return;
  const uhr = setTimeout(() => zeigeMeldung("Plan wird geladen …", 0, "laden"), STANDARD.ladeHinweisAbMs);
  try {
    const zeichen = zeichenDesBlatts();
    await Promise.race([Promise.all(SCHRIFTEN.map((s) => document.fonts.load(s, zeichen || undefined))), warte(STANDARD.schriftWartenMs)]);
  } catch {
    // Schrift nicht ladbar: Es geht mit der Ersatzschrift weiter
  }
  clearTimeout(uhr);
  Z.schriftDa = schriftenDa();
}

// Kommt die Schrift erst später (nach mehr als 2 s), ändert sich der Kopf –
// dann neu einpassen und zeichnen.
function beimSchriftGeladen() {
  if (Z.schriftDa || !istPlanOffen() || !Z.ansicht) return;
  if (!schriftenDa()) return;
  Z.schriftDa = true;
  neuEinpassen();
}

// Eine kurze Meldung unten im freien Bereich – nie über einer Karte.
// ms = 0: bleibt, bis sie weggenommen wird.
function zeigeMeldung(text, ms, art) {
  const m = Z.el.meldung;
  m.textContent = text;
  m.hidden = false;
  Z.meldungArt = art || null;
  setzeMeldungsOrt();
  clearTimeout(Z.meldungUhr);
  if (ms > 0) Z.meldungUhr = setTimeout(versteckeMeldung, ms);
}
function versteckeMeldung() {
  clearTimeout(Z.meldungUhr);
  if (!Z.el) return;
  Z.el.meldung.hidden = true;
  Z.meldungArt = null;
}
function setzeMeldungsOrt() {
  if (!Z.el || Z.el.meldung.hidden) return;
  const f = Z.frei;
  Z.el.meldung.style.left = (f.links + Z.breite - f.rechts) / 2 + "px";
  Z.el.meldung.style.bottom = f.unten + 10 + "px";
}

// „Mit zwei Fingern vergrößern“: einmal je Sitzung, nur mit Finger, nicht im
// leeren Garten. Weg beim ersten Berühren des Plans und sobald eine Karte
// aufgeht.
function zeigeZoomHinweis() {
  if (zoomHinweisGezeigt || Z.plan.leer || !passt("(pointer: coarse)")) return;
  if (!Z.el.steckbrief.hidden || (Z.legendeOffen && istHandy())) return;
  zoomHinweisGezeigt = true;
  zeigeMeldung("Mit zwei Fingern vergrößern", STANDARD.zoomHinweisMs, "zoom");
}
function versteckeZoomHinweis() {
  if (Z.meldungArt === "zoom") versteckeMeldung();
}

// =========================================================================
// 13. Für die Prüfungen (tests/planansicht.test.cjs): was das Blatt zeigt
// -------------------------------------------------------------------------
// Liest nur. Rückgabe null, wenn das Blatt zu ist. Kästen und Punkte in
// Bildpunkten der Planfläche (sie liegt über dem ganzen Fenster).
// =========================================================================
export function planZustand() {
  if (!istPlanOffen() || !Z.plan || !Z.ansicht) return null;
  const { s, ox, oy } = Z.ansicht;
  const kasten = (u) => ({ x1: ox + u.x1 * s, y1: oy - u.y2 * s, x2: ox + u.x2 * s, y2: oy - u.y1 * s });
  const punkte = Z.plan.grundstueck.flat(2);
  const g = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  for (const [x, y] of punkte) {
    g.x1 = Math.min(g.x1, x);
    g.y1 = Math.min(g.y1, y);
    g.x2 = Math.max(g.x2, x);
    g.y2 = Math.max(g.y2, y);
  }
  const z = Z.letzte;
  return {
    quelle: Z.quelle,
    lage: Z.lage,
    stil: Z.stil,
    breite: Z.breite,
    hoehe: Z.hoehe,
    frei: { ...Z.frei },
    fit: { ...Z.fit },
    ansicht: { ...Z.ansicht },
    sMax: sMax(),
    selbstVerschoben: Z.selbstVerschoben,
    css: { ...Z.css },
    wahl: Z.wahl ? Z.wahl.id || Z.wahl.typ : null,
    ausweichen: Z.ausweichen ? { ...Z.ausweichen } : null,
    steckbrief: !Z.el.steckbrief.hidden,
    legende: Z.legendeOffen,
    grundstueckPx: kasten(g),
    rahmenPx: kasten(Z.plan.rahmen),
    etiketten: z
      ? {
        gesetzt: z.etiketten.gesetzt.map(({ id, text, box, ecken, innen }) => ({ id, text, box, ecken, innen })),
        weggelassen: z.etiketten.weggelassen.slice(),
        seitenlaengen: z.etiketten.seitenlaengen.length,
      }
      : null,
    vereinfacht: z ? z.vereinfacht : null,
    // false, solange die Etiketten beim Ziehen nur mitgewandert sind (nach
    // dem Loslassen werden sie neu gesetzt)
    etikettenNeu: !Z.etikettenVeraltet,
    zeichnungen: Z.zeichnungen,
    letzteMs: z ? z.ms : null,
    kulisse: kulisse(), // so weit über den Rand hinaus ist gemalt (px)
    spaeter: Z.spaeter, // steht ein Neuzeichnen nach dem Antippen noch aus?
    eintrag: Z.eintrag,
  };
}

// =========================================================================
// 14. Die Körnung des Papiers als Rasterkachel (STANDARD.koernung „kachel“)
// -------------------------------------------------------------------------
// Statt der SVG-Filter des Prototyps (feTurbulence – Safari rechnet sie am
// iPhone bei jedem Neuzeichnen Bildpunkt für Bildpunkt über das ganze
// Blatt, Rückmeldung D7) zwei kleine Bilder, einmal je Seite erzeugt und als
// PNG (data:-Adresse) gemerkt. Das Blatt legt sie als CSS-Hintergrund auf
// eine feste Ebene über dem Plan („plan-korn“). Sie bewegt sich nie und wird
// nur einmal gemalt: Zoomen, Ziehen und Neuzeichnen ändern nur den Plan
// darunter. (Auch die Ebene mit dem Plan zu belegen, kostete bei jedem
// Neuzeichnen das Malen von über 10 Millionen Bildpunkten – gemessen in
// Chromium etwa doppelt so viel Malzeit wie der Plan selbst.) Beim Ziehen
// gleitet die Zeichnung unter der feinen Körnung hindurch; beim Zoomen
// bleibt die Körnung fein, statt sich mitzuvergrößern und beim Loslassen
// zurückzuspringen wie vorher.
//
// Damit das Papier aussieht wie vorher, ist es dasselbe Rauschen: Die
// Funktion turbulenz rechnet feTurbulence nach (das Verfahren steht in der
// SVG-Spezifikation), mit denselben Werten wie die Filter des Prototyps –
// nur nahtlos wiederholbar („stitchTiles“). Auch die Farben sind die der
// Filter (dort im linearen Farbraum angegeben, hier umgerechnet).
//   korn    oben: die feinen Flecken des Papier-Filters (Rauschen 0,55,
//           3 Oktaven, Startwert 11; Deckkraft 1,6 × Rauschen − 0,78);
//           darunter helle Pünktchen in Papierfarbe, wo der Buntstift das
//           Papier nicht ganz getroffen hat (wie der Stift-Filter: Rauschen
//           0,9, 2 Oktaven, Startwert 4 – zarter, weil die Kachel auch über
//           der Schrift liegt). In doppelter Pixeldichte gerechnet.
//   wolken  die großen, weichen Flecken (Rauschen 0,006, 2 Oktaven,
//           Startwert 3; Deckkraft 0,5 × Rauschen − 0,2) – grob gerechnet,
//           der Browser vergrößert sie weich.
// Kann der Browser keine Bilder zeichnen (kein canvas), bleibt das Papier
// glatt – sonst ändert sich nichts.
// =========================================================================
let kacheln = null; // { korn, wolken } (data:-Adressen) – oder false

// So stark sind die hellen Pünktchen des Buntstifts (1 = wie der
// Stift-Filter des Prototyps)
const STIFT_KOERNUNG = 0.45;

function koernKacheln() {
  if (kacheln !== null) return kacheln;
  kacheln = false;
  try {
    // (höchstens doppelte Pixeldichte: Am iPhone vergrößert der Browser die
    // Kachel dann noch um die Hälfte – das Rauschen ist ohnehin weich, und
    // das Erzeugen dauert nur halb so lange)
    const dichte = klemme(Math.round(window.devicePixelRatio || 1), 1, 2);
    const flecken = turbulenz(11, 0.55, 3, KORN.px), stiftKorn = turbulenz(4, 0.9, 2, KORN.px);
    const wolkenRauschen = turbulenz(3, 0.006, 2, WOLKEN.px);
    const dunkel = [173, 162, 140], hell = [245, 239, 224]; // Farben der Filter
    const korn = kachelBild(KORN.px * dichte, (x, y, farbe) => {
      // Punkt in CSS-Pixeln (die Mitte des Bildpunkts)
      const px = (x + 0.5) / dichte, py = (y + 0.5) / dichte;
      const ad = klemme(1.6 * flecken(px, py) - 0.78, 0, 1);
      const ah = (1 - klemme(3.4 * stiftKorn(px, py) - 0.85, 0, 1)) * STIFT_KOERNUNG;
      mische(dunkel, ad, hell, ah, farbe);
    });
    const schritt = WOLKEN.px / WOLKEN.rechenPx; // CSS-Pixel je Bildpunkt
    const wolken = kachelBild(WOLKEN.rechenPx, (x, y, farbe) => {
      const a = klemme(0.5 * wolkenRauschen((x + 0.5) * schritt, (y + 0.5) * schritt) - 0.2, 0, 1);
      farbe[0] = 196;
      farbe[1] = 179;
      farbe[2] = 149;
      farbe[3] = a;
    });
    kacheln = { korn, wolken };
  } catch {
    kacheln = false; // ohne Körnung geht es auch
  }
  return kacheln;
}

// Ein quadratisches Bild als PNG (data:-Adresse). Die Vorschrift schreibt
// je Bildpunkt (x, y) Farbe (0…255) und Deckkraft (0…1) in „farbe“.
function kachelBild(groesse, vorschrift) {
  const leinwand = document.createElement("canvas");
  leinwand.width = leinwand.height = groesse;
  const g = leinwand.getContext("2d");
  const bild = g.createImageData(groesse, groesse);
  const d = bild.data, farbe = [0, 0, 0, 0];
  for (let y = 0; y < groesse; y++) {
    for (let x = 0; x < groesse; x++) {
      vorschrift(x, y, farbe);
      const i = (y * groesse + x) * 4;
      d[i] = farbe[0];
      d[i + 1] = farbe[1];
      d[i + 2] = farbe[2];
      d[i + 3] = Math.round(farbe[3] * 255);
    }
  }
  g.putImageData(bild, 0, 0);
  return leinwand.toDataURL("image/png");
}

// Zwei Farben mit Deckkraft übereinander (oben mit Deckkraft ao über unten
// mit au) – das Ergebnis kommt in „farbe“
function mische(oben, ao, unten, au, farbe) {
  const a = ao + au * (1 - ao);
  for (let k = 0; k < 3; k++) farbe[k] = a > 0 ? Math.round((oben[k] * ao + unten[k] * au * (1 - ao)) / a) : 0;
  farbe[3] = a;
}

// feTurbulence („fractalNoise“, roter Kanal) nachgerechnet – nach dem
// Verfahren, das die SVG-Spezifikation beschreibt (Perlin-Rauschen mit
// festem Zufall aus dem Startwert, „frequenz“ wie baseFrequency, „oktaven“
// wie numOctaves). Rückgabe: eine Funktion (x, y) -> Wert 0…1 an der Stelle
// (x, y) in CSS-Pixeln. Das Rauschen wiederholt sich nahtlos nach „kachel“
// CSS-Pixeln (dafür wird die Frequenz ein wenig angepasst, wie bei
// stitchTiles="stitch").
function turbulenz(startwert, frequenz, oktaven, kachel) {
  const B = 256, BM = 255, N = 4096;
  const M = 2147483647, A = 16807, Q = 127773, R = 2836;
  let s = startwert <= 0 ? -(startwert % (M - 1)) + 1 : Math.min(startwert, M - 1);
  const zufall = () => {
    let r = A * (s % Q) - R * Math.floor(s / Q);
    if (r <= 0) r += M;
    s = r;
    return r;
  };
  // Gitter und Steigungen für die vier Farbkanäle (gebraucht wird nur der
  // rote – die anderen werden trotzdem gerechnet, damit der Zufall in
  // derselben Reihenfolge läuft wie im Browser)
  const wahl = new Int32Array(B + B + 2);
  const steigung = [0, 1, 2, 3].map(() => new Float64Array((B + B + 2) * 2));
  let i;
  for (let k = 0; k < 4; k++) {
    for (i = 0; i < B; i++) {
      wahl[i] = i;
      for (let j = 0; j < 2; j++) steigung[k][i * 2 + j] = ((zufall() % (B + B)) - B) / B;
      const laenge = Math.hypot(steigung[k][i * 2], steigung[k][i * 2 + 1]) || 1;
      steigung[k][i * 2] /= laenge;
      steigung[k][i * 2 + 1] /= laenge;
    }
  }
  while (--i) {
    const k = wahl[i], j = zufall() % B;
    wahl[i] = wahl[j];
    wahl[j] = k;
  }
  for (i = 0; i < B + 2; i++) {
    wahl[B + i] = wahl[i];
    for (let k = 0; k < 4; k++) {
      steigung[k][(B + i) * 2] = steigung[k][i * 2];
      steigung[k][(B + i) * 2 + 1] = steigung[k][i * 2 + 1];
    }
  }
  const g = steigung[0]; // roter Kanal
  const kurve = (t) => t * t * (3 - 2 * t);
  const rauschen = (vx, vy, naht) => {
    let t = vx + N;
    let bx0 = Math.floor(t), bx1 = bx0 + 1;
    const rx0 = t - Math.floor(t), rx1 = rx0 - 1;
    t = vy + N;
    let by0 = Math.floor(t), by1 = by0 + 1;
    const ry0 = t - Math.floor(t), ry1 = ry0 - 1;
    if (bx0 >= naht.wrapX) bx0 -= naht.breite;
    if (bx1 >= naht.wrapX) bx1 -= naht.breite;
    if (by0 >= naht.wrapY) by0 -= naht.hoehe;
    if (by1 >= naht.wrapY) by1 -= naht.hoehe;
    bx0 &= BM;
    bx1 &= BM;
    by0 &= BM;
    by1 &= BM;
    const ii = wahl[bx0], jj = wahl[bx1];
    const b00 = wahl[ii + by0], b10 = wahl[jj + by0], b01 = wahl[ii + by1], b11 = wahl[jj + by1];
    const sx = kurve(rx0), sy = kurve(ry0);
    let u = rx0 * g[b00 * 2] + ry0 * g[b00 * 2 + 1];
    let v = rx1 * g[b10 * 2] + ry0 * g[b10 * 2 + 1];
    const a = u + sx * (v - u);
    u = rx0 * g[b01 * 2] + ry1 * g[b01 * 2 + 1];
    v = rx1 * g[b11 * 2] + ry1 * g[b11 * 2 + 1];
    const b = u + sx * (v - u);
    return a + sy * (b - a);
  };
  // die Frequenz so, dass eine ganze Zahl Gitterzellen auf die Kachel passt;
  // je Oktave die Naht (dort beginnt das Gitter von vorn)
  const tief = Math.floor(kachel * frequenz) / kachel, hoch = Math.ceil(kachel * frequenz) / kachel;
  const f = tief > 0 && frequenz / tief < hoch / frequenz ? tief : hoch;
  const naehte = [];
  for (let o = 0, breite = Math.round(kachel * f); o < oktaven; o++, breite *= 2) {
    naehte.push({ breite, hoehe: breite, wrapX: N + breite, wrapY: N + breite });
  }
  return (x, y) => {
    let summe = 0, vx = x * f, vy = y * f, teiler = 1;
    for (let o = 0; o < oktaven; o++) {
      summe += rauschen(vx, vy, naehte[o]) / teiler;
      vx *= 2;
      vy *= 2;
      teiler *= 2;
    }
    return klemme((summe + 1) / 2, 0, 1);
  };
}
