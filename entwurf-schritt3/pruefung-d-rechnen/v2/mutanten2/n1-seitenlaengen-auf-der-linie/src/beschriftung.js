// =========================================================================
// Grünriss – Beschriftung: Zahlen und Namen auf Etiketten (nur Rechnen)
// -------------------------------------------------------------------------
// Wie ein Etikett eine Zahl oder einen Namen schreibt – an EINER Stelle,
// damit der Plan (planblatt.js, planansicht.js) genau dieselben Texte zeigt
// wie die Karte im Editor:
//
//   ganzeZeichen  ein Text in ganzen Zeichen, so wie man sie sieht
//   kurzName      ein Name auf dem Etikett: höchstens 20 ganze Zeichen,
//                 ein längerer endet mit „…“
//   fMeter        eine Länge: „6,4 m“ (höchstens eine Nachkommastelle)
//   fQm           eine Fläche: „1.234 m²“ (auf ganze m² gerundet)
//
// Die Regeln sind dieselben wie im Editor (src/editor.js: ETIKETT_NAME_MAX,
// ganzeZeichen, kurzName, fMeter, fQm). Noch hat der Editor dort eigene
// Kopien; beim Einbau der Planansicht (Schritt 3, Stufe E7) benutzt er
// diese hier. Bis dahin prüft tests/plandaten.test.mjs (P13), dass beide
// für dieselben Beispiele genau dasselbe liefern – auch bei Emojis.
//
// Diese Datei kennt weder Karte noch Oberfläche – nur Text.
// =========================================================================

// Ein Name auf einem Etikett wird nach so vielen Zeichen gekürzt („…“) –
// sonst verdeckte ein langer Name ein Stück des Plans. Ganz steht er im
// Steckbrief und im Namensfeld des Editors.
export const ETIKETT_NAME_MAX = 20;

// -------------------------------------------------------------------------
// Ganze Zeichen
// -------------------------------------------------------------------------
// Ein Text in ganzen Zeichen – so, wie man sie sieht: Auch ein Emoji aus
// mehreren Teilen ist EIN Zeichen, etwa eine Flagge (🇩🇪), eine Familie
// (👨‍👩‍👧) oder ein Daumen mit Hautfarbe (👍🏽). Das kann „Intl.Segmenter“,
// den alle heutigen Browser kennen. Ein sehr alter Browser zählt wenigstens
// einfache Emojis wie 🍓 richtig („Array.from“).
const zeichenZerleger =
  typeof Intl !== "undefined" && Intl.Segmenter
    ? new Intl.Segmenter("de", { granularity: "grapheme" })
    : null;

// Abkürzung für gewöhnlichen Text: Besteht er nur aus Buchstaben, Ziffern
// und Satzzeichen der europäischen Schriften (Leerzeichen bis U+02FF, dazu
// Striche, Anführungszeichen, „…“ und Währungszeichen von U+2010 bis
// U+20CF), ist jedes Zeichen für sich ein ganzes Zeichen – dann ist
// „Array.from“ dasselbe wie der Zerleger, nur viel schneller. (Der Plan misst
// bei einem großen Garten tausende Etiketten aus.) Nicht dabei sind die
// Zeichen, die sich an das vorige anhängen: Akzente zum Aufsetzen (ab
// U+0300), der „Verbinder“ in Emojis (U+200D) und die Emojis selbst.
const einfacherText = /^[\u0020-\u02ff\u2010-\u20cf]*$/;

export function ganzeZeichen(text) {
  const t = String(text);
  if (!zeichenZerleger || einfacherText.test(t)) return Array.from(t);
  return Array.from(zeichenZerleger.segment(t), (teil) => teil.segment);
}

// -------------------------------------------------------------------------
// Namen
// -------------------------------------------------------------------------
// Der Name eines Objekts, wie er auf dem Etikett steht: höchstens
// ETIKETT_NAME_MAX ganze Zeichen; ein längerer wird nach 19 Zeichen
// abgeschnitten und endet mit „…“ (ein Leerzeichen davor fällt weg). So
// wird kein Emoji mittendurch geschnitten, auch keine Flagge.
export function kurzName(name) {
  const zeichen = ganzeZeichen(name);
  if (zeichen.length <= ETIKETT_NAME_MAX) return String(name);
  return zeichen.slice(0, ETIKETT_NAME_MAX - 1).join("").trimEnd() + "…";
}

// -------------------------------------------------------------------------
// Zahlen auf Deutsch
// -------------------------------------------------------------------------
// Genau wie im Editor: dort „w.toLocaleString("de-DE", …)“. Das ist laut
// Sprachnorm von JavaScript dieselbe Rechnung wie „Intl.NumberFormat“ –
// hier wird das Format nur einmal angelegt statt bei jedem Etikett neu
// (schneller bei vielen Etiketten).
const meterFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
const ganzzahlFormat = new Intl.NumberFormat("de-DE");

// Eine Länge in Metern: „6,4 m“, „32,1 m“, „12 m“.
export const fMeter = (w) => meterFormat.format(w) + " m";

// Eine Fläche in m², auf ganze m² gerundet: „1.234 m²“, „28 m²“.
export const fQm = (w) => ganzzahlFormat.format(Math.round(w)) + " m²";
