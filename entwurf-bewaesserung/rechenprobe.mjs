// =========================================================================
// Rechenprobe Bewässerung (25.12.2026, zweite Fassung nach der Prüfung) –
// nur Rechnen, kein Netz, nicht in der App. Prüft die STANDARD-Werte und
// Regeln, die bauplan.md vorschlägt, am erfundenen „Beispielgarten“
// (20 m × 32 m, wie die Skizzen von Schritt 5 und der Teil „darstellung“)
// und an weiteren erfundenen Rasenformen. Meter; x nach Osten, y nach
// SÜDEN (wie auf dem Bildschirm); Winkel im Uhrzeigersinn ab Osten.
//
// Neu in der zweiten Fassung (Funde der Prüfung, bauplan.md 1.3 und 3.3):
//   – Wasser bei Betriebsdruck statt bei offenem Hahn (Festlegung E),
//   – Typwahl nach Breite, Wasser, Druck und Boden (W8 typWahl),
//   – Zonen als lineare Aufteilung, Schnitte bevorzugt zwischen Reihen (W4),
//   – Laufzeiten aus den Zielzellen jeder Zone, abgestimmt mit dem Wasser
//     der Nachbarzonen (W3 „Abstimmen“),
//   – Rhythmus gegen die längste Lücke, Liter aus den echten Terminen,
//     „alle 2 Tage“ als Intervall über zwei Wochen (W3 wochenplan),
//   – Durchgänge aus Gabe und Pfützen-Vorrat (Zyklus und Pause),
//   – Bedarf je Beet (Gemüse durstig, Stauden mittel), Regenrate des
//     Tropfrohrs aus der Rohrlänge, Hecken-Deckel in l je m,
//   – Rest-Rasen mit Loch und schräger Grenze, Hauptrichtung in Metern.
//
// Aufruf: node rechenprobe.mjs  (Ausgabe auch in rechenprobe-ergebnis.txt)
// =========================================================================
import fs from "node:fs";

const zeilen = [];
const log = (...a) => { const s = a.join(" "); zeilen.push(s); console.log(s); };
const r0 = (x) => Math.round(x);
const r1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");
const tsd = (x) => Math.round(x).toLocaleString("de-DE");
// Anzeige für die Nutzerin (Fund „Zahlen genauer, als die Annahmen tragen“):
// Minuten auf 5, Liter je m² ganz, Liter je Woche auf 100.
const minAnzeige = (m) => Math.max(5, Math.round(m / 5) * 5);
const lm2Anzeige = (x) => Math.round(x);
const literAnzeige = (x) => (Math.round(x / 100) * 100).toLocaleString("de-DE");

// ---------------------------------------------------------------- STANDARD
// (dieselben Zahlen wie bauplan.md, Abschnitte 3.1, 3.3, 3.4 und 3.8)
export const STANDARD = {
  et0: { normal: 3.5, hitze: 5.5 }, // mm/Tag in einer Trockenwoche (Annahme NRW)
  kc: { rasen: 0.8, durstig: 1.0, mittel: 0.5, genuegsam: 0.25 },
  sonne: { sonnig: 1.0, halbschattig: 0.8, schattig: 0.6 }, // Annahme
  mulch: 0.85, // Annahme
  nfk: { sand: 10, lehmsand: 17, schluff: 24, lehm: 20, ton: 15 }, // mm je dm
  versickerung: { sand: 25, lehmsand: 15, schluff: 8, lehm: 7, ton: 3 }, // mm/h, Annahme
  wurzel: { rasen: 2, durstig: 2, mittel: 3, genuegsam: 3, hecke: 5 }, // dm, Annahme
  gabeAnteil: 0.5,
  gabeHoechstensMm: { rasen: 20, beet: 25 }, // l/m² je Gabe (LWG)
  heckeGabeHoechstensLJeM: 30, // l je laufendem Meter Hecke (Recherche: 20–30 l je m)
  // Rhythmen: mittlerer Abstand (für die Liter) und längste Lücke (für den Speicher)
  rhythmen: [
    { tage: 7, luecke: 7, text: "1 × je Woche" },
    { tage: 3.5, luecke: 4, text: "2 × je Woche" }, // Mo/Do: Lücken 3 und 4 Tage
    { tage: 2, luecke: 2, text: "alle 2 Tage" }, // Intervall am Steuergerät, über zwei Wochen 7 Termine
    { tage: 1, luecke: 1, text: "täglich" },
  ],
  fensterMin: 240, // 4 bis 8 Uhr
  // Wasser: Fließdruck, der am Hahn bleiben muss (Düse + rund 0,7 bar für
  // Ventil, Rohr, Rückflusssicherung; DVS: 2,8 + 0,7 bar bei Rotordüsen)
  druckAmHahnBar: { rotorduese: 3.5, rotordueseKurz: 3.5, getrieberegner: 3.5, spruehregner: 2.8, streifenduese: 2.8, tropfrohr: 1.5 },
  ohneDruckAnteil: 0.5, // nur Eimer-Test bei offenem Hahn, Druck unbekannt (grob, Annahme)
  ohneMessungLMin: 12, // gar nicht gemessen (Annahme: die Hälfte von rund 25 l/min am Hahn)
  du: { spruehregner: 0.55, rotorduese: 0.7, rotordueseKurz: 0.7, getrieberegner: 0.7, streifenduese: 0.55, tropfrohr: 0.85 },
  pr: { spruehregner: 40, rotorduese: 10, rotordueseKurz: 20, getrieberegner: 13 }, // mm/h, angeglichen
  rMax: { spruehregner: 4.5, rotorduese: 7.5, rotordueseKurz: 3.5, getrieberegner: 10 },
  rMin: { spruehregner: 1.5, rotorduese: 2.5, rotordueseKurz: 1.8, getrieberegner: 5 },
  tropf: { abstand: 0.33, lh: 1.6, reihe: 0.33, rand: 0.15 },
  pfuetzeMm: 2, // so viel darf je Durchgang auf dem Boden stehen (Annahme, ebener Rasen)
  durchgaengeHoechstens: 6, // mehr: Hinweis „Der Boden schluckt zu langsam“ (Annahme)
  pauseMin: 30,
  zugabe: 1.1, // 10 % Zugabe auf Längen
  // Typwahl (W8): kleine, verwinkelte Fläche – nur dann Sprühregner (Annahme)
  kleinVerwinkelt: { flaecheBisM2: 30, breiteBisM: 4 },
};
const S = STANDARD;
const zuschlag = (du) => 1 / (0.4 + 0.6 * du);
const tropfLhJeM = S.tropf.lh / S.tropf.abstand;

// ---------------------------------------------------------------- Wasser (W3, Festlegung E)
// Modell (Annahme): Die Verluste vor dem Hahn wachsen mit dem Quadrat des
// Durchflusses; bei ganz offenem Hahn bleibt am Auslauf (fast) kein Druck.
// Dann gilt Q(p) = Q_gemessen · √((p_ruhe − p) / (p_ruhe − p_gemessen)).
function nutzbarLMin(q, druckAmHahn) {
  if (q.pumpe) return Math.min(q.pumpe.lMinBei35, q.nachspeisungLMin ?? q.offenLMin ?? Infinity); // Trennstation
  if (q.gedrosseltLMin != null) {
    if (q.ruhedruckBar) return q.gedrosseltLMin * Math.sqrt(Math.max(0, q.ruhedruckBar - druckAmHahn) / (q.ruhedruckBar - q.beiBar));
    return druckAmHahn <= q.beiBar + 1e-9 ? q.gedrosseltLMin : null; // mehr Druck nötig als gemessen: unbekannt
  }
  if (q.offenLMin != null && q.ruhedruckBar != null) return q.offenLMin * Math.sqrt(Math.max(0, q.ruhedruckBar - druckAmHahn) / q.ruhedruckBar);
  if (q.offenLMin != null) return q.offenLMin * S.ohneDruckAnteil;
  return S.ohneMessungLMin;
}

// ---------------------------------------------------------------- Geometrie
const rechteck = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
function inRing([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// Fläche mit Löchern: ringe[0] außen, weitere Ringe Löcher (gerade–ungerade)
const innen = (p, ringe) => ringe.reduce((d, r) => (inRing(p, r) ? !d : d), false);
function abstandZuRand([x, y], ringe) {
  let best = Infinity;
  for (const ring of ringe) for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}
const flaecheRing = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const flaeche = (ringe) => flaecheRing(ringe[0]) - ringe.slice(1).reduce((s, r) => s + flaecheRing(r), 0);
const winkelVon = (dx, dy) => ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
function imSektor(dx, dy, mitte, oeffnung) {
  if (oeffnung >= 359.9) return true;
  const d = Math.abs(((winkelVon(dx, dy) - mitte + 540) % 360) - 180);
  return d <= oeffnung / 2 + 1e-9;
}
// Hauptrichtung in METERN (Fund: formen.js hauptrichtungen rechnet mit
// Schwellen in Bildpunkten): längengewichtete Kantenrichtung modulo 90°.
function hauptrichtungM(ring) {
  let c = 0, s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, by - ay), w = Math.atan2(by - ay, bx - ax);
    c += l * Math.cos(4 * w); s += l * Math.sin(4 * w);
  }
  let g = (Math.atan2(s, c) / 4) * 180 / Math.PI; // −45 … 45
  return Math.abs(g) < 1e-9 ? 0 : g;
}

// ---------------------------------------------------------------- Regnervorschlag (W8, vereinfacht)
// Ecken (Viertel- oder 270°-Kreis), Kanten (Halbkreis), innen (Vollkreis) –
// „Kopf an Kopf“: Abstand höchstens die Wurfweite. Ohne „Lücken füllen“.
// Ringe achsparallel (die Hauptrichtung dreht im Bau vorher alles gerade).
function regnerVorschlag(ringe, typ) {
  const aussen = ringe[0];
  const xs = aussen.map((p) => p[0]), ys = aussen.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const lx = x1 - x0, ly = y1 - y0, rMax = S.rMax[typ];
  const sx = lx / Math.ceil(lx / rMax - 1e-9), sy = ly / Math.ceil(ly / rMax - 1e-9);
  const R = Math.max(sx, sy);
  const regner = [];
  const nahAnRegner = (p, d) => regner.some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < d);
  for (const ring of ringe) {
    const n = ring.length;
    for (let i = 0; i < n; i++) { // Ecken: der Winkel, den der Rasen dort hat
      const a = ring[(i + n - 1) % n], b = ring[i], c = ring[(i + 1) % n];
      const w1 = winkelVon(a[0] - b[0], a[1] - b[1]), w2 = winkelVon(c[0] - b[0], c[1] - b[1]);
      let innenW = (w1 - w2 + 360) % 360, mitte = w2 + innenW / 2;
      const probe = [b[0] + 0.01 * Math.cos((mitte * Math.PI) / 180), b[1] + 0.01 * Math.sin((mitte * Math.PI) / 180)];
      if (!innen(probe, ringe)) { innenW = 360 - innenW; mitte = w2 - innenW / 2; }
      if (Math.abs(innenW - 180) < 20) continue; // keine Ecke
      regner.push({ p: b, mitte: (mitte + 360) % 360, oeffnung: Math.round(innenW / 5) * 5, art: innenW > 180 ? "innenecke" : "ecke" });
    }
    for (let i = 0; i < n; i++) { // Kanten
      const a = ring[i], b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const teile = Math.ceil(L / R - 1e-9), w = winkelVon(b[0] - a[0], b[1] - a[1]);
      for (let k = 1; k < teile; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / teile, a[1] + ((b[1] - a[1]) * k) / teile];
        let mitte = w + 90;
        const probe = [p[0] + 0.01 * Math.cos((mitte * Math.PI) / 180), p[1] + 0.01 * Math.sin((mitte * Math.PI) / 180)];
        if (!innen(probe, ringe)) mitte = w - 90;
        regner.push({ p, mitte: (mitte + 360) % 360, oeffnung: 180, art: "kante" });
      }
    }
  }
  for (let gx = x0 + sx; gx < x1 - 1e-6; gx += sx) for (let gy = y0 + sy; gy < y1 - 1e-6; gy += sy) { // innen (Gitter)
    const p = [gx, gy];
    if (!innen(p, ringe) || abstandZuRand(p, ringe) < 0.5 * Math.min(sx, sy) || nahAnRegner(p, 0.5 * R)) continue;
    regner.push({ p, mitte: 0, oeffnung: 360, art: "innen" });
  }
  // Kürzen (T8): höchstens 0,5 m über die Zielfläche hinaus, um höchstens 25 %
  for (const r of regner) {
    let frei = Infinity;
    const halb = r.oeffnung >= 360 ? 180 : r.oeffnung / 2 - 2; // Schenkel 2° nach innen
    for (let a = -halb; a <= halb + 1e-9; a += 5) frei = Math.min(frei, strahl(r.p, r.mitte + a, ringe));
    r.R = Math.max(0.75 * R, Math.min(R, frei + 0.5));
  }
  // Durchfluss: angeglichene Düsen, Q(voll) = PR · R², Q = Q(voll) · θ/360
  for (const r of regner) { r.lh = (S.pr[typ] * r.R * r.R * r.oeffnung) / 360; r.typ = typ; }
  return { regner, R, sx, sy };
}
function strahl(p, a, ringe) { // Weg vom Punkt p in Richtung a bis zum nächsten Rand
  const dx = Math.cos((a * Math.PI) / 180), dy = Math.sin((a * Math.PI) / 180);
  let best = Infinity;
  for (const ring of ringe) for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
    const ex = bx - ax, ey = by - ay, nenner = dx * ey - dy * ex;
    if (Math.abs(nenner) < 1e-12) continue;
    const t = ((ax - p[0]) * ey - (ay - p[1]) * ex) / nenner, u = ((ax - p[0]) * dy - (ay - p[1]) * dx) / nenner;
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, t);
  }
  return best;
}

// ---------------------------------------------------------------- Abdeckung (W2, vereinfacht)
// Dreiecksprofil: p(d) = p0 · (1 − d/R), Q = p0 · (θ/360) · π R² / 3.
// Raster um die Zielfläche; je Zelle die mm/h jeder Gruppe (Zone) für sich.
function raster(ringe, zelle = 0.25, rand = 9) {
  const xs = ringe[0].map((p) => p[0]), ys = ringe[0].map((p) => p[1]);
  const x0 = Math.min(...xs) - rand, y0 = Math.min(...ys) - rand;
  const nx = Math.ceil((Math.max(...xs) - Math.min(...xs) + 2 * rand) / zelle), ny = Math.ceil((Math.max(...ys) - Math.min(...ys) + 2 * rand) / zelle);
  const ziel = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (innen([x0 + (i + 0.5) * zelle, y0 + (j + 0.5) * zelle], ringe)) ziel[j * nx + i] = 1;
  return { x0, y0, nx, ny, zelle, ziel };
}
function feld(rs, regner) {
  const { x0, y0, nx, ny, zelle } = rs, p = new Float64Array(nx * ny), anzahl = new Uint8Array(nx * ny);
  for (const r of regner) {
    const p0 = (3 * r.lh) / ((r.oeffnung / 360) * Math.PI * r.R * r.R); // l/h je m² = mm/h
    const i0 = Math.max(0, Math.floor((r.p[0] - r.R - x0) / zelle)), i1 = Math.min(nx - 1, Math.ceil((r.p[0] + r.R - x0) / zelle));
    const j0 = Math.max(0, Math.floor((r.p[1] - r.R - y0) / zelle)), j1 = Math.min(ny - 1, Math.ceil((r.p[1] + r.R - y0) / zelle));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = x0 + (i + 0.5) * zelle - r.p[0], dy = y0 + (j + 0.5) * zelle - r.p[1], d = Math.hypot(dx, dy);
      if (d >= r.R || !imSektor(dx, dy, r.mitte, r.oeffnung)) continue;
      p[j * nx + i] += p0 * (1 - d / r.R); anzahl[j * nx + i]++;
    }
  }
  return { p, anzahl };
}
function abdeckung(ringe, regner, { zelle = 0.25, loecherZaehlen = false } = {}) {
  const rs = raster(ringe, zelle), { p, anzahl } = feld(rs, regner);
  let summe = 0, n = 0, daneben = 0, gesamt = 0, aufsLoch = 0;
  for (let k = 0; k < p.length; k++) {
    gesamt += p[k];
    if (rs.ziel[k]) { summe += p[k]; n++; } else {
      daneben += p[k];
      if (loecherZaehlen) { const i = k % rs.nx, j = (k - i) / rs.nx; if (ringe.slice(1).some((r) => inRing([rs.x0 + (i + 0.5) * rs.zelle, rs.y0 + (j + 0.5) * rs.zelle], r))) aufsLoch += p[k]; }
    }
  }
  const mittel = summe / n, werte = [];
  const stufen = { kaum: 0, wenig: 0, passt: 0, mehr: 0, viel: 0, nichtErreicht: 0 };
  for (let k = 0; k < p.length; k++) if (rs.ziel[k]) werte.push(p[k]);
  werte.sort((a, b) => a - b);
  const median = werte[Math.floor(werte.length / 2)];
  for (let k = 0; k < p.length; k++) if (rs.ziel[k]) {
    const v = p[k] / median; // T5: Bezug Median
    if (anzahl[k] === 0) stufen.nichtErreicht++;
    stufen[v < 0.5 ? "kaum" : v < 0.8 ? "wenig" : v <= 1.25 ? "passt" : v <= 1.6 ? "mehr" : "viel"]++;
  }
  for (const s in stufen) stufen[s] = (100 * stufen[s]) / n;
  return { mittel, median, stufen, danebenAnteil: (100 * daneben) / gesamt, aufsLochAnteil: (100 * aufsLoch) / gesamt, zellen: n, zelleM2: zelle * zelle };
}

// ---------------------------------------------------------------- Zonen (W4)
// Lineare Aufteilung: Regner entlang der langen Achse ordnen (Reihen), dann
// für die kleinste Zahl k ≥ ⌈Summe ÷ nutzbar⌉ die Schnitte so legen, dass die
// größte Zone möglichst klein ist und höchstens das nutzbare Wasser braucht.
// Bei gleich guten Teilungen: möglichst wenige Reihen zerschneiden.
// (Erste Fassung: gierig – bei 14 l/min kam sie auf 9 Zonen statt 4, werkstatt-bw/einarbeiten/pruef-zonen.mjs.)
function zonenTeilen(regner, nutzbarLh, achse = 1) {
  const geordnet = [...regner].sort((a, b) => a.p[achse] - b.p[achse] || a.p[1 - achse] - b.p[1 - achse]);
  const n = geordnet.length, summe = geordnet.reduce((s, r) => s + r.lh, 0);
  if (geordnet.some((r) => r.lh > nutzbarLh)) return null; // ein Regner allein zu groß
  const reiheVon = geordnet.map((r) => r.p[achse].toFixed(2));
  // Dynamische Programmierung (statt alle Schnitte durchzuprobieren): bester[k][i] =
  // beste Teilung der ersten i Regner in k Zonen – erst wenige zerschnittene
  // Reihen, dann die kleinste größte Zone. Rechenaufwand Zonen × Regner².
  const praefix = [0];
  for (const r of geordnet) praefix.push(praefix[praefix.length - 1] + r.lh);
  const schnittKostet = (c) => (c > 0 && c < n && reiheVon[c] === reiheVon[c - 1] ? 1 : 0);
  const besser = (a, b) => !b || a.zerschnitten < b.zerschnitten || (a.zerschnitten === b.zerschnitten && a.gr < b.gr - 1e-6);
  for (let k = Math.max(1, Math.ceil(summe / nutzbarLh - 1e-9)); k <= n; k++) {
    const bester = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(null));
    bester[0][0] = { zerschnitten: 0, gr: 0, von: -1 };
    for (let zk = 1; zk <= k; zk++) for (let i = zk; i <= n; i++) for (let j = zk - 1; j < i; j++) {
      const vor = bester[zk - 1][j], s = praefix[i] - praefix[j];
      if (!vor || s > nutzbarLh + 1e-6) continue;
      const neu = { zerschnitten: vor.zerschnitten + schnittKostet(j), gr: Math.max(vor.gr, s), von: j };
      if (besser(neu, bester[zk][i])) bester[zk][i] = neu;
    }
    if (bester[k][n]) {
      const grenzen = [n];
      for (let zk = k, i = n; zk > 0; zk--) { i = bester[zk][i].von; grenzen.unshift(i); }
      return grenzen.slice(0, -1).map((g, zz) => geordnet.slice(g, grenzen[zz + 1]));
    }
  }
  return geordnet.map((r) => [r]);
}

// ---------------------------------------------------------------- Wasserbedarf (W3)
function rhythmus(gabeMax, td) {
  return S.rhythmen.find((r) => td * r.luecke <= gabeMax + 1e-9) ?? S.rhythmen[S.rhythmen.length - 1];
}
// Durchgänge (Zyklus und Pause): je Durchgang darf höchstens der
// Pfützen-Vorrat auf dem Boden stehen: g_durchgang = Rate · Vorrat ÷ (Rate − Versickerung)
function durchgaenge(aufgebrachtMm, rateMmH, boden) {
  const iv = S.versickerung[boden];
  if (rateMmH <= iv) return { n: 1, jeMm: aufgebrachtMm, zuLangsam: false };
  const jeMm = (rateMmH * S.pfuetzeMm) / (rateMmH - iv);
  const n = Math.ceil(aufgebrachtMm / jeMm - 1e-9);
  return { n, jeMm, zuLangsam: n > S.durchgaengeHoechstens };
}
function bedarf({ ziel, bedarf, sonne, mulch = false, boden, heckeBreiteM = 1 }, et0) {
  const td = et0 * S.kc[bedarf] * S.sonne[sonne] * (mulch ? S.mulch : 1); // mm/Tag
  const wurzel = ziel === "beet" ? S.wurzel[bedarf] : S.wurzel[ziel];
  const speicher = S.nfk[boden] * wurzel;
  const deckel = ziel === "hecke" ? S.heckeGabeHoechstensLJeM / heckeBreiteM : S.gabeHoechstensMm[ziel];
  const gabeMax = Math.min(S.gabeAnteil * speicher, deckel);
  const rh = rhythmus(gabeMax, td);
  const gabe = td * rh.tage; // die Woche ist im Mittel gedeckt; die längste Lücke trägt der Speicher
  return { td, speicher, deckel, gabeMax, rh, gabe, malJeWoche: 7 / rh.tage };
}

// Wochenplan über ZWEI Wochen (14 Morgen): „1 ×“ und „2 ×“ je Woche als feste
// Wochentage, „alle 2 Tage“ als Intervall (Tag d, d+2, …), „täglich“ jeden Tag.
// Gierig: längste Zone zuerst, je Zone das Muster, bei dem der vollste Morgen
// am leersten bleibt. Durchgänge einer Zone laufen in den Pausen der anderen
// (Steuergeräte „Zyklus und Pause“) – gezählt wird nur die Laufzeit.
const MUSTER = {
  7: [0, 1, 2, 3, 4, 5, 6].map((d) => [d, d + 7]),
  3.5: [[0, 3], [1, 4], [2, 5], [3, 6], [0, 4], [1, 5], [2, 6]].map((m) => [...m, ...m.map((d) => d + 7)]), // je Lücke 3 und 4
  2: [[0, 2, 4, 6, 8, 10, 12], [1, 3, 5, 7, 9, 11, 13]],
  1: [Array.from({ length: 14 }, (_, d) => d)],
};
function wochenplanEinmal(zonen) {
  const tage = Array.from({ length: 14 }, () => ({ min: 0, zonen: [] }));
  // Wenig bewegliche Zonen zuerst (täglich, dann „alle 2 Tage“), sonst die längste zuerst
  for (const z of [...zonen].sort((a, b) => MUSTER[a.abstand].length - MUSTER[b.abstand].length || b.minuten - a.minuten)) {
    let best = null;
    for (const m of MUSTER[z.abstand]) {
      const voll = Math.max(...m.map((t) => tage[t].min + z.minuten));
      if (!best || voll < best.voll - 1e-9) best = { m, voll };
    }
    for (const t of best.m) { tage[t].min += z.minuten; tage[t].zonen.push(z.nr); }
  }
  return tage;
}
// Passt ein Morgen nicht ins Fenster, bekommt die Zone mit der längsten
// Einzelgabe den nächstkürzeren Rhythmus (halbe Gabe, doppelt so oft – die
// Woche bleibt gleich); höchstens so oft, wie es Zonen gibt. Was danach noch
// nicht passt, meldet der Hinweis „Passt nicht in den Morgen“.
function wochenplan(zonen) {
  const kuerzer = { 7: 3.5, 3.5: 2, 2: 1 }, geaendert = [];
  let tage = wochenplanEinmal(zonen);
  for (let i = 0; i < zonen.length && Math.max(...tage.map((t) => t.min)) > S.fensterMin; i++) {
    const z = [...zonen].filter((q) => kuerzer[q.abstand]).sort((a, b) => b.minuten - a.minuten)[0];
    if (!z) break;
    geaendert.push({ nr: z.nr, von: z.abstand, nach: kuerzer[z.abstand] });
    z.minuten = (z.minuten * kuerzer[z.abstand]) / z.abstand; z.abstand = kuerzer[z.abstand];
    tage = wochenplanEinmal(zonen);
  }
  tage.geaendert = geaendert;
  return tage;
}
const TAGNAMEN = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const wocheText = (tage, w) => tage.slice(7 * w, 7 * w + 7).map((t, i) => `${TAGNAMEN[i]} ${t.zonen.length ? "Z" + t.zonen.join("+") + " " + r0(t.min) + " min" : "–"}`).join(" · ");

// ---------------------------------------------------------------- Mäander (W5, vereinfacht)
function maeander(bx, by) { // Beet bx × by m, Reihen entlang der längeren Seite
  const lang = Math.max(bx, by), kurz = Math.min(bx, by);
  const reihen = Math.floor((kurz - 2 * S.tropf.rand) / S.tropf.reihe + 1e-9) + 1;
  return { reihen, laenge: reihen * (lang - 2 * S.tropf.rand) + (reihen - 1) * S.tropf.reihe };
}

// =================================================================== Probe 1: Wasser am Hahn
log("== Wasser am Hahn (Festlegung E) – erfunden ==");
const EIMER = { liter: 10, sekunden: 20 };
const offenLMin = (EIMER.liter / EIMER.sekunden) * 60;
const HAHN_A = { art: "hahn", offenLMin, ruhedruckBar: 4.5 };
const nutzbar = nutzbarLMin(HAHN_A, S.druckAmHahnBar.rotorduese), nutzbarLh = nutzbar * 60;
log(`Eimer-Test bei offenem Hahn: 10 l in ${EIMER.sekunden} s = ${r1(offenLMin)} l/min; Ruhedruck 4,5 bar (Manometer am zugedrehten Hahn)`);
log(`  nutzbar bei 3,5 bar am Hahn (Rotordüse 2,8 bar + 0,7 bar Verlust): ${r1(nutzbar)} l/min = ${r0(nutzbarLh)} l/h (${r0((100 * nutzbar) / offenLMin)} % des Eimer-Tests)`);
log(`  bei 2,8 bar (Sprühregner 2,1 + 0,7): ${r1(nutzbarLMin(HAHN_A, 2.8))} l/min · bei 1,5 bar (Tropfrohr): ${r1(nutzbarLMin(HAHN_A, 1.5))} l/min`);
log("  Ruhedruck → nutzbar bei 3,5 bar (aus 30 l/min offen): " + [3, 3.5, 4, 4.5, 5, 6].map((p) => `${r1(p)} bar ${r1(nutzbarLMin({ offenLMin, ruhedruckBar: p }, 3.5))}`).join(" · "));
log(`  80 % des Eimer-Tests (die erste Fassung) setzten ${r1(3.5 / (1 - 0.8 ** 2))} bar Ruhedruck voraus.`);
log(`  ohne Druckangabe: ${r0(S.ohneDruckAnteil * 100)} % = ${r1(nutzbarLMin({ offenLMin }, 3.5))} l/min (grob); ganz ohne Messung ${S.ohneMessungLMin} l/min (geschätzt)`);
log(`  gedrosselt gemessen (Messgerät, 3,5 bar am Manometer): so gemessen = nutzbar; z. B. 10 l in 42 s → ${r1(nutzbarLMin({ gedrosseltLMin: 600 / 42, beiBar: 3.5 }, 3.5))} l/min`);
const TRENN = { art: "trennstation", pumpe: { lMinBei35: 50 }, offenLMin }; // Pumpe: Annahme, Datenblatt eintragen
log(`  mit Trennstation (Kategorie 5): Pumpe 50 l/min bei 3,5 bar (Annahme), Nachspeisung ≈ Eimer-Test offen ${r1(offenLMin)} → nutzbar ${r1(nutzbarLMin(TRENN, 3.5))} l/min`);
log(`  Ruhedruck 3,2 bar: Rotordüse ${r1(nutzbarLMin({ offenLMin, ruhedruckBar: 3.2 }, 3.5))} l/min (geht nicht), Sprühregner ${r1(nutzbarLMin({ offenLMin, ruhedruckBar: 3.2 }, 2.8))} l/min`);

// =================================================================== Probe 2: Typwahl (W8)
// Regel (bauplan.md 3.8): Breite < 1,8 m → Streifendüse, wenn Wasser und Boden
// sie tragen, sonst Tropfrohr; 1,8–2,5 m → Rotordüse kurz; ab 2,5 m Rotordüse;
// Getrieberegner nur ab 300 m² und 12 m Breite UND wenn ein Vollkreis allein
// ins nutzbare Wasser passt; Sprühregner nur für kleine, verwinkelte Flächen,
// wenn Wasser und Boden sie tragen. Reicht der Druck nicht für Rotordüsen:
// Sprühregner (2,8 bar) oder Tropfrohr.
function waehleTyp({ breite, laenge, flaeche: a, verwinkelt = false }, quelle, boden) {
  const gruende = [];
  const nutz = (typ) => nutzbarLMin(quelle, S.druckAmHahnBar[typ]);
  const traegtBoden = (typ) => { // Rasen-Gabe auf diesem Boden in höchstens 6 Durchgängen?
    const b = bedarf({ ziel: "rasen", bedarf: "rasen", sonne: "sonnig", boden }, S.et0.normal);
    return !durchgaenge(b.gabe * zuschlag(S.du[typ]), S.pr[typ] ?? 40, boden).zuLangsam;
  };
  if (breite < 1.8) {
    const q = (40 * 1.2 * Math.min(laenge, 9.2)) / 60; // l/min einer Streifendüse
    if (laenge <= 9.2 && nutz("streifenduese") >= q && traegtBoden("streifenduese")) return { typ: "streifenduese", gruende: ["schmaler Streifen"] };
    return { typ: "tropfrohr", gruende: ["schmaler Streifen, Streifendüse passt nicht"] };
  }
  const rotorGeht = (nutz("rotorduese") ?? 0) > 0;
  if (!rotorGeht) gruende.push("Druck reicht nicht für Rotordüsen");
  if (breite < 2.5 && rotorGeht) return { typ: "rotordueseKurz", gruende: ["schmal (1,8–2,5 m)"] };
  if (rotorGeht && a >= 300 && breite >= 12) {
    const vollLMin = (S.pr.getrieberegner * S.rMax.getrieberegner ** 2) / 60;
    if (vollLMin <= nutz("getrieberegner")) return { typ: "getrieberegner", gruende: [`groß; ein Vollkreis (${r1(vollLMin)} l/min) passt ins nutzbare Wasser`] };
    gruende.push(`ein Getrieberegner allein (${r1(vollLMin)} l/min) bräuchte mehr als nutzbar (${r1(nutz("getrieberegner"))})`);
  }
  const klein = a <= S.kleinVerwinkelt.flaecheBisM2 && breite <= S.kleinVerwinkelt.breiteBisM && verwinkelt;
  if ((klein || !rotorGeht) && (nutz("spruehregner") ?? 0) > 0 && traegtBoden("spruehregner")) return { typ: "spruehregner", gruende: [...gruende, klein ? "klein und verwinkelt" : "weniger Druck nötig"] };
  if (rotorGeht) return { typ: "rotorduese", gruende: gruende.length ? gruende : ["Regelfall ab 2,5 m Breite"] };
  return { typ: "tropfrohr", gruende: [...gruende, "Sprühregner: Boden schluckt zu langsam oder kein Wasser"] };
}
log("\n== Typwahl (W8) ==");
const RASEN = [rechteck(2, 13.5, 17, 31)];
for (const [name, f, q, boden] of [
  ["Beispiel-Rasen 15 × 17,5 m, Hahn 4,5 bar", { breite: 15, laenge: 17.5, flaeche: 262.5 }, HAHN_A, "lehmsand"],
  ["Reihenhaus-Rasen 6 × 12 m", { breite: 6, laenge: 12, flaeche: 72 }, HAHN_A, "lehmsand"],
  ["großer Rasen 30 × 24 m, Hahn 4,5 bar", { breite: 24, laenge: 30, flaeche: 720 }, HAHN_A, "lehmsand"],
  ["großer Rasen 30 × 24 m, Trennstation", { breite: 24, laenge: 30, flaeche: 720 }, TRENN, "lehmsand"],
  ["Rasenstreifen 1,2 × 8 m", { breite: 1.2, laenge: 8, flaeche: 9.6 }, HAHN_A, "lehmsand"],
  ["Streifen 2 × 10 m", { breite: 2, laenge: 10, flaeche: 20 }, HAHN_A, "lehmsand"],
  ["kleines Eck 4 × 6 m, verwinkelt, Lehm", { breite: 4, laenge: 6, flaeche: 20, verwinkelt: true }, HAHN_A, "lehm"],
  ["kleines Eck 4 × 6 m, verwinkelt, lehmiger Sand", { breite: 4, laenge: 6, flaeche: 20, verwinkelt: true }, HAHN_A, "lehmsand"],
  ["Beispiel-Rasen, Ruhedruck nur 3,2 bar", { breite: 15, laenge: 17.5, flaeche: 262.5 }, { offenLMin, ruhedruckBar: 3.2 }, "lehmsand"],
]) { const t = waehleTyp(f, q, boden); log(`  ${name}: ${t.typ} (${t.gruende.join("; ")})`); }

// =================================================================== Probe 3: Beispielgarten – Regner und Zonen
log("\n== Beispielgarten 20 × 32 m (erfunden), lehmiger Sand ==");
log(`Rasen ${r1(flaeche(RASEN))} m²`);
for (const typ of ["spruehregner", "rotorduese", "getrieberegner"]) {
  const v = regnerVorschlag(RASEN, typ), q = v.regner.reduce((s, r) => s + r.lh, 0), a = abdeckung(RASEN, v.regner);
  const arten = v.regner.reduce((m, r) => ((m[r.oeffnung] = (m[r.oeffnung] || 0) + 1), m), {});
  log(`  ${typ}: R ${r1(v.R)} m (Abstand ${r1(v.sx)} × ${r1(v.sy)}), ${v.regner.length} Regner ${JSON.stringify(arten)}, zusammen ${r0(q)} l/h = ${r1(q / 60)} l/min → bei ${r1(nutzbar)} l/min nutzbar mindestens ${Math.ceil(q / nutzbarLh)} Zonen; ` +
    `Niederschlag ${r1(a.mittel)} mm/h; kaum ${r1(a.stufen.kaum)} %, zu wenig ${r1(a.stufen.wenig)} %, passt ${r1(a.stufen.passt)} %, mehr ${r1(a.stufen.mehr)} %, viel ${r1(a.stufen.viel)} %; daneben ${r1(a.danebenAnteil)} % des Wassers`);
}
const vor = regnerVorschlag(RASEN, "rotorduese");
log(`Regner (Mitte, Öffnung, Wurfweite, l/h): ${vor.regner.map((r) => `[${r1(r.p[0])},${r1(r.p[1])}] ${r.oeffnung}° ${r1(r.R)} m ${r0(r.lh)}`).join(" | ")}`);
const zonenRasen = zonenTeilen(vor.regner, nutzbarLh);
log(`Rasen-Zonen bei ${r1(nutzbar)} l/min nutzbar: ${zonenRasen.length} – ${zonenRasen.map((z, i) => `Zone ${i + 1}: ${z.length} Regner (Reihe y ${r1(z[0].p[1])}), ${r0(z.reduce((s, r) => s + r.lh, 0))} l/h = ${r1(z.reduce((s, r) => s + r.lh, 0) / 60)} l/min`).join("; ")}`);
const zonenTrenn = zonenTeilen(vor.regner, nutzbarLMin(TRENN, 3.5) * 60);
log(`  zum Vergleich mit Trennstation (${r1(nutzbarLMin(TRENN, 3.5))} l/min): ${zonenTrenn.length} Rasen-Zonen zu ${zonenTrenn.map((z) => r1(z.reduce((s, r) => s + r.lh, 0) / 60)).join(" / ")} l/min`);
const alteRegel = Math.ceil(vor.regner.reduce((s, r) => s + r.lh, 0) / (offenLMin * 0.8 * 60));
log(`  zum Vergleich die erste Fassung (80 % des Eimer-Tests = 24 l/min): ${alteRegel} Rasen-Zonen`);

// Tropfrohr und Beete (Bedarf je Beet: Gemüse durstig, Stauden mittel)
const gem = maeander(5, 3), sta = maeander(1.5, 14);
const HECKE = { laenge: 29, breite: 1.2, straenge: 2 };
const heckeRohr = HECKE.straenge * HECKE.laenge + HECKE.breite; // zwei Stränge, am Ende verbunden
log(`Tropfrohr: Gemüse 5 × 3 m → ${gem.reihen} Reihen, ${r1(gem.laenge)} m; Stauden 1,5 × 14 m → ${sta.reihen} Reihen, ${r1(sta.laenge)} m; Hecke 29 m (1,2 m breit), 2 Stränge → ${r1(heckeRohr)} m; ${r1(tropfLhJeM)} l/h je m`);
const rateAusRohr = (rohrM, m2) => (rohrM * tropfLhJeM) / m2; // Fund: aus der Rohrlänge, nicht l/h je m ÷ Reihenabstand
log(`  Regenrate aus der Rohrlänge: Gemüse ${r1(rateAusRohr(gem.laenge, 15))} mm/h, Stauden ${r1(rateAusRohr(sta.laenge, 21))} mm/h, Hecke ${r1(rateAusRohr(heckeRohr, HECKE.laenge * HECKE.breite))} mm/h (erste Fassung: Beete ${r1(tropfLhJeM / S.tropf.reihe)}, Hecke ${r1((2 * tropfLhJeM) / 1.2)})`);

// =================================================================== Probe 4: Abdeckung je Zone, Zielzellen, Abstimmen
const rs = raster(RASEN, 0.25);
const felder = zonenRasen.map((z) => feld(rs, z).p);
const besitzer = new Int8Array(rs.ziel.length).fill(-1);
for (let k = 0; k < rs.ziel.length; k++) if (rs.ziel[k]) { let b = -1, bw = 0; felder.forEach((f, z) => { if (f[k] > bw + 1e-12) { bw = f[k]; b = z; } }); besitzer[k] = b; }
const eigeneRate = felder.map((f, z) => { let s = 0, n = 0; for (let k = 0; k < f.length; k++) if (besitzer[k] === z) { s += f[k]; n++; } return { rate: s / n, m2: n * rs.zelle * rs.zelle }; });
const alleMittel = (() => { let s = 0, n = 0; for (let k = 0; k < rs.ziel.length; k++) if (rs.ziel[k]) { s += felder.reduce((t, f) => t + f[k], 0); n++; } return s / n; })();
log(`\nZielzellen je Zone (Zellen, deren Wasser vor allem aus dieser Zone kommt): ${eigeneRate.map((e, z) => `Zone ${z + 1} ${r1(e.m2)} m², eigene Rate ${r1(e.rate)} mm/h`).join(" · ")}; alle Regner zusammen im Mittel ${r1(alleMittel)} mm/h`);

const SONNE_RASEN = ["sonnig", "sonnig", "halbschattig", "halbschattig"]; // Süden im Schatten der Walnuss (Annahme)
const BODEN = "lehmsand";
const ZONEN_TROPF = [
  { name: "Gemüse", ziel: "beet", bedarf: "durstig", sonne: "sonnig", rohr: gem.laenge, m2: 15 },
  { name: "Stauden", ziel: "beet", bedarf: "mittel", sonne: "sonnig", rohr: sta.laenge, m2: 21 },
  { name: "Hecke", ziel: "hecke", bedarf: "mittel", sonne: "sonnig", rohr: heckeRohr, m2: HECKE.laenge * HECKE.breite, heckeBreiteM: HECKE.breite },
];
function giessplan(et0, { abstimmen = true } = {}) {
  const zonen = [];
  zonenRasen.forEach((z, i) => {
    const b = bedarf({ ziel: "rasen", bedarf: "rasen", sonne: SONNE_RASEN[i], boden: BODEN }, et0);
    const lh = z.reduce((s, r) => s + r.lh, 0);
    zonen.push({ nr: i + 1, name: `Rasen ${i + 1}`, ziel: "rasen", sonne: SONNE_RASEN[i], b, lh, rate: eigeneRate[i].rate, du: S.du.rotorduese, m2: eigeneRate[i].m2, typ: "rotorduese" });
  });
  ZONEN_TROPF.forEach((t, i) => {
    const b = bedarf({ ziel: t.ziel, bedarf: t.bedarf, sonne: t.sonne, boden: BODEN, heckeBreiteM: t.heckeBreiteM }, et0);
    zonen.push({ nr: zonenRasen.length + i + 1, name: t.name, ziel: t.ziel, sonne: t.sonne, b, lh: t.rohr * tropfLhJeM, rate: rateAusRohr(t.rohr, t.m2), du: S.du.tropfrohr, m2: t.m2, typ: "tropfrohr", heckeM: t.ziel === "hecke" ? HECKE.laenge : 0 });
  });
  for (const z of zonen) z.stunden = (z.b.gabe / z.rate) * zuschlag(z.du); // je Gabe
  // Abstimmen (Fund „Rasen-Zonen überlappen“): Wochenwasser je Zelle aus ALLEN
  // Zonen; Laufzeit je Zone so, dass ihre Zielzellen im Mittel ihr Soll bekommen.
  const rasen = zonen.slice(0, zonenRasen.length);
  const woche = (k) => rasen.reduce((s, z, i) => s + felder[i][k] * z.stunden * z.b.malJeWoche, 0) / zuschlag(S.du.rotorduese); // wirksam
  const anteile = () => rasen.map((z, i) => { let s = 0, n = 0; for (let k = 0; k < besitzer.length; k++) if (besitzer[k] === i) { s += woche(k) / (z.b.gabe * z.b.malJeWoche); n++; } return s / n; });
  const vorher = anteile();
  if (abstimmen) for (let runde = 0; runde < 6; runde++) { const a = anteile(); rasen.forEach((z, i) => (z.stunden /= a[i])); }
  const nachher = anteile();
  // Übergänge: Streifen je 1 m (Reihen y), wie viel des Solls kommt an?
  const streifen = [];
  for (let y = 13.5; y < 31 - 1e-9; y += 1) {
    let s = 0, n = 0;
    for (let k = 0; k < besitzer.length; k++) {
      if (besitzer[k] < 0) continue;
      const j = Math.floor(k / rs.nx), yy = rs.y0 + (j + 0.5) * rs.zelle;
      if (yy < y || yy >= y + 1) continue;
      s += woche(k) / (rasen[besitzer[k]].b.gabe * rasen[besitzer[k]].b.malJeWoche); n++;
    }
    streifen.push({ y, anteil: s / n });
  }
  let unter90 = 0, n = 0;
  for (let k = 0; k < besitzer.length; k++) if (besitzer[k] >= 0) { n++; if (woche(k) / (rasen[besitzer[k]].b.gabe * rasen[besitzer[k]].b.malJeWoche) < 0.9) unter90++; }
  for (const z of zonen) {
    z.minuten = z.stunden * 60;
    z.abstand = z.b.rh.tage;
    z.durchg = durchgaenge(z.b.gabe * zuschlag(z.du), z.rate, BODEN);
  }
  return { zonen, vorher, nachher, streifen, unter90: (100 * unter90) / n };
}

for (const fall of ["normal", "hitze"]) {
  const et0 = S.et0[fall];
  const g = giessplan(et0);
  log(`\nGießplan, ${fall === "normal" ? "trockene Sommerwoche" : "Hitzewoche"} (ET0 ${r1(et0)} mm/Tag), Boden lehmiger Sand, ${g.zonen.length} Zonen:`);
  log(`  Abstimmen der Rasen-Zonen: Soll je Zone vorher ${g.vorher.map((a) => r0(100 * a) + " %").join(" / ")}, nachher ${g.nachher.map((a) => r0(100 * a) + " %").join(" / ")}; unter 90 % des Solls: ${r1(g.unter90)} % des Rasens`);
  log(`  Streifen je 1 m (Soll = 100 %): ${g.streifen.map((s) => `y ${r0(s.y)} ${r0(100 * s.anteil)} %`).join(" · ")}`);
  const planZonen = g.zonen.map((z) => ({ nr: z.nr, minuten: Math.round(z.minuten), abstand: z.abstand }));
  const plan = wochenplan(planZonen);
  for (const a of plan.geaendert) { // Ausweichen übernehmen: kürzerer Rhythmus, halbe Gabe
    const z = g.zonen.find((q) => q.nr === a.nr), f = a.nach / a.von;
    z.minuten *= f; z.b.gabe *= f; z.abstand = a.nach; z.b.malJeWoche = 7 / a.nach;
    z.b.rh = S.rhythmen.find((r) => r.tage === a.nach);
    z.durchg = durchgaenge(z.b.gabe * zuschlag(z.du), z.rate, BODEN);
    log(`  Ausweichen (Morgen zu voll): Zone ${a.nr} ${z.name} von „${S.rhythmen.find((r) => r.tage === a.von).text}“ auf „${z.b.rh.text}“ – halbe Gabe, doppelt so oft`);
  }
  let woche = 0, rasen = 0;
  for (const z of g.zonen) {
    const termine = plan.reduce((s, t) => s + (t.zonen.includes(z.nr) ? 1 : 0), 0) / 2; // je Woche, Mittel aus zwei Wochen
    const liter = (z.lh * z.minuten) / 60 * termine;
    z.literWoche = liter; z.termine = termine;
    woche += liter; if (z.ziel === "rasen") rasen += liter;
    const lm2 = z.ziel === "hecke" ? `${r1(z.b.gabe * HECKE.breite)} l je m Hecke (${r1(z.b.gabe)} l/m²)` : `${r1(z.b.gabe)} l/m²`;
    log(`  Zone ${z.nr} ${z.name} (${z.sonne}): braucht ${r1(z.b.td)} mm/Tag; Speicher ${r0(z.b.speicher)} mm, Gabe höchstens ${r1(z.b.gabeMax)} mm (längste Lücke ${z.b.rh.luecke} Tage) → ${z.b.rh.text}, je ${lm2}, ${r0(z.minuten)} min` +
      (z.durchg.n > 1 ? ` in ${z.durchg.n} Durchgängen (je höchstens ${r1(z.durchg.jeMm)} mm)` : "") + (z.durchg.zuLangsam ? " !! Boden zu langsam" : "") +
      `; Regenrate ${r1(z.rate)} mm/h; ${r1(z.lh / 60)} l/min; ${r1(termine)} Termine je Woche; ${r0(liter)} l je Woche` +
      ` · Anzeige: ${z.b.rh.text}, je ${minAnzeige(z.minuten)} min (${z.ziel === "hecke" ? lm2Anzeige(z.b.gabe * HECKE.breite) + " l je m" : lm2Anzeige(z.b.gabe) + " l/m²"}), ${literAnzeige(liter)} l`);
  }
  log(`  zusammen ${r1(woche / 1000)} m³ je Woche (Anzeige ≈ ${literAnzeige(woche)} l), davon Rasen ${r0((100 * rasen) / woche)} %`);
  log(`  Wochenplan (Fenster ${S.fensterMin} min), Woche 1: ${wocheText(plan, 0)}`);
  log(`                                    Woche 2: ${wocheText(plan, 1)}`);
  if (Math.max(...plan.map((t) => t.min)) > S.fensterMin) log("  !! ein Morgen passt nicht ins Fenster");
  else log(`  längster Morgen ${r0(Math.max(...plan.map((t) => t.min)))} min – passt in 4 bis 8 Uhr`);
  globalThis["plan_" + fall] = g;
}
// Satz zur Hitzewoche aus den Zahlen (Fund: Skizze 5 sagte „alle Zonen länger“)
{
  const n = globalThis.plan_normal.zonen, h = globalThis.plan_hitze.zonen;
  const oefter = h.filter((z, i) => z.termine > n[i].termine + 1e-9).map((z) => z.name);
  const laenger = h.filter((z, i) => !(z.termine > n[i].termine + 1e-9) && z.minuten > n[i].minuten + 1).map((z) => z.name);
  const rasenNamen = n.filter((z) => z.ziel === "rasen").map((z) => z.name);
  const gruppiert = (a) => (rasenNamen.length > 1 && rasenNamen.every((x) => a.includes(x)) ? ["alle Rasen-Zonen", ...a.filter((x) => !rasenNamen.includes(x))] : a);
  const liste = (a) => { a = gruppiert(a); return a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " und " + a[a.length - 1]; };
  const satz = [oefter.length ? `${liste(oefter)} öfter` : "", laenger.length ? `${liste(laenger)} länger` : ""].filter(Boolean).join(", ");
  log(`\nSatz zur Hitzewoche: „${satz.charAt(0).toUpperCase() + satz.slice(1)}.“ (je Gabe kürzer: ${h.filter((z, i) => z.minuten < n[i].minuten - 1).map((z) => z.name).join(", ") || "keine"})`);
}

// Regenwasser
const dach = 12 * 9;
const wocheNormal = globalThis.plan_normal.zonen.reduce((s, z) => s + z.literWoche, 0);
const ohneRasen = globalThis.plan_normal.zonen.filter((z) => z.ziel !== "rasen").reduce((s, z) => s + z.literWoche, 0);
log(`\nRegenwasser: Dach ${dach} m² × 800 mm × 0,8 × 0,9 = ${r1((dach * 800 * 0.8 * 0.9) / 1000)} m³ im Jahr; 1 mm Regen = ${r0(dach * 0.8 * 0.9)} l. ` +
  `Zisterne 5.000 l reicht für den Plan ${r1(5000 / (wocheNormal / 7))} Tage, ohne Rasen ${r1(5000 / ohneRasen)} Wochen`);

// =================================================================== Probe 5: Bodenarten gegen Ratgeber
log("\n== Rasen, sonnig, je Boden (Ratgeber: Lehm 15–20 l einmal je Woche, Sand 10–15 l alle 3–4 Tage), Rotordüse 10 mm/h ==");
for (const b of Object.keys(S.nfk)) {
  const n = bedarf({ ziel: "rasen", bedarf: "rasen", sonne: "sonnig", boden: b }, S.et0.normal), h = bedarf({ ziel: "rasen", bedarf: "rasen", sonne: "sonnig", boden: b }, S.et0.hitze);
  const dn = durchgaenge(n.gabe * zuschlag(0.7), 10, b), dh = durchgaenge(h.gabe * zuschlag(0.7), 10, b), ds = durchgaenge(n.gabe * zuschlag(0.55), 40, b);
  log(`  ${b.padEnd(9)} normal: ${n.rh.text} je ${r1(n.gabe)} l/m² (${r0(n.gabe * n.malJeWoche)} l/m² je Woche), ${dn.n} Durchgang/Durchgänge · Hitze: ${h.rh.text} je ${r1(h.gabe)} l/m² (${r0(h.gabe * h.malJeWoche)} je Woche), ${dh.n} · Sprühregner 40 mm/h: ${ds.n} Durchgänge${ds.zuLangsam ? " (zu viele)" : ""}`);
}
log("== Gemüse, sonnig (Tropfrohr, Rate aus der Rohrlänge 14,5 mm/h) ==");
for (const b of Object.keys(S.nfk)) {
  const n = bedarf({ ziel: "beet", bedarf: "durstig", sonne: "sonnig", boden: b }, S.et0.normal);
  log(`  ${b.padEnd(9)} ${n.rh.text} je ${r1(n.gabe)} l/m² (${r0(n.gabe * n.malJeWoche)} l/m² je Woche), ${r0((n.gabe / rateAusRohr(gem.laenge, 15)) * zuschlag(0.85) * 60)} min`);
}

// =================================================================== Probe 6: weitere Rasenformen
log("\n== Weitere Rasenformen (Typ nach der Typwahl; Wasser: Hahn 4,5 bar, nutzbar " + r1(nutzbar) + " l/min) ==");
const FORMEN = {
  "Quadrat 10 × 10": [rechteck(0, 0, 10, 10)],
  "L-Form 15 × 18": [[[0, 0], [15, 0], [15, 8], [7, 8], [7, 18], [0, 18]]],
  "Reihenhaus 6 × 12": [rechteck(0, 0, 6, 12)],
  "groß 30 × 24": [rechteck(0, 0, 30, 24)],
};
for (const [name, ringe] of Object.entries(FORMEN)) {
  const xs = ringe[0].map((p) => p[0]), ys = ringe[0].map((p) => p[1]);
  const b = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), l = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const typ = waehleTyp({ breite: b, laenge: l, flaeche: flaeche(ringe) }, HAHN_A, "lehmsand").typ;
  const v = regnerVorschlag(ringe, typ), a = abdeckung(ringe, v.regner), q = v.regner.reduce((s, r) => s + r.lh, 0);
  const arten = v.regner.reduce((m, r) => ((m[r.oeffnung] = (m[r.oeffnung] || 0) + 1), m), {});
  const zt = zonenTeilen(v.regner, nutzbarLh, l === Math.max(...ys) - Math.min(...ys) ? 1 : 0);
  log(`  ${name} (${typ}): ${r1(flaeche(ringe))} m², R ${r1(v.R)}, ${v.regner.length} Regner ${JSON.stringify(arten)}, ${r0(q)} l/h = ${r1(q / 60)} l/min → ${zt ? zt.length : "–"} Zone(n); kaum ${r1(a.stufen.kaum)} %, passt ${r1(a.stufen.passt)} %, nicht erreicht ${r1(a.stufen.nichtErreicht)} %, daneben ${r1(a.danebenAnteil)} %`);
}
// zum Vergleich: Reihenhaus mit Sprühregnern (die erste Fassung wählte sie)
{
  const ringe = FORMEN["Reihenhaus 6 × 12"], v = regnerVorschlag(ringe, "spruehregner"), q = v.regner.reduce((s, r) => s + r.lh, 0);
  log(`  zum Vergleich Reihenhaus mit Sprühregnern: ${v.regner.length} Regner, ${r1(q / 60)} l/min → ${Math.ceil(q / nutzbarLh)} Zonen`);
}
// Rest-Rasen mit Loch (Beet 4 × 4 m) und schräger Ostgrenze – ohne „Lücken füllen“
{
  const ringe = [[[2, 13.5], [17, 13.5], [19, 31], [2, 31]], rechteck(8, 20, 12, 24)];
  const v = regnerVorschlag(ringe, "rotorduese"), a = abdeckung(ringe, v.regner, { loecherZaehlen: true }), q = v.regner.reduce((s, r) => s + r.lh, 0);
  const arten = v.regner.reduce((m, r) => ((m[r.oeffnung] = (m[r.oeffnung] || 0) + 1), m), {});
  log(`  Rest-Rasen mit Loch (Beet 4 × 4) und schräger Ostgrenze (rotorduese, ohne Lücken füllen): ${r1(flaeche(ringe))} m², ${v.regner.length} Regner ${JSON.stringify(arten)}, ${r1(q / 60)} l/min; ` +
    `kaum ${r1(a.stufen.kaum)} %, zu wenig ${r1(a.stufen.wenig)} %, passt ${r1(a.stufen.passt)} %, mehr ${r1(a.stufen.mehr)} %, viel zu viel ${r1(a.stufen.viel)} %; daneben ${r1(a.danebenAnteil)} % des Wassers, davon aufs Beet ${r1(a.aufsLochAnteil)} %`);
}
// Fehlerfälle (Quadrat 15 × 15)
const Q15 = [rechteck(0, 0, 15, 15)];
const weit = regnerVorschlag(Q15, "rotorduese");
const aRichtig = abdeckung(Q15, weit.regner);
for (const r of weit.regner) r.R = 0.7 * weit.R; // gleiche Menge, kürzere Wurfweite
const aw = abdeckung(Q15, weit.regner);
log(`  Quadrat 15 × 15, Kopf an Kopf: kaum ${r1(aRichtig.stufen.kaum)} %, passt ${r1(aRichtig.stufen.passt)} %; zu kurz (Wurfweite 0,7 × Abstand): kaum ${r1(aw.stufen.kaum)} %, zu wenig ${r1(aw.stufen.wenig)} %, nicht erreicht ${r1(aw.stufen.nichtErreicht)} %, viel zu viel ${r1(aw.stufen.viel)} %`);
const aussen = regnerVorschlag(Q15, "rotorduese");
for (const r of aussen.regner) if (r.oeffnung < 360) r.mitte = (r.mitte + 180) % 360;
const aa = abdeckung(Q15, aussen.regner);
log(`  Rand-Regner nach außen gedreht: daneben ${r1(aa.danebenAnteil)} % des Wassers, kaum ${r1(aa.stufen.kaum)} %`);

// Hauptrichtung in Metern (W1): gedrehtes Beet 5 × 3 m
log("\n== Hauptrichtung in Metern (W1, Fund zu formen.js) ==");
const dreh = (pts, grad) => pts.map(([x, y]) => { const w = (grad * Math.PI) / 180; return [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)]; });
log("  Gemüse 5 × 3 m: " + [0, 17, 30, 45].map((g) => `${g}° → ${r1(hauptrichtungM(dreh(rechteck(0, 0, 5, 3), g)))}°`).join(" · ") + " (formen.js hauptrichtungen: 0° bei 17°, 30° und 45° – werkstatt-bw/einarbeiten/ergebnis-hauptrichtung-meter.txt)");

// =================================================================== Probe 7: Leitungen und Teileliste
// L1-Spannbaum je Zone ab dem Ventilkasten (grobe Länge; der Bau führt
// rechtwinklig um Hindernisse herum, leitungen.js). Je Zone eine eigene Zuleitung.
const KASTEN = [17, 9.1], HAHN = [15, 8.2];
const l1 = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
function spannbaumL1(punkte) {
  const drin = [punkte[0]], rest = punkte.slice(1); let summe = 0;
  while (rest.length) {
    let best = null;
    for (const a of drin) rest.forEach((b, i) => { const d = l1(a, b); if (!best || d < best.d) best = { d, i }; });
    summe += best.d; drin.push(rest.splice(best.i, 1)[0]);
  }
  return summe;
}
const lRasen = zonenRasen.map((z) => spannbaumL1([KASTEN, ...z.map((r) => r.p)]));
const lGem = l1(KASTEN, [16.85, 10.65]), lSta = l1(KASTEN, [1.25, 13.8]), lHecke = l1(KASTEN, [18.9, 9.1]) + 1, lHaupt = l1(HAHN, KASTEN);
const pe = lRasen.reduce((s, x) => s + x, 0) + lGem + lSta + lHecke + lHaupt;
log(`\nLeitungen (grob): Haupt ${r1(lHaupt)} m, Rasen ${lRasen.map(r1).join(" / ")} m, Gemüse ${r1(lGem)} m, Stauden ${r1(lSta)} m, Hecke ${r1(lHecke)} m → PE-Rohr ${r0(pe)} m, mit 10 % Zugabe ${r0(pe * S.zugabe)} m (größte Zone ${r0(Math.max(...zonenRasen.map((z) => z.reduce((s, r) => s + r.lh, 0))))} l/h → 25 mm)`);
const tropfGesamt = gem.laenge + sta.laenge + heckeRohr;
const nZonen = zonenRasen.length + ZONEN_TROPF.length;
log(`Tropfrohr ${r0(tropfGesamt)} m, mit 10 % Zugabe ${r0(tropfGesamt * S.zugabe)} m`);
log(`Teileliste (Kern): Regner ${vor.regner.length} (${vor.regner.filter((r) => r.oeffnung === 90).length} / ${vor.regner.filter((r) => r.oeffnung === 180).length} / ${vor.regner.filter((r) => r.oeffnung === 360).length}), Magnetventile ${nZonen}, Steuergerät ab ${nZonen} Zonen, Steuerkabel ${nZonen + 1} Adern (geschätzt), Filter und Druckminderer je Tropfzone ${ZONEN_TROPF.length}`);

fs.writeFileSync(new URL("./rechenprobe-ergebnis.txt", import.meta.url), zeilen.join("\n") + "\n");
