// =========================================================================
// Grünriss – Vorschau der Planansicht fürs iPhone (Schritt 3, Stufe D7)
// -------------------------------------------------------------------------
// Das Skript der Vorschau-Seite. Es ist aus der Testseite
// tests/planansicht-seite.html abgeleitet. Das Werkzeug
// vorschau-erzeugen.mjs bündelt es mit den echten Bausteinen der
// Planansicht (planansicht.js samt CSS, planblatt.js, plandaten.js,
// beschriftung.js, schriftmasse.js und was sie aus messen.js, bilanz.js und
// typen.js brauchen), mit rough.js, den Schriften Caveat und Geist und den
// erfundenen Gärten aus tests/daten/plan-beispiele.mjs zu EINER Datei:
// vorschau.html. Sie lädt nichts nach und fragt keinen Server.
//
// Anders als die Testseite:
//   - Der Baustein ist gleich dabei (kein import(), keine Prüfung, ob
//     rough.js und Caveat installiert sind – das prüft das Werkzeug beim
//     Erzeugen).
//   - Nur die Gärten, die zur Prüfliste „So testest du“ passen.
//   - „Gemessen auf diesem Gerät“: wie lange Öffnen und Neuzeichnen auf
//     dem Gerät dauern, auf dem die Seite gerade läuft. Die Zahlen stehen
//     nur auf der Seite – nichts wird gespeichert oder gesendet.
//
// Gespeichert wird nichts: kein localStorage, kein sessionStorage. (Die
// Seite läuft später in einem abgeschotteten Rahmen, in dem der Speicher
// des Browsers fehlen kann.)
// =========================================================================

// Gestaltung der App (Design-Tokens, Liste „Meine Gärten“) und ihre Schrift
// Geist – in derselben Reihenfolge wie auf der Testseite: erst style.css,
// dann Geist, dann (mit planansicht.js) Caveat und planansicht.css.
import "../../src/style.css";
import "@fontsource-variable/geist";
// Die Planansicht selbst – genau der Baustein, der später in die App kommt
import { oeffnePlan, planZustand } from "../../src/planansicht.js";
// Die erfundenen Gärten (dieselben wie in den Tests)
import * as B from "../../tests/daten/plan-beispiele.mjs";

// -------------------------------------------------------------------------
// Texte der Meldungen (wörtlich wie im Bauplan 5.5)
// -------------------------------------------------------------------------
const TEXT = {
  keinUmriss: "Für diesen Garten fehlt noch der Umriss des Grundstücks – einmal „Weiter planen“, dann geht es.",
  zeichnen: "Der Plan lässt sich gerade nicht zeichnen.",
  editor: "In der App öffnet sich hier der Editor („Weiter planen“). In dieser Vorschau gibt es nur „Plan ansehen“.",
  pruefen: "In der App öffnet sich hier die Prüf-Karte für die Vorschläge (Schritt 2).",
};

// -------------------------------------------------------------------------
// Die Gärten der Liste – alle erfunden. Erzeugt werden sie erst bei Bedarf
// (der riesige Garten braucht ein Weilchen); kurz nach dem Laden bereitet
// die Seite sie nacheinander im Hintergrund vor (siehe bereiteVor), damit
// ein Tipp auf „Plan ansehen“ wie in der App gleich das Blatt öffnet.
// -------------------------------------------------------------------------
const GAERTEN = [
  {
    key: "beispiel", titel: "Probeweg 5",
    info: "Beispielgarten · 836 m² · 23 Objekte, jede Art einmal",
    erzeuge: () => B.beispielGarten(),
  },
  {
    key: "vorschlaege", titel: "Probeweg 13",
    info: "4 Vorschläge noch nicht geprüft (Punkt 8)",
    erzeuge: () => B.vorschlaegeGarten(),
  },
  {
    key: "emoji", titel: "Probeweg 15",
    info: `wie Probeweg 5, ein Beet heißt „${B.EMOJI_NAME}“`,
    // derselbe Garten wie „Probeweg 5“, nur mit dem Emoji-Namen am
    // Gemüsebeet – und eigenem Namen, damit man beide auseinanderhält
    erzeuge: () => ({ ...B.beispielGarten({ emoji: true }), id: "vorschau-emoji", name: "Probeweg 15" }),
  },
  {
    key: "gross", titel: "Testgarten 95 × 95 m",
    info: "großer Garten · 300 Objekte",
    erzeuge: () => B.grosserGarten(true),
  },
  {
    key: "riesig", titel: "Testgarten 200 × 200 m",
    info: "riesig · 4 ha · 1000 Objekte – darf etwas länger dauern",
    erzeuge: () => B.riesigerGarten(),
  },
  {
    key: "hof", titel: "Hofweg 2",
    info: "großes Grundstück aus zwei Flurstücken, Rasen füllt den Rest",
    erzeuge: () => B.hofGarten(),
  },
  {
    key: "schmal", titel: "Probeweg 11",
    info: "schmal: 6 m × 34 m",
    erzeuge: () => B.schmalerGarten(),
  },
  {
    key: "gebaeude", titel: "Probeweg 9",
    info: "nur Gebäude",
    erzeuge: () => B.nurGebaeudeGarten(),
  },
  {
    key: "leer", titel: "Probeweg 7",
    info: "noch nichts eingezeichnet",
    erzeuge: () => B.leererGarten(),
  },
];

const gaertenCache = new Map();
function gartenFuer(key) {
  if (!gaertenCache.has(key)) {
    const eintrag = GAERTEN.find((g) => g.key === key);
    gaertenCache.set(key, eintrag ? eintrag.erzeuge() : null);
  }
  return gaertenCache.get(key);
}

// Kurz nach dem Laden alle Gärten nacheinander vorbereiten – je einer, dann
// eine kleine Pause, damit die Seite dazwischen bedienbar bleibt.
function bereiteVor(i = 0) {
  if (i >= GAERTEN.length) return;
  setTimeout(() => {
    try {
      gartenFuer(GAERTEN[i].key);
    } catch (fehler) {
      console.warn("Vorschau: Garten nicht erzeugt", GAERTEN[i].key, fehler);
    }
    bereiteVor(i + 1);
  }, 40);
}

// -------------------------------------------------------------------------
// Meldung unter der Prüfliste (wie der Hinweis unter der Suchleiste)
// -------------------------------------------------------------------------
const meldungEl = document.getElementById("seite-meldung");
function zeigeSeitenMeldung(text, fehler = false) {
  meldungEl.textContent = text;
  meldungEl.classList.toggle("is-error", fehler);
  meldungEl.hidden = false;
}
function versteckeSeitenMeldung() {
  meldungEl.hidden = true;
}

// -------------------------------------------------------------------------
// „Plan ansehen“ – so wie später zeigePlanFuer in main.js: oeffnePlan
// aufrufen und eine Meldung zurückgeben (oder null, wenn das Blatt steht).
// -------------------------------------------------------------------------
async function zeigePlanFuer(garten) {
  let ergebnis;
  try {
    ergebnis = await oeffnePlan(garten, {
      quelle: "liste",
      // nur im leeren Garten: der Knopf „Weiter planen“
      beimWeiterPlanen: () => zeigeSeitenMeldung(TEXT.editor),
      // beim Hinweis auf offene Vorschläge: der Knopf „Prüfen“
      beimPruefen: () => zeigeSeitenMeldung(TEXT.pruefen),
    });
  } catch (fehler) {
    console.warn("Vorschau: Öffnen gescheitert", fehler);
    return TEXT.zeichnen;
  }
  if (ergebnis && ergebnis.fehler === "kein-umriss") return TEXT.keinUmriss;
  if (ergebnis && ergebnis.fehler) return TEXT.zeichnen;
  return null;
}

// Wie ein Tipp auf „Plan ansehen“. Rückgabe: Meldung oder null.
async function oeffne(key) {
  const eintrag = GAERTEN.find((g) => g.key === key);
  if (!eintrag) return "Unbekannter Garten: " + key;
  versteckeSeitenMeldung();
  let garten;
  try {
    garten = gartenFuer(key);
  } catch (fehler) {
    console.warn("Vorschau: Garten nicht erzeugt", key, fehler);
    zeigeSeitenMeldung(TEXT.zeichnen, true);
    return TEXT.zeichnen;
  }
  const beginn = performance.now();
  starteMessung(eintrag);
  const meldung = await zeigePlanFuer(garten);
  if (meldung) {
    messung = null;
    zeigeSeitenMeldung(meldung, true);
    return meldung;
  }
  // Gemessen bis zu dem Bild, in dem das Blatt gemalt ist
  const m = messung;
  await zweiBilder();
  if (m && m === messung) m.oeffnenMs = performance.now() - beginn;
  return null;
}

// -------------------------------------------------------------------------
// Die Liste aufbauen (Klassen wie „Meine Gärten“ in der App)
// -------------------------------------------------------------------------
function baueListe() {
  const ul = document.getElementById("liste");
  ul.replaceChildren();
  for (const g of GAERTEN) {
    const li = document.createElement("li");
    li.className = "garten";
    const oeffnen = document.createElement("button");
    oeffnen.type = "button";
    oeffnen.className = "garten__oeffnen";
    const name = document.createElement("div");
    name.className = "garten__name";
    name.textContent = g.titel;
    const info = document.createElement("div");
    info.className = "garten__info";
    info.textContent = g.info;
    oeffnen.append(name, info);
    oeffnen.addEventListener("click", () => zeigeSeitenMeldung(TEXT.editor));
    const aktionen = document.createElement("div");
    aktionen.className = "garten__aktionen";
    const weiter = document.createElement("button");
    weiter.type = "button";
    weiter.className = "garten__aktion garten__aktion--weiter";
    weiter.textContent = "Weiter planen";
    weiter.addEventListener("click", () => zeigeSeitenMeldung(TEXT.editor));
    const plan = document.createElement("button");
    plan.type = "button";
    plan.className = "garten__aktion garten__aktion--plan";
    plan.dataset.garten = g.key;
    plan.textContent = "Plan ansehen";
    plan.addEventListener("click", () => oeffne(g.key));
    aktionen.append(weiter, plan);
    li.append(oeffnen, aktionen);
    ul.append(li);
  }
}

// =========================================================================
// „Gemessen auf diesem Gerät“
// -------------------------------------------------------------------------
// Je Garten, solange sein Blatt offen ist:
//   oeffnenMs  vom Tipp auf „Plan ansehen“ bis zu dem Bild, in dem das
//              Blatt gemalt ist (Punkt 1 der Prüfliste)
//   scharfMs   die längste Zeit vom Loslassen nach einer Geste (oder einem
//              Tipp auf einen Knopf, der neu zeichnet) bis zu dem Bild, in
//              dem der neu gezeichnete Plan gemalt ist (Punkt 2)
//   rechnenMs  das längste Rechnen eben dieser Zeichnungen (laut Baustein,
//              ohne das Malen des Browsers) – höchstens so lang wie scharfMs
//   pauseMs    die längste Pause zwischen zwei Bildern, solange ein Finger
//              (oder die Maus) auf dem Blatt liegt – Ruckeln beim Zoomen
//              und Ziehen (Punkte 2 und 5)
//   tippMs     die längste Zeit vom Abheben des Fingers nach einem Tipp bis
//              zu dem Bild, in dem der Steckbrief gemalt ist (Punkt 3 – nach
//              der Rückmeldung D7: „beim Antippen ein leichter Verzug“)
// „Gemalt“ heißt hier: zwei Bilder später (requestAnimationFrame) – das
// erste Bild rechnet und malt, das zweite beginnt erst danach. Nur beim
// Steckbrief gleich nach dem ersten Bild (nachDemBild): Liegt das Objekt
// unter der Karte, rückt der Plan erst nur per CSS und wird gleich nach
// diesem Bild neu gezeichnet (spaeterZeichnen in planansicht.js) – das
// gehört nicht mehr zur Zeit bis zum Steckbrief. Bis zur Prüfung zählte die
// Messung dieses Neuzeichnen mit und meldete so etwa die doppelte Zeit.
// Die Zahlen stehen nur auf der Seite; nichts wird gespeichert oder
// gesendet.
// =========================================================================
const dialog = document.getElementById("plan");
const messungen = new Map(); // key -> Messung (die letzte je Garten)
let messung = null; // die Messung des offenen Blatts
const zeiger = new Set(); // Finger (oder Maus), die gerade auf dem Blatt liegen
let bildUhr = 0;
let letztesBild = 0;

const zweiBilder = () => new Promise((weiter) => requestAnimationFrame(() => requestAnimationFrame(() => weiter())));
// Gleich nachdem das nächste Bild gemalt ist: requestAnimationFrame kommt
// vor dem Malen, ein setTimeout darin gleich danach.
const nachDemBild = () => new Promise((weiter) => requestAnimationFrame(() => setTimeout(weiter, 0)));
const gezeichnet = () => Number(dialog.dataset.gezeichnet || 0);

function starteMessung(eintrag) {
  messung = { key: eintrag.key, titel: eintrag.titel, oeffnenMs: null, scharfMs: null, rechnenMs: null, pauseMs: null, tippMs: null, gesten: 0 };
  zeiger.clear();
}

// Solange ein Finger aufliegt: jedes Bild zählen, die längste Pause merken
function starteBildUhr() {
  cancelAnimationFrame(bildUhr);
  letztesBild = 0;
  const schritt = (zeit) => {
    if (letztesBild && messung) messung.pauseMs = Math.max(messung.pauseMs || 0, zeit - letztesBild);
    letztesBild = zeit;
    bildUhr = requestAnimationFrame(schritt);
  };
  bildUhr = requestAnimationFrame(schritt);
}
function stoppeBildUhr() {
  cancelAnimationFrame(bildUhr);
  bildUhr = 0;
}

// Die Ereignisse werden auf dem Weg zum Blatt mitgelesen (Phase „capture“,
// passiv) – die Planansicht selbst bekommt sie unverändert.
dialog.addEventListener("pointerdown", (ev) => {
  if (!messung) return;
  zeiger.add(ev.pointerId);
  if (zeiger.size === 1) {
    messung.gesten++;
    starteBildUhr();
  }
}, { capture: true, passive: true });

function zeigerWeg(ev) {
  if (!zeiger.delete(ev.pointerId) || zeiger.size > 0 || !messung) return;
  stoppeBildUhr();
  // Die Planansicht zeichnet beim Loslassen gleich neu (im selben
  // Ereignis, gleich nach diesem Mitlesen). Hat sie das getan, zählt die
  // Zeit bis zu dem Bild, in dem der neue Plan gemalt ist.
  const m = messung, vorher = gezeichnet(), um = performance.now();
  // War es ein Tipp, der einen Steckbrief geöffnet hat? (Vorher: welches
  // Objekt gewählt war – die Planansicht wertet den Tipp erst gleich danach
  // aus.)
  let wahlVorher = null;
  try {
    const z = planZustand();
    wahlVorher = z ? z.wahl : null;
  } catch {
    // nur eine Messung – egal
  }
  // Der Steckbrief: gleich nach dem Bild, in dem er gemalt ist. Diese
  // Messung meldet sich hier an, vor der Planansicht (Phase „capture“) – ihr
  // setTimeout kommt darum vor dem Neuzeichnen, das die Planansicht nach
  // diesem Bild nachholt, wenn der Plan neben die Karte rückt.
  let aufgeschoben = false;
  nachDemBild().then(() => {
    if (m !== messung) return;
    try {
      const z = planZustand();
      if (z && z.steckbrief && z.wahl !== wahlVorher) m.tippMs = Math.max(m.tippMs || 0, performance.now() - um);
      // Steht dieses Neuzeichnen noch aus? Dann war der Plan nie unscharf
      // (nur per CSS gerückt) – es zählt nicht als „nach dem Loslassen
      // scharf“.
      aufgeschoben = !!(z && z.spaeter);
    } catch {
      // nur eine Messung – egal
    }
  });
  zweiBilder().then(() => {
    if (m !== messung || aufgeschoben || gezeichnet() <= vorher) return;
    m.scharfMs = Math.max(m.scharfMs || 0, performance.now() - um);
    // … und wie lange davon das Rechnen der (letzten) Zeichnung dauerte
    try {
      const z = planZustand();
      if (z && typeof z.letzteMs === "number") m.rechnenMs = Math.max(m.rechnenMs || 0, z.letzteMs);
    } catch {
      // nur eine Messung – egal
    }
  });
}
dialog.addEventListener("pointerup", zeigerWeg, { capture: true, passive: true });
dialog.addEventListener("pointercancel", zeigerWeg, { capture: true, passive: true });

// Geht das Blatt zu (über welchen Weg auch immer): die Messung abschließen
// und anzeigen.
new MutationObserver(() => {
  if (messung && !dialog.hasAttribute("open")) {
    stoppeBildUhr();
    messungen.set(messung.key, messung);
    messung = null;
    zeigeMesswerte();
  }
}).observe(dialog, { attributes: true, attributeFilter: ["open"] });

// Zahlen wie im Editor: deutsch, Sekunden mit zwei Nachkommastellen
const sekunden = (ms) => (ms / 1000).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " s";

function geraeteZeile() {
  const ios = /OS (\d+)_(\d+)/.exec(navigator.userAgent || "");
  const teile = [
    /iPhone/.test(navigator.userAgent || "") ? "iPhone" : /iPad/.test(navigator.userAgent || "") ? "iPad" : null,
    ios ? `iOS ${ios[1]}.${ios[2]}` : null,
    `Fenster ${window.innerWidth} × ${window.innerHeight}`,
    `Pixeldichte ${window.devicePixelRatio || 1}`,
  ];
  return teile.filter(Boolean).join(" · ");
}

function zeigeMesswerte() {
  const box = document.getElementById("messwerte");
  const liste = document.getElementById("messwerte-liste");
  document.getElementById("messwerte-geraet").textContent = geraeteZeile();
  liste.replaceChildren();
  for (const g of GAERTEN) {
    const m = messungen.get(g.key);
    if (!m) continue;
    const teile = [];
    if (m.oeffnenMs !== null) teile.push("geöffnet in " + sekunden(m.oeffnenMs));
    if (m.scharfMs !== null) teile.push("nach dem Loslassen scharf in höchstens " + sekunden(m.scharfMs) + (m.rechnenMs !== null ? ` (davon Rechnen ${sekunden(m.rechnenMs)})` : ""));
    if (m.pauseMs !== null) teile.push("längste Pause während einer Geste " + sekunden(m.pauseMs));
    if (m.tippMs !== null) teile.push("Steckbrief nach dem Antippen in höchstens " + sekunden(m.tippMs));
    const li = document.createElement("li");
    const b = document.createElement("b");
    b.textContent = m.titel + ": ";
    li.append(b, teile.length ? teile.join(" · ") : "noch nichts gemessen");
    liste.append(li);
  }
  box.hidden = liste.children.length === 0;
}

// -------------------------------------------------------------------------
// Für die eigene Prüfung der Vorschau (Playwright) – liest nur:
//   gaerten        die Schlüssel der Gärten
//   oeffne(key)    wie ein Tipp auf „Plan ansehen“ (Meldung oder null)
//   zustand()      was das Blatt gerade zeigt (planZustand des Bausteins)
//   messwerte()    die Messungen von „Gemessen auf diesem Gerät“
// -------------------------------------------------------------------------
window.vorschau = {
  gaerten: GAERTEN.map((g) => g.key),
  oeffne,
  zustand: () => planZustand(),
  messwerte: () => [...messungen.values()].map((m) => ({ ...m })),
};

// -------------------------------------------------------------------------
// Verweise auf eine aufklappbare Karte („Bilder unten“ → #farben,
// „Lizenzen“ → #lizenzen) klappen sie auch auf – beim Tipp und wenn die
// Seite gleich mit so einem Anker geöffnet wird.
// -------------------------------------------------------------------------
function klappeAuf(id) {
  const ziel = id ? document.getElementById(id) : null;
  if (ziel && ziel.tagName === "DETAILS") ziel.open = true;
}
document.addEventListener("click", (ev) => {
  const a = ev.target.closest && ev.target.closest('a[href^="#"]');
  if (a) klappeAuf(a.getAttribute("href").slice(1));
});
try {
  klappeAuf(decodeURIComponent(location.hash.slice(1)));
} catch {
  // ein seltsamer Anker – egal
}

// -------------------------------------------------------------------------
// Punkt 9 der Prüfliste (Zurück wischen): Als Vorschau im Chat läuft die
// Seite in einem abgeschotteten Rahmen – dort lässt sich die
// Zurück-Wischgeste nicht prüfen. Dann steht das bei Punkt 9 dabei; auf
// der Live-Adresse (eigenes Fenster) bleibt der Satz weg.
// -------------------------------------------------------------------------
function laeuftImRahmen() {
  try {
    return window.self !== window.top;
  } catch {
    return true; // kein Zugriff auf das äußere Fenster: also in einem Rahmen
  }
}
const wischHinweis = document.getElementById("wisch-im-rahmen");
if (wischHinweis) wischHinweis.hidden = !laeuftImRahmen();

// -------------------------------------------------------------------------
// Start
// -------------------------------------------------------------------------
baueListe();
setTimeout(() => bereiteVor(), 600);
document.documentElement.dataset.bereit = "1";
