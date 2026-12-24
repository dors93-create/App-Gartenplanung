// =========================================================================
// Prüfung D (Rechnen) – p1: Zufallsgärten
// -------------------------------------------------------------------------
// Erzeugt viele erfundene Gärten (überall in NRW, 1–2 Flurstücke, Objekte
// aller Typen, teils über die Grenze, teils über Kreuz, teils mit
// Rest-Rasen) und vergleicht die Zahlen des Plans mit dem, was der Editor
// rechnet (Grundstück wie grundstueck.js/editor.js, Bilanz wie
// bilanzkarte.js, Etiketten wie editor.js):
//   a) Grundstücksfläche, „noch offen“ in m² und % = Flächenbilanz
//   b) Zahl auf jedem Etikett = Zahl im Editor (Fläche, Durchmesser, Länge)
//   c) Fläche jedes Objekts auf dem Blatt (nachgemessen in Blattmetern)
//      = objektFlaeche (± 0,05 m²)
//   d) Seitenlängen des Grundstücks auf dem Blatt: stehen sie so auch an
//      der Karte (grundstueck.js bemaßt jede Seite jedes Flurstücks)?
// Nur lesen. Aufruf: node p1-zufallsgaerten.mjs [Anzahl]
// =========================================================================
import proj4 from "proj4";
import polygonClipping from "polygon-clipping";

const q = (p) => new URL(p, import.meta.url).href;
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const pd = await import(q("../../src/plandaten.js"));
const pb = await import(q("../../src/planblatt.js"));
const messen = await import(q("../../src/messen.js"));
const bilanz = await import(q("../../src/bilanz.js"));
const gaerten = await import(q("../../src/gaerten.js"));
const typen = await import(q("../../src/typen.js"));

proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const zuGrad = (p) => proj4("EPSG:25832", "EPSG:4326", p);

const ANZAHL = Number(process.argv[2]) || 300;
let saat = 20261224;
const zz = () => ((saat = (saat * 1664525 + 1013904223) >>> 0) / 4294967296);
const zw = (a, b) => a + (b - a) * zz();
const wahl = (liste) => liste[Math.floor(zz() * liste.length)];

// Sternförmiges Vieleck um (cx, cy) – nie selbst überkreuzt
function stern(cx, cy, r, n, unruhe = 0.35) {
  const w0 = zz() * Math.PI * 2, pk = [];
  for (let i = 0; i < n; i++) {
    const w = w0 + (i / n) * Math.PI * 2;
    const rr = r * (1 - unruhe + zz() * unruhe);
    pk.push([cx + rr * Math.cos(w), cy + rr * Math.sin(w)]);
  }
  return pk;
}
const FLAECHEN = ["haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus", "stellplatz", "terrasse", "weg", "pool", "beet", "rasen"];
const NAMEN = ["Kräuterbeet", "🇩🇪 👨‍👩‍👧 👍🏽 Beet", "Sehr langer Name für ein kleines Beet am Zaun", "Omas Rosen", "", "", "", ""];

function zufallsGarten(nr) {
  const e0 = Math.round(zw(285000, 515000)), n0 = Math.round(zw(5585000, 5815000));
  const ost = (x, y) => [Math.round((e0 + x) * 100) / 100, Math.round((n0 + y) * 100) / 100];
  const B = zw(12, 60), T = zw(15, 70);
  // Grundstück: Viereck mit leichtem Versatz, manchmal mit Zwischenpunkt auf
  // einer Seite (wie im Kataster), manchmal L-förmig; manchmal zwei Flurstücke
  let ringe;
  const form = zz();
  if (form < 0.25) {
    ringe = [[[0, 0], [B, 0], [B + zw(-2, 2), T], [zw(-2, 2), T]]];
  } else if (form < 0.45) {
    // Zwischenpunkt genau auf der Südseite (Nachbargrenze trifft dort)
    ringe = [[[0, 0], [B * 0.4, 0], [B, 0], [B, T], [0, T]]];
  } else if (form < 0.65) {
    const b2 = B * zw(0.3, 0.7), t2 = T * zw(0.3, 0.7);
    ringe = [[[0, 0], [B, 0], [B, t2], [b2, t2], [b2, T], [0, T]]];
  } else if (form < 0.85) {
    const m = B * zw(0.3, 0.7);
    ringe = [[[0, 0], [m, 0], [m, T], [0, T]], [[m, 0], [B, 0], [B, T], [m, T]]];
  } else {
    ringe = [stern(B / 2, T / 2, Math.min(B, T) / 2, 7, 0.25)];
  }
  const flurstuecke = ringe.map((r, i) => ({
    id: `PRUEF-${nr}-${i + 1}`, info: "", lage: `Prüfweg ${nr}`,
    amtlicheFlaeche: zz() < 0.5 ? null : Math.round(Math.abs(r.reduce((s, [x, y], k) => { const [x2, y2] = r[(k + 1) % r.length]; return s + x * y2 - x2 * y; }, 0)) / 2 + zw(-3, 3)),
    ring25832: [...r, r[0]].map(([x, y]) => ost(x, y)),
  }));
  const grad = (x, y) => zuGrad([e0 + x, n0 + y]);
  const objekte = [];
  const anzahl = Math.floor(zw(0, 30));
  for (let i = 0; i < anzahl; i++) {
    const art = zz();
    const id = `o${nr}-${i}`;
    const name = wahl(NAMEN);
    const mitName = name ? { name } : {};
    // Lage: meist im Grundstück, manchmal halb draußen, selten 30 m weg
    const lage = zz();
    const cx = lage < 0.8 ? zw(0, B) : lage < 0.95 ? zw(-6, B + 6) : B + zw(20, 40);
    const cy = lage < 0.8 ? zw(0, T) : lage < 0.95 ? zw(-6, T + 6) : zw(0, T);
    if (art < 0.6) {
      const typ = wahl(FLAECHEN);
      let ecken = zz() < 0.5 ? stern(cx, cy, zw(1, 8), 4 + Math.floor(zz() * 5), 0.3) : (() => { const w = zw(1, 10), h = zw(1, 8); return [[cx, cy], [cx + w, cy], [cx + w, cy + h], [cx, cy + h]]; })();
      if (zz() < 0.12 && ecken.length >= 4) ecken = [ecken[0], ecken[2], ecken[1], ecken[3], ...ecken.slice(4)]; // über Kreuz
      objekte.push({ id, typ, art: "flaeche", coords: [...ecken, ecken[0]].map(([x, y]) => grad(x, y)), ...mitName });
    } else if (art < 0.85) {
      objekte.push({ id, typ: zz() < 0.25 ? "nachbarbaum" : "baum", art: "kreis", center: grad(cx, cy), radius: Math.round(zw(0.5, 6) * 100) / 100, ...mitName });
    } else {
      const pk = [[cx, cy]];
      for (let k = 0; k < 1 + Math.floor(zz() * 4); k++) pk.push([pk[k][0] + zw(-12, 12), pk[k][1] + zw(-12, 12)]);
      objekte.push({ id, typ: zz() < 0.5 ? "hecke" : "zaun", art: "linie", coords: pk.map(([x, y]) => grad(x, y)), ...mitName, ...(zz() < 0.5 ? { breite: Math.round(zw(0.3, 1.5) * 10) / 10 } : {}) });
    }
  }
  let g = gaerten.bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-pruef-" + nr, name: `Prüfweg ${nr}`, geaendert: Date.UTC(2026, 11, 20, 10), flurstuecke, objekte });
  if (!g) throw new Error("Garten ungültig " + nr);
  if (zz() < 0.3) {
    const grund = polygonClipping.union(...g.flurstuecke.map((f) => [f.ring25832.map(zuGrad)]));
    const frei = bilanz.freieFlaeche(grund, g.objekte);
    if (frei && frei.length) g = { ...g, objekte: [...g.objekte, { id: "rest-" + nr, typ: "rasen", art: "flaeche", rest: true, multi: frei }] };
  }
  return g;
}

// --- Wie der Editor ---------------------------------------------------------
const editorGrundstueck = (g) => polygonClipping.union(...g.flurstuecke.map((f) => [f.ring25832.map(zuGrad)]));
const editorObjekte = (g) => bilanz.mitAktuellemRestRasen(bilanz.mitEinemRestRasen(g.objekte), editorGrundstueck(g));
const fMeterEd = (w) => w.toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " m";
const fQmEd = (w) => Math.round(w).toLocaleString("de-DE") + " m²";
// Die Zahl auf dem Etikett im Editor (ohne Typ und Namen)
const zahlImEditor = (o) => (o.art === "kreis" ? fMeterEd(o.radius * 2) : o.art === "linie" ? fMeterEd(messen.linienLaenge(o.coords)) : fQmEd(messen.objektFlaeche(o)));
// Seitenlängen an der Karte nach „OK“ (grundstueck.js: jede Seite jedes Flurstücks)
const seitenImEditor = (g) => g.flurstuecke.flatMap((f) => f.ring25832.slice(0, -1).map((p, i) => fMeterEd(Math.hypot(f.ring25832[i + 1][0] - p[0], f.ring25832[i + 1][1] - p[1]))));

const ringQm = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const formQm = (form) => form.reduce((s, v) => s + ringQm(v[0]) - v.slice(1).reduce((t, l) => t + ringQm(l), 0), 0);

const fehler = { zahlen: [], etikett: [], flaeche: [], seiten: [], seitenNeu: [] };
let etiketten = 0, objekteGeprueft = 0, seitenGeprueft = 0;
for (let nr = 1; nr <= ANZAHL; nr++) {
  const g = zufallsGarten(nr);
  const plan = pd.planAusGarten(g);
  const b = bilanz.berechneBilanz(editorGrundstueck(g), editorObjekte(g), gaerten.flaecheVon({ flurstuecke: g.flurstuecke }));
  const t = b.teile.find((x) => x.id === "offen") || { qm: 0, prozent: 0 };
  if (plan.flaeche !== b.gesamt || plan.offenQm !== t.qm || plan.offenProzent !== t.prozent) fehler.zahlen.push(`${g.name}: Plan ${plan.flaeche}/${plan.offenQm}/${plan.offenProzent} – Editor ${b.gesamt}/${t.qm}/${t.prozent}`);
  // b) Etiketten-Zahlen
  const roh = new Map(editorObjekte(g).map((o) => [o.id, o]));
  for (const o of plan.objekte) {
    const text = pd.etikettText(o), ed = roh.get(o.id);
    etiketten++;
    const zahl = zahlImEditor(ed);
    const zahlPlan = o.art === "kreis" ? zahl.replace(/^/, "") : zahl;
    if (!text.endsWith(o.art === "kreis" ? pd.STANDARD.durchmesser + " " + zahlPlan : zahlPlan)) fehler.etikett.push(`${g.name}/${o.id}: „${text}“ – Editor „${zahl}“`);
    // c) Fläche auf dem Blatt
    if (o.art === "flaeche") {
      objekteGeprueft++;
      const blatt = formQm(o.form);
      if (Math.abs(blatt - o.flaeche) > 0.05) fehler.flaeche.push(`${g.name}/${o.id} (${o.typ}): Blatt ${blatt.toFixed(3)} m², Etikett ${o.flaeche.toFixed(3)} m²`);
    }
  }
  // d) Seitenlängen (Ansicht 1000 × 700, eingepasst)
  const r = pb.zeichnePlan(plan, { stil: "sauber", breite: 1000, hoehe: 700 });
  const ed = seitenImEditor(g);
  for (const s of r.etiketten.seitenlaengen) {
    seitenGeprueft++;
    if (!ed.includes(s.text)) fehler.seitenNeu.push(`${g.name}: Plan „${s.text}“, an der Karte nur ${JSON.stringify(ed)}`);
  }
}
console.log(`p1 Zufallsgärten: ${ANZAHL} Gärten, ${etiketten} Etiketten, ${objekteGeprueft} Flächen, ${seitenGeprueft} Seitenlängen`);
console.log(`a) Zahlen wie die Flächenbilanz: ${fehler.zahlen.length ? "ABWEICHUNG " + fehler.zahlen.length : "alle gleich"}`);
fehler.zahlen.slice(0, 10).forEach((x) => console.log("   " + x));
console.log(`b) Zahl auf dem Etikett wie im Editor: ${fehler.etikett.length ? "ABWEICHUNG " + fehler.etikett.length : "alle gleich"}`);
fehler.etikett.slice(0, 10).forEach((x) => console.log("   " + x));
console.log(`c) Fläche auf dem Blatt = Etikett (± 0,05 m²): ${fehler.flaeche.length ? "ABWEICHUNG " + fehler.flaeche.length : "alle gleich"}`);
fehler.flaeche.slice(0, 10).forEach((x) => console.log("   " + x));
console.log(`d) Seitenlänge auf dem Blatt, die an der Karte so nicht steht: ${fehler.seitenNeu.length}`);
fehler.seitenNeu.slice(0, 12).forEach((x) => console.log("   " + x));
