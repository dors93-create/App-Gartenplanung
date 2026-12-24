// =========================================================================
// Grünriss – Planansicht: der Zeichen-Baustein (Entwurf für die Vorschau)
// -------------------------------------------------------------------------
// Abgeleitet aus dem Prototyp „Gartenplan Prototyp“ (prototyp.html in
// diesem Ordner): derselbe „Stift“ (rough.js für die Skizze, glatte Formen
// für „Sauber“), dieselbe Papier-Körnung, dieselben Symbole für Rasen,
// Terrasse, Weg, Beet, Wasser, Baum, Hecke und Gartenhaus. Neu dazu: die
// übrigen Typen der App (Haus, Garage, Carport, Überdachung, Gewächshaus,
// Stellplatz, Pool, Zaun), der Nachbarbaum aus Schritt 2, der noch offene
// Rest und – nur zur Orientierung – Nachbarhäuser.
//
// Der Baustein liest einen Garten so, wie er gespeichert ist (Format 5,
// src/gaerten.js): Flurstücke mit ring25832, Objekte in [Länge, Breite].
// Er rechnet alles in Meter auf dem Grundstück um (x nach Osten, y nach
// Norden) und zeichnet dann mit einer „Ansicht“: s Bildpunkte je Meter,
// (ox, oy) = wo der Ursprung auf dem Bildschirm liegt.
//
// In der App käme die Umrechnung aus src/messen.js (proj4) und der noch
// offene Rest aus src/bilanz.js (freieFlaeche). Die Vorschau hat keine
// Bibliotheken außer rough.js – darum steht hier eine eigene, kleine
// UTM-Umrechnung (gegen proj4 geprüft, siehe messungen/utm-vergleich.txt),
// und der offene Rest liegt vorab gerechnet bei den Beispieldaten.
// =========================================================================
"use strict";

// -------------------------------------------------------------------------
// 1. Umrechnung [Länge, Breite] -> UTM32 (EPSG:25832), in Metern
// -------------------------------------------------------------------------
// Klassische Reihe für die Transversale Mercator-Abbildung (GRS80,
// Mittelmeridian 9° Ost, Maßstab 0,9996, Ostwert + 500 000 m).
const nachUtm = (() => {
  const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), ep2 = e2 / (1 - e2);
  const e4 = e2 * e2, e6 = e4 * e2, k0 = 0.9996, lam0 = (9 * Math.PI) / 180;
  return ([lng, lat]) => {
    const phi = (lat * Math.PI) / 180, lam = (lng * Math.PI) / 180;
    const sin = Math.sin(phi), cos = Math.cos(phi), tan = Math.tan(phi);
    const N = a / Math.sqrt(1 - e2 * sin * sin), T = tan * tan, C = ep2 * cos * cos, A = cos * (lam - lam0);
    const M = a * ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi
      - ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi)
      + ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi)
      - ((35 * e6) / 3072) * Math.sin(6 * phi));
    const ost = k0 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5) / 120) + 500000;
    const nord = k0 * (M + N * tan * ((A * A) / 2 + ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24
      + ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6) / 720));
    return [ost, nord];
  };
})();

// -------------------------------------------------------------------------
// 2. Typen der Planansicht – Namen und Stapelfolge wie in src/typen.js,
//    dazu der neue Typ „nachbarbaum“ (Schritt 2)
// -------------------------------------------------------------------------
const PLAN_TYPEN = {
  haus: { name: "Haus", art: "flaeche", rang: 4, gebaeude: true },
  gartenhaus: { name: "Gartenhaus", art: "flaeche", rang: 4, gebaeude: true },
  gewaechshaus: { name: "Gewächshaus", art: "flaeche", rang: 4, gebaeude: true },
  carport: { name: "Carport", art: "flaeche", rang: 4, gebaeude: true },
  garage: { name: "Garage", art: "flaeche", rang: 4, gebaeude: true },
  ueberdachung: { name: "Überdachung", art: "flaeche", rang: 4, gebaeude: true },
  stellplatz: { name: "Stellplatz", art: "flaeche", rang: 2 },
  terrasse: { name: "Terrasse", art: "flaeche", rang: 2 },
  weg: { name: "Weg", art: "flaeche", rang: 2 },
  pool: { name: "Pool", art: "flaeche", rang: 3 },
  beet: { name: "Beet", art: "flaeche", rang: 1 },
  rasen: { name: "Rasen", art: "flaeche", rang: 0 },
  baum: { name: "Baum", art: "kreis", rang: 5 },
  nachbarbaum: { name: "Nachbarbaum", art: "kreis", rang: 5 },
  hecke: { name: "Hecke", art: "linie", rang: 6 },
  zaun: { name: "Zaun", art: "linie", rang: 6 },
};
const typName = (typ) => (PLAN_TYPEN[typ] ? PLAN_TYPEN[typ].name : String(typ));

// -------------------------------------------------------------------------
// 3. Kleine Hilfen: Zufall mit festem Startwert, Geometrie, Pfade
//    (aus dem Prototyp übernommen)
// -------------------------------------------------------------------------
function zufall(startwert) {
  let a = startwert >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function streuwert(text) {
  let h = 2166136261;
  for (const z of String(text)) { h ^= z.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const zwischen = (zz, a, b) => a + (b - a) * zz();
const f1 = (v) => Math.round(v * 10) / 10;

// Fläche eines Rings (Gaußsche Trapezformel) – mit Vorzeichen
function ringFlaecheVz(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}
const ringFlaeche = (ring) => Math.abs(ringFlaecheVz(ring));
// Fläche eines Vielecks (Außenring minus Löcher) bzw. einer Form
const vieleckFlaeche = (vieleck) => vieleck.reduce((s, r, i) => s + (i ? -1 : 1) * ringFlaeche(r), 0);
const formFlaeche = (form) => form.reduce((s, v) => s + vieleckFlaeche(v), 0);
const mitteVon = (ring) => [
  ring.reduce((s, p) => s + p[0], 0) / ring.length,
  ring.reduce((s, p) => s + p[1], 0) / ring.length,
];
function umrissVon(punkte) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const [x, y] of punkte) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
  return { x1, y1, x2, y2 };
}
function imRing([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// In einem Vieleck mit Löchern? (gerade/ungerade über alle Ringe)
const imVieleck = (p, vieleck) => vieleck.reduce((drin, ring) => (imRing(p, ring) ? !drin : drin), false);
const inForm = (p, form) => form.some((v) => imVieleck(p, v));
function abstandStrecke([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function abstandLinie(p, pkte, geschlossen = false) {
  let d = Infinity;
  const n = pkte.length;
  for (let i = 0; i < (geschlossen ? n : n - 1); i++) d = Math.min(d, abstandStrecke(p, pkte[i], pkte[(i + 1) % n]));
  return d;
}
const laengeVon = (pkte) => pkte.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pkte[i][0], p[1] - pkte[i][1]), 0);

// Punkte locker verstreut (mit Mindestabstand) in einem Ring – in
// Bildpunkten. „hoechstens“ begrenzt die Zahl (große Flächen bei kleinem
// Maßstab würden sonst sehr viele Striche bekommen).
function streuePunkte(ring, abstand, zz, versuche = 3000, randAbstand = 0, hoechstens = 600) {
  const u = umrissVon(ring), pkte = [], a2 = abstand * abstand;
  for (let v = 0; v < versuche && pkte.length < hoechstens; v++) {
    const p = [zwischen(zz, u.x1, u.x2), zwischen(zz, u.y1, u.y2)];
    if (!imRing(p, ring)) continue;
    if (randAbstand && abstandLinie(p, ring, true) < randAbstand) continue;
    if (pkte.some((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < a2)) continue;
    pkte.push(p);
  }
  return pkte;
}

const pfadAus = (pkte, zu = true) =>
  pkte.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("") + (zu ? "Z" : "");
const kreisPfad = (cx, cy, r) =>
  `M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;

function wolkenKreis(cx, cy, r, zz, { buckel = 10, tiefe = 0.09, unruhe = 0.6 } = {}) {
  const n = buckel, schritt = (2 * Math.PI) / n, start = zz() * 2 * Math.PI, pkte = [];
  for (let i = 0; i < n; i++) {
    const w = start + (i + (zz() - 0.5) * unruhe * 0.5) * schritt;
    const rr = r * (1 - tiefe * zwischen(zz, 0.55, 1.05));
    pkte.push([cx + rr * Math.cos(w), cy + rr * Math.sin(w), w]);
  }
  let d = `M${f1(pkte[0][0])} ${f1(pkte[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = pkte[i], b = pkte[(i + 1) % n];
    let wb = b[2];
    if (wb < a[2]) wb += 2 * Math.PI;
    const wm = (a[2] + wb) / 2, rk = r * (1 + tiefe * zwischen(zz, 0.5, 1.2));
    d += `Q${f1(cx + rk * Math.cos(wm))} ${f1(cy + rk * Math.sin(wm))} ${f1(b[0])} ${f1(b[1])}`;
  }
  return d + "Z";
}
function buckelStuecke(pkte, amp, schritt, zz) {
  let d = "";
  for (let i = 0; i < pkte.length - 1; i++) {
    const [ax, ay] = pkte[i], [bx, by] = pkte[i + 1];
    const l = Math.hypot(bx - ax, by - ay) || 1, m = Math.max(1, Math.min(400, Math.round(l / schritt)));
    const nx = (by - ay) / l, ny = -(bx - ax) / l;
    for (let k = 0; k < m; k++) {
      const u = [ax + ((bx - ax) * k) / m, ay + ((by - ay) * k) / m];
      const v = [ax + ((bx - ax) * (k + 1)) / m, ay + ((by - ay) * (k + 1)) / m];
      const h = amp * zwischen(zz, 0.6, 1.4);
      d += `Q${f1((u[0] + v[0]) / 2 + nx * h)} ${f1((u[1] + v[1]) / 2 + ny * h)} ${f1(v[0])} ${f1(v[1])}`;
    }
  }
  return d;
}
function wolkenRing(ring, amp, schritt, zz) {
  const pkte = [...ring, ring[0]];
  const folge = ringFlaecheVz(ring) > 0 ? pkte : pkte.slice().reverse();
  return `M${f1(folge[0][0])} ${f1(folge[0][1])}` + buckelStuecke(folge, amp, schritt, zz) + "Z";
}
// Ring nach innen versetzen (für einfache, konvexe Ringe wie Rechtecke)
function einruecken(ring, abstand) {
  const [mx, my] = mitteVon(ring);
  const u = umrissVon(ring);
  const sx = Math.max(0.05, (u.x2 - u.x1 - 2 * abstand) / (u.x2 - u.x1 || 1));
  const sy = Math.max(0.05, (u.y2 - u.y1 - 2 * abstand) / (u.y2 - u.y1 || 1));
  return ring.map(([x, y]) => [mx + (x - mx) * sx, my + (y - my) * sy]);
}
function heckenUmriss(pkte, breite, zz, { amp = 2, schritt = 14, enden = ["rund", "rund"] } = {}) {
  const h = breite / 2, n = pkte.length;
  const richtung = (i) => {
    const a = pkte[Math.max(0, i - 1)], b = pkte[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const links = pkte.map((p, i) => { const [dx, dy] = richtung(i); return [p[0] + dy * h, p[1] - dx * h]; });
  const rechts = pkte.map((p, i) => { const [dx, dy] = richtung(i); return [p[0] - dy * h, p[1] + dx * h]; });
  const kappe = (p, von, nach) => {
    let d = "";
    const w0 = Math.atan2(von[1] - p[1], von[0] - p[0]);
    let w1 = Math.atan2(nach[1] - p[1], nach[0] - p[0]);
    if (w1 < w0) w1 += 2 * Math.PI;
    for (let k = 1; k <= 3; k++) {
      const wa = w0 + ((w1 - w0) * (k - 0.5)) / 3, wb = w0 + ((w1 - w0) * k) / 3, rk = h * zwischen(zz, 1.12, 1.3);
      d += `Q${f1(p[0] + rk * Math.cos(wa))} ${f1(p[1] + rk * Math.sin(wa))} ${f1(p[0] + h * Math.cos(wb))} ${f1(p[1] + h * Math.sin(wb))}`;
    }
    return d;
  };
  const ende = (art, p, von, nach) => (art === "gerade" ? buckelStuecke([von, nach], amp * 0.6, schritt, zz) : kappe(p, von, nach));
  return `M${f1(links[0][0])} ${f1(links[0][1])}` + buckelStuecke(links, amp, schritt, zz) +
    ende(enden[1], pkte[n - 1], links[n - 1], rechts[n - 1]) +
    buckelStuecke(rechts.slice().reverse(), amp, schritt, zz) + ende(enden[0], pkte[0], rechts[0], links[0]) + "Z";
}

// Ist ein Ring ein (gedrehtes) Rechteck? Dann bekommt ein Gebäude ein
// Walmdach. Rückgabe: die vier Ecken, die lange Seite zuerst – oder null.
function alsRechteck(ring) {
  if (ring.length !== 4) return null;
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4], c = ring[(i + 2) % 4];
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    if (Math.abs(u[0] * v[0] + u[1] * v[1]) > 0.04 * Math.hypot(...u) * Math.hypot(...v)) return null;
  }
  const l01 = Math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]);
  const l12 = Math.hypot(ring[2][0] - ring[1][0], ring[2][1] - ring[1][1]);
  return l01 >= l12 ? ring : [ring[1], ring[2], ring[3], ring[0]];
}

// -------------------------------------------------------------------------
// 4. Den gespeicherten Garten in Meter auf dem Grundstück umrechnen
// -------------------------------------------------------------------------
// Rückgabe „plan“: { name, grundstueck (Form), flurstuecke (Ringe),
//   objekte (mit m = Geometrie in Metern), offen (Form), nachbarhaeuser,
//   rahmen (Umriss des Grundstücks), gesamtQm, amtlichQm, vorschlaegeOffen }
// zusatz: was die App selbst rechnen würde (offen, Grundstück als Form,
// Nachbarhäuser vom Kataster) – in der Vorschau vorab gerechnet.
function bereitePlanVor(garten, zusatz = {}) {
  const utmPunkte = garten.flurstuecke.flatMap((f) => f.ring25832);
  const ursprung = [Math.min(...utmPunkte.map((p) => p[0])), Math.min(...utmPunkte.map((p) => p[1]))];
  const ausUtm = ([e, n]) => [e - ursprung[0], n - ursprung[1]];
  const ausLngLat = (p) => ausUtm(nachUtm(p));
  const ohneSchluss = (ring) => {
    const r = ring.slice();
    const a = r[0], b = r[r.length - 1];
    if (r.length > 1 && a[0] === b[0] && a[1] === b[1]) r.pop();
    return r;
  };
  const ringM = (ring) => ohneSchluss(ring).map(ausLngLat);

  const flurstuecke = garten.flurstuecke.map((f) => ohneSchluss(f.ring25832).map(ausUtm));
  const grundstueck = zusatz.grundstueck
    ? zusatz.grundstueck.map((v) => v.map(ringM))
    : flurstuecke.map((r) => [r]);
  const rahmen = umrissVon(flurstuecke.flat());

  const objekte = garten.objekte.map((o) => {
    const m = {};
    if (o.art === "flaeche") {
      m.form = o.multi ? o.multi.map((v) => v.map(ringM)) : [[ringM(o.coords)]];
      m.flaeche = formFlaeche(m.form);
      m.umriss = umrissVon(m.form.flat(2));
    } else if (o.art === "kreis") {
      m.mitte = ausLngLat(o.center);
      m.radius = o.radius;
      m.flaeche = Math.PI * o.radius ** 2;
      m.umriss = { x1: m.mitte[0] - o.radius, y1: m.mitte[1] - o.radius, x2: m.mitte[0] + o.radius, y2: m.mitte[1] + o.radius };
    } else if (o.art === "linie") {
      m.punkte = o.coords.map(ausLngLat);
      m.laenge = laengeVon(m.punkte);
      m.umriss = umrissVon(m.punkte);
    }
    return { ...o, m };
  });
  const offen = (zusatz.offen || []).map((v) => v.map(ringM));
  const nachbarhaeuser = (zusatz.nachbarhaeuser || []).map((r, i) => {
    const ring = ringM(r);
    return { id: "nachbarhaus-" + i, typ: "nachbarhaus", m: { form: [[ring]], flaeche: ringFlaeche(ring), umriss: umrissVon(ring) } };
  });
  const amtlichQm = garten.flurstuecke.reduce((s, f) => s + (Number.isFinite(f.amtlicheFlaeche) ? f.amtlicheFlaeche : NaN), 0);
  return {
    id: garten.id, name: garten.name, geaendert: garten.geaendert,
    grundstueck, flurstuecke, objekte, offen, nachbarhaeuser, rahmen,
    gesamtQm: formFlaeche(grundstueck), amtlichQm,
    offenQm: formFlaeche(offen),
    vorschlaegeOffen: garten.vorschlaege && Array.isArray(garten.vorschlaege.offen) ? garten.vorschlaege.offen.length : 0,
  };
}

// -------------------------------------------------------------------------
// 5. Farben und der „Stift“ (aus dem Prototyp, um Strichelung erweitert)
// -------------------------------------------------------------------------
const NS = "http://www.w3.org/2000/svg";
const FARBE = {
  papier: "#f5efe0", papierSauber: "#fbfaf7",
  graphit: "#3e3b37", graphitHell: "#7a756d", tinte: "#3a3734",
  rasen: "#b5d36b", rasenStrich: "#86ad45",
  blattHell: "#a6cf62", blatt: "#74aa45", blattDunkel: "#3d7431", blattTief: "#2d5a27",
  hecke: "#5c9a3f", heckeDunkel: "#2c5a26",
  platten: "#dcc69a", plattenGrau: "#bdb4a2", fuge: "#9c917e",
  weg: "#c79a5e", wegDunkel: "#946a3a",
  pflaster: "#c9c4bb", pflasterDunkel: "#8f8a82",
  holz: "#a0704a", holzDunkel: "#6f4a2c",
  dach: "#a28f8b", dachDunkel: "#7d6560", dachHell: "#c2b7b1", dachLinie: "#5a3c36",
  hausDach: "#9d9792", hausDunkel: "#77716c", hausHell: "#c1bbb4", hausLinie: "#45403c",
  garage: "#8e98a3", garageDunkel: "#5f6874",
  glas: "#bfe3dc", glasLinie: "#5e9e94",
  wasser: "#a3c7e6", wasserDunkel: "#5f92c6", wand: "#bdb5a8",
  nachbarHell: "#cfe3a8", nachbarDunkel: "#9cc270",
  offen: "#8a857d", offenSauber: "#e3e6ea",
  nachbarhaus: "#9a958d", nachbarhausSauber: "#e7e4dd",
  zaun: "#6b5a48",
  bluete: ["#c7609a", "#e7a9c9", "#c4cf47", "#e0a23a"],
};
const el = (name, attrs = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  return e;
};

function macheStift(stil, svg, defs) {
  const skizze = stil === "skizze";
  const rc = skizze ? rough.svg(svg) : null;
  let zaehler = 0;
  const rund = (g, strichel) => {
    for (const p of g.querySelectorAll("path")) {
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
      if (strichel) p.setAttribute("stroke-dasharray", strichel);
    }
    return g;
  };
  const fuellOptionen = (o) => ({
    seed: o.seed || 1, roughness: o.rau ?? 1.1, bowing: o.biegung ?? 1, stroke: "none",
    fill: o.fuellung, fillStyle: o.flaechig ? "solid" : "hachure",
    hachureAngle: o.winkel ?? -41, hachureGap: o.abstand ?? 4, fillWeight: o.gewicht ?? 1.2,
    disableMultiStrokeFill: o.einfachFuellung ?? false,
  });
  const strichOptionen = (o) => ({
    seed: (o.seed || 1) + 7, roughness: o.rau ?? 1, bowing: o.biegung ?? 1,
    stroke: o.strich, strokeWidth: o.staerke ?? 1, disableMultiStroke: o.einfach ?? !!o.strichel,
  });
  return {
    stil, skizze,
    form(d, o = {}) {
      const g = el("g");
      if (skizze) {
        if (o.fuellung) {
          const fuell = rund(rc.path(d, fuellOptionen(o)));
          fuell.setAttribute("opacity", o.deckkraft ?? 0.6);
          g.append(fuell);
        }
        if (o.strich) {
          const linie = rund(rc.path(d, strichOptionen(o)), o.strichel);
          linie.setAttribute("opacity", o.strichDeckkraft ?? 0.85);
          g.append(linie);
        }
      } else {
        if (o.fuellung) {
          g.append(el("path", { d, fill: o.fuellung, stroke: "none", "fill-rule": "evenodd",
            "fill-opacity": o.sauberDeckkraft ?? Math.min(1, (o.deckkraft ?? 0.6) + 0.3) }));
        }
        if (o.strich) {
          g.append(el("path", { d, fill: "none", stroke: o.strich, "stroke-width": (o.staerke ?? 1) * 0.85,
            "stroke-opacity": o.strichDeckkraft ?? 0.85, "stroke-linejoin": "round", "stroke-linecap": "round",
            "stroke-dasharray": o.strichel }));
        }
      }
      return g;
    },
    linie(pkte, o = {}) {
      if (skizze) {
        const g = rund(pkte.length === 2
          ? rc.line(pkte[0][0], pkte[0][1], pkte[1][0], pkte[1][1], strichOptionen(o))
          : rc.linearPath(pkte, strichOptionen(o)), o.strichel);
        g.setAttribute("opacity", o.strichDeckkraft ?? 0.85);
        return g;
      }
      return el("path", { d: pfadAus(pkte, false), fill: "none", stroke: o.strich, "stroke-width": (o.staerke ?? 1) * 0.85,
        "stroke-opacity": o.strichDeckkraft ?? 0.85, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": o.strichel });
    },
    punkt(x, y, r, farbe, deckkraft = 1) {
      return el("circle", { cx: f1(x), cy: f1(y), r, fill: farbe, "fill-opacity": deckkraft });
    },
    aussparung(d) {
      return el("path", { d, fill: skizze ? "#fff" : FARBE.papierSauber, stroke: "none", "fill-rule": "evenodd" });
    },
    beschnitt(d, evenodd = false) {
      const id = "b" + stil[0] + svg.id + ++zaehler;
      const cp = el("clipPath", { id });
      cp.append(el("path", { d, "clip-rule": evenodd ? "evenodd" : "nonzero" }));
      defs.append(cp);
      return el("g", { "clip-path": `url(#${id})` });
    },
  };
}

// Papier-Körnung und Buntstift (nur Skizze), wirksam auf [x, y, b, h]
function legeFilterAn(defs, [rx, ry, rb, rh], praefix = "") {
  const bereich = `x="${rx}" y="${ry}" width="${rb}" height="${rh}" filterUnits="userSpaceOnUse"`;
  defs.insertAdjacentHTML("beforeend", `
    <filter id="${praefix}papierFaser" ${bereich}>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="11" result="fein"/>
      <feColorMatrix in="fein" type="matrix" result="flecken" values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  1.6 0 0 0 -0.78"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="3" result="grob"/>
      <feColorMatrix in="grob" type="matrix" result="wolken" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0.5 0 0 0 -0.2"/>
      <feMerge><feMergeNode in="wolken"/><feMergeNode in="flecken"/></feMerge>
    </filter>
    <filter id="${praefix}buntstift" ${bereich} color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="korn"/>
      <feColorMatrix in="korn" type="matrix" result="maske" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.4 0 0 0 -0.85"/>
      <feComposite in="SourceGraphic" in2="maske" operator="in" result="gekoernt"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="9" result="welle"/>
      <feDisplacementMap in="gekoernt" in2="welle" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`);
}

// -------------------------------------------------------------------------
// 6. Symbole – je Typ eine Funktion. z: { stift, a (Ansicht), zz, n() }
// -------------------------------------------------------------------------
// Ansicht: Meter -> Bildpunkte. p([x, y]) = [ox + x·s, oy − y·s]
function macheAnsicht({ s, ox, oy }) {
  return {
    s, ox, oy,
    p: ([x, y]) => [ox + x * s, oy - y * s],
    m: (meter) => meter * s,
    zuMeter: ([sx, sy]) => [(sx - ox) / s, (oy - sy) / s],
  };
}
const strichPfad = (d, farbe, staerke, deckkraft) =>
  el("path", { d, fill: "none", stroke: farbe, "stroke-width": staerke, "stroke-opacity": deckkraft,
    "stroke-linecap": "round", "stroke-linejoin": "round" });
// Pfad aus allen Ringen einer Form (Bildpunkte); Löcher über evenodd
const formPfad = (form, a) => form.map((v) => v.map((r) => pfadAus(r.map(a.p))).join("")).join("");
const aussenRinge = (form, a) => form.map((v) => v[0].map(a.p));

function symbolRasen(o, z) {
  const { stift: s, a, zz } = z, d = formPfad(o.m.form, a), g = el("g");
  g.append(s.form(d, { fuellung: FARBE.rasen, deckkraft: 0.28, winkel: -32, abstand: 6, gewicht: 1.1, rau: 1.6, seed: z.n(), sauberDeckkraft: 0.5 }));
  // kurze Schrägstriche – EIN Pfad (schnell), Abstand in Bildpunkten
  const striche = s.beschnitt(d, true);
  let dS = "";
  for (const ring of aussenRinge(o.m.form, a)) {
    for (const [x, y] of streuePunkte(ring, Math.max(a.m(0.42), 13), zz, 1600, 0, 380)) {
      const l = Math.max(a.m(zwischen(zz, 0.25, 0.7)), 4) / 2, w = ((-32 + zwischen(zz, -7, 7)) * Math.PI) / 180;
      dS += `M${f1(x - Math.cos(w) * l)} ${f1(y - Math.sin(w) * l)}L${f1(x + Math.cos(w) * l)} ${f1(y + Math.sin(w) * l)}`;
    }
  }
  striche.append(strichPfad(dS, FARBE.rasenStrich, 1.2, s.skizze ? 0.42 : 0.3));
  g.append(striche);
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: o.rest ? 0.25 : 0.4, rau: 0.8, seed: z.n() }));
  return g;
}

function symbolPlatten(o, z) {
  const { stift: s, a } = z, d = formPfad(o.m.form, a), g = el("g");
  g.append(s.form(d, { fuellung: FARBE.platten, deckkraft: 0.46, winkel: -50, abstand: 3.6, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.75 }));
  g.append(s.form(d, { fuellung: FARBE.plattenGrau, deckkraft: 0.26, winkel: 36, abstand: 6.5, gewicht: 1, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.12 }));
  // Fugen 80 × 40 cm im Läuferverband – nur, wenn sie nicht zu dicht stehen
  if (a.m(0.4) >= 4) {
    const u = o.m.umriss, b = 0.8, h = 0.4;
    let dF = "";
    for (let y = u.y1, reihe = 0; y < u.y2 - 0.01; y += h, reihe++) {
      const [lx, ly] = a.p([u.x1, y]), [rx] = a.p([u.x2, y]);
      if (y > u.y1) dF += `M${f1(lx)} ${f1(ly)}H${f1(rx)}`;
      for (let x = u.x1 + (reihe % 2 ? b / 2 : b); x < u.x2 - 0.05; x += b) {
        const [px, py] = a.p([x, y]), [, qy] = a.p([x, Math.min(y + h, u.y2)]);
        dF += `M${f1(px)} ${f1(py)}V${f1(qy)}`;
      }
    }
    const fugen = s.beschnitt(d);
    fugen.append(strichPfad(dF, FARBE.fuge, 0.7, s.skizze ? 0.38 : 0.3));
    g.append(fugen);
  }
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.6, rau: 0.8, seed: z.n() }));
  return g;
}

function symbolWeg(o, z) {
  const { stift: s, a, zz } = z, d = formPfad(o.m.form, a), g = el("g");
  g.append(s.form(d, { fuellung: FARBE.weg, deckkraft: 0.62, winkel: 82, abstand: 2.8, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: 0.7 }));
  let dK = "";
  for (const ring of aussenRinge(o.m.form, a)) {
    for (const [x, y] of streuePunkte(ring, Math.max(a.m(0.075), 2.8), zz, 2400, 0, 500)) {
      const r = zwischen(zz, 0.35, 0.8);
      dK += `M${f1(x - r)} ${f1(y)}h${f1(2 * r)}`;
    }
  }
  g.append(strichPfad(dK, FARBE.wegDunkel, 1.3, 0.5));
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.55, rau: 0.8, seed: z.n() }));
  return g;
}

function symbolStellplatz(o, z) {
  const { stift: s, a } = z, d = formPfad(o.m.form, a), g = el("g");
  g.append(s.form(d, { fuellung: FARBE.pflaster, deckkraft: 0.55, winkel: 45, abstand: 3.2, gewicht: 1.1, rau: 1.1, seed: z.n(), sauberDeckkraft: 0.7 }));
  // Pflaster: lockeres Raster (1 m), wenn es nicht zu dicht wird
  if (a.m(1) >= 7) {
    const u = o.m.umriss;
    let dR = "";
    for (let x = Math.ceil(u.x1); x < u.x2; x += 1) { const [px, py] = a.p([x, u.y1]), [, qy] = a.p([x, u.y2]); dR += `M${f1(px)} ${f1(py)}V${f1(qy)}`; }
    for (let y = Math.ceil(u.y1); y < u.y2; y += 1) { const [px, py] = a.p([u.x1, y]), [qx] = a.p([u.x2, y]); dR += `M${f1(px)} ${f1(py)}H${f1(qx)}`; }
    const raster = s.beschnitt(d);
    raster.append(strichPfad(dR, FARBE.pflasterDunkel, 0.6, 0.35));
    g.append(raster);
  }
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.55, rau: 0.8, seed: z.n() }));
  return g;
}

// Stauden-Tupfen (Prototyp, vereinfacht: sonnige Stauden mit Blütenpunkten)
function staudenTupfen(ring, z) {
  const { a, zz, stift } = z, g = el("g");
  const pkte = streuePunkte(ring, Math.max(a.m(0.23), 6), zz, 2200, Math.max(a.m(0.06), 1.5), 420);
  let dS = "";
  const blueten = [];
  for (const [x, y] of pkte) {
    const r = Math.max(a.m(zwischen(zz, 0.05, 0.085)), 1.6);
    const w = zz() * 2 * Math.PI;
    dS += `M${f1(x + Math.cos(w) * r)} ${f1(y + Math.sin(w) * r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x - Math.cos(w) * r)} ${f1(y - Math.sin(w) * r)}`;
    if (zz() < 0.45) blueten.push([x + zwischen(zz, -2, 2), y + zwischen(zz, -2, 2), FARBE.bluete[Math.floor(zz() * FARBE.bluete.length)]]);
  }
  g.append(strichPfad(dS, FARBE.blattDunkel, stift.skizze ? 0.9 : 0.8, stift.skizze ? 0.55 : 0.3));
  for (const [x, y, farbe] of blueten) g.append(el("circle", { cx: f1(x), cy: f1(y), r: f1(zwischen(zz, 1.1, 1.8)), fill: farbe, "fill-opacity": stift.skizze ? 0.75 : 0.6 }));
  return g;
}
function symbolBeet(o, z) {
  const { stift: s, a, zz } = z, d = formPfad(o.m.form, a), g = el("g");
  for (const v of o.m.form) {
    const innen = einruecken(v[0], Math.min(0.1, (o.m.umriss.x2 - o.m.umriss.x1) / 8)).map(a.p);
    const dW = wolkenRing(innen, Math.max(a.m(0.05), 1), Math.max(a.m(0.24), 5), zz);
    g.append(s.form(dW, { fuellung: FARBE.blattHell, deckkraft: 0.6, winkel: -38, abstand: 3.4, gewicht: 1.3, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.75 }));
    g.append(s.form(dW, { fuellung: FARBE.blatt, deckkraft: 0.3, winkel: -62, abstand: 5.5, gewicht: 1.1, rau: 1.4, seed: z.n(), sauberDeckkraft: 0.18 }));
    g.append(staudenTupfen(innen, z));
    g.append(s.form(dW, { strich: FARBE.blatt, staerke: 0.8, strichDeckkraft: 0.5, rau: 0.6, einfach: true, seed: z.n() }));
  }
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.55, rau: 0.8, seed: z.n() }));
  return g;
}

function symbolPool(o, z) {
  const { stift: s, a } = z, g = el("g");
  for (const v of o.m.form) {
    const aussen = pfadAus(v[0].map(a.p)), innenPx = einruecken(v[0], 0.12).map(a.p), innen = pfadAus(innenPx);
    g.append(s.aussparung(aussen));
    const rand = s.beschnitt(aussen + innen, true);
    rand.append(s.form(aussen, { fuellung: FARBE.wand, deckkraft: 0.5, winkel: 20, abstand: 2.4, gewicht: 1, rau: 0.8, seed: z.n(), sauberDeckkraft: 0.6 }));
    g.append(rand);
    g.append(s.form(innen, { fuellung: FARBE.wasser, deckkraft: 0.72, winkel: -62, abstand: 2.5, gewicht: 1.2, rau: 1.1, seed: z.n(), sauberDeckkraft: 0.8 }));
    const u = umrissVon(innenPx), t = Math.max(a.m(0.25), 2);
    const band = [[u.x1, u.y1], [u.x2, u.y1], [u.x2, u.y1 + t], [u.x1 + t, u.y1 + t], [u.x1 + t, u.y2], [u.x1, u.y2]];
    const tiefe = s.beschnitt(innen);
    tiefe.append(s.form(pfadAus(band), { fuellung: FARBE.wasserDunkel, deckkraft: 0.5, winkel: -62, abstand: 2.2, gewicht: 1.2, rau: 1, seed: z.n(), sauberDeckkraft: 0.35 }));
    g.append(tiefe);
    if (u.x2 - u.x1 > 30) {
      for (const anteil of [0.28, 0.72]) {
        const cx = u.x1 + (u.x2 - u.x1) * anteil, cy = (u.y1 + u.y2) / 2;
        for (const r of [2.2, 5, 8.2]) g.append(s.form(kreisPfad(cx, cy, r), { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.45, rau: 0.6, einfach: true, seed: z.n() }));
      }
    }
    g.append(s.form(aussen, { strich: FARBE.graphit, staerke: 1.3, strichDeckkraft: 0.85, rau: 0.8, seed: z.n() }));
    g.append(s.form(innen, { strich: FARBE.graphit, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.6, seed: z.n() }));
  }
  return g;
}

// Walmdach auf einem (gedrehten) Rechteck: First in der langen Richtung,
// vier Dachflächen, je nach Lage zum Licht (von Nordosten) heller/dunkler.
function walmdach(ecken, farben, z) {
  const { stift: s, a } = z, g = el("g");
  const [p0, p1, p2, p3] = ecken;
  const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), W = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const u = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L];
  const m03 = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], m12 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const r1 = [m03[0] + (u[0] * W) / 2, m03[1] + (u[1] * W) / 2], r2 = [m12[0] - (u[0] * W) / 2, m12[1] - (u[1] * W) / 2];
  const flaechen = [[p0, p1, r2, r1], [p1, p2, r2], [p2, p3, r1, r2], [p3, p0, r1]];
  const licht = [Math.SQRT1_2, Math.SQRT1_2]; // aus Nordosten
  const mitte = mitteVon(ecken);
  const aussen = pfadAus(ecken.map(a.p));
  g.append(s.aussparung(aussen));
  for (const f of flaechen) {
    const fm = mitteVon(f), nrm = [fm[0] - mitte[0], fm[1] - mitte[1]], l = Math.hypot(...nrm) || 1;
    const hell = (nrm[0] * licht[0] + nrm[1] * licht[1]) / l; // −1 … 1
    const farbe = hell > 0.35 ? farben.hell : hell > -0.35 ? farben.mittel : farben.dunkel;
    const winkel = Math.abs(nrm[0]) > Math.abs(nrm[1]) ? -40 : 50;
    g.append(s.form(pfadAus(f.map(a.p)), { fuellung: farbe, deckkraft: 0.58, winkel, abstand: 2.5, gewicht: 1.2, rau: 0.9, seed: z.n(), sauberDeckkraft: 0.66 }));
  }
  for (const grat of [[r1, r2], [p0, r1], [p3, r1], [p1, r2], [p2, r2]]) g.append(s.linie(grat.map(a.p), { strich: farben.linie, staerke: 1.05, strichDeckkraft: 0.8, rau: 0.5, seed: z.n() }));
  g.append(s.form(aussen, { strich: farben.linie, staerke: 1.5, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() }));
  return g;
}
const DACH_HAUS = () => ({ hell: FARBE.hausHell, mittel: FARBE.hausDach, dunkel: FARBE.hausDunkel, linie: FARBE.hausLinie });
const DACH_GARTENHAUS = () => ({ hell: FARBE.dachHell, mittel: FARBE.dach, dunkel: FARBE.dachDunkel, linie: FARBE.dachLinie });

function gebaeudeFlach(o, z, fuell, linie, winkel = 45) {
  const { stift: s, a } = z, d = formPfad(o.m.form, a), g = el("g");
  g.append(s.aussparung(d));
  g.append(s.form(d, { fuellung: fuell, deckkraft: 0.55, winkel, abstand: 2.6, gewicht: 1.2, rau: 0.9, seed: z.n(), sauberDeckkraft: 0.7 }));
  g.append(s.form(d, { fuellung: linie, deckkraft: 0.22, winkel: winkel + 90, abstand: 5, gewicht: 1, rau: 0.9, seed: z.n(), sauberDeckkraft: 0.1 }));
  g.append(s.form(d, { strich: linie, staerke: 1.5, strichDeckkraft: 0.9, rau: 0.7, seed: z.n() }));
  return g;
}
function symbolHaus(o, z) {
  const r = o.m.form.length === 1 && o.m.form[0].length === 1 ? alsRechteck(o.m.form[0][0]) : null;
  return r ? walmdach(r, DACH_HAUS(), z) : gebaeudeFlach(o, z, FARBE.hausDach, FARBE.hausLinie);
}
function symbolGartenhaus(o, z) {
  const r = o.m.form.length === 1 && o.m.form[0].length === 1 ? alsRechteck(o.m.form[0][0]) : null;
  return r ? walmdach(r, DACH_GARTENHAUS(), z) : gebaeudeFlach(o, z, FARBE.dach, FARBE.dachLinie);
}
// Garage: Flachdach – Fläche mit Attika (zweite Linie innen)
function symbolGarage(o, z) {
  const { stift: s, a } = z, g = gebaeudeFlach(o, z, FARBE.garage, FARBE.garageDunkel, 60);
  for (const v of o.m.form) g.append(s.form(pfadAus(einruecken(v[0], 0.3).map(a.p)), { strich: FARBE.garageDunkel, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.5, seed: z.n() }));
  return g;
}
// Carport und Überdachung: offen – gestrichelter Rand, leichte Schraffur
function symbolOffenesDach(o, z, mitKreuz) {
  const { stift: s, a } = z, d = formPfad(o.m.form, a), g = el("g");
  g.append(s.form(d, { fuellung: mitKreuz ? FARBE.garage : FARBE.hausHell, deckkraft: 0.3, winkel: 30, abstand: 6, gewicht: 1, rau: 1, seed: z.n(), sauberDeckkraft: 0.28 }));
  if (mitKreuz) {
    for (const v of o.m.form) {
      const r = alsRechteck(v[0]) || v[0];
      if (r.length >= 4) {
        g.append(s.linie([a.p(r[0]), a.p(r[2])], { strich: FARBE.graphitHell, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.5, seed: z.n() }));
        g.append(s.linie([a.p(r[1]), a.p(r[3])], { strich: FARBE.graphitHell, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.5, seed: z.n() }));
      }
    }
  }
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 1.2, strichDeckkraft: 0.8, rau: 0.6, strichel: "6 4", seed: z.n() }));
  return g;
}
function symbolGewaechshaus(o, z) {
  const { stift: s, a } = z, d = formPfad(o.m.form, a), g = el("g");
  g.append(s.aussparung(d));
  g.append(s.form(d, { fuellung: FARBE.glas, deckkraft: 0.5, winkel: -20, abstand: 3.5, gewicht: 1, rau: 0.8, seed: z.n(), sauberDeckkraft: 0.6 }));
  // Glasscheiben: Sprossen quer zur langen Seite, dazu der First
  for (const v of o.m.form) {
    const r = alsRechteck(v[0]);
    if (!r) continue;
    const [p0, p1, p2, p3] = r, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const n = Math.max(2, Math.round(L / 0.75));
    const sprossen = [];
    for (let k = 1; k < n; k++) {
      const t = k / n;
      sprossen.push([[p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t], [p3[0] + (p2[0] - p3[0]) * t, p3[1] + (p2[1] - p3[1]) * t]]);
    }
    if (a.m(L / n) >= 4) for (const sp of sprossen) g.append(s.linie(sp.map(a.p), { strich: FARBE.glasLinie, staerke: 0.7, strichDeckkraft: 0.55, rau: 0.3, einfach: true, seed: z.n() }));
    const m03 = [(p0[0] + p3[0]) / 2, (p0[1] + p3[1]) / 2], m12 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    g.append(s.linie([a.p(m03), a.p(m12)], { strich: FARBE.glasLinie, staerke: 1, strichDeckkraft: 0.75, rau: 0.4, seed: z.n() }));
  }
  g.append(s.form(d, { strich: FARBE.glasLinie, staerke: 1.4, strichDeckkraft: 0.9, rau: 0.6, seed: z.n() }));
  return g;
}

// Krone (Baum): Grundton, Glanz oben rechts, Schatten-Sichel unten links
function krone(d, cx, cy, r, z, farben, deckkraft = 0.62) {
  const { stift: s } = z, g = el("g"), k = r * 1.35;
  const kasten = pfadAus([[cx - k, cy - k], [cx + k, cy - k], [cx + k, cy + k], [cx - k, cy + k]]);
  g.append(s.aussparung(d));
  const basis = s.skizze ? s.beschnitt(d + kreisPfad(cx + 0.34 * r, cy - 0.34 * r, r * 0.36), true) : s.beschnitt(d);
  basis.append(s.form(kasten, { fuellung: farben.hell, deckkraft, winkel: -48, abstand: 3, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: deckkraft + 0.26 }));
  if (!s.skizze) basis.append(el("circle", { cx: f1(cx + 0.3 * r), cy: f1(cy - 0.3 * r), r: f1(r * 0.55), fill: "url(#glanz)" }));
  g.append(basis);
  const innen = s.beschnitt(d), sichel = s.beschnitt(kasten + kreisPfad(cx + 0.3 * r, cy - 0.3 * r, r * 0.9), true);
  sichel.append(s.form(kasten, { fuellung: farben.dunkel, deckkraft: deckkraft - 0.02, winkel: -60, abstand: 2.3, gewicht: 1.3, rau: 1.2, seed: z.n(), sauberDeckkraft: deckkraft + 0.08 }));
  innen.append(sichel);
  g.append(innen);
  return g;
}
function symbolBaum(o, z) {
  const { stift: s, a, zz } = z, [cx, cy] = a.p(o.m.mitte), r = a.m(o.m.radius), g = el("g");
  const gross = o.m.radius >= 3;
  const d = wolkenKreis(cx, cy, r, zz, { buckel: gross ? 19 : 11, tiefe: gross ? 0.03 : 0.065 });
  g.append(krone(d, cx, cy, r, z, { hell: FARBE.blattHell, dunkel: FARBE.blattDunkel }));
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 0.95, strichDeckkraft: 0.82, rau: 0.9, seed: z.n() }));
  if (s.skizze && r > 14) {
    let dI = "";
    for (let k = 0; k < (gross ? 5 : 3); k++) {
      const w = (0.55 + zwischen(zz, -0.28, 0.28)) * Math.PI, e = r * zwischen(zz, 0.45, 0.7), rb = r * zwischen(zz, 0.16, 0.24);
      const mx = cx + Math.cos(w) * e, my = cy + Math.sin(w) * e;
      dI += `M${f1(mx - rb)} ${f1(my)}A${f1(rb)} ${f1(rb)} 0 0 0 ${f1(mx + rb)} ${f1(my)}`;
    }
    g.append(strichPfad(dI, FARBE.graphit, 0.75, 0.4));
  }
  g.append(s.punkt(cx, cy, gross ? 2.2 : 1.6, FARBE.graphit, 0.9));
  return g;
}
// Nachbarbaum: heller, gestrichelter Rand, ohne Laub-Bögen (Schritt 2)
function symbolNachbarbaum(o, z) {
  const { stift: s, a, zz } = z, [cx, cy] = a.p(o.m.mitte), r = a.m(o.m.radius), g = el("g");
  const d = wolkenKreis(cx, cy, r, zz, { buckel: 16, tiefe: 0.035 });
  g.append(krone(d, cx, cy, r, z, { hell: FARBE.nachbarHell, dunkel: FARBE.nachbarDunkel }, 0.42));
  g.append(s.form(d, { strich: FARBE.graphitHell, staerke: 1, strichDeckkraft: 0.75, rau: 0.7, strichel: "5 4", seed: z.n() }));
  g.append(s.punkt(cx, cy, 1.6, FARBE.graphitHell, 0.8));
  return g;
}
function symbolHecke(o, z) {
  const { stift: s, a, zz } = z, hoch = (o.hoehe || 1) >= 1, g = el("g");
  const breite = Math.max(a.m(o.breite || 0.8), 3.5);
  const d = heckenUmriss(o.m.punkte.map(a.p), breite, zz, { amp: Math.min(hoch ? 2.3 : 1.7, breite / 4), schritt: Math.max(a.m(hoch ? 0.26 : 0.2), 4) });
  g.append(s.aussparung(d));
  g.append(s.form(d, { fuellung: hoch ? FARBE.hecke : FARBE.blatt, deckkraft: 0.66, winkel: -35, abstand: 2.4, gewicht: 1.3, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.85 }));
  g.append(s.form(d, { fuellung: hoch ? FARBE.heckeDunkel : FARBE.blattDunkel, deckkraft: hoch ? 0.42 : 0.3, winkel: -72, abstand: 3.4, gewicht: 1.2, rau: 1.3, seed: z.n(), sauberDeckkraft: 0.28 }));
  g.append(s.form(d, { strich: FARBE.graphit, staerke: 1.1, strichDeckkraft: 0.85, rau: 0.9, seed: z.n() }));
  return g;
}
// Zaun: dünne Linie mit Pfosten (etwa alle 2,5 m)
function symbolZaun(o, z) {
  const { stift: s, a } = z, pkte = o.m.punkte.map(a.p), g = el("g");
  g.append(s.linie(pkte, { strich: FARBE.zaun, staerke: 1.2, strichDeckkraft: 0.85, rau: 0.5, biegung: 0.4, seed: z.n() }));
  const abstand = Math.max(a.m(2.5), 10);
  for (let i = 0; i < pkte.length - 1; i++) {
    const [ax, ay] = pkte[i], [bx, by] = pkte[i + 1], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / abstand));
    for (let k = 0; k <= n; k++) {
      if (k === 0 && i > 0) continue;
      g.append(el("rect", { x: f1(ax + ((bx - ax) * k) / n - 1.6), y: f1(ay + ((by - ay) * k) / n - 1.6), width: 3.2, height: 3.2, fill: FARBE.zaun, "fill-opacity": 0.9 }));
    }
  }
  return g;
}
// Noch offen: leise graue Schraffur bzw. hellgraue Fläche
function symbolOffen(form, z) {
  const { stift: s, a } = z, d = formPfad(form, a), g = el("g");
  if (s.skizze) g.append(s.form(d, { fuellung: FARBE.offen, deckkraft: 0.22, winkel: 45, abstand: 7, gewicht: 0.9, rau: 1.3, seed: z.n() }));
  else g.append(el("path", { d, fill: FARBE.offenSauber, "fill-opacity": 0.75, "fill-rule": "evenodd" }));
  return g;
}
function symbolNachbarhaus(o, z) {
  const { stift: s, a } = z, d = formPfad(o.m.form, a), g = el("g");
  if (s.skizze) g.append(s.form(d, { fuellung: FARBE.nachbarhaus, deckkraft: 0.2, winkel: -45, abstand: 4.5, gewicht: 0.9, rau: 1, seed: z.n() }));
  else g.append(el("path", { d, fill: FARBE.nachbarhausSauber, "fill-opacity": 0.9 }));
  g.append(s.form(d, { strich: FARBE.graphitHell, staerke: 0.9, strichDeckkraft: 0.6, rau: 0.6, strichel: "4 3", seed: z.n() }));
  return g;
}

const SYMBOLE = {
  rasen: symbolRasen, terrasse: symbolPlatten, weg: symbolWeg, stellplatz: symbolStellplatz,
  beet: symbolBeet, pool: symbolPool,
  haus: symbolHaus, gartenhaus: symbolGartenhaus, garage: symbolGarage, gewaechshaus: symbolGewaechshaus,
  carport: (o, z) => symbolOffenesDach(o, z, true), ueberdachung: (o, z) => symbolOffenesDach(o, z, false),
  baum: symbolBaum, nachbarbaum: symbolNachbarbaum, hecke: symbolHecke, zaun: symbolZaun,
  nachbarhaus: symbolNachbarhaus,
};

// -------------------------------------------------------------------------
// 7. Schrift und Etiketten
// -------------------------------------------------------------------------
const SCHRIFT = {
  skizze: { familie: '"Caveat Variable", "Bradley Hand", cursive', gross: 19, klein: 15, zeile: 1.0, gewicht: 520, farbe: FARBE.tinte, leise: "#6f6a63", halo: FARBE.papier },
  sauber: { familie: '"Geist Variable", system-ui, sans-serif', gross: 12.5, klein: 11, zeile: 1.3, gewicht: 500, farbe: "#374151", leise: "#6b7280", halo: FARBE.papierSauber },
};
const messKontext = document.createElement("canvas").getContext("2d");
function textBreite(text, groesse, sch) {
  messKontext.font = `${sch.gewicht} ${groesse}px ${sch.familie}`;
  return messKontext.measureText(text).width;
}
const zahlDe = (v, stellen = 0) => v.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
const qmText = (qm) => `${zahlDe(Math.round(qm))} m²`;
// Länge wie die Etiketten im Editor: eine Nachkommastelle, ganze ohne „,0“
const meterText = (m) => (Math.abs(m - Math.round(m)) < 0.05 ? `${zahlDe(Math.round(m))} m` : `${zahlDe(m, 1)} m`);

// Ein Punkt tief im Inneren einer Fläche (für das Etikett): die Mitte, wenn
// sie innen liegt, sonst der innere Rasterpunkt mit dem größten Abstand zum
// Rand (einfacher Ersatz für „polylabel“).
function etikettPunkt(vieleck) {
  const ring = vieleck[0], u = umrissVon(ring);
  let best = null, bestD = -1;
  const pruefe = (p) => {
    if (!imVieleck(p, vieleck)) return;
    const d = Math.min(...vieleck.map((r) => abstandLinie(p, r, true)));
    if (d > bestD) { bestD = d; best = p; }
  };
  pruefe(mitteVon(ring));
  if (bestD > Math.min(u.x2 - u.x1, u.y2 - u.y1) * 0.35) return { p: best, d: bestD };
  for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) pruefe([u.x1 + ((u.x2 - u.x1) * i) / 10, u.y1 + ((u.y2 - u.y1) * j) / 10]);
  return best ? { p: best, d: bestD } : null;
}

// Mögliche Stellen für ein Etikett in einer Fläche: innere Rasterpunkte,
// die mit dem größten Abstand zum Rand zuerst (der beste aus etikettPunkt
// ganz vorn).
function etikettStellen(vieleck, anzahl = 18) {
  const ring = vieleck[0], u = umrissVon(ring), stellen = [];
  const bester = etikettPunkt(vieleck);
  if (bester) stellen.push(bester);
  const n = 11;
  for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
    const p = [u.x1 + ((u.x2 - u.x1) * i) / n, u.y1 + ((u.y2 - u.y1) * j) / n];
    if (!imVieleck(p, vieleck)) continue;
    stellen.push({ p, d: Math.min(...vieleck.map((r) => abstandLinie(p, r, true))) });
  }
  return [stellen[0], ...stellen.slice(1).sort((x, y) => y.d - x.d)].filter(Boolean).slice(0, anzahl);
}
const rangVon = (o) => (PLAN_TYPEN[o.typ] ? PLAN_TYPEN[o.typ].rang : o.typ === "offen" ? -1 : 2);
// Liegt der Punkt (Meter) unter einem dieser Objekte?
function unterObjekt(p, liste) {
  return liste.some((x) => (x.m.form ? inForm(p, x.m.form)
    : x.m.mitte ? Math.hypot(p[0] - x.m.mitte[0], p[1] - x.m.mitte[1]) <= x.m.radius
      : x.m.punkte ? abstandLinie(p, x.m.punkte) <= (x.breite || 0.3) / 2 + 0.15 : false));
}

// Etiketten setzen: Name (oder Typ) und – wo Platz ist – die Fläche.
// Größere und benannte zuerst; was nicht ganz in seine Fläche passt oder
// ein anderes Etikett berührt, entfällt (beim Hineinzoomen erscheint es).
function setzeEtiketten(ebene, plan, z, rahmen) {
  const { stift: s, a } = z, sch = SCHRIFT[s.stil];
  const kandidaten = [];
  const flaechenEtikett = (objekt, form, zeile1, zeile2, leise = false) => {
    let groesstes = form[0], gf = -1;
    for (const v of form) { const f = vieleckFlaeche(v); if (f > gf) { gf = f; groesstes = v; } }
    const stellen = etikettStellen(groesstes);
    if (stellen.length) kandidaten.push({ objekt, vieleck: groesstes, stellen: stellen.map((x) => x.p), zeilen: [zeile1, zeile2].filter(Boolean), leise, prio: (objekt.name ? 1e9 : 0) + gf });
  };
  for (const o of plan.objekte) {
    const t = PLAN_TYPEN[o.typ];
    if (!t) continue;
    if (t.art === "flaeche") {
      flaechenEtikett(o, o.m.form, o.name || t.name, qmText(o.m.flaeche));
    } else if (t.art === "kreis" && o.name) {
      kandidaten.push({ objekt: o, kreis: true, stellen: [o.m.mitte], zeilen: [o.name], prio: 1e9 + o.m.flaeche });
    }
  }
  if (plan.offenQm >= 1 && plan.offen.length) flaechenEtikett({ typ: "offen" }, plan.offen, "noch offen", null, true);

  const gesetzt = [];
  const frei = (k) => gesetzt.every((b) => k.x2 + 3 < b.x1 || b.x2 + 3 < k.x1 || k.y2 + 2 < b.y1 || b.y2 + 2 < k.y1);
  const imSichtfeld = (k) => k.x1 >= rahmen.x1 && k.x2 <= rahmen.x2 && k.y1 >= rahmen.y1 && k.y2 <= rahmen.y2;
  kandidaten.sort((p, q) => q.prio - p.prio);
  // Ein Etikett darf nicht auf etwas stehen, das über seinem Objekt liegt
  // (das Wort „Rasen“ nicht auf dem Beet, das auf dem Rasen liegt).
  const darueber = (o) => plan.objekte.filter((x) => x !== o && (rangVon(x) > rangVon(o) || (rangVon(x) === rangVon(o) && (x.m.flaeche || 0) < (o.m.flaeche || 0))));
  const schreibe = (k, zeilen, groessen, px, py, kasten) => {
    gesetzt.push(kasten);
    const text = el("text", { "font-family": sch.familie, "font-weight": sch.gewicht, fill: k.leise ? sch.leise : sch.farbe,
      "text-anchor": "middle", "paint-order": "stroke", stroke: sch.halo, "stroke-width": 3, "stroke-linejoin": "round", "stroke-opacity": 0.85 });
    let y = kasten.y1 + 1;
    zeilen.forEach((tx, i) => {
      y += groessen[i] * sch.zeile;
      const span = el("tspan", { x: f1(px), y: f1(y - groessen[i] * 0.22), "font-size": groessen[i], fill: i ? sch.leise : undefined });
      span.textContent = tx;
      text.append(span);
    });
    if (s.skizze) text.setAttribute("transform", `rotate(${zwischen(z.zz, -1.4, 1.1).toFixed(2)} ${f1(px)} ${f1((kasten.y1 + kasten.y2) / 2)})`);
    text.dataset.etikett = k.objekt.id || k.objekt.typ;
    ebene.append(text);
  };
  for (const k of kandidaten) {
    const oben = k.objekt.m ? darueber(k.objekt) : plan.objekte;
    let fertig = false;
    for (const zeilen of k.zeilen.length > 1 ? [k.zeilen, k.zeilen.slice(0, 1)] : [k.zeilen]) {
      const groessen = zeilen.map((_, i) => (i ? sch.klein : sch.gross));
      const b = Math.max(...zeilen.map((tx, i) => textBreite(tx, groessen[i], sch))) + 4;
      const hh = groessen.reduce((sum, g) => sum + g * sch.zeile, 0) + 2;
      for (const stelle of k.stellen) {
        const [px, py] = a.p(stelle);
        let kasten = { x1: px - b / 2, x2: px + b / 2, y1: py - hh / 2, y2: py + hh / 2 };
        let passt;
        if (k.kreis) {
          const r = a.m(k.objekt.m.radius);
          passt = Math.hypot(b / 2, hh / 2) <= r * 0.95;
          if (!passt) {
            // Unter die Krone – aber nur über Rasen, offener Fläche oder
            // Papier: Auf einem Gebäude oder Beet läse sich der Baumname
            // wie dessen Name.
            kasten = { x1: px - b / 2, x2: px + b / 2, y1: py + r + 2, y2: py + r + 2 + hh };
            const proben = [];
            for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) proben.push(a.zuMeter([kasten.x1 + (kasten.x2 - kasten.x1) * fx, kasten.y1 + (kasten.y2 - kasten.y1) * fy]));
            const stoerend = plan.objekte.filter((x) => x !== k.objekt && x.typ !== "rasen" && x.m.form);
            passt = proben.every((pm) => !unterObjekt(pm, stoerend));
          }
        } else {
          // neun Prüfpunkte: Ecken, Kantenmitten, Mitte – alle in der Fläche, keiner verdeckt
          const proben = [];
          for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) proben.push(a.zuMeter([kasten.x1 + (kasten.x2 - kasten.x1) * fx, kasten.y1 + (kasten.y2 - kasten.y1) * fy]));
          passt = proben.every((p) => imVieleck(p, k.vieleck) && !unterObjekt(p, oben));
        }
        if (passt && frei(kasten) && imSichtfeld(kasten)) { schreibe(k, zeilen, groessen, px, (kasten.y1 + kasten.y2) / 2, kasten); fertig = true; break; }
      }
      if (fertig) break;
    }
  }
  return gesetzt.length;
}

// Seitenlängen des Grundstücks: außen neben jeder Seite, entlang der Seite
function setzeSeitenlaengen(ebene, plan, z) {
  const { stift: s, a } = z, sch = SCHRIFT[s.stil], groesse = s.skizze ? 15.5 : 10.5;
  for (const v of plan.grundstueck) {
    // In Metern (y nach Norden) heißt eine positive Fläche: gegen den
    // Uhrzeigersinn. Dann zeigt die Normale (dy, −dx) im Bild nach innen.
    const ring = v[0], gegenUhr = ringFlaecheVz(ring) > 0;
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 1.5) continue;
      const text = meterText(l), b = textBreite(text, groesse, sch);
      const [px, py] = a.p(p), [qx, qy] = a.p(q), lpx = Math.hypot(qx - px, qy - py);
      if (lpx < b + 10) continue;
      // Normale nach außen (im Bild: y nach unten)
      let nx = (qy - py) / lpx, ny = -(qx - px) / lpx;
      if (gegenUhr) { nx = -nx; ny = -ny; }
      const mx = (px + qx) / 2 + nx * (groesse * 0.75), my = (py + qy) / 2 + ny * (groesse * 0.75);
      let w = (Math.atan2(qy - py, qx - px) * 180) / Math.PI;
      if (w > 90) w -= 180;
      if (w < -90) w += 180;
      const t = el("text", { x: f1(mx), y: f1(my + groesse * 0.32), "font-family": sch.familie, "font-size": groesse, "font-weight": sch.gewicht,
        fill: sch.leise, "text-anchor": "middle", transform: `rotate(${f1(w)} ${f1(mx)} ${f1(my)})` });
      t.textContent = text;
      ebene.append(t);
    }
  }
}

// -------------------------------------------------------------------------
// 8. Den Plan zeichnen
// -------------------------------------------------------------------------
// optionen: { stil, ansicht {s, ox, oy}, breite, hoehe, nachbarhaeuser }
// Rückgabe: { ms, objekte, etiketten }
function zeichnePlan(svg, plan, optionen) {
  const start = performance.now();
  const { stil, breite, hoehe } = optionen;
  const a = macheAnsicht(optionen.ansicht);
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);
  svg.setAttribute("width", breite);
  svg.setAttribute("height", hoehe);
  const defs = el("defs");
  svg.append(defs);
  const rahmen = [0, 0, breite, hoehe];
  if (stil === "skizze") legeFilterAn(defs, rahmen);
  defs.insertAdjacentHTML("beforeend", `<radialGradient id="glanz"><stop offset="0" stop-color="#fff" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`);
  const s = macheStift(stil, svg, defs);
  svg.append(el("rect", { x: 0, y: 0, width: breite, height: hoehe, fill: stil === "skizze" ? FARBE.papier : FARBE.papierSauber }));
  if (stil === "skizze") svg.append(el("rect", { x: 0, y: 0, width: breite, height: hoehe, filter: "url(#papierFaser)" }));

  const farbe = el("g", stil === "skizze" ? { filter: "url(#buntstift)", style: "mix-blend-mode:multiply" } : {});
  svg.append(farbe);
  // Nur zeichnen, was im Bild liegt (mit etwas Rand)
  const sichtbar = (u) => {
    const [x1, y1] = a.p([u.x1, u.y2]), [x2, y2] = a.p([u.x2, u.y1]);
    return x2 >= -60 && x1 <= breite + 60 && y2 >= -60 && y1 <= hoehe + 60;
  };
  const kontext = (id) => {
    const seed = streuwert(id);
    let k = 0;
    return { stift: s, a, zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 };
  };
  let anzahl = 0;
  if (optionen.nachbarhaeuser !== false) {
    for (const h of plan.nachbarhaeuser) if (sichtbar(h.m.umriss)) { farbe.append(symbolNachbarhaus(h, kontext(h.id))); anzahl++; }
  }
  if (plan.offenQm >= 0.5) farbe.append(symbolOffen(plan.offen, kontext("offen")));
  const rang = (o) => (PLAN_TYPEN[o.typ] ? PLAN_TYPEN[o.typ].rang : 2);
  const groesse = (o) => o.m.flaeche || 0;
  const reihe = plan.objekte.filter((o) => SYMBOLE[o.typ]).sort((p, q) => rang(p) - rang(q) || groesse(q) - groesse(p));
  for (const o of reihe) {
    if (!sichtbar(o.m.umriss)) continue;
    const g = SYMBOLE[o.typ](o, kontext(o.id));
    g.dataset.id = o.id;
    farbe.append(g);
    anzahl++;
  }
  // Grundstück: kräftige Grenze; innere Flurstücksgrenzen gestrichelt
  const k5 = kontext("grundstueck");
  if (plan.flurstuecke.length > 1) {
    for (const r of plan.flurstuecke) farbe.append(s.form(pfadAus(r.map(a.p)), { strich: FARBE.graphitHell, staerke: 0.8, strichDeckkraft: 0.6, rau: 0.5, strichel: "7 5", seed: k5.n() }));
  }
  for (const v of plan.grundstueck) farbe.append(s.form(pfadAus(v[0].map(a.p)), { strich: FARBE.graphit, staerke: 1.7, strichDeckkraft: 0.85, rau: 0.7, seed: k5.n() }));

  const schrift = el("g");
  svg.append(schrift);
  setzeSeitenlaengen(schrift, plan, kontext("seiten"));
  const etiketten = setzeEtiketten(schrift, plan, kontext("etiketten"), optionen.etikettRahmen || { x1: 0, y1: 0, x2: breite, y2: hoehe });
  svg.append(el("g", { id: svg.id + "-auswahl" }));
  return { ms: performance.now() - start, objekte: anzahl, etiketten };
}

// Auswahl markieren (gestrichelter Rand in der Akzentfarbe)
function markiereAuswahl(svg, plan, ansicht, objekt) {
  const ebene = svg.querySelector("#" + svg.id + "-auswahl");
  if (!ebene) return;
  ebene.replaceChildren();
  if (!objekt) return;
  const a = macheAnsicht(ansicht);
  const attr = { fill: "none", stroke: "#16a34a", "stroke-width": 2.4, "stroke-dasharray": "6 4", "stroke-linejoin": "round", "stroke-linecap": "round" };
  if (objekt.m.form) ebene.append(el("path", { d: formPfad(objekt.m.form, a), ...attr }));
  else if (objekt.m.mitte) ebene.append(el("path", { d: kreisPfad(...a.p(objekt.m.mitte), a.m(objekt.m.radius) + 2.5), ...attr }));
  else if (objekt.m.punkte) ebene.append(el("path", { d: pfadAus(objekt.m.punkte.map(a.p), false), ...attr, "stroke-dasharray": null, "stroke-opacity": 0.35, "stroke-width": Math.max(8, a.m(objekt.breite || 0.3) + 8) }));
}

// -------------------------------------------------------------------------
// 9. Was liegt unter dem Finger? Wie im Editor: das kleinste Objekt.
// -------------------------------------------------------------------------
function trefferBei(plan, p, toleranzMeter) {
  const treffer = [];
  for (const o of plan.objekte) {
    const t = PLAN_TYPEN[o.typ];
    if (!t) continue;
    if (t.art === "flaeche" && inForm(p, o.m.form)) treffer.push([o.m.flaeche, o]);
    else if (t.art === "kreis" && Math.hypot(p[0] - o.m.mitte[0], p[1] - o.m.mitte[1]) <= o.m.radius) treffer.push([o.m.flaeche, o]);
    else if (t.art === "linie" && abstandLinie(p, o.m.punkte) <= toleranzMeter + (o.breite || 0.1) / 2) treffer.push([0.5, o]);
  }
  if (!treffer.length && plan.offenQm >= 0.5 && inForm(p, plan.offen)) treffer.push([plan.offenQm, { id: "offen", typ: "offen", m: { form: plan.offen, flaeche: plan.offenQm } }]);
  if (!treffer.length) for (const h of plan.nachbarhaeuser) if (inForm(p, h.m.form)) treffer.push([h.m.flaeche, h]);
  treffer.sort((x, y) => x[0] - y[0]);
  return treffer.length ? treffer[0][1] : null;
}

// -------------------------------------------------------------------------
// 10. Steckbrief: die Angaben zu einem Objekt (Text, kein HTML)
// -------------------------------------------------------------------------
const MONATE = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
const standKurz = (datum) => {
  const m = /^(\d{4})-(\d{2})/.exec(datum || "");
  return m ? `${MONATE[Number(m[2]) - 1]} ${m[1]}` : "";
};
function steckbriefVon(o) {
  if (o.typ === "offen") return { titel: "Noch offen", typ: "", zeilen: [["Fläche", qmText(o.m.flaeche)], ["", "Hier ist noch nichts eingezeichnet."]] };
  if (o.typ === "nachbarhaus") return { titel: "Nachbarhaus", typ: "", zeilen: [["Herkunft", "Kataster"], ["", "Nur zur Orientierung – gehört nicht zum Garten."]] };
  const t = PLAN_TYPEN[o.typ] || { name: o.typ, art: o.art };
  const zeilen = [];
  if (o.rest) zeilen.push(["Fläche", qmText(o.m.flaeche)], ["", "Rest-Rasen: füllt den freien Rest und passt sich an."]);
  else if (t.art === "flaeche") zeilen.push(["Fläche", qmText(o.m.flaeche)]);
  if (t.art === "kreis") zeilen.push(["Krone", `ø ${zahlDe(2 * o.radius, 1)} m`]); // „ø“ wie die Etiketten im Editor
  if (t.art === "linie") zeilen.push(["Länge", meterText(o.m.laenge)]);
  if (Number.isFinite(o.hoehe) && o.hoehe > 0) {
    const h2 = Math.round(o.hoehe * 2) / 2; // auf halbe Meter
    zeilen.push(["Höhe", `etwa ${zahlDe(h2, h2 % 1 ? 1 : 0)} m`]);
  }
  if (t.art === "linie" && Number.isFinite(o.breite) && o.breite > 0) zeilen.push(["Breite", `${zahlDe(o.breite, 1)} m`]);
  const h = o.herkunft;
  if (h && h.quelle === "kataster") {
    zeilen.push(["Herkunft", "aus dem Kataster" + (standKurz(h.stand) ? ` (Stand ${standKurz(h.stand)})` : "")]);
    if (h.art) zeilen.push(["amtlich", h.art]);
  } else if (h && h.quelle === "hoehenmodell") {
    zeilen.push(["Herkunft", "aus dem Höhenmodell" + (standKurz(h.stand) ? ` (Stand ${standKurz(h.stand)})` : "")]);
  } else if (h && h.quelle === "luftbild") {
    zeilen.push(["Herkunft", "aus dem Luftbild" + (standKurz(h.stand) ? ` (Stand ${standKurz(h.stand)})` : "")]);
  } else if (!o.rest) {
    zeilen.push(["Herkunft", "selbst eingezeichnet"]);
  }
  if (o.typ === "nachbarbaum") zeilen.push(["", "Steht beim Nachbarn – die Krone ragt herein."]);
  return { titel: o.name || t.name, typ: o.name ? t.name : "", zeilen };
}

// -------------------------------------------------------------------------
// 11. Legende: nur, was in diesem Garten vorkommt
// -------------------------------------------------------------------------
const LEGENDE_REIHE = ["haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus", "stellplatz", "terrasse", "weg", "pool", "beet", "rasen", "baum", "nachbarbaum", "hecke", "zaun"];
function legendeVon(plan, mitNachbarhaeusern = true) {
  const da = new Set(plan.objekte.map((o) => o.typ));
  const eintraege = LEGENDE_REIHE.filter((t) => da.has(t)).map((t) => ({ typ: t, text: PLAN_TYPEN[t].name }));
  if (mitNachbarhaeusern && plan.nachbarhaeuser.length) eintraege.push({ typ: "nachbarhaus", text: "Nachbarhaus" });
  if (plan.offenQm >= 0.5) eintraege.push({ typ: "offen", text: "Noch offen" });
  eintraege.push({ typ: "grundstueck", text: "Grundstück (amtlich)" });
  return eintraege;
}
// Ein Legenden-Symbol in ein kleines SVG zeichnen (gleiche Symbole wie im
// Plan, nur mit kleiner Ansicht)
function zeichneSymbol(svg, typ, stil, breite = 44, hoehe = 30) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);
  svg.setAttribute("width", breite);
  svg.setAttribute("height", hoehe);
  const defs = el("defs");
  svg.append(defs);
  const praefix = svg.id + "-";
  if (stil === "skizze") legeFilterAn(defs, [0, 0, breite, hoehe], praefix);
  defs.insertAdjacentHTML("beforeend", `<radialGradient id="glanz"><stop offset="0" stop-color="#fff" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`);
  const s = macheStift(stil, svg, defs);
  const g = el("g", stil === "skizze" ? { filter: `url(#${praefix}buntstift)`, style: "mix-blend-mode:multiply" } : {});
  svg.append(g);
  const seed = streuwert("legende-" + typ);
  let k = 0;
  const z = { stift: s, a: macheAnsicht({ s: 18, ox: breite / 2, oy: hoehe / 2 }), zz: zufall(seed), n: () => (seed % 100000) + ++k * 13 };
  const BOX = [[-0.95, -0.55], [0.95, -0.55], [0.95, 0.55], [-0.95, 0.55]];
  const flaeche = (ring) => ({ m: { form: [[ring]], flaeche: ringFlaeche(ring), umriss: umrissVon(ring) } });
  let o = null;
  if (typ === "offen") g.append(symbolOffen([[BOX]], z));
  else if (typ === "grundstueck") g.append(s.form(pfadAus(BOX.map(z.a.p)), { strich: FARBE.graphit, staerke: 1.7, strichDeckkraft: 0.85, rau: 0.7, seed: 5 }));
  else if (typ === "baum" || typ === "nachbarbaum") o = { typ, m: { mitte: [0, 0], radius: 0.72 } };
  else if (typ === "hecke") o = { typ, hoehe: 1.8, breite: 0.5, m: { punkte: [[-0.95, 0], [0.95, 0]] } };
  else if (typ === "zaun") o = { typ, m: { punkte: [[-1, 0], [1, 0]] } };
  else if (typ === "pool") o = { typ, ...flaeche([[-1, -0.6], [1, -0.6], [1, 0.6], [-1, 0.6]]) };
  else o = { typ, ...flaeche(BOX) };
  if (o && SYMBOLE[typ]) g.append(SYMBOLE[typ](o, z));
  return svg;
}
