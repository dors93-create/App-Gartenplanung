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
// – auch einer ein Stück daneben (siehe ERSTE_ECKE_PX in editor.js). Aber:
// Fehlt noch eine Ecke, die selbst ganz nah an der ersten liegt, soll ein
// Tipp auf sie eine Ecke werden, kein Schluss – sonst entstünde still eine
// falsche Form. Ob noch eine Ecke fehlt, verraten die Winkel, die das
// Schließen jetzt ergäbe:
//   - Liefe der Rand an der ersten oder an der letzten Ecke fast gerade
//     weiter (siehe KNICK_GERADE_GRAD), wäre sie gar keine richtige Ecke.
//     Beispiel: eine L-Terrasse, an ihrem Absatz begonnen – ohne die
//     fehlende Ecke ginge der Absatz verloren. Dann schließt ein Tipp neben
//     der ersten Ecke nicht.
//   - Entstünde an der ersten Ecke eine spitze Zacke (siehe
//     KNICK_SPITZ_GRAD), ist die Fläche wohl schmal, und ihr Ende fehlt noch
//     – etwa bei einem Weg: Seine letzte Ecke liegt eine Wegbreite neben der
//     ersten. Dann schließt nur ein Tipp bis zur halben Breite der Fläche
//     (die kürzeste Seite oder die mittlere Breite, je nachdem, was größer
//     ist). Bei einer Fläche mit langen Seiten, etwa einem spitzen Dreieck,
//     ist das ohnehin mehr als genug.
//   - Sonst bekommt jede Ecke einen ordentlichen Winkel: Die Fläche ist
//     fertig, ein Tipp bis „hoechstens“ daneben schließt sie – auch bei
//     einem kleinen Beet.
// Der Knick einer Ecke (Grad): 0 heißt, der Rand läuft gerade weiter, 90
// rechtwinklig um die Ecke, 180 kehrt er um. „Fast gerade“ ist eine Ecke mit
// weniger als KNICK_GERADE_GRAD Knick – und weniger als halb so viel wie
// jede andere Ecke (eine runde Form aus vielen Ecken knickt überall nur
// wenig; dort heißt das nichts). Eine spitze Zacke hat mehr als
// KNICK_SPITZ_GRAD.
export const KNICK_GERADE_GRAD = 40;
export const KNICK_SPITZ_GRAD = 120;

// Der Knick (Grad) an der Ecke q auf dem Weg p → q → r – oder null, wenn
// zwei der Punkte (fast) aufeinanderliegen. Punkte: [x, y] in Bildpunkten.
export function knickGrad(p, q, r) {
  const a = minus(q, p);
  const b = minus(r, q);
  const la = Math.hypot(a[0], a[1]);
  const lb = Math.hypot(b[0], b[1]);
  if (la < 0.5 || lb < 0.5) return null;
  const cos = Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb)));
  return (Math.acos(cos) * 180) / Math.PI;
}

// Wie weit (Bildpunkte) ein Tipp neben der ersten Ecke liegen darf, damit er
// die Fläche schließt. „bild“: die Ecken, wie sie angetippt wurden, als
// Punkte [x, y] auf dem Bildschirm (mindestens drei, die erste zuerst);
// „ring“: dieselben Ecken in der Reihenfolge, in der die Fläche entstünde
// (über Kreuz Angetipptes entwirrt, siehe entwirre); „hoechstens“: mehr
// zählt nie. Rückgabe 0: Nur „Fläche fertig“ schließt.
export function schliessRadius(bild, ring, hoechstens) {
  const n = bild.length;
  if (n < 3) return 0;
  // Die Knicke, die das Schließen an der ersten und an der letzten Ecke
  // ergäbe – und der kleinste Knick der Ecken dazwischen.
  const ersteKnick = knickGrad(bild[n - 1], bild[0], bild[1]);
  const letzteKnick = knickGrad(bild[n - 2], bild[n - 1], bild[0]);
  let sonstKnick = Infinity;
  for (let i = 1; i < n - 1; i++) {
    const k = knickGrad(bild[i - 1], bild[i], bild[i + 1]);
    if (k !== null) sonstKnick = Math.min(sonstKnick, k);
  }
  const fastGerade = (k) =>
    k !== null && sonstKnick !== Infinity && k < Math.min(KNICK_GERADE_GRAD, sonstKnick / 2);
  if (fastGerade(ersteKnick) || fastGerade(letzteKnick)) return 0;
  if (ersteKnick === null || ersteKnick <= KNICK_SPITZ_GRAD) return hoechstens;
  // Eine spitze Zacke: höchstens die halbe Breite der Fläche. Die kürzeste
  // Seite (so wie getippt) …
  let kuerzeste = Infinity;
  for (let i = 1; i < n; i++) {
    kuerzeste = Math.min(kuerzeste, Math.hypot(bild[i][0] - bild[i - 1][0], bild[i][1] - bild[i - 1][1]));
  }
  // … und die mittlere Breite: doppelte Fläche durch Umfang. Für einen
  // langen, schmalen Streifen ist das fast genau seine Breite.
  let doppelteFlaeche = 0;
  let umfang = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    doppelteFlaeche += a[0] * b[1] - b[0] * a[1];
    umfang += Math.hypot(b[0] - a[0], b[1] - a[1]);
  });
  const breite = umfang > 0 ? Math.abs(doppelteFlaeche) / umfang : 0;
  return Math.min(hoechstens, Math.max(kuerzeste, breite) / 2);
}
