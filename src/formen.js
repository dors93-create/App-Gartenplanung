// =========================================================================
// Grünriss – Formen verändern (drehen, Rechteck ziehen, entwirren)
// -------------------------------------------------------------------------
// Nur das Rechnen – ohne Karte und Oberfläche. Deshalb lässt sich dieser
// Baustein auch ohne Browser prüfen (tests/formen.test.mjs).
//
// Gerechnet wird in einem kleinen Meter-Netz rund um einen Bezugspunkt: nach
// Osten und nach Norden, in denselben Metern, in denen auch gemessen wird
// (siehe messen.js). In diesem Netz ist ein rechter Winkel ein rechter Winkel
// und ein Meter ein Meter. In Grad gilt beides nicht: Ein Längengrad ist bei
// uns nur gut 60 % so lang wie ein Breitengrad – eine in Grad gedrehte Form
// würde sich dabei verziehen.
//
// Punkte sind [Länge, Breite] in Grad (wie auf der Karte). Ein „Ring“ ist
// eine geschlossene Punktfolge (letzter Punkt = erster), eine „Linie“ eine
// offene.
// =========================================================================

import { meterJeGrad } from "./messen.js";

// So klein darf eine Seite eines Rechtecks beim Ziehen werden (Meter).
const KLEINSTE_SEITE = 0.1;

// So genau muss ein Viereck stimmen, damit es als Rechteck gilt (Meter).
// Gespeichert wird in Grad; dabei bleiben Abweichungen weit unter einem
// Millimeter. 2 cm lassen auch ein sehr großes Rechteck noch gelten.
const RECHTECK_SPIEL = 0.02;

// Das Meter-Netz um einen Bezugspunkt: rechnet Punkte in Meter um (x nach
// Osten, y nach Norden, vom Bezugspunkt aus) – und wieder zurück in Grad.
function meterNetz(bezug) {
  const [ost, nord] = meterJeGrad(bezug);
  return {
    zuMeter: (p) => [(p[0] - bezug[0]) * ost, (p[1] - bezug[1]) * nord],
    zuGrad: (m) => [bezug[0] + m[0] / ost, bezug[1] + m[1] / nord],
  };
}

// Kleine Helfer für Rechnungen mit Meter-Paaren [x, y].
const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1]; // „wie weit zeigt a in Richtung b“
const laenge = (a) => Math.hypot(a[0], a[1]);

// -------------------------------------------------------------------------
// Drehen
// -------------------------------------------------------------------------

// In welcher Richtung liegt „punkt“ von „mitte“ aus? Als Winkel im Bogenmaß:
// 0 = genau nach Osten, gegen den Uhrzeigersinn wachsend (Norden = π/2).
export function richtung(mitte, punkt) {
  const [x, y] = meterNetz(mitte).zuMeter(punkt);
  return Math.atan2(y, x);
}

// Dreht alle Punkte um „mitte“ – um „winkel“ (Bogenmaß, gegen den
// Uhrzeigersinn). Längen, Winkel und Fläche der Form bleiben dabei gleich.
// Rückgabe: die gedrehten Punkte (die übergebenen bleiben, wie sie sind).
export function drehe(punkte, mitte, winkel) {
  const netz = meterNetz(mitte);
  const c = Math.cos(winkel);
  const s = Math.sin(winkel);
  return punkte.map((p) => {
    const [x, y] = netz.zuMeter(p);
    return netz.zuGrad([x * c - y * s, x * s + y * c]);
  });
}

// -------------------------------------------------------------------------
// Rechtecke
// -------------------------------------------------------------------------

// Ein Rechteck aus zwei gegenüberliegenden Ecken (so wird es eingezeichnet:
// zwei Tipps). Es steht gerade auf dem Bildschirm: „kartenDrehung“ ist die
// Drehung der Karte in Grad (0 = Norden ist oben; so, wie die Karte sie
// angibt). Rückgabe: ein Ring mit vier Ecken.
export function rechteckAus(ecke, gegenEcke, kartenDrehung = 0) {
  const netz = meterNetz(ecke);
  const d = netz.zuMeter(gegenEcke);
  // Die Richtung „nach rechts“ auf dem Bildschirm – und senkrecht dazu „nach
  // oben“ –, ausgedrückt im Meter-Netz.
  const w = (kartenDrehung * Math.PI) / 180;
  const rechts = [Math.cos(w), -Math.sin(w)];
  const oben = [Math.sin(w), Math.cos(w)];
  const breite = mal(d, rechts);
  const hoehe = mal(d, oben);
  const ecken = [
    [0, 0],
    [breite * rechts[0], breite * rechts[1]],
    d,
    [hoehe * oben[0], hoehe * oben[1]],
  ].map(netz.zuGrad);
  // Die beiden angetippten Ecken bleiben aufs Haar, wo sie angetippt wurden.
  ecken[0] = [ecke[0], ecke[1]];
  ecken[2] = [gegenEcke[0], gegenEcke[1]];
  return [...ecken, [ecke[0], ecke[1]]];
}

// Ist dieser Ring ein Rechteck (vier Ecken, vier rechte Winkel)?
export function istRechteck(ring) {
  if (!Array.isArray(ring) || ring.length !== 5) return false;
  const netz = meterNetz(ring[0]);
  const [a, b, c, d] = ring.slice(0, 4).map(netz.zuMeter);
  // Parallelogramm: Die beiden Diagonalen (a–c und b–d) halbieren einander …
  const versatz = laenge([a[0] + c[0] - b[0] - d[0], a[1] + c[1] - b[1] - d[1]]);
  // … Rechteck: und sie sind gleich lang.
  const unterschied = Math.abs(laenge(minus(c, a)) - laenge(minus(d, b)));
  return (
    versatz <= RECHTECK_SPIEL &&
    unterschied <= RECHTECK_SPIEL &&
    laenge(minus(b, a)) > RECHTECK_SPIEL &&
    laenge(minus(d, a)) > RECHTECK_SPIEL
  );
}

// Eine Ecke eines Rechtecks wird gezogen: Die gegenüberliegende Ecke bleibt
// stehen, die Richtung der Seiten auch – es bleibt also ein Rechteck, nur
// Länge und Breite ändern sich.
//   ring   das Rechteck, wie es beim Anfassen war (Ring mit vier Ecken)
//   nr     welche Ecke gezogen wird (0 bis 3)
//   punkt  wo sie jetzt sein soll
// Rückgabe: das neue Rechteck (Ring). Zieht man die Ecke über die feste Ecke
// hinweg, klappt das Rechteck auf die andere Seite um.
export function zieheRechteckEcke(ring, nr, punkt) {
  const netz = meterNetz(ring[0]);
  const ecken = ring.slice(0, 4).map(netz.zuMeter);
  const fest = ecken[(nr + 2) % 4];
  // Die Richtung der einen Seite (von der festen Ecke zu ihrer Nachbarin) –
  // und die andere genau senkrecht dazu.
  const seite = minus(ecken[(nr + 1) % 4], fest);
  if (laenge(seite) === 0) return ring; // entartet: nichts zu machen
  const u = [seite[0] / laenge(seite), seite[1] / laenge(seite)];
  let v = [-u[1], u[0]];
  // … und zwar zu der Seite hin, auf der die zweite Nachbarin liegt.
  if (mal(minus(ecken[(nr + 3) % 4], fest), v) < 0) v = [u[1], -u[0]];

  // Wie weit ist die gezogene Ecke jetzt entlang der beiden Seiten von der
  // festen Ecke entfernt? Ganz zusammenschieben lässt sich das Rechteck nicht.
  const mindestens = (wert) =>
    Math.abs(wert) >= KLEINSTE_SEITE ? wert : wert < 0 ? -KLEINSTE_SEITE : KLEINSTE_SEITE;
  const d = minus(netz.zuMeter(punkt), fest);
  const a = mindestens(mal(d, u));
  const b = mindestens(mal(d, v));

  const neu = [];
  neu[(nr + 2) % 4] = fest;
  neu[(nr + 1) % 4] = [fest[0] + a * u[0], fest[1] + a * u[1]];
  neu[nr] = [fest[0] + a * u[0] + b * v[0], fest[1] + a * u[1] + b * v[1]];
  neu[(nr + 3) % 4] = [fest[0] + b * v[0], fest[1] + b * v[1]];
  const grad = neu.map(netz.zuGrad);
  // Die feste Ecke bleibt aufs Haar, wo sie war.
  grad[(nr + 2) % 4] = [ring[(nr + 2) % 4][0], ring[(nr + 2) % 4][1]];
  return [...grad, [grad[0][0], grad[0][1]]];
}

// -------------------------------------------------------------------------
// Entwirren
// -------------------------------------------------------------------------

// Kreuzen sich die Strecken a–b und c–d (echt, also in ihrem Inneren – ein
// bloßes Berühren zählt nicht)?
function kreuzenSich(a, b, c, d) {
  // Auf welcher Seite der Geraden p–q liegt r? (> 0 links, < 0 rechts)
  const seite = (p, q, r) =>
    (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const verschieden = (s, t) => (s > 0 && t < 0) || (s < 0 && t > 0);
  return (
    verschieden(seite(a, b, c), seite(a, b, d)) &&
    verschieden(seite(c, d, a), seite(c, d, b))
  );
}

// Wurden die Ecken einer Fläche „über Kreuz“ angetippt, kreuzen sich ihre
// Kanten. Diese Funktion bringt die Ecken in eine Reihenfolge, in der sich
// nichts mehr kreuzt – es bleiben dieselben Ecken, nur anders verbunden.
//
// Verfahren: Solange sich zwei Kanten kreuzen, wird das Stück der Reihenfolge
// zwischen ihnen umgedreht. Das löst genau diese Kreuzung auf und macht den
// Umriss jedes Mal kürzer – deshalb kommt das Verfahren sicher zum Ende.
//
// „ecken“ ist die Reihenfolge, wie sie angetippt wurde (offen, ohne
// Schlusspunkt). Rückgabe: die entwirrte Reihenfolge – oder genau die
// übergebene Liste, wenn sich nichts kreuzt (so lässt sich das erkennen).
// Die erste Ecke bleibt die erste.
export function entwirre(ecken) {
  const n = ecken.length;
  if (n < 4) return ecken; // ein Dreieck kann sich nicht kreuzen
  const netz = meterNetz(ecken[0]);
  const folge = ecken.map((p) => ({ grad: p, m: netz.zuMeter(p) }));

  let entwirrt = false;
  // (Die Obergrenze ist nur ein Sicherheitsnetz – schon bei wenigen
  // Durchgängen ist alles entwirrt.)
  for (let durchgang = 0; durchgang < 200; durchgang++) {
    let gefunden = false;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue; // Nachbarn (über den Schluss hinweg)
        const kreuzt = kreuzenSich(
          folge[i].m,
          folge[i + 1].m,
          folge[j].m,
          folge[(j + 1) % n].m,
        );
        if (!kreuzt) continue;
        // Das Stück zwischen den beiden Kanten umdrehen.
        for (let l = i + 1, r = j; l < r; l++, r--) {
          [folge[l], folge[r]] = [folge[r], folge[l]];
        }
        gefunden = true;
        entwirrt = true;
      }
    }
    if (!gefunden) break;
  }
  return entwirrt ? folge.map((e) => e.grad) : ecken;
}

// -------------------------------------------------------------------------
// Eine Fläche an ihrer ersten Ecke schließen
// -------------------------------------------------------------------------
// Beim freien Zeichnen schließt ein Tipp (fast) auf die erste Ecke die Fläche
// – auch einer ein Stück daneben (siehe ERSTE_ECKE_PX in editor.js: mit dem
// Finger bis 12 Bildpunkte, mit der Maus bis 9). Aber: Fehlt noch eine Ecke,
// die selbst nah an der ersten liegt, soll ein Tipp auf sie eine Ecke werden,
// kein Schluss – sonst entstünde still eine falsche Form. Was gemeint war,
// verraten die Lage des Tipps und die Form, die schon gezeichnet ist:
//
//   1. Auf dem Punkt selbst (bis ERSTE_ECKE_SICHER_PX daneben) schließt jeder
//      Tipp. So nah an der ersten Ecke lässt sich keine eigene Ecke setzen.
//   2. Ergäbe der Tipp als Ecke keinen Sinn, war ein Schluss gemeint: wenn
//      der Rand an ihm oder an der ersten Ecke (fast) umkehrte, wenn die
//      erste Ecke dann auf einer Geraden läge (also keine Ecke wäre) oder er
//      selbst auf der Schluss-Seite, oder wenn eine neue Seite eine andere
//      kreuzte (siehe alsEckeUnsinnig).
//   3. Eine Stufe in einer rechtwinkligen Form: Die Schluss-Seite (von der
//      letzten zur ersten Ecke) liefe schräg, der Tipp liegt aber auf einer
//      Linie durch die letzte Ecke, parallel zu den Seiten der Form – dort,
//      wo die Ecke einer Stufe läge. (Die erste Seite muss dafür selbst
//      parallel zu den Seiten laufen: Sonst ist die erste Ecke eher der Knick
//      einer schrägen Seite als die Ecke einer Stufe.) Beispiele: eine
//      L-Terrasse oder ein Haus mit Versatz, an der Stufe begonnen; ein L-
//      oder U-Weg; der vierte Punkt eines Wegs. Dann wird der Tipp eine Ecke.
//      Hat die Form aber auch schräge Ecken (eine Fase, einen Erker, einen
//      Giebel, eine leicht geknickte Seite) oder läuft ihre letzte Seite
//      schräg, könnte die schräge Schluss-Seite gewollt sein: Dann ist der
//      Tipp „unklar“ – die Leiste sagt, was hilft („Fläche fertig“ oder
//      hineinzoomen).
//   4. Das Ende eines schmalen Stücks: Entstünde beim Schließen an der ersten
//      Ecke eine spitze Zacke (oder an der letzten, und der Tipp liegt außen
//      deutlich neben der Schluss-Seite), fehlt wohl noch das Ende – etwa die
//      letzte Ecke eines Wegs, eine Wegbreite neben der ersten, oder die
//      vierte Ecke eines Trapez-Beets. Dann schließt nur ein Tipp bis zur
//      halben Breite an dieser Stelle – oder bis zur mittleren Breite der
//      ganzen Fläche, wenn die größer ist (bei einem fertigen Trapez mit
//      spitzer Ecke etwa).
//   5. Sonst ist die Fläche fertig: Jeder Tipp bis „hoechstens“ schließt sie.
//
// Gerechnet wird in Bildpunkten, so wie die Ecken gerade auf dem Bildschirm
// stehen (x nach rechts, y nach unten): Abstände und Winkel sind die, die man
// sieht – auch auf einer gedrehten Karte.
//
// Ganz eindeutig ist das nicht immer: Eine Fase direkt an der ersten Ecke
// sieht genauso aus wie eine Stufe, deren Ecke noch fehlt – ein Tipp dorthin,
// wo bei einer Stufe die Ecke läge, wird eine Ecke. „Rückgängig“ nimmt sie
// zurück, „Fläche fertig“ schließt die Fläche ohne sie.

// So nah an der ersten Ecke (Bildpunkte) schließt jeder Tipp.
export const ERSTE_ECKE_SICHER_PX = 4;

// Der Knick einer Ecke (Grad): 0 heißt, der Rand läuft gerade weiter, 90
// rechtwinklig um die Ecke, 180 kehrt er um.
export const KNICK_SPITZ_GRAD = 120; // darüber: eine spitze Zacke
const KNICK_UMKEHR_GRAD = 155; // darüber: Der Rand kehrt (fast) um.
const KNICK_GERADE_GRAD = 15; // darunter: Dort wäre keine richtige Ecke.

// Wann eine Form rechtwinklig ist – ihre Seiten liegen auf zwei
// Hauptrichtungen, ihre Ecken sind rechte Winkel (siehe hauptrichtungen):
const SEITE_ZAEHLT_PX = 12; // Nur Seiten ab dieser Länge zählen (kürzere sind zu ungenau getippt) …
const SEITEN_SUMME_PX = 40; // … und zusammen sind sie mindestens so lang.
const RICHTUNG_SUCHE_GRAD = 3; // Seiten, die bis auf so viel übereinstimmen, geben die Hauptrichtung.
const RICHTUNG_SPIEL_GRAD = 10; // So weit darf eine Seite von ihrer Hauptrichtung abweichen …
const RICHTUNG_SPIEL_PX = 3; // … oder (bei kurzen Seiten) so viele Bildpunkte an ihrem Ende.
const AUF_RICHTUNG_ANTEIL = 0.75; // So viel der Seitenlänge liegt auf den Hauptrichtungen.
const ECHTE_ECKE_GRAD = 20; // Knick ab hier: eine echte Ecke (darunter ein Punkt auf einer Seite).
const BIEGUNG_GRAD = 4; // Knick ab hier, aber unter ECHTE_ECKE_GRAD: eine leicht geknickte Seite.
const RECHTER_WINKEL_SPIEL_GRAD = 20; // Knick 90 ± so viel: ein rechter Winkel.
const RECHTE_ECKEN_ANTEIL = 0.5; // So viele der echten Ecken sind rechte Winkel.

// Eine Stufe (siehe stufeFehlt): So weit (Bildpunkte) liegt die erste Ecke
// mindestens neben der Linie durch die letzte – und auch entlang dieser
// Linie mindestens so weit von ihr weg (sonst liefe die Schluss-Seite nicht
// schräg). Und so nah liegt der Tipp an der Linie: bis STUFE_SPIEL_PX oder
// bis zur Hälfte des Abstands der ersten Ecke.
const STUFE_MIN_PX = 4.5;
const STUFE_SPIEL_PX = 4;
const STUFE_SPIEL_ANTEIL = 0.5;
// Eine Seite läuft parallel zu den Seiten der Form (auf einer der beiden
// Hauptrichtungen), wenn ihr Ende höchstens so weit (Bildpunkte) neben der
// Linie in dieser Richtung liegt.
const SEITE_PARALLEL_PX = 5.5;

// Eine Zacke an der letzten Ecke zählt nur, wenn der Tipp neben der
// Schluss-Seite liegt: von der letzten Ecke aus gesehen nicht hinter ihr und
// höchstens so weit über die erste Ecke hinaus (Anteil ihrer Länge) – und
// mindestens STUFE_MIN_PX von ihr weg, wie eine eigene Ecke.
const ZACKE_NEBEN_BIS = 1.05;

// Kleine Helfer für Punkte auf dem Bildschirm [x, y].
const kreuz = (a, b) => a[0] * b[1] - a[1] * b[0]; // Vorzeichen: auf welcher Seite von a liegt b?
const abstandZwischen = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Der Knick (Grad) an der Ecke q auf dem Weg p → q → r – oder null, wenn
// zwei der Punkte (fast) aufeinanderliegen. Punkte: [x, y] in Bildpunkten.
export function knickGrad(p, q, r) {
  const a = minus(q, p);
  const b = minus(r, q);
  const la = laenge(a);
  const lb = laenge(b);
  if (la < 0.5 || lb < 0.5) return null;
  const cos = Math.max(-1, Math.min(1, mal(a, b) / (la * lb)));
  return (Math.acos(cos) * 180) / Math.PI;
}

// Der Abstand des Punkts p von der Geraden durch a und b.
function geradenAbstand(p, a, b) {
  const v = minus(b, a);
  const l = laenge(v);
  return l < 1e-9 ? abstandZwischen(p, a) : Math.abs(kreuz(v, minus(p, a))) / l;
}

// Wo liegt p längs der Strecke a → b? 0 bei a, 1 bei b (darüber hinaus mehr).
function lageLaengs(p, a, b) {
  const v = minus(b, a);
  const l2 = mal(v, v);
  return l2 < 1e-9 ? 0 : mal(minus(p, a), v) / l2;
}

// Die doppelte Fläche eines Rings (mit Vorzeichen: Es verrät, in welcher
// Richtung er umläuft) und sein Umfang.
function flaecheUndUmfang(ring) {
  let doppelteFlaeche = 0;
  let umfang = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    doppelteFlaeche += a[0] * b[1] - b[0] * a[1];
    umfang += abstandZwischen(a, b);
  });
  return { doppelteFlaeche, umfang };
}

// Treffen sich die Strecken p1–p2 und p3–p4 – kreuzen sie sich, oder liegt
// ein Ende der einen auf der anderen?
function treffenSich(p1, p2, p3, p4) {
  const seite = (o, a, b) => kreuz(minus(a, o), minus(b, o));
  const dazwischen = (p, q, r) =>
    Math.min(p[0], r[0]) - 1e-9 <= q[0] && q[0] <= Math.max(p[0], r[0]) + 1e-9 &&
    Math.min(p[1], r[1]) - 1e-9 <= q[1] && q[1] <= Math.max(p[1], r[1]) + 1e-9;
  const d1 = seite(p3, p4, p1);
  const d2 = seite(p3, p4, p2);
  const d3 = seite(p1, p2, p3);
  const d4 = seite(p1, p2, p4);
  const e = 1e-6;
  const verschieden = (s, t) => (s > e && t < -e) || (s < -e && t > e);
  if (verschieden(d1, d2) && verschieden(d3, d4)) return true;
  return (
    (Math.abs(d1) <= e && dazwischen(p3, p1, p4)) ||
    (Math.abs(d2) <= e && dazwischen(p3, p2, p4)) ||
    (Math.abs(d3) <= e && dazwischen(p1, p3, p2)) ||
    (Math.abs(d4) <= e && dazwischen(p1, p4, p2))
  );
}

// Wie weit (Grad, 0 bis 45) weicht die Richtung v von der nächsten der zwei
// Hauptrichtungen ab? „winkel“: die eine Hauptrichtung (Grad).
function abweichungGrad(v, winkel) {
  const a = (Math.atan2(v[1], v[0]) * 180) / Math.PI - winkel;
  const m = ((a % 90) + 90) % 90;
  return Math.min(m, 90 - m);
}

// Die zwei Hauptrichtungen einer Form (senkrecht zueinander) und ob sie
// rechtwinklig ist. Die Hauptrichtung ist die, auf der (bis auf wenige Grad)
// die meiste Seitenlänge liegt – so verdreht eine einzelne schräge Seite sie
// nicht. Gezählt werden nur die getippten Seiten (ohne die Schluss-Seite) ab
// SEITE_ZAEHLT_PX Länge. Rückgabe:
//   winkel:            die eine Hauptrichtung (Grad; die andere steht senkrecht)
//   rechtwinklig:      Die Seiten liegen fast alle auf den Hauptrichtungen,
//                      und die echten Ecken sind meist rechte Winkel.
//   ganzRechtwinklig:  … und zwar alle, und keine Seite ist leicht geknickt.
export function hauptrichtungen(bild) {
  const seiten = [];
  for (let i = 0; i + 1 < bild.length; i++) {
    const v = minus(bild[i + 1], bild[i]);
    const l = laenge(v);
    if (l >= SEITE_ZAEHLT_PX) seiten.push({ v, l });
  }
  // Wie weit darf eine Seite abweichen? Bei einer kurzen Seite verschiebt
  // schon ein ungenau getippter Bildpunkt die Richtung um einige Grad.
  const spiel = (l, grad) => Math.max(grad, (Math.atan(RICHTUNG_SPIEL_PX / l) * 180) / Math.PI);
  // Mittlere Richtung (Grad, modulo 90) einer Gruppe von Seiten – gewichtet
  // nach ihrer Länge (gerechnet mit dem Vierfachen des Winkels, damit 0°,
  // 90°, 180° und 270° als dieselbe Richtung zählen).
  const mittel = (gruppe) => {
    let c = 0;
    let s = 0;
    for (const { v, l } of gruppe) {
      const w = 4 * Math.atan2(v[1], v[0]);
      c += l * Math.cos(w);
      s += l * Math.sin(w);
    }
    return (Math.atan2(s, c) * 180) / Math.PI / 4;
  };
  // Die Hauptrichtung: Jede Seite schlägt ihre eigene Richtung vor; es gilt
  // die, auf der die meiste Seitenlänge liegt.
  let winkel = 0;
  let beste = -1;
  for (const vorschlag of seiten) {
    const w = (Math.atan2(vorschlag.v[1], vorschlag.v[0]) * 180) / Math.PI;
    const gruppe = seiten.filter(({ v, l }) => abweichungGrad(v, w) <= spiel(l, RICHTUNG_SUCHE_GRAD));
    const summe = gruppe.reduce((t, { l }) => t + l, 0);
    if (summe > beste) {
      beste = summe;
      winkel = mittel(gruppe);
    }
  }
  // Liegen die Seiten darauf?
  let gesamt = 0;
  let darauf = 0;
  for (const { v, l } of seiten) {
    gesamt += l;
    if (abweichungGrad(v, winkel) <= spiel(l, RICHTUNG_SPIEL_GRAD)) darauf += l;
  }
  let rechtwinklig = gesamt >= SEITEN_SUMME_PX && darauf >= AUF_RICHTUNG_ANTEIL * gesamt;
  // Und die Ecken dazwischen?
  let echte = 0;
  let rechte = 0;
  let biegungen = 0;
  for (let i = 1; i + 1 < bild.length; i++) {
    const k = knickGrad(bild[i - 1], bild[i], bild[i + 1]);
    if (k === null) continue;
    if (k < ECHTE_ECKE_GRAD) {
      if (k > BIEGUNG_GRAD) biegungen++;
      continue;
    }
    echte++;
    if (Math.abs(k - 90) <= RECHTER_WINKEL_SPIEL_GRAD) rechte++;
  }
  if (echte > 0 && rechte < RECHTE_ECKEN_ANTEIL * echte) rechtwinklig = false;
  return { winkel, rechtwinklig, ganzRechtwinklig: rechtwinklig && rechte === echte && biegungen === 0 };
}

// Ergäbe der Tipp als nächste Ecke keinen Sinn? (Siehe oben, 2.)
export function alsEckeUnsinnig(bild, tipp) {
  const n = bild.length;
  const A = bild[0];
  const E = bild[n - 1];
  const knickT = knickGrad(E, tipp, A);
  const knickA = knickGrad(tipp, A, bild[1]);
  if (knickT === null || knickA === null) return true; // liegt (fast) auf E oder A
  if (knickT > KNICK_UMKEHR_GRAD || knickA > KNICK_UMKEHR_GRAD) return true;
  if (knickT < KNICK_GERADE_GRAD || knickA < KNICK_GERADE_GRAD) return true;
  // Die neuen Seiten E → Tipp und Tipp → A dürfen keine andere treffen.
  for (let i = 0; i < n - 2; i++) if (treffenSich(E, tipp, bild[i], bild[i + 1])) return true;
  for (let i = 1; i < n - 1; i++) if (treffenSich(tipp, A, bild[i], bild[i + 1])) return true;
  return false;
}

// Läuft die Seite von p nach q parallel zu den Seiten der Form (siehe
// SEITE_PARALLEL_PX)? „winkel“: die eine Hauptrichtung (Grad).
function seiteParallel(p, q, winkel) {
  const v = minus(q, p);
  return laenge(v) * Math.sin((abweichungGrad(v, winkel) * Math.PI) / 180) <= SEITE_PARALLEL_PX;
}

// Liegt der Tipp dort, wo bei einer rechtwinkligen Form die Ecke einer Stufe
// fehlt? (Siehe oben, 3.) Für beide Hauptrichtungen: die Linie durch die
// letzte Ecke E in dieser Richtung. Die erste Ecke A liegt deutlich neben ihr
// und ein Stück entlang (die Schluss-Seite liefe schräg), der Tipp dagegen
// (fast) auf ihr, von E aus in Richtung A.
function stufeFehlt(bild, tipp, winkel) {
  const A = bild[0];
  const E = bild[bild.length - 1];
  for (const grad of [winkel, winkel + 90]) {
    const u = [Math.cos((grad * Math.PI) / 180), Math.sin((grad * Math.PI) / 180)];
    const aDaneben = Math.abs(kreuz(u, minus(A, E)));
    const aEntlang = mal(u, minus(A, E));
    const tDaneben = Math.abs(kreuz(u, minus(tipp, E)));
    const tEntlang = mal(u, minus(tipp, E));
    if (aDaneben < STUFE_MIN_PX || Math.abs(aEntlang) < STUFE_MIN_PX) continue;
    if (tDaneben > Math.max(STUFE_SPIEL_PX, STUFE_SPIEL_ANTEIL * aDaneben)) continue;
    if (Math.sign(aEntlang) * tEntlang <= 0) continue;
    return true;
  }
  return false;
}

// Was ein Tipp nah an der ersten Ecke einer Fläche tut (ab drei Ecken):
//   "schliessen": Er schließt die Fläche.
//   "ecke":       Er wird eine weitere Ecke (liegt er aber höchstens
//                 GLEICHE_STELLE_PX neben der ersten Ecke, sagt der Editor
//                 stattdessen, was hilft).
//   "unklar":     Weder noch – die Leiste sagt, was hilft.
// „bild“: die Ecken, wie sie angetippt wurden, als Punkte [x, y] auf dem
// Bildschirm (die erste zuerst); „ring“: dieselben Ecken in der Reihenfolge,
// in der die Fläche entstünde (über Kreuz Angetipptes entwirrt, siehe
// entwirre) – nur für die mittlere Breite; „tipp“: [x, y]; „hoechstens“:
// weiter weg schließt nie ein Tipp.
export function ersteEckeTipp(bild, ring, tipp, hoechstens) {
  const n = bild.length;
  const A = bild[0];
  const abstand = abstandZwischen(tipp, A);
  if (n < 3 || abstand > hoechstens + 0.01) return "ecke";
  const B = bild[1];
  const D = bild[n - 2];
  const E = bild[n - 1];

  // Wie weit schließt ein Tipp höchstens? (Siehe oben, 4.: bei einer spitzen
  // Zacke weniger.)
  const { doppelteFlaeche, umfang } = flaecheUndUmfang(ring);
  const mittlereBreite = umfang > 0 ? Math.abs(doppelteFlaeche) / umfang : 0;
  const umlauf = flaecheUndUmfang(bild).doppelteFlaeche;
  let radius = hoechstens;
  const knickA = knickGrad(E, A, B);
  if (knickA !== null && knickA > KNICK_SPITZ_GRAD) {
    radius = Math.min(radius, Math.max(geradenAbstand(E, A, B) / 2, mittlereBreite));
  }
  const knickE = knickGrad(D, E, A);
  if (knickE !== null && knickE > KNICK_SPITZ_GRAD) {
    const lage = lageLaengs(tipp, E, A);
    const aussen = umlauf * kreuz(minus(A, E), minus(tipp, E)) < 0;
    const deutlich = geradenAbstand(tipp, E, A) >= STUFE_MIN_PX;
    if (lage > 0.05 && lage < ZACKE_NEBEN_BIS && aussen && deutlich) {
      radius = Math.min(radius, Math.max(geradenAbstand(A, D, E) / 2, mittlereBreite));
    }
  }

  // 1. Auf dem Punkt selbst.
  if (abstand <= Math.min(ERSTE_ECKE_SICHER_PX, radius) + 0.01) return "schliessen";
  // 2. Als Ecke unsinnig.
  if (alsEckeUnsinnig(bild, tipp)) return "schliessen";
  // 3. Die fehlende Ecke einer Stufe.
  const richtungen = hauptrichtungen(bild);
  const { winkel } = richtungen;
  if (richtungen.rechtwinklig && seiteParallel(A, B, winkel) && stufeFehlt(bild, tipp, winkel)) {
    return richtungen.ganzRechtwinklig && seiteParallel(D, E, winkel) ? "ecke" : "unklar";
  }
  // 4. und 5. (Die Spur Spielraum: „bis 12 Bildpunkte“ soll auch genau 12
  // einschließen – die Karte rechnet die Ecken nicht ganz genau auf den
  // Bildschirm zurück.)
  return abstand <= radius + 0.01 ? "schliessen" : "ecke";
}

// Schließt jeder Tipp bis „radius“ neben der ersten Ecke die Fläche? (Dann
// zeichnet der Editor die erste Ecke größer – siehe ERSTE_ECKE_PUNKT_PX.)
// Geprüft wird ringsum in kleinen Schritten: auf drei Kreisen um die Ecke,
// je 16 Richtungen (so fällt auch ein schmaler Streifen auf, in dem ein Tipp
// eine Stufen-Ecke wäre).
export function schliesstRundum(bild, ring, radius, hoechstens) {
  const A = bild[0];
  const kreise = [ERSTE_ECKE_SICHER_PX + 0.5, (ERSTE_ECKE_SICHER_PX + radius) / 2, radius];
  for (const r of kreise) {
    for (let i = 0; i < 16; i++) {
      const w = (i * Math.PI) / 8;
      const tipp = [A[0] + r * Math.cos(w), A[1] + r * Math.sin(w)];
      if (ersteEckeTipp(bild, ring, tipp, hoechstens) !== "schliessen") return false;
    }
  }
  return true;
}
