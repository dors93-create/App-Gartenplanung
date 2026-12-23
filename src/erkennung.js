// =========================================================================
// Grünriss – Bäume, Hecken und Gartenhäuser aus dem Höhenmodell (Schritt 2)
// -------------------------------------------------------------------------
// Das Land NRW misst für jeden halben Meter, wie hoch etwas über dem Boden
// steht (nDOM, Raster 0,5 m, Sommerflug – Bäume also mit Laub). hoehen.js
// holt diese Höhen als „Höhengitter“. Aus diesem Gitter findet dieser
// Baustein, was im Garten steht:
//
//   - Bäume:        Mittelpunkt, Kronenradius, Höhe
//   - Hecken:       an der Grundstücksgrenze – Mittellinie, Höhe, Breite
//   - Gartenhäuser: die NICHT im Kataster stehen – Rechteck, Höhe
//
// Jeder Fund trägt eine Sicherheit (0 … 1, zum Sortieren – keine gemessene
// Trefferquote) und Merkmale: feste Kennwörter wie „an-grenze“ (der Baum
// steht an der Grenze) oder „flach“ (oben flach – vielleicht ein Dach).
// Worte für die Nutzerin macht dieser Baustein keine. Alle Texte stehen an
// einer Stelle, in vorschlaege.js; dort werden aus den Funden auch die
// Vorschläge für die Karte (in Länge und Breite). Nichts davon zählt, bevor
// die Nutzerin es bestätigt („Stimmt / Ändern / Gibt es nicht“).
//
// Nur das Rechnen: ohne Karte, ohne Oberfläche, ohne Netz. Darum lässt er
// sich ohne Browser prüfen (tests/erkennung.test.mjs). Gerechnet wird in
// UTM-Metern (EPSG:25832) wie im Kataster.
//
// Grundlage ist der Probe-Code der Recherche „Ist-Zustand automatisch
// erfassen“ (analyse.js). Verbessert gegenüber der Probe:
//   - Kronenspitzen auf den Stufen des Höhenbilds: Eine Stufe (z. B.
//     „10 bis 10,5 m“) ist eine flache Kuppe; ihre Mitte wird die Spitze –
//     nicht mehr zufällig ihre erste Zelle.
//   - Zwei Spitzen derselben Krone (Buckel) werden über ihre Sattelhöhe zu
//     einem Baum verschmolzen; zwei Bäume mit sich berührenden Kronen
//     bleiben getrennt (der Sattel zwischen ihnen liegt tief).
//   - Zwei Bäume, deren Kronen zu einer verwachsen sind, werden wieder
//     getrennt, wenn ihre Spitzen weit auseinander stehen und dazwischen
//     eine deutliche Senke liegt (nachgeschärft an einem echten Garten mit
//     bekanntem Bestand, gegengeprüft an einem Coesfelder Wohnblock). Der
//     abgetrennte Baum kommt nie in Runde 1 – ob es wirklich zwei sind,
//     lässt sich aus den Höhen nicht verlässlich sagen.
//   - Hecken werden nicht mehr als „längliche Flecken“ gesucht (das ergab
//     Fehlfunde an Hauskanten), sondern in Querschnitten entlang jeder
//     Grundstücksseite: Wo ein schmaler Wall von 1 bis 6 m Höhe auf beiden
//     Seiten wieder auf den Boden fällt, steht vermutlich eine Hecke. Von
//     dort wird sie weiterverfolgt, auch wo sie niedriger ist (ab 0,6 m)
//     oder kurz fehlt (gut 1 m) – eine niedrige Hecke wurde sonst nur
//     stückweise gefunden. Sie endet aber an etwas anderem: an etwas viel
//     Höherem (Konifere, Großstrauch, Baum) und an einem Auto. Ein Auto allein
//     sieht aus wie ein kurzes Stück geschnittener Hecke; es wird höchstens
//     ein kurzer Vorschlag zum Prüfen, nie in Runde 1.
//   - Gartenhäuser: neben „rechteckig“ zählt, ob das Dach eine Ebene ist
//     (ein Strauch ist eine Kuppel); an ein Gebäude angebaute Funde tragen
//     das Merkmal „anbau“ (Anbau oder Überdachung?).
//   - Nachbarbäume, deren Krone hereinragt, tragen das Merkmal „nachbar“.
//   - Rückfall auf die 10 groben Klassen des Standardbilds: Die Höhen sind
//     dann Spannen („5 bis 10 m“).
// =========================================================================

// -------------------------------------------------------------------------
// Einstellungen – alle Schwellen an einer Stelle. Die Werte sind an zwei
// Wohnblöcken (Coesfeld, Münster-Roxel) per Sichtprüfung eingestellt, nicht
// an Gärten mit bekanntem Bestand gemessen. Nachgeschärft (Kronen trennen,
// Hecken weiterverfolgen, Nachbarbäume) an einem echten Garten mit
// bekanntem Bestand („Probegarten“) und gegengeprüft an allen Gärten des
// Coesfelder Blocks.
// -------------------------------------------------------------------------
export const STANDARD = {
  // --- Bäume ---
  baumMinHoehe: 3, // m – eine Spitze darunter ist eher ein Strauch
  baumKroneAnteil: 0.4, // die Krone reicht hinab bis 40 % der Spitzenhöhe …
  baumKroneMin: 1.5, // … aber nie tiefer als 1,5 m über dem Boden
  baumAnstieg: 0.3, // m – beim Abgrenzen darf es nur so viel wieder bergauf gehen
  baumVerschmelzen: 0.8, // Sattel ≥ 80 % der niedrigeren Spitze → eine Krone
  baumMinFlaeche: 2.5, // m² – kleinere „Kronen“ sind meist Sträucher
  baumAbstandHaus: 1.0, // m – Saum um Gebäude (Dachüberstand, weiche Kante)
  // m² Krone im Grundstück, damit ein Nachbarbaum zählt (und vorgeschlagen
  // wird, siehe vorschlaege.js). Bewusst klein: Im Probegarten ragten echte
  // Nachbarbäume mit nur 1 bis 3 m² Krone herein, und jeder davon sollte
  // eingezeichnet werden. Kleiner geht es kaum – 1 m² sind 4 Zellen des
  // Höhenmodells.
  nachbarMinFlaeche: 1,
  // --- Zwei Bäume in einer Krone trennen (siehe findeBaeume, Schritt 3b) ---
  // Zwei Spitzen in einer Krone werden zwei Bäume, wenn ALLES zutrifft:
  trennAbstand: 2.5, // m – sie stehen mindestens so weit auseinander …
  // … und weit, gemessen an der Größe der gemeinsamen Krone: mindestens
  // 0,65 × ihr Radius. Zwei Bäume mit verwachsenen Kronen haben ihre Spitzen
  // weit auseinander (im Probegarten gut 0,75 × der Radius); die Buckel EINER
  // großen Krone liegen näher an ihrer Mitte (in Coesfeld höchstens 0,55 ×
  // der Radius, wo die Senke dazwischen sonst gereicht hätte).
  trennAnteil: 0.65,
  trennMinHoehe: 5, // m – beide Spitzen mindestens so hoch (kleine Kronen sind oft nur buckelig)
  // m – der tiefste Punkt auf der geraden Verbindung liegt mindestens so
  // tief unter der niedrigeren Spitze. Gemessen an den rohen Höhen (die
  // Glättung füllt eine schmale Senke auf). 0,5 m sind zwischen 10 und 15 m
  // eine Stufe des Höhenbilds, darunter zwei. Im Probegarten lagen gut
  // 0,6 m zwischen zwei Bäumen, in Coesfeld bei Buckeln weit draußen in
  // einer Krone höchstens 0,3 m.
  trennSenke: 0.5,
  // --- Hecken ---
  heckeMinHoehe: 1.0, // m
  heckeMaxHoehe: 6.5, // m – höher ist eher eine Baumreihe
  heckeMaxBreite: 3.5, // m
  heckeMinLaenge: 3, // m
  heckeAussen: 2.0, // m – so weit wird jenseits der Grenze gesucht …
  heckeInnen: 5.0, // m – … und so weit ins Grundstück hinein
  heckeAbstandHaus: 0.75, // m – direkt an Gebäuden keine Hecke (Hauskante)
  // --- Hecken weiterverfolgen (siehe verfolgeHecken) ---
  // Eine Hecke beginnt wie bisher dort, wo sie mindestens heckeMinLaenge
  // lang ab heckeMinHoehe hoch ist. Von dort wird sie entlang der Grenze
  // weiterverfolgt, auch wo sie niedriger ist: Eine junge oder frisch
  // geschnittene Hecke ist im Höhenmodell oft nur gut 1 m hoch, stellenweise
  // niedriger – im Probegarten wurde so nur ein Viertel einer Hecke
  // gefunden.
  heckeFolgeHoehe: 0.6, // m – so niedrig darf sie beim Weiterverfolgen sein …
  heckeFolgeBreite: 2.0, // m – … solange sie dort schmal bleibt (keine Fläche, kein Beet)
  // m – so lange Lücken (nichts ab heckeFolgeHoehe) werden überbrückt –
  // gemessen im Höhenmodell. Dort ist eine echte Lücke in einer niedrigen
  // Hecke wegen der weichen Kanten rund doppelt so lang: Bis 2 m im
  // Höhenmodell sind gut 1 m in Wirklichkeit. (So weit verbindet findeHecken
  // auch zwei Stücke einer Hecke – wie bisher.)
  heckeLuecke: 2.0,
  // Etwas Höheres in der Flucht gehört nicht zur Hecke: Ein Wall, der mehr
  // als heckeHoeherPlus UND mehr als das heckeHoeherFaktor-Fache höher ist
  // als die Hecke (der Median ihrer deutlichen Stücke), beendet sie – dort
  // steht ein Großstrauch, eine Konifere oder ein Baum. Ebenso werden zwei
  // Stücke nur dann eine Hecke, wenn keins so viel höher ist als das andere.
  // (Im Probegarten hing sonst ein gut 6 m hoher Block hinter einer Lücke an
  // einer 2 m hohen Hecke – sie wurde fast doppelt so lang und kam in
  // Runde 1. In Coesfeld endet die Hecke so an der Krone des Grenzbaums.)
  heckeHoeherPlus: 1.0, // m
  heckeHoeherFaktor: 1.5,
  // Ein Auto (oder ein Anhänger) sieht im Höhenmodell aus wie ein kurzes
  // Stück einer geschnittenen Hecke. Ein Pkw ist bis gut 5 m lang, gut 1,8 m
  // breit und rund 1,5 m hoch – im Höhenmodell eher niedriger (ein geparktes
  // Auto in Coesfeld: 1,0 bis 1,3 m). „Autoförmig“ ist ein Stück, das von
  // Ende zu Ende mindestens heckeAutoMinLaenge und kürzer als
  // heckeAutoLaenge ist und typisch nicht höher als heckeAutoHoehe – und
  // dabei breit:
  //   - ein Stück mit deutlichen Wällen (ab heckeMinHoehe): fast so breit wie
  //     hoch (heckeAutoBreiteJeHoehe), gemessen auf halber Höhe;
  //   - ein Stück, über das eine Hecke weiterverfolgt wurde: unten (auf Höhe
  //     der schwachen Wälle, heckeFolgeHoehe) überall mindestens
  //     heckeAutoBreiteUnten breit. Ein 1,1 m hohes Auto (im Höhenmodell gut
  //     1 m) ist dort auf 3 m Länge mindestens 1,5 m breit (nur in seiner
  //     Mitte 1,75 m), ein breiter Strauch (2 m) nur auf 1,5 m Länge; die
  //     niedrigen Stücke einer Hecke im künstlichen Garten sind dort 0,75 m
  //     breit. In Coesfeld, Münster-Roxel und im Probegarten kürzt diese
  //     Regel keine Hecke.
  // Kürzere Buckel und Sträucher sind nie autoförmig. Autoförmiges beginnt
  // keine Hecke, keine Hecke wird darüber hinweg weiterverfolgt, und
  // findeHecken verbindet es mit nichts. Verworfen wird es aber nicht: Eine
  // geschnittene Hecke von 3 bis 5 m sieht im Höhenmodell genauso aus (in
  // Münster-Roxel etwa eine Hecke aus zwei solchen Stücken). Ein
  // autoförmiges Stück aus deutlichen Wällen wird darum gemeldet wie vor dem
  // Weiterverfolgen – nur nie sicherer als zweifelMax.
  heckeAutoMinLaenge: 2.5, // m
  heckeAutoLaenge: 5.5, // m
  heckeAutoHoehe: 1.6, // m
  heckeAutoBreiteJeHoehe: 0.8, // Breite mindestens 0,8 × die Höhe
  heckeAutoBreiteUnten: 1.5, // m
  // --- Gartenhäuser ---
  hausMinHoehe: 1.8, // m (darunter: Auto, Mauer, Strauch)
  hausMaxHoehe: 5.0, // m
  hausMinFlaeche: 3, // m²
  hausMaxFlaeche: 40, // m²
  hausAbstandKataster: 0.75, // m – Abstand zu Gebäuden aus dem Kataster
  // --- Allgemein ---
  minSicherheit: 0.3, // schwächere Vorschläge werden nicht gemeldet
  randEmpfohlen: 8, // m – so weit sollte das Gitter über das Grundstück reichen
  // So sicher ist höchstens ein Fund, der ebenso gut etwas anderes sein kann:
  // ein autoförmiges Stück Hecke (siehe oben) und der zweite Baum einer
  // geteilten Krone (siehe findeBaeume, Schritt 3b – ob dort zwei Bäume
  // stehen, entscheidet das Höhenmodell nicht verlässlich: Schon leichtes
  // Messrauschen kippt die Trennung). Das ist weniger als SICHER_AB (0,6) in
  // vorschlaege.js: So ein Fund kommt nie in Runde 1 („Alle übernehmen“),
  // sondern einzeln zum Prüfen in Runde 2. (tests/vorschlaege.test.mjs prüft,
  // dass es dabei bleibt.)
  zweifelMax: 0.55,
};

// -------------------------------------------------------------------------
// Die Kennwörter – feste Listen. vorschlaege.js macht daraus die Texte; was
// nicht in diesen Listen steht, gibt es nicht.
// -------------------------------------------------------------------------
// Merkmale eines Baums – in dieser Reihenfolge stehen sie in „merkmale“:
//   nachbar    Die höchste Stelle (dort steht meist der Stamm) liegt
//              außerhalb des Grundstücks: vermutlich ein Baum des Nachbarn,
//              dessen Krone hereinragt.
//   an-grenze  Die höchste Stelle liegt höchstens 1 m von der Grenze – innen
//              oder außen. Gemessen wird im Raster, von Zellmitte zu
//              Zellmitte; an der Grenzlinie selbst heißt das: Bis 0,5 m
//              trägt jeder Baum das Merkmal, über 1 m keiner.
//   am-haus    Die höchste Stelle liegt keine 2 m von einem Gebäude: Die
//              Krone kann mit dem Dach verschmolzen sein.
//   laenglich  Die Krone ist mehr als doppelt so lang wie breit: vielleicht
//              mehrere Bäume.
//   flach      Mehr als die Hälfte der Krone liegt keine 0,4 m unter der
//              Spitze: vielleicht ein Dach (Carport, Anbau).
//   eckig      Die Krone füllt ihr kleinstes umschließendes Rechteck zu mehr
//              als 88 % (ein Kreis: 79 %): vielleicht ein Gebäude, das im
//              Kataster fehlt.
// Merkmale eines Gartenhauses:
//   anbau      Es steht an einem Gebäude des Katasters: Anbau oder
//              Überdachung?
export const MERKMALE = {
  baum: ["nachbar", "an-grenze", "am-haus", "laenglich", "flach", "eckig"],
  gartenhaus: ["anbau"],
};

// Wo eine Hecke steht (ihr Feld „seite“): „innen“ auf der eigenen Seite der
// Grenze, „grenze“ auf der Grenze, „aussen“ beim Nachbarn.
export const SEITEN = ["innen", "grenze", "aussen"];

// Hinweise zum ganzen Ergebnis:
//   grob        Nur die groben Klassen des Standardbilds (Rückfall): Die
//               Höhen sind Spannen, Kronen und Häuschen ungenauer.
//   doppelt     Das Gitter ist in Wahrheit nur 1 m fein (je 2 × 2 Zellen
//               gleich): Kleine Häuschen und schmale Hecken fehlen eher.
//   rand-knapp  Das Gitter reicht keine 8 m über das Grundstück hinaus:
//               Bäume der Nachbarn am Rand fehlen vielleicht.
//   luecken     Für mehr als ein Zehntel des Grundstücks fehlen Höhen.
// Lässt sich gar nichts erkennen, ist das Ergebnis leer, und genau einer
// dieser Hinweise sagt, warum:
//   kein-gitter       Das Höhengitter fehlt, oder seine Angaben passen nicht
//                     zusammen.
//   kein-grundstueck  Es gibt keinen brauchbaren Umriss des Grundstücks.
//   ausserhalb        Das Grundstück liegt nicht im Höhengitter.
//   keine-hoehen      Für das Grundstück liegen gar keine Höhen vor.
export const HINWEISE = ["grob", "doppelt", "rand-knapp", "luecken", "kein-gitter", "kein-grundstueck", "ausserhalb", "keine-hoehen"];

// -------------------------------------------------------------------------
// Kleine Rechenhilfen
// -------------------------------------------------------------------------
const begrenze = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Gerade zwischen (v0, s0) und (v1, s1), außerhalb festgehalten – für die
// Punkte der Sicherheit („ab 8 m hoch ganz sicher, bei 3 m halb“).
const linear = (v, v0, s0, v1, s1) => s0 + (s1 - s0) * begrenze((v - v0) / (v1 - v0), 0, 1);
// Runden auf einen Schritt (0,5 m, 0,1 m …) – ohne Rechenreste wie 3,3000000000000003.
const runde = (v, schritt = 0.01) => Math.round(Math.round(v / schritt) * schritt * 1e6) / 1e6;
// Eine Höhe aus dem Gitter auf einen Schritt runden (0,5 m bei Bäumen,
// 0,1 m sonst). Die Höhen im Gitter sind Float32-Zahlen, die Mitte einer
// Stufe steht dort mit einem winzigen Rest: 2,35 knapp darunter
// (2,3499999), 2,45 knapp darüber (2,45000005).
// Gewöhnlich gerundet würde die eine Mitte ab-, die nächste aufgerundet –
// zwei benachbarte Stufen zeigten dieselbe Zahl, und 2,1, 2,4 oder 2,6 m
// kämen nie vor. Darum zuerst auf ganze Millimeter (der Rest fällt weg),
// dann mit einem winzigen Ausgleich (2,35 / 0,1 ergibt im Rechner
// 23,4999…): Eine Zahl genau auf der Hälfte wird immer aufgerundet. So
// zeigt jede 0,1-m-Stufe ihre eigene Zahl, nämlich ihre Obergrenze
// (2,30 bis 2,39 m → 2,4). (Wie aufSchritt in vorschlaege.js.)
const hoeheGerundet = (v, schritt) => {
  const mm = Math.round(v * 1000) / 1000;
  return Math.round(Math.round(mm / schritt + 1e-9) * schritt * 1e6) / 1e6;
};
const median = (liste) => {
  if (!liste.length) return NaN;
  const s = [...liste].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Max-Haufen (Prioritätswarteschlange) über (Wert, Zelle) – für das Fluten
// der Kronen von oben nach unten.
class Haufen {
  constructor(n) {
    this.w = new Float64Array(n);
    this.i = new Int32Array(n);
    this.n = 0;
  }
  rein(wert, zelle) {
    const w = this.w, I = this.i;
    let p = this.n++;
    while (p > 0) {
      const e = (p - 1) >> 1;
      if (w[e] >= wert) break;
      w[p] = w[e];
      I[p] = I[e];
      p = e;
    }
    w[p] = wert;
    I[p] = zelle;
  }
  raus() {
    const w = this.w, I = this.i;
    const oben = I[0];
    const n = --this.n;
    if (n > 0) {
      const lw = w[n], li = I[n];
      let p = 0;
      for (;;) {
        let c = 2 * p + 1;
        if (c >= n) break;
        if (c + 1 < n && w[c + 1] > w[c]) c++;
        if (w[c] <= lw) break;
        w[p] = w[c];
        I[p] = I[c];
        p = c;
      }
      w[p] = lw;
      I[p] = li;
    }
    return oben;
  }
}

// Die 8 Nachbarn einer Zelle (dx, dy).
const NACHBARN8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const NACHBARN4 = [[0, -1], [-1, 0], [1, 0], [0, 1]];

// Vieleck (Gitterkoordinaten) in eine Maske füllen: Jede Zelle, deren Mitte
// im Vieleck liegt, bekommt „wert“ (Zeilen-Abtastung, gerade-ungerade).
function fuelle(maske, w, h, ring, wert = 1) {
  let minY = Infinity, maxY = -Infinity;
  for (const p of ring) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(h - 1, Math.ceil(maxY));
  const xs = [];
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5;
    xs.length = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > yc !== yj > yc) xs.push(xi + ((yc - yi) * (xj - xi)) / (yj - yi));
    }
    xs.sort((a, b) => a - b);
    for (let t = 0; t + 1 < xs.length; t += 2) {
      const a = Math.max(0, Math.ceil(xs[t] - 0.5)), b = Math.min(w - 1, Math.floor(xs[t + 1] - 0.5));
      for (let x = a; x <= b; x++) maske[y * w + x] = wert;
    }
  }
}

// Abstand jeder Zelle zur nächsten Zelle mit maske = 1 – in Zellen, genau
// (euklidisch; Verfahren von Felzenszwalb und Huttenlocher, zwei Durchläufe).
function abstandZu(maske, w, h) {
  const GROSS = 1e12;
  const n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const zwischen = new Float64Array(w * h);
  const eindim = (laenge) => {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < laenge; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < laenge; q++) {
      while (z[k + 1] < q) k++;
      const dq = q - v[k];
      d[q] = dq * dq + f[v[k]];
    }
  };
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = maske[y * w + x] ? 0 : GROSS;
    eindim(h);
    for (let y = 0; y < h; y++) zwischen[y * w + x] = d[y];
  }
  const aus = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = zwischen[y * w + x];
    eindim(w);
    for (let x = 0; x < w; x++) aus[y * w + x] = Math.sqrt(d[x]);
  }
  return aus;
}

// Gauß-Glättung mit Gewichten (Zellen ohne Angabe zählen nicht mit).
function glaette(werte, gewicht, w, h, sigma) {
  const N = w * h;
  if (!(sigma > 0)) {
    const aus = new Float32Array(N);
    for (let k = 0; k < N; k++) aus[k] = gewicht[k] ? werte[k] : 0;
    return aus;
  }
  const r = Math.max(1, Math.ceil(2.5 * sigma));
  const kern = new Float64Array(2 * r + 1);
  for (let i = -r; i <= r; i++) kern[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  const zaehler = new Float64Array(N), nenner = new Float64Array(N);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0, g = 0;
      for (let i = -r; i <= r; i++) {
        const xx = x + i;
        if (xx < 0 || xx >= w) continue;
        const kk = y * w + xx;
        if (!gewicht[kk]) continue;
        s += kern[i + r] * werte[kk];
        g += kern[i + r];
      }
      zaehler[y * w + x] = s;
      nenner[y * w + x] = g;
    }
  }
  const aus = new Float32Array(N);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0, g = 0;
      for (let i = -r; i <= r; i++) {
        const yy = y + i;
        if (yy < 0 || yy >= h) continue;
        s += kern[i + r] * zaehler[yy * w + x];
        g += kern[i + r] * nenner[yy * w + x];
      }
      aus[y * w + x] = g > 1e-9 ? s / g : 0;
    }
  }
  return aus;
}

// Maske um r Zellen schrumpfen oder wachsen lassen (Quadrat, 2 Durchläufe).
function dilatiere(m, w, h, r) {
  const t = new Uint8Array(m.length), o = new Uint8Array(m.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let d = -r; d <= r && !v; d++) {
        const xx = x + d;
        if (xx >= 0 && xx < w && m[y * w + xx]) v = 1;
      }
      t[y * w + x] = v;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let d = -r; d <= r && !v; d++) {
        const yy = y + d;
        if (yy >= 0 && yy < h && t[yy * w + x]) v = 1;
      }
      o[y * w + x] = v;
    }
  return o;
}
function erodiere(m, w, h, r) {
  const inv = new Uint8Array(m.length);
  for (let k = 0; k < m.length; k++) inv[k] = m[k] ? 0 : 1;
  const d = dilatiere(inv, w, h, r);
  for (let k = 0; k < m.length; k++) d[k] = d[k] ? 0 : 1;
  return d;
}
// „Öffnen“: dünne Stege und Fransen verschwinden, kompakte Flecken bleiben.
const oeffne = (m, w, h, r) => dilatiere(erodiere(m, w, h, r), w, h, r);

// Zusammenhängende Flecken einer Maske (4er-Nachbarschaft): Liste von Zellen.
function flecken(m, w, h) {
  const besucht = new Uint8Array(m.length);
  const liste = [];
  for (let k0 = 0; k0 < m.length; k0++) {
    if (!m[k0] || besucht[k0]) continue;
    const zellen = [k0];
    besucht[k0] = 1;
    for (let i = 0; i < zellen.length; i++) {
      const k = zellen[i], x = k % w, y = (k - x) / w;
      for (const [dx, dy] of NACHBARN4) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const kk = yy * w + xx;
        if (m[kk] && !besucht[kk]) {
          besucht[kk] = 1;
          zellen.push(kk);
        }
      }
    }
    liste.push(zellen);
  }
  return liste;
}

// Konvexe Hülle (Andrew) und kleinstes umschließendes Rechteck
// (Drehschieber über die Hüllkanten) – aus dem Probe-Code übernommen.
function huelle(punkte) {
  const p = punkte.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const kreuz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const unten = [], oben = [];
  for (const q of p) {
    while (unten.length >= 2 && kreuz(unten[unten.length - 2], unten[unten.length - 1], q) <= 0) unten.pop();
    unten.push(q);
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (oben.length >= 2 && kreuz(oben[oben.length - 2], oben[oben.length - 1], q) <= 0) oben.pop();
    oben.push(q);
  }
  oben.pop();
  unten.pop();
  return unten.concat(oben);
}
function mindestRechteck(h) {
  let best = null;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!L) continue;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const q of h) {
      const u = q[0] * ux + q[1] * uy, v = -q[0] * uy + q[1] * ux;
      if (u < minU) minU = u;
      if (u > maxU) maxU = u;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const fl = (maxU - minU) * (maxV - minV);
    if (!best || fl < best.fl) best = { fl, ux, uy, minU, maxU, minV, maxV };
  }
  if (!best) return null;
  const { ux, uy, minU, maxU, minV, maxV } = best;
  const P = (u, v) => [u * ux - v * uy, u * uy + v * ux];
  const lu = maxU - minU, lv = maxV - minV;
  return {
    ecken: [P(minU, minV), P(maxU, minV), P(maxU, maxV), P(minU, maxV)],
    laenge: Math.max(lu, lv),
    breite: Math.min(lu, lv),
    flaeche: best.fl,
  };
}

// Douglas-Peucker für eine offene Linie (Toleranz in derselben Einheit).
function vereinfacheLinie(punkte, tol) {
  if (punkte.length <= 2) return punkte.slice();
  const behalten = new Uint8Array(punkte.length);
  behalten[0] = behalten[punkte.length - 1] = 1;
  const stapel = [[0, punkte.length - 1]];
  while (stapel.length) {
    const [a, b] = stapel.pop();
    const [ax, ay] = punkte[a], [bx, by] = punkte[b];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    let idx = -1, md = tol * tol;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = punkte[i];
      let t = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0;
      t = begrenze(t, 0, 1);
      const d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
      if (d > md) {
        md = d;
        idx = i;
      }
    }
    if (idx >= 0) {
      behalten[idx] = 1;
      stapel.push([a, idx], [idx, b]);
    }
  }
  return punkte.filter((_, i) => behalten[i]);
}

// Ebene durch Punkte [x, y, z] (kleinste Quadrate). Rückgabe: mittlere
// Abweichung (m) und Neigung (Anstieg je Meter). Ein Dach ist eine Ebene
// (oder zwei), ein Strauch eine Kuppel.
function ebene(punkte) {
  const n = punkte.length;
  let mx = 0, my = 0, mz = 0;
  for (const [x, y, z] of punkte) {
    mx += x;
    my += y;
    mz += z;
  }
  mx /= n;
  my /= n;
  mz /= n;
  let sxx = 0, sxy = 0, syy = 0, sxz = 0, syz = 0;
  for (const [x, y, z] of punkte) {
    const a = x - mx, b = y - my, c = z - mz;
    sxx += a * a;
    sxy += a * b;
    syy += b * b;
    sxz += a * c;
    syz += b * c;
  }
  const det = sxx * syy - sxy * sxy;
  let gb = 0, gc = 0;
  if (Math.abs(det) > 1e-9) {
    gb = (sxz * syy - syz * sxy) / det;
    gc = (syz * sxx - sxz * sxy) / det;
  }
  let q = 0;
  for (const [x, y, z] of punkte) q += (z - mz - gb * (x - mx) - gc * (y - my)) ** 2;
  return { rms: Math.sqrt(q / n), neigung: Math.hypot(gb, gc) };
}

// Kreis durch Punkte [x, y] (kleinste Quadrate, algebraisch nach Kåsa).
// Rückgabe { cx, cy, r, rms } oder null. Gebraucht für Kronen, die eine
// Nachbarkrone oder ein Haus anschneidet: Der Kreis durch ihren freien Rand
// zeigt die ganze Krone.
function kreisDurch(punkte) {
  const n = punkte.length;
  if (n < 5) return null;
  let mx = 0, my = 0;
  for (const [x, y] of punkte) {
    mx += x;
    my += y;
  }
  mx /= n;
  my /= n;
  let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const [x, y] of punkte) {
    const u = x - mx, v = y - my;
    suu += u * u;
    svv += v * v;
    suv += u * v;
    suuu += u * u * u;
    svvv += v * v * v;
    suvv += u * v * v;
    svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9) return null;
  const r1 = 0.5 * (suuu + suvv), r2 = 0.5 * (svvv + svuu);
  const a = (r1 * svv - r2 * suv) / det, b = (r2 * suu - r1 * suv) / det;
  const r = Math.sqrt(a * a + b * b + (suu + svv) / n);
  let q = 0;
  for (const [x, y] of punkte) q += (Math.hypot(x - mx - a, y - my - b) - r) ** 2;
  return { cx: mx + a, cy: my + b, r, rms: Math.sqrt(q / n) };
}

// Kürzester Abstand eines Punkts zu einer Linie (Punktfolge) – in Metern.
function abstandZuLinie(p, linie) {
  let best = Infinity;
  for (let i = 0; i + 1 < linie.length; i++) {
    const [ax, ay] = linie[i], [bx, by] = linie[i + 1];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const t = L2 ? begrenze(((p[0] - ax) * dx + (p[1] - ay) * dy) / L2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy));
  }
  if (linie.length === 1) best = Math.hypot(p[0] - linie[0][0], p[1] - linie[0][1]);
  return best;
}
const linienLaenge = (l) => l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
// Doppelte, vorzeichenbehaftete Fläche eines Rings (> 0: gegen den Uhrzeiger).
const doppelFlaeche = (ring) =>
  ring.reduce((s, p, i) => {
    const q = ring[(i + 1) % ring.length];
    return s + (p[0] - ring[0][0]) * (q[1] - ring[0][1]) - (q[0] - ring[0][0]) * (p[1] - ring[0][1]);
  }, 0);

// -------------------------------------------------------------------------
// Eingabe prüfen und Raster vorbereiten
// -------------------------------------------------------------------------
// Ringe säubern: [[ost, nord], …] mit endlichen Zahlen, ohne doppelten
// Schlusspunkt; zu kurze Ringe fallen weg. Es zählen nur Ringe selbst –
// keine Objekte mit einem Feld „ring“: In bestand.js steht unter „ring“ der
// Umriss in Länge und Breite, hier braucht es Meter („ring25832“).
function saubereRinge(liste) {
  const ringe = [];
  for (const ring of Array.isArray(liste) ? liste : []) {
    if (!Array.isArray(ring)) continue;
    const pts = ring.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [p[0], p[1]]);
    if (pts.length > 1) {
      const a = pts[0], b = pts[pts.length - 1];
      if (a[0] === b[0] && a[1] === b[1]) pts.pop();
    }
    if (pts.length >= 3) ringe.push(pts);
  }
  return ringe;
}

// Im Rückfall: die grobe Klasse, in der eine Höhe liegt. Die Klassen kommen
// mit dem Gitter (gitter.stufen aus hoehen.js, je { unten, oben, mitte };
// eine Klasse reicht von „unten“ bis vor „oben“). Rückgabe: die Mitte der
// Klasse – mit ihr rechnet die App weiter – und die Spanne { von, bis } für
// die Anzeige („5 bis 10 m“). bis = null heißt: nach oben offen („über
// 50 m“).
function grobeKlasse(v, stufen) {
  let i = stufen.findIndex((s) => v >= s.unten && v < s.oben);
  if (i < 0) i = v < stufen[0].unten ? 0 : stufen.length - 1;
  const s = stufen[i];
  return { mitte: s.mitte, spanne: { von: Math.max(0, s.unten), bis: i === stufen.length - 1 ? null : s.oben } };
}

// Das Höhengitter kommt unverändert aus hoehen.js (ladeHoehen bzw.
// gitterAusBild). Gebraucht werden davon:
//   spalten, zeilen  Zahl der Zellen von West nach Ost / Nord nach Süd
//   zelle            Kantenlänge einer Zelle in Metern (0,5)
//   west, sued, ost, nord   Rand des Gitters in Metern (EPSG:25832)
//   werte            Höhe über dem Boden je Zelle in Metern, Zeile für Zeile
//                    von Nord nach Süd, jede Zeile von West nach Ost; NaN =
//                    keine Daten
//   genau            "fein" – oder "grob" im Rückfall (nur die 10 groben
//                    Klassen des Standardbilds)
//   stufen           die Stufen { unten, oben, mitte }; im Rückfall daraus
//                    die Spannen („5 bis 10 m“)
// Passt etwas nicht zusammen, kommt { fehler: "kein-gitter" } zurück.
function bereiteVor(eingabe) {
  const { gitter, grundstueck, gebaeude } = eingabe || {};
  const g = gitter || {};
  const w = g.spalten, h = g.zeilen, z = g.zelle;
  if (!(Number.isInteger(w) && w > 0 && Number.isInteger(h) && h > 0 && z > 0)) return { fehler: "kein-gitter" };
  if (![g.west, g.sued, g.ost, g.nord].every(Number.isFinite)) return { fehler: "kein-gitter" };
  // Der Rand muss zur Zahl der Zellen passen (Ost = West + Spalten × Zelle,
  // Nord = Süd + Zeilen × Zelle).
  if (!(Math.abs(g.ost - g.west - w * z) < 1e-6 && Math.abs(g.nord - g.sued - h * z) < 1e-6)) return { fehler: "kein-gitter" };
  if (!g.werte || g.werte.length !== w * h) return { fehler: "kein-gitter" };
  // Rückfall: Dann braucht es die groben Klassen.
  const grob = g.genau === "grob";
  const stufen = Array.isArray(g.stufen) && g.stufen.length && g.stufen.every((s) => s && Number.isFinite(s.unten) && Number.isFinite(s.oben) && Number.isFinite(s.mitte)) ? g.stufen : null;
  if (grob && !stufen) return { fehler: "kein-gitter" };
  const N = w * h;
  const H = new Float32Array(N), gueltig = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    const v = Number(g.werte[k]);
    if (Number.isFinite(v)) {
      gueltig[k] = 1;
      H[k] = v > 0 ? v : 0; // Werte unter 0 (Wasser, Messfehler) zählen als Boden
    }
  }
  // UTM <-> Gitter (x, y fortlaufend; Zelle i reicht von x = i bis i + 1).
  // Die linke obere Ecke des Gitters liegt bei (west, nord).
  const zuGitter = (p) => [(p[0] - g.west) / z, (g.nord - p[1]) / z];
  const zuUtm = (x, y) => [g.west + x * z, g.nord - y * z];

  const grundRinge = saubereRinge(grundstueck);
  const gebRinge = saubereRinge(gebaeude);
  const imGrund = new Uint8Array(N);
  for (const r of grundRinge) fuelle(imGrund, w, h, r.map(zuGitter));
  const gebaeudeInnen = new Uint8Array(N);
  for (const r of gebRinge) fuelle(gebaeudeInnen, w, h, r.map(zuGitter));
  // Abstand jeder Zelle zum nächsten Gebäude und zur Grundstücksgrenze (m).
  // Die Werte stehen für die Zellmitten; „0,5 m“ heißt: Nachbarzelle.
  const abstandHaus = abstandZu(gebaeudeInnen, w, h);
  for (let k = 0; k < N; k++) abstandHaus[k] *= z;
  const aussen = new Uint8Array(N);
  for (let k = 0; k < N; k++) aussen[k] = imGrund[k] ? 0 : 1;
  const bisAussen = abstandZu(aussen, w, h), bisInnen = abstandZu(imGrund, w, h);
  // vorzeichenbehaftet: > 0 innen, < 0 außen
  const randAbstand = new Float32Array(N);
  for (let k = 0; k < N; k++) randAbstand[k] = imGrund[k] ? bisAussen[k] * z : -bisInnen[k] * z;

  return { w, h, z, N, H, gueltig, zuGitter, zuUtm, grundRinge, gebRinge, imGrund, gebaeudeInnen, abstandHaus, randAbstand, stufen, grob, doppelt: istDoppelt(H, gueltig, w, h) };
}

// Ist das Gitter in Wahrheit doppelt so grob? Der Dienst liefert bei 0,5 m
// je Bildpunkt nur eine 1-m-Stufe (je 2 × 2 Zellen gleich; gemessen an drei
// Orten im Dezember 2026); die echten 0,5-m-Werte kommen erst bei 0,25 m je
// Bildpunkt – so fragt hoehen.js an. Ändert der Dienst sein Raster, meldet
// der Hinweis „doppelt“ es. Erkennbar daran, dass Nachbarzellen an geraden
// Stellen immer gleich sind, an ungeraden oft nicht. Gezählt nur, wo etwas
// steht (≥ 1 m).
function istDoppelt(H, gueltig, w, h) {
  let gerade = 0, geradeGleich = 0, ungerade = 0, ungeradeGleich = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x + 1 < w; x++) {
      const k = y * w + x;
      if (!gueltig[k] || !gueltig[k + 1] || (H[k] < 1 && H[k + 1] < 1)) continue;
      if (x % 2 === 0) {
        gerade++;
        if (H[k] === H[k + 1]) geradeGleich++;
      } else {
        ungerade++;
        if (H[k] === H[k + 1]) ungeradeGleich++;
      }
    }
  if (gerade < 50 || ungerade < 50) return false;
  return geradeGleich / gerade > 0.98 && ungeradeGleich / ungerade < 0.8;
}

// -------------------------------------------------------------------------
// Bäume
// -------------------------------------------------------------------------
// Suchradius für Kronenspitzen („Mindestabstand je nach Höhe“): Eine Spitze
// zählt nur, wenn in diesem Umkreis nichts höher ist. Klein gehalten (1 bis
// 2,5 m), damit kleine Bäume neben großen nicht verloren gehen – doppelte
// Spitzen einer Krone fasst danach die Sattelhöhe zusammen.
const fensterRadius = (hoehe) => begrenze(0.6 + 0.1 * hoehe, 1.0, 2.5);
// Größter Kronenradius, den ein Baum dieser Höhe haben darf (Gartenbäume
// stehen frei und sind oft breiter als im Wald).
const kronenRadiusMax = (hoehe) => begrenze(2 + 0.5 * hoehe, 3, 10);

function findeBaeume(r, E) {
  const { w, h, z, N, H, gueltig, gebaeudeInnen, abstandHaus } = r;
  // Glätten: gegen das Rauschen des Höhenmodells und die Treppen der Stufen.
  const G = glaette(H, gueltig, w, h, r.grob ? 1.5 : 1.0);
  const erlaubt = new Uint8Array(N);
  for (let k = 0; k < N; k++) erlaubt[k] = gueltig[k] && abstandHaus[k] >= E.baumAbstandHaus ? 1 : 0;
  // Verglichen wird mit allen Zellen außer dem Inneren der Gebäude: So zählt
  // der weiche Saum am Haus (der zum Dach hin ansteigt) nie als Spitze, ein
  // Baum neben einem höheren Haus aber trotzdem.
  const vergleichbar = (k) => gueltig[k] && !gebaeudeInnen[k];
  const EPS = 1e-4;

  // 1) Kandidaten: lokale Spitzen. Ist die Spitze eine flache Kuppe gleicher
  //    Höhe (eine Stufe des Höhenbilds), wird ihre Mitte die Spitze.
  const besucht = new Uint8Array(N);
  const kandidaten = [];
  for (let k = 0; k < N; k++) {
    if (!erlaubt[k] || besucht[k] || G[k] < E.baumMinHoehe) continue;
    const v = G[k];
    const x = k % w, y = (k - x) / w;
    let hoeher = false;
    for (const [dx, dy] of NACHBARN8) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const kk = yy * w + xx;
      if (vergleichbar(kk) && G[kk] > v + EPS) {
        hoeher = true;
        break;
      }
    }
    if (hoeher) continue;
    const kuppe = [k];
    besucht[k] = 1;
    let istSpitze = true;
    for (let i = 0; i < kuppe.length; i++) {
      const p = kuppe[i], px = p % w, py = (p - px) / w;
      for (const [dx, dy] of NACHBARN8) {
        const xx = px + dx, yy = py + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (!vergleichbar(q)) continue;
        if (G[q] > v + EPS) istSpitze = false;
        else if (G[q] >= v - EPS && !besucht[q]) {
          besucht[q] = 1;
          kuppe.push(q);
        }
      }
    }
    if (!istSpitze) continue;
    let sx = 0, sy = 0;
    for (const p of kuppe) {
      sx += p % w;
      sy += Math.floor(p / w);
    }
    sx /= kuppe.length;
    sy /= kuppe.length;
    let best = -1, bd = Infinity;
    for (const p of kuppe) {
      if (!erlaubt[p]) continue;
      const d = (p % w - sx) ** 2 + (Math.floor(p / w) - sy) ** 2;
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best >= 0) kandidaten.push(best);
  }
  // Mindestabstand je nach Höhe: im Umkreis nichts Höheres.
  const marker = [];
  for (const k of kandidaten) {
    const v = G[k], x = k % w, y = (k - x) / w;
    const rf = fensterRadius(v) / z, R = Math.ceil(rf);
    let ok = true;
    for (let dy = -R; dy <= R && ok; dy++)
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > rf * rf) continue;
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (vergleichbar(q) && G[q] > v + EPS) {
          ok = false;
          break;
        }
      }
    if (ok) marker.push(k);
  }

  // 2) Kronen abgrenzen: von allen Spitzen zugleich bergab fluten (höchste
  //    Zellen zuerst). Eine Krone endet bei 40 % ihrer Spitzenhöhe, an der
  //    Nachbarkrone, am Gebäudesaum, wenn es wieder bergauf geht oder wenn
  //    sie für ihre Höhe zu breit würde.
  const lab = new Int32Array(N);
  // Die höchste gemessene (ungeglättete) Höhe an einer Zelle und ihren 8
  // Nachbarn – die Höhe einer Spitze, wie das Höhenmodell sie zeigt.
  const rohSpitze = (k) => {
    const x = k % w, y = (k - x) / w;
    let v = 0;
    for (const [dx, dy] of [[0, 0], ...NACHBARN8]) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && gueltig[yy * w + xx]) v = Math.max(v, H[yy * w + xx]);
    }
    return v;
  };
  // Eine Spitze mit ihrer Krone: Zelle k, Lage (x, y), Höhe geglättet (top)
  // und gemessen (roh), wie tief die Krone hinabreicht (unten), wie weit sie
  // höchstens reicht (r2, in Zellen zum Quadrat) und ihre Nummer (id).
  const spitze = (k, id) => {
    const top = G[k], roh = rohSpitze(k);
    // Die Schwelle der Krone gilt für die gemessenen (ungeglätteten) Höhen –
    // sonst würde die Krone doppelt weichgezeichnet und zu klein.
    return {
      k, x: k % w, y: Math.floor(k / w), top, roh,
      unten: Math.max(E.baumKroneMin, E.baumKroneAnteil * roh),
      r2: (kronenRadiusMax(top) / z) ** 2,
      id,
    };
  };
  const info = marker.map((k, i) => spitze(k, i + 1));
  const haufen = new Haufen(N + 1);
  info.forEach((m) => {
    lab[m.k] = m.id;
    haufen.rein(G[m.k], m.k);
  });
  const sattel = new Map(); // Paar (a, b) -> höchster Sattel zwischen Krone a und b
  const PAAR = info.length + 1; // Schlüssel eines Paars: a · PAAR + b (a < b)
  while (haufen.n) {
    const k = haufen.raus();
    const L = lab[k], m = info[L - 1];
    const x = k % w, y = (k - x) / w;
    for (const [dx, dy] of NACHBARN8) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const q = yy * w + xx;
      if (!erlaubt[q]) continue;
      if (lab[q]) {
        if (lab[q] !== L) {
          const a = Math.min(L, lab[q]), b = Math.max(L, lab[q]);
          const s = Math.min(G[k], G[q]), schl = a * PAAR + b;
          if (!(sattel.get(schl) >= s)) sattel.set(schl, s);
        }
        continue;
      }
      if (H[q] < m.unten || G[q] > G[k] + E.baumAnstieg) continue;
      if ((xx - m.x) ** 2 + (yy - m.y) ** 2 > m.r2) continue;
      lab[q] = L;
      haufen.rein(G[q], q);
    }
  }

  // 3) Buckel derselben Krone zusammenfassen: Liegt der Sattel zwischen zwei
  //    Kronen höher als 80 % der niedrigeren Spitze und stehen die Spitzen
  //    nah genug beieinander, ist es ein Baum.
  const eltern = info.map((_, i) => i);
  const wurzel = (i) => {
    while (eltern[i] !== i) i = eltern[i] = eltern[eltern[i]];
    return i;
  };
  const paare = [...sattel.entries()].map(([schl, s]) => {
    const a = Math.floor(schl / PAAR) - 1, b = (schl % PAAR) - 1;
    return { a, b, s, rel: s / Math.min(info[a].top, info[b].top) };
  });
  paare.sort((p, q) => q.rel - p.rel);
  for (const p of paare) {
    const ra = wurzel(p.a), rb = wurzel(p.b);
    if (ra === rb) continue;
    const A = info[ra], B = info[rb];
    const niedrig = Math.min(A.top, B.top), hoch = Math.max(A.top, B.top);
    const abstand = Math.hypot(A.x - B.x, A.y - B.y) * z;
    if (p.s >= E.baumVerschmelzen * niedrig && abstand <= 0.6 * kronenRadiusMax(hoch)) {
      if (A.top >= B.top) eltern[rb] = ra;
      else eltern[ra] = rb;
    }
  }
  for (let k = 0; k < N; k++) if (lab[k]) lab[k] = wurzel(lab[k] - 1) + 1;

  // 3b) Zwei Bäume in einer Krone trennen. Stehen zwei Bäume dicht
  //     nebeneinander, sehen ihre Kronen im Höhenmodell oft wie eine aus:
  //     Die niedrigere Spitze zählt in Schritt 1 nicht (ein Stück der höheren
  //     Krone im Umkreis ist schon höher), oder der Sattel zwischen beiden
  //     liegt so hoch, dass Schritt 3 sie verschmolzen hat. (Im Probegarten
  //     wurden so zwei hohe Bäume, knapp 3 m auseinander, ein Baum.) Darum
  //     wird jede fertige Krone noch einmal angesehen – vorsichtig, denn eine
  //     große Krone ist von Natur aus buckelig: Ein zweiter Höchstpunkt darin
  //     (einer der Kandidaten aus Schritt 1) wird ein eigener Baum, wenn
  //     alles zutrifft:
  //       - Er steht weit genug von der Spitze der Krone und von jeder schon
  //         abgetrennten Spitze (trennAbstand) – und weit, gemessen an der
  //         Größe der Krone (trennAnteil × ihr Radius).
  //       - Beide sind hoch genug (trennMinHoehe).
  //       - Zwischen ihnen liegt eine deutliche Senke: Der tiefste Punkt auf
  //         der geraden Verbindung liegt mindestens trennSenke unter der
  //         niedrigeren der beiden.
  //     Dann wird die Krone geteilt: Jede ihrer Zellen gehört zu der Spitze,
  //     von der aus sie bergab zuerst erreicht wird (wie in Schritt 2). Den
  //     Rand zur Nachbarkrone zählt Schritt 4 nicht als freien Rand – der
  //     Kreis jedes Baums richtet sich nach dem Rand, an dem er frei endet.
  //     Nicht im Rückfall: Die groben Klassen sind dort bis 25 m hoch, eine
  //     Senke zwischen zwei Spitzen lässt sich damit nicht messen.
  if (!r.grob) {
    // Der tiefste gemessene Punkt auf der geraden Verbindung zweier Zellen
    // (alle 1/8 m zwischen den Rohwerten gemittelt, siehe bilinear).
    const tiefsterPunkt = (a, b) => {
      const ax = (a % w) + 0.5, ay = Math.floor(a / w) + 0.5, bx = (b % w) + 0.5, by = Math.floor(b / w) + 0.5;
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
      let tief = Infinity;
      for (let i = 0; i <= n; i++) {
        const v = bilinear(H, gueltig, w, h, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n);
        if (v < tief) tief = v;
      }
      return tief;
    };
    const abstandM = (a, b) => Math.hypot((a % w) - (b % w), Math.floor(a / w) - Math.floor(b / w)) * z;
    const zellenJeKrone = new Map();
    for (let k = 0; k < N; k++) if (lab[k]) zellenJeKrone.set(lab[k], (zellenJeKrone.get(lab[k]) || 0) + 1);
    // Angeschnittene Kronen werden nicht geteilt: Berührt eine Krone den Rand
    // des Gitters oder eine Zelle ohne Höhe, fehlt ein Teil von ihr. Ihr Radius
    // wäre zu klein (der Abstand der Spitzen also zu groß, gemessen an ihm),
    // und am Rand kann eine Scheinspitze stehen – Schritt 1 vergleicht dort
    // nur mit der einen Seite. (Im Coesfelder Block, an jeder Seite um 1 bis
    // 30 m beschnitten, teilte die Trennung sonst in 5 von 120 Fällen eine
    // Krone, die im ganzen Bild eine bleibt.)
    const angeschnitten = new Set();
    for (let k = 0; k < N; k++) {
      if (!lab[k]) continue;
      const x = k % w, y = (k - x) / w;
      const amRand = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      if (amRand || NACHBARN8.some(([dx, dy]) => !gueltig[(y + dy) * w + x + dx])) angeschnitten.add(lab[k]);
    }
    // Die zusätzlichen Spitzen je Krone (Nummer der Krone → Zellen). Die
    // höchsten Kandidaten zuerst – bei gleicher Höhe in fester Folge.
    const neben = new Map();
    const reihe = kandidaten.filter((k) => lab[k] > 0).sort((a, b) => G[b] - G[a] || a - b);
    for (const c of reihe) {
      const L = lab[c], T = info[L - 1];
      if (c === T.k || angeschnitten.has(L)) continue;
      const rohC = rohSpitze(c);
      if (rohC < E.trennMinHoehe || T.roh < E.trennMinHoehe) continue;
      const radius = Math.sqrt(zellenJeKrone.get(L) / Math.PI) * z;
      const zurSpitze = abstandM(c, T.k);
      if (zurSpitze < E.trennAbstand || zurSpitze < E.trennAnteil * radius) continue;
      const schon = neben.get(L) || [];
      const getrennt = [T.k, ...schon].every(
        (p) => abstandM(c, p) >= E.trennAbstand && tiefsterPunkt(c, p) <= Math.min(rohC, rohSpitze(p)) - E.trennSenke,
      );
      if (getrennt) neben.set(L, [...schon, c]);
    }
    if (neben.size) {
      // Die Zellen jeder geteilten Krone einsammeln …
      const zellen = new Map([...neben.keys()].map((L) => [L, []]));
      for (let k = 0; k < N; k++) if (zellen.has(lab[k])) zellen.get(lab[k]).push(k);
      for (const [L, extra] of neben) {
        // … freigeben (−L: gehört zur Krone L, noch ohne Baum) und von allen
        // ihren Spitzen zugleich bergab neu verteilen. Jede neue Spitze
        // bekommt eine neue Nummer – und das Kennzeichen „abgetrennt“: Ob
        // dort wirklich ein zweiter Baum steht, entscheidet das Höhenmodell
        // nicht verlässlich (schon leichtes Messrauschen kippt die Trennung,
        // in beide Richtungen). Darum ist so ein Baum nie sicherer als
        // zweifelMax (siehe bewerteBaum): Er kommt einzeln zum Prüfen, nie
        // über „Alle übernehmen“. Der Baum mit der höchsten Spitze bleibt,
        // wie er war.
        const liste = zellen.get(L);
        for (const k of liste) lab[k] = -L;
        const spitzen = [info[L - 1], ...extra.map((k) => ({ ...spitze(k, info.length + 1 + extra.indexOf(k)), abgetrennt: true }))];
        info.push(...spitzen.slice(1));
        const teile = new Haufen(liste.length + 1);
        for (const m of spitzen) {
          lab[m.k] = m.id;
          teile.rein(G[m.k], m.k);
        }
        while (teile.n) {
          const k = teile.raus();
          const x = k % w, y = (k - x) / w;
          for (const [dx, dy] of NACHBARN8) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const q = yy * w + xx;
            if (lab[q] !== -L) continue;
            lab[q] = lab[k];
            teile.rein(G[q], q);
          }
        }
        // (Die Krone hängt zusammen – zur Sicherheit bekommt eine Zelle, die
        // keine Spitze erreicht hat, wieder die alte Nummer.)
        for (const k of liste) if (lab[k] === -L) lab[k] = L;
      }
    }
  }

  // 4) Kennzahlen je Krone
  const st = new Map();
  for (let k = 0; k < N; k++) {
    const L = lab[k];
    if (!L) continue;
    let s = st.get(L);
    if (!s) st.set(L, (s = { n: 0, sx: 0, sy: 0, sxx: 0, syy: 0, sxy: 0, nIn: 0, sh: 0, zellen: [] }));
    const x = k % w + 0.5, y = Math.floor(k / w) + 0.5;
    s.n++;
    s.sx += x;
    s.sy += y;
    s.sxx += x * x;
    s.syy += y * y;
    s.sxy += x * y;
    s.sh += G[k];
    if (r.imGrund[k]) s.nIn++;
    s.zellen.push(k);
  }
  const baeume = [];
  for (const [L, s] of st) {
    const m = info[L - 1];
    const flaeche = s.n * z * z;
    if (flaeche < E.baumMinFlaeche) continue;
    const cx = s.sx / s.n, cy = s.sy / s.n;
    const vxx = s.sxx / s.n - cx * cx, vyy = s.syy / s.n - cy * cy, vxy = s.sxy / s.n - cx * cy;
    const spur = (vxx + vyy) / 2, wurzelTeil = Math.sqrt(((vxx - vyy) / 2) ** 2 + vxy * vxy);
    const l1 = spur + wurzelTeil, l2 = Math.max(spur - wurzelTeil, 1e-6);
    const laenglich = Math.sqrt(l1 / l2);
    // Höhe: der höchste gemessene Wert im Umkreis von 1 m um die Spitze
    let hoehe = 0;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const xx = m.x + dx, yy = m.y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (lab[q] === L && H[q] > hoehe) hoehe = H[q];
      }
    // Flach? Liegt der Großteil der Krone fast so hoch wie die Spitze, ist es
    // eher ein Dach (Carport, Anbau, Haus, das im Kataster fehlt).
    let flach = 0;
    for (const q of s.zellen) if (G[q] >= m.top - 0.4) flach++;
    const flachAnteil = flach / s.n;
    // Eckig? Eine Krone füllt ihr kleinstes umschließendes Rechteck zu rund
    // 75–80 % (wie ein Kreis: π/4), ein Hausdach fast ganz. So fällt ein Haus
    // auf, das im Kataster fehlt (Neubau, Nachbarhaus außerhalb der Abfrage).
    let eckig = 0;
    if (s.n >= 16) {
      const ecken = [];
      for (const q of s.zellen) {
        const x = q % w, y = (q - x) / w;
        ecken.push([x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]);
      }
      const re = mindestRechteck(huelle(ecken));
      if (re) eckig = s.n / re.flaeche;
    }
    // Mitte und Radius: Die Krone als Fläche gleicher Größe wie ein Kreis –
    // außer sie ist angeschnitten (Nachbarkrone, Gebäudesaum). Dann zeigt
    // ein Kreis durch ihren FREIEN Rand (dort, wo sie von selbst endet) die
    // ganze Krone. Der Rand liegt zwischen der letzten Kronenzelle und der
    // ersten Zelle draußen.
    let mitteX = cx, mitteY = cy, radius = Math.sqrt(flaeche / Math.PI);
    const frei = [];
    let randGesamt = 0;
    for (const q of s.zellen) {
      const x = q % w, y = (q - x) / w;
      for (const [dx, dy] of NACHBARN4) {
        const xx = x + dx, yy = y + dy;
        const drin = xx >= 0 && yy >= 0 && xx < w && yy < h;
        const qq = yy * w + xx;
        if (drin && lab[qq] === L) continue;
        randGesamt++;
        if (drin && erlaubt[qq] && !lab[qq]) frei.push([x + 0.5 + dx / 2, y + 0.5 + dy / 2]);
      }
    }
    let angeschnitten = false;
    if (frei.length < randGesamt) {
      const kreis = frei.length >= 8 && frei.length >= 0.35 * randGesamt ? kreisDurch(frei) : null;
      const rq = radius / z; // in Zellen
      if (
        kreis &&
        kreis.r >= 0.8 * rq && kreis.r <= 1.5 * rq &&
        kreis.r * z <= kronenRadiusMax(m.top) &&
        Math.hypot(kreis.cx - cx, kreis.cy - cy) <= 0.6 * rq &&
        kreis.rms <= 0.25 * kreis.r
      ) {
        mitteX = kreis.cx;
        mitteY = kreis.cy;
        radius = kreis.r * z;
        angeschnitten = true;
      }
    }
    baeume.push({
      L, zellen: s.zellen, flaeche, cx: mitteX, cy: mitteY, spitzeX: m.x + 0.5, spitzeY: m.y + 0.5, spitzeK: m.k,
      hoehe, topGlatt: m.top, laenglich, flachAnteil, eckig, mittlereHoehe: s.sh / s.n,
      flIn: s.nIn * z * z, radius, angeschnitten,
      // aus einer gemeinsamen Krone abgetrennt (Schritt 3b)?
      abgetrennt: m.abgetrennt === true,
    });
  }
  return { baeume, lab, G };
}

// Sicherheit eines Baums und die Merkmale seiner Krone (am-haus, laenglich,
// flach, eckig). „nachbar“ und „an-grenze“ kommen in erkenne() dazu.
function bewerteBaum(b, r, E) {
  const naheHaus = r.abstandHaus[b.spitzeK] < 2.0;
  const flach = b.flachAnteil > 0.5;
  const eckig = b.eckig > 0.88;
  let s = linear(b.hoehe, 3, 0.5, 7, 0.9);
  if (b.laenglich > 1.6) s *= linear(b.laenglich, 1.6, 1, 2.6, 0.7);
  if (flach || eckig) s *= 0.5; // eher ein Dach als eine Krone
  if (naheHaus) s *= 0.8;
  if (b.radius < 1.1) s *= 0.75;
  if (r.grob) s *= 0.85;
  // Der zweite Baum einer geteilten Krone (findeBaeume, Schritt 3b): nie
  // sicherer als zweifelMax – also nie in Runde 1.
  if (b.abgetrennt) s = Math.min(s, E.zweifelMax);
  const merkmale = [];
  if (naheHaus) merkmale.push("am-haus");
  if (b.laenglich > 2) merkmale.push("laenglich");
  if (flach) merkmale.push("flach");
  if (eckig) merkmale.push("eckig");
  return { sicherheit: runde(begrenze(s, 0, 0.95), 0.01), merkmale };
}

// -------------------------------------------------------------------------
// Hecken an der Grundstücksgrenze
// -------------------------------------------------------------------------
// Entlang jeder Seite des Grundstücks alle 0,5 m ein Querschnitt von 2 m
// jenseits der Grenze bis 5 m ins Grundstück. Eine Hecke ist dort ein Wall
// von 1 bis 6,5 m Höhe, höchstens 3,5 m breit, der auf BEIDEN Seiten wieder
// auf den Boden fällt (nicht an ein Gebäude oder eine höhere Baumkrone
// stößt). Aufeinanderfolgende Querschnitte mit einem solchen Wall an
// ähnlicher Stelle ergeben eine Hecke; ihre Mittellinie läuft durch die
// Mitten der Querschnitte. Wo die Hecke niedriger ist (ab 0,6 m, solange
// schmal) oder kurz fehlt, wird sie weiterverfolgt (verfolgeHecken).
function bilinear(G, gueltig, w, h, x, y) {
  const fx = x - 0.5, fy = y - 0.5;
  const x0 = Math.floor(fx), y0 = Math.floor(fy);
  const ax = fx - x0, ay = fy - y0;
  let s = 0, g = 0;
  for (const [dx, dy, wt] of [[0, 0, (1 - ax) * (1 - ay)], [1, 0, ax * (1 - ay)], [0, 1, (1 - ax) * ay], [1, 1, ax * ay]]) {
    const xx = x0 + dx, yy = y0 + dy;
    if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
    const k = yy * w + xx;
    if (!gueltig[k] || wt <= 0) continue;
    s += wt * G[k];
    g += wt;
  }
  return g > 0.25 ? s / g : NaN;
}

// Ein Querschnitt quer zur Grenze. Rückgabe:
//   { stark, schwach }  zwei Listen von Wällen { mitte, breite, hmax, unten }
//                       (mitte: Abstand zur Grenze in m, > 0 innen; unten:
//                       die Breite des Walls auf Höhe der schwachen Wälle,
//                       siehe heckeAutoBreiteUnten), je nach Nähe zur Grenze
//                       geordnet:
//                       stark    ab heckeMinHoehe hoch (wie bisher) – nur
//                                solche Wälle können eine Hecke beginnen
//                       schwach  ab heckeFolgeHoehe hoch – damit wird eine
//                                Hecke weiterverfolgt (nicht im Rückfall:
//                                Unter 1 m zeigt das Standardbild nichts)
//   { innenkante: true }  die Kante zweier Flurstücke desselben Gartens
//   null                  kein Wall
function querschnitt(r, E, Gh, px, py, nx, ny, tWerte) {
  const { w, h } = r;
  // Innenkante zweier Flurstücke desselben Gartens: dort keine Grenze.
  const [ax, ay] = r.zuGitter([px - nx * 1.0, py - ny * 1.0]);
  const ai = Math.floor(ax), aj = Math.floor(ay);
  if (ai >= 0 && aj >= 0 && ai < w && aj < h && r.imGrund[aj * w + ai]) return { innenkante: true };
  const n = tWerte.length;
  // frei: Hier darf eine Hecke stehen – es gibt eine Höhe, die Stelle liegt
  // nicht direkt am Haus, und sie ist nicht höher als eine Hecke (sonst:
  // Baumkrone). Ein Hindernis ist weder Wall noch Boden.
  const hh = new Float32Array(n), frei = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [gx, gy] = r.zuGitter([px + nx * tWerte[i], py + ny * tWerte[i]]);
    const v = bilinear(Gh, r.gueltig, w, h, gx, gy);
    const ci = Math.floor(gx), cj = Math.floor(gy);
    const imGitter = ci >= 0 && cj >= 0 && ci < w && cj < h;
    const dHaus = imGitter ? r.abstandHaus[cj * w + ci] : 0;
    hh[i] = v;
    frei[i] = Number.isFinite(v) && imGitter && dHaus >= E.heckeAbstandHaus && v <= E.heckeMaxHoehe + 0.5 ? 1 : 0;
  }
  const quer = tWerte[1] - tWerte[0];
  // Wälle ab der Höhe „ab“: zusammenhängende freie Stellen ab dieser Höhe,
  // davor und dahinter Boden (frei und niedriger) – kein Haus, keine
  // Baumkrone, kein Rand des Gitters.
  const waelle = (ab) => {
    const liste = [];
    const boden = (t) => t >= 0 && t < n && frei[t] && hh[t] < ab;
    for (let i = 0; i < n; i++) {
      if (!(frei[i] && hh[i] >= ab)) continue;
      let j = i;
      while (j + 1 < n && frei[j + 1] && hh[j + 1] >= ab) j++;
      if (boden(i - 1) && boden(j + 1)) {
        let hmax = 0;
        for (let t = i; t <= j; t++) hmax = Math.max(hmax, hh[t]);
        // Breite und Mitte auf halber Höhe des Walls (die Kanten sind weich)
        let a = -1, b = -1;
        for (let t = i; t <= j; t++)
          if (hh[t] >= hmax / 2) {
            if (a < 0) a = t;
            b = t;
          }
        // (von, bis: wo der Wall in diesem Querschnitt liegt)
        liste.push({ mitte: (tWerte[a] + tWerte[b]) / 2, breite: (b - a + 1) * quer, hmax, von: tWerte[i], bis: tWerte[j] });
      }
      i = j;
    }
    // die Wälle nahe der Grenze zuerst (bei gleichem Abstand bleibt die
    // Folge des Querschnitts: der äußere zuerst – wie bisher)
    return liste.sort((p, q) => Math.abs(p.mitte) - Math.abs(q.mitte));
  };
  // Die Wälle ab heckeFolgeHoehe – alle, auch die zu breiten: Aus ihnen kommt
  // für jeden Wall seine Breite „unten“ (ein starker Wall liegt in einem von
  // ihnen). Im Rückfall gibt es sie nicht; dann ist „unten“ die Breite.
  const waelleUnten = r.grob ? [] : waelle(E.heckeFolgeHoehe);
  const breiteUnten = (q) => {
    const u = waelleUnten.find((p) => p.von <= q.mitte && q.mitte <= p.bis);
    return u ? u.breite : q.breite;
  };
  const wall = ({ mitte, breite, hmax }, u) => ({ mitte, breite, hmax, unten: u });
  const stark = waelle(E.heckeMinHoehe)
    .filter((q) => q.hmax >= E.heckeMinHoehe + 0.1 && q.hmax <= E.heckeMaxHoehe && q.breite <= E.heckeMaxBreite && q.breite >= 0.4)
    .map((q) => wall(q, breiteUnten(q)));
  const schwach = waelleUnten.filter((q) => q.hmax <= E.heckeMaxHoehe && q.breite <= E.heckeFolgeBreite && q.breite >= 0.4).map((q) => wall(q, q.breite));
  return stark.length || schwach.length ? { stark, schwach } : null;
}

// Ist ein Wall (Höhe h) viel höher als die Hecke (Höhe hRef)? Dann gehört er
// zu etwas anderem – einem Großstrauch, einer Konifere, einem Baum (siehe
// heckeHoeherPlus und heckeHoeherFaktor in STANDARD).
const vielHoeher = (h, hRef, E) => h > Math.max(hRef + E.heckeHoeherPlus, E.heckeHoeherFaktor * hRef);
// Passen zwei Stücke nach ihrer Höhe zusammen? Ja, wenn keins viel höher ist
// als das andere.
const passtHoehe = (a, b, E) => !vielHoeher(Math.max(a, b), Math.min(a, b), E);

// Aus den Querschnitten einer Grundstücksseite (st: je Querschnitt
// { stark, schwach, s, px, py } oder null) die Hecken bilden – mit
// „Hysterese“: Eine Hecke beginnt nur, wo sie deutlich ist, und wird von
// dort aus auch über schwächere Stellen weiterverfolgt.
//   1. Keime, wie bisher Hecken gefunden wurden: aufeinanderfolgende
//      Querschnitte mit einem starken Wall (der Grenze am nächsten), Lücken
//      bis 1 m, Sprünge der Mitte bis 0,75 m – von erstem bis letztem
//      Querschnitt mindestens heckeMinLaenge lang. Kein Keim ist ein
//      autoförmiges Stück (siehe STANDARD, heckeAuto…).
//   2. Jeder Keim wird nach beiden Seiten weiterverfolgt – über starke und
//      schwache Wälle (ab heckeFolgeHoehe hoch, höchstens heckeFolgeBreite
//      breit), deren Mitte höchstens 0,75 m neben der vorigen liegt. Lücken
//      bis heckeLuecke werden überbrückt; dahinter endet die Hecke.
//      Erreicht sie dabei den nächsten Keim und passen Mitte und Höhe, gehört
//      er dazu. Passt die Mitte nicht, endet die Hecke vor ihm: Die
//      Querschnitte eines Keims gehören ihm.
//   3. Die Hecke endet auch an etwas anderem: an einem Wall, der viel höher
//      ist als sie, an einem Keim, der nach der Höhe nicht zu ihr passt (siehe
//      vielHoeher und passtHoehe), und an einem autoförmigen Stück – auch an
//      einem, über das sie zunächst weiterverfolgt wurde (siehe autoStueck).
//      Dann gehört der Anstieg davor schon zu dem anderen – seine weiche
//      Kante im Höhenmodell –, und die Hecke endet vor der tiefsten Stelle
//      dazwischen (siehe kappeAnstieg). (Ohne das wurde eine Hecke, hinter
//      der eine Konifere oder ein Auto steht, um deren Kante länger und kam
//      so in Runde 1.)
//   4. Autoförmige Stücke aus deutlichen Wällen und kürzere Stücke (wie
//      bisher mindestens heckeMinLaenge an Querschnitten, aber von Ende zu
//      Ende kürzer) beginnen keine Hecke und werden nicht weiterverfolgt. Sie
//      bleiben, wie sie sind: ein autoförmiges Stück wird gemeldet wie vor
//      dem Weiterverfolgen (mit auto: true – findeHecken verbindet es mit
//      nichts, bewerteHecke hält es unter zweifelMax), ein kürzeres zählt nur,
//      wenn findeHecken es mit einer anderen Hecke verbindet (etwa über Eck)
//      – wie bisher.
// Rückgabe: [Hecke, …], jede eine Liste von Querschnitten { mitte, breite,
// hmax, unten, s, px, py } entlang der Seite – bei einem autoförmigen Stück
// jeder mit auto: true.
const SPRUNG_M = 0.75; // m – so weit darf die Mitte von Querschnitt zu Querschnitt springen
function verfolgeHecken(st, E, schritt) {
  const n = st.length;
  // Länge von Ende zu Ende (Glieder in beliebiger Richtung) und Höhe (der
  // Median der Wälle) eines Stücks
  const laenge = (k) => Math.abs(st[k[k.length - 1].i].s - st[k[0].i].s);
  const hoeheVon = (k) => median(k.map((g) => g.wall.hmax));
  // Von Ende zu Ende so lang wie ein Auto (siehe STANDARD, heckeAuto…)?
  const autoLang = (k) => laenge(k) >= E.heckeAutoMinLaenge - 1e-9 && laenge(k) < E.heckeAutoLaenge;
  // Ist eine Kette starker Wälle autoförmig? So lang wie ein Auto, nicht
  // höher als heckeAutoHoehe und dabei fast so breit wie hoch. (Eine Hecke
  // dieser Höhe ist meist schmaler, als sie hoch ist – aber nicht immer: Eine
  // geschnittene Hecke von 3 bis 5 m sieht genauso aus. Darum wird so ein
  // Stück nicht verworfen, siehe Schritt 4.)
  const istAuto = (k) => {
    const hoehe = hoeheVon(k);
    return autoLang(k) && hoehe <= E.heckeAutoHoehe && median(k.map((g) => g.wall.breite)) >= E.heckeAutoBreiteJeHoehe * hoehe;
  };
  // 1) Ketten starker Wälle (wie bisher) – daraus die Keime. Eine Kette
  //    überbrückt Lücken bis 1 m, aber nur zwischen Stücken, deren Höhen
  //    zusammenpassen (passtHoehe): Ein kleiner Baum 1 m hinter dem Ende
  //    einer Hecke gehört nicht zu ihr. Und nie zu einem autoförmigen Stück
  //    hin oder von ihm weg: Ein Auto knapp hinter einer Hecke gehört nicht
  //    zu ihr.
  const ketten = [];
  let stuecke = [], luecke = 0; // die Stücke der Kette, die gerade entsteht
  const schliesse = () => {
    let kette = null;
    for (const stueck of stuecke) {
      if (kette && passtHoehe(hoeheVon(kette), hoeheVon(stueck), E) && !istAuto(kette) && !istAuto(stueck)) kette.push(...stueck);
      else {
        if (kette) ketten.push(kette);
        kette = [...stueck];
      }
    }
    if (kette) ketten.push(kette);
    stuecke = [];
    luecke = 0;
  };
  for (let i = 0; i < n; i++) {
    const q = st[i] && st[i].stark[0];
    if (!q) {
      if (stuecke.length && ++luecke > 2) schliesse();
      continue;
    }
    const zuletzt = stuecke.length ? stuecke[stuecke.length - 1] : null;
    if (zuletzt && Math.abs(q.mitte - zuletzt[zuletzt.length - 1].wall.mitte) > SPRUNG_M) schliesse();
    // nach einer Lücke beginnt ein neues Stück
    if (!stuecke.length || luecke > 0) stuecke.push([]);
    luecke = 0;
    stuecke[stuecke.length - 1].push({ i, wall: q });
  }
  schliesse();
  const keime = ketten.filter((k) => laenge(k) >= E.heckeMinLaenge - 1e-9 && !istAuto(k));
  // Welcher Keim welche Querschnitte hat (vom ersten bis zum letzten; −1:
  // keiner) – und wo ein autoförmiges Stück steht (dort endet jede Hecke)
  const keimVon = new Int32Array(n).fill(-1);
  keime.forEach((keim, k) => {
    for (let i = keim[0].i; i <= keim[keim.length - 1].i; i++) keimVon[i] = k;
  });
  const auto = new Uint8Array(n);
  for (const k of ketten.filter(istAuto)) for (let i = k[0].i; i <= k[k.length - 1].i; i++) auto[i] = 1;

  // 2) Weiterverfolgen. Ein passender Wall: seine Mitte liegt höchstens
  //    SPRUNG_M neben der vorigen – ein starker geht vor, sonst der nächste
  //    schwache.
  const maxLuecke = Math.round(E.heckeLuecke / schritt);
  const naechster = (liste, mitte) => {
    let best = null;
    for (const q of liste) {
      const d = Math.abs(q.mitte - mitte);
      if (d <= SPRUNG_M && (!best || d < Math.abs(best.mitte - mitte))) best = q;
    }
    return best;
  };
  const passend = (i, mitte) => st[i] && (naechster(st[i].stark, mitte) || naechster(st[i].schwach, mitte));
  const vergeben = new Uint8Array(n); // gehört schon zu einer fertigen Hecke
  const verbraucht = new Uint8Array(keime.length); // Keim schon in einer Hecke

  // Ein autoförmiges Stück unter den angehängten Gliedern (nicht in einem
  // Keim)? Aufeinanderfolgende Glieder ohne Lücke, unten jedes mindestens
  // heckeAutoBreiteUnten breit, zusammen so lang wie ein Auto und nicht höher
  // als heckeAutoHoehe – ein niedriges Auto, das keine deutlichen Wälle hat.
  // Rückgabe: wo es in der Liste beginnt, oder −1.
  const breitUnten = (g) => !g.keim && g.wall.unten >= E.heckeAutoBreiteUnten - 1e-9;
  const autoStueck = (glieder) => {
    for (let a = 0; a < glieder.length; a++) {
      if (!breitUnten(glieder[a])) continue;
      let b = a;
      while (b + 1 < glieder.length && breitUnten(glieder[b + 1]) && Math.abs(glieder[b + 1].i - glieder[b].i) === 1) b++;
      const stueck = glieder.slice(a, b + 1);
      if (autoLang(stueck) && hoeheVon(stueck) <= E.heckeAutoHoehe) return a;
      a = b;
    }
    return -1;
  };
  // Beginnt beim Querschnitt t etwas anderes, gehört der Anstieg davor schon
  // dazu: Im Höhenmodell hat alles eine weiche Kante, und die sieht aus wie
  // ein niedriges Stück Hecke. Darum fallen hinten Glieder weg, solange es
  // zum anderen hin bergauf geht, und dann noch die tiefste Stelle selbst.
  // Liegt eine Lücke davor, ist sie die tiefste Stelle. Glieder eines Keims
  // fallen nie weg. (glieder: in Laufrichtung, das andere hinter dem Ende)
  const kappeAnstieg = (glieder, t) => {
    let danach = t;
    while (glieder.length && !glieder[glieder.length - 1].keim) {
      const g = glieder[glieder.length - 1];
      if (Math.abs(danach - g.i) > 1) return; // eine Lücke: dort ist die tiefste Stelle
      glieder.pop();
      danach = g.i;
      const davor = glieder[glieder.length - 1];
      // Liegt das Glied davor nicht tiefer (oder hinter einer Lücke), war g
      // die tiefste Stelle.
      if (!davor || Math.abs(g.i - davor.i) > 1 || davor.wall.hmax >= g.wall.hmax) return;
    }
  };
  // Eine Hecke in einer Richtung weiterverfolgen: ab Querschnitt start in
  // Schritten d (+1 vorwärts, −1 rückwärts), die Mitte zuletzt bei mitte;
  // hoehen sind die Höhen der Wälle ihrer Keime (ihr Median ist die Höhe der
  // Hecke). Vorwärts gehören passende Keime dazu (rückwärts liegen nur
  // fertige Hecken). Rückgabe: die angehängten Glieder in Laufrichtung (die
  // eines Keims mit keim: true) und die Nummern der Keime darin.
  const folge = (start, d, mitte, hoehen) => {
    const glieder = [];
    let fehlt = 0, anderes = -1, hRef = median(hoehen);
    for (let i = start; i >= 0 && i < n && !vergeben[i]; i += d) {
      if (auto[i]) {
        anderes = i; // ein autoförmiges Stück
        break;
      }
      const j = d > 0 ? keimVon[i] : -1;
      if (j >= 0) {
        // der nächste Keim: Passen Mitte und Höhe, gehört er dazu
        const keim = keime[j];
        if (Math.abs(keim[0].wall.mitte - mitte) > SPRUNG_M) break;
        if (!passtHoehe(hRef, hoeheVon(keim), E)) {
          anderes = i;
          break;
        }
        for (const g of keim) glieder.push({ ...g, keim: true });
        hoehen.push(...keim.map((g) => g.wall.hmax));
        hRef = median(hoehen);
        mitte = keim[keim.length - 1].wall.mitte;
        fehlt = 0;
        i = keim[keim.length - 1].i;
        continue;
      }
      const q = passend(i, mitte);
      if (!q) {
        if (++fehlt > maxLuecke) break;
        continue;
      }
      if (vielHoeher(q.hmax, hRef, E)) {
        anderes = i; // etwas viel Höheres
        break;
      }
      glieder.push({ i, wall: q });
      mitte = q.mitte;
      fehlt = 0;
    }
    // Ein niedriges Auto unter den angehängten Gliedern: Die Hecke endet
    // davor (auch ein Keim dahinter gehört dann nicht mehr dazu).
    const a = autoStueck(glieder);
    if (a >= 0) {
      anderes = glieder[a].i;
      glieder.length = a;
    }
    if (anderes >= 0) kappeAnstieg(glieder, anderes);
    return { glieder, keime: [...new Set(glieder.filter((g) => g.keim).map((g) => keimVon[g.i]))] };
  };

  const hecken = [];
  for (let k = 0; k < keime.length; k++) {
    if (verbraucht[k]) continue;
    verbraucht[k] = 1;
    const keim = keime[k].map((g) => ({ ...g, keim: true }));
    const ende = keim[keim.length - 1];
    const vorn = folge(ende.i + 1, 1, ende.wall.mitte, keim.map((g) => g.wall.hmax));
    for (const j of vorn.keime) verbraucht[j] = 1;
    // rückwärts – bis zum Anfang der Seite oder zur vorigen Hecke; die Höhe
    // der Hecke aus allen ihren Keimen
    const hoehen = [...keim, ...vorn.glieder.filter((g) => g.keim)].map((g) => g.wall.hmax);
    const hinten = folge(keim[0].i - 1, -1, keim[0].wall.mitte, hoehen);
    const alle = [...hinten.glieder.reverse(), ...keim, ...vorn.glieder];
    for (let i = alle[0].i; i <= alle[alle.length - 1].i; i++) vergeben[i] = 1;
    hecken.push(alle.map(({ i, wall }) => ({ ...wall, s: st[i].s, px: st[i].px, py: st[i].py })));
  }
  // 3) Autoförmige Stücke aus deutlichen Wällen (mit auto: true) und
  //    kürzere Stücke – beide wie bisher mindestens heckeMinLaenge an
  //    Querschnitten – bleiben, wie sie sind (siehe oben, Schritt 4).
  for (const k of ketten) {
    if (k.length * schritt < E.heckeMinLaenge - 1e-9) continue;
    const autoFoermig = istAuto(k);
    if (!autoFoermig && laenge(k) >= E.heckeMinLaenge - 1e-9) continue; // ein Keim
    if (k.some((g) => vergeben[g.i])) continue;
    hecken.push(k.map(({ i, wall }) => ({ ...wall, s: st[i].s, px: st[i].px, py: st[i].py, ...(autoFoermig ? { auto: true } : {}) })));
  }
  // in der Folge entlang der Seite (so verbindet findeHecken benachbarte)
  return hecken.sort((a, b) => a[0].s - b[0].s);
}

function findeHecken(r, E) {
  // Ungeglättet: Eine schmale Hecke ist im Höhenmodell ohnehin schon
  // niedriger als in Wirklichkeit (weiche Kanten).
  const Gh = r.H;
  const quer = 0.25, schritt = 0.5;
  const tWerte = [];
  for (let t = -E.heckeAussen; t <= E.heckeInnen + 1e-9; t += quer) tWerte.push(runde(t, 0.001));
  const hecken = [];
  for (const ring of r.grundRinge) {
    const links = doppelFlaeche(ring) > 0; // gegen den Uhrzeiger: innen ist links
    const kettenJeSeite = [];
    for (let i = 0; i < ring.length; i++) {
      const A = ring[i], B = ring[(i + 1) % ring.length];
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const ketten = [];
      kettenJeSeite.push(ketten);
      if (L < 2) continue;
      const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
      const nx = links ? -uy : uy, ny = links ? ux : -ux;
      // Querschnitte entlang der Seite
      const st = [];
      for (let s = schritt / 2; s < L; s += schritt) {
        const px = A[0] + ux * s, py = A[1] + uy * s;
        const q = querschnitt(r, E, Gh, px, py, nx, ny, tWerte);
        st.push(q && !q.innenkante ? { ...q, s, px, py } : null);
      }
      // Hecken bilden: beginnen, wo sie deutlich sind, dann weiterverfolgen
      for (const kette of verfolgeHecken(st, E, schritt)) ketten.push(kette.map((q) => ({ ...q, nx, ny })));
    }
    // Ketten an einer Ecke verbinden (Hecke über Eck) – und zwei Ketten,
    // deren Enden nah beieinander liegen. Nie ein autoförmiges Stück (es
    // bleibt für sich, siehe verfolgeHecken), und nur, wenn die Höhen
    // zusammenpassen (passtHoehe): Eine Hecke, die vor etwas viel Höherem
    // endet, wird hier nicht doch noch mit ihm verbunden.
    const alle = [];
    for (const ketten of kettenJeSeite) for (const k of ketten) alle.push(k);
    const punktVon = (q, mitte) => [q.px + q.nx * mitte, q.py + q.ny * mitte];
    const zusammen = (a, b) => {
      if (a[0].auto || b[0].auto || !passtHoehe(median(a.map((q) => q.hmax)), median(b.map((q) => q.hmax)), E)) return false;
      const ende = a[a.length - 1], anfang = b[0];
      return Math.hypot(...[0, 1].map((i) => punktVon(ende, ende.mitte)[i] - punktVon(anfang, anfang.mitte)[i])) <= 2.0;
    };
    const verbunden = [];
    for (const k of alle) {
      const vorher = verbunden[verbunden.length - 1];
      if (vorher && zusammen(vorher, k)) {
        vorher.push(...k);
        continue;
      }
      verbunden.push(k.slice());
    }
    if (verbunden.length > 1) {
      // Ring geschlossen: letzte Kette mit der ersten verbinden?
      const a = verbunden[verbunden.length - 1], b = verbunden[0];
      if (a !== b && zusammen(a, b)) {
        verbunden[0] = a.concat(b);
        verbunden.pop();
      }
    }
    for (const k of verbunden) {
      // Mitten glätten (gleitender Median über 5 Querschnitte)
      const mitten = k.map((q, i) => median(k.slice(Math.max(0, i - 2), i + 3).map((p) => p.mitte)));
      const punkte = k.map((q, i) => punktVon(q, mitten[i]));
      const linie = vereinfacheLinie(punkte, 0.3);
      const laenge = linienLaenge(punkte);
      if (laenge < E.heckeMinLaenge - 1e-9) continue;
      const hoehen = k.map((q) => q.hmax);
      const hoehe = median(hoehen);
      const breite = median(k.map((q) => q.breite));
      const mitte = median(k.map((q) => q.mitte));
      const streuung = Math.sqrt(hoehen.reduce((s, v) => s + (v - hoehe) ** 2, 0) / hoehen.length);
      // (auto: ein autoförmiges Stück – es ist nie mit anderen verbunden)
      hecken.push({ linie, laenge, hoehe, breite, mitte, streuung, querschnitte: k.length, auto: k[0].auto === true });
    }
  }
  return hecken;
}

// Sicherheit einer Hecke – und wo sie steht („seite“): Liegt ihre Mitte
// mehr als 0,5 m innen, steht sie auf der eigenen Seite („innen“), mehr als
// 0,5 m außen beim Nachbarn („aussen“), sonst auf der Grenze („grenze“).
function bewerteHecke(hk, r, E) {
  let s = linear(hk.laenge, 3, 0.45, 10, 0.85);
  if (hk.breite > 2.5) s *= 0.85;
  if (hk.breite < 0.75) s *= 0.8;
  if (hk.streuung > 0.3 * hk.hoehe) s *= 0.85;
  if (hk.hoehe < 1.4) s *= 0.8;
  // Meist niedriger als heckeMinHoehe – gefunden erst durch das
  // Weiterverfolgen (verfolgeHecken): Das ist etwas unsicherer (auch eine
  // niedrige Mauer oder Beeteinfassung sieht so aus). So eine Hecke kommt nie
  // in Runde 1: höchstens 0,85 × 0,8 × 0,85 = 0,58.
  if (hk.hoehe < E.heckeMinHoehe) s *= 0.85;
  if (r.grob) s *= 0.9;
  // Autoförmig (siehe verfolgeHecken): eine kurze geschnittene Hecke – oder
  // ein geparktes Auto. Das entscheidet die Nutzerin, darum nie in Runde 1.
  if (hk.auto) s = Math.min(s, E.zweifelMax);
  const seite = hk.mitte > 0.5 ? "innen" : hk.mitte < -0.5 ? "aussen" : "grenze";
  return { sicherheit: runde(begrenze(s, 0, 0.95), 0.01), seite };
}

// -------------------------------------------------------------------------
// Gartenhäuser, die nicht im Kataster stehen
// -------------------------------------------------------------------------
// Kompakte Flecken von 1,8 bis 5 m Höhe und 3 bis 40 m², mit Abstand zu
// den Gebäuden des Katasters. Ein Häuschen füllt sein umschließendes
// Rechteck fast ganz aus und sein Dach ist eine Ebene; ein Strauch ist rund
// und gewölbt.
// Liegen alle 4 Nachbarn einer Zelle im Fleck? (Am Gitterrand: nein.)
function istKern(k, menge, w, h) {
  const x = k % w, y = (k - x) / w;
  return NACHBARN4.every(([dx, dy]) => {
    const xx = x + dx, yy = y + dy;
    return xx >= 0 && yy >= 0 && xx < w && yy < h && menge.has(yy * w + xx);
  });
}

// Den Umriss eines Funds bis zur halben Höhe seines Dachs nachziehen: Bei
// einer weichen Kante liegt dort die echte Wand. Höchstens „schritte“ Zellen
// über den Fund hinaus, nie in ein Gebäude des Katasters hinein.
function wachseBisHalbeHoehe(zellen, schwelle, schritte, r) {
  const { w, h, H, gueltig } = r;
  const menge = new Set(zellen);
  let rand = zellen.slice();
  for (let s = 0; s < schritte; s++) {
    const neu = [];
    for (const k of rand) {
      const x = k % w, y = (k - x) / w;
      for (const [dx, dy] of NACHBARN4) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const q = yy * w + xx;
        if (menge.has(q) || !gueltig[q] || H[q] < schwelle || r.abstandHaus[q] < 0.5) continue;
        menge.add(q);
        neu.push(q);
      }
    }
    rand = neu;
  }
  return [...menge];
}

// Höhenlinie um einen Fleck – mit Zwischenwerten (Marching Squares), also
// genauer als die Treppe der Zellen. Rückgabe: der größte geschlossene Ring
// in Gitterkoordinaten (Zellmitte von Zelle i liegt bei i + 0,5) oder null.
// Werte: im Fleck die gemessene Höhe, im Saum (1 Zelle) die gemessene Höhe,
// höchstens knapp unter der Schwelle, weiter draußen 0 – so schließt sich
// die Linie immer um den Fleck, auch wenn daneben etwas Hohes steht.
function hoehenlinie(zellen, schwelle, r) {
  const { w, h, H } = r;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of zellen) {
    const x = k % w, y = (k - x) / w;
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  x0 -= 2;
  y0 -= 2;
  x1 += 2;
  y1 += 2;
  const pw = x1 - x0 + 1, ph = y1 - y0 + 1;
  const menge = new Set(zellen);
  const v = new Float32Array(pw * ph);
  for (let j = 0; j < ph; j++)
    for (let i = 0; i < pw; i++) {
      const gx = x0 + i, gy = y0 + j;
      if (gx < 0 || gy < 0 || gx >= w || gy >= h) continue;
      const k = gy * w + gx;
      if (menge.has(k)) v[j * pw + i] = H[k];
      else if (r.gueltig[k] && NACHBARN8.some(([dx, dy]) => menge.has((gy + dy) * w + gx + dx)))
        v[j * pw + i] = Math.min(H[k], schwelle - 1e-3);
    }
  // Kanten zwischen zwei Knoten bekommen eine Nummer; so passen die Stücke
  // benachbarter Quadrate genau zusammen.
  const waag = (i, j) => 2 * (j * pw + i), senk = (i, j) => 2 * (j * pw + i) + 1;
  const punktAuf = new Map(), weiter = new Map();
  const zwischen = (a, b) => (schwelle - a) / (b - a);
  for (let j = 0; j + 1 < ph; j++)
    for (let i = 0; i + 1 < pw; i++) {
      const a = v[j * pw + i], b = v[j * pw + i + 1], c = v[(j + 1) * pw + i + 1], d = v[(j + 1) * pw + i];
      const fall = (a >= schwelle) * 8 + (b >= schwelle) * 4 + (c >= schwelle) * 2 + (d >= schwelle);
      if (fall === 0 || fall === 15) continue;
      const T = waag(i, j), R = senk(i + 1, j), B = waag(i, j + 1), L = senk(i, j);
      punktAuf.set(T, [i + zwischen(a, b), j]);
      punktAuf.set(R, [i + 1, j + zwischen(b, c)]);
      punktAuf.set(B, [i + zwischen(d, c), j + 1]);
      punktAuf.set(L, [i, j + zwischen(a, d)]);
      const stuecke = { 1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[R, T]], 5: [[L, T], [R, B]], 6: [[B, T]], 7: [[L, T]], 8: [[T, L]], 9: [[T, B]], 10: [[T, R], [B, L]], 11: [[T, R]], 12: [[R, L]], 13: [[R, B]], 14: [[B, L]] }[fall];
      for (const [von, nach] of stuecke) weiter.set(von, nach);
    }
  let best = null, bestFl = 0;
  const benutzt = new Set();
  for (const start of weiter.keys()) {
    if (benutzt.has(start)) continue;
    const ring = [];
    let e = start, schutz = 0;
    while (!benutzt.has(e) && schutz++ < 1e6) {
      benutzt.add(e);
      const p = punktAuf.get(e);
      ring.push([x0 + p[0] + 0.5, y0 + p[1] + 0.5]);
      e = weiter.get(e);
      if (e === undefined) break;
    }
    if (ring.length < 4) continue;
    const fl = Math.abs(doppelFlaeche(ring)) / 2;
    if (fl > bestFl) {
      bestFl = fl;
      best = ring;
    }
  }
  return best ? { ring: best, flaeche: bestFl } : null;
}

function pruefeHaeuschen(fund, r, E) {
  const { w, h, z, H } = r;
  if (fund.length * z * z < 1.5) return null;
  // Höhe und Dach aus dem Kern des Funds (ohne den weichen Rand). Als Höhe
  // zählt das obere Zehntel (der First, nicht der Mittelwert).
  const menge0 = new Set(fund);
  const kern = fund.filter((k) => istKern(k, menge0, w, h));
  const basis = kern.length >= 6 ? kern : fund;
  const dach = ebene(basis.map((k) => [(k % w) * z, Math.floor(k / w) * z, H[k]]));
  const sortiert = fund.map((k) => H[k]).sort((a, b) => a - b);
  const hoehe = sortiert[Math.floor(0.9 * (sortiert.length - 1))];
  // Umriss: auf halber Höhe (höchstens 1 m über den Fund hinaus), dort liegt
  // bei weicher Kante die Wand – genauer als die Zellen: die Höhenlinie.
  const zellen = wachseBisHalbeHoehe(fund, hoehe / 2, 2, r);
  const linie = hoehenlinie(zellen, hoehe / 2, r);
  if (!linie) return null;
  const flaeche = linie.flaeche * z * z;
  if (flaeche < E.hausMinFlaeche || flaeche > E.hausMaxFlaeche) return null;
  let sx = 0, sy = 0;
  for (const [x, y] of linie.ring) {
    sx += x;
    sy += y;
  }
  const cx = sx / linie.ring.length, cy = sy / linie.ring.length;
  const mk = Math.floor(cy) * w + Math.floor(cx);
  if (!r.imGrund[mk]) return null; // Mitte beim Nachbarn
  const rechteck = mindestRechteck(huelle(linie.ring));
  if (!rechteck) return null;
  const fuellung = linie.flaeche / rechteck.flaeche;
  const laenge = rechteck.laenge * z, breite = rechteck.breite * z;
  if (breite < 1.3 || laenge / breite > 3.5 || fuellung < 0.72) return null;
  // Flaches Dach (Plateau) oder Kuppel? Anteil der Fläche über 90 % der Höhe
  // an der Fläche über der halben Höhe: Dach 0,3–0,6, Strauchkuppel unter 0,2.
  const menge = new Set(zellen);
  let oben = 0;
  for (const k of zellen) if (H[k] >= 0.9 * hoehe) oben++;
  const plateau = oben / zellen.length;
  // Am Gebäude angebaut? (Viele Randzellen nah am Kataster-Gebäude)
  let rand = 0, randNah = 0;
  for (const k of zellen) {
    if (istKern(k, menge, w, h)) continue;
    rand++;
    if (r.abstandHaus[k] < E.hausAbstandKataster + 0.6) randNah++;
  }
  const angebaut = rand > 0 && randNah / rand > 0.2;
  return { zellen, flaeche, cx, cy, rechteck, fuellung, laenge, breite, dach, hoehe, plateau, angebaut };
}

function findeGartenhaeuser(r, E) {
  const { w, h, N, H, gueltig } = r;
  const m = new Uint8Array(N);
  for (let k = 0; k < N; k++)
    m[k] = gueltig[k] && H[k] >= E.hausMinHoehe && H[k] <= E.hausMaxHoehe && r.abstandHaus[k] >= E.hausAbstandKataster && r.randAbstand[k] > -3 ? 1 : 0;
  const funde = [];
  for (const zellen of flecken(oeffne(m, w, h, 1), w, h)) {
    let f = pruefeHaeuschen(zellen, r, E);
    if (f && bewerteHaeuschen(f, r).sicherheit >= E.minSicherheit) {
      funde.push(f);
      continue;
    }
    // Hängt etwas daran (Hecke, Strauch)? Mit kräftigerem Öffnen abtrennen.
    if (zellen.length * r.z * r.z > 8) {
      const teil = new Uint8Array(N);
      for (const k of zellen) teil[k] = 1;
      for (const z2 of flecken(oeffne(teil, w, h, 2), w, h)) {
        f = pruefeHaeuschen(z2, r, E);
        if (f) funde.push(f);
      }
    }
  }
  return funde;
}

// Sicherheit eines Gartenhauses und seine Merkmale („anbau“: steht am
// Gebäude).
function bewerteHaeuschen(f, r) {
  let s = 0.9;
  // Füllgrad der Höhenlinie im Rechteck: Häuschen 0,87–0,9, Kuppeln (Strauch)
  // um 0,79 (π/4) – das verlässlichste Merkmal bei 0,5 m Raster.
  s *= linear(f.fuellung, 0.8, 0.3, 0.88, 1);
  if (r.grob) s *= 0.65; // Mit groben Stufen lässt sich das Dach nicht prüfen
  else s *= linear(f.plateau, 0.15, 0.4, 0.3, 1) * linear(f.dach.rms, 0.18, 1, 0.4, 0.5);
  if (f.hoehe > 3.5) s *= linear(f.hoehe, 3.5, 1, 5, 0.6);
  if (f.laenge / f.breite > 2.5) s *= 0.8;
  if (f.flaeche < 6) s *= 0.75; // klein: Strauch, Kiste, Anhänger?
  if (f.angebaut) s *= 0.7;
  // (Ob das Dach flach oder ein Satteldach ist, lässt sich bei 0,5 m Raster
  // und weichen Kanten nicht verlässlich sagen – darum gibt es dafür kein
  // Merkmal.)
  return { sicherheit: runde(begrenze(s, 0, 0.95), 0.01), merkmale: f.angebaut ? ["anbau"] : [] };
}

// -------------------------------------------------------------------------
// Alles zusammen
// -------------------------------------------------------------------------
// erkenne({ gitter, grundstueck, gebaeude }, einstellungen) → Ergebnis
//
// Eingabe:
//   gitter        das Höhengitter aus hoehen.js, unverändert (siehe
//                 bereiteVor). Im Rückfall (gitter.genau = "grob") rechnet
//                 die Erkennung mit den groben Klassen aus gitter.stufen.
//   grundstueck   [Ring, …] – die Flurstücke des Gartens; Ring =
//                 [[ost, nord], …] in Metern (ring25832 aus dem Kataster)
//   gebaeude      [Ring, …] – ALLE Gebäude des Katasters im Ausschnitt,
//                 auch die der Nachbarn, ohne die unterirdischen (sonst
//                 hält die Erkennung ein Nachbarhaus für einen Baum)
//   einstellungen (freiwillig) andere Schwellen als in STANDARD. Mit
//                 mitRaster: true kommt raster.kronen dazu (für jede Zelle
//                 die Nummer ihrer Krone) – nur für Bilder zur Prüfung.
// Das Gitter sollte rundherum gut 8 m über das Grundstück hinausreichen,
// damit die Kronen der Nachbarn ganz darin liegen (hoehen.js holt 15 m).
//
// Ergebnis:
//   baeume        [{ mitte, spitze, radius, hoehe, kronenflaeche,
//                    imGrundstueck, sicherheit, merkmale }]
//                 mitte und radius: der Kreis für die App; spitze: die
//                 höchste Stelle (dort steht meist der Stamm); hoehe: die
//                 höchste Stelle der Krone, auf 0,5 m; kronenflaeche: m²;
//                 imGrundstueck: so viele m² der Krone liegen im Grundstück
//                 (bei einem Nachbarbaum: so weit ragt er herein);
//                 merkmale: Wörter aus MERKMALE.baum
//   hecken        [{ linie, laenge, hoehe, breite, seite, sicherheit }]
//                 linie: die Mittellinie (2 oder mehr Punkte, offen); hoehe:
//                 die typische Höhe, auf 0,1 m; seite: ein Wort aus SEITEN
//   gartenhaeuser [{ ring, flaeche, hoehe, laenge, breite, sicherheit,
//                    merkmale }]
//                 ring: die 4 Ecken des Rechtecks (nicht geschlossen); hoehe:
//                 das Dach, auf 0,1 m; merkmale: Wörter aus
//                 MERKMALE.gartenhaus
//   hinweise      [Kennwort, …] – Wörter aus HINWEISE
// Im Rückfall ist „hoehe“ die Mitte der groben Klasse (7,5 bei „5 bis
// 10 m“); dazu kommt „hoeheStufe“ { von, bis }: die Klasse selbst (bis =
// null: nach oben offen).
// Alle Punkte sind [ost, nord] in UTM-Metern (EPSG:25832), alle Maße in m
// bzw. m². Jede Liste ist nach Sicherheit sortiert, die sicherste zuerst.
// Gleiche Eingabe, gleiches Ergebnis. Kaputte Eingaben bringen nichts zum
// Absturz: Das Ergebnis ist dann leer, und ein Hinweis sagt, warum.
export function erkenne(eingabe, einstellungen = {}) {
  const E = { ...STANDARD, ...einstellungen };
  const leer = (hinweis) => ({ baeume: [], hecken: [], gartenhaeuser: [], hinweise: [hinweis] });
  const r = bereiteVor(eingabe);
  if (r.fehler) return leer(r.fehler);
  if (!r.grundRinge.length) return leer("kein-grundstueck");
  const hinweise = [];
  let imGrund = 0, ohne = 0;
  for (let k = 0; k < r.N; k++)
    if (r.imGrund[k]) {
      imGrund++;
      if (!r.gueltig[k]) ohne++;
    }
  if (!imGrund) return leer("ausserhalb");
  if (ohne === imGrund) return leer("keine-hoehen");
  if (ohne > 0.1 * imGrund) hinweise.push("luecken");
  if (r.grob) hinweise.push("grob");
  if (r.doppelt) hinweise.push("doppelt");
  // Reicht das Gitter weit genug über das Grundstück hinaus?
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const ring of r.grundRinge)
    for (const p of ring) {
      const [x, y] = r.zuGitter(p);
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  const rand = Math.min(minX, minY, r.w - maxX, r.h - maxY) * r.z;
  if (rand < E.randEmpfohlen) hinweise.push("rand-knapp");

  // --- Rechnen ---
  const { baeume: roh, lab } = findeBaeume(r, E);
  const heckenRoh = findeHecken(r, E);
  const haeuschenRoh = findeGartenhaeuser(r, E);

  // --- Bewerten ---
  let hecken = heckenRoh.map((hk) => ({ ...hk, ...bewerteHecke(hk, r, E) }));
  let haeuschen = haeuschenRoh.map((f) => ({ ...f, ...bewerteHaeuschen(f, r) }));
  let baeume = roh.map((b) => ({ ...b, ...bewerteBaum(b, r, E) }));

  // --- Widersprüche auflösen ---
  // Ein Häuschen in einer Baumkrone: Ist der „Baum“ niedrig und das Dach eben,
  // gilt das Häuschen; sonst ist es der untere Teil der Krone.
  const weg = new Set();
  haeuschen = haeuschen.filter((f) => {
    const zaehler = new Map();
    for (const k of f.zellen) if (lab[k]) zaehler.set(lab[k], (zaehler.get(lab[k]) || 0) + 1);
    for (const [L, n] of zaehler) {
      if (n < 0.3 * f.zellen.length) continue;
      const b = baeume.find((t) => t.L === L);
      if (!b) continue;
      if (b.hoehe <= 5.5 && f.sicherheit >= 0.5) weg.add(L);
      else return false;
    }
    return true;
  });
  baeume = baeume.filter((b) => !weg.has(b.L));
  // Ein „Baum“ mitten in einer Hecke ist ein Buckel der Hecke – außer er ist
  // deutlich höher als sie. Umgekehrt ist eine kurze „Hecke“, die kaum länger
  // ist, als die Krone des Baums auf ihr breit ist (höchstens ihr
  // Durchmesser + 1 m), der Fuß dieser Krone: Ein Baum an der Grenze sieht in
  // den Querschnitten oft aus wie ein kurzes, hohes Stück Hecke. Dann fällt
  // die „Hecke“ weg, und der Baum bleibt. (Seit eine Hecke vor etwas viel
  // Höherem endet, bleibt so ein Stück öfter für sich – in Coesfeld hätte es
  // sonst einen echten Baum verdrängt; in Münster-Roxel standen an vier
  // solchen Stücken runde Einzelkronen.)
  const aufHecke = (b, hk) => abstandZuLinie(r.zuUtm(b.spitzeX, b.spitzeY), hk.linie) <= hk.breite / 2 + 0.5 && b.hoehe <= hk.hoehe + 2;
  hecken = hecken.filter((hk) => !baeume.some((b) => aufHecke(b, hk) && hk.laenge <= 2 * b.radius + 1));
  baeume = baeume.filter((b) => !hecken.some((hk) => aufHecke(b, hk)));
  // Ein „Häuschen“ auf einer Hecke ist ein Stück Hecke.
  haeuschen = haeuschen.filter((f) => {
    const p = r.zuUtm(f.cx, f.cy);
    return !hecken.some((hk) => abstandZuLinie(p, hk.linie) <= hk.breite / 2 + 0.5);
  });

  // --- Nur, was den Garten betrifft; Ergebnis in UTM ---
  const punkt = (x, y) => r.zuUtm(x, y).map((v) => runde(v, 0.01));
  // Die Höhe fürs Ergebnis: auf „schritt“ gerundet (hoeheGerundet) – im
  // Rückfall die Mitte der groben Klasse und dazu die Klasse selbst
  // (hoeheStufe).
  const hoeheAus = (v, schritt) => {
    if (!r.grob) return { hoehe: hoeheGerundet(v, schritt) };
    const klasse = grobeKlasse(v, r.stufen);
    return { hoehe: klasse.mitte, hoeheStufe: klasse.spanne };
  };
  const baeumeAus = [];
  for (const b of baeume) {
    const eigener = r.imGrund[b.spitzeK] === 1;
    // Ein Nachbarbaum zählt nur, wenn seine Krone hereinragt.
    if (!eigener && b.flIn < E.nachbarMinFlaeche) continue;
    if (b.sicherheit < E.minSicherheit) continue;
    // An der Grenze: Von der höchsten Stelle bis zur nächsten Zelle jenseits
    // der Grenze ist es höchstens 1 m (gemessen von Zellmitte zu Zellmitte).
    const anGrenze = Math.abs(r.randAbstand[b.spitzeK]) <= 1.0;
    const merkmale = [];
    if (!eigener) merkmale.push("nachbar");
    if (anGrenze) merkmale.push("an-grenze");
    merkmale.push(...b.merkmale);
    baeumeAus.push({
      mitte: punkt(b.cx, b.cy),
      spitze: punkt(b.spitzeX, b.spitzeY),
      radius: runde(b.radius, 0.1),
      ...hoeheAus(b.hoehe, 0.5),
      kronenflaeche: runde(b.flaeche, 0.1),
      imGrundstueck: runde(b.flIn, 0.1),
      sicherheit: b.sicherheit,
      merkmale,
    });
  }
  const heckenAus = hecken
    .filter((hk) => hk.sicherheit >= E.minSicherheit)
    .map((hk) => ({
      linie: hk.linie.map((p) => p.map((v) => runde(v, 0.01))),
      laenge: runde(hk.laenge, 0.1),
      ...hoeheAus(hk.hoehe, 0.1),
      breite: runde(hk.breite, 0.1),
      seite: hk.seite,
      sicherheit: hk.sicherheit,
    }));
  const haeuschenAus = haeuschen
    .filter((f) => f.sicherheit >= E.minSicherheit)
    .map((f) => ({
      ring: f.rechteck.ecken.map(([x, y]) => punkt(x, y)),
      flaeche: runde(f.rechteck.flaeche * r.z * r.z, 0.1),
      ...hoeheAus(f.hoehe, 0.1),
      laenge: runde(f.laenge, 0.1),
      breite: runde(f.breite, 0.1),
      sicherheit: f.sicherheit,
      merkmale: f.merkmale,
    }));
  const nachSicherheit = (a, b) => b.sicherheit - a.sicherheit;
  return {
    baeume: baeumeAus.sort(nachSicherheit),
    hecken: heckenAus.sort(nachSicherheit),
    gartenhaeuser: haeuschenAus.sort(nachSicherheit),
    hinweise,
    ...(E.mitRaster ? { raster: { kronen: lab, w: r.w, h: r.h } } : {}),
  };
}
