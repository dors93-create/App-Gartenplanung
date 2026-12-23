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
//   - Hecken werden nicht mehr als „längliche Flecken“ gesucht (das ergab
//     Fehlfunde an Hauskanten), sondern in Querschnitten entlang jeder
//     Grundstücksseite: Wo ein schmaler Wall von 1 bis 6 m Höhe auf beiden
//     Seiten wieder auf den Boden fällt, steht vermutlich eine Hecke.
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
// an Gärten mit bekanntem Bestand gemessen.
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
  nachbarMinFlaeche: 1, // m² Krone im Grundstück, damit ein Nachbarbaum zählt
  // --- Hecken ---
  heckeMinHoehe: 1.0, // m
  heckeMaxHoehe: 6.5, // m – höher ist eher eine Baumreihe
  heckeMaxBreite: 3.5, // m
  heckeMinLaenge: 3, // m
  heckeAussen: 2.0, // m – so weit wird jenseits der Grenze gesucht …
  heckeInnen: 5.0, // m – … und so weit ins Grundstück hinein
  heckeAbstandHaus: 0.75, // m – direkt an Gebäuden keine Hecke (Hauskante)
  // --- Gartenhäuser ---
  hausMinHoehe: 1.8, // m (darunter: Auto, Mauer, Strauch)
  hausMaxHoehe: 5.0, // m
  hausMinFlaeche: 3, // m²
  hausMaxFlaeche: 40, // m²
  hausAbstandKataster: 0.75, // m – Abstand zu Gebäuden aus dem Kataster
  // --- Allgemein ---
  minSicherheit: 0.3, // schwächere Vorschläge werden nicht gemeldet
  randEmpfohlen: 8, // m – so weit sollte das Gitter über das Grundstück reichen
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
  const info = marker.map((k, i) => {
    const top = G[k];
    // Die Schwelle der Krone gilt für die gemessenen (ungeglätteten) Höhen –
    // sonst würde die Krone doppelt weichgezeichnet und zu klein.
    const x = k % w, y = Math.floor(k / w);
    let topRoh = 0;
    for (const [dx, dy] of [[0, 0], ...NACHBARN8]) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && gueltig[yy * w + xx]) topRoh = Math.max(topRoh, H[yy * w + xx]);
    }
    return {
      k, x, y, top,
      unten: Math.max(E.baumKroneMin, E.baumKroneAnteil * topRoh),
      r2: (kronenRadiusMax(top) / z) ** 2,
      id: i + 1,
    };
  });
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
// Mitten der Querschnitte.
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

function querschnitt(r, E, Gh, px, py, nx, ny, tWerte) {
  const { w, h } = r;
  // Innenkante zweier Flurstücke desselben Gartens: dort keine Grenze.
  const [ax, ay] = r.zuGitter([px - nx * 1.0, py - ny * 1.0]);
  const ai = Math.floor(ax), aj = Math.floor(ay);
  if (ai >= 0 && aj >= 0 && ai < w && aj < h && r.imGrund[aj * w + ai]) return { innenkante: true };
  const n = tWerte.length;
  const hh = new Float32Array(n), art = new Int8Array(n); // art: 1 Wall, 0 Boden, -1 Hindernis
  for (let i = 0; i < n; i++) {
    const [gx, gy] = r.zuGitter([px + nx * tWerte[i], py + ny * tWerte[i]]);
    const v = bilinear(Gh, r.gueltig, w, h, gx, gy);
    const ci = Math.floor(gx), cj = Math.floor(gy);
    const imGitter = ci >= 0 && cj >= 0 && ci < w && cj < h;
    const dHaus = imGitter ? r.abstandHaus[cj * w + ci] : 0;
    hh[i] = v;
    if (!Number.isFinite(v) || !imGitter) art[i] = -1;
    else if (dHaus < E.heckeAbstandHaus) art[i] = -1;
    else if (v < E.heckeMinHoehe) art[i] = 0;
    else if (v <= E.heckeMaxHoehe + 0.5) art[i] = 1;
    else art[i] = -1; // höher: Baumkrone
  }
  // Wälle suchen: zusammenhängende 1er, davor und dahinter Boden (0)
  let best = null;
  for (let i = 0; i < n; i++) {
    if (art[i] !== 1) continue;
    let j = i;
    while (j + 1 < n && art[j + 1] === 1) j++;
    const ok = i > 0 && j < n - 1 && art[i - 1] === 0 && art[j + 1] === 0;
    if (ok) {
      let hmax = 0;
      for (let t = i; t <= j; t++) hmax = Math.max(hmax, hh[t]);
      // Breite und Mitte auf halber Höhe des Walls (die Kanten sind weich)
      let a = -1, b = -1;
      for (let t = i; t <= j; t++)
        if (hh[t] >= hmax / 2) {
          if (a < 0) a = t;
          b = t;
        }
      const quer = tWerte[1] - tWerte[0];
      const breite = (b - a + 1) * quer;
      const mitte = (tWerte[a] + tWerte[b]) / 2;
      if (hmax >= E.heckeMinHoehe + 0.1 && hmax <= E.heckeMaxHoehe && breite <= E.heckeMaxBreite && breite >= 0.4) {
        if (!best || Math.abs(mitte) < Math.abs(best.mitte)) best = { mitte, breite, hmax };
      }
    }
    i = j;
  }
  return best;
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
      // Ketten bilden: Lücken bis 1 m, Sprünge der Mitte bis 0,75 m
      let kette = null, luecke = 0;
      const schliesse = () => {
        if (kette && kette.length * schritt >= E.heckeMinLaenge - 1e-9) ketten.push(kette);
        kette = null;
        luecke = 0;
      };
      for (const q of st) {
        if (!q) {
          if (kette && ++luecke > 2) schliesse();
          continue;
        }
        const letzte = kette && kette[kette.length - 1];
        if (letzte && Math.abs(q.mitte - letzte.mitte) > 0.75) schliesse();
        if (!kette) kette = [];
        luecke = 0;
        kette.push({ ...q, nx, ny });
      }
      schliesse();
    }
    // Ketten an einer Ecke verbinden (Hecke über Eck)
    const alle = [];
    for (const ketten of kettenJeSeite) for (const k of ketten) alle.push(k);
    const punktVon = (q, mitte) => [q.px + q.nx * mitte, q.py + q.ny * mitte];
    const verbunden = [];
    for (const k of alle) {
      const vorher = verbunden[verbunden.length - 1];
      if (vorher) {
        const ende = vorher[vorher.length - 1], anfang = k[0];
        const d = Math.hypot(...[0, 1].map((i) => punktVon(ende, ende.mitte)[i] - punktVon(anfang, anfang.mitte)[i]));
        if (d <= 2.0) {
          vorher.push(...k);
          continue;
        }
      }
      verbunden.push(k.slice());
    }
    if (verbunden.length > 1) {
      // Ring geschlossen: letzte Kette mit der ersten verbinden?
      const a = verbunden[verbunden.length - 1], b = verbunden[0];
      const ende = a[a.length - 1], anfang = b[0];
      const d = Math.hypot(...[0, 1].map((i) => punktVon(ende, ende.mitte)[i] - punktVon(anfang, anfang.mitte)[i]));
      if (d <= 2.0 && a !== b) {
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
      hecken.push({ linie, laenge, hoehe, breite, mitte, streuung, querschnitte: k.length });
    }
  }
  return hecken;
}

// Sicherheit einer Hecke – und wo sie steht („seite“): Liegt ihre Mitte
// mehr als 0,5 m innen, steht sie auf der eigenen Seite („innen“), mehr als
// 0,5 m außen beim Nachbarn („aussen“), sonst auf der Grenze („grenze“).
function bewerteHecke(hk, r) {
  let s = linear(hk.laenge, 3, 0.45, 10, 0.85);
  if (hk.breite > 2.5) s *= 0.85;
  if (hk.breite < 0.75) s *= 0.8;
  if (hk.streuung > 0.3 * hk.hoehe) s *= 0.85;
  if (hk.hoehe < 1.4) s *= 0.8;
  if (r.grob) s *= 0.9;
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
  const hecken = heckenRoh.map((hk) => ({ ...hk, ...bewerteHecke(hk, r) }));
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
  // deutlich höher als sie.
  baeume = baeume.filter((b) => {
    const p = r.zuUtm(b.spitzeX, b.spitzeY);
    return !hecken.some((hk) => abstandZuLinie(p, hk.linie) <= hk.breite / 2 + 0.5 && b.hoehe <= hk.hoehe + 2);
  });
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
