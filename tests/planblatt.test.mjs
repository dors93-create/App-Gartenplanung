// =========================================================================
// Test des Bausteins src/planblatt.js – ohne Browser
// -------------------------------------------------------------------------
// Geprüft wird, wie die Planansicht („Plan ansehen“, Schritt 3) den Plan
// zeichnet – die Nummern sind die des Bauplans (Abschnitt 6.2):
//   Z1  gültiges SVG, keine Kennung doppelt   Z8  der noch offene Rest
//   Z2  nur der Ausschnitt, mit Kulisse       Z9  Legende, Nordpfeil, Maßstab
//   Z3  ruhiges Bild (auch beim Verschieben)  Z10 Formen aus dem Kataster
//   Z4  Etiketten ohne Überdeckung            Z11 Rechenzeit
//   Z5  wie viele Etiketten Platz finden      Z12 Datenfarben (Farbe oder
//   Z6  Zeichen der Etiketten                     Kennung verschieden)
//   Z7  Nachbarbaum                           Z13 vereinfacht unter 3 px/m
// Dazu: worauf ein Etikett stehen darf, Markierung, Einpassen,
// Papier-Ebene, Körnung, Sonderfälle. Alle Gärten sind erfunden
// (tests/daten/plan-beispiele.mjs und drei Mustergärten hier im Test: je
// Typ eine Fläche, Gartenhäuser in verschiedenen Formen, große Beläge).
//
// „Wie am Handy“ heißt hier: die Planfläche so groß wie der Bildschirm,
// rundherum so viel Platz für die Bedienelemente, wie die Attrappe des
// Entwurfs „bedienung“ braucht (in Chromium gemessen: hochkant oben 62 px,
// unten 116 px, links und rechts je 10 px). Etiketten dürfen nur im Rest
// stehen (etikettRahmen).
//
// Vorher prüft tests/plan-pakete.mjs, ob rough.js und die Handschrift
// Caveat installiert sind (sie stehen in package.json). Fehlen sie, im
// Projektordner ausführen: npm install
//
// Aufruf: node tests/planblatt.test.mjs
// =========================================================================
import { stellePlanPaketeSicher } from "./plan-pakete.mjs";
import { bestzeit, cpuMs, langsamer } from "./rechenzeit.mjs";

stellePlanPaketeSicher();

// Ein Speicher, der nur mitzählt: Das Planblatt darf nie etwas speichern.
const speicher = { schreiben: 0 };
globalThis.localStorage = {
  getItem: () => null,
  setItem: () => void speicher.schreiben++,
  removeItem: () => void speicher.schreiben++,
  clear: () => void speicher.schreiben++,
  key: () => null,
  get length() {
    return 0;
  },
};

const quelle = (pfad) => new URL(pfad, import.meta.url).href;
const pb = await import(quelle("../src/planblatt.js"));
const pd = await import(quelle("../src/plandaten.js"));
const bs = await import(quelle("../src/beschriftung.js"));
const typen = await import(quelle("../src/typen.js"));
const sm = await import(quelle("../src/schriftmasse.js"));
const { bereinigeGarten } = await import(quelle("../src/gaerten.js"));
const B = await import(quelle("./daten/plan-beispiele.mjs"));

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
const abschnitt = (titel) => console.log("\n--- " + titel + " ---");
const z = (w, s = 1) => (Number.isFinite(w) ? w.toFixed(s) : String(w));
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const median = (werte) => werte.slice().sort((a, b) => a - b)[Math.floor(werte.length / 2)];

// -------------------------------------------------------------------------
// Bausteine für die Prüfungen
// -------------------------------------------------------------------------
// Ist der Text wohlgeformtes XML? (Jedes Tag wird geschlossen, richtig
// verschachtelt, Attribute in Anführungszeichen, Text maskiert.)
function wohlgeformt(xml) {
  const stapel = [];
  const tag = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<]*"|\s+[\w:-]+='[^'<]*')*)\s*(\/?)>/g;
  let pos = 0, m;
  while ((m = tag.exec(xml))) {
    const zwischen = xml.slice(pos, m.index);
    if (zwischen.includes("<") || /&(?!amp;|lt;|gt;|quot;|#\d+;)/.test(zwischen)) return "Text zwischen Tags ungültig bei " + m.index;
    pos = tag.lastIndex;
    const [, zu, name, , selbst] = m;
    if (zu) { if (stapel.pop() !== name) return "falsch geschlossen: " + name; }
    else if (!selbst) stapel.push(name);
  }
  if (xml.slice(pos).trim()) return "Rest nach dem letzten Tag";
  return stapel.length ? "offen geblieben: " + stapel.join(",") : "";
}
const kennungen = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const doppelte = (liste) => liste.filter((x, i) => liste.indexOf(x) !== i);
// Alle Verweise url(#…) müssen auf eine Kennung im selben Bild zeigen
const offeneVerweise = (svg) => { const ids = new Set(kennungen(svg)); return [...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]).filter((id) => !ids.has(id)); };
// Der Text einer Gruppe <g data-id="…"> samt allem, was darin steht
function gruppeText(svg, id) {
  const start = svg.indexOf(`<g data-id="${id}"`);
  if (start < 0) return null;
  const re = /<g[\s>]|<\/g>/g;
  re.lastIndex = start;
  let tiefe = 0, m;
  while ((m = re.exec(svg))) {
    if (m[0] === "</g>") { if (--tiefe === 0) return svg.slice(start, m.index + 4); }
    else tiefe++;
  }
  return null;
}
const gruppenIds = (svg) => [...svg.matchAll(/<g data-id="([^"]+)"/g)].map((m) => m[1]);
const schriftEbene = (svg) => { const m = svg.match(/<g class="pb-schrift" transform="translate\(([^)]*)\)"[^>]*>(.*?)<\/g><g class="pb-auswahl"/s); return m ? { versatz: m[1], inhalt: m[2] } : null; };
const ohneZahlenfehler = (svg) => !/NaN|undefined|Infinity|null/.test(svg);

// Lagen „wie am Handy“ (siehe Kopf): Planfläche und Platz der Bedienelemente
const LAGEN = {
  "iPhone SE": { breite: 320, hoehe: 568, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } },
  "iPhone 13": { breite: 390, hoehe: 844, frei: { links: 10, rechts: 10, oben: 62, unten: 116 } },
  "Ansicht 1000 × 700": { breite: 1000, hoehe: 700, frei: { links: 0, rechts: 0, oben: 0, unten: 0 } },
};
const rahmenVon = (l) => ({ x1: l.frei.links, y1: l.frei.oben, x2: l.breite - l.frei.rechts, y2: l.hoehe - l.frei.unten });
// Den Plan zeichnen – eingepasst oder in einer eigenen Ansicht
function zeichne(plan, stil, lage, mehr = {}) {
  const ansicht = mehr.ansicht || pb.eingepassteAnsicht(plan, lage);
  return pb.zeichnePlan(plan, { stil, ansicht, breite: lage.breite, hoehe: lage.hoehe, etikettRahmen: rahmenVon(lage), ...mehr });
}
// Eine Ansicht im Maßstab s mit dem Punkt [x, y] (Blattmeter) in der Mitte
// des Rahmens für Etiketten
function ansichtUm(lage, s, [x, y]) {
  const r = rahmenVon(lage);
  return { s, ox: (r.x1 + r.x2) / 2 - x * s, oy: (r.y1 + r.y2) / 2 + y * s };
}
const mitteVon = (o) => (o.mitte ? o.mitte : [(o.umriss.x1 + o.umriss.x2) / 2, (o.umriss.y1 + o.umriss.y2) / 2]);

// Die Beispielgärten (ein Plan je Name; der Zwischenspeicher des
// Planblatts hängt am Plan – wo das stören könnte, wird neu gerechnet)
const GAERTEN = {
  "Probeweg 5 (Beispielgarten)": B.beispielGarten(),
  "Probeweg 5 mit Emoji-Namen": B.beispielGarten({ emoji: true }),
  "Probeweg 7 (leer)": B.leererGarten(),
  "Probeweg 9 (nur Gebäude)": B.nurGebaeudeGarten(),
  "Hofweg 2 (zwei Flurstücke, Rest-Rasen)": B.hofGarten(),
  "Probeweg 11 (schmal)": B.schmalerGarten(),
  "Probeweg 13 (4 Vorschläge)": B.vorschlaegeGarten(),
  "Lindenweg 7": B.lindenwegGarten(),
  "Lindenweg 7 mit Emoji-Namen": B.lindenwegGarten({ emoji: true }),
  "Winkelweg 4 (gedrehtes L-Haus)": B.lHausGarten(),
  "Kreuzweg 2 (über Kreuz)": B.kreuzGarten(),
  "Westrand 1 (Aachen)": B.aachenGarten(),
  "Etikettweg 1": B.etikettGarten(),
  "Fernweg 1 (Objekt weit weg)": B.fernerGarten(1),
  // aus der Prüfung D: Innenecken (Seitenlängen stießen dort zusammen),
  // Grenzpunkte auf einer geraden Seite, zwei Flurstücke an der Straße,
  // Namen auf Russisch und mit Ziffern im Kästchen („1️⃣“)
  "Nischenweg 1 (Nische)": B.inneneckenGarten("nische"),
  "Treppenweg 2 (Treppe)": B.inneneckenGarten("treppe"),
  "Versatzweg 3 (Versatz)": B.inneneckenGarten("versatz"),
  "Grenzpunktweg 1 (Grenzpunkt auf der Geraden)": B.zwischenpunktGarten(0),
  "Doppelweg 4 (zwei Flurstücke)": B.zweiFlurstueckeGarten(),
  "Namensweg 1 (russisch)": B.namenGarten("russisch"),
  "Namensweg 3 (Ziffern im Kästchen)": B.namenGarten("tasten"),
};
const INNENECKEN = ["Nischenweg 1 (Nische)", "Treppenweg 2 (Treppe)", "Versatzweg 3 (Versatz)"];
const neuerPlan = (name) => pd.planAusGarten(GAERTEN[name]);
const GROSS = { "Lochweg 1 (301 Objekte)": B.lochGarten(), "groß (300 Objekte)": B.grosserGarten(true) };
const RIESIG = B.riesigerGarten();

// Zwei Mustergärten: (1) je Typ eine Fläche, ein Kreis oder eine Linie –
// so groß, dass jedes Merkmal Platz hat; (2) Gartenhäuser in
// verschiedenen Formen (für das Walmdach).
const M = B.ort(454000, 5744500);
const roh = (id, name, ecken, objekte) => bereinigeGarten({
  format: "gruenriss-garten", version: 5, id, name, geaendert: Date.UTC(2026, 11, 20, 10),
  flurstuecke: [{ id: "BEISPIEL-" + id.toUpperCase(), info: "", lage: name, amtlicheFlaeche: null, ring25832: M.ringUtm(ecken) }],
  objekte,
});
const FLAECHEN_TYPEN = ["haus", "garage", "carport", "ueberdachung", "gartenhaus", "gewaechshaus", "stellplatz", "terrasse", "weg", "pool", "beet", "rasen"];
const musterGarten = roh("g-muster", "Musterweg 1", B.R(0, 0, 40, 30), [
  ...FLAECHEN_TYPEN.map((typ, i) => {
    const x = 2 + (i % 4) * 9, y = 2 + Math.floor(i / 4) * 7;
    return { id: typ, typ, art: "flaeche", coords: M.ring(B.R(x, y, x + 6, y + 4)) };
  }),
  { id: "baum", typ: "baum", art: "kreis", center: M.punkt(5, 24.5), radius: 2.5 },
  { id: "nachbarbaum", typ: "nachbarbaum", art: "kreis", center: M.punkt(13, 24.5), radius: 2.5 },
  { id: "hecke", typ: "hecke", art: "linie", coords: [M.punkt(20, 24.5), M.punkt(38, 24.5)], breite: 0.8, hoehe: 1.8 },
  { id: "zaun", typ: "zaun", art: "linie", coords: [M.punkt(2, 28.5), M.punkt(38, 28.5)] },
]);
const gedreht = (ecken, [cx, cy], grad) => {
  const w = (grad * Math.PI) / 180, c = Math.cos(w), s = Math.sin(w);
  return ecken.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
};
// (3) Große Beläge nebeneinander: eine große Terrasse, ein großer
// Stellplatz und eine kleine Terrasse – stark hineingezoomt bekommen die
// großen ihr Schraffur-Muster, zwei Terrassen ihre Fugen (je eigene
// Kennung).
const belagGarten = roh("g-belaege", "Plattenweg 1", B.R(0, 0, 70, 30), [
  { id: "terrasse-gross", typ: "terrasse", art: "flaeche", coords: M.ring(B.R(2, 2, 34, 26)) },
  { id: "stellplatz-gross", typ: "stellplatz", art: "flaeche", coords: M.ring(B.R(36, 3, 66, 25)) },
  { id: "terrasse-klein", typ: "terrasse", art: "flaeche", coords: M.ring(B.R(60, 26, 64, 29)) },
]);
GAERTEN["Plattenweg 1 (große Beläge)"] = belagGarten;
const hausGarten = roh("g-gartenhaeuser", "Laubenweg 3", B.R(0, 0, 30, 12), [
  { id: "rechteck-gedreht", typ: "gartenhaus", art: "flaeche", coords: M.ring(gedreht(B.R(2, 3, 8, 7), [5, 5], 30)) },
  { id: "l-form", typ: "gartenhaus", art: "flaeche", coords: M.ring([[11, 2], [17, 2], [17, 5], [14, 5], [14, 9], [11, 9]]) },
  { id: "trapez", typ: "gartenhaus", art: "flaeche", coords: M.ring([[20, 2], [28, 2], [26, 8], [22, 8]]) },
]);

// Alle Zeichnungen für Z1, Z4, Z6 und Z13 (eingepasst in allen Lagen, dazu
// hineingezoomt), je Garten und Stil
const ZEICHNUNGEN = [];
{
  for (const name of Object.keys(GAERTEN)) {
    for (const [lname, l] of Object.entries(LAGEN)) {
      for (const stil of pb.STILE) {
        const plan = neuerPlan(name);
        ZEICHNUNGEN.push({ name, lname, l, stil, plan, r: zeichne(plan, stil, l) });
      }
    }
    // dreifach gezoomt um jedes dritte Objekt (iPhone 13)
    const plan = neuerPlan(name), l = LAGEN["iPhone 13"], fit = pb.eingepassteAnsicht(plan, l);
    for (const o of plan.objekte.filter((_, i) => i % 3 === 0)) {
      for (const stil of pb.STILE) ZEICHNUNGEN.push({ name, lname: "3-fach", l, stil, plan, r: zeichne(plan, stil, l, { ansicht: ansichtUm(l, fit.s * 3, mitteVon(o)) }) });
    }
  }
  // Innenecken 1,5-fach gezoomt (um die Mitte des Rahmens für Etiketten) –
  // dort stießen die Seitenlängen am iPhone SE zusammen (Prüfung D)
  for (const name of INNENECKEN) {
    for (const lname of ["iPhone SE", "iPhone 13"]) {
      const l = LAGEN[lname], r0 = rahmenVon(l);
      for (const stil of pb.STILE) {
        const plan = neuerPlan(name), fit = pb.eingepassteAnsicht(plan, l);
        const cx = (r0.x1 + r0.x2) / 2, cy = (r0.y1 + r0.y2) / 2;
        const ansicht = { s: fit.s * 1.5, ox: cx - (cx - fit.ox) * 1.5, oy: cy - (cy - fit.oy) * 1.5 };
        ZEICHNUNGEN.push({ name, lname: lname + " 1,5-fach", l, stil, plan, r: zeichne(plan, stil, l, { ansicht }) });
      }
    }
  }
  for (const [name, g] of Object.entries(GROSS)) {
    for (const lname of ["iPhone 13", "Ansicht 1000 × 700"]) {
      const plan = pd.planAusGarten(g), l = LAGEN[lname];
      ZEICHNUNGEN.push({ name, lname, l, stil: "skizze", plan, r: zeichne(plan, "skizze", l) });
    }
  }
}
// =========================================================================
abschnitt("Z1 gültiges SVG, keine Kennung doppelt");
// =========================================================================
{
  const l = LAGEN["iPhone 13"];
  const fehler = [], doppelt = [], zahlen = [], verweise = [];
  for (const { name, lname, stil, r } of ZEICHNUNGEN) {
    const w = wohlgeformt(r.svg), wo = `${name}/${lname}/${stil}`;
    if (w || !r.svg.startsWith("<svg ")) fehler.push(`${wo}: ${w}`);
    if (doppelte(kennungen(r.svg)).length) doppelt.push(`${wo}: ${[...new Set(doppelte(kennungen(r.svg)))].join(",")}`);
    if (!ohneZahlenfehler(r.svg)) zahlen.push(wo);
    if (offeneVerweise(r.svg).length) verweise.push(`${wo}: ${offeneVerweise(r.svg).join(",")}`);
  }
  pruefe(`beide Stile wohlgeformt – ${Object.keys(GAERTEN).length} Gärten in allen Lagen und hineingezoomt, dazu die großen (${ZEICHNUNGEN.length} Zeichnungen)`, fehler.length === 0, fehler.join(" | "));
  pruefe("keine kaputten Zahlen im SVG (NaN, undefined, Infinity, null)", zahlen.length === 0, zahlen.join(", "));
  pruefe("keine Kennung doppelt in einem Bild", doppelt.length === 0, doppelt.join(" | "));
  pruefe("jeder Verweis url(#…) zeigt auf eine Kennung im selben Bild", verweise.length === 0, verweise.join(" | "));

  // Eine Seite mit mehreren Bildern: zwei Pläne mit verschiedenen
  // Vorsilben, beide Stile, dazu Legenden-Symbole, Nordpfeil und Papier.
  const plan = neuerPlan("Probeweg 5 (Beispielgarten)");
  const seite = [
    zeichne(plan, "skizze", l, { idPraefix: "a" }).svg, zeichne(plan, "sauber", l, { idPraefix: "a" }).svg,
    zeichne(neuerPlan("Lindenweg 7"), "skizze", l, { idPraefix: "b" }).svg, zeichne(neuerPlan("Lindenweg 7"), "sauber", l, { idPraefix: "b" }).svg,
    ...pd.legendeVon(plan).flatMap((e) => [pb.legendenSymbol(e, "skizze"), pb.legendenSymbol(e, "skizze", [40, 28], "steckbrief")]),
    pb.randInfo("skizze", 9).svg, pb.randInfo("sauber", 9).svg, pb.papierSvg("skizze", 390, 844), pb.papierSvg("sauber", 390, 844),
  ];
  const alle = seite.flatMap(kennungen);
  pruefe("eine Seite mit zwei Plänen (Vorsilben „a“ und „b“, beide Stile), Legende und Steckbrief-Symbol, Nordpfeil und Papier: keine Kennung doppelt", doppelte(alle).length === 0 && alle.length > 40, `${alle.length} Kennungen, doppelt: ${[...new Set(doppelte(alle))].join(",")}`);
  const ohneVorsilbe = [zeichne(plan, "skizze", l).svg, zeichne(neuerPlan("Lindenweg 7"), "skizze", l).svg].flatMap(kennungen);
  pruefe("… (zur Gegenprobe: zwei Pläne OHNE eigene Vorsilbe hätten doppelte Kennungen – die Prüfung erkennt das)", doppelte(ohneVorsilbe).length > 0);

  // Text sicher geschrieben: Name mit < > & "
  const garten = { ...GAERTEN["Lindenweg 7"], name: 'Garten <b>"Meyer" & Söhne</b>', objekte: GAERTEN["Lindenweg 7"].objekte.map((o) => (o.id === "beet" ? { ...o, name: "<Rosen> & \"Tulpen\"" } : o)) };
  const r = zeichne(pd.planAusGarten(garten), "sauber", LAGEN["Ansicht 1000 × 700"]);
  pruefe("Text sicher geschrieben: Namen mit < > & \" bleiben Text", wohlgeformt(r.svg) === "" && !r.svg.includes("<b>") && !r.svg.includes("<Rosen>") && r.svg.includes("&lt;Rosen&gt; &amp; &quot;Tulpen&quot;") && r.svg.includes("&lt;b&gt;&quot;Meyer&quot; &amp; Söhne"), wohlgeformt(r.svg));
  pruefe("Kopf des Bildes: Fassung des Planblatts und Text für Vorlese-Programme", r.svg.includes(`data-version="${pb.PLANBLATT_VERSION}"`) && r.svg.includes('role="img"') && /aria-label="Bestandsplan Garten &lt;b&gt;/.test(r.svg));
}

// =========================================================================
abschnitt("Z2 nur der Ausschnitt – mit gemalter Kulisse");
// =========================================================================
{
  const K = pd.STANDARD.kulissePx;
  const l = LAGEN["iPhone 13"];
  const ohne = [], zuViel = [], kulisse = [];
  let gepruefteAnsichten = 0, imBildGesamt = 0, wegGesamt = 0;
  for (const name of ["Probeweg 5 (Beispielgarten)", "Hofweg 2 (zwei Flurstücke, Rest-Rasen)", "Lindenweg 7"]) {
    const plan = neuerPlan(name);
    const fit = pb.eingepassteAnsicht(plan, l);
    // hineingezoomt (3- und 6-fach) an verschiedenen Stellen
    for (const faktor of [3, 6]) {
      for (const o of plan.objekte.filter((_, i) => i % 4 === 0)) {
        const ansicht = ansichtUm(l, fit.s * faktor, mitteVon(o));
        for (const stil of pb.STILE) {
          const r = zeichne(plan, stil, l, { ansicht });
          gepruefteAnsichten++;
          const da = new Set(gruppenIds(r.svg));
          for (const x of plan.objekte) {
            const u = x.umriss, s = ansicht.s;
            const k = { x1: ansicht.ox + u.x1 * s, x2: ansicht.ox + u.x2 * s, y1: ansicht.oy - u.y2 * s, y2: ansicht.oy - u.y1 * s };
            const trifft = (rand) => k.x2 >= -K - rand && k.x1 <= l.breite + K + rand && k.y2 >= -K - rand && k.y1 <= l.hoehe + K + rand;
            if (trifft(0)) { imBildGesamt++; if (!da.has(x.id)) ohne.push(`${name}/${x.id}`); }
            else if (!trifft(6)) { wegGesamt++; if (da.has(x.id)) zuViel.push(`${name}/${x.id}`); }
          }
          if (!gleich(r.objekte, plan.objekte.map((x) => x.id).filter((id) => da.has(id)))) kulisse.push(`${name}: Liste „objekte“ passt nicht`);
        }
      }
    }
  }
  pruefe(`jedes Objekt im Bild (+${K} px Kulisse) hat eine Gruppe data-id – ${gepruefteAnsichten} hineingezoomte Ansichten, ${imBildGesamt}-mal im Bild`, ohne.length === 0 && imBildGesamt > 100, ohne.slice(0, 8).join(", "));
  pruefe(`Objekte weiter weg fehlen (${wegGesamt}-mal geprüft)`, zuViel.length === 0 && wegGesamt > 100, zuViel.slice(0, 8).join(", "));
  pruefe("die Liste „objekte“ nennt genau die gezeichneten Objekte, in Stapelfolge", kulisse.length === 0, kulisse.join(", "));

  // Das SVG ist in jede Richtung K größer, Papier und Filter decken es ganz
  const plan = neuerPlan("Probeweg 5 (Beispielgarten)");
  const ansicht = ansichtUm(l, 30, [3, -4]);
  const r = zeichne(plan, "skizze", l, { ansicht });
  const W = l.breite + 2 * K, H = l.hoehe + 2 * K;
  pruefe(`das SVG ist in jede Richtung ${K} px größer als die Planfläche (viewBox beginnt bei −${K} −${K}) und liegt um ${K} px nach links oben versetzt`,
    r.svg.includes(`viewBox="-${K} -${K} ${W} ${H}" width="${W}" height="${H}"`) && r.svg.includes(`left:-${K}px;top:-${K}px;transform-origin:${K}px ${K}px`) && r.kulisse === K);
  const versatz = r.svg.match(/<g class="pb-plan" transform="translate\(([-\d.]+) ([-\d.]+)\)">/);
  const [vx, vy] = versatz ? [Number(versatz[1]), Number(versatz[2])] : [NaN, NaN];
  const deckt = (x, y, w, h) => x + vx <= -K + 0.11 && y + vy <= -K + 0.11 && x + vx + w >= l.breite + K - 0.11 && y + vy + h >= l.hoehe + K - 0.11;
  const rechteck = (klasse) => { const m = r.svg.match(new RegExp(`<rect class="${klasse}" x="([-\\d.]+)" y="([-\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`)); return m ? m.slice(1).map(Number) : null; };
  const filterBereich = (id) => { const m = r.svg.match(new RegExp(`<filter id="${id}" x="([-\\d.]+)" y="([-\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`)); return m ? m.slice(1).map(Number) : null; };
  const papier = rechteck("pb-papier");
  pruefe("das Papier deckt das ganze SVG samt Kulisse (Körnung „kachel“: ohne Filter – die Körnung legt die Planansicht darüber)", papier && deckt(...papier) && !r.svg.includes("<filter") && !r.svg.includes("pb-koernung"), JSON.stringify({ papier, vx, vy }));
  {
    // mit den Filtern des Prototyps („filter“): auch Körnung und beide
    // Filterbereiche (Papier, Buntstift) decken das ganze SVG
    const rf = zeichne(plan, "skizze", l, { ansicht, koernung: "filter" });
    const rechteckF = (klasse) => { const m = rf.svg.match(new RegExp(`<rect class="${klasse}" x="([-\\d.]+)" y="([-\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`)); return m ? m.slice(1).map(Number) : null; };
    const filterF = (id) => { const m = rf.svg.match(new RegExp(`<filter id="${id}" x="([-\\d.]+)" y="([-\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`)); return m ? m.slice(1).map(Number) : null; };
    const teile = { papier: rechteckF("pb-papier"), koernung: rechteckF("pb-koernung"), fp: filterF("pb-skizze-papier"), fs: filterF("pb-skizze-stift") };
    pruefe("mit „filter“: Papier, Körnung und beide Filterbereiche (Papier, Buntstift) decken das ganze SVG samt Kulisse", Object.values(teile).every((b) => b && deckt(...b)), JSON.stringify(teile));
  }
  // Kulisse: breit – nur bei sehr vielen Objekten im Bild schmal (sonst
  // wüchse das SVG des riesigen Gartens gezoomt über 1,5 MB)
  {
    const riesig = pd.planAusGarten(RIESIG), l13 = LAGEN["iPhone 13"], fitR = pb.eingepassteAnsicht(riesig, l13);
    const dicht = zeichne(riesig, "sauber", l13, { ansicht: ansichtUm(l13, fitR.s * 3, [100, 100]) });
    pruefe(`Kulisse ${K} px (STANDARD.kulissePx); bei sehr vielen Objekten im Bild ${pd.STANDARD.kulisseDichtPx} px – riesiger Garten 3-fach gezoomt: ${dicht.kulisse} px, das SVG passt dazu`, r.kulisse === K && K === 240 && dicht.dicht === true && dicht.kulisse === pd.STANDARD.kulisseDichtPx && dicht.svg.includes(`viewBox="-${dicht.kulisse} -${dicht.kulisse} `) && dicht.svg.includes(`data-kulisse="${dicht.kulisse}"`));
    // Funde der Prüfung nach D7: Auch wo die breite Kulisse viele Objekte
    // zusätzlich ins Bild brächte (großer Garten, hineingezoomt), bleibt sie
    // schmal – sonst wuchs das SVG dort auf bis 1,74 MB. Wo sie nichts
    // dazubringt (eingepasst: der ganze Garten ist schon im Bild), bleibt
    // sie breit; ebenso in jedem üblichen Garten, wie weit auch gezoomt.
    const gross = pd.planAusGarten(GROSS["groß (300 Objekte)"]), fitG = pb.eingepassteAnsicht(gross, l13);
    const mitteG = [(gross.rahmen.x1 + gross.rahmen.x2) / 2, (gross.rahmen.y1 + gross.rahmen.y2) / 2];
    const kulisseBei = (plan, f, mitte) => zeichne(plan, "sauber", l13, { ansicht: ansichtUm(l13, pb.eingepassteAnsicht(plan, l13).s * f, mitte) });
    const g1 = zeichne(gross, "sauber", l13, { ansicht: fitG }), g4 = kulisseBei(gross, 4, mitteG);
    const ueblich = [];
    for (const name of ["Probeweg 5 (Beispielgarten)", "Hofweg 2 (zwei Flurstücke, Rest-Rasen)", "Lindenweg 7"]) {
      const plan = neuerPlan(name), mitte = [(plan.rahmen.x1 + plan.rahmen.x2) / 2, (plan.rahmen.y1 + plan.rahmen.y2) / 2];
      for (const f of [1, 3, 6, 10]) ueblich.push(kulisseBei(plan, f, mitte).kulisse);
    }
    const mittel = pd.planAusGarten(B.mittlererGarten()), mitteM = [(mittel.rahmen.x1 + mittel.rahmen.x2) / 2, (mittel.rahmen.y1 + mittel.rahmen.y2) / 2];
    for (const f of [1, 2, 3, 4.5, 6]) ueblich.push(kulisseBei(mittel, f, mitteM).kulisse);
    pruefe(`großer Garten (300 Objekte): eingepasst Kulisse ${g1.kulisse} px (sie brächte nichts dazu), 4-fach gezoomt ${g4.kulisse} px (sie brächte viele Objekte dazu, ${g4.objekte.length} im Bild); übliche Gärten (Beispielgarten, Hofweg, Lindenweg, mittlerer Garten mit 60 Objekten) 1- bis 10-fach immer ${K} px`,
      g1.kulisse === K && g4.kulisse === pd.STANDARD.kulisseDichtPx && !g4.dicht && g4.svg.includes(`viewBox="-${g4.kulisse} -${g4.kulisse} `) && ueblich.length === 17 && ueblich.every((k) => k === K), JSON.stringify({ g1: g1.kulisse, g4: g4.kulisse, ueblich }));
  }
  pruefe("die Objekte stehen in EINER Gruppe, die um (ox, oy) verschoben ist; die Etiketten ebenso", Math.abs(vx - ansicht.ox) < 0.006 && Math.abs(vy - ansicht.oy) < 0.006 && schriftEbene(r.svg) && schriftEbene(r.svg).versatz === versatz[1] + " " + versatz[2]);
  // Ganz woanders hingeschaut: kein Objekt, nur Papier
  const leer = zeichne(plan, "sauber", l, { ansicht: { s: 30, ox: 5000, oy: 5000 } });
  pruefe("weit neben dem Grundstück: kein Objekt, kein Etikett – nur Papier", leer.objekte.length === 0 && gruppenIds(leer.svg).length === 0 && leer.etiketten.gesetzt.length === 0 && wohlgeformt(leer.svg) === "");
}

// =========================================================================
abschnitt("Z3 ruhiges Bild");
// =========================================================================
{
  const l = LAGEN["iPhone 13"];
  const name = "Probeweg 5 (Beispielgarten)";
  for (const stil of pb.STILE) {
    const a = zeichne(neuerPlan(name), stil, l), b = zeichne(neuerPlan(name), stil, l);
    pruefe(`${stil}: zweimal gezeichnet (jedes Mal neu gerechnet) – Strich für Strich derselbe Text`, a.svg === b.svg && a.svg.length > 10000);
  }
  // Ein Objekt verschoben: ein Baum 1 m nach Osten (Probeweg 5), ein Beet
  // 1 m nach Osten (Lindenweg 7, es bleibt auf dem Rasen)
  const verschiebe = (garten, id, dx) => {
    // dx Meter nach Osten (in Grad Länge bei 51,85° Breite)
    return {
      ...garten,
      objekte: garten.objekte.map((o) => {
        if (o.id !== id) return o;
        const meterJeGradLaenge = 111320 * Math.cos((51.85 * Math.PI) / 180);
        const versetzt = (p) => [p[0] + dx / meterJeGradLaenge, p[1]];
        return o.center ? { ...o, center: versetzt(o.center) } : { ...o, coords: o.coords.map(versetzt) };
      }),
    };
  };
  for (const [gname, id] of [["Probeweg 5 (Beispielgarten)", "beispiel-16"], ["Lindenweg 7", "beet"]]) {
    const vorher = pd.planAusGarten(GAERTEN[gname]);
    const nachher = pd.planAusGarten(verschiebe(GAERTEN[gname], id, 1));
    for (const stil of pb.STILE) {
      const ansicht = pb.eingepassteAnsicht(vorher, l);
      const a = zeichne(vorher, stil, l, { ansicht }), b = zeichne(nachher, stil, l, { ansicht });
      const ids = gruppenIds(a.svg);
      const anders = ids.filter((x) => gruppeText(a.svg, x) !== gruppeText(b.svg, x));
      pruefe(`${gname}, ${stil}: ein Objekt verschoben (${id}) – alle ${ids.length - 1} anderen Gruppen Strich für Strich gleich`, gleich(anders, [id]), anders.join(","));
    }
  }
  // Gleiche Ansicht verschoben (gleicher Maßstab) – jedes Mal neu gerechnet
  let verglichen = 0;
  const anders = [];
  for (const gname of ["Probeweg 5 (Beispielgarten)", "Hofweg 2 (zwei Flurstücke, Rest-Rasen)", "Lindenweg 7"]) {
    for (const stil of pb.STILE) {
      const p1 = neuerPlan(gname), fit = pb.eingepassteAnsicht(p1, l);
      for (const [faktor, dx, dy] of [[1, 37, -23], [3, 70, -40], [3, -151, 96], [6, 233, 180]]) {
        const a1 = { s: fit.s * faktor, ox: fit.ox * faktor - (faktor - 1) * l.breite / 2, oy: fit.oy * faktor - (faktor - 1) * l.hoehe / 2 };
        const a2 = { s: a1.s, ox: a1.ox + dx, oy: a1.oy + dy };
        const x = zeichne(neuerPlan(gname), stil, l, { ansicht: a1 }), y = zeichne(neuerPlan(gname), stil, l, { ansicht: a2 });
        const beide = gruppenIds(x.svg).filter((id) => gruppenIds(y.svg).includes(id));
        verglichen += beide.length;
        for (const id of beide) if (gruppeText(x.svg, id) !== gruppeText(y.svg, id)) anders.push(`${gname}/${stil}/${id}`);
        const g1 = x.svg.match(/<g class="pb-grundstueck">.*?<\/g>/s)[0], g2 = y.svg.match(/<g class="pb-grundstueck">.*?<\/g>/s)[0];
        if (g1 !== g2) anders.push(`${gname}/${stil}/Grundstück`);
      }
    }
  }
  pruefe(`gleiche Ansicht verschoben (gleicher Maßstab, je neu gerechnet): jede Objekt-Gruppe und das Grundstück Strich für Strich gleich (${verglichen} Gruppen verglichen)`, anders.length === 0 && verglichen > 100, anders.slice(0, 6).join(", "));

  // Große Flächen stark hineingezoomt (80 px/m): Sie bekommen ein
  // Schraffur-Muster statt einzelner Striche. Die Gruppe des großen
  // Stellplatzes ist gleich – ob die große Terrasse (mit eigenem Muster,
  // vorher gezeichnet) im Bild ist oder nicht.
  {
    const lb = LAGEN["iPhone 13"], s = 80;
    for (const stil of pb.STILE) {
      const mitBeiden = zeichne(neuerPlan("Plattenweg 1 (große Beläge)"), stil, lb, { ansicht: ansichtUm(lb, s, [0, 0]) });
      const nurStellplatz = zeichne(neuerPlan("Plattenweg 1 (große Beläge)"), stil, lb, { ansicht: ansichtUm(lb, s, [26, 0]) });
      const muster = (svg) => new Set([...svg.matchAll(/url\(#(pb-[a-z]+-sm-[a-z0-9]+)\)/g)].map((m) => m[1]));
      const beide = muster(mitBeiden.svg), einer = muster(nurStellplatz.svg);
      pruefe(`${stil}: große Flächen bei ${s} px/m mit Schraffur-Muster – die Gruppe des Stellplatzes ist gleich, ob vorher schon das Muster der Terrasse im Bild ist oder nicht`,
        (stil === "sauber" || (beide.size >= 2 && einer.size >= 1 && einer.size < beide.size)) && gleich(mitBeiden.objekte.slice(0, 2), ["terrasse-gross", "stellplatz-gross"]) && !nurStellplatz.objekte.includes("terrasse-gross") &&
        gruppeText(mitBeiden.svg, "stellplatz-gross") === gruppeText(nurStellplatz.svg, "stellplatz-gross") && offeneVerweise(mitBeiden.svg).length === 0 && offeneVerweise(nurStellplatz.svg).length === 0,
        `Muster: ${beide.size} bzw. ${einer.size}`);
    }
  }

  // Mit dem Zwischenspeicher (derselbe Plan) – dasselbe Ergebnis wie neu
  const plan = neuerPlan("Probeweg 5 (Beispielgarten)");
  const fit = pb.eingepassteAnsicht(plan, l);
  const a1 = { s: fit.s * 3, ox: fit.ox * 3 - l.breite, oy: fit.oy * 3 - l.hoehe };
  const a2 = { ...a1, ox: a1.ox + 70, oy: a1.oy - 40 };
  const erst = zeichne(plan, "skizze", l, { ansicht: a1 });
  const ausSpeicher = zeichne(plan, "skizze", l, { ansicht: a2 });
  const frisch = zeichne(neuerPlan("Probeweg 5 (Beispielgarten)"), "skizze", l, { ansicht: a2 });
  pruefe("verschoben mit Zwischenspeicher (derselbe Plan) = neu gerechnet (neuer Plan), Zeichen für Zeichen", ausSpeicher.svg === frisch.svg);

  // etikettenBehalten: dieselben Etiketten, nur um den Versatz verschoben
  const behalten = zeichne(plan, "skizze", l, { ansicht: a2, etikettenBehalten: erst });
  const dx = a2.ox - a1.ox, dy = a2.oy - a1.oy;
  const verschoben = (k) => ({ x1: k.x1 + dx, y1: k.y1 + dy, x2: k.x2 + dx, y2: k.y2 + dy });
  const gleicheKaesten = (p, q) => ["x1", "y1", "x2", "y2"].every((k) => Math.abs(p[k] - q[k]) < 1e-9);
  const passt = erst.etiketten.gesetzt.length > 2 && behalten.etiketten.gesetzt.length === erst.etiketten.gesetzt.length &&
    behalten.etiketten.gesetzt.every((e, i) => e.id === erst.etiketten.gesetzt[i].id && e.text === erst.etiketten.gesetzt[i].text && gleicheKaesten(e.box, verschoben(erst.etiketten.gesetzt[i].box))) &&
    behalten.etiketten.seitenlaengen.every((e, i) => gleicheKaesten(e.box, verschoben(erst.etiketten.seitenlaengen[i].box))) &&
    gleich(behalten.etiketten.weggelassen, erst.etiketten.weggelassen);
  pruefe(`mit etikettenBehalten: dieselben ${erst.etiketten.gesetzt.length} Etiketten und ${erst.etiketten.seitenlaengen.length} Seitenlängen, nur um den Versatz (${z(dx)} | ${z(dy)}) verschoben`, passt);
  pruefe("… ihr SVG ist Zeichen für Zeichen dasselbe, nur die Ebene ist anders verschoben; die Objekte sind die einer neuen Zeichnung", schriftEbene(behalten.svg).inhalt === schriftEbene(erst.svg).inhalt && schriftEbene(behalten.svg).versatz !== schriftEbene(erst.svg).versatz && gruppenIds(behalten.svg).every((id) => gruppeText(behalten.svg, id) === gruppeText(frisch.svg, id)));
  const neuGesetzt = zeichne(plan, "skizze", l, { ansicht: { ...a2, s: a2.s * 1.1 }, etikettenBehalten: erst });
  const neuOhne = zeichne(neuerPlan("Probeweg 5 (Beispielgarten)"), "skizze", l, { ansicht: { ...a2, s: a2.s * 1.1 } });
  pruefe("… in einem anderen Maßstab werden die Etiketten neu gesetzt (etikettenBehalten gilt dann nicht)", gleich(neuGesetzt.etiketten, neuOhne.etiketten) && neuGesetzt.svg === neuOhne.svg);
  const andererStil = zeichne(plan, "sauber", l, { ansicht: a2, etikettenBehalten: erst });
  pruefe("… ebenso in einem anderen Stil", schriftEbene(andererStil.svg).inhalt !== schriftEbene(erst.svg).inhalt && andererStil.svg.includes("Geist Variable"));
}

// =========================================================================
abschnitt("Z4 Etiketten: keine Überdeckung, im Rahmen, Text wie plandaten.js");
// =========================================================================
{
  const frei = (a, b) => a.x2 + 2 <= b.x1 + 1e-9 || b.x2 + 2 <= a.x1 + 1e-9 || a.y2 + 2 <= b.y1 + 1e-9 || b.y2 + 2 <= a.y1 + 1e-9;
  const ueberdeckt = [], draussen = [], falscherText = [];
  let anzahl = 0, seiten = 0;
  for (const { name, lname, l, stil, plan, r } of ZEICHNUNGEN) {
    const kaesten = [...r.etiketten.gesetzt.map((e) => ({ ...e.box, id: e.id })), ...r.etiketten.seitenlaengen.map((e) => ({ ...e.box, id: "Seite " + e.text }))];
    anzahl += r.etiketten.gesetzt.length;
    seiten += r.etiketten.seitenlaengen.length;
    for (let i = 0; i < kaesten.length; i++) for (let j = i + 1; j < kaesten.length; j++) if (!frei(kaesten[i], kaesten[j])) ueberdeckt.push(`${name}/${lname}/${stil}: ${kaesten[i].id} ↔ ${kaesten[j].id}`);
    const rahmen = rahmenVon(l);
    for (const k of kaesten) if (k.x1 < rahmen.x1 - 1e-9 || k.y1 < rahmen.y1 - 1e-9 || k.x2 > rahmen.x2 + 1e-9 || k.y2 > rahmen.y2 + 1e-9) draussen.push(`${name}/${lname}/${stil}: ${k.id}`);
    for (const e of r.etiketten.gesetzt) {
      const o = e.id === "offen" ? pd.offenEintrag(plan) : plan.objekte.find((x) => x.id === e.id);
      if (!o || pd.etikettText(o) !== e.text || !r.svg.includes(">" + e.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;") + "</text>")) falscherText.push(`${name}: ${e.id} „${e.text}“`);
    }
  }
  pruefe(`keine Überdeckung (mindestens 2 px Abstand) – ${anzahl} Etiketten und ${seiten} Seitenlängen in ${ZEICHNUNGEN.length} Zeichnungen`, ueberdeckt.length === 0 && anzahl > 500, ueberdeckt.slice(0, 6).join(" | "));
  pruefe("alle Etiketten und Seitenlängen im etikettRahmen (frei von Bedienelementen)", draussen.length === 0, draussen.slice(0, 6).join(" | "));
  pruefe("Text jedes Etiketts = etikettText aus plandaten.js, so steht er auch im SVG", falscherText.length === 0, falscherText.slice(0, 6).join(" | "));

  // Worauf steht ein Etikett? Hier unabhängig vom Planblatt nachgerechnet
  // (in Bildpunkten der Planfläche): Berührt der Kasten des Etiketts das
  // Objekt?
  const pxVon = (a) => ([x, y]) => [a.ox + x * a.s, a.oy - y * a.s];
  const inRing = ([x, y], r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; } return d; };
  const kreuztKasten = (p, q, k) => { // Liang-Barsky
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [pp, qq] of [[-dx, p[0] - k.x1], [dx, k.x2 - p[0]], [-dy, p[1] - k.y1], [dy, k.y2 - p[1]]]) { if (pp === 0) { if (qq < 0) return false; continue; } const tt = qq / pp; if (pp < 0) t0 = Math.max(t0, tt); else t1 = Math.min(t1, tt); if (t0 > t1) return false; }
    return true;
  };
  const beruehrt = (k, o, a) => {
    const px = pxVon(a);
    if (o.mitte) { const [cx, cy] = px(o.mitte); return Math.hypot(Math.max(k.x1 - cx, 0, cx - k.x2), Math.max(k.y1 - cy, 0, cy - k.y2)) < o.radius * a.s - 0.01; }
    if (o.punkte) {
      const hb = Math.max(o.typ === "hecke" ? 2.5 : 0.8, (o.zeichenBreite * a.s) / 2) - 0.01, g = { x1: k.x1 - hb, y1: k.y1 - hb, x2: k.x2 + hb, y2: k.y2 + hb }, pk = o.punkte.map(px);
      return pk.slice(1).some((q, i) => kreuztKasten(pk[i], q, g));
    }
    const ringe = o.form.flat(1).map((r) => r.slice(0, -1).map(px)), innen = (p) => ringe.filter((r) => inRing(p, r)).length % 2 === 1;
    const e = 0.01, kk = { x1: k.x1 + e, y1: k.y1 + e, x2: k.x2 - e, y2: k.y2 - e };
    if ([[kk.x1, kk.y1], [kk.x2, kk.y1], [kk.x2, kk.y2], [kk.x1, kk.y2]].some(innen)) return true;
    return ringe.some((r) => r.some((p, i) => (p[0] > kk.x1 && p[0] < kk.x2 && p[1] > kk.y1 && p[1] < kk.y2) || kreuztKasten(r[(i + r.length - 1) % r.length], p, kk)));
  };
  const aufObjektDarueber = [], ausserhalbAufObjekt = [];
  let innenGeprueft = 0, aussenGeprueft = 0;
  for (const { name, lname, stil, plan, r } of ZEICHNUNGEN) {
    const a = r.ansicht, objekte = [...(plan.nachbarhaeuser || []), ...plan.objekte];
    for (const e of r.etiketten.gesetzt) {
      const eigen = plan.objekte.findIndex((o) => o.id === e.id);
      if (e.innen) {
        // innen: kein Objekt darüber (außer Zäunen) darf das Etikett berühren
        innenGeprueft++;
        const darueber = e.id === "offen" ? plan.objekte.filter((o) => o.art !== "flaeche") : plan.objekte.slice(eigen + 1);
        for (const o of darueber) if (o.typ !== "zaun" && beruehrt(e.box, o, a)) aufObjektDarueber.push(`${name}/${lname}/${stil}: „${e.text}“ auf ${o.id}`);
      } else {
        // außerhalb (daneben, mit Führungslinie, über den Rand): nur auf
        // Rasen, „noch offen“ oder Papier – und auf dem eigenen Objekt
        aussenGeprueft++;
        for (const o of objekte) if (o.id !== e.id && o.typ !== "rasen" && o.typ !== "zaun" && beruehrt(e.box, o, a)) ausserhalbAufObjekt.push(`${name}/${lname}/${stil}: „${e.text}“ auf ${o.id}`);
      }
    }
  }
  pruefe(`ein Etikett in seinem Objekt berührt kein Objekt, das darüber liegt – auch keine Hecke (nur Zäune darf es kreuzen) – ${innenGeprueft} Etiketten`, aufObjektDarueber.length === 0 && innenGeprueft > 200, aufObjektDarueber.slice(0, 5).join(" | "));
  pruefe(`ein Etikett außerhalb seines Objekts liegt nur auf Rasen, „noch offen“ oder Papier (Zäune darf es kreuzen) – ${aussenGeprueft} Etiketten`, ausserhalbAufObjekt.length === 0 && aussenGeprueft > 200, ausserhalbAufObjekt.slice(0, 5).join(" | "));
  const r = ZEICHNUNGEN.find((x) => x.name === "Lindenweg 7" && x.lname === "Ansicht 1000 × 700" && x.stil === "sauber").r;
  const haus = r.etiketten.gesetzt.find((e) => e.id === "haus");
  pruefe("das Haus trägt sein Etikett innen (nicht daneben)", haus && haus.innen && !haus.fuehrung);
  pruefe("Seitenlängen des Grundstücks: 24 m, 24,6 m, 32 m, 33 m (Lindenweg 7)", ["24 m", "24,6 m", "32 m", "33 m"].every((t) => r.etiketten.seitenlaengen.some((s) => s.text === t)), r.etiketten.seitenlaengen.map((s) => s.text).join(", "));

  // --- Prüfung D: Lage der Seitenlängen (bisher prüfte kein Test, wo sie
  // stehen: „innen statt außen“, „genau auf der Linie“ und „auch an zu
  // kurzen Seiten“ bestanden alle Prüfungen) ------------------------------
  // Die Seiten des Grundstücks, wie die Karte sie bemaßt – hier unabhängig
  // vom Planblatt nachgerechnet: die Ringe aller Flurstücke zusammen
  // (plan.grundstueck), jede Seite an den Ecken der Flurstücke geteilt, die
  // auf ihr liegen (höchstens 1 cm daneben).
  const seitenDesGrundstuecks = (plan) => {
    const ecken = plan.flurstuecke.flatMap((f) => f.ring);
    const seiten = [];
    for (const vieleck of plan.grundstueck) {
      for (const geschlossen of vieleck) {
        const ring = geschlossen.slice(0, -1);
        ring.forEach((a, i) => {
          const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
          const teile = ecken.map((p) => ({ p, t: ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (l * l) }))
            .filter(({ p, t }) => t * l > 0.001 && (1 - t) * l > 0.001 && Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) <= 0.01)
            .sort((u, v) => u.t - v.t).map(({ p }) => p)
            .filter((p, k, liste) => k === 0 || Math.hypot(p[0] - liste[k - 1][0], p[1] - liste[k - 1][1]) > 0.001);
          const punkte = [a, ...teile, b];
          for (let k = 0; k < punkte.length - 1; k++) seiten.push([punkte[k], punkte[k + 1]]);
        });
      }
    }
    return seiten;
  };
  const imGrundstueck = (plan, a, p) => { const ringe = plan.grundstueck.flat(1).map((r) => r.map(pxVon(a))); return ringe.filter((r) => inRing(p, r)).length % 2 === 1; };
  const sichtbar = (p, q, k) => { // Länge des Stücks von p–q im Kasten k
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
    for (const [pp, qq] of [[-dx, p[0] - k.x1], [dx, k.x2 - p[0]], [-dy, p[1] - k.y1], [dy, k.y2 - p[1]]]) { if (pp === 0) { if (qq < 0) return 0; continue; } const tt = qq / pp; if (pp < 0) t0 = Math.max(t0, tt); else t1 = Math.min(t1, tt); if (t0 > t1) return 0; }
    return (t1 - t0) * Math.hypot(dx, dy);
  };
  const lageFalsch = [];
  let lagenGeprueft = 0;
  for (const { name, lname, l, stil, plan, r } of ZEICHNUNGEN) {
    const a = r.ansicht, px = pxVon(a), [groesse, gewicht] = pd.STANDARD.schrift[stil].zahl;
    const abst = groesse * 0.55 + 4, rahmen = rahmenVon(l);
    const seiten = seitenDesGrundstuecks(plan);
    for (const e of r.etiketten.seitenlaengen) {
      lagenGeprueft++;
      const c = [(e.box.x1 + e.box.x2) / 2, (e.box.y1 + e.box.y2) / 2];
      const breit = pb.textBreite(e.text, stil, [groesse, gewicht]) + 6;
      // seine Seite: genau „abst“ neben ihr, Länge = Text, sichtbar lang genug
      const seite = seiten.find(([pm, qm]) => {
        const p = px(pm), q = px(qm), dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy;
        const t = ((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / l2;
        const abstand = Math.abs((c[0] - p[0]) * dy - (c[1] - p[1]) * dx) / Math.sqrt(l2);
        return t >= 0 && t <= 1 && Math.abs(abstand - abst) <= 0.5 && bs.fMeter(Math.hypot(qm[0] - pm[0], qm[1] - pm[1])) === e.text && sichtbar(p, q, rahmen) >= breit + 10 - 1e-6;
      });
      if (!seite) lageFalsch.push(`${name}/${lname}/${stil}: „${e.text}“ steht neben keiner Seite dieser Länge (Abstand ${z(abst)} px, Seite sichtbar ≥ ${z(breit + 10)} px)`);
      else if (imGrundstueck(plan, a, c)) lageFalsch.push(`${name}/${lname}/${stil}: „${e.text}“ steht innen`);
    }
  }
  pruefe(`Seitenlängen stehen außen neben ihrer Seite (${pd.STANDARD.schrift.skizze.zahl[0] * 0.55 + 4} bzw. ${pd.STANDARD.schrift.sauber.zahl[0] * 0.55 + 4} px von der Linie), tragen deren Länge, und die Seite ist sichtbar lang genug für die Zahl – ${lagenGeprueft} Seitenlängen in ${ZEICHNUNGEN.length} Zeichnungen`, lageFalsch.length === 0 && lagenGeprueft > 300, lageFalsch.slice(0, 5).join(" | "));
  // Innenecken: Die Seitenlängen kurzer Seiten in Nische, Treppe und
  // Versatz überdecken sich nicht (die allgemeine Prüfung oben deckt das mit
  // ab – hier wird gezählt, dass es dort wirklich Zahlen gibt)
  const inEcken = ZEICHNUNGEN.filter((x) => INNENECKEN.includes(x.name));
  const kurze = inEcken.reduce((n, x) => n + x.r.etiketten.seitenlaengen.filter((e) => ["3 m", "5 m", "6 m"].includes(e.text)).length, 0);
  pruefe(`Innenecken (Nische 6 m, Treppe mit 5-m-Stufen, Versatz 3 m; eingepasst und 1,5-fach): ${kurze} Zahlen an kurzen Seiten, keine überdeckt eine andere (siehe oben)`, kurze > 40 && !ueberdeckt.some((t) => INNENECKEN.some((n) => t.startsWith(n))));
  const nische = ZEICHNUNGEN.find((x) => x.name === INNENECKEN[0] && x.lname === "iPhone SE" && x.stil === "skizze").r.etiketten.seitenlaengen.map((e) => e.text);
  pruefe("… am iPhone SE (Skizze) trägt die Nische ihre Zahlen, soweit Platz ist: „30 m“ (Süden), die Seiten daneben, und mindestens eine der 6-m-Seiten", nische.filter((t) => t === "30 m").length >= 2 && nische.includes("6 m"), nische.join(", "));

  // Seitenlängen wie auf der Karte (Prüfung D: eine Ecke genau auf einer
  // geraden Seite fiel beim Vereinigen weg – dann stand „30 m“ statt „12 m“
  // und „18 m“, je nach Zufall der Koordinaten)
  const texteBei = (garten) => zeichne(pd.planAusGarten(garten), "sauber", LAGEN["Ansicht 1000 × 700"]).etiketten.seitenlaengen.map((e) => e.text).sort();
  const genau = texteBei(B.zwischenpunktGarten(0)), mm = texteBei(B.zwischenpunktGarten(0.001));
  pruefe("ein Grenzpunkt genau auf der geraden Südseite (12 m vom Westen): „12 m“ und „18 m“ wie auf der Karte – nicht „30 m“ (Nordseite: „30 m“)", genau.includes("12 m") && genau.includes("18 m") && genau.filter((t) => t === "30 m").length === 1, genau.join(", "));
  pruefe("… mit 1 mm Versatz dasselbe – es hängt nicht vom Zufall der Koordinaten ab", JSON.stringify(mm) === JSON.stringify(genau), mm.join(", "));
  const zwei = texteBei(B.zweiFlurstueckeGarten());
  pruefe("zwei Flurstücke nebeneinander (je 15 m × 20 m): Straßen- und Gartenseite je „15 m“ und „15 m“ wie auf der Karte, die gemeinsame Grenze ohne Zahl (nur zweimal „20 m“)", zwei.filter((t) => t === "15 m").length === 4 && zwei.filter((t) => t === "20 m").length === 2 && !zwei.includes("30 m"), zwei.join(", "));

  // Etiketten innen samt Wackeln ganz in ihrer Fläche (Prüfung D: Der
  // Setzer rechnete ohne das Wackeln der Skizze – das prüfte kein Test)
  const kreuztEcht = (a, b, c, d) => { const r = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); const d1 = r(c, d, a), d2 = r(c, d, b), d3 = r(a, b, c), d4 = r(a, b, d); return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9)); };
  const ragtRaus = [];
  let innenGezaehlt = 0;
  for (const { name, lname, stil, plan, r } of ZEICHNUNGEN) {
    const px = pxVon(r.ansicht);
    for (const e of r.etiketten.gesetzt) {
      if (!e.innen) continue;
      const o = e.id === "offen" ? pd.offenEintrag(plan) : plan.objekte.find((x) => x.id === e.id);
      if (!o || !o.form) continue;
      innenGezaehlt++;
      if (!Array.isArray(e.ecken) || e.ecken.length !== 4) { ragtRaus.push(`${name}/${lname}/${stil}: „${e.text}“ ohne seine Ecken (ecken fehlt)`); continue; }
      const ringe = o.form.flat(1).map((ring) => ring.slice(0, -1).map(px));
      const drin = (p) => ringe.filter((ring) => inRing(p, ring)).length % 2 === 1;
      const kreuzt = ringe.some((ring) => ring.some((p, i) => e.ecken.some((q, k) => kreuztEcht(ring[(i + ring.length - 1) % ring.length], p, q, e.ecken[(k + 1) % 4]))));
      if (!e.ecken.every(drin) || kreuzt) ragtRaus.push(`${name}/${lname}/${stil}: „${e.text}“ (Wackeln ${z(e.wackeln, 2)}°)`);
    }
  }
  pruefe(`ein Etikett innen liegt samt dem Wackeln der Skizze ganz in seiner Fläche (alle vier Ecken drin, keine Kante der Fläche kreuzt es) – ${innenGezaehlt} Etiketten`, ragtRaus.length === 0 && innenGezaehlt > 150, ragtRaus.slice(0, 5).join(" | "));
}

// =========================================================================
abschnitt("Z5 wie viele Etiketten Platz finden");
// =========================================================================
{
  const zaehle = (name, lname, stil, mehr) => { const r = zeichne(neuerPlan(name), stil, LAGEN[lname], mehr); return { r, n: r.etiketten.gesetzt.length, von: r.etiketten.gesetzt.length + r.etiketten.weggelassen.length }; };
  const voll = pb.STILE.map((stil) => zaehle("Lindenweg 7", "Ansicht 1000 × 700", stil));
  pruefe("Ansicht 1000 × 700 px: Beispielgarten (Lindenweg 7) 12 von 12 – in beiden Stilen", voll.every((x) => x.n === 12 && x.von === 12), voll.map((x) => `${x.n} von ${x.von}`).join(" / "));
  const se = Object.fromEntries(pb.STILE.map((stil) => [stil, zaehle("Lindenweg 7", "iPhone SE", stil)]));
  pruefe("iPhone SE eingepasst (Lindenweg 7): Skizze mindestens 6, Sauber mindestens 9", se.skizze.n >= 6 && se.sauber.n >= 9, `Skizze ${se.skizze.n} von ${se.skizze.von}, Sauber ${se.sauber.n} von ${se.sauber.von}`);
  const se5 = Object.fromEntries(pb.STILE.map((stil) => [stil, zaehle("Probeweg 5 (Beispielgarten)", "iPhone SE", stil)]));
  pruefe("… ebenso der Beispielgarten der Attrappe (Probeweg 5) am iPhone SE: Skizze mindestens 6, Sauber mindestens 9", se5.skizze.n >= 6 && se5.sauber.n >= 9, `Skizze ${se5.skizze.n} von ${se5.skizze.von}, Sauber ${se5.sauber.n} von ${se5.sauber.von}`);
  const plan = neuerPlan("Probeweg 5 (Beispielgarten)");
  const teich = plan.objekte.find((o) => o.name === "Gartenteich");
  const l = LAGEN["iPhone SE"], fit = pb.eingepassteAnsicht(plan, l);
  const eingepasst = pb.STILE.map((stil) => zeichne(neuerPlan("Probeweg 5 (Beispielgarten)"), stil, l).etiketten.gesetzt.some((e) => e.id === teich.id));
  const gezoomt = pb.STILE.map((stil) => zeichne(neuerPlan("Probeweg 5 (Beispielgarten)"), stil, l, { ansicht: ansichtUm(l, fit.s * 3, teich.mitte || mitteVon(teich)) }));
  pruefe("iPhone SE, 3-fach gezoomt um den Teich: „Gartenteich“ gesetzt (beide Stile)", gezoomt.every((r) => r.etiketten.gesetzt.some((e) => e.id === teich.id && e.text.startsWith("Gartenteich · "))), `eingepasst gesetzt (Skizze/Sauber): ${eingepasst.map((x) => (x ? "ja" : "nein")).join("/")}`);
  const mehr = pb.STILE.map((stil) => zaehle("Probeweg 5 (Beispielgarten)", "iPhone SE", stil, { ansicht: ansichtUm(l, fit.s * 3, [0, 0]) }));
  pruefe("… hineingezoomt erscheinen Etiketten, die eingepasst fehlten", mehr.every((x, i) => x.r.etiketten.gesetzt.some((e) => !(i ? se5.sauber : se5.skizze).r.etiketten.gesetzt.some((f) => f.id === e.id))));
}

// =========================================================================
abschnitt("Z6 Zeichen der Etiketten");
// =========================================================================
{
  // Ein Emoji: ein Bildzeichen, eine Flagge – oder ein Zeichen, das mit
  // U+FE0F oder U+20E3 (Ziffer im Kästchen, „1️⃣“) zum Emoji wird
  const istEmoji = (z) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F|\u20E3/u.test(z);
  const schnitt = (stil, gewicht) => (stil === "skizze" ? "caveat" : "geist") + (stil === "skizze" ? [400, 500, 700] : [400, 500, 600]).reduce((b, g) => (Math.abs(g - gewicht) < Math.abs(b - gewicht) ? g : b));
  const fehlend = new Map();
  let zeichen = 0, emojis = 0;
  for (const { r, stil } of ZEICHNUNGEN) {
    const texte = [...r.svg.matchAll(/<text [^>]*font-weight="(\d+)"[^>]*>([^<]*)<\/text>/g)];
    for (const [, gewicht, roh] of texte) {
      const text = roh.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
      const tabelle = sm.BREITEN[schnitt(stil, Number(gewicht))].zeichen;
      for (const z of bs.ganzeZeichen(text)) {
        zeichen++;
        if (istEmoji(z)) { emojis++; continue; }
        if (!tabelle.includes(z)) fehlend.set(z, (fehlend.get(z) || 0) + 1);
      }
    }
  }
  pruefe(`jedes Zeichen aller gesetzten Etiketten und Seitenlängen (${zeichen}) steht in der Tabelle seines Schnitts oder ist ein Emoji (${emojis})`, fehlend.size === 0 && zeichen > 5000 && emojis > 0, [...fehlend].map(([z, n]) => `„${z}“ ${n}-mal`).join(", "));
  const g = 19;
  const emojiBreite = (z) => pb.textBreite(z, "skizze", [g, 500]) / (g * 1.03);
  // (Ob die Schätzungen zu dem passen, was der Browser zeichnet, prüft
  // tests/planansicht.test.cjs, A16 – hier nur, dass jedes ganze Zeichen
  // EINMAL geschätzt wird.)
  pruefe(`ein Emoji wird als ganzes Zeichen geschätzt: ${String(pb.EMOJI_BREITE).replace(".", ",")} Schriftgrößen (in Chromium gemessen 1,248) – auch Flagge, Familie, Daumen mit Hautfarbe und Ziffer im Kästchen „1️⃣“`, pb.EMOJI_BREITE >= 1.248 && [B.FLAGGE, B.FAMILIE, B.DAUMEN, "🌹", "1️⃣", "#️⃣", "❤️"].every((z) => Math.abs(emojiBreite(z) - pb.EMOJI_BREITE) < 1e-9), [B.FLAGGE, B.FAMILIE, B.DAUMEN, "1️⃣"].map(emojiBreite).map((w) => z(w, 3)).join(", "));
  // Prüfung D, Fund „Zeichen außerhalb der Breiten-Tabelle“: Kyrillisch
  // steht jetzt in der Tabelle (beide Schriften haben es), ostasiatische
  // Zeichen zählen breit, andere fehlende Zeichen nicht schmaler als ein
  // breiter Buchstabe einer Ersatzschrift.
  const schnitte = Object.keys(sm.BREITEN);
  pruefe("Kyrillisch steht in jedem Schnitt der Tabelle (А–я, Ё, ё, Ґ, ґ)", schnitte.every((k) => Array.from("АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдежзийклмнопрстуфхцчшщъыьэюяЁёҐґ").every((c) => sm.BREITEN[k].zeichen.includes(c))));
  const je = (text, stil = "skizze") => pb.textBreite(text, stil, [g, 500]) / (g * 1.03);
  pruefe(`ein chinesisches, japanisches oder koreanisches Zeichen zählt ${String(pb.BREIT_BREITE).replace(".", ",")} Schriftgrößen (gemessen 1,0 bis 1,02), ein anderes fehlendes (Griechisch, Arabisch, Hebräisch, Thai) mindestens ${String(pb.ERSATZ_BREITE).replace(".", ",")} (gemessen höchstens 0,73)`,
    pb.BREIT_BREITE >= 1.023 && ["玫", "あ", "カ", "한"].every((c) => Math.abs(je(c) - pb.BREIT_BREITE) < 1e-9) && pb.ERSATZ_BREITE >= 0.73 && ["λ", "ح", "ש", "ก"].every((c) => je(c) >= pb.ERSATZ_BREITE - 1e-9 && je(c, "sauber") >= pb.ERSATZ_BREITE - 1e-9),
    ["玫", "λ", "ح", "ש"].map((c) => `${c} ${z(je(c), 3)}`).join(", "));
  const emojiEtikett = ZEICHNUNGEN.filter((x) => x.name.includes("Emoji") && x.lname === "Ansicht 1000 × 700").map((x) => x.r.etiketten.gesetzt.find((e) => e.text.startsWith(bs.kurzName(B.EMOJI_NAME))));
  pruefe("der Beispielgarten mit Emoji-Namen besteht: das Etikett „🇩🇪 👨‍👩‍👧 👍🏽 Beet · …“ ist gesetzt (1000 × 700, beide Stile, beide Gärten)", emojiEtikett.length === 4 && emojiEtikett.every(Boolean), emojiEtikett.map((e) => (e ? e.text : "fehlt")).join(" | "));
  const dm = pd.STANDARD.durchmesser, anderes = dm === "Ø" ? "⌀" : "Ø";
  const kreisEtiketten = ZEICHNUNGEN.flatMap(({ r, plan }) => r.etiketten.gesetzt.filter((e) => { const o = plan.objekte.find((x) => x.id === e.id); return o && o.art === "kreis"; }));
  pruefe(`als Durchmesser nur „${dm}“ (STANDARD.durchmesser): ${kreisEtiketten.length} Baum-Etiketten, nirgends „${anderes}“ im SVG`, kreisEtiketten.length > 50 && kreisEtiketten.every((e) => e.text.includes(dm + " ")) && ZEICHNUNGEN.every(({ r }) => !r.svg.includes(anderes)));
  pruefe("Textbreite: wächst mit dem Text, fett ist breiter, Sauber (Geist) anders als Skizze (Caveat)", pb.textBreite("Haus", "sauber", [12, 400]) < pb.textBreite("Haus · 90 m²", "sauber", [12, 400]) && pb.textBreite("Garten", "skizze", [20, 700]) > pb.textBreite("Garten", "skizze", [20, 400]) && pb.textBreite("Garten", "skizze", [20, 500]) !== pb.textBreite("Garten", "sauber", [20, 500]));
}

// =========================================================================
abschnitt("Z7 Nachbarbaum");
// =========================================================================
{
  const helligkeit = (hex) => { const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  pruefe("heller als der Baum (Grundton und Schatten)", helligkeit(pb.PLAN_TYPEN.nachbarbaum.hell) > helligkeit(pb.PLAN_TYPEN.baum.hell) && helligkeit(pb.PLAN_TYPEN.nachbarbaum.dunkel) > helligkeit(pb.PLAN_TYPEN.baum.dunkel));
  const reihenfolge = [], strich = [];
  for (const name of ["Probeweg 5 (Beispielgarten)", "Hofweg 2 (zwei Flurstücke, Rest-Rasen)", "Lindenweg 7"]) {
    for (const stil of pb.STILE) {
      const plan = neuerPlan(name), r = zeichne(plan, stil, LAGEN["Ansicht 1000 × 700"]);
      const pos = (typ) => plan.objekte.filter((o) => o.typ === typ).map((o) => r.svg.indexOf(`<g data-id="${o.id}"`));
      if (!(Math.max(...pos("nachbarbaum")) < Math.min(...pos("baum")))) reihenfolge.push(`${name} ${stil}`);
      for (const o of plan.objekte.filter((x) => x.art === "kreis")) {
        const g = gruppeText(r.svg, o.id), gestrichelt = /stroke-dasharray/.test(g);
        if (gestrichelt !== (o.typ === "nachbarbaum")) strich.push(`${name} ${stil} ${o.id}`);
      }
    }
  }
  pruefe("gestrichelter Umriss (stroke-dasharray) – ein eigener Baum hat keinen", strich.length === 0, strich.join(", "));
  pruefe("unter den eigenen Bäumen (in der Stapelfolge vorher gezeichnet)", reihenfolge.length === 0, reihenfolge.join(", "));
}

// =========================================================================
abschnitt("Z8 der noch offene Rest");
// =========================================================================
{
  const plan = neuerPlan("Lindenweg 7");
  const skizze = zeichne(plan, "skizze", LAGEN["Ansicht 1000 × 700"]), sauber = zeichne(neuerPlan("Lindenweg 7"), "sauber", LAGEN["Ansicht 1000 × 700"]);
  const gs = gruppeText(skizze.svg, "offen"), gc = gruppeText(sauber.svg, "offen");
  // (Mit der Körnung „kachel“ stehen die Farben der Skizze vorab mit dem
  // Papier multipliziert im SVG – aufsPapier)
  const aufPapier = (attr) => (pd.STANDARD.koernung === "kachel" ? pb.aufsPapier(attr) : attr);
  pruefe("Skizze: Schraffur (Buntstift-Striche in der Farbe des offenen Rests), ohne Rand", gs && gs.split(aufPapier(`stroke="${pb.OFFEN.hell}"`)).length >= 2 && !/fill="#/.test(gs.replace(/fill="none"/g, "")) && !gs.includes(aufPapier(`stroke="#3e3b37"`)) && !gs.includes(`stroke="#3e3b37"`));
  pruefe(`Sauber: Füllung ${pd.STANDARD.offenSauber} (wie „Noch offen“ in der Flächenbilanz), ohne Rand`, gc && gc.includes(`fill="${pd.STANDARD.offenSauber}"`) && pd.STANDARD.offenSauber === "#e3e6ea" && !gc.includes(`stroke="#3e3b37"`));
  const etikett = (r) => r.etiketten.gesetzt.find((e) => e.id === "offen");
  pruefe(`Etikett mit plan.offenQm: „noch offen · ${bs.fQm(plan.offenQm)}“ (beide Stile)`, [skizze, sauber].every((r) => etikett(r) && etikett(r).text === "noch offen · " + bs.fQm(plan.offenQm)), etikett(skizze) && etikett(skizze).text);
  const hof = neuerPlan("Hofweg 2 (zwei Flurstücke, Rest-Rasen)"), rh = zeichne(hof, "skizze", LAGEN["Ansicht 1000 × 700"]);
  pruefe("ist nichts offen (Rest-Rasen füllt alles), gibt es weder Schraffur noch Etikett", hof.offenQm === 0 && !rh.svg.includes('data-id="offen"') && !rh.etiketten.gesetzt.some((e) => e.id === "offen"));
  // Prüfung D: „noch offen“ über statt unter den Objekten gemalt bestand
  // alle Prüfungen. Der offene Rest liegt unter allem – im SVG steht seine
  // Gruppe vor jeder Gruppe eines Objekts (das Spätere liegt oben).
  const davor = [];
  let offenGeprueft = 0;
  for (const { name, lname, stil, r } of ZEICHNUNGEN) {
    const i = r.svg.indexOf('<g data-id="offen"');
    if (i < 0) continue;
    offenGeprueft++;
    const objekt = r.svg.search(/<g data-id="(?!offen")[^"]*" data-typ=/);
    if (objekt >= 0 && objekt < i) davor.push(`${name}/${lname}/${stil}`);
  }
  pruefe(`der offene Rest liegt unter allen Objekten: seine Gruppe steht im SVG vor jeder Gruppe eines Objekts (${offenGeprueft} Zeichnungen)`, davor.length === 0 && offenGeprueft > 50, davor.slice(0, 5).join(" | "));
}

// =========================================================================
abschnitt("Z9 Legende, Nordpfeil, Maßstab");
// =========================================================================
{
  const eintraege = [
    ...pd.STANDARD.legendeFolge.map((typ) => ({ typ, art: typ === "baum" || typ === "nachbarbaum" ? "kreis" : typ === "hecke" || typ === "zaun" ? "linie" : "flaeche", text: typen.typNameVon(typ) })),
    { typ: "offen", art: "flaeche", text: "noch offen" }, { typ: "grundstueck", art: "flaeche", text: "Grundstück (amtlich)" },
    { typ: "nachbarhaus", art: "flaeche", text: "Nachbarhaus" },
    { typ: "teich", art: "flaeche", text: "teich" }, { typ: "obstkreis", art: "kreis", text: "obstkreis" }, { typ: "mauer", art: "linie", text: "mauer" },
  ];
  const fehler = [];
  for (const e of eintraege) {
    for (const stil of pb.STILE) {
      const svg = pb.legendenSymbol(e, stil);
      if (!svg.startsWith("<svg ") || wohlgeformt(svg) || !/<path|<circle/.test(svg) || doppelte(kennungen(svg)).length || offeneVerweise(svg).length || !ohneZahlenfehler(svg)) fehler.push(`${e.typ} ${stil}: ${wohlgeformt(svg)}`);
    }
  }
  pruefe(`legendenSymbol gültig für jeden Typ, „noch offen“, „Grundstück“, „Nachbarhaus“ und unbekannte Typen (${eintraege.length} Einträge, beide Stile)`, fehler.length === 0, fehler.join(" | "));
  pruefe("… 44 × 30 Bildpunkte, wenn nichts anderes verlangt ist, sonst die verlangte Größe", pb.legendenSymbol(eintraege[0], "skizze").includes('width="44" height="30"') && pb.legendenSymbol(eintraege[0], "sauber", [40, 28]).includes('width="40" height="28"'));
  const ml = (s, max) => pb.massstabsLaenge(s, max);
  const stufen = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  let massstabOk = true;
  for (const s of [0.3, 0.8, 1.5, 2.7, 4, 7.2, 9.9, 14, 18.4, 25, 40, 60, 80]) {
    for (const max of [80, 110, 160]) {
      const { meter, teile } = ml(s, max), naechste = stufen[stufen.indexOf(meter) + 1];
      if (!stufen.includes(meter) || teile < 2 || (meter * s > max && meter !== 1) || (naechste && naechste * s <= max)) massstabOk = false;
    }
  }
  pruefe("Maßstab: 1, 2, 5, 10, 20, 50 … m – die größte Länge, deren Balken höchstens maxPx lang ist", massstabOk && ml(9.9, 110).meter === 10 && ml(14, 110).meter === 5 && ml(1.5, 110).meter === 50 && ml(80, 110).meter === 1, `9,9 px/m → ${ml(9.9, 110).meter} m, 1,5 px/m → ${ml(1.5, 110).meter} m`);
  const ri = pb.STILE.map((stil) => pb.randInfo(stil, 9.9, { maxPx: 110 }));
  pruefe("Nordpfeil und Maßstab als Bild: gültig, „N“, „0“ und „10 m“, Balken höchstens 110 px", ri.every((x) => wohlgeformt(x.svg) === "" && x.meter === 10 && x.svg.includes(">N</text>") && x.svg.includes(">0</text>") && x.svg.includes(">10 m</text>") && x.breite >= 40 + 99 && x.breite < 40 + 110 + 40), ri.map((x) => x.breite).join(", "));
}

// =========================================================================
abschnitt("Z10 Formen aus dem Kataster");
// =========================================================================
{
  const l = LAGEN["Ansicht 1000 × 700"];
  const faelle = [["Winkelweg 4 (gedrehtes L-Haus)", "lhaus"], ["Kreuzweg 2 (über Kreuz)", "kreuz"]];
  for (const [name, id] of faelle) {
    for (const stil of pb.STILE) {
      const r = zeichne(neuerPlan(name), stil, l), g = gruppeText(r.svg, id);
      pruefe(`${name}, ${stil}: gezeichnet ohne Fehler`, wohlgeformt(r.svg) === "" && g && (g.match(/<path/g) || []).length >= 2 && ohneZahlenfehler(r.svg) && r.etiketten.gesetzt.some((e) => e.id === id));
    }
  }
  const loch = pd.planAusGarten(GROSS["Lochweg 1 (301 Objekte)"]);
  const rest = loch.objekte.find((o) => o.rest);
  for (const stil of pb.STILE) {
    const r = zeichne(loch, stil, l), g = gruppeText(r.svg, rest.id);
    pruefe(`Rest-Rasen mit ${rest.form.reduce((s, v) => s + v.length - 1, 0)} Löchern, ${stil}: gezeichnet ohne Fehler, gefüllt nach der Gerade-Ungerade-Regel`, g && wohlgeformt(r.svg) === "" && ohneZahlenfehler(r.svg) && (stil === "skizze" || g.includes('fill-rule="evenodd"')));
  }
  // Prüfung D: „Rest-Rasen umrandet auch seine Löcher“ bestand alle
  // Prüfungen. Seine Löcher sind die Flächen, die darauf liegen – die haben
  // ihren eigenen Rand. In „Sauber“ ist der Rand ein Pfad: so viele Ringe
  // („M“), wie der Rest-Rasen Außenringe hat – keiner je Loch.
  for (const [lname, plan] of [["Lochweg 1", loch], ["Hofweg 2", pd.planAusGarten(GAERTEN["Hofweg 2 (zwei Flurstücke, Rest-Rasen)"])]]) {
    const rr = plan.objekte.find((o) => o.rest), g = gruppeText(zeichne(plan, "sauber", l).svg, rr.id);
    const raender = [...g.matchAll(/<path d="([^"]*)" fill="none" stroke="#3e3b37"/g)].map((m) => (m[1].match(/M/g) || []).length);
    const loecher = rr.form.reduce((n, v) => n + v.length - 1, 0);
    pruefe(`${lname}: der Rand des Rest-Rasens läuft nur außen – ${rr.form.length} Außenring(e), kein Rand um seine ${loecher} Löcher`, raender.length === 1 && raender[0] === rr.form.length && loecher > 0, `Ränder: ${JSON.stringify(raender)}`);
  }
  const kreuz = neuerPlan("Kreuzweg 2 (über Kreuz)").objekte.find((o) => o.id === "kreuz");
  pruefe("über Kreuz: in zwei Schleifen zerlegt, beide gefüllt (Sauber: zwei Ringe in einem Pfad)", kreuz.form.length === 2 && (gruppeText(zeichne(neuerPlan("Kreuzweg 2 (über Kreuz)"), "sauber", l).svg, "kreuz").match(/<path d="M[^"]*Z[^"]*M[^"]*Z"/) || []).length >= 1);
  const haeuser = pd.planAusGarten(hausGarten);
  for (const stil of pb.STILE) {
    const r = zeichne(haeuser, stil, l), walm = (id) => gruppeText(r.svg, id).includes('class="pb-m-walmdach"');
    pruefe(`Walmdach nur bei (fast) Rechtecken (${stil}): gedrehtes Rechteck ja, L-Form und Trapez nein`, walm("rechteck-gedreht") && !walm("l-form") && !walm("trapez"));
  }
}

// =========================================================================
abschnitt("Z11 Rechenzeit (Node)");
// =========================================================================
{
  // Gemessen wird das erste Zeichnen eines Plans (ohne Zwischenspeicher):
  // jedes Mal eine frische Kopie der Plan-Daten, vorab angelegt. Es zählt
  // der schnellste von 6 Läufen (große Gärten: 4) und die Rechenzeit des
  // Prozessors, nicht die Uhr (siehe rechenzeit.mjs).
  const miss = (plan, stil, lage, laeufe = 6) => {
    const kopien = Array.from({ length: laeufe }, () => structuredClone(plan));
    const zeit = bestzeit(() => zeichne(kopien.pop(), stil, lage), laeufe);
    return { ...zeit, r: zeit.ergebnis };
  };
  const l1000 = LAGEN["Ansicht 1000 × 700"], l13 = LAGEN["iPhone 13"];
  for (const name of ["Probeweg 5 (Beispielgarten)", "Lindenweg 7"]) {
    const m = miss(neuerPlan(name), "skizze", l1000);
    pruefe(`Beispielgarten (${name}), Skizze, 1000 × 700: höchstens 100 ms`, m.ms <= 100, `${z(m.ms, 0)} ms${langsamer(m)}, ${z(m.r.svg.length / 1024, 0)} KB`);
  }
  for (const [name, g] of Object.entries(GROSS)) {
    const m = miss(pd.planAusGarten(g), "skizze", l1000, 4);
    pruefe(`großer Garten (${name}), Skizze, 1000 × 700: höchstens 600 ms`, m.ms <= 600, `${z(m.ms, 0)} ms${langsamer(m)}, ${z(m.r.svg.length / 1024, 0)} KB`);
  }
  const riesig = pd.planAusGarten(RIESIG);
  const sk = miss(riesig, "skizze", l13, 4), sa = miss(riesig, "sauber", l13, 4);
  pruefe(`riesig (200 m × 200 m, 1000 Objekte), eingepasst wie am iPhone 13 (${z(sk.r.ansicht.s, 2)} px/m): Skizze höchstens 800 ms`, sk.ms <= 800, `${z(sk.ms, 0)} ms${langsamer(sk)}`);
  pruefe("… Sauber höchstens 600 ms", sa.ms <= 600, `${z(sa.ms, 0)} ms${langsamer(sa)}`);
  pruefe("… SVG höchstens 1,5 MB", sk.r.svg.length <= 1.5 * 1024 * 1024 && sa.r.svg.length <= 1.5 * 1024 * 1024, `Skizze ${z(sk.r.svg.length / 1024, 0)} KB, Sauber ${z(sa.r.svg.length / 1024, 0)} KB`);
  // Prüfung D: Zwei- bis vierfach gezoomt ist fast noch der ganze riesige
  // Garten im Bild – das SVG wuchs dort auf bis 1,75 MB. Jetzt zeichnet der
  // Stift die Kronen sparsamer, solange sehr viele Objekte im Bild stehen
  // („dicht“). Geprüft: iPhone 13 (wie oben), 1- bis 8-fach gezoomt um die
  // Mitte, beide Stile.
  const r13 = rahmenVon(l13), cx13 = (r13.x1 + r13.x2) / 2, cy13 = (r13.y1 + r13.y2) / 2;
  const fitR = pb.eingepassteAnsicht(riesig, l13);
  const groesste = {};
  for (const stil of pb.STILE) {
    groesste[stil] = { kb: 0 };
    for (const f of [1, 1.5, 2, 2.25, 2.5, 3, 3.5, 4, 4.5, 5, 6, 8]) {
      const r = zeichne(structuredClone(riesig), stil, l13, { ansicht: { s: fitR.s * f, ox: cx13 - (cx13 - fitR.ox) * f, oy: cy13 - (cy13 - fitR.oy) * f } });
      if (r.svg.length / 1024 > groesste[stil].kb) groesste[stil] = { kb: r.svg.length / 1024, f, dicht: r.dicht, n: r.objekte.length };
    }
  }
  pruefe("riesig am iPhone 13, 1- bis 8-fach gezoomt: SVG höchstens 1,5 MB – auch, solange fast der ganze Garten im Bild ist", pb.STILE.every((st) => groesste[st].kb <= 1.5 * 1024), pb.STILE.map((st) => `${st} höchstens ${z(groesste[st].kb, 0)} KB (${groesste[st].f}-fach, ${groesste[st].n} Objekte, dicht ${groesste[st].dicht})`).join("; "));
  // Funde der Prüfung nach D7: Auch der große Garten (300 Objekte, nie
  // „dicht“) blieb gezoomt nicht unter 1,5 MB – mit der breiten Kulisse
  // wuchs sein SVG auf bis 1,74 MB (4,5-fach). Geprüft: iPhone 13, 1- bis
  // 8-fach gezoomt um die Mitte, in der Skizze auch um zwei Punkte am Rand
  // des Gartens (dort bringt die Kulisse auf einer Seite nichts dazu).
  {
    const gross = pd.planAusGarten(GROSS["groß (300 Objekte)"]), fitG = pb.eingepassteAnsicht(gross, l13);
    const rg = gross.rahmen, breiteG = rg.x2 - rg.x1, tiefeG = rg.y2 - rg.y1;
    const groessteG = {};
    for (const stil of pb.STILE) {
      groessteG[stil] = { kb: 0 };
      const mitten = stil === "skizze" ? [[0.5, 0.5], [0.2, 0.5], [0.2, 0.8]] : [[0.5, 0.5]];
      for (const [ax, ay] of mitten) {
        for (const f of [1, 1.5, 2, 2.25, 2.5, 3, 3.5, 4, 4.5, 5, 6, 8]) {
          const r = zeichne(gross, stil, l13, { ansicht: ansichtUm(l13, fitG.s * f, [rg.x1 + breiteG * ax, rg.y1 + tiefeG * ay]) });
          if (r.svg.length / 1024 > groessteG[stil].kb) groessteG[stil] = { kb: r.svg.length / 1024, f, bei: `${ax}/${ay}`, n: r.objekte.length, kulisse: r.kulisse };
        }
      }
    }
    pruefe("groß (300 Objekte) am iPhone 13, 1- bis 8-fach gezoomt: SVG höchstens 1,5 MB – die Kulisse bleibt schmal, wo sie viele Objekte dazubrächte", pb.STILE.every((st) => groessteG[st].kb <= 1.5 * 1024), pb.STILE.map((st) => `${st} höchstens ${z(groessteG[st].kb, 0)} KB (${groessteG[st].f}-fach um ${groessteG[st].bei}, ${groessteG[st].n} Objekte, Kulisse ${groessteG[st].kulisse} px)`).join("; "));
  }
  const locker = zeichne(neuerPlan("Probeweg 5 (Beispielgarten)"), "skizze", LAGEN["iPhone 13"]);
  pruefe("… „dicht“ gilt nur bei sehr vielen Objekten: der Beispielgarten nie, der riesige eingepasst schon", !locker.dicht && sk.r.dicht === true);
  // Verschieben im gleichen Maßstab (Nachzeichnen während des Ziehens):
  // die Gruppen kommen aus dem Zwischenspeicher, die Etiketten wandern mit
  const plan = pd.planAusGarten(GROSS["groß (300 Objekte)"]), fit = pb.eingepassteAnsicht(plan, l13);
  const a = { s: fit.s * 3, ox: fit.ox * 3 - l13.breite, oy: fit.oy * 3 - l13.hoehe };
  // Vier Runden, jede mit einer frischen Kopie der Plan-Daten; vom ersten
  // Zeichnen und von jedem Schritt zählt der schnellste (Rechenzeit des
  // Prozessors, siehe rechenzeit.mjs).
  let erstes = Infinity;
  const schritte = Array(8).fill(Infinity);
  for (let runde = 0; runde < 4; runde++) {
    const kopie = structuredClone(plan);
    let t = cpuMs();
    let vorige = zeichne(kopie, "skizze", l13, { ansicht: a });
    erstes = Math.min(erstes, cpuMs() - t);
    for (let i = 1; i <= 8; i++) {
      t = cpuMs();
      vorige = zeichne(kopie, "skizze", l13, { ansicht: { ...a, ox: a.ox + i * 37, oy: a.oy - i * 11 }, etikettenBehalten: vorige });
      schritte[i - 1] = Math.min(schritte[i - 1], cpuMs() - t);
    }
  }
  pruefe("großer Garten 3-fach gezoomt: Nachzeichnen beim Ziehen (8 Schritte) deutlich schneller als das erste Zeichnen", median(schritte) < erstes / 2, `erstes ${z(erstes, 0)} ms, beim Ziehen Median ${z(median(schritte), 0)} ms (langsamstes ${z(Math.max(...schritte), 0)} ms)`);
}

// =========================================================================
abschnitt("Z12 Datenfarben: Farbe oder Kennung verschieden");
// =========================================================================
// Rechnung wie bauplan/werkzeuge/p11-farben.mjs: Farbabstand CIEDE2000
// (Sharma u. a. 2005, mit Selbstprobe) und Farbsehschwäche nach Machado,
// Oliveira und Fernandes (2009, volle Stärke, auf lineares sRGB).
{
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const zuLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const ausLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  const klemme = (v) => Math.min(1, Math.max(0, v));
  const mische = (vorne, hinten, a) => { const v = hex(vorne), h = hex(hinten); return v.map((x, i) => a * x + (1 - a) * h[i]); };
  const MACHADO = {
    normal: null,
    protanopie: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deuteranopie: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
    tritanopie: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
  };
  const sicht = (rgb, art) => { const m = MACHADO[art]; if (!m) return rgb; const l = rgb.map(zuLinear); return m.map((zeile) => ausLinear(klemme(zeile[0] * l[0] + zeile[1] * l[1] + zeile[2] * l[2]))); };
  function lab(rgb) {
    const [r, g, b] = rgb.map(zuLinear);
    const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047, y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b, zz = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
    const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(zz))];
  }
  function de2000([L1, a1, b1], [L2, a2, b2]) {
    const rad = Math.PI / 180, C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
    const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7))), a1p = (1 + G) * a1, a2p = (1 + G) * a2;
    const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
    const h = (b, a) => { if (a === 0 && b === 0) return 0; const w = Math.atan2(b, a) / rad; return w < 0 ? w + 360 : w; };
    const h1p = h(b1, a1p), h2p = h(b2, a2p), dLp = L2 - L1, dCp = C2p - C1p;
    let dhp = 0;
    if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
    const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad), Lpm = (L1 + L2) / 2, Cpm = (C1p + C2p) / 2;
    let hpm = h1p + h2p;
    if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) <= 180) hpm = (h1p + h2p) / 2; else hpm = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2; }
    const T = 1 - 0.17 * Math.cos((hpm - 30) * rad) + 0.24 * Math.cos(2 * hpm * rad) + 0.32 * Math.cos((3 * hpm + 6) * rad) - 0.2 * Math.cos((4 * hpm - 63) * rad);
    const dTheta = 30 * Math.exp(-(((hpm - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
    const Sl = 1 + (0.015 * (Lpm - 50) ** 2) / Math.sqrt(20 + (Lpm - 50) ** 2), Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T, Rt = -Math.sin(2 * dTheta * rad) * Rc;
    return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
  }
  const PROBE = [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0], [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644], [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373]];
  pruefe("Selbstprobe: ΔE00 stimmt mit den Prüfwerten von Sharma u. a. (2005) überein", PROBE.every(([p, q, soll]) => Math.abs(de2000(p, q) - soll) < 1e-4));

  // Je Typ (und „noch offen“): Grundton und die Fläche, wie sie in „Sauber“
  // auf dem Papier erscheint – mit der Deckkraft, mit der das Planblatt sie
  // zeichnet.
  const papier = pd.STANDARD.papier.sauber;
  const eintraege = [...Object.entries(pb.PLAN_TYPEN), ["offen", { ...pb.OFFEN, sauberFarbe: pb.OFFEN.sauberFuellung }]];
  const farben = eintraege.map(([typ, t]) => ({ typ, kennung: t.kennung, grundton: hex(t.hell), sauber: mische(t.sauberFarbe || t.hell, papier, t.sauberDeckkraft) }));
  const naheGleich = [], nahe = [];
  let kleinste = { d: Infinity };
  for (let i = 0; i < farben.length; i++) {
    for (let j = i + 1; j < farben.length; j++) {
      const p = farben[i], q = farben[j];
      let dMin = Infinity, wo = "";
      for (const fassung of ["grundton", "sauber"]) for (const art of Object.keys(MACHADO)) {
        const d = de2000(lab(sicht(p[fassung], art)), lab(sicht(q[fassung], art)));
        if (d < dMin) [dMin, wo] = [d, `${fassung === "sauber" ? "Sauber auf Papier" : "Grundton"}, ${art}`];
      }
      if (dMin < 10) { nahe.push(`${p.typ}/${q.typ} ${z(dMin)}`); if (p.kennung === q.kennung) naheGleich.push(`${p.typ}/${q.typ} (${wo} ${z(dMin)})`); }
      if (dMin < kleinste.d) kleinste = { d: dMin, paar: `${p.typ}/${q.typ}`, wo };
    }
  }
  pruefe(`je zwei Typen und „noch offen“ (${farben.length}): ΔE00 ≥ 10 in allen 8 Sichten oder verschiedene Kennung`, naheGleich.length === 0, naheGleich.join(" | "));
  console.log(`       (${nahe.length} Paare liegen in irgendeiner Sicht unter 10 und unterscheiden sich in der Kennung; am engsten ${kleinste.paar} ${z(kleinste.d)} – ${kleinste.wo})`);
  pruefe("jeder Typ hat eine Kennung, alle verschieden", farben.every((f) => typeof f.kennung === "string" && f.kennung.length > 5) && new Set(farben.map((f) => f.kennung)).size === farben.length);
  // Gegenprobe: Mit dem Symbol des Carports für die Überdachung (wie im
  // Entwurf) erkennt die Prüfung das Paar.
  const cu = ["grundton", "sauber"].flatMap((f) => Object.keys(MACHADO).map((art) => de2000(lab(sicht(farben.find((x) => x.typ === "carport")[f], art)), lab(sicht(farben.find((x) => x.typ === "ueberdachung")[f], art)))));
  pruefe("Gegenprobe: Carport und Überdachung liegen in einer Sicht unter ΔE00 10 – mit gleicher Kennung (wie im Entwurf) fiele die Prüfung durch", Math.min(...cu) < 10, `kleinster Abstand ${z(Math.min(...cu))}`);

  // Die Kennung ist wirklich gezeichnet – in beiden Stilen und im
  // Legenden-Symbol: Jedes Merkmal steht als Gruppe <g class="pb-m-…">.
  const plan = pd.planAusGarten(musterGarten);
  const lage = { breite: 700, hoehe: 520, frei: { links: 0, rechts: 0, oben: 0, unten: 0 } };
  const fehlt = [];
  for (const stil of pb.STILE) {
    const r = zeichne(plan, stil, lage, { ansicht: { s: 14, ox: 350, oy: 260 } });
    for (const [typ, t] of Object.entries(pb.PLAN_TYPEN)) {
      const g = gruppeText(r.svg, typ) || "";
      const leg = pb.legendenSymbol({ typ, art: plan.objekte.find((o) => o.typ === typ).art }, stil);
      for (const m of t.merkmale) {
        if (!g.includes(`class="pb-m-${m}"`)) fehlt.push(`${typ}/${m} (${stil}, Plan)`);
        if (!leg.includes(`class="pb-m-${m}"`)) fehlt.push(`${typ}/${m} (${stil}, Legende)`);
      }
    }
    const offen = gruppeText(r.svg, "offen") || "", legOffen = pb.legendenSymbol({ typ: "offen", art: "flaeche" }, stil);
    for (const m of pb.OFFEN.merkmale) if (!offen.includes(`class="pb-m-${m}"`) || !legOffen.includes(`class="pb-m-${m}"`)) fehlt.push(`offen/${m} (${stil})`);
  }
  pruefe(`die Merkmale jeder Kennung sind gezeichnet – je Typ im Plan (14 px/m) und im Legenden-Symbol, beide Stile (${Object.values(pb.PLAN_TYPEN).reduce((s, t) => s + t.merkmale.length, 0)} Merkmale)`, fehlt.length === 0, fehlt.join(", "));
  const ue = [], ca = [];
  for (const stil of pb.STILE) {
    const r = zeichne(plan, stil, lage, { ansicht: { s: 14, ox: 350, oy: 260 } });
    for (const [typ, ziel] of [["ueberdachung", ue], ["carport", ca]]) {
      ziel.push(gruppeText(r.svg, typ), pb.legendenSymbol({ typ, art: "flaeche" }, stil));
    }
  }
  pruefe("eigenes Symbol der Überdachung: gestrichelter Rand und Schraffur in einer Richtung, ohne Kreuz und Pfosten (Plan und Legende, beide Stile)", ue.every((g) => /stroke-dasharray/.test(g) && g.includes("pb-m-schraffur-einfach") && !g.includes("pb-m-kreuz") && !g.includes("pb-m-pfosten") && !g.includes("<circle")));
  pruefe("… der Carport behält Kreuz und Pfosten", ca.every((g) => g.includes("pb-m-kreuz") && g.includes("pb-m-pfosten") && (g.match(/<circle/g) || []).length >= 4));

  // --- Prüfung D: Die Kennung auch dort, wo man den Plan wirklich sieht ----
  // Bisher nur bei 14 px/m geprüft. Am Handy eingepasst sind es etwa 9 px/m
  // (dort fehlten der Terrasse die Fugen – in der Legende standen sie),
  // bei großen Grundstücken 2 px/m. Dazu Gartenhaus und Gewächshaus, die kein
  // Rechteck sind (L-Form, Trapez – bisher bei jedem Maßstab ohne Merkmal;
  // das Gartenhaus war dann „mittel“ #a28f8b gefüllt, eine Farbe, die diese
  // Prüfung nicht kannte). Geprüft: Je zwei Einträge, deren Farben sich in
  // einer der 8 Sichten weniger als ΔE00 10 unterscheiden, haben
  // verschiedene GEZEICHNETE Merkmale.
  const eckig = roh("g-eckig", "Winkelweg 9", B.R(0, 0, 34, 12), [
    { id: "gartenhaus-l", typ: "gartenhaus", art: "flaeche", coords: M.ring([[2, 2], [8, 2], [8, 5], [5, 5], [5, 9], [2, 9]]) },
    { id: "gewaechshaus-l", typ: "gewaechshaus", art: "flaeche", coords: M.ring([[12, 2], [18, 2], [18, 5], [15, 5], [15, 9], [12, 9]]) },
    { id: "gartenhaus-trapez", typ: "gartenhaus", art: "flaeche", coords: M.ring([[22, 2], [30, 2], [28, 8], [24, 8]]) },
  ]);
  const merkmaleIn = (svg, id) => [...new Set([...(gruppeText(svg, id) || "").matchAll(/class="pb-m-([a-z-]+)"/g)].map((m) => m[1]))].sort().join("+");
  const mittel = { typ: "gartenhaus (Farbe mittel)", kennung: pb.PLAN_TYPEN.gartenhaus.kennung, grundton: hex(pb.PLAN_TYPEN.gartenhaus.mittel), sauber: mische(pb.PLAN_TYPEN.gartenhaus.mittel, papier, pb.PLAN_TYPEN.gartenhaus.sauberDeckkraft) };
  const nachTyp = (typ) => farben.find((f) => f.typ === typ);
  const eintraegeD = [...farben, mittel, { ...nachTyp("gartenhaus"), typ: "gartenhaus (L-Form)" }, { ...nachTyp("gartenhaus"), typ: "gartenhaus (Trapez)" }, { ...nachTyp("gewaechshaus"), typ: "gewaechshaus (L-Form)" }];
  const dMinVon = (p, q) => Math.min(...["grundton", "sauber"].flatMap((fa) => Object.keys(MACHADO).map((art) => de2000(lab(sicht(p[fa], art)), lab(sicht(q[fa], art))))));
  const grundtyp = (typ) => typ.split(" ")[0];
  const lageD = { breite: 1000, hoehe: 700, frei: { links: 0, rechts: 0, oben: 0, unten: 0 } };
  const unterZ13 = new Set(["weg", "rasen"]); // unter 3 px/m ohne Splitt und Halme (Bauplan Z13)
  for (const sp of [9, 2]) {
    const fehlen = [], gleich = [];
    for (const stil of pb.STILE) {
      const rm = zeichne(pd.planAusGarten(musterGarten), stil, lageD, { ansicht: { s: sp, ox: 500 - 20 * sp, oy: 350 + 15 * sp } });
      const re = zeichne(pd.planAusGarten(eckig), stil, lageD, { ansicht: { s: sp, ox: 500 - 17 * sp, oy: 350 + 6 * sp } });
      const gez = Object.fromEntries(Object.keys(pb.PLAN_TYPEN).map((typ) => [typ, merkmaleIn(rm.svg, typ)]));
      gez.offen = merkmaleIn(rm.svg, "offen");
      gez["gartenhaus (Farbe mittel)"] = gez.gartenhaus;
      gez["gartenhaus (L-Form)"] = merkmaleIn(re.svg, "gartenhaus-l");
      gez["gartenhaus (Trapez)"] = merkmaleIn(re.svg, "gartenhaus-trapez");
      gez["gewaechshaus (L-Form)"] = merkmaleIn(re.svg, "gewaechshaus-l");
      // gezeichnet? bei 9 px/m jedes Merkmal, bei 2 px/m mindestens eins
      for (const [typ, t] of Object.entries(pb.PLAN_TYPEN)) {
        const da = gez[typ].split("+").filter(Boolean);
        if (sp >= 9 ? !t.merkmale.every((m) => da.includes(m)) : !da.length && !unterZ13.has(typ)) fehlen.push(`${typ} (${stil}): ${gez[typ] || "nichts"}`);
      }
      for (const typ of ["gartenhaus (L-Form)", "gartenhaus (Trapez)"]) if (gez[typ] !== "satteldach") fehlen.push(`${typ} (${stil}): ${gez[typ] || "nichts"}`);
      if (gez["gewaechshaus (L-Form)"] !== "sprossen") fehlen.push(`gewaechshaus (L-Form) (${stil}): ${gez["gewaechshaus (L-Form)"] || "nichts"}`);
      if (!gez.terrasse.includes("platten")) fehlen.push(`terrasse (${stil}): keine Fugen`);
      for (let i = 0; i < eintraegeD.length; i++) {
        for (let j = i + 1; j < eintraegeD.length; j++) {
          const p = eintraegeD[i], q = eintraegeD[j];
          if (grundtyp(p.typ) === grundtyp(q.typ)) continue; // derselbe Typ
          if (sp < 3 && unterZ13.has(p.typ) && unterZ13.has(q.typ)) continue; // Bauplan Z13 (siehe d-behebung.md)
          const d = dMinVon(p, q);
          if (d < 10 && gez[p.typ] === gez[q.typ]) gleich.push(`${p.typ}/${q.typ} (${stil}, ΔE00 ${z(d)}): beide ${gez[p.typ] || "ohne Merkmal"}`);
        }
      }
    }
    pruefe(`bei ${sp} px/m ${sp >= 9 ? "(am Handy eingepasst): jedes Merkmal jedes Typs gezeichnet" : "(großes Grundstück): jeder Typ mit mindestens einem Merkmal (außer Weg und Rasen: Bauplan Z13)"}; Terrasse mit Fugen; Gartenhaus in L-Form und als Trapez mit Satteldach, Gewächshaus in L-Form mit Sprossen – beide Stile`, fehlen.length === 0, fehlen.join(" | "));
    pruefe(`… je zwei Einträge mit ähnlicher Farbe (ΔE00 < 10 in einer Sicht, auch „mittel“ des Gartenhauses und die eckigen Formen) haben bei ${sp} px/m verschiedene gezeichnete Merkmale`, gleich.length === 0, gleich.join(" | "));
  }
}

// =========================================================================
abschnitt("Z13 vereinfacht unter 3 px/m");
// =========================================================================
{
  const riesig = pd.planAusGarten(RIESIG);
  const KLEIN = ["pb-m-tupfen", "pb-m-blueten", "pb-m-halme", "pb-m-splitt"];
  for (const stil of pb.STILE) {
    const r = zeichne(riesig, stil, LAGEN["iPhone 13"]);
    const gefunden = KLEIN.filter((k) => r.svg.includes(k));
    pruefe(`riesig eingepasst (${z(r.ansicht.s, 2)} px/m, unter ${pd.STANDARD.vereinfachtUnterPxJeM}), ${stil}: keine Streupunkte, Blüten, Halme und Splitt-Körner im SVG`, r.vereinfacht && r.ansicht.s < pd.STANDARD.vereinfachtUnterPxJeM && gefunden.length === 0, gefunden.join(","));
  }
  const plan = neuerPlan("Probeweg 5 (Beispielgarten)");
  for (const stil of pb.STILE) {
    const r = zeichne(plan, stil, { breite: 700, hoehe: 900, frei: { links: 0, rechts: 0, oben: 0, unten: 0 } }, { ansicht: { s: 14, ox: 350, oy: 450 } });
    const fehlt = KLEIN.filter((k) => !r.svg.includes(k));
    pruefe(`Beispielgarten bei 14 px/m, ${stil}: alles da (Tupfen, Blüten, Halme, Splitt)`, !r.vereinfacht && fehlt.length === 0, fehlt.join(","));
  }
  // Die Vorprüfung der Etiketten-Plätze ändert nichts daran, welche
  // Etiketten wo gesetzt werden: Jede Zeichnung aus Z4 (alle
  // Beispielgärten in allen Lagen, dreifach gezoomt, die großen Gärten)
  // wird noch einmal ohne Vorprüfung gezeichnet (frische Kopie, ohne
  // Zwischenspeicher) – dazu der riesige Garten.
  const unterschiede = [];
  let verglichen = 0;
  const vergleiche = (name, mit, plan, stil, l) => {
    const ohne = zeichne(structuredClone(plan), stil, l, { ansicht: mit.ansicht, vorpruefung: false });
    verglichen++;
    if (!gleich(mit.etiketten, ohne.etiketten) || mit.svg !== ohne.svg) unterschiede.push(`${name}/${stil}`);
  };
  for (const { name, lname, l, stil, plan, r } of ZEICHNUNGEN) vergleiche(`${name}/${lname}`, r, plan, stil, l);
  const riesigMit = zeichne(structuredClone(riesig), "skizze", LAGEN["iPhone 13"]);
  vergleiche("riesig", riesigMit, riesig, "skizze", LAGEN["iPhone 13"]);
  pruefe(`die Vorprüfung der Etiketten-Plätze ändert nichts an den gesetzten Etiketten (${verglichen} Vergleiche: alle Beispielgärten, alle Lagen, gezoomt, groß und riesig)`, unterschiede.length === 0 && verglichen > 150, unterschiede.join(", "));
  const t1 = performance.now(); zeichne(structuredClone(riesig), "skizze", LAGEN["iPhone 13"], { vorpruefung: false }); const ohne = performance.now() - t1;
  console.log(`       (riesig, Skizze, iPhone 13: mit Vorprüfung ${z(riesigMit.ms, 0)} ms, ohne ${z(ohne, 0)} ms)`);
}

// =========================================================================
abschnitt("Weitere Fälle");
// =========================================================================
{
  const l = LAGEN["iPhone 13"];
  const plan = neuerPlan("Probeweg 5 (Beispielgarten)");
  const ansicht = pb.eingepassteAnsicht(plan, l);
  const r = rahmenVon(l), u = plan.rahmen, rand = pd.STANDARD.etikettRandPx;
  pruefe(`Einpassen: der Rahmen des Plans liegt mit ${rand} px Rand im freien Bereich, höchstens ${pd.STANDARD.einpassenHoechstensPxJeM} px/m`,
    ansicht.ox + u.x1 * ansicht.s >= r.x1 + rand - 1e-6 && ansicht.ox + u.x2 * ansicht.s <= r.x2 - rand + 1e-6 && ansicht.oy - u.y2 * ansicht.s >= r.y1 + rand - 1e-6 && ansicht.oy - u.y1 * ansicht.s <= r.y2 - rand + 1e-6 && ansicht.s <= pd.STANDARD.einpassenHoechstensPxJeM,
    `${z(ansicht.s, 2)} px/m`);
  const winzig = pd.planAusGarten(roh("g-winzig", "Winzweg 1", B.R(0, 0, 3, 2), []));
  pruefe("ein winziges Grundstück wird nicht riesig gezeigt (höchstens 60 px/m)", pb.eingepassteAnsicht(winzig, l).s === pd.STANDARD.einpassenHoechstensPxJeM);
  const baum = plan.objekte.find((o) => o.typ === "baum"), beet = plan.objekte.find((o) => o.typ === "beet"), hecke = plan.objekte.find((o) => o.typ === "hecke");
  const markierungen = [baum, beet, hecke, pd.offenEintrag(plan)].map((o) => pb.auswahlUmriss(o, ansicht));
  pruefe(`Markierung des angetippten Objekts in der Akzentfarbe (${pd.STANDARD.auswahlFarbe}), gestrichelt – Baum, Beet, Hecke, noch offen`, markierungen.every((m) => m.includes(pd.STANDARD.auswahlFarbe) && wohlgeformt(m) === "" && ohneZahlenfehler(m)) && markierungen.slice(0, 2).every((m) => m.includes('stroke-dasharray="6 4"')) && pb.auswahlUmriss(null, ansicht) === "");
  const [mx, my] = markierungen[0].match(/M([-\d.]+) ([-\d.]+)a/).slice(1).map(Number);
  pruefe("… in Bildpunkten der Planfläche (der Kreis um den Baum liegt um seine Mitte)", Math.abs(mx + baum.radius * ansicht.s + 2 - (ansicht.ox + baum.mitte[0] * ansicht.s)) < 0.11 && Math.abs(my - (ansicht.oy - baum.mitte[1] * ansicht.s)) < 0.11);
  const k = (stil, koernung) => zeichne(neuerPlan("Lindenweg 7"), stil, l, { koernung }).svg;
  const filterSind = (svg) => [svg.includes("-papier\"") && svg.includes('filter="url(#pb-skizze-papier)"'), svg.includes('filter="url(#pb-skizze-stift)"')];
  pruefe("Körnung: „kachel“ (Vorgabe seit D7) = keine Filter, „filter“ = Papier und Buntstift (wie im Prototyp), „leicht“ = nur Papier, „aus“ = keine Filter; „Sauber“ nie", pd.STANDARD.koernung === "kachel" && gleich(filterSind(k("skizze", "kachel")), [false, false]) && !k("skizze", "kachel").includes("<filter") && gleich(filterSind(k("skizze", "filter")), [true, true]) && gleich(filterSind(k("skizze", "leicht")), [true, false]) && gleich(filterSind(k("skizze", "aus")), [false, false]) && !k("sauber", "filter").includes("<filter") && zeichne(neuerPlan("Lindenweg 7"), "skizze", l).koernung === pd.STANDARD.koernung);
  pruefe("Mischmodus „multiply“ nur bei „filter“, „leicht“ und „aus“ – nie bei „kachel“ und nie in „Sauber“; Handschrift Caveat bzw. Schrift Geist", k("skizze", "aus").includes("mix-blend-mode:multiply") && k("skizze", "filter").includes("mix-blend-mode:multiply") && !k("skizze", "kachel").includes("mix-blend-mode") && !k("skizze").includes("mix-blend-mode") && k("skizze").includes("Caveat Variable") && k("sauber").includes("Geist Variable") && !k("sauber").includes("mix-blend-mode") && !k("sauber", "kachel").includes("mix-blend-mode"));
  {
    // „kachel“ sieht auf dem Papier genauso aus wie der Mischmodus: dieselbe
    // Farbebene und dieselben Muster, nur jede Farbe vorab mit dem Papier
    // multipliziert (Weiß wird Papier) – der Rest des Bildes bleibt gleich
    const farbebene = (svg) => { const m = svg.match(/<g class="pb-farbe"[^>]*>(.*)<\/g><\/g><g class="pb-schrift"/s); return m ? m[1] : null; };
    const defs = (svg) => { const m = svg.match(/<defs>(.*?)<\/defs>/s); return m ? m[1] : null; };
    const ohneFarbe = (svg) => svg.replace(/<defs>.*?<\/defs>/s, "").replace(/<g class="pb-farbe".*<\/g><\/g><g class="pb-schrift"/s, "");
    const fehler = [];
    for (const name of ["Probeweg 5 (Beispielgarten)", "Lindenweg 7", "Hofweg 2 (zwei Flurstücke, Rest-Rasen)"]) {
      const a = zeichne(neuerPlan(name), "skizze", l, { koernung: "aus" }).svg, b = zeichne(neuerPlan(name), "skizze", l, { koernung: "kachel" }).svg;
      if (pb.aufsPapier(farbebene(a)) !== farbebene(b)) fehler.push(`${name}: Farbebene`);
      if (pb.aufsPapier(defs(a)) !== defs(b)) fehler.push(`${name}: Muster`);
      if (ohneFarbe(a) !== ohneFarbe(b)) fehler.push(`${name}: Rest des Bildes`);
      if (/fill="#fff"|stop-color="#fff"/i.test(farbebene(b) + defs(b))) fehler.push(`${name}: Weiß übrig`);
      if (!farbebene(b).includes(`fill="${pd.STANDARD.papier.skizze}"`)) fehler.push(`${name}: keine Aussparung in Papierfarbe`);
    }
    pruefe("„kachel“ = Mischmodus vorab gerechnet: Farbebene und Muster genau die von „aus“ mit Farben mal Papier (Weiß wird Papierfarbe), alles andere gleich – Beispielgarten, Lindenweg, Hofweg", fehler.length === 0, fehler.join(" | "));
    pruefe("aufsPapier: Farbe mal Papierfarbe, Kanal für Kanal (#ffffff → Papier, #000000 bleibt, #808080 → halbe Papierfarbe); andere Angaben bleiben", pb.aufsPapier('fill="#ffffff" stroke="#000" stop-color="#808080" fill="none" stroke-width="2"') === `fill="${pd.STANDARD.papier.skizze}" stroke="#000000" stop-color="#7b7870" fill="none" stroke-width="2"`, pb.aufsPapier('fill="#ffffff" stroke="#000" stop-color="#808080" fill="none" stroke-width="2"'));
  }
  {
    // Legende, Steckbrief-Symbol, Nordpfeil und Maßstab: mit „kachel“ ohne
    // Filter und ohne Mischmodus (die Symbole stehen auf weißen Karten –
    // ihre Farben bleiben; Nordpfeil und Maßstab stehen auf dem Papier –
    // ihre Farben stehen aufs Papier gerechnet)
    const symbole = pd.STANDARD.legendeFolge.map((typ) => pb.legendenSymbol({ typ, art: typ === "baum" || typ === "nachbarbaum" ? "kreis" : typ === "hecke" || typ === "zaun" ? "linie" : "flaeche" }, "skizze"));
    const ri = pb.randInfo("skizze", 9.9, { maxPx: 110 }).svg;
    pruefe("Legende, Steckbrief-Symbol, Nordpfeil und Maßstab („kachel“): kein Filter, kein Mischmodus; Nordpfeil und Maßstab in Graphit aufs Papier gerechnet", [...symbole, ri].every((x) => !x.includes("<filter") && !x.includes("filter=") && !x.includes("mix-blend-mode")) && ri.includes(pb.aufsPapier('fill="#3e3b37"')) && !ri.includes('fill="#3e3b37"') && symbole.some((x) => x.includes('#6b7280')));
  }
  const papiere = pb.STILE.map((stil) => pb.papierSvg(stil, 390, 844));
  pruefe("feste Papier-Ebene: gültig, Papierfarbe aus STANDARD; Körnung als Filter nur mit „filter“ oder „leicht“ (mit „kachel“ legt die Planansicht sie als Rasterkachel darüber)", papiere.every((p) => wohlgeformt(p) === "") && papiere[0].includes(pd.STANDARD.papier.skizze) && !papiere[0].includes("<filter") && pb.papierSvg("skizze", 390, 844, { koernung: "filter" }).includes("<feTurbulence") && pb.papierSvg("skizze", 390, 844, { koernung: "leicht" }).includes("<feTurbulence") && papiere[1].includes(pd.STANDARD.papier.sauber) && !papiere[1].includes("<filter") && !pb.papierSvg("skizze", 390, 844, { koernung: "aus" }).includes("<filter"));
  const leer = zeichne(neuerPlan("Probeweg 7 (leer)"), "skizze", l);
  pruefe("leerer Garten: Grundstück und „noch offen“, kein Objekt", leer.objekte.length === 0 && leer.svg.includes('data-id="offen"') && leer.svg.includes('class="pb-grundstueck"') && leer.etiketten.gesetzt.some((e) => e.id === "offen"));
  const fremd = pd.planAusGarten({ ...GAERTEN["Lindenweg 7"], objekte: [...GAERTEN["Lindenweg 7"].objekte, { ...GAERTEN["Lindenweg 7"].objekte.find((o) => o.id === "terrasse"), id: "x", typ: "teich" }] });
  const rf = zeichne(fremd, "sauber", LAGEN["Ansicht 1000 × 700"]);
  pruefe("unbekannter Typ aus einer fremden Datei: schlicht gezeichnet, Etikett unter seinem Namen", (gruppeText(rf.svg, "x") || "").includes("<path") && rf.etiketten.gesetzt.some((e) => e.id === "x" && e.text.startsWith("teich · ")));
  pruefe("ein Plan ohne Umriss ({ fehler: \"kein-umriss\" }) wird nicht gezeichnet – klarer Fehler (die Planansicht zeigt ihre Meldung)", (() => { try { pb.zeichnePlan(pd.planAusGarten(B.alterPlanOhneUmriss()), {}); return false; } catch (e) { return /kein-umriss/.test(e.message); } })());
  pruefe("Häuser der Nachbarn: standardmäßig keine auf dem Blatt", !zeichne(plan, "skizze", l).svg.includes("pb-nachbarhaus"));
  const G = B.ort(451200, 5744700);
  const mitNachbarn = pd.planAusGarten(B.beispielGarten(), { nachbarhaeuser: [G.ringUtm(B.R(-12, 5, -3, 15))] });
  const rn = zeichne(mitNachbarn, "skizze", l);
  pruefe("… mitgegeben (Option „nachbarhaeuser“ von plandaten.js) zeichnet der Baustein sie blass, unter allem anderen, ohne Etikett", rn.svg.includes('class="pb-nachbarhaus"') && rn.svg.indexOf("pb-nachbarhaus") < rn.svg.indexOf('data-id="offen"') && !rn.etiketten.gesetzt.some((e) => e.id.startsWith("nachbarhaus")));
  pruefe("ohne Angaben: Stil Skizze, eingepasst in die Fläche", (() => { const x = pb.zeichnePlan(neuerPlan("Lindenweg 7"), { breite: 390, hoehe: 844 }); return x.stil === "skizze" && gleich(x.ansicht, pb.eingepassteAnsicht(neuerPlan("Lindenweg 7"), { breite: 390, hoehe: 844 })); })());
  pruefe("gespeichert wird nichts (localStorage nie beschrieben)", speicher.schreiben === 0);
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
