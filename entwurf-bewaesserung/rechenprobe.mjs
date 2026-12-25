// =========================================================================
// Rechenprobe Bewässerung (25.12.2026) – nur Rechnen,
// kein Netz, nicht in der App. Prüft die STANDARD-Werte und
// Regeln, die bauplan.md vorschlägt, am erfundenen „Beispielgarten“
// (20 m × 32 m, wie die Skizzen von Schritt 5 und der Teil „darstellung“)
// und an weiteren erfundenen Rasenformen. Meter; x nach Osten, y nach
// SÜDEN (wie auf dem Bildschirm).
//
// Aufruf: node rechenprobe.mjs  (Ausgabe auch in rechenprobe-ergebnis.txt)
// =========================================================================
import fs from "node:fs";

const zeilen = [];
const log = (...a) => { const s = a.join(" "); zeilen.push(s); console.log(s); };
const r0 = (x) => Math.round(x);
const r1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");

// ---------------------------------------------------------------- STANDARD
// (dieselben Zahlen wie bauplan.md, Abschnitte 3.1 „bewaesserung.js“ und 3.3 „wasserbedarf.js“)
export const STANDARD = {
  et0: { normal: 3.5, hitze: 5.5 }, // mm/Tag in einer Trockenwoche (Annahme NRW)
  kc: { rasen: 0.8, durstig: 1.0, mittel: 0.5, genuegsam: 0.25 },
  sonne: { sonnig: 1.0, halbschattig: 0.8, schattig: 0.6 }, // Annahme
  mulch: 0.85, // Annahme
  nfk: { sand: 10, lehmsand: 17, schluff: 24, lehm: 20, ton: 15 }, // mm je dm
  versickerung: { sand: 25, lehmsand: 15, schluff: 8, lehm: 7, ton: 3 }, // mm/h, Annahme
  wurzel: { rasen: 2, durstig: 2, mittel: 3, genuegsam: 3, hecke: 5 }, // dm, Annahme
  gabeAnteil: 0.5,
  gabeHoechstens: { rasen: 20, beet: 25, hecke: 30 }, // mm
  rhythmen: [7, 3.5, 2, 1], // Tage zwischen zwei Gaben
  fensterMin: 240, // 4 bis 8 Uhr
  nutzbar: 0.8,
  du: { spruehregner: 0.55, rotorduese: 0.7, getrieberegner: 0.7, tropfrohr: 0.85 },
  pr: { spruehregner: 40, rotorduese: 10, getrieberegner: 13 }, // mm/h, angeglichen
  rMax: { spruehregner: 4.5, rotorduese: 7.5, getrieberegner: 10 },
  rMin: { spruehregner: 1.5, rotorduese: 2.5, getrieberegner: 5 },
  tropf: { abstand: 0.33, lh: 1.6, reihe: 0.33, rand: 0.15 },
  durchgaengeHoechstens: 4,
  zugabe: 1.1, // 10 % Zugabe auf Längen
};
const S = STANDARD;
const zuschlag = (du) => 1 / (0.4 + 0.6 * du);
const tropfLhJeM = S.tropf.lh / S.tropf.abstand;

// ---------------------------------------------------------------- Geometrie
const rechteck = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
function innen([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
function abstandZuRand([x, y], ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}
const flaeche = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
// Winkel in Grad, im Uhrzeigersinn ab Osten (y nach unten)
const winkelVon = (dx, dy) => ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
function imSektor(dx, dy, mitte, oeffnung) {
  if (oeffnung >= 359.9) return true;
  let d = Math.abs(((winkelVon(dx, dy) - mitte + 540) % 360) - 180);
  return d <= oeffnung / 2 + 1e-9;
}

// ---------------------------------------------------------------- Regnervorschlag (W8, vereinfacht)
// Ecken (Viertel- oder 270°-Kreis), Kanten (Halbkreis), innen (Vollkreis) –
// „Kopf an Kopf“: Abstand höchstens die Wurfweite. Danach Lücken füllen.
// Für diese Probe: Ring achsparallel (die Hauptrichtung dreht im Bau vorher
// alles gerade, formen.js hauptrichtungen).
function regnerVorschlag(ring, typ) {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const lx = x1 - x0, ly = y1 - y0, rMax = S.rMax[typ];
  const sx = lx / Math.ceil(lx / rMax - 1e-9), sy = ly / Math.ceil(ly / rMax - 1e-9);
  const R = Math.max(sx, sy);
  const regner = [];
  const nahAnRegner = (p, d) => regner.some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < d);
  const n = ring.length;
  // Ecken
  for (let i = 0; i < n; i++) {
    const a = ring[(i + n - 1) % n], b = ring[i], c = ring[(i + 1) % n];
    const w1 = winkelVon(a[0] - b[0], a[1] - b[1]), w2 = winkelVon(c[0] - b[0], c[1] - b[1]);
    // Innenwinkel: von b->c nach b->a im Uhrzeigersinn, je nach Umlaufsinn
    let innenW = (w1 - w2 + 360) % 360;
    const probe = [b[0] + 0.01 * Math.cos(((w2 + innenW / 2) * Math.PI) / 180), b[1] + 0.01 * Math.sin(((w2 + innenW / 2) * Math.PI) / 180)];
    let mitte = w2 + innenW / 2;
    if (!innen(probe, ring)) { innenW = 360 - innenW; mitte = w2 - innenW / 2; }
    if (Math.abs(innenW - 180) < 20) continue; // keine Ecke
    regner.push({ p: b, mitte: (mitte + 360) % 360, oeffnung: Math.round(innenW / 5) * 5, art: innenW > 180 ? "innenecke" : "ecke" });
  }
  // Kanten
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const teile = Math.ceil(L / R - 1e-9);
    const w = winkelVon(b[0] - a[0], b[1] - a[1]);
    for (let k = 1; k < teile; k++) {
      const p = [a[0] + ((b[0] - a[0]) * k) / teile, a[1] + ((b[1] - a[1]) * k) / teile];
      let mitte = w + 90;
      const probe = [p[0] + 0.01 * Math.cos((mitte * Math.PI) / 180), p[1] + 0.01 * Math.sin((mitte * Math.PI) / 180)];
      if (!innen(probe, ring)) mitte = w - 90;
      regner.push({ p, mitte: (mitte + 360) % 360, oeffnung: 180, art: "kante" });
    }
  }
  // innen (Gitter)
  for (let gx = x0 + sx; gx < x1 - 1e-6; gx += sx) for (let gy = y0 + sy; gy < y1 - 1e-6; gy += sy) {
    const p = [gx, gy];
    if (!innen(p, ring) || abstandZuRand(p, ring) < 0.5 * Math.min(sx, sy) || nahAnRegner(p, 0.5 * R)) continue;
    regner.push({ p, mitte: 0, oeffnung: 360, art: "innen" });
  }
  // Wurfweite je Regner kürzen, damit er höchstens 0,5 m über die Zielfläche
  // hinaus wirft – um höchstens 25 % (Spanne der Düsen, Teil „fachwissen“ 4).
  for (const r of regner) {
    let frei = Infinity;
    const halb = r.oeffnung >= 360 ? 180 : r.oeffnung / 2 - 2; // Schenkel 2° nach innen (sie laufen sonst genau auf dem Rand)
    for (let a = -halb; a <= halb + 1e-9; a += 5) frei = Math.min(frei, strahl(r.p, r.mitte + a, ring));
    r.R = Math.max(0.75 * R, Math.min(R, frei + 0.5));
  }
  // Durchfluss: angeglichene Düsen, Q(voll) = PR · R² (Kopf an Kopf im Quadrat), Q = Q(voll) · θ/360
  for (const r of regner) { r.lh = (S.pr[typ] * r.R * r.R * r.oeffnung) / 360; r.typ = typ; }
  return { regner, R, sx, sy };
}
// Weg vom Punkt p in Richtung a (Grad, im Uhrzeigersinn ab Osten) bis zum Rand des Rings
function strahl(p, a, ring) {
  const dx = Math.cos((a * Math.PI) / 180), dy = Math.sin((a * Math.PI) / 180);
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length];
    const ex = bx - ax, ey = by - ay, nenner = dx * ey - dy * ex;
    if (Math.abs(nenner) < 1e-12) continue;
    const t = ((ax - p[0]) * ey - (ay - p[1]) * ex) / nenner, u = ((ax - p[0]) * dy - (ay - p[1]) * dx) / nenner;
    if (t > 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) best = Math.min(best, t);
  }
  return best;
}

// ---------------------------------------------------------------- Abdeckung (W2, vereinfacht)
// Dreiecksprofil: p(d) = p0 · (1 − d/R), p0 so, dass das Integral über den
// Sektor den Durchfluss ergibt: Q = p0 · (θ/360) · π R² / 3.
function abdeckung(ziel, regner, { zelle = 0.25, umgebung = null } = {}) {
  const xs = ziel.map((p) => p[0]), ys = ziel.map((p) => p[1]);
  const rand = 9;
  const [x0, y0] = [Math.min(...xs) - rand, Math.min(...ys) - rand];
  const nx = Math.ceil((Math.max(...xs) - Math.min(...xs) + 2 * rand) / zelle), ny = Math.ceil((Math.max(...ys) - Math.min(...ys) + 2 * rand) / zelle);
  const p = new Float64Array(nx * ny), anzahl = new Uint8Array(nx * ny);
  for (const r of regner) {
    const p0 = (3 * r.lh) / (((r.oeffnung / 360) * Math.PI * r.R * r.R)); // l/h je m² = mm/h
    const [i0, i1] = [Math.max(0, Math.floor((r.p[0] - r.R - x0) / zelle)), Math.min(nx - 1, Math.ceil((r.p[0] + r.R - x0) / zelle))];
    const [j0, j1] = [Math.max(0, Math.floor((r.p[1] - r.R - y0) / zelle)), Math.min(ny - 1, Math.ceil((r.p[1] + r.R - y0) / zelle))];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = x0 + (i + 0.5) * zelle - r.p[0], dy = y0 + (j + 0.5) * zelle - r.p[1], d = Math.hypot(dx, dy);
      if (d >= r.R || !imSektor(dx, dy, r.mitte, r.oeffnung)) continue;
      p[j * nx + i] += p0 * (1 - d / r.R);
      anzahl[j * nx + i]++;
    }
  }
  let summe = 0, n = 0, daneben = 0, gesamtWasser = 0;
  const imZiel = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, q = [x0 + (i + 0.5) * zelle, y0 + (j + 0.5) * zelle];
    gesamtWasser += p[k];
    if (innen(q, ziel)) { imZiel[k] = 1; summe += p[k]; n++; } else daneben += p[k];
  }
  const mittel = summe / n;
  const stufen = { kaum: 0, wenig: 0, passt: 0, mehr: 0, viel: 0, nichtErreicht: 0 };
  for (let k = 0; k < p.length; k++) if (imZiel[k]) {
    const v = p[k] / mittel;
    if (anzahl[k] === 0) stufen.nichtErreicht++;
    stufen[v < 0.5 ? "kaum" : v < 0.8 ? "wenig" : v <= 1.25 ? "passt" : v <= 1.6 ? "mehr" : "viel"]++;
  }
  for (const s in stufen) stufen[s] = (100 * stufen[s]) / n;
  return { mittel, stufen, danebenAnteil: (100 * daneben) / gesamtWasser, zellen: n };
}

// ---------------------------------------------------------------- Zonen (W4, vereinfacht)
// Kleinste Zahl k = ⌈Summe / nutzbar⌉; Regner nach der langen Achse ordnen,
// gierig auffüllen bis Summe/k (höchstens nutzbar); sonst k + 1.
function zonenTeilen(regner, nutzbarLh) {
  const summe = regner.reduce((s, r) => s + r.lh, 0);
  const geordnet = [...regner].sort((a, b) => a.p[1] - b.p[1] || a.p[0] - b.p[0]);
  for (let k = Math.ceil(summe / nutzbarLh); k <= geordnet.length; k++) {
    const ziel = summe / k, zonen = [[]];
    let s = 0, ok = true;
    for (const r of geordnet) {
      if (s + r.lh > ziel * 1.0001 && zonen.length < k && s > 0) { zonen.push([]); s = 0; }
      zonen[zonen.length - 1].push(r); s += r.lh;
    }
    for (const z of zonen) if (z.reduce((t, r) => t + r.lh, 0) > nutzbarLh + 1e-6) ok = false;
    if (ok) return zonen;
  }
  return geordnet.map((r) => [r]);
}

// ---------------------------------------------------------------- Wasserbedarf und Gießplan (W3)
function giessen({ ziel, bedarf, sonne, mulch = false, boden, rateMmH, du }, et0) {
  const td = et0 * S.kc[bedarf] * S.sonne[sonne] * (mulch ? S.mulch : 1); // mm/Tag
  const wurzel = ziel === "beet" ? S.wurzel[bedarf] : S.wurzel[ziel];
  const speicher = S.nfk[boden] * wurzel;
  const gabeMax = Math.min(S.gabeAnteil * speicher, S.gabeHoechstens[ziel]);
  const reicht = gabeMax / td; // Tage
  const abstand = S.rhythmen.find((t) => t <= reicht + 1e-9) ?? 1;
  const gabe = Math.min(td * abstand, gabeMax);
  const minuten = (gabe / rateMmH) * zuschlag(du) * 60;
  const durchgaenge = rateMmH > S.versickerung[boden] ? Math.min(S.durchgaengeHoechstens, Math.ceil(rateMmH / S.versickerung[boden])) : 1;
  return { td, speicher, gabeMax, reicht, abstand, gabe, minuten, durchgaenge, malJeWoche: 7 / abstand };
}
const rhythmusText = (abstand) => ({ 7: "1 × je Woche", 3.5: "2 × je Woche", 2: "alle 2 Tage", 1: "täglich" })[abstand];

// Wochenplan: jede Zone bekommt ein Muster von Tagen; gierig so, dass der
// vollste Tag möglichst leer bleibt.
const MUSTER = { 7: [[0], [1], [2], [3], [4], [5], [6]], 3.5: [[0, 3], [1, 4], [2, 5], [3, 6], [0, 4], [1, 5], [2, 6]], 2: [[0, 2, 4, 6], [1, 3, 5]], 1: [[0, 1, 2, 3, 4, 5, 6]] };
function wochenplan(zonen) {
  const tage = Array.from({ length: 7 }, () => ({ min: 0, zonen: [] }));
  for (const z of [...zonen].sort((a, b) => b.minuten - a.minuten)) {
    let best = null;
    for (const m of MUSTER[z.abstand]) {
      const voll = Math.max(...m.map((t) => tage[t].min + z.minuten));
      if (!best || voll < best.voll) best = { m, voll };
    }
    for (const t of best.m) { tage[t].min += z.minuten; tage[t].zonen.push(z.nr); }
  }
  return tage;
}
const TAGNAMEN = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

// ---------------------------------------------------------------- Mäander (W5, vereinfacht)
function maeander(bx, by) { // Beet bx × by m, Reihen entlang der längeren Seite
  const lang = Math.max(bx, by), kurz = Math.min(bx, by);
  const reihen = Math.floor((kurz - 2 * S.tropf.rand) / S.tropf.reihe + 1e-9) + 1;
  return { reihen, laenge: reihen * (lang - 2 * S.tropf.rand) + (reihen - 1) * S.tropf.reihe };
}

// =================================================================== Probe 1: Beispielgarten
log("== Beispielgarten 20 × 32 m (erfunden) ==");
const RASEN = rechteck(2, 13.5, 17, 31);
const eimer = { liter: 10, sekunden: 20 };
const lMin = (eimer.liter / eimer.sekunden) * 60, nutzbarLh = lMin * 60 * S.nutzbar;
log(`Eimer-Test: 10 l in ${eimer.sekunden} s = ${r0(lMin)} l/min; nutzbar ${r0(lMin * S.nutzbar)} l/min = ${r0(nutzbarLh)} l/h`);
log(`Rasen ${r1(flaeche(RASEN))} m²`);
for (const typ of ["spruehregner", "rotorduese", "getrieberegner"]) {
  const v = regnerVorschlag(RASEN, typ), q = v.regner.reduce((s, r) => s + r.lh, 0);
  const a = abdeckung(RASEN, v.regner);
  const arten = v.regner.reduce((m, r) => ((m[r.oeffnung] = (m[r.oeffnung] || 0) + 1), m), {});
  log(`  ${typ}: R ${r1(v.R)} m (Abstand ${r1(v.sx)} × ${r1(v.sy)}), ${v.regner.length} Regner ${JSON.stringify(arten)}, zusammen ${r0(q)} l/h = ${r1(q / 60)} l/min → ${Math.ceil(q / nutzbarLh)} Zone(n) mindestens; ` +
    `mittlerer Niederschlag ${r1(a.mittel)} mm/h; kaum ${r1(a.stufen.kaum)} %, zu wenig ${r1(a.stufen.wenig)} %, passt ${r1(a.stufen.passt)} %, mehr ${r1(a.stufen.mehr)} %, viel ${r1(a.stufen.viel)} %, nicht erreicht ${r1(a.stufen.nichtErreicht)} %; daneben ${r1(a.danebenAnteil)} % des Wassers`);
}
const vor = regnerVorschlag(RASEN, "rotorduese");
const zonenRasen = zonenTeilen(vor.regner, nutzbarLh);
log(`Rotordüse: ${zonenRasen.length} Rasen-Zonen: ${zonenRasen.map((z, i) => `Zone ${i + 1}: ${z.length} Regner, ${r0(z.reduce((s, r) => s + r.lh, 0))} l/h = ${r1(z.reduce((s, r) => s + r.lh, 0) / 60)} l/min`).join("; ")}`);
log(`Regner (Mitte, Öffnung, Wurfweite, l/h): ${vor.regner.map((r) => `[${r1(r.p[0])},${r1(r.p[1])}] ${r.oeffnung}° ${r1(r.R)} m ${r0(r.lh)}`).join(" | ")}`);

// Tropfrohr
const gem = maeander(5, 3), sta = maeander(1.5, 14);
const heckeM = 29, heckeStraenge = 2;
const tropfBeete = gem.laenge + sta.laenge, tropfHecke = heckeStraenge * heckeM + 1.2;
log(`Tropfrohr: Gemüse 5 × 3 m → ${gem.reihen} Reihen, ${r1(gem.laenge)} m; Stauden 1,5 × 14 m → ${sta.reihen} Reihen, ${r1(sta.laenge)} m; Hecke 29 m, 2 Stränge → ${r1(tropfHecke)} m; ${r1(tropfLhJeM)} l/h je m`);
const beeteLh = tropfBeete * tropfLhJeM, heckeLh = tropfHecke * tropfLhJeM;
log(`  Zone Beete ${r0(tropfBeete)} m → ${r0(beeteLh)} l/h = ${r1(beeteLh / 60)} l/min; Zone Hecke ${r0(tropfHecke)} m → ${r0(heckeLh)} l/h = ${r1(heckeLh / 60)} l/min`);

// Gießplan (lehmiger Sand)
const boden = "lehmsand";
const rateRasen = abdeckung(RASEN, vor.regner).mittel;
const rateBeet = tropfLhJeM / S.tropf.reihe; // mm/h im Beet
const rateHecke = (heckeStraenge * tropfLhJeM) / 1.2; // mm/h über 1,2 m Breite
const ZONEN = [
  { nr: 1, name: "Rasen Nord", ziel: "rasen", bedarf: "rasen", sonne: "sonnig", rate: rateRasen, du: S.du.rotorduese, lh: zonenRasen[0].reduce((s, r) => s + r.lh, 0) },
  { nr: 2, name: "Rasen Süd", ziel: "rasen", bedarf: "rasen", sonne: "halbschattig", rate: rateRasen, du: S.du.rotorduese, lh: zonenRasen[1].reduce((s, r) => s + r.lh, 0) },
  { nr: 3, name: "Beete", ziel: "beet", bedarf: "durstig", sonne: "sonnig", rate: rateBeet, du: S.du.tropfrohr, lh: beeteLh },
  { nr: 4, name: "Hecke", ziel: "hecke", bedarf: "mittel", sonne: "sonnig", rate: rateHecke, du: S.du.tropfrohr, lh: heckeLh },
];
for (const fall of ["normal", "hitze"]) {
  log(`\nGießplan, ${fall === "normal" ? "trockene Sommerwoche" : "Hitzewoche"} (ET0 ${S.et0[fall]} mm/Tag), Boden lehmiger Sand:`);
  let woche = 0, rasen = 0;
  const geplant = [];
  for (const z of ZONEN) {
    const g = giessen({ ziel: z.ziel, bedarf: z.bedarf, sonne: z.sonne, boden, rateMmH: z.rate, du: z.du }, S.et0[fall]);
    const liter = (z.lh * g.minuten) / 60 * g.malJeWoche;
    woche += liter; if (z.ziel === "rasen") rasen += liter;
    geplant.push({ nr: z.nr, minuten: Math.round(g.minuten), abstand: g.abstand });
    log(`  Zone ${z.nr} ${z.name} (${z.sonne}): braucht ${r1(g.td)} mm/Tag; Speicher ${r0(g.speicher)} mm, Gabe höchstens ${r1(g.gabeMax)} mm (reicht ${r1(g.reicht)} Tage) → ${rhythmusText(g.abstand)}, je ${r1(g.gabe)} l/m², ${r0(g.minuten)} min` +
      (g.durchgaenge > 1 ? ` in ${g.durchgaenge} Durchgängen` : "") + `; Regenrate ${r1(z.rate)} mm/h; ${r0(liter)} l je Woche`);
  }
  log(`  zusammen ${r1(woche / 1000)} m³ je Woche, davon Rasen ${r0((100 * rasen) / woche)} %`);
  const plan = wochenplan(geplant);
  log(`  Wochenplan (Fenster ${S.fensterMin} min): ${plan.map((t, i) => `${TAGNAMEN[i]} ${t.zonen.length ? "Z" + t.zonen.join("+") + " " + r0(t.min) + " min" : "–"}`).join(" · ")}`);
  if (Math.max(...plan.map((t) => t.min)) > S.fensterMin) log("  !! ein Tag passt nicht ins Fenster");
}

// Regenwasser
const dach = 12 * 9;
log(`\nRegenwasser: Dach ${dach} m² × 800 mm × 0,8 × 0,9 = ${r1((dach * 800 * 0.8 * 0.9) / 1000)} m³ im Jahr; 1 mm Regen = ${r0(dach * 0.8 * 0.9)} l`);

// =================================================================== Probe 2: Bodenarten gegen Ratgeber
log("\n== Rasen, sonnig, je Boden (Ratgeber: Lehm 15–20 l einmal je Woche, Sand 10–15 l alle 3–4 Tage) ==");
for (const b of Object.keys(S.nfk)) {
  const n = giessen({ ziel: "rasen", bedarf: "rasen", sonne: "sonnig", boden: b, rateMmH: 10, du: 0.7 }, S.et0.normal);
  const h = giessen({ ziel: "rasen", bedarf: "rasen", sonne: "sonnig", boden: b, rateMmH: 10, du: 0.7 }, S.et0.hitze);
  log(`  ${b.padEnd(9)} normal: ${rhythmusText(n.abstand)} je ${r1(n.gabe)} l/m² (${r0(n.gabe * n.malJeWoche)} l/m² je Woche) · Hitze: ${rhythmusText(h.abstand)} je ${r1(h.gabe)} l/m² (${r0(h.gabe * h.malJeWoche)} je Woche)`);
}
log("== Gemüse, sonnig ==");
for (const b of Object.keys(S.nfk)) {
  const n = giessen({ ziel: "beet", bedarf: "durstig", sonne: "sonnig", boden: b, rateMmH: rateBeet, du: 0.85 }, S.et0.normal);
  log(`  ${b.padEnd(9)} ${rhythmusText(n.abstand)} je ${r1(n.gabe)} l/m² (${r0(n.gabe * n.malJeWoche)} l/m² je Woche), ${r0(n.minuten)} min Tropfrohr`);
}

// =================================================================== Probe 3: weitere Rasenformen
log("\n== Weitere Rasenformen (Rotordüse, wenn nicht anders gesagt) ==");
const FORMEN = {
  "Quadrat 10 × 10": rechteck(0, 0, 10, 10),
  "L-Form 15 × 18": [[0, 0], [15, 0], [15, 8], [7, 8], [7, 18], [0, 18]],
  "Reihenhaus 6 × 12 (Sprühregner)": rechteck(0, 0, 6, 12),
  "groß 30 × 24 (Getrieberegner)": rechteck(0, 0, 30, 24),
};
for (const [name, ring] of Object.entries(FORMEN)) {
  const typ = name.includes("Sprüh") ? "spruehregner" : name.includes("Getriebe") ? "getrieberegner" : "rotorduese";
  const v = regnerVorschlag(ring, typ), a = abdeckung(ring, v.regner), q = v.regner.reduce((s, r) => s + r.lh, 0);
  const arten = v.regner.reduce((m, r) => ((m[r.oeffnung] = (m[r.oeffnung] || 0) + 1), m), {});
  log(`  ${name}: ${r1(flaeche(ring))} m², R ${r1(v.R)}, ${v.regner.length} Regner ${JSON.stringify(arten)}, ${r0(q)} l/h; kaum ${r1(a.stufen.kaum)} %, passt ${r1(a.stufen.passt)} %, nicht erreicht ${r1(a.stufen.nichtErreicht)} %, daneben ${r1(a.danebenAnteil)} %`);
}
// zu weit: Wurfweite nur 0,7 × Abstand (Quadrat 15 × 15, Abstand 7,5 in beiden Richtungen)
const Q15 = rechteck(0, 0, 15, 15);
const weit = regnerVorschlag(Q15, "rotorduese");
const aRichtig = abdeckung(Q15, weit.regner);
for (const r of weit.regner) r.R = 0.7 * weit.R; // gleiche Menge, kürzere Wurfweite
const aw = abdeckung(Q15, weit.regner);
log(`  Quadrat 15 × 15, Kopf an Kopf: kaum ${r1(aRichtig.stufen.kaum)} %, passt ${r1(aRichtig.stufen.passt)} %; zu weit (Wurfweite 0,7 × Abstand): kaum ${r1(aw.stufen.kaum)} %, zu wenig ${r1(aw.stufen.wenig)} %, nicht erreicht ${r1(aw.stufen.nichtErreicht)} %, viel zu viel ${r1(aw.stufen.viel)} %`);
// Rand-Regner nach außen gedreht (Fehler „falsch herum“)
const aussen = regnerVorschlag(Q15, "rotorduese");
for (const r of aussen.regner) if (r.oeffnung < 360) r.mitte = (r.mitte + 180) % 360;
const aa = abdeckung(Q15, aussen.regner);
log(`  Rand-Regner nach außen gedreht: daneben ${r1(aa.danebenAnteil)} % des Wassers, kaum ${r1(aa.stufen.kaum)} %`);

// Leitungen: L1-Spannbaum je Zone ab dem Ventilkasten (grobe Länge; der Bau
// führt rechtwinklig um Hindernisse herum, leitungen.js)
const KASTEN = [17, 9], HAHN = [15, 8.2];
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
const lZ1 = spannbaumL1([KASTEN, ...zonenRasen[0].map((r) => r.p)]), lZ2 = spannbaumL1([KASTEN, ...zonenRasen[1].map((r) => r.p)]);
const lZ3 = l1(KASTEN, [17, 10.5]) + l1(KASTEN, [1.25, 13.6]), lZ4 = l1(KASTEN, [18.9, 9]) + 1, lHaupt = l1(HAHN, KASTEN);
const pe = lZ1 + lZ2 + lZ3 + lZ4 + lHaupt;
log(`\nLeitungen (grob): Haupt ${r1(lHaupt)} m, Zone 1 ${r1(lZ1)} m, Zone 2 ${r1(lZ2)} m, Zone 3 ${r1(lZ3)} m, Zone 4 ${r1(lZ4)} m → PE-Rohr ${r0(pe)} m, mit 10 % Zugabe ${r0(pe * S.zugabe)} m`);
log(`Tropfrohr mit 10 % Zugabe: ${r0((tropfBeete + tropfHecke) * S.zugabe)} m`);

fs.writeFileSync(new URL("./rechenprobe-ergebnis.txt", import.meta.url), zeilen.join("\n") + "\n");
