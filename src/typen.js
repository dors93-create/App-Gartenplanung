// =========================================================================
// Grünriss – Objekt-Typen und Gruppen der Flächenbilanz
// -------------------------------------------------------------------------
// Was sich im Garten einzeichnen lässt (Haus, Terrasse, Rasen, Baum …) – und
// zu welcher Gruppe der Flächenbilanz jeder Typ zählt.
//
// Diese Datei kennt weder Karte noch Oberfläche – nur Daten. Der Editor
// (editor.js) und die Flächenbilanz (bilanz.js) lesen beide von hier, damit
// es für Typen, Stapelfolge und Gruppen genau EINE Stelle gibt.
// =========================================================================

// -------------------------------------------------------------------------
// Objekt-Typen: Name, Art (Fläche, Kreis oder Linie), Rang, Gruppe und Farben.
//
// Der „rang“ legt die Stapelfolge auf der Karte fest: kleine Werte liegen
// unten, große oben (Rasen ganz unten, Bäume ganz oben). So verdeckt ein
// später angelegter Rasen weder Beete noch Terrassen oder Bäume.
//
// Die „gruppe“ sagt, wozu die Fläche in der Flächenbilanz zählt (siehe
// GRUPPEN weiter unten). Bäume sind Kreise: Sie werden dort nur gezählt,
// nicht als Fläche gerechnet – die eigenen und die Nachbarbäume getrennt
// (siehe baeumeText in bilanz.js).
//
// Zaun und Hecke sind Linien: eine offene Folge von Punkten. Ein Zaun ist auf
// der Karte ein dünner Strich: „breite“ ist seine Strichstärke (in
// Bildpunkten). Er hat keine Fläche und gehört zu keiner Gruppe der
// Flächenbilanz – dort steht nur seine Länge. Eine Hecke ist so breit zu
// sehen, wie sie wirklich ist – in Metern, siehe heckenBreite weiter unten –,
// und mit diesem Band zählt sie in der Flächenbilanz als „Grün“ (siehe
// heckenBand in bilanz.js); ihre Länge steht dort auch.
//
// Garage und Überdachung kommen meist aus dem Kataster („Automatisch
// erfassen“, siehe bestand.js). Sie stehen darum nicht in der Reihe der Typen
// zum Zeichnen („inReihe: false“) – die Reihe ist am Handy ohnehin lang.
// Wählbar sind sie trotzdem: beim Bearbeiten in der Zeile „Typ“, etwa wenn
// man ein Gebäude von Hand gezeichnet hat.
//
// Der Nachbarbaum ist ein Baum, der beim Nachbarn steht – seine Krone ragt
// in den Garten. Er ist ein Kreis wie der Baum, aber heller gefüllt und mit
// gestricheltem Rand („gestrichelt: true“, siehe editor.js), damit man ihn
// auf den ersten Blick von den eigenen Bäumen unterscheidet. Meist kommt er
// als Vorschlag aus dem Höhenmodell (siehe vorschlaege.js); auch er steht
// darum nicht in der Reihe zum Zeichnen. Aus einem Baum wird er in der Zeile
// „Typ“ (und umgekehrt). In der Stapelfolge liegt seine Füllung zwischen
// den Gebäuden und den eigenen Bäumen („rang: 4.5“): Ragt seine Krone über
// die eines eigenen Baums, liegt der eigene Baum oben. Sein gestrichelter
// Rand ist eine eigene Ebene der Karte und liegt obenauf – so sieht man
// auch, wo seine Krone über einen eigenen Baum reicht.
// -------------------------------------------------------------------------
export const TYPEN = {
  haus: { name: "Haus", art: "flaeche", rang: 4, gruppe: "bebaut", farbe: "#9aa0a6", rand: "#6b7280" },
  gartenhaus: { name: "Gartenhaus", art: "flaeche", rang: 4, gruppe: "bebaut", farbe: "#b08968", rand: "#8a6a4f" },
  gewaechshaus: { name: "Gewächshaus", art: "flaeche", rang: 4, gruppe: "bebaut", farbe: "#a9d6cf", rand: "#79b3aa" },
  carport: { name: "Carport", art: "flaeche", rang: 4, gruppe: "bebaut", farbe: "#aab2bd", rand: "#828c99" },
  garage: { name: "Garage", art: "flaeche", rang: 4, gruppe: "bebaut", farbe: "#7f8ea3", rand: "#5b6878", inReihe: false },
  ueberdachung: { name: "Überdachung", art: "flaeche", rang: 4, gruppe: "bebaut", farbe: "#c8c3ba", rand: "#9c958a", inReihe: false },
  stellplatz: { name: "Stellplatz", art: "flaeche", rang: 2, gruppe: "befestigt", farbe: "#bfc3c7", rand: "#9298a0" },
  terrasse: { name: "Terrasse", art: "flaeche", rang: 2, gruppe: "befestigt", farbe: "#caa472", rand: "#a07d4e" },
  weg: { name: "Weg", art: "flaeche", rang: 2, gruppe: "befestigt", farbe: "#cdbb98", rand: "#a3916f" },
  pool: { name: "Pool", art: "flaeche", rang: 3, gruppe: "wasser", farbe: "#5bb0d8", rand: "#2f8fbf" },
  beet: { name: "Beet", art: "flaeche", rang: 1, gruppe: "gruen", farbe: "#caa6d6", rand: "#9a6fb0" },
  rasen: { name: "Rasen", art: "flaeche", rang: 0, gruppe: "gruen", farbe: "#8cc06a", rand: "#5fa03f" },
  baum: { name: "Baum", art: "kreis", rang: 5, gruppe: "gruen", farbe: "#3f9b46", rand: "#2f7a34" },
  nachbarbaum: { name: "Nachbarbaum", art: "kreis", rang: 4.5, gruppe: "gruen", farbe: "#b5ddb0", rand: "#2f7a34", gestrichelt: true, inReihe: false },
  hecke: { name: "Hecke", art: "linie", rang: 6, gruppe: "gruen", farbe: "#2e6b35", rand: "#1f4d25" },
  zaun: { name: "Zaun", art: "linie", rang: 6, gruppe: null, farbe: "#7a5a3c", rand: "#5b422b", breite: 3 },
};

// Kennen wir diesen Typ? (Aus einer fremden Datei kann auch ein unbekannter
// kommen.) Gefragt wird nur nach den Typen oben in der Liste – ein Kürzel wie
// „constructor“ ist zwar jedem JavaScript-Objekt bekannt, aber kein Typ.
export const istBekannterTyp = (typ) => Object.prototype.hasOwnProperty.call(TYPEN, typ);
const istBekannt = (o) => istBekannterTyp(o.typ);

// Der Name eines Typs, z. B. „Terrasse“. Ein unbekannter Typ heißt so, wie
// er in der Datei steht.
export const typNameVon = (typ) => (istBekannterTyp(typ) ? TYPEN[typ].name : String(typ));

// Rang eines Objekts (unbekannte Typen landen in der Mitte).
export const rangVon = (o) => (istBekannt(o) ? TYPEN[o.typ].rang : 2);

// -------------------------------------------------------------------------
// Die Breite einer Hecke (in Metern)
// -------------------------------------------------------------------------
// Eine Hecke ist im Editor und auf dem Blatt „Plan ansehen“ so breit zu
// sehen, wie sie wirklich ist. Ihre Breite steht am Objekt („breite“): aus
// dem Höhenmodell oder am Griff neben ihr eingestellt (siehe editor.js).
// Ohne Angabe – so bei jeder Hecke von früher – gilt dieser eine Wert:
export const HECKE_BREITE_M = 0.8;

// Ist dieses Objekt eine Hecke? (Aus einer von Hand bearbeiteten Datei
// könnte auch eine Fläche mit diesem Typ kommen – die hat keine Breite.)
export const istHecke = (o) => !!o && o.typ === "hecke" && o.art === "linie";

// Wie breit ist diese Hecke? Alles andere hat keine Breite (0) – auch ein
// Zaun, der früher eine Hecke war: Er trägt ihre Breite noch (stellt man ihn
// zurück, ist die Hecke wieder so breit wie vorher), aber sie zählt nicht.
export function heckenBreite(o) {
  if (!istHecke(o)) return 0;
  return Number.isFinite(o.breite) && o.breite > 0 ? o.breite : HECKE_BREITE_M;
}

// -------------------------------------------------------------------------
// Gruppen der Flächenbilanz – in genau dieser Reihenfolge erscheinen sie.
// „Noch offen“ ist kein Objekt-Typ: Es ist der Teil des Grundstücks, auf dem
// (noch) nichts eingezeichnet ist.
// -------------------------------------------------------------------------
export const GRUPPEN = [
  { id: "bebaut", name: "Bebaut" },
  { id: "befestigt", name: "Befestigt" },
  { id: "wasser", name: "Wasser" },
  { id: "gruen", name: "Grün" },
  { id: "offen", name: "Noch offen" },
];

// Gruppe eines Objekts (unbekannte Typen zählen als „Befestigt“ – passend zu
// ihrem Rang in der Mitte). Dasselbe gilt für einen Typ ohne Gruppe (den
// Zaun), falls er doch einmal als Fläche vorkommt – etwa aus einer von Hand
// bearbeiteten Datei: Auch dann geht die Flächenbilanz auf.
export const gruppeVon = (o) => (istBekannt(o) && TYPEN[o.typ].gruppe) || "befestigt";
