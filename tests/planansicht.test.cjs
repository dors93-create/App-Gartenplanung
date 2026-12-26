// =========================================================================
// Browser-Test „Planansicht“ (Schritt 3: „Plan ansehen“)
// -------------------------------------------------------------------------
// Teil A – die Testseite tests/planansicht-seite.html (läuft schon vor dem
// Einbau in die App): eine Liste wie „Meine Gärten“ mit lauter erfundenen
// Gärten (tests/daten/plan-beispiele.mjs). Ein Tipp auf „Plan ansehen“ lädt
// den Baustein src/planansicht.js und öffnet das Blatt. Der Test bedient
// die Seite wie ein Mensch – mit dem Finger am Handy, mit der Maus am
// Rechner – und prüft, was der Bauplan in Abschnitt 6.3 verlangt:
//
//   A1  Öffnen: Das Blatt ist zu sehen und eingepasst, die Lage stimmt
//       (hochkant, quer, breit – auch 568 × 320 und 800 × 500 sind quer),
//       das Grundstück liegt frei von allen Bedienelementen und ist groß
//       genug (die längere Seite mindestens 45 % der kürzeren Fensterseite).
//   A2  Kopf: Name und Unterzeile nie gekürzt, Texte wie im Bauplan (5.5);
//       der Hinweis auf offene Vorschläge steht in einer eigenen Zeile unter
//       dem Titel; „…“ nur bei einem Namen, der länger ist als der ganze
//       Kopf.
//   A3  Steckbriefe (Haus und Garage aus dem Kataster, Baum aus dem
//       Höhenmodell, Nachbarbaum, Hecke, Rest-Rasen, noch offen); ein Tipp
//       daneben schließt; das gewählte Objekt liegt nicht unter der Karte.
//       Ein Doppeltipp auf ein Objekt zählt einmal – auch wenn der Plan
//       nach dem ersten Tipp rückt (Teil 12r/12s).
//   A4  Zoomen mit zwei Fingern: Maßstab, neue Etiketten, Grenzen (es
//       federt zurück), die Bildmitte bleibt über dem Grundstück,
//       „Einpassen“.
//   A4b Ziehen nach dem Zoomen: kein Streifen ohne Plan, kein Ruckeln,
//       danach neue Etiketten.
//   A5  Rechner: Mausrad (der Punkt unter der Maus bleibt), + und −, Ziehen.
//   A6  Legende: nur, was vorkommt, nichts abgeschnitten; am Handy nie
//       zugleich mit dem Steckbrief; der Zoom-Hinweis liegt nie über einer
//       Karte; am Rechner von Anfang an offen; quer rollt sie.
//   A7  Schließen: Esc der Reihe nach, jeder Schließweg räumt seinen
//       Eintrag im Verlauf ab, der Verlauf wächst nicht, Wiederöffnen gleich
//       danach geht; solange das Blatt offen ist, ist die Seite darunter
//       unsichtbar (Klasse „plan-offen“), nach jedem Schließweg wieder zu
//       sehen; geht das Blatt mitten in einer Geste zu, bleibt von ihr
//       nichts zurück (Teil 7d/7e); Schutz vor dem Seitenzoom (soweit
//       Chromium ihn prüfen kann – den Seitenzoom selbst kann es nicht
//       nachstellen, den prüft die Vorschau am iPhone, D7).
//   A8  Drehen und Fenstergröße: neu eingepasst – außer man hat selbst
//       gezoomt; gedreht, während ein Finger zieht: gleich in der neuen
//       Lage und ganz gemalt (Teil 8d/8e).
//   A9  Knöpfe: groß genug, jeder mit Namen; mit offener Karte bleiben
//       „‹ Zurück“, Umschalter und Legende-Knopf antippbar.
//   A10 Dunkles System: Das Blatt bleibt hell.
//   A11 Sauber bleiben: keine Seitenfehler, keine fremden Anfragen, der
//       Speicher des Browsers und die Gärten bleiben unverändert (jeder Teil).
//   A12 Zeiten (Chromium, ungebremst).
//   A13 Zoom-Hinweis: einmal je Sitzung mit dem Finger, nie am Rechner.
//   A14 Schrift: Etiketten wirklich in „Caveat Variable“ bzw. „Geist
//       Variable“.
//   A15 Farbsehschwäche: Bildschirmfotos von Legende und Beispielgarten je
//       Stil mit nachgestellter Protanopie, Deuteranopie und Tritanopie (für
//       die Durchsicht mit der Nutzerin; geprüft wird das in
//       tests/planblatt.test.mjs, Z12).
//   A16 Etiketten mit Emoji: Auch nach den Maßen des Browsers (getBBox)
//       überdecken sich keine Etiketten, und alle bleiben im freien Bereich.
//   A17–A19 (Teil 13, nach der Rückmeldung D7 aus der Vorschau am iPhone:
//       „beim Zoomen und Bewegen extrem verruckelt“, „beim Antippen ein
//       leichter Verzug“): keine SVG-Filter und kein Mischmodus, die
//       Körnung als Rasterkachel; Zoomen und Ziehen je Bild nur der
//       CSS-Transform, ein üblicher Zug ohne Neuzeichnen (langsam wie zügig,
//       auch ein schneller Wischer), ein langer Zug genau einmal; der
//       Steckbrief erscheint vor dem Neuzeichnen.
//
// Teil 12 prüft die Funde der Prüfung D (je Fund eine Prüfung, die ohne die
// Behebung scheitert): Tipp auf ein Etikett, Zwei-Finger-Zug und abhebender
// Finger, Steckbrief beim Drehen und bei „Einpassen“, Antippen ohne
// „selbst verschoben“, Legende beim Drehen, Tastatur, Neuladen bei offenem
// Blatt, ein Browser ohne showModal, Ansage für Vorlese-Programme und die
// Textbreiten im Browser (entwurf-schritt3/d-behebung.md).
// Die Funde der Prüfung nach dem Einmischen der Ruckel-Behebung prüfen
// Teil 7d/7e (Schließen mitten in einer Geste), 8d/8e (Drehen, während ein
// Finger zieht), 12r/12s (Doppeltipp auf ein Objekt), dazu A7 und 12o (die
// Seite unter dem Blatt) und in Teil B B1.5/B2.11, B5.2, B9.3 und B11.
//
// Teil B – in der App (seit dem Einbau, Stufe E8): „Meine Gärten“ und der
// Editor, mit denselben erfundenen Gärten im Speicher des Browsers.
//   B1  Liste: „Plan ansehen“ an zweiter Stelle, jede Aktion einzeilig
//       (iPhone SE, iPhone 13, Rechner); das Blatt zeigt den richtigen
//       Garten, „‹ Zurück“ gibt den Fokus zurück, gespeichert wird nichts;
//       „Plan wird geladen …“, wenn das Laden dauert; „Weiter planen“ im
//       leeren Garten und „Prüfen“ öffnen den Editor.
//   B2  Editor-Knopf: nur in Ruhe mit Objekten, hinter „Schließen“; nicht
//       beim Zeichnen, beim Bearbeiten, während einer Suche, im leeren
//       Garten und solange die Prüf-Karte offen ist; „Prüfen“ auf dem Blatt
//       öffnet sie. Ein Doppeltipp auf „Plan ansehen“ öffnet nur das Blatt –
//       der zweite Tipp öffnet keinen Steckbrief (gefunden beim Einbau, E8;
//       auch in der Liste und am iPhone 13 quer, wo auf dem Blatt danach
//       der Plan liegt).
//   B1/B2 dazu die Funde der Prüfung des Einbaus: Dauert das Laden, und man
//       fängt inzwischen etwas anderes an (Prüf-Karte, Zeichnen,
//       „Schließen“, ein anderer Garten, „Weiter planen“ in der Liste), geht
//       das Blatt danach nicht auf. Ein Doppeltipp auf „‹ Zurück“ oder
//       „Prüfen“ trifft mit dem zweiten Tipp nicht die App darunter
//       (Flächenbilanz, Suchfeld, Prüf-Karte); andere Tipps zählen gleich
//       wieder. Die Meldungen zu „Plan ansehen“ sagen Vorlese-Programme an
//       (B1, B6, B7).
//   B3  Die Leiste: prüft der Test „zeichnen“ (Teile 66 bis 70).
//   B4  Ein eben getippter Name steht auf dem Blatt – auch, wenn das
//       Speichern scheitert (voller Speicher). Dabei wirkt schon der erste
//       Tipp auf „Fertig“ (die Warnung kommt erst nach dem Tipp – ein Fund
//       des Einbaus, E8, im Editor von früher).
//   B5  Bei offenem Blatt wirken die Tasten des Editors nicht; Esc schließt
//       nur das Blatt (vorher den Steckbrief). Enter auf „‹ Zurück“
//       festgehalten: Das Blatt bleibt zu (B5.2).
//   B6  Baustein nicht ladbar: eine Meldung, kein halbes Blatt.
//   B7  Alter Plan ohne Umriss: eine Meldung; nach „Weiter planen“ geht es.
//   B8  Beim ersten Öffnen nur eigene Dateien (Baustein, Caveat Latein),
//       nichts von googleapis oder jsdelivr; danach auch ohne Netz. (Liest
//       nur die Seite – lässt sich auch gegen den Bau laufen lassen.)
//   B9  Zurück-Geste aus dem Editor (history.back()): Blatt zu, Editor
//       unverändert, kein Eintrag des Blatts bleibt im Verlauf. Neuladen
//       bei offenem Blatt: danach liegt kein Eintrag des Blatts oben, und
//       schon der erste Schritt zurück verlässt die App (B9.3).
//   B10 public/lizenzen.txt gleich der Ausgabe von
//       werkzeuge/lizenzen-erzeugen.mjs (ohne Browser) – auch in einer
//       Arbeitskopie, deren node_modules nur eine Verknüpfung ist. Der Link
//       „Lizenzen“ in der Quellenangabe der Karte (iPhone SE, Rechner): neuer
//       Tab, seine Adresse liefert genau diese Datei (Status 200), und die
//       Quellenangabe verdeckt keinen Knopf der App.
//   B11 Unter dem offenen Blatt ist die App unsichtbar: aus dem Editor des
//       großen Testgartens (305 Etiketten) Karte, Etiketten, Leiste,
//       Suchfeld und Flächenbilanz unsichtbar, wenige Ebenen (CDP
//       LayerTree); nach dem Schließen alles wie vorher, Bildpunkt für
//       Bildpunkt, der Fokus auf „Plan ansehen“.
//   B1/B2 dazu: Der Fokus kommt auch dann auf „Plan ansehen“ zurück, wenn
//       der Knopf beim Antippen keinen Fokus bekommt (wie in Safari,
//       B1.5/B2.11).
// Vom Luftbild kommen dabei nur nachgestellte, einfarbige Kacheln, sonst
// ist der Dienst gesperrt (auch das Höhenmodell); die Adresssuche ist
// nachgestellt, und das Kataster kommt immer aus dem Nachbau
// (tests/kataster-nachbau.cjs) – Teil B fragt nie das echte Kataster.
//
// Fenstergrößen (Bauplan 5.3 und 6.3): iPhone SE 320 × 568 und iPhone 13
// 390 × 844 (hochkant), beide quer (568 × 320, 844 × 390), iPhone SE der
// 2./3. Generation quer (667 × 375), ein niedriges Fenster am Rechner
// (800 × 500) und der Rechner (1280 × 800). Die sechs Gärten der Prüfungen:
// Beispielgarten, leer, nur Gebäude, großer Hof, schmal, mit 4 offenen
// Vorschlägen.
//
// Der Test braucht kein Netz: Alle Gärten sind erfunden; Anfragen an
// fremde Server blockiert der Browser (und der Test zählt sie). Ein
// Seitenfehler, eine Warnung auf der Konsole oder ein unerwartetes
// Browser-Fenster lässt ihn scheitern – auch wenn sonst alles stimmt.
//
// Voraussetzungen:
//  - Playwright mit Chromium (in den Claude-Sitzungen vorinstalliert; es
//    steht bewusst nicht in package.json).
//  - rough.js und die Handschrift Caveat (sie stehen in package.json –
//    „npm install“ holt sie). Fehlen sie doch, sagt der Test das gleich am
//    Anfang (tests/plan-pakete.mjs).
//  - Ein laufender Entwicklungsserver (Vite) – tests/browser.cjs startet
//    ihn selbst: npm run test:browser -- planansicht
//
// Aufruf von Hand: node tests/planansicht.test.cjs http://127.0.0.1:5173/
// Nur einzelne Prüfungen:   … http://127.0.0.1:5173/ A1,A7,B9
// Nur einzelne Teile:       … http://127.0.0.1:5173/ T2,T3b,TB1.2
// Bildschirmfotos (Pixeldichte 2) landen in tests/ausgabe/ (nicht im Git)
// – oder in dem Ordner, den die Umgebungsvariable PLAN_AUSGABE nennt.
// =========================================================================
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
// Das Kataster für Teil B (in der App): immer der Nachbau, nie das echte
const kataster = require('./kataster-nachbau.cjs');
// Zwei schnelle Tipps oder Klicks mit vorgegebenen Zeitpunkten
const { doppeltipp, doppelklick } = require('./tippen.cjs');
// Zeitgrenzen, die auch auf einem ausgelasteten Rechner stimmen
const { besterVersuch, gedraenge } = require('./geduld.cjs');
// Mehrere Abschnitte nebeneinander (siehe browser.cjs)
const { dran } = require('./abschnitt.cjs');

const WURZEL = path.join(__dirname, '..'); // der Projektordner

const ADRESSE = process.argv[2] || 'http://127.0.0.1:5173/';
const SEITE = new URL('tests/planansicht-seite.html', ADRESSE).href;
const SERVER = new URL(ADRESSE).host; // nur dorthin darf die Seite fragen
const NUR = (process.argv[3] || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
const AUSGABE = process.env.PLAN_AUSGABE || path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });

const ergebnisse = [];
const pruefe = (name, ok, detail = '') => {
  ergebnisse.push({ name, ok: !!ok });
  console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + String(detail).slice(0, 1500) : ''));
};
const messwerte = [];
const notiere = (text) => { messwerte.push(text); console.log('      ' + text); };
const warte = (ms) => new Promise((weiter) => setTimeout(weiter, ms));

// -------------------------------------------------------------------------
// Fenstergrößen und Lagen (Bauplan 5.3: breit, sonst quer, wenn breiter als
// hoch, sonst hochkant)
// -------------------------------------------------------------------------
const LAGEN = [
  { name: 'iPhone SE', kurz: 'se', w: 320, h: 568, finger: true, lage: 'hochkant' },
  { name: 'iPhone 13', kurz: 'i13', w: 390, h: 844, finger: true, lage: 'hochkant' },
  { name: 'iPhone 13 quer', kurz: 'i13-quer', w: 844, h: 390, finger: true, lage: 'quer' },
  { name: 'iPhone SE quer', kurz: 'se-quer', w: 568, h: 320, finger: true, lage: 'quer' },
  { name: 'iPhone SE (2./3. Generation) quer', kurz: 'se2-quer', w: 667, h: 375, finger: true, lage: 'quer' },
  { name: 'Fenster 800 × 500', kurz: '800x500', w: 800, h: 500, finger: false, lage: 'quer' },
  { name: 'Rechner', kurz: 'rechner', w: 1280, h: 800, finger: false, lage: 'breit' },
];
const lage = (kurz) => LAGEN.find((l) => l.kurz === kurz);

// -------------------------------------------------------------------------
// Sollwerte der sechs Gärten (Bauplan 5.5 und 6.1; die Zahlen des
// Beispielgartens stehen so im Bauplan, die übrigen sind die Zahlen der
// Flächenbilanz – tests/plandaten.test.mjs, P1, prüft, dass das Blatt genau
// sie nimmt)
// -------------------------------------------------------------------------
const SECHS = ['beispiel', 'leer', 'gebaeude', 'hof', 'schmal', 'vorschlaege'];
const LEGENDE_BEISPIEL = ['Haus', 'Garage', 'Überdachung', 'Gartenhaus', 'Gewächshaus', 'Stellplatz', 'Terrasse', 'Weg', 'Pool', 'Beet', 'Rasen', 'Baum', 'Nachbarbaum', 'Hecke', 'Zaun', 'noch offen', 'Grundstück (amtlich)'];
const SOLL = {
  beispiel: { name: 'Probeweg 5', unter: 'Bestandsplan · 836 m² · 16 % noch offen', legende: LEGENDE_BEISPIEL, fuss: ['Grundstück 836 m² (amtlich 838 m²) · geändert am 20.12.2026'], vorlesen: 'Bestandsplan Probeweg 5: 23 Objekte, 836 m²' },
  leer: { name: 'Probeweg 7', unter: 'Bestandsplan · 540 m² · noch leer', legende: ['noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 540 m² · geändert am 18.12.2026'], vorlesen: 'Bestandsplan Probeweg 7: noch leer, 540 m²' },
  gebaeude: { name: 'Probeweg 9', unter: 'Bestandsplan · 650 m² · 78 % noch offen', legende: ['Haus', 'Carport', 'Gartenhaus', 'noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 650 m² · geändert am 22.12.2026'], vorlesen: 'Bestandsplan Probeweg 9: 3 Objekte, 650 m²' },
  hof: { name: 'Hofweg 2', unter: 'Bestandsplan · 8.094 m²', legende: ['Haus', 'Garage', 'Gewächshaus', 'Stellplatz', 'Terrasse', 'Weg', 'Pool', 'Beet', 'Rasen', 'Baum', 'Nachbarbaum', 'Hecke', 'Zaun', 'Grundstück (amtlich)'], fuss: ['Grundstück 8.094 m² (amtlich 8.108 m²) · geändert am 15.12.2026'], vorlesen: 'Bestandsplan Hofweg 2: 37 Objekte, 8.094 m²' },
  schmal: { name: 'Probeweg 11', unter: 'Bestandsplan · 204 m² · 6 % noch offen', legende: ['Haus', 'Gartenhaus', 'Terrasse', 'Weg', 'Beet', 'Rasen', 'Baum', 'Hecke', 'Zaun', 'noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 204 m² · geändert am 21.12.2026'], vorlesen: 'Bestandsplan Probeweg 11: 12 Objekte, 204 m²' },
  vorschlaege: { name: 'Probeweg 13', unter: 'Bestandsplan · 720 m² · 37 % noch offen', legende: ['Haus', 'Stellplatz', 'Terrasse', 'Rasen', 'Baum', 'noch offen', 'Grundstück (amtlich)'], fuss: ['Grundstück 720 m² · geändert am 23.12.2026'], vorlesen: 'Bestandsplan Probeweg 13: 5 Objekte, 720 m²', hinweis: '4 Vorschläge noch nicht geprüft – nicht im Plan.' },
};
// Unter 360 px Breite fehlt „Bestandsplan · “ (Bauplan 5.5)
const unterzeileFuer = (key, breite) => (breite < 360 ? SOLL[key].unter.replace(/^Bestandsplan · /, '') : SOLL[key].unter);
// Lange Namen für die Regel „„…“ nur, wenn der Name länger ist als der
// ganze Kopf“ (A2): Der erste passt am iPhone SE nur in eine eigene Zeile
// unter „‹ Zurück“, der zweite ist für jedes Handy zu lang, der dritte für
// jedes Fenster. Ob „…“ steht, entscheidet der Test je Fenster selbst: genau
// dann, wenn der Name breiter ist als der ganze Kopf.
const LANGE_NAMEN = [
  'Gartenhof am Lindenweg',
  'Schrebergarten Sonnenschein am Mühlenbach',
  'Kleingartenanlage „Sonnenschein“ am Mühlenbach, Parzelle 17 – Garten mit Obstwiese und Teich',
];
// Die Objekte des Beispielgartens, die der Test antippt
const HAUS = 'beispiel-1', GARAGE = 'beispiel-2', BAUM_HOEHE = 'beispiel-17', NACHBARBAUM = 'beispiel-18', HECKE = 'beispiel-20';
const ZOOM_HINWEIS = 'Mit zwei Fingern vergrößern';

// -------------------------------------------------------------------------
// Eine frische Seite (eigener Browser-Kontext) mit allem, was die
// Prüfungen brauchen
// -------------------------------------------------------------------------
async function neueSeite(browser, L, { dunkel = false, dpr = 2 } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: L.w, height: L.h }, deviceScaleFactor: dpr, isMobile: L.finger, hasTouch: L.finger,
    locale: 'de-DE', colorScheme: dunkel ? 'dark' : 'light',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000); // hängt ein Schritt, soll der Test nicht ewig warten
  page.L = L;
  // Fehler der Seite: jeder zählt am Ende des Teils als gescheiterte
  // Prüfung – auch eine Warnung (die Planansicht meldet damit, dass etwas
  // nicht gezeichnet werden konnte).
  page.fehler = [];
  page.fremd = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') page.fehler.push(`Konsole (${m.type()}): ` + m.text().split('\n')[0].slice(0, 200)); });
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch { /* Seite schon zu */ } });
  // Jede Anfrage an einen anderen Server als den Entwicklungsserver zählt
  // (der Browser blockiert sie ohnehin, siehe chromium.launch unten)
  page.on('request', (r) => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol) && u.host !== SERVER) page.fremd.push(r.url()); });
  await ladeSeite(page);
  page.cdp = await ctx.newCDPSession(page);
  return page;
}

// Die Testseite (neu) laden und warten, bis sie bereit ist.
async function ladeSeite(page) {
  await page.goto(SEITE);
  await page.waitForFunction(() => document.documentElement.dataset.bereit === '1', null, { timeout: 30000 });
  const pakete = await page.evaluate(() => document.documentElement.dataset.pakete);
  if (pakete !== 'da') {
    const meldung = await page.evaluate(() => document.getElementById('seite-meldung').textContent);
    throw new Error('Die Testseite meldet: ' + meldung);
  }
}

// Für die Zeiten (A12): Der erste Versuch misst auf der Seite des Teils,
// jeder weitere auf einer ganz frischen – so misst jeder dasselbe.
async function aufFrischerSeite(page, versuch, ablauf) {
  if (versuch === 1) return ablauf(page);
  const frisch = await neueSeite(page.context().browser(), page.L);
  try {
    return await ablauf(frisch);
  } finally {
    page.fehler.push(...frisch.fehler);
    page.fremd.push(...frisch.fremd);
    await frisch.context().close();
  }
}

// --- Kleine Helfer im Browser -------------------------------------------
const zustand = (page) => page.evaluate(() => window.planSeite.zustand());
// Wie ein Tipp auf „Plan ansehen“; Rückgabe: Meldung oder null
const oeffne = (page, key, optionen = {}) => page.evaluate(([k, o]) => window.planSeite.oeffne(k, o), [key, optionen]);
// Einen Garten unter einem anderen Namen öffnen (lange Namen, A2)
const oeffneMitNamen = (page, key, name) => page.evaluate(async ([k, n]) => {
  const g = window.planSeite.garten(k);
  const r = await window.planSeite.baustein().oeffnePlan({ ...g, name: n }, { quelle: 'liste', beimWeiterPlanen: () => {} });
  return r && r.fehler ? r.fehler : null;
}, [key, name]);
const istOffen = (page) => page.evaluate(() => document.getElementById('plan').open);
// Am Handy tippen, am Rechner klicken
const tippe = (page, x, y) => (page.L.finger ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
async function tippeAuf(page, sel) {
  const b = await page.locator(sel).boundingBox();
  if (!b) throw new Error('nicht zu sehen: ' + sel);
  await tippe(page, b.x + b.width / 2, b.y + b.height / 2);
}
// Ein Punkt, an dem ein Tipp genau dieses Objekt trifft (im freien Bereich,
// nicht unter einer Karte) – oder null
const punktVon = (page, key, id) => page.evaluate(([k, i]) => window.planSeite.punktVon(k, i), [key, id]);
async function tippeObjekt(page, key, id) {
  const p = await punktVon(page, key, id);
  if (!p) throw new Error(`kein Punkt zum Antippen: ${key} / ${id}`);
  await tippe(page, p.x, p.y);
  await warte(250);
}
// Irgendein Objekt antippen, das gerade zu sehen ist (nicht unter einer
// Karte); Rückgabe: seine Kennung
async function tippeSichtbaresObjekt(page, key) {
  const ids = await page.evaluate((k) => window.planSeite.garten(k).objekte.map((o) => o.id), key);
  for (const id of ids) {
    const p = await punktVon(page, key, id);
    if (p) { await tippe(page, p.x, p.y); await warte(250); return id; }
  }
  throw new Error(`kein Objekt von ${key} zu sehen`);
}
async function setzeStil(page, stil) {
  if ((await zustand(page)).stil === stil) return;
  await tippeAuf(page, `.plan-umschalter [data-stil="${stil}"]`);
  await warte(250);
}
// Esc an das Blatt (wie eine Tastatur)
async function esc(page) { await page.keyboard.press('Escape'); await warte(220); }
// Zustand der Karten, wie man sie sieht (nicht nur, was der Baustein meint)
const karten = (page) => page.evaluate(() => {
  const sb = document.querySelector('.plan-steckbrief'), lg = document.querySelector('.plan-legende');
  const zu = (e) => !e || e.hidden || !e.getClientRects().length;
  return { offen: document.getElementById('plan').open, steckbrief: !zu(sb), legende: !zu(lg), eintrag: !!(history.state && history.state.gruenrissPlan) };
});
const kurzZustand = (k) => (k.offen ? (k.steckbrief ? 'S' : '-') + (k.legende ? 'L' : '-') : 'zu');
async function foto(page, name) {
  await warte(150);
  await page.screenshot({ path: path.join(AUSGABE, `planansicht-${name}.png`) });
}

// Zwei Finger: von Abstand d0 auf d1 um (cx, cy); loslassen = false lässt
// die Finger liegen (für einen Blick mitten in die Geste)
async function zweiFinger(page, cx, cy, d0, d1, { schritte = 12, loslassen = true } = {}) {
  const punkte = (d) => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte(d0) });
  for (let i = 1; i <= schritte; i++) {
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte(d0 + ((d1 - d0) * i) / schritte) });
    await warte(16);
  }
  if (!loslassen) return;
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await warte(350);
}
async function fingerHoch(page) {
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await warte(350);
}
// Ein Finger zieht um (dx, dy) – in Schritten von 16 ms, mit v px/s (der
// Finger läuft nach der Uhr, wie ein echter)
async function ziehe(page, x0, y0, dx, dy, v = 800, { messen = false } = {}) {
  const strecke = Math.hypot(dx, dy);
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  if (messen) await page.evaluate(MESSUNG_START);
  const t0 = Date.now();
  for (;;) {
    const anteil = Math.min(1, (v * (Date.now() - t0)) / 1000 / strecke);
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + dx * anteil, y: y0 + dy * anteil, id: 1 }] });
    if (anteil >= 1) break;
    await warte(16);
  }
  const m = messen ? await page.evaluate(MESSUNG_ENDE) : null;
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await warte(400);
  return m;
}
// Mit der Maus ziehen (am Rechner)
async function mausZieht(page, x0, y0, dx, dy, schritte = 10) {
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= schritte; i++) { await page.mouse.move(x0 + (dx * i) / schritte, y0 + (dy * i) / schritte); await warte(16); }
  await page.mouse.up();
  await warte(300);
}

// Während eines Zugs je gemaltem Bild messen: der breiteste Streifen der
// Planfläche, den das Plan-Bild nicht deckt, und die längste Pause zwischen
// zwei Bildern (A4b)
// (Je Bild steht dabei auch, ob seit dem vorigen neu gezeichnet wurde und wie
// lange das Rechnen dafür dauerte – so zeigt ein Lauf, ob eine lange Pause
// vom Nachzeichnen kommt oder von anderer Last auf der Maschine.)
const MESSUNG_START = () => {
  const flaeche = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const m = { laeuft: true, bilder: [], zeichnungen0: window.planSeite.zustand().zeichnungen };
  window.__messung = m;
  const schritt = (t) => {
    if (!m.laeuft) return;
    const svg = document.querySelector('.plan-plan svg');
    const r = svg ? svg.getBoundingClientRect() : { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
    const frei = Math.max(0, r.left - flaeche.left, flaeche.right - r.right, r.top - flaeche.top, flaeche.bottom - r.bottom);
    const z = window.planSeite.zustand();
    m.bilder.push({ t, frei, n: z.zeichnungen, ms: z.letzteMs });
    requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
};
const MESSUNG_ENDE = () => {
  const m = window.__messung;
  m.laeuft = false;
  let pause = 0, beiPause = '';
  const rechnen = [];
  for (let i = 1; i < m.bilder.length; i++) {
    const p = m.bilder[i].t - m.bilder[i - 1].t, gezeichnet = m.bilder[i].n > m.bilder[i - 1].n;
    if (gezeichnet) rechnen.push(Math.round(m.bilder[i].ms));
    if (p > pause) [pause, beiPause] = [p, gezeichnet ? `mit Nachzeichnen, Rechnen ${Math.round(m.bilder[i].ms)} ms` : 'ohne Nachzeichnen'];
  }
  return {
    bilder: m.bilder.length,
    frei: Math.round(Math.max(0, ...m.bilder.map((b) => b.frei))),
    pause: Math.round(pause),
    beiPause,
    rechnen,
    imZug: window.planSeite.zustand().zeichnungen - m.zeichnungen0,
  };
};

// -------------------------------------------------------------------------
// Messungen im Browser
// -------------------------------------------------------------------------

// A1: Ist das Blatt zu sehen? Liegt das Grundstück – oder liegt eine seiner
// Seitenlängen, ein Etikett – unter einem Bedienelement oder außerhalb des
// Fensters? Die Texte werden so vermessen, wie der Browser sie malt.
const vermesseBlatt = (page) => page.evaluate(() => {
  const z = window.planSeite.zustand();
  const dialog = document.getElementById('plan');
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const q = (s) => document.querySelector(s);
  const zuSehen = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const kasten = (r) => ({ l: r.left - fl.left, o: r.top - fl.top, r: r.right - fl.left, u: r.bottom - fl.top });
  // Bei Text zählt nur der Text selbst, nicht der leere Rest seiner Zeile.
  const textKasten = (e) => {
    const bereich = document.createRange();
    bereich.selectNodeContents(e);
    const a = bereich.getBoundingClientRect(), b = e.getBoundingClientRect();
    return kasten({ left: Math.max(a.left, b.left), right: Math.min(a.right, b.right), top: Math.max(a.top, b.top), bottom: Math.min(a.bottom, b.bottom) });
  };
  const bedien = [];
  const nimm = (name, e, nurText = false) => { if (zuSehen(e)) bedien.push({ name, k: nurText ? textKasten(e) : kasten(e.getBoundingClientRect()) }); };
  nimm('„‹ Zurück“', q('.plan-zurueck'));
  nimm('Name', q('.plan-titel__name'), true);
  nimm('Unterzeile', q('.plan-titel__unterzeile'), true);
  nimm('Hinweis-Karte', q('.plan-hinweis'));
  nimm('Umschalter', q('.plan-umschalter'));
  nimm('Legende-Knopf', q('.plan-legendeknopf'));
  nimm('Nordpfeil und Maßstab', q('.plan-randinfo'));
  for (const b of document.querySelectorAll('.plan-zoom button')) nimm('„' + (b.getAttribute('aria-label') || b.textContent) + '“', b);
  if (z.lage === 'breit') nimm('Legende (Spalte)', q('.plan-legende'));
  const g = z.grundstueckPx;
  const plan = [{ name: 'Grundstück', k: { l: g.x1, o: g.y1, r: g.x2, u: g.y2 } }];
  for (const t of document.querySelectorAll('.plan-plan svg .pb-schrift text')) plan.push({ name: '„' + t.textContent + '“', k: kasten(t.getBoundingClientRect()) });
  const ueber = (a, b) => a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;
  const verdeckt = [];
  for (const p of plan) for (const b of bedien) if (ueber(p.k, b.k)) verdeckt.push(`${p.name} unter ${b.name}`);
  const raus = plan.filter((p) => p.k.l < 0 || p.k.o < 0 || p.k.r > z.breite || p.k.u > z.hoehe).map((p) => p.name);
  const r = dialog.getBoundingClientRect();
  const leer = q('.plan-leer');
  const leerK = zuSehen(leer) ? leer.getBoundingClientRect() : null;
  const f = z.frei;
  return {
    z, verdeckt, raus, texte: plan.length - 1,
    sichtbar: dialog.open && !dialog.hidden && Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight && !!q('.plan-plan svg .pb-grundstueck'),
    lageKlassen: ['hochkant', 'quer', 'breit'].filter((l) => dialog.classList.contains('lage-' + l)),
    // die Karte im leeren Garten: Text und Abstand ihrer Mitte zur Mitte des freien Bereichs
    leer: leerK ? {
      text: leer.innerText.replace(/\s+/g, ' ').trim(),
      dx: Math.round(leerK.left + leerK.width / 2 - fl.left - (f.links + z.breite - f.rechts) / 2),
      dy: Math.round(leerK.top + leerK.height / 2 - fl.top - (f.oben + z.hoehe - f.unten) / 2),
    } : null,
    // die Legende (auch wenn sie zu ist, steht ihr Inhalt schon da)
    legende: [...document.querySelectorAll('.plan-legende__liste li')].map((li) => li.textContent.trim()),
    legendenSymbole: document.querySelectorAll('.plan-legende__liste li .plan-legende__symbol svg').length,
    legendenFuss: [...document.querySelectorAll('.plan-legende__fuss p')].map((p) => p.textContent),
  };
});
const eingepasst = (z) => !z.selbstVerschoben && z.ansicht.s === z.fit.s && z.ansicht.ox === z.fit.ox && z.ansicht.oy === z.fit.oy;

// A1: Wo liegen Kopf, Fuß, Nordpfeil und Maßstab, „Einpassen“, + und −, die
// Legende? (Lagen wie im Bauplan 5.3)
const aufbau = (page) => page.evaluate(() => {
  const k = (s) => {
    const e = document.querySelector(s);
    if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null;
    const r = e.getBoundingClientRect();
    return { l: r.left, o: r.top, r: r.right, u: r.bottom };
  };
  return {
    W: innerWidth, H: innerHeight, kopf: k('.plan-kopf'), umschalter: k('.plan-umschalter'), legendeKnopf: k('.plan-legendeknopf'),
    randinfo: k('.plan-randinfo'), legende: k('.plan-legende'), einpassen: k('.plan-einpassen'),
    plus: k('.plan-zoom [aria-label="Vergrößern"]'), minus: k('.plan-zoom [aria-label="Verkleinern"]'),
  };
});
function abweichungenVon53(a, lage) {
  const f = [];
  const soll = (ok, text) => { if (!ok) f.push(text); };
  const { W, H } = a;
  if (lage === 'hochkant') {
    // Kopf oben; Fuß im Daumenbereich (links Umschalter, rechts Legende);
    // darüber links Nordpfeil und Maßstab, rechts „Einpassen“
    soll(a.kopf && a.kopf.o < 0.12 * H, 'Kopf nicht oben');
    soll(a.umschalter && a.umschalter.u > H - 70 && a.umschalter.l < W / 3, 'Umschalter nicht unten links');
    soll(a.legendeKnopf && a.legendeKnopf.u > H - 70 && a.legendeKnopf.r > (2 * W) / 3, 'Legende-Knopf nicht unten rechts');
    soll(a.randinfo && a.umschalter && a.randinfo.l < W / 2 && a.randinfo.u <= a.umschalter.o + 0.5, 'Nordpfeil und Maßstab nicht links über dem Fuß');
    soll(!a.einpassen || (a.legendeKnopf && a.einpassen.r > (2 * W) / 3 && a.einpassen.u <= a.legendeKnopf.o + 0.5), '„Einpassen“ nicht rechts über dem Fuß');
    soll(!a.plus && !a.minus, '+ und − am Handy');
  } else if (lage === 'quer') {
    // links eine Spalte mit Kopf und Umschalter; rechts Legende-Knopf,
    // Maßstab und „Einpassen“; der Plan nutzt die ganze Höhe
    soll(a.kopf && a.kopf.l < 0.05 * W && a.kopf.r < 0.45 * W && a.kopf.o < 0.12 * H, 'Kopf nicht in der linken Spalte oben');
    soll(a.umschalter && a.umschalter.l < 0.05 * W && a.umschalter.r < 0.45 * W && a.umschalter.u > H - 70, 'Umschalter nicht in der linken Spalte unten');
    soll(a.legendeKnopf && a.legendeKnopf.r > 0.95 * W && a.legendeKnopf.u > H - 70, 'Legende-Knopf nicht rechts unten');
    soll(a.randinfo && a.randinfo.r > 0.95 * W && a.randinfo.o < 0.12 * H, 'Nordpfeil und Maßstab nicht rechts oben');
    soll(!a.einpassen || (a.legendeKnopf && a.einpassen.r > 0.95 * W && a.einpassen.u <= a.legendeKnopf.o + 0.5), '„Einpassen“ nicht rechts über dem Legende-Knopf');
    soll(!a.plus && !a.minus, '+ und − quer');
  } else {
    // Kopf und Umschalter oben, Legende von Anfang an als Spalte rechts,
    // + und − unten rechts
    soll(a.kopf && a.kopf.l < 0.05 * W && a.kopf.o < 0.1 * H, 'Kopf nicht links oben');
    soll(a.umschalter && a.umschalter.o < 0.1 * H, 'Umschalter nicht oben');
    soll(a.legende && a.legende.l > 0.6 * W && a.legende.r > 0.95 * W, 'Legende nicht als Spalte rechts');
    soll(a.plus && a.minus && a.plus.u > H - 70 && a.minus.u > H - 70 && Math.min(a.plus.l, a.minus.l) > 0.75 * W, '+ und − nicht unten rechts');
    soll(a.randinfo && a.randinfo.u > H - 70 && a.randinfo.l < 0.05 * W, 'Nordpfeil und Maßstab nicht unten links');
  }
  return f;
}

// A2: der Kopf – Texte, ob etwas gekürzt ist, wie breit der Name wäre und
// wie breit der ganze Kopf ist, der Hinweis auf offene Vorschläge
const kopfVermessen = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const name = q('.plan-titel__name'), unter = q('.plan-titel__unterzeile'), kopf = q('.plan-kopf'), titel = q('.plan-titel'), h = q('.plan-hinweis');
  const t = titel.getBoundingClientRect();
  const hk = h.hidden ? null : h.getBoundingClientRect();
  const knopf = q('.plan-hinweis__knopf');
  return {
    name: name.textContent, unter: unter.textContent,
    nameGekuerzt: name.scrollWidth > name.clientWidth, unterGekuerzt: unter.scrollWidth > unter.clientWidth,
    nameBreite: name.scrollWidth, nameSicht: name.clientWidth, kopfInnen: kopf.clientWidth,
    eigeneZeile: kopf.classList.contains('plan-kopf--lang'), auslassung: getComputedStyle(name).textOverflow,
    hinweis: hk ? {
      text: q('.plan-hinweis__text').textContent,
      pruefen: !knopf.hidden && knopf.getClientRects().length ? knopf.textContent : false,
      unterTitel: hk.top >= t.bottom - 0.5, breite: Math.round(hk.width),
    } : null,
  };
});

// A9: alle Knöpfe auf dem Blatt, die zu sehen sind – Größe und Name
const knoepfe = (page) => page.evaluate(() => [...document.querySelectorAll('#plan button')]
  .filter((b) => !b.closest('[hidden]') && b.getClientRects().length)
  .map((b) => {
    const r = b.getBoundingClientRect();
    return { name: (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim(), b: r.width, h: r.height, umschalter: !!b.closest('.plan-umschalter') };
  }));
const zuKleineKnoepfe = (liste) => liste
  .filter((k) => !k.name || (k.umschalter ? k.b < 38 || k.h < 38 : k.b < 44 || k.h < 44))
  .map((k) => `${k.name || '(ohne Namen)'} ${Math.round(k.b)} × ${Math.round(k.h)} px`);
// A9: Lassen sich „‹ Zurück“, Skizze, Sauber und der Legende-Knopf antippen
// (liegt in ihrer Mitte wirklich der Knopf)?
const WICHTIG = { '„‹ Zurück“': '.plan-zurueck', Skizze: '.plan-umschalter [data-stil="skizze"]', Sauber: '.plan-umschalter [data-stil="sauber"]', 'Legende-Knopf': '.plan-legendeknopf' };
const verdeckteKnoepfe = (page) => page.evaluate((wichtig) => {
  const zu = [];
  for (const [name, sel] of Object.entries(wichtig)) {
    const e = document.querySelector(sel);
    if (!e || !e.getClientRects().length) { zu.push(name + ' fehlt'); continue; }
    const b = e.getBoundingClientRect();
    const oben = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    if (!oben || !(oben === e || e.contains(oben))) zu.push(name + ' verdeckt' + (oben ? ' von ' + (oben.className && oben.className.baseVal === undefined ? oben.className : oben.tagName) : ''));
  }
  return zu;
}, WICHTIG);

// A3: der Steckbrief, wie er dasteht: Titel, Typ, Zeilen [Bezeichnung, Wert]
// (ein Satz als ["", Satz]), dazu das Symbol
const steckbrief = (page) => page.evaluate(() => {
  const sb = document.querySelector('.plan-steckbrief');
  if (sb.hidden || !sb.getClientRects().length) return null;
  const zeilen = [];
  let dt = null;
  for (const e of sb.querySelector('.plan-steckbrief__angaben').children) {
    if (e.tagName === 'DT') dt = e.textContent;
    else if (e.classList.contains('plan-steckbrief__satz')) zeilen.push(['', e.textContent]);
    else { zeilen.push([dt, e.textContent]); dt = null; }
  }
  const typ = sb.querySelector('.plan-steckbrief__typ');
  const symbol = sb.querySelector('.plan-steckbrief__symbol svg');
  return { titel: sb.querySelector('.plan-steckbrief__titel').textContent, typ: typ.hidden ? '' : typ.textContent, zeilen, symbol: symbol ? symbol.getAttribute('data-typ') : null };
});
// A3: Liegt das gewählte Objekt (sein umgebendes Rechteck auf dem
// Bildschirm) unter der Karte des Steckbriefs?
const objektUnterKarte = (page, key, id) => page.evaluate(async ([k, i]) => {
  const pd = await import('/src/plandaten.js');
  const plan = pd.planAusGarten(window.planSeite.garten(k));
  const o = plan.objekte.find((x) => x.id === i);
  const { s, ox, oy } = window.planSeite.zustand().ansicht;
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const b = { l: fl.left + ox + o.umriss.x1 * s, r: fl.left + ox + o.umriss.x2 * s, o: fl.top + oy - o.umriss.y2 * s, u: fl.top + oy - o.umriss.y1 * s };
  const c = document.querySelector('.plan-steckbrief').getBoundingClientRect();
  return { unter: b.l < c.right && c.left < b.r && b.o < c.bottom && c.top < b.u, objekt: b, karte: { l: c.left, r: c.right, o: c.top, u: c.bottom } };
}, [key, id]);
// A3: ein Punkt im freien Bereich, an dem nichts liegt (auch nicht 4 px
// daneben) und keine Karte – für den „Tipp daneben“
const leererPunkt = (page, key) => page.evaluate(async (k) => {
  const pd = await import('/src/plandaten.js');
  const plan = pd.planAusGarten(window.planSeite.garten(k));
  const z = window.planSeite.zustand(), f = z.frei, { s, ox, oy } = z.ansicht;
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const nichts = (x, y) => !pd.objektBei(plan, [(x - ox) / s, (oy - y) / s], s);
  for (let y = f.oben + 8; y < z.hoehe - f.unten - 8; y += 5) {
    for (let x = f.links + 8; x < z.breite - f.rechts - 8; x += 5) {
      if (![[0, 0], [-4, 0], [4, 0], [0, -4], [0, 4]].every(([dx, dy]) => nichts(x + dx, y + dy))) continue;
      const e = document.elementFromPoint(fl.left + x, fl.top + y);
      if (e && e.closest('.plan-flaeche')) return { x: fl.left + x, y: fl.top + y };
    }
  }
  return null;
}, key);

// A4: Liegt die Mitte des freien Bereichs (die Bildmitte) über dem
// Grundstück? Rückgabe: drin, Abstand zum Rand des Grundstücks (m), Mitte
const mitteUeberGrundstueck = (page, key) => page.evaluate(async (k) => {
  const pd = await import('/src/plandaten.js');
  const plan = pd.planAusGarten(window.planSeite.garten(k));
  const z = window.planSeite.zustand(), f = z.frei, { s, ox, oy } = z.ansicht;
  const p = [((f.links + z.breite - f.rechts) / 2 - ox) / s, (oy - (f.oben + z.hoehe - f.unten) / 2) / s];
  let drin = false, abstand = Infinity;
  for (const vieleck of plan.grundstueck) {
    for (const ring of vieleck) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) drin = !drin;
        const dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, ((p[0] - xi) * dx + (p[1] - yi) * dy) / l2)) : 0;
        abstand = Math.min(abstand, Math.hypot(p[0] - (xi + t * dx), p[1] - (yi + t * dy)));
      }
    }
  }
  return { drin, abstand: Math.round(abstand * 100) / 100, mitte: p.map((w) => Math.round(w * 100) / 100) };
}, key);
const mitteInMetern = (z) => {
  const f = z.frei;
  return [((f.links + z.breite - f.rechts) / 2 - z.ansicht.ox) / z.ansicht.s, (z.ansicht.oy - (f.oben + z.hoehe - f.unten) / 2) / z.ansicht.s];
};

// A6/A13: der Zoom-Hinweis – zu sehen? sein Text; liegt er über einer
// Karte oder einem Bedienelement? steht er im freien Bereich?
const zoomHinweis = (page) => page.evaluate(() => {
  const m = document.querySelector('.plan-meldung');
  if (m.hidden || !m.getClientRects().length) return { sichtbar: false };
  const r = m.getBoundingClientRect();
  const ueber = (e) => { const k = e.getBoundingClientRect(); return r.left < k.right && k.left < r.right && r.top < k.bottom && k.top < r.bottom; };
  const zuSehen = (e) => !e.closest('[hidden]') && e.getClientRects().length > 0;
  const karten = [...document.querySelectorAll('.plan-karte, .plan-leer')].filter(zuSehen).filter(ueber).map((e) => e.className);
  const knoepfe = [...document.querySelectorAll('#plan button, .plan-randinfo')].filter(zuSehen).filter(ueber).map((e) => (e.getAttribute('aria-label') || e.textContent || e.className).trim());
  const z = window.planSeite.zustand(), f = z.frei;
  return { sichtbar: true, text: m.textContent, karten, knoepfe, imFreien: r.left >= f.links - 0.5 && r.right <= z.breite - f.rechts + 0.5 && r.top >= f.oben - 0.5 && r.bottom <= z.hoehe - f.unten + 0.5 };
});

// A6: die Legende, wie sie dasteht
const legendeVermessen = (page) => page.evaluate(() => {
  const lg = document.querySelector('.plan-legende');
  const k = lg.getBoundingClientRect();
  const st = getComputedStyle(lg);
  return {
    eintraege: [...lg.querySelectorAll('.plan-legende__liste li')].map((li) => li.textContent.trim()),
    // abgeschnitten: breiter als sein Platz oder über den Rand der Karte
    abgeschnitten: [...lg.querySelectorAll('.plan-legende__text')].filter((e) => {
      const r = e.getBoundingClientRect();
      return e.scrollWidth > e.clientWidth || r.right > k.right || r.left < k.left;
    }).map((e) => e.textContent),
    fuss: [...lg.querySelectorAll('.plan-legende__fuss p')].map((p) => p.textContent),
    rollt: lg.scrollHeight > lg.clientHeight + 1, overflowY: st.overflowY, touchAction: st.touchAction, scrollTop: lg.scrollTop,
    // ein Punkt auf der Liste (zum Rollen)
    punkt: { x: Math.round(k.left + k.width / 2), y: Math.round(k.top + Math.min(k.height * 0.6, k.height - 30)) },
  };
});

// A16: alle Texte auf dem Plan (Etiketten und Seitenlängen) mit den Maßen
// des Browsers: getBBox, mit Drehung (getScreenCTM) als Viereck. Überdecken
// sich zwei? Ragt eins aus dem freien Bereich (dem Rahmen der Etiketten)?
const etikettenImBrowser = (page) => page.evaluate(() => {
  const z = window.planSeite.zustand();
  const svg = document.querySelector('.plan-plan svg');
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const vierecke = [...svg.querySelectorAll('.pb-schrift text')].map((t) => {
    const b = t.getBBox(), m = t.getScreenCTM();
    const p = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(m); return [q.x - fl.left, q.y - fl.top]; };
    return { text: t.textContent, ecken: [p(b.x, b.y), p(b.x + b.width, b.y), p(b.x + b.width, b.y + b.height), p(b.x, b.y + b.height)] };
  });
  // Trennende Achse: Zwei konvexe Vierecke überdecken sich genau dann, wenn
  // es keine Achse gibt, auf der ihre Schatten getrennt liegen.
  const achsen = (e) => e.map((a, i) => { const b = e[(i + 1) % 4]; return [-(b[1] - a[1]), b[0] - a[0]]; });
  const schatten = (e, ax) => { const w = e.map((p) => p[0] * ax[0] + p[1] * ax[1]); return [Math.min(...w), Math.max(...w)]; };
  const ueber = (a, b) => [...achsen(a), ...achsen(b)].every((ax) => {
    const l = Math.hypot(ax[0], ax[1]) || 1, n = [ax[0] / l, ax[1] / l];
    const [a1, a2] = schatten(a, n), [b1, b2] = schatten(b, n);
    return a2 > b1 + 0.01 && b2 > a1 + 0.01; // 0,01 px: nur Rechen-Rauschen
  });
  const paare = [];
  for (let i = 0; i < vierecke.length; i++) {
    for (let j = i + 1; j < vierecke.length; j++) if (ueber(vierecke[i].ecken, vierecke[j].ecken)) paare.push(`„${vierecke[i].text}“ / „${vierecke[j].text}“`);
  }
  const f = z.frei, raus = [];
  for (const v of vierecke) {
    if (v.ecken.some(([x, y]) => x < f.links - 0.01 || x > z.breite - f.rechts + 0.01 || y < f.oben - 0.01 || y > z.hoehe - f.unten + 0.01)) raus.push(v.text);
  }
  return { anzahl: vierecke.length, texte: vierecke.map((v) => v.text), paare, raus };
});

// A12: vom Tipp auf „Plan ansehen“ bis das fertige Blatt gemalt ist (zwei
// Bilder nach der ersten Zeichnung) – im Browser gemessen
const OEFFNEN_MESSEN = async (key) => {
  const knopf = document.querySelector(`.garten__aktion--plan[data-garten="${key}"]`);
  const t0 = performance.now();
  knopf.click();
  await new Promise((fertig) => {
    const schau = () => {
      const z = window.planSeite.zustand();
      if (z && z.zeichnungen > 0) requestAnimationFrame(() => requestAnimationFrame(fertig));
      else requestAnimationFrame(schau);
    };
    requestAnimationFrame(schau);
  });
  return Math.round(performance.now() - t0);
};

// A11: Speicher des Browsers und die Gärten der Testseite (sie dürfen sich
// durch das Ansehen nicht ändern)
const speicherStand = (page) => page.evaluate((keys) => ({
  local: JSON.stringify(Object.entries(localStorage)),
  session: JSON.stringify(Object.entries(sessionStorage)),
  gaerten: keys.map((k) => JSON.stringify(window.planSeite.garten(k))),
}), [...SECHS, 'beispiel-emoji']);

// =========================================================================
// Teil 1 – je Fenstergröße: Öffnen, Kopf, Knöpfe, Karten, Emoji
// (A1, A2, A6, A9, A13, A16; dazu A3: das gewählte Objekt rückt neben die
// Karte)
// =========================================================================
const emojiGesetzt = { skizze: [], sauber: [] }; // wo das Emoji-Etikett steht (A16)
async function teilBlatt(page) {
  const L = page.L;
  const f1 = { sicht: [], aufbau: [], frei: [], leer: [] }, f2 = [], f6 = [], f9 = [];
  let kleinster = { anteil: Infinity, wo: '' };
  let hinweisGeprueft = 0;
  let zoomErst = null, zoomDanach = null;
  for (const key of SECHS) {
    const meldung = await oeffne(page, key);
    if (meldung) { f1.sicht.push(`${key}: Meldung „${meldung}“ statt Blatt`); continue; }
    // A13: der Zoom-Hinweis gleich nach dem ersten Öffnen dieser Sitzung
    // (Beispielgarten) und nach dem dritten (nur Gebäude)
    if (key === 'beispiel') zoomErst = await zoomHinweis(page);
    if (key === 'gebaeude') zoomDanach = await zoomHinweis(page);
    for (const stil of ['skizze', 'sauber']) {
      await setzeStil(page, stil);
      const wo = `${key} (${stil})`;
      const v = await vermesseBlatt(page);
      const z = v.z;
      // A1: zu sehen, Lage, eingepasst
      if (!v.sichtbar || z.lage !== L.lage || v.lageKlassen.join('+') !== L.lage || !eingepasst(z)) {
        f1.sicht.push(`${wo}: zu sehen ${v.sichtbar}, Lage ${z.lage} (${v.lageKlassen.join('+')}), eingepasst ${eingepasst(z)}`);
      }
      const ab = abweichungenVon53(await aufbau(page), L.lage);
      if (ab.length) f1.aufbau.push(`${wo}: ${ab.join(', ')}`);
      if (v.verdeckt.length || v.raus.length) f1.frei.push(`${wo}: ${[...v.verdeckt, ...v.raus.map((n) => n + ' ragt aus dem Bild')].slice(0, 4).join('; ')}`);
      const g = z.grundstueckPx, anteil = Math.max(g.x2 - g.x1, g.y2 - g.y1) / Math.min(L.w, L.h);
      if (anteil < kleinster.anteil) kleinster = { anteil, wo };
      if (key === 'leer' && !(v.leer && v.leer.text === 'Noch nichts eingezeichnet. Weiter planen' && Math.abs(v.leer.dx) <= 2 && Math.abs(v.leer.dy) <= 2)) f1.leer.push(`${wo}: ${JSON.stringify(v.leer)}`);
      // A6: nur, was vorkommt (die Liste steht schon da, auch wenn die Legende zu ist)
      if (JSON.stringify(v.legende) !== JSON.stringify(SOLL[key].legende) || v.legendenSymbole !== SOLL[key].legende.length || JSON.stringify(v.legendenFuss) !== JSON.stringify(SOLL[key].fuss)) {
        f6.push(`${wo}: ${v.legende.join(', ')} | ${v.legendenSymbole} Symbole | ${v.legendenFuss.join(' / ')}`);
      }
      // A2: Kopf
      const k = await kopfVermessen(page);
      const sollUnter = unterzeileFuer(key, L.w);
      const a2 = [];
      if (k.name !== SOLL[key].name) a2.push(`Name „${k.name}“`);
      if (k.unter !== sollUnter) a2.push(`Unterzeile „${k.unter}“ statt „${sollUnter}“`);
      if (k.nameGekuerzt) a2.push(`Name gekürzt (${k.nameBreite} > ${k.nameSicht} px)`);
      if (k.unterGekuerzt) a2.push('Unterzeile gekürzt');
      if (key === 'vorschlaege') {
        hinweisGeprueft++;
        if (!k.hinweis || k.hinweis.text !== SOLL.vorschlaege.hinweis || k.hinweis.pruefen !== 'Prüfen' || !k.hinweis.unterTitel || k.hinweis.breite > 520) a2.push('Hinweis-Karte ' + JSON.stringify(k.hinweis));
      } else if (k.hinweis) a2.push('Hinweis-Karte, obwohl nichts offen ist');
      if (a2.length) f2.push(`${wo}: ${a2.join(', ')}`);
      // A9: Knöpfe und der Name des Plans für Vorlese-Programme
      const zuKlein = zuKleineKnoepfe(await knoepfe(page));
      const vorlesen = await page.evaluate(() => { const s = document.querySelector('.plan-plan svg'); return s && s.getAttribute('role') === 'img' ? s.getAttribute('aria-label') : null; });
      if (zuKlein.length || vorlesen !== SOLL[key].vorlesen) f9.push(`${wo}: ${zuKlein.join(', ')}${vorlesen !== SOLL[key].vorlesen ? ` Plan heißt „${vorlesen}“` : ''}`);
      if ((key === 'vorschlaege' || key === 'leer') && stil === 'skizze') await foto(page, `${L.kurz}-${key}`);
    }
    await setzeStil(page, 'skizze');
  }
  pruefe(`A1 ${L.name}: Blatt zu sehen und eingepasst, Lage „${L.lage}“ – 6 Gärten, beide Stile`, f1.sicht.length === 0, f1.sicht.join(' | '));
  pruefe(`A1 ${L.name}: Kopf, Fuß, Maßstab, Legende liegen wie im Bauplan (5.3, Lage „${L.lage}“)`, f1.aufbau.length === 0, f1.aufbau.join(' | '));
  pruefe(`A1 ${L.name}: Grundstück, Seitenlängen und Etiketten frei von Bedienelementen und ganz im Bild`, f1.frei.length === 0, f1.frei.join(' | '));
  pruefe(`A1 ${L.name}: eingepasstes Grundstück groß genug – längere Seite ≥ 45 % der kürzeren Fensterseite (kleinster Wert ${Math.round(kleinster.anteil * 100)} %, ${kleinster.wo})`, kleinster.anteil >= 0.45);
  pruefe(`A1 ${L.name}: leerer Garten – „Noch nichts eingezeichnet.“ mit „Weiter planen“ mitten im freien Bereich`, f1.leer.length === 0, f1.leer.join(' | '));
  pruefe(`A2 ${L.name}: Name und Unterzeile nicht gekürzt, Texte wie im Bauplan 5.5 – 6 Gärten, beide Stile; bei 4 offenen Vorschlägen die Hinweis-Karte (mit „Prüfen“, höchstens 520 px) in eigener Zeile unter dem Titel`, f2.length === 0 && hinweisGeprueft === 2, f2.join(' | '));
  pruefe(`A6 ${L.name}: Legende mit nur dem, was vorkommt (feste Folge, je ein Symbol), Fuß mit Fläche und „geändert am …“ – 6 Gärten`, f6.length === 0, f6.join(' | '));
  pruefe(`A9 ${L.name}: jeder Knopf ≥ 44 px (Umschalter ≥ 38 px) und mit Namen; der Plan hat seinen Namen für Vorlese-Programme`, f9.length === 0, f9.join(' | '));
  // A13 (und A6): Der Zoom-Hinweis kommt nur mit dem Finger, nur beim
  // ersten Öffnen der Sitzung, nicht über einer Karte oder einem Knopf
  if (L.finger) {
    pruefe(`A13 ${L.name}: beim ersten Öffnen steht „${ZOOM_HINWEIS}“ da, beim dritten Garten nicht mehr`, zoomErst && zoomErst.sichtbar && zoomErst.text === ZOOM_HINWEIS && zoomDanach && !zoomDanach.sichtbar, JSON.stringify({ zoomErst, zoomDanach }));
    pruefe(`A6 ${L.name}: der Zoom-Hinweis liegt im freien Bereich – über keiner Karte und keinem Bedienelement`, zoomErst && zoomErst.sichtbar && zoomErst.karten.length === 0 && zoomErst.knoepfe.length === 0 && zoomErst.imFreien, JSON.stringify(zoomErst));
  } else {
    pruefe(`A13 ${L.name}: mit der Maus kein Zoom-Hinweis`, zoomErst && !zoomErst.sichtbar && zoomDanach && !zoomDanach.sichtbar, JSON.stringify({ zoomErst, zoomDanach }));
  }

  // --- A2: ohne Prüf-Karte kein „Prüfen“ ---------------------------------
  await oeffne(page, 'vorschlaege', { pruefen: false });
  let k = await kopfVermessen(page);
  pruefe(`A2 ${L.name}: kann die App die Prüf-Karte nicht öffnen, steht nur der Hinweis da (kein „Prüfen“)`, k.hinweis && k.hinweis.text === SOLL.vorschlaege.hinweis && k.hinweis.pruefen === false && k.hinweis.unterTitel, JSON.stringify(k.hinweis));

  // --- A2: lange Namen: „…“ nur, wenn der ganze Kopf nicht reicht ----------
  const lang = [];
  for (const name of LANGE_NAMEN) {
    for (const stil of ['skizze', 'sauber']) {
      const fehler = await oeffneMitNamen(page, 'beispiel', name);
      await setzeStil(page, stil);
      k = await kopfVermessen(page);
      const zuLang = k.nameBreite > k.kopfInnen; // länger als der ganze Kopf?
      const ok = !fehler && k.name === name && k.nameGekuerzt === zuLang && !k.unterGekuerzt &&
        (!k.nameGekuerzt || (k.nameSicht >= k.kopfInnen - 1 && k.auslassung === 'ellipsis'));
      lang.push({ ok, text: `${name.slice(0, 14)}… (${stil}): ${k.nameGekuerzt ? '„…“' : 'ganz'}${k.eigeneZeile ? ', eigene Zeile' : ''} – Name ${k.nameBreite} px, sichtbar ${k.nameSicht} px, Kopf ${k.kopfInnen} px` });
      if (name === LANGE_NAMEN[2] && stil === 'skizze') await foto(page, `${L.kurz}-langer-name`);
    }
  }
  await setzeStil(page, 'skizze');
  pruefe(`A2 ${L.name}: lange Namen – „…“ nur, wenn der Name länger ist als der ganze Kopf; sonst steht er ganz da (unter „‹ Zurück“, wenn nötig)`, lang.every((x) => x.ok), lang.filter((x) => !x.ok).map((x) => x.text).join(' | '));
  notiere(`${L.name}, lange Namen: ${lang.map((x) => x.text).join(' | ')}`);

  // --- Karten: Steckbrief und Legende (A9, A6, A3) -----------------------
  await oeffne(page, 'beispiel');
  if (L.lage === 'breit') {
    const kk = await karten(page);
    pruefe(`A6 ${L.name}: die Legende ist von Anfang an offen (Spalte rechts)`, kk.legende && !kk.steckbrief, JSON.stringify(kk));
  }
  await foto(page, `${L.kurz}-a-blatt`);
  const zu9 = [], neben = [];
  for (const id of [HAUS, NACHBARBAUM]) {
    await tippeObjekt(page, 'beispiel', id);
    const kk = await karten(page);
    const zu = await verdeckteKnoepfe(page);
    const klein = zuKleineKnoepfe(await knoepfe(page)); // jetzt auch „×“ der Karte
    if (!kk.steckbrief) zu9.push(`Steckbrief ${id} nicht offen`);
    else if (zu.length || klein.length) zu9.push(`Steckbrief ${id}: ${[...zu, ...klein].join(', ')}`);
    const u = await objektUnterKarte(page, 'beispiel', id);
    if (u.unter) neben.push(`${id} ${JSON.stringify(u)}`);
    if (id === HAUS) await foto(page, `${L.kurz}-b-steckbrief`);
  }
  pruefe(`A3 ${L.name}: das angetippte Objekt (Haus, Nachbarbaum) liegt nicht unter der Karte des Steckbriefs`, neben.length === 0, neben.join(' | '));
  // Legende auf: am Handy geht der Steckbrief zu, am Rechner bleibt er
  if (L.lage !== 'breit') await tippeAuf(page, '.plan-legendeknopf');
  await warte(250);
  let kk = await karten(page);
  if (L.lage === 'breit') pruefe(`A6 ${L.name}: Legende und Steckbrief dürfen nebeneinander stehen (breit)`, kk.legende && kk.steckbrief, JSON.stringify(kk));
  else pruefe(`A6 ${L.name}: die Legende geht auf, der Steckbrief zu (am Handy nie beide zugleich)`, kk.legende && !kk.steckbrief, JSON.stringify(kk));
  const zu = await verdeckteKnoepfe(page);
  const klein = zuKleineKnoepfe(await knoepfe(page));
  if (zu.length || klein.length) zu9.push(`Legende: ${[...zu, ...klein].join(', ')}`);
  pruefe(`A9 ${L.name}: mit offenem Steckbrief (Haus, Nachbarbaum) und offener Legende bleiben „‹ Zurück“, Skizze, Sauber und der Legende-Knopf antippbar; auch „×“ der Karten ist ≥ 44 px und hat einen Namen`, zu9.length === 0, zu9.join(' | '));
  const lg = await legendeVermessen(page);
  pruefe(`A6 ${L.name}: Legende vollständig, kein Name abgeschnitten, Fuß „${SOLL.beispiel.fuss[0]}“`, JSON.stringify(lg.eintraege) === JSON.stringify(SOLL.beispiel.legende) && lg.abgeschnitten.length === 0 && JSON.stringify(lg.fuss) === JSON.stringify(SOLL.beispiel.fuss), JSON.stringify({ eintraege: lg.eintraege.length, abgeschnitten: lg.abgeschnitten, fuss: lg.fuss }));
  await foto(page, `${L.kurz}-c-legende`);
  // Rollen: quer muss die Legende rollen – mit dem Finger (ein Zug nach
  // oben) bzw. dem Mausrad
  if (lg.rollt || L.lage === 'quer') {
    if (L.finger) await ziehe(page, lg.punkt.x, lg.punkt.y, 0, -120, 600);
    else { await page.mouse.move(lg.punkt.x, lg.punkt.y); await page.mouse.wheel(0, 160); }
    await warte(400);
    const nach = await legendeVermessen(page);
    const ende = await page.evaluate(() => { const l = document.querySelector('.plan-legende'); l.scrollTop = l.scrollHeight; const k = l.getBoundingClientRect(), f = l.querySelector('.plan-legende__fuss').getBoundingClientRect(); return f.bottom <= k.bottom + 0.5; });
    pruefe(`A6 ${L.name}: die Legende rollt (${L.finger ? 'Finger' : 'Mausrad'}) – bis zum Fuß`, lg.rollt && lg.overflowY === 'auto' && lg.touchAction === 'pan-y' && nach.scrollTop > lg.scrollTop && ende, JSON.stringify({ rollt: lg.rollt, overflowY: lg.overflowY, touchAction: lg.touchAction, vorher: lg.scrollTop, nachher: nach.scrollTop, ende }));
  }
  if (L.lage !== 'breit') {
    // Tipp auf ein Objekt, das neben der Legende zu sehen ist: die Legende
    // geht zu, der Steckbrief auf
    await tippeSichtbaresObjekt(page, 'beispiel');
    kk = await karten(page);
    pruefe(`A6 ${L.name}: ein Tipp auf den Plan öffnet den Steckbrief und schließt die Legende (nie beide zugleich)`, kk.steckbrief && !kk.legende, JSON.stringify(kk));
  }
  // Sauber
  await setzeStil(page, 'sauber');
  await foto(page, `${L.kurz}-d-sauber`);
  await setzeStil(page, 'skizze');

  // --- A16: Etiketten mit Emoji (beide Stile) ----------------------------
  await oeffne(page, 'beispiel-emoji');
  for (const stil of ['skizze', 'sauber']) {
    await setzeStil(page, stil);
    const e = await etikettenImBrowser(page);
    const z = await zustand(page);
    const emoji = z.etiketten.gesetzt.find((x) => x.text.startsWith('\u{1F1E9}\u{1F1EA}'));
    if (emoji) emojiGesetzt[stil].push(L.name);
    const imDom = !emoji || e.texte.includes(emoji.text);
    pruefe(`A16 ${L.name} (${stil}): Etiketten und Seitenlängen überdecken sich auch nach getBBox() nicht und bleiben im freien Bereich (${e.anzahl} Texte${emoji ? ', mit dem Emoji-Etikett' : ''})`, e.anzahl > 0 && e.paare.length === 0 && e.raus.length === 0 && imDom, `Überdeckung: ${e.paare.slice(0, 3).join('; ')} | außerhalb: ${e.raus.slice(0, 3).join('; ')} | Emoji im Bild: ${imDom}`);
    await foto(page, `${L.kurz}-emoji-${stil}`);
  }
  await setzeStil(page, 'skizze');

  // --- A16 (Prüfung D): Grundstücke mit Innenecken (Nische, Stufen,
  // Versatz – dort stießen die Seitenlängen zusammen) und Beete mit Namen in
  // anderen Schriften (Russisch, Chinesisch, Ziffern im Kästchen – sie waren
  // breiter gezeichnet als geschätzt) -------------------------------------
  const weitere = [];
  let texteWeitere = 0;
  for (const key of ['nische', 'treppe', 'versatz', 'namen-russisch', 'namen-chinesisch', 'namen-tasten']) {
    await oeffne(page, key);
    for (const stil of ['skizze', 'sauber']) {
      await setzeStil(page, stil);
      const e = await etikettenImBrowser(page);
      texteWeitere += e.anzahl;
      if (e.paare.length || e.raus.length) weitere.push(`${key} (${stil}): ${[...e.paare, ...e.raus.map((t) => '„' + t + '“ außerhalb')].slice(0, 3).join('; ')}`);
      if (key === 'nische' || key === 'namen-chinesisch') await foto(page, `${L.kurz}-d-${key}-${stil}`);
    }
    await setzeStil(page, 'skizze');
  }
  pruefe(`A16 ${L.name}: auch an Innenecken (Nische, Stufen, Versatz) und mit Namen auf Russisch, Chinesisch und mit Ziffern im Kästchen überdeckt sich nach getBBox() nichts, alles bleibt im freien Bereich (${texteWeitere} Texte, beide Stile)`, weitere.length === 0 && texteWeitere > 50, weitere.join(' | '));
}

// =========================================================================
// Teil 2 – Steckbriefe (A3, Sollwerte wie P14 in tests/plandaten.test.mjs)
// =========================================================================
const STECKBRIEFE = [
  ['beispiel', HAUS, 'haus', 'Haus aus dem Kataster', { titel: 'Haus', typ: '', zeilen: [['Fläche', '110 m²'], ['Herkunft', 'aus dem Kataster (Stand 15.10.2024)'], ['Im Kataster', 'Wohnhaus']] }],
  ['beispiel', GARAGE, 'garage', 'Garage aus dem Kataster', { titel: 'Garage', typ: '', zeilen: [['Fläche', '33 m²'], ['Herkunft', 'aus dem Kataster (Stand 15.10.2024)'], ['Im Kataster', 'Gebäude zum Parken']] }],
  ['beispiel', BAUM_HOEHE, 'baum', 'Baum aus dem Höhenmodell', { titel: 'Baum', typ: '', zeilen: [['Krone', 'Ø 5,2 m'], ['Höhe', 'etwa 9,5 m'], ['Herkunft', 'aus dem Höhenmodell (Stand 29.06.2024)']] }],
  ['beispiel', NACHBARBAUM, 'nachbarbaum', 'Nachbarbaum', { titel: 'Nachbarbaum', typ: '', zeilen: [['Krone', 'Ø 7,2 m'], ['Höhe', 'etwa 12 m'], ['', 'Der Stamm steht beim Nachbarn, die Krone ragt herein.'], ['Herkunft', 'aus dem Höhenmodell (Stand 29.06.2024)']] }],
  ['beispiel', HECKE, 'hecke', 'Hecke', { titel: 'Hecke', typ: '', zeilen: [['Länge', '21 m'], ['Höhe', 'etwa 1,8 m'], ['Breite', '0,9 m'], ['Herkunft', 'aus dem Höhenmodell (Stand 29.06.2024)']] }],
  ['beispiel', 'offen', 'offen', 'noch offener Rest', { titel: 'Noch offen', typ: '', zeilen: [['Fläche', '134 m²'], ['', 'Hier ist noch nichts eingezeichnet.']] }],
  ['hof', 'gross-rest', 'rasen', 'Rest-Rasen', { titel: 'Rasen', typ: '', zeilen: [['Fläche', '6.735 m²'], ['', 'Füllt den freien Rest des Grundstücks und passt sich selbst an.']] }],
];
const auswahlMarke = (page) => page.evaluate(() => {
  const p = document.querySelector('.plan-auswahl [stroke]');
  return p ? { farbe: p.getAttribute('stroke'), gestrichelt: p.hasAttribute('stroke-dasharray') || p.getAttribute('stroke-opacity') !== null } : null;
});
async function teilSteckbriefe(page) {
  const L = page.L;
  let offenerGarten = null;
  for (const [key, id, symbol, was, soll] of STECKBRIEFE) {
    if (offenerGarten !== key) { await oeffne(page, key); offenerGarten = key; }
    await tippeObjekt(page, key, id);
    const sb = await steckbrief(page);
    const z = await zustand(page);
    const marke = await auswahlMarke(page);
    const gleich = sb && JSON.stringify({ titel: sb.titel, typ: sb.typ, zeilen: sb.zeilen }) === JSON.stringify(soll);
    pruefe(`A3 ${L.name}: Steckbrief ${was} – ${soll.zeilen.map(([n, w]) => (n ? `${n} ${w}` : `„${w}“`)).join(', ')}`, gleich && z.wahl === id && sb.symbol === symbol && marke && marke.farbe === '#16a34a' && marke.gestrichelt, JSON.stringify({ sb, wahl: z.wahl, marke }));
  }
  // Ein Tipp daneben (auf Papier, wo nichts liegt) schließt den Steckbrief
  const p = await leererPunkt(page, offenerGarten);
  if (!p) { pruefe(`A3 ${L.name}: ein Tipp daneben schließt den Steckbrief`, false, 'kein freier Punkt gefunden'); return; }
  await tippe(page, p.x, p.y);
  await warte(250);
  const k = await karten(page);
  pruefe(`A3 ${L.name}: ein Tipp daneben (wo nichts liegt) schließt den Steckbrief samt Markierung`, k.offen && !k.steckbrief && (await zustand(page)).wahl === null && !(await auswahlMarke(page)), JSON.stringify({ ...k, punkt: p }));
}

// =========================================================================
// Teil 3 – Zoomen mit zwei Fingern (A4), Zoom-Hinweis (A6, A13)
// =========================================================================
async function teilZoomen(page, { hinweis = true } = {}) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  if (hinweis) {
    const h = await zoomHinweis(page);
    pruefe(`A13 ${L.name}: beim ersten Öffnen mit dem Finger steht „${ZOOM_HINWEIS}“ da`, h.sichtbar && h.text === ZOOM_HINWEIS, JSON.stringify(h));
  }
  const z0 = await zustand(page);
  const g0 = z0.grundstueckPx, cx = (g0.x1 + g0.x2) / 2, cy = (g0.y1 + g0.y2) / 2;
  await zweiFinger(page, cx, cy, 50, 160);
  if (hinweis) pruefe(`A6 ${L.name}: der Zoom-Hinweis ist nach dem ersten Berühren des Plans weg`, !(await zoomHinweis(page)).sichtbar);
  let z = await zustand(page);
  const faktor = z.ansicht.s / z0.fit.s;
  pruefe(`A4 ${L.name}: zwei Finger von 50 auf 160 px Abstand – Maßstab × 3,2 ± 0,2 (gemessen × ${faktor.toFixed(2)})`, Math.abs(faktor - 3.2) <= 0.2 && z.selbstVerschoben);
  const neu = z0.etiketten.weggelassen.filter((id) => z.etiketten.gesetzt.some((e) => e.id === id));
  pruefe(`A4 ${L.name}: nach dem Zoomen steht ein Etikett, das eingepasst keinen Platz hatte`, neu.length > 0, `neu: ${z.etiketten.gesetzt.filter((e) => neu.includes(e.id)).map((e) => e.text).join(', ')}`);
  let mitte = await mitteUeberGrundstueck(page, 'beispiel');
  pruefe(`A4 ${L.name}: nach dem Zoomen liegt die Bildmitte über dem Grundstück`, mitte.drin || mitte.abstand <= 0.01, JSON.stringify(mitte));
  const a = await aufbau(page);
  pruefe(`A4 ${L.name}: „Einpassen“ erscheint – an seinem Platz (Bauplan 5.3)`, !!a.einpassen && abweichungenVon53(a, L.lage).length === 0, JSON.stringify(abweichungenVon53(a, L.lage)));
  await foto(page, `${L.kurz}-e-gezoomt`);

  // Grenze: weit hineinzoomen. In der Geste darf es etwas darüber hinaus
  // (bis × 1,15), nach dem Loslassen federt es auf max(6 × eingepasst, 80 px/m)
  // (Die Finger bleiben im freien Bereich: höchstens so weit gespreizt, wie
  // er breit ist.)
  const spreiz = Math.min(300, z.breite - z.frei.links - z.frei.rechts - 20);
  for (let i = 0; i < 3; i++) await zweiFinger(page, cx, cy, 40, spreiz);
  await zweiFinger(page, cx, cy, 40, spreiz, { loslassen: false });
  const inDerGeste = await zustand(page);
  await fingerHoch(page);
  z = await zustand(page);
  const sMaxSoll = Math.max(6 * z.fit.s, 80);
  const sGeste = inDerGeste.ansicht.s * inDerGeste.css.k;
  pruefe(`A4 ${L.name}: Grenze max(6 × eingepasst, 80 px/m) = ${sMaxSoll.toFixed(1)} px/m – in der Geste etwas darüber (${sGeste.toFixed(1)}), danach federt es zurück (${z.ansicht.s.toFixed(1)})`, Math.abs(z.sMax - sMaxSoll) < 1e-9 && Math.abs(z.ansicht.s - sMaxSoll) < 1e-6 && sGeste > sMaxSoll && sGeste <= 1.15 * sMaxSoll + 1e-6);
  mitte = await mitteUeberGrundstueck(page, 'beispiel');
  pruefe(`A4 ${L.name}: ganz hineingezoomt liegt die Bildmitte über dem Grundstück`, mitte.drin || mitte.abstand <= 0.01, JSON.stringify(mitte));

  // Die Bildmitte bleibt über dem Grundstück – auch wenn man den Plan weit
  // wegschiebt (in alle vier Richtungen, je fünfmal 300 px)
  // (Jeder Zug bleibt im freien Bereich – dort liegt nur der Plan; so
  // viele Züge, dass zusammen mehr als der ganze gezeichnete Rahmen samt
  // Umgebung geschoben ist – von jedem Rand bis über den anderen hinaus.)
  const weg = [];
  const fx = (z.frei.links + z.breite - z.frei.rechts) / 2, fy = (z.frei.oben + z.hoehe - z.frei.unten) / 2;
  const zugX = Math.min(280, 0.8 * (z.breite - z.frei.links - z.frei.rechts)), zugY = Math.min(280, 0.8 * (z.hoehe - z.frei.oben - z.frei.unten));
  const weitX = z.rahmenPx.x2 - z.rahmenPx.x1 + 300, weitY = z.rahmenPx.y2 - z.rahmenPx.y1 + 300;
  for (const [rx, ry, name] of [[-1, 0, 'nach links'], [1, 0, 'nach rechts'], [0, -1, 'nach oben'], [0, 1, 'nach unten']]) {
    const d = rx ? zugX : zugY;
    for (let i = 0; i < Math.ceil((rx ? weitX : weitY) / d); i++) await ziehe(page, fx - (rx * d) / 2, fy - (ry * d) / 2, rx * d, ry * d, 1500);
    const m = await mitteUeberGrundstueck(page, 'beispiel');
    if (!(m.drin || m.abstand <= 0.01)) weg.push(`${name}: Mitte ${m.mitte.join(' / ')} m, ${m.abstand} m neben dem Grundstück`);
  }
  pruefe(`A4 ${L.name}: weit weggeschoben (in alle vier Richtungen) bleibt die Bildmitte über dem Grundstück`, weg.length === 0, weg.join(' | '));

  // Unter „eingepasst“ verkleinern: In der Geste etwas kleiner (bis × 0,85),
  // nach dem Loslassen federt es zurück auf „eingepasst“
  for (let i = 0; i < 4; i++) await zweiFinger(page, cx, cy, spreiz, 40);
  await zweiFinger(page, cx, cy, spreiz, 40, { loslassen: false });
  const klein = await zustand(page);
  await fingerHoch(page);
  z = await zustand(page);
  const sKlein = klein.ansicht.s * klein.css.k;
  const einpassenWeg = await page.evaluate(() => document.querySelector('.plan-einpassen').hidden);
  pruefe(`A4 ${L.name}: unter „eingepasst“ verkleinert (in der Geste ${(sKlein / z.fit.s).toFixed(2)} × eingepasst) federt es zurück – eingepasst, ohne „Einpassen“`, eingepasst(z) && sKlein < z.fit.s && sKlein >= 0.85 * z.fit.s - 1e-6 && einpassenWeg);

  // Woanders hineinzoomen (in einer Ecke) – danach „Einpassen“
  await zweiFinger(page, z.frei.links + 70, z.frei.oben + 70, 40, 120);
  mitte = await mitteUeberGrundstueck(page, 'beispiel');
  pruefe(`A4 ${L.name}: in einer Ecke hineingezoomt – die Bildmitte liegt über dem Grundstück`, mitte.drin || mitte.abstand <= 0.01, JSON.stringify(mitte));
  await tippeAuf(page, '.plan-einpassen');
  await warte(250);
  z = await zustand(page);
  pruefe(`A4 ${L.name}: „Einpassen“ zeigt wieder das ganze Grundstück und geht weg`, eingepasst(z) && (await page.evaluate(() => document.querySelector('.plan-einpassen').hidden)));
}

// A13 im Einzelnen (iPhone 13): einmal je Sitzung, nach 2,4 s von selbst
// weg, nach dem Neuladen der Seite (neue Sitzung) wieder da; eine Karte
// lässt ihn verschwinden (A6)
async function teilZoomHinweis(page) {
  const L = page.L;
  // (Die Seite misst selbst, wie lange er steht – so zählt nicht mit, wie
  // lange der Test für seine Fragen an die Seite braucht.)
  const steht = await page.evaluate(async () => {
    await window.planSeite.oeffne('beispiel');
    const da = () => { const m = document.querySelector('.plan-meldung'); return !m.hidden && m.getClientRects().length > 0; };
    const t0 = performance.now();
    if (!da()) return 0;
    while (da() && performance.now() - t0 < 6000) await new Promise((weiter) => setTimeout(weiter, 20));
    return Math.round(performance.now() - t0);
  });
  pruefe(`A13 ${L.name}: der Zoom-Hinweis steht da und geht nach etwa 2,4 s von selbst (${steht} ms – nach 1,2 s noch da, nach 2,7 s weg)`, steht > 1200 && steht < 2700);
  let h;
  await esc(page);
  await oeffne(page, 'gebaeude');
  pruefe(`A13 ${L.name}: in derselben Sitzung kein zweites Mal`, !(await zoomHinweis(page)).sichtbar);
  await esc(page);
  // Neuladen = neue Sitzung (die Seite merkt sich nichts im Speicher)
  await ladeSeite(page);
  await oeffne(page, 'beispiel');
  h = await zoomHinweis(page);
  pruefe(`A13 ${L.name}: nach dem Neuladen (neue Sitzung) wieder da`, h.sichtbar && h.text === ZOOM_HINWEIS, JSON.stringify(h));
  await tippeAuf(page, '.plan-legendeknopf');
  await warte(250);
  const k = await karten(page);
  h = await zoomHinweis(page);
  pruefe(`A6 ${L.name}: geht eine Karte auf (Legende), ist der Zoom-Hinweis weg – er liegt nie über einer Karte`, k.legende && !h.sichtbar, JSON.stringify({ k, h }));
}

// Tablet quer mit Finger (Lage „breit“): Die Legende ist von Anfang an
// offen – der Zoom-Hinweis darf trotzdem nicht über ihr liegen (A6, A13)
async function teilTablet(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const z = await zustand(page), k = await karten(page), h = await zoomHinweis(page);
  pruefe(`A6/A13 ${L.name}: Lage breit, Legende offen, der Zoom-Hinweis steht da – nicht über der Legende, nicht über einem Knopf, im freien Bereich`, z.lage === 'breit' && k.legende && h.sichtbar && h.karten.length === 0 && h.knoepfe.length === 0 && h.imFreien, JSON.stringify({ lage: z.lage, k, h }));
}

// =========================================================================
// Teil 4 – Ziehen nach dem Zoomen (A4b; iPhone 13 mit Pixeldichte 3 wie in
// der Messung des Bauplans, 1.3)
// =========================================================================
async function teilZiehen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const z0 = await zustand(page);
  const g0 = z0.grundstueckPx;
  await zweiFinger(page, (g0.x1 + g0.x2) / 2, (g0.y1 + g0.y2) / 2, 50, 160);
  let z = await zustand(page);
  pruefe(`A4b ${L.name}: 3,2-fach gezoomt (× ${(z.ansicht.s / z.fit.s).toFixed(2)})`, Math.abs(z.ansicht.s / z.fit.s - 3.2) <= 0.2);
  for (const v of [300, 1000]) {
    const m = await besterVersuch(async (versuch) => {
      if (versuch > 1) await ziehe(page, 400, 480, -300, 0, 2000); // zurück für den nächsten Versuch
      return ziehe(page, 100, 480, 300, 0, v, { messen: true });
    }, (mm) => mm.frei === 0 && mm.pause <= 60 && mm.bilder > 5);
    const n = await zustand(page);
    const f = n.frei;
    const raus = n.etiketten.gesetzt.filter((e) => e.box.x1 < f.links - 0.5 || e.box.x2 > n.breite - f.rechts + 0.5 || e.box.y1 < f.oben - 0.5 || e.box.y2 > n.hoehe - f.unten + 0.5);
    notiere(`${L.name}, Zug 300 px mit ${v} px/s: ${m.bilder} Bilder, breitester Streifen ohne Plan ${m.frei} px, längste Pause ${m.pause} ms (${m.beiPause}), ${m.imZug} Zeichnungen schon im Zug (Rechnen je ${m.rechnen.join(', ') || '–'} ms), Last der Maschine ${require('os').loadavg()[0].toFixed(2)} bei ${require('os').cpus().length} Kernen`);
    pruefe(`A4b ${L.name}: ein Finger zieht 300 px mit ${v} px/s – in keinem Bild ein Streifen ohne Plan (${m.frei} px), längste Pause zwischen zwei Bildern ≤ 60 ms (${m.pause} ms)`, m.frei === 0 && m.pause <= 60 && m.bilder > 5);
    pruefe(`A4b ${L.name}: nach dem Loslassen (${v} px/s) sind die Etiketten neu gesetzt – alle im freien Bereich`, n.etikettenNeu === true && n.zeichnungen > z.zeichnungen && raus.length === 0, JSON.stringify({ etikettenNeu: n.etikettenNeu, zeichnungen: [z.zeichnungen, n.zeichnungen], raus: raus.map((e) => e.text) }));
    await ziehe(page, 400, 480, -300, 0, 2000); // zurück für den nächsten Zug
    z = await zustand(page);
  }
}

// =========================================================================
// Teil 5 – Rechner: Mausrad, + und −, Ziehen (A5); Zeiten (A12)
// =========================================================================
async function teilRechner(page, { zeiten = true } = {}) {
  const L = page.L;
  // A12: vom Klick auf „Plan ansehen“ bis zum fertigen Blatt – das erste Mal
  // mit Laden des Bausteins (wie das erste „Plan ansehen“ in der App), dann
  // noch einmal. (Was andere Programme dem Browser gerade wegnehmen, ist
  // herausgerechnet, und der beste Versuch zählt – siehe geduld.cjs.)
  let mausHinweis = false;
  const { erstes, zweites, eng } = await besterVersuch((versuch) => aufFrischerSeite(page, versuch, async (seite) => {
    const vorher = await gedraenge(seite);
    const a = await seite.evaluate(OEFFNEN_MESSEN, 'beispiel');
    mausHinweis = mausHinweis || (await zoomHinweis(seite)).sichtbar;
    await esc(seite);
    const b = await seite.evaluate(OEFFNEN_MESSEN, 'beispiel');
    const g = (vorher + await gedraenge(seite)) / 2;
    return { erstes: Math.round(a / g), zweites: Math.round(b / g), eng: g };
  }), (m) => !zeiten || (m.erstes <= 500 && m.zweites <= 500));
  pruefe(`A13 ${L.name}: mit der Maus kein Zoom-Hinweis`, !mausHinweis);
  if (zeiten) {
    notiere(`${L.name}: Öffnen bis zum fertigen Blatt (Beispielgarten) – erstes Mal ${erstes} ms (mit Laden des Bausteins), zweites Mal ${zweites} ms (Gedränge auf dem Rechner ${eng.toFixed(1)}-fach, herausgerechnet)`);
    pruefe(`A12 ${L.name}: Öffnen bis zum fertigen Blatt (Beispielgarten) ≤ 500 ms – erstes Mal ${erstes} ms, zweites Mal ${zweites} ms`, erstes <= 500 && zweites <= 500);
  }

  // A5: Mausrad – der Punkt unter der Maus bleibt stehen; je Rastung 1,2
  let z = await zustand(page);
  const g = z.grundstueckPx;
  const mx = g.x1 * 0.7 + g.x2 * 0.3, my = g.y1 * 0.4 + g.y2 * 0.6;
  const unter = (zz) => [(mx - zz.ansicht.ox) / zz.ansicht.s, (zz.ansicht.oy - my) / zz.ansicht.s];
  const vorher = unter(z);
  await page.mouse.move(mx, my);
  // (Chromium liefert hier je Rad-Schritt nicht immer deltaY = 100 – geprüft
  // wird darum gegen das, was wirklich ankommt: 1,2 je 100 Bildpunkte, so
  // rechnet planansicht.js eine Rastung.)
  await page.evaluate(() => { window.__rad = 0; document.addEventListener('wheel', (e) => { window.__rad += e.deltaY; }, { capture: true, passive: true }); });
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -100); await warte(30); }
  await warte(450);
  z = await zustand(page);
  const summe = await page.evaluate(() => window.__rad);
  const erwartet = 1.2 ** (-summe / 100);
  const nachher = unter(z);
  const versatz = Math.hypot(nachher[0] - vorher[0], nachher[1] - vorher[1]);
  pruefe(`A5 ${L.name}: Mausrad – der Punkt unter der Maus bleibt stehen (Versatz ${versatz.toFixed(3)} m ≤ 0,05 m), 1,2 je Rastung (× ${(z.ansicht.s / z.fit.s).toFixed(3)}, erwartet × ${erwartet.toFixed(3)})`, versatz <= 0.05 && Math.abs(z.ansicht.s / z.fit.s - erwartet) < 0.01 && summe < 0);
  // + und − (Tasten) – um die Mitte, je 1,5
  const s0 = z.ansicht.s;
  await page.keyboard.press('+'); await warte(200);
  const s1 = (await zustand(page)).ansicht.s;
  await page.keyboard.press('-'); await warte(200);
  const s2 = (await zustand(page)).ansicht.s;
  pruefe(`A5 ${L.name}: Tasten + und − zoomen je um 1,5 (${s0.toFixed(2)} → ${s1.toFixed(2)} → ${s2.toFixed(2)} px/m)`, Math.abs(s1 / s0 - 1.5) < 1e-6 && Math.abs(s2 - s0) < 1e-6);
  if (L.lage === 'breit') {
    await page.click('.plan-zoom [aria-label="Vergrößern"]'); await warte(200);
    const s3 = (await zustand(page)).ansicht.s;
    await page.click('.plan-zoom [aria-label="Verkleinern"]'); await warte(200);
    const s4 = (await zustand(page)).ansicht.s;
    pruefe(`A5 ${L.name}: Knöpfe + und − zoomen ebenso`, Math.abs(s3 / s0 - 1.5) < 1e-6 && Math.abs(s4 - s0) < 1e-6, `${s3.toFixed(2)} / ${s4.toFixed(2)}`);
  }
  // Ziehen mit der Maus verschiebt genau so weit wie die Maus
  await page.keyboard.press('+'); await warte(200);
  z = await zustand(page);
  const fx = (z.frei.links + z.breite - z.frei.rechts) / 2, fy = (z.frei.oben + z.hoehe - z.frei.unten) / 2;
  await mausZieht(page, fx - 40, fy - 25, 80, 50);
  const z2 = await zustand(page);
  pruefe(`A5 ${L.name}: Ziehen mit der Maus verschiebt den Plan genau mit (80 / 50 px)`, Math.abs(z2.ansicht.ox - z.ansicht.ox - 80) < 0.5 && Math.abs(z2.ansicht.oy - z.ansicht.oy - 50) < 0.5 && Math.abs(z2.ansicht.s - z.ansicht.s) < 1e-9, `${(z2.ansicht.ox - z.ansicht.ox).toFixed(1)} / ${(z2.ansicht.oy - z.ansicht.oy).toFixed(1)} px`);
  // Ein Klick mit 2 px Wackeln bleibt ein Klick (er wählt aus); ab 3 px ist
  // es ein Zug (Bauplan 4.6) – er verschiebt den gezoomten Plan und wählt
  // nichts. (Eingepasst federt jeder Zug zurück: Dort ist ohnehin alles zu
  // sehen.)
  const p = await punktVon(page, 'beispiel', HAUS);
  await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(p.x + 2, p.y); await page.mouse.up();
  await warte(250);
  const klick = await zustand(page);
  await page.keyboard.press('Escape'); await warte(200);
  const vorZug = await zustand(page);
  const q = await punktVon(page, 'beispiel', HAUS);
  await page.mouse.move(q.x, q.y); await page.mouse.down(); await page.mouse.move(q.x + 4, q.y, { steps: 2 }); await page.mouse.up();
  await warte(300);
  const zug = await zustand(page);
  pruefe(`A5 ${L.name}: ein Klick mit 2 px Wackeln wählt das Haus aus; mit 4 px ist es ein Zug (verschiebt um 4 px, wählt nichts)`, klick.wahl === HAUS && vorZug.selbstVerschoben && zug.wahl === null && Math.abs(zug.ansicht.ox - vorZug.ansicht.ox - 4) < 0.5, JSON.stringify({ klick: klick.wahl, zug: zug.wahl, dx: zug.ansicht.ox - vorZug.ansicht.ox }));
  if (!zeiten) return;

  // A12: großer und riesiger Garten (Skizze) bis zum Bild
  await zeitenGrosserGaerten(page);
}
async function zeitenGrosserGaerten(page) {
  const L = page.L;
  for (const [key, grenze, was] of [['gross', 1500, 'großer Garten (95 × 95 m, 300 Objekte)'], ['riesig', 2000, 'riesiger Garten (200 × 200 m, 1000 Objekte)']]) {
    const t = await besterVersuch((versuch) => aufFrischerSeite(page, versuch, async (seite) => {
      if (!(await istOffen(seite))) await oeffne(seite, 'beispiel'); // (den Baustein laden – nicht mitgemessen)
      await seite.evaluate(() => window.planSeite.baustein().schliessePlan());
      await warte(400);
      await seite.evaluate((k) => { window.planSeite.garten(k); }, key); // den Garten erzeugen (nicht mitgemessen)
      const vorher = await gedraenge(seite);
      const m = await seite.evaluate(async (k) => {
        const t0 = performance.now();
        const meldung = await window.planSeite.oeffne(k);
        await new Promise((w) => requestAnimationFrame(() => requestAnimationFrame(w)));
        const z = window.planSeite.zustand();
        return { ms: performance.now() - t0, zeichnen: z ? z.letzteMs : 0, stil: z ? z.stil : null, meldung };
      }, key);
      const eng = (vorher + await gedraenge(seite)) / 2; // (siehe geduld.cjs)
      return { ...m, ms: Math.round(m.ms / eng), zeichnen: Math.round(m.zeichnen / eng), eng };
    }), (m) => m.ms <= grenze);
    notiere(`${L.name}: ${was} (Skizze) bis zum Bild ${t.ms} ms (davon Zeichnen ${t.zeichnen} ms; Gedränge auf dem Rechner ${t.eng.toFixed(1)}-fach, herausgerechnet)`);
    pruefe(`A12 ${L.name}: ${was}, Skizze, bis zum Bild ≤ ${grenze.toLocaleString('de-DE')} ms (${t.ms} ms)`, !t.meldung && t.stil === 'skizze' && t.ms <= grenze);
    await foto(page, `${L.kurz}-${key}`);
  }
}

// =========================================================================
// Teil 6 – Neu zeichnen nach einer Geste (A12; iPhone SE, Skizze)
// -------------------------------------------------------------------------
// Gemessen im Browser: vom Abheben der Finger bis das neu gezeichnete Bild
// gemalt ist (zwei Bilder nach dem Austausch des Plans).
// =========================================================================
async function teilNeuZeichnen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  await page.evaluate(() => {
    window.__geste = null;
    document.addEventListener('pointerup', () => { if (window.__geste && window.__geste.los === null) window.__geste.los = performance.now(); }, { capture: true });
    new MutationObserver(() => {
      const m = window.__geste;
      if (!m || m.los === null || m.geplant) return;
      m.geplant = true;
      requestAnimationFrame(() => requestAnimationFrame(() => { m.fertig = performance.now(); }));
    }).observe(document.querySelector('.plan-plan'), { childList: true });
  });
  const z0 = await zustand(page);
  const g0 = z0.grundstueckPx, cx = (g0.x1 + g0.x2) / 2, cy = (g0.y1 + g0.y2) / 2;
  // (Bis zu fünf Runden: Jede der fünf Gesten muss einmal schnell genug
  // gewesen sein. Das Gedränge auf dem Rechner ist herausgerechnet – siehe
  // geduld.cjs.)
  const zeiten = [Infinity, Infinity, Infinity, Infinity, Infinity];
  await besterVersuch(async (versuch) => {
    if (versuch > 1) { await tippeAuf(page, '.plan-einpassen'); await warte(400); }
    for (let i = 0; i < 5; i++) {
      const eng = await gedraenge(page);
      await page.evaluate(() => { window.__geste = { los: null, geplant: false, fertig: null }; });
      await zweiFinger(page, cx, cy, 100, 130); // je × 1,3 – fünfmal bleibt unter der Grenze
      await page.waitForFunction(() => window.__geste && window.__geste.fertig !== null);
      zeiten[i] = Math.min(zeiten[i], Math.round((await page.evaluate(() => window.__geste.fertig - window.__geste.los)) / eng));
    }
  }, () => Math.max(...zeiten) <= 250);
  const z = await zustand(page);
  notiere(`${L.name}: neu zeichnen nach einer Geste (Skizze): ${zeiten.join(', ')} ms`);
  pruefe(`A12 ${L.name}: neu zeichnen nach einer Geste (Skizze) ≤ 250 ms – fünf Gesten, die langsamste ${Math.max(...zeiten)} ms`, z.stil === 'skizze' && Math.max(...zeiten) <= 250 && z.ansicht.s > z.fit.s * 3, zeiten.join(', '));
}

// =========================================================================
// Teil 7 – Schließen, Esc und Verlauf (A7)
// =========================================================================
const WEGE = ['Knopf „‹ Zurück“', 'Esc', 'history.back()', 'close() von außen', 'schliessePlan()'];
async function schliesseUeber(page, weg) {
  if (weg === WEGE[0]) await tippeAuf(page, '.plan-zurueck');
  else if (weg === WEGE[1]) await page.keyboard.press('Escape');
  else if (weg === WEGE[2]) await page.evaluate(() => history.back());
  else if (weg === WEGE[3]) await page.evaluate(() => document.getElementById('plan').close());
  else await page.evaluate(() => window.planSeite.baustein().schliessePlan());
  await warte(300);
}
async function teilSchliessen(page) {
  const L = page.L;
  const laenge = () => page.evaluate(() => history.length);
  const L0 = await laenge();
  // --- Esc der Reihe nach -------------------------------------------------
  await oeffne(page, 'beispiel');
  const L1 = await laenge();
  if (L.lage === 'breit') {
    // Steckbrief und Legende (Spalte) offen: Esc schließt erst den
    // Steckbrief, dann das Blatt (die Legende ist hier eine Spalte und
    // gehört zum Blatt)
    await tippeObjekt(page, 'beispiel', HAUS);
    const r = [kurzZustand(await karten(page))];
    for (let i = 0; i < 3; i++) { await esc(page); r.push(kurzZustand(await karten(page))); }
    pruefe(`A7 ${L.name}: Steckbrief und Legende offen – dreimal Esc: erst der Steckbrief, dann das Blatt`, r.join(' → ') === 'SL → -L → zu → zu', r.join(' → '));
  } else {
    // Legende auf, dann ein Objekt antippen: Der Steckbrief geht auf, die
    // Legende dabei zu (am Handy ist höchstens eine Karte offen, A6 – so
    // sind hier beide nie zugleich offen). Dreimal Esc: erst der
    // Steckbrief, dann das Blatt – nie zwei auf einmal.
    await tippeAuf(page, '.plan-legendeknopf'); await warte(250);
    const r = [kurzZustand(await karten(page))];
    await tippeSichtbaresObjekt(page, 'beispiel');
    r.push(kurzZustand(await karten(page)));
    for (let i = 0; i < 3; i++) { await esc(page); r.push(kurzZustand(await karten(page))); }
    pruefe(`A7 ${L.name}: Legende auf, dann Steckbrief – dreimal Esc: erst der Steckbrief, dann das Blatt, nie zwei auf einmal`, r.join(' → ') === '-L → S- → -- → zu → zu', r.join(' → '));
    // Nur die Legende offen: Esc schließt erst sie, dann das Blatt
    await oeffne(page, 'beispiel');
    await tippeAuf(page, '.plan-legendeknopf'); await warte(250);
    const r2 = [kurzZustand(await karten(page))];
    for (let i = 0; i < 2; i++) { await esc(page); r2.push(kurzZustand(await karten(page))); }
    pruefe(`A7 ${L.name}: nur die Legende offen – Esc schließt erst die Legende, dann das Blatt`, r2.join(' → ') === '-L → -- → zu', r2.join(' → '));
  }
  pruefe(`A7 ${L.name}: nach dem Schließen mit Esc liegt kein „gruenrissPlan“-Eintrag mehr oben im Verlauf`, !(await karten(page)).eintrag);

  // --- jeder Schließweg, je zweimal -----------------------------------------
  // (Dazu, nach einem Fund der Prüfung nach dem Einmischen der
  // Ruckel-Behebung: Solange das Blatt offen ist, ist die Seite darunter
  // unsichtbar – Klasse „plan-offen“ am <html> –, nach jedem Schließweg
  // wieder zu sehen.)
  const darunter = () => page.evaluate(() => ({ klasse: document.documentElement.classList.contains('plan-offen'), liste: getComputedStyle(document.getElementById('liste')).visibility }));
  const fehler = [];
  const fehlerDarunter = [];
  for (let runde = 1; runde <= 2; runde++) {
    for (const weg of WEGE) {
      await oeffne(page, 'beispiel');
      const auf = await karten(page);
      const aufDarunter = await darunter();
      await schliesseUeber(page, weg);
      const zu = await karten(page);
      const zuDarunter = await darunter();
      if (!(auf.offen && auf.eintrag && !zu.offen && !zu.eintrag)) fehler.push(`${weg} (Runde ${runde}): ${JSON.stringify({ auf, zu })}`);
      if (!(aufDarunter.klasse && aufDarunter.liste === 'hidden' && !zuDarunter.klasse && zuDarunter.liste === 'visible')) fehlerDarunter.push(`${weg} (Runde ${runde}): ${JSON.stringify({ aufDarunter, zuDarunter })}`);
    }
  }
  const L2 = await laenge();
  pruefe(`A7 ${L.name}: jeder Schließweg (Knopf, Esc, history.back(), close() von außen, schliessePlan()) schließt das Blatt und räumt seinen Eintrag im Verlauf ab – je zweimal`, fehler.length === 0, fehler.join(' | '));
  pruefe(`A7 ${L.name}: solange das Blatt offen ist, ist die Seite darunter unsichtbar (Klasse „plan-offen“, die Liste „hidden“) – nach jedem Schließweg wieder zu sehen`, fehlerDarunter.length === 0, fehlerDarunter.join(' | '));
  pruefe(`A7 ${L.name}: history.length wächst nicht – vor dem ersten Öffnen ${L0}, danach ${L1}, nach zehnmal Öffnen und Schließen ${L2}`, L1 === L0 + 1 && L2 === L1);

  // --- Wiederöffnen gleich nach dem Schließen --------------------------------
  // Schließt das Blatt selbst (Knopf, Esc, close() von außen,
  // schliessePlan()), geht es im selben Augenblick wieder auf – ohne Pause.
  // Die Zurück-Taste des Browsers (history.back()) braucht ohnehin einen
  // eigenen Tipp danach.
  const wieder = [];
  for (const weg of WEGE) {
    await oeffne(page, 'beispiel');
    if (weg === 'history.back()') {
      await page.evaluate(() => history.back());
      await oeffne(page, 'gebaeude');
    } else {
      await page.evaluate(async (w) => {
        const dialog = document.getElementById('plan');
        if (w === 'Esc') dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        else if (w === 'close() von außen') dialog.close();
        else if (w === 'schliessePlan()') window.planSeite.baustein().schliessePlan();
        else document.querySelector('.plan-zurueck').click();
        await window.planSeite.oeffne('gebaeude');
      }, weg);
    }
    await warte(500);
    const k = await karten(page);
    const name = await page.evaluate(() => document.querySelector('.plan-titel__name').textContent);
    if (!(k.offen && k.eintrag && name === SOLL.gebaeude.name)) wieder.push(`${weg}: ${JSON.stringify({ ...k, name })}`);
    await esc(page);
  }
  const L3 = await laenge();
  pruefe(`A7 ${L.name}: Wiederöffnen gleich nach dem Schließen (jeder Weg) lässt das Blatt offen – mit eigenem Eintrag im Verlauf`, wieder.length === 0, wieder.join(' | '));
  pruefe(`A7 ${L.name}: … auch danach wächst der Verlauf nicht (${L3}), und kein Eintrag bleibt zurück`, L3 === L1 && !(await karten(page)).eintrag);

  // --- Der Fokus geht zurück auf den Knopf, der das Blatt geöffnet hat -------
  await page.focus('.garten__aktion--plan[data-garten="beispiel"]');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.planSeite.zustand());
  await esc(page);
  pruefe(`A7 ${L.name}: nach dem Schließen hat „Plan ansehen“ wieder den Fokus`, await page.evaluate(() => !!document.activeElement && document.activeElement.dataset.garten === 'beispiel'));

  // --- Schutz vor dem Seitenzoom (Safari) ---------------------------------
  // Den Seitenzoom selbst kann Chromium nicht nachstellen (Bauplan 1.3) –
  // das prüft die Vorschau am iPhone (D7). Hier: Die Gesten-Ereignisse von
  // Safari werden unterdrückt, solange das Blatt offen ist; das ganze Blatt
  // hat touch-action: none, nur die Karten (sie rollen) pan-y.
  await oeffne(page, 'beispiel');
  const schutz = await page.evaluate(() => {
    const ta = (s) => getComputedStyle(document.querySelector(s)).touchAction;
    const gesten = ['gesturestart', 'gesturechange', 'gestureend'].map((art) => { const e = new Event(art, { cancelable: true, bubbles: true }); document.dispatchEvent(e); return e.defaultPrevented; });
    return { gesten, blatt: ta('#plan'), legende: ta('.plan-legende'), steckbrief: ta('.plan-steckbrief') };
  });
  await esc(page);
  const frei = await page.evaluate(() => { const e = new Event('gesturestart', { cancelable: true, bubbles: true }); document.dispatchEvent(e); return !e.defaultPrevented; });
  pruefe(`A7 ${L.name}: solange das Blatt offen ist, sind die Gesten von Safari unterdrückt; das Blatt hat touch-action: none, die Karten pan-y – nach dem Schließen ist alles wieder frei`, schutz.gesten.every(Boolean) && schutz.blatt === 'none' && schutz.legende === 'pan-y' && schutz.steckbrief === 'pan-y' && frei, JSON.stringify({ ...schutz, frei }));
}

// A7 (Fund der Prüfung nach dem Einmischen der Ruckel-Behebung): Geht das
// Blatt mitten in einer Geste zu – die Maus zieht und Esc (Rechner), ein
// Finger zieht oder zwei zoomen und die Zurück-Geste (Handy) –, bleibt von
// der Geste nichts zurück: keine Klasse „plan-zieht“ an der Planfläche und
// keine Verschiebung des Plan-Bilds. Vorher zeigte der Mauszeiger über dem
// Plan beim nächsten Öffnen die greifende Hand („grabbing“ statt „grab“),
// bis der nächste Zug endete.
async function teilSchliessenImZug(page) {
  const L = page.L;
  const flaecheStand = () => page.evaluate(() => {
    const f = document.querySelector('.plan-flaeche');
    return { zieht: f.classList.contains('plan-zieht'), verschiebung: document.querySelector('.plan-bild').style.transform, zeiger: getComputedStyle(f).cursor };
  });
  const faelle = L.finger ? [['ein Finger zieht', 1], ['zwei Finger zoomen', 2]] : [['die Maus zieht', 0]];
  for (const [wie, finger] of faelle) {
    await oeffne(page, 'beispiel');
    await page.keyboard.press('+'); await warte(300); // (hineingezoomt lässt sich der Plan verschieben)
    const z0 = await zustand(page);
    const mx = (z0.frei.links + z0.breite - z0.frei.rechts) / 2, my = (z0.frei.oben + z0.hoehe - z0.frei.unten) / 2;
    const vorher = await flaecheStand();
    let mitten = null;
    if (!finger) {
      await page.mouse.move(mx, my);
      await page.mouse.down();
      for (let i = 1; i <= 5; i++) { await page.mouse.move(mx + i * 20, my); await warte(16); }
      mitten = await flaecheStand();
      await page.keyboard.press('Escape');
      await warte(300);
      await page.mouse.up();
    } else {
      const punkte = (d) => (finger === 1 ? [{ x: mx + d, y: my, id: 1 }] : [{ x: mx - 40 - d / 2, y: my, id: 1 }, { x: mx + 40 + d / 2, y: my, id: 2 }]);
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte(0) });
      for (let i = 1; i <= 6; i++) { await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte(i * 15) }); await warte(20); }
      mitten = await flaecheStand();
      await page.evaluate(() => history.back()); // die Zurück-Geste, während die Finger noch liegen
      await warte(400);
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await warte(300);
    const zu = await flaecheStand();
    const offen = await istOffen(page);
    await oeffne(page, 'beispiel');
    if (!finger) await page.mouse.move(mx, my + 20);
    await warte(150);
    const wieder = await flaecheStand();
    pruefe(`A7 ${L.name}: ${wie}, und das Blatt geht mittendrin zu (${finger ? 'Zurück-Geste' : 'Esc'}) – danach keine Klasse „plan-zieht“, keine Verschiebung des Plan-Bilds; wieder geöffnet zeigt der Mauszeiger über dem Plan „${wieder.zeiger}“ wie vorher (mitten in der Geste: „${mitten.zeiger}“)`, mitten.zieht && !offen && !zu.zieht && zu.verschiebung === '' && !wieder.zieht && wieder.verschiebung === '' && wieder.zeiger === vorher.zeiger, JSON.stringify({ vorher, mitten, zu, offen, wieder }));
    await esc(page);
  }
}

// =========================================================================
// Teil 8 – Drehen und Fenstergröße (A8)
// =========================================================================
async function teilDrehen(page, andere) {
  const L = page.L;
  const erst = { width: L.w, height: L.h };
  const lageVon = (g) => (g.width >= 900 && g.height >= 560 ? 'breit' : g.width > g.height ? 'quer' : 'hochkant');
  // Wie sähe ein frisch geöffnetes Blatt in dieser Größe aus? (Der Vergleich
  // für „neu eingepasst“)
  const frischeAnsicht = async () => {
    await page.evaluate(() => window.planSeite.baustein().schliessePlan());
    await warte(400);
    await oeffne(page, 'beispiel');
    return (await zustand(page)).fit;
  };
  const gleich = (a, b) => Math.abs(a.s - b.s) < 1e-6 && Math.abs(a.ox - b.ox) < 0.5 && Math.abs(a.oy - b.oy) < 0.5;
  await oeffne(page, 'beispiel');
  for (const [groesse, wie] of [[andere, 'gedreht'], [erst, 'zurückgedreht']]) {
    await page.setViewportSize(groesse);
    await warte(700);
    const v = await vermesseBlatt(page);
    const k = await karten(page);
    const fit = v.z.fit;
    const frisch = await frischeAnsicht();
    const soll = lageVon(groesse);
    pruefe(`A8 ${L.name} ${wie} (${groesse.width} × ${groesse.height}): neu eingepasst wie frisch geöffnet, Lage „${soll}“, nichts verdeckt${soll === 'breit' ? ', Legende offen' : ''}`, v.z.lage === soll && eingepasst(v.z) && gleich(fit, frisch) && v.verdeckt.length === 0 && v.raus.length === 0 && k.legende === (soll === 'breit'), JSON.stringify({ lage: v.z.lage, eingepasst: eingepasst(v.z), fit, frisch, verdeckt: v.verdeckt.slice(0, 3), raus: v.raus.slice(0, 3), legende: k.legende }));
  }
  // Selbst gezoomt: Drehen lässt Maßstab und Stelle, wie sie sind
  if (L.finger) {
    const z0 = await zustand(page);
    const g0 = z0.grundstueckPx;
    await zweiFinger(page, (g0.x1 + g0.x2) / 2, (g0.y1 + g0.y2) / 2, 60, 150);
  } else {
    await page.keyboard.press('+'); await warte(250);
  }
  const vor = await zustand(page);
  const mitteVor = mitteInMetern(vor);
  for (const [groesse, wie] of [[andere, 'gedreht'], [erst, 'zurückgedreht']]) {
    await page.setViewportSize(groesse);
    await warte(700);
    const z = await zustand(page);
    const m = mitteInMetern(z);
    const d = Math.hypot(m[0] - mitteVor[0], m[1] - mitteVor[1]);
    pruefe(`A8 ${L.name} selbst gezoomt und ${wie}: der Maßstab bleibt (${z.ansicht.s.toFixed(2)} px/m), dieselbe Stelle steht in der Mitte (${d.toFixed(3)} m daneben), „Einpassen“ steht da`, z.lage === lageVon(groesse) && z.selbstVerschoben && Math.abs(z.ansicht.s - vor.ansicht.s) < 1e-9 && d <= 0.05 && (await page.evaluate(() => !document.querySelector('.plan-einpassen').hidden)), JSON.stringify({ lage: z.lage, s: [vor.ansicht.s, z.ansicht.s], d }));
  }
}

// A8 (Fund der Prüfung nach dem Einmischen der Ruckel-Behebung): Das Handy
// wird gedreht, während ein Finger zieht. Die Geste endet sofort (wie bei
// einem Abbruch durch den Browser): Das Blatt steht gleich in der neuen Lage
// und ist ganz gemalt – auch solange der Finger noch liegt und weiterzieht.
// Vorher zeichnete es bis zum Abheben im alten Format weiter (am iPhone 13
// rechts ein Streifen von 214 Bildpunkten ohne Plan, der Kopf über der
// Zeichnung). Nach dem Abheben öffnet sich kein Steckbrief, und ein neuer
// Zug verschiebt den Plan wie immer. Gemessen wird je gemaltem Bild der
// breiteste Streifen der Planfläche ohne Plan (die Fläche jedes Mal neu –
// sie ändert sich beim Drehen).
async function teilDrehenImZug(page, andere) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  await page.keyboard.press('+'); await warte(300);
  await page.keyboard.press('+'); await warte(300);
  const z0 = await zustand(page);
  const mx = (z0.frei.links + z0.breite - z0.frei.rechts) / 2, my = (z0.frei.oben + z0.hoehe - z0.frei.unten) / 2;
  const messen = () => page.evaluate(() => {
    const m = { laeuft: true, bilder: 0, luecken: 0, max: 0 };
    window.__rand = m;
    const schritt = () => {
      if (!m.laeuft) return;
      const a = document.querySelector('.plan-flaeche').getBoundingClientRect();
      const svg = document.querySelector('.plan-plan svg');
      const b = svg ? svg.getBoundingClientRect() : { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
      const frei = Math.max(0, b.left - a.left, a.right - b.right, b.top - a.top, a.bottom - b.bottom);
      m.bilder++;
      if (frei > 0.5) m.luecken++;
      m.max = Math.max(m.max, frei);
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  });
  const finger = (typ, x, y) => page.cdp.send('Input.dispatchTouchEvent', { type: typ, touchPoints: typ === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await finger('touchStart', mx, my);
  for (let i = 1; i <= 5; i++) { await finger('touchMove', mx + i * 10, my); await warte(16); }
  const vorher = await zustand(page);
  await page.setViewportSize(andere); // gedreht – der Finger liegt noch
  await messen();
  // Der Finger zieht weiter (in der neuen Lage ist die Fläche anders geformt)
  const nx = Math.min(mx + 50, andere.width - 30), ny = Math.min(my, andere.height - 30);
  for (let i = 1; i <= 25; i++) { await finger('touchMove', Math.max(20, nx - i * 8), Math.max(20, ny - i * 4)); await warte(16); }
  const rand = await page.evaluate(() => { window.__rand.laeuft = false; return window.__rand; });
  const imZug = await zustand(page);
  const zieht = await page.evaluate(() => document.querySelector('.plan-flaeche').classList.contains('plan-zieht'));
  await finger('touchEnd');
  await warte(400);
  const danach = await zustand(page);
  const soll = andere.width > andere.height ? 'quer' : 'hochkant';
  pruefe(`A8 ${L.name}: gedreht (${andere.width} × ${andere.height}), während ein Finger zieht – die Geste endet, das Blatt steht gleich in der Lage „${soll}“ (Fläche ${imZug.breite} × ${imZug.hoehe}) und ist ganz gemalt, während der Finger weiterzieht (breitester Streifen ohne Plan ${Math.round(rand.max)} px, ${rand.luecken} von ${rand.bilder} Bildern); nach dem Abheben kein Steckbrief`, vorher.lage !== soll && imZug.lage === soll && imZug.breite === andere.width && !zieht && rand.bilder >= 5 && rand.max <= 0.5 && !danach.steckbrief && danach.wahl === null, JSON.stringify({ rand, lage: [vorher.lage, imZug.lage], flaeche: [imZug.breite, imZug.hoehe], zieht, steckbrief: danach.steckbrief }));
  // Ein neuer Zug verschiebt den Plan wie immer
  const [qx, qy] = [(danach.frei.links + danach.breite - danach.frei.rechts) / 2, (danach.frei.oben + danach.hoehe - danach.frei.unten) / 2];
  await ziehe(page, qx, qy, -50, 30, 600);
  const neu = await zustand(page);
  const weg = Math.hypot(neu.ansicht.ox - danach.ansicht.ox, neu.ansicht.oy - danach.ansicht.oy);
  pruefe(`A8 ${L.name}: … danach verschiebt ein neuer Zug den Plan wie immer (um ${Math.round(weg)} px)`, weg > 40 && !neu.steckbrief, JSON.stringify({ weg, steckbrief: neu.steckbrief }));
  await page.setViewportSize({ width: L.w, height: L.h });
  await warte(400);
}

// =========================================================================
// Teil 9 – Dunkles System (A10): Das Blatt bleibt hell
// =========================================================================
async function teilDunkel(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  // erst der Steckbrief (Garage), dann – am Handy statt seiner – die Legende
  await tippeObjekt(page, 'beispiel', GARAGE);
  const steckbriefFarbe = await page.evaluate(() => getComputedStyle(document.querySelector('.plan-steckbrief')).backgroundColor);
  if (L.lage !== 'breit') { await tippeAuf(page, '.plan-legendeknopf'); await warte(250); }
  const farben = async () => page.evaluate(() => {
    const st = (s) => getComputedStyle(document.querySelector(s));
    const hell = (farbe) => { const [r, g, b] = farbe.match(/\d+(\.\d+)?/g).map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
    return {
      dunkel: matchMedia('(prefers-color-scheme: dark)').matches,
      blatt: st('#plan').backgroundColor, schema: st('#plan').colorScheme,
      legende: st('.plan-legende').backgroundColor, knopf: st('.plan-legendeknopf').backgroundColor,
      papier: document.querySelector('.plan-plan svg .pb-papier').getAttribute('fill'),
      nameHell: hell(st('.plan-titel__name').color), legendeTextHell: hell(st('.plan-legende__text').color),
    };
  });
  const skizze = await farben();
  await foto(page, `${L.kurz}-dunkel-skizze`);
  await setzeStil(page, 'sauber');
  const sauber = await farben();
  await setzeStil(page, 'skizze');
  pruefe(`A10 ${L.name}: dunkles System – Blatt, Karten (Legende, Steckbrief) und Knöpfe bleiben hell, die Schrift dunkel (Skizze und Sauber)`,
    skizze.dunkel && skizze.schema === 'light' && skizze.blatt === 'rgb(245, 239, 224)' && skizze.papier === '#f5efe0' && sauber.blatt === 'rgb(251, 250, 247)' && sauber.papier === '#fbfaf7' &&
    steckbriefFarbe === 'rgb(255, 255, 255)' &&
    [skizze, sauber].every((f) => f.legende === 'rgb(255, 255, 255)' && f.knopf === 'rgb(255, 255, 255)' && f.nameHell < 0.3 && f.legendeTextHell < 0.3),
    JSON.stringify({ skizze, sauber, steckbriefFarbe }));
}

// =========================================================================
// Teil 10 – Schrift (A14): Die Etiketten stehen wirklich in „Caveat
// Variable“ (Skizze) bzw. „Geist Variable“ (Sauber)
// -------------------------------------------------------------------------
// document.fonts.check allein genügt nicht: Es meldet auch dann „ja“, wenn
// eine Schrift gar nicht angemeldet ist. Darum dazu:
//  - Die Schrift ist geladen, und die Etiketten verlangen sie.
//  - Jedes Etikett ist im Browser genau so breit wie derselbe Text in der
//    reinen Schrift, ohne Ersatz (±0,5 %) – es steht also in ihr.
//  - Jedes Etikett ist höchstens so breit, wie die Tabelle der
//    Schriftbreiten (src/schriftmasse.js) schätzt – sonst könnten sich
//    Etiketten überdecken. (Die Tabelle rechnet mit 3 % Zuschlag und ohne
//    Unterschneidung; im Browser ist ein Etikett darum 0,94 bis 0,98 so
//    breit. Unter 0,92 stimmte etwas mit der Tabelle nicht.)
// In der Skizze trennt schon die Breite die Handschrift von jeder
// Ersatzschrift (Caveat höchstens 0,98 der Tabelle, Ersatz ab 1,08); in
// „Sauber“ ist eine Ersatzschrift fast gleich breit wie Geist – dort zeigt
// es der Vergleich mit der reinen Schrift.
// =========================================================================
async function teilSchrift(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  for (const stil of ['skizze', 'sauber']) {
    await setzeStil(page, stil);
    const s = await page.evaluate(async (stil) => {
      const pb = await import('/src/planblatt.js');
      const familie = stil === 'skizze' ? 'Caveat Variable' : 'Geist Variable';
      const flaechen = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === familie);
      const svg = document.querySelector('.plan-plan svg');
      const texte = [...svg.querySelectorAll('.pb-schrift text')].map((t) => {
        const groesse = Number(t.getAttribute('font-size')), gewicht = Number(t.getAttribute('font-weight'));
        // derselbe Text in der reinen Schrift (ohne Ersatzschrift dahinter)
        const rein = t.cloneNode(true);
        rein.setAttribute('font-family', `"${familie}"`);
        t.parentNode.append(rein);
        const breite = t.getComputedTextLength(), reinBreite = rein.getComputedTextLength();
        rein.remove();
        return { text: t.textContent, familie: getComputedStyle(t).fontFamily, wieRein: breite / reinBreite, verhaeltnis: breite / pb.textBreite(t.textContent, stil, [groesse, gewicht]) };
      });
      const name = document.querySelector('.plan-titel__name');
      return {
        familie, geladen: flaechen.some((f) => f.status === 'loaded'), check: document.fonts.check(`500 16px "${familie}"`),
        texte: texte.length, falscheFamilie: texte.filter((t) => !t.familie.startsWith(`"${familie}"`)).map((t) => t.text),
        verhaeltnisse: texte.map((t) => t.verhaeltnis), ausreisser: texte.filter((t) => t.verhaeltnis > 1.0005 || t.verhaeltnis < 0.92).map((t) => `${t.text}: ${t.verhaeltnis.toFixed(3)}`),
        nichtRein: texte.filter((t) => Math.abs(t.wieRein - 1) > 0.005).map((t) => `${t.text}: ${t.wieRein.toFixed(4)}`),
        kopf: getComputedStyle(name).fontFamily,
      };
    }, stil);
    const v = s.verhaeltnisse;
    pruefe(`A14 ${L.name} (${stil}): Etiketten und Kopf in „${s.familie}“ – geladen, verlangt, jedes Etikett so breit wie in der reinen Schrift und höchstens so breit wie geschätzt (Browser ÷ Tabelle ${Math.min(...v).toFixed(3)} … ${Math.max(...v).toFixed(3)}, erlaubt 0,92 … 1,00)`, s.geladen && s.check && s.texte > 0 && s.falscheFamilie.length === 0 && s.nichtRein.length === 0 && s.ausreisser.length === 0 && s.kopf.startsWith(`"${s.familie}"`), JSON.stringify({ geladen: s.geladen, check: s.check, falsch: s.falscheFamilie.slice(0, 3), nichtRein: s.nichtRein.slice(0, 3), ausreisser: s.ausreisser.slice(0, 4), kopf: s.kopf }));
  }
  await setzeStil(page, 'skizze');
}

// =========================================================================
// Teil 11 – Farbsehschwäche (A15): Bildschirmfotos für die Durchsicht
// -------------------------------------------------------------------------
// Legende und Beispielgarten je Stil – normal und mit nachgestellter
// Protanopie, Deuteranopie und Tritanopie (Chromium,
// Emulation.setEmulatedVisionDeficiency). Ob sich alle Typen in Farbe oder
// Symbol unterscheiden, rechnet tests/planblatt.test.mjs (Z12) nach; die
// Bilder sind für die Durchsicht mit der Nutzerin (Vorschau, D7).
// =========================================================================
const SICHTEN = [['none', 'normal'], ['protanopia', 'protanopie'], ['deuteranopia', 'deuteranopie'], ['tritanopia', 'tritanopie']];
async function teilFarbsehschwaeche(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  if (L.lage !== 'breit') { await tippeAuf(page, '.plan-legendeknopf'); await warte(250); }
  const bilder = [];
  for (const stil of ['skizze', 'sauber']) {
    await setzeStil(page, stil);
    if (L.lage !== 'breit' && !(await karten(page)).legende) { await tippeAuf(page, '.plan-legendeknopf'); await warte(250); }
    for (const [art, name] of SICHTEN) {
      await page.cdp.send('Emulation.setEmulatedVisionDeficiency', { type: art });
      await warte(250);
      const datei = path.join(AUSGABE, `planansicht-a15-${L.kurz}-${stil}-${name}.png`);
      const puffer = await page.screenshot({ path: datei });
      bilder.push({ stil, name, datei, puffer });
    }
    await page.cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' });
  }
  await setzeStil(page, 'skizze');
  const verschieden = bilder.filter((b) => b.name !== 'normal').every((b) => !b.puffer.equals(bilder.find((n) => n.stil === b.stil && n.name === 'normal').puffer));
  const k = await karten(page);
  pruefe(`A15 ${L.name}: 8 Bildschirmfotos (Skizze und Sauber; normal, Protanopie, Deuteranopie, Tritanopie) mit Legende und Beispielgarten – die nachgestellten weichen vom normalen ab`, bilder.length === 8 && bilder.every((b) => fs.existsSync(b.datei) && fs.statSync(b.datei).size > 10000) && verschieden && k.legende, bilder.map((b) => path.basename(b.datei)).join(', '));
}

// =========================================================================
// Teil 12 – Funde der Prüfung D (Bedienung): je Fund eine Prüfung, die ohne
// die Behebung scheitert (Belege in entwurf-schritt3/d-behebung.md)
// =========================================================================

// A3: Ein Tipp auf ein Etikett öffnet den Steckbrief seines Objekts – auch
// wenn das Etikett neben dem Objekt steht (vorher öffnete am iPhone 13 bei
// 9 von 11 Etiketten gar keiner oder der des Untergrunds, etwa „Rasen“
// statt „Gartenteich“).
async function teilEtikettAntippen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  await warte(300);
  const z0 = await zustand(page);
  const falsch = [], verschoben = [];
  let getippt = 0, daneben = 0;
  for (const e of z0.etiketten.gesetzt) {
    const cx = (e.box.x1 + e.box.x2) / 2, cy = (e.box.y1 + e.box.y2) / 2;
    // liegt in der Mitte des Etiketts die Planfläche (keine Karte, kein Knopf)?
    const frei = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return !!el && !!el.closest('.plan-flaeche'); }, [cx, cy]);
    if (!frei) continue;
    getippt++;
    if (e.innen === false) daneben++;
    await tippe(page, cx, cy);
    await warte(250);
    const z = await zustand(page);
    const sb = await steckbrief(page);
    if (z.wahl !== e.id || !sb) falsch.push(`„${e.text}“ → ${z.wahl ? `Steckbrief „${sb && sb.titel}“ (${z.wahl})` : 'kein Steckbrief'}`);
    // Steckbrief zu („×“) – der Plan rückt zurück und ist wieder eingepasst
    if (sb) { await tippeAuf(page, '.plan-steckbrief .plan-karte__zu'); await warte(250); }
    const nach = await zustand(page);
    if (!eingepasst(nach)) {
      verschoben.push(`nach „${e.text}“`);
      if (await page.evaluate(() => !document.querySelector('.plan-einpassen').hidden)) { await tippeAuf(page, '.plan-einpassen'); await warte(250); }
    }
  }
  pruefe(`A3 ${L.name}: ein Tipp auf ein Etikett öffnet den Steckbrief seines Objekts – ${getippt} Etiketten, davon ${daneben} neben ihrem Objekt`, falsch.length === 0 && getippt >= 6 && daneben >= 2, falsch.join(' | '));
  pruefe(`A3 ${L.name}: … und nach „×“ ist der Plan jedes Mal wieder eingepasst`, verschoben.length === 0, verschoben.join(' | '));
}

// A4b: Zwei Finger schieben gemeinsam (ohne zu zoomen) – und: zwei Finger
// zoomen, einer hebt ab, der andere zieht weiter. In beiden Fällen kein
// Streifen ohne Plan (vorher: bis 180 px, keine Zeichnung im Zug).
// (CDP kann keinen einzelnen Finger heben – darum der zweite Fall mit
// Zeiger-Ereignissen, die in der Seite erzeugt werden.)
async function zweiFingerZiehen(page, cx, cy, d, dx, v) {
  const punkte = (a) => [{ x: cx - d / 2 + dx * a, y: cy, id: 0 }, { x: cx + d / 2 + dx * a, y: cy, id: 1 }];
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte(0) });
  await warte(40);
  await page.evaluate(MESSUNG_START);
  const t0 = Date.now(), dauer = (Math.abs(dx) / v) * 1000;
  for (;;) {
    const a = Math.min(1, (Date.now() - t0) / dauer);
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte(a) });
    if (a >= 1) break;
    await warte(16);
  }
  await warte(60);
  const m = await page.evaluate(MESSUNG_ENDE);
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await warte(450);
  return m;
}
const FINGER_HEBT_AB = async ({ cx, cy, d0, d1, dx, dauerMs }) => {
  const fl = document.querySelector('.plan-flaeche');
  const w = (ms) => new Promise((r) => setTimeout(r, ms));
  const ev = (typ, id, x, y) => fl.dispatchEvent(new PointerEvent(typ, { pointerId: id, pointerType: 'touch', isPrimary: id === 201, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
  ev('pointerdown', 201, cx - d0 / 2, cy);
  ev('pointerdown', 202, cx + d0 / 2, cy);
  for (let i = 1; i <= 6; i++) { const d = d0 + ((d1 - d0) * i) / 6; ev('pointermove', 201, cx - d / 2, cy); ev('pointermove', 202, cx + d / 2, cy); await w(16); }
  ev('pointerup', 201, cx - d1 / 2, cy); // Finger 1 hebt ab
  await w(30);
  const flR = fl.getBoundingClientRect(), bilder = [];
  let laeuft = true;
  const z0 = window.planSeite.zustand().zeichnungen;
  const schritt = () => { if (!laeuft) return; const r = document.querySelector('.plan-plan svg').getBoundingClientRect(); bilder.push(Math.max(0, r.left - flR.left, flR.right - r.right, r.top - flR.top, flR.bottom - r.bottom)); requestAnimationFrame(schritt); };
  requestAnimationFrame(schritt);
  const x1 = cx + d1 / 2, t0 = performance.now();
  for (;;) { const a = Math.min(1, (performance.now() - t0) / dauerMs); ev('pointermove', 202, x1 + dx * a, cy); if (a >= 1) break; await w(16); }
  await w(60);
  laeuft = false;
  const z = window.planSeite.zustand();
  ev('pointerup', 202, x1 + dx, cy);
  return { bilder: bilder.length, frei: Math.round(Math.max(0, ...bilder)), imZug: z.zeichnungen - z0, k: z.css.k };
};
async function teilZweiFinger(page) {
  const L = page.L;
  // Die Finger bleiben im Fenster: von links nach rechts, in der Mitte der Höhe
  const y = Math.round(L.h * 0.55);
  for (const fall of ['zwei Finger schieben gemeinsam', 'zwei Finger zoomen, einer hebt ab, der andere zieht weiter']) {
    await oeffne(page, 'beispiel');
    const z0 = await zustand(page), g0 = z0.grundstueckPx;
    await zweiFinger(page, (g0.x1 + g0.x2) / 2, (g0.y1 + g0.y2) / 2, 50, 160);
    const z = await zustand(page);
    const schieben = fall.startsWith('zwei Finger schieben');
    const cx = schieben ? 70 : 80, rechts = schieben ? cx + 50 : cx + 53;
    // so weit, wie die Finger im Fenster bleiben (am iPhone 13 weiter als
    // die Kulisse reicht – dann muss schon in der Geste nachgezeichnet werden)
    const dx = Math.min(260, L.w - rechts - 10);
    const m = schieben
      ? await zweiFingerZiehen(page, cx, y, 100, dx, 1000)
      : await page.evaluate(FINGER_HEBT_AB, { cx, cy: y, d0: 100, d1: 106, dx, dauerMs: Math.round(dx) });
    await warte(450);
    const n = await zustand(page);
    notiere(`${L.name}, ${fall} (${dx} px mit 1000 px/s, 3,2-fach gezoomt): ${m.bilder} Bilder, breitester Streifen ohne Plan ${m.frei} px, ${m.imZug} Zeichnungen schon im Zug${m.pause !== undefined ? `, längste Pause ${m.pause} ms` : ''}`);
    // Nachzeichnen in der Geste ist nötig, wenn der Zug weiter reicht als
    // die gemalte Kulisse (seit D7 nur dann – vorher schon nach 60 px)
    const noetig = dx > z.kulisse;
    pruefe(`A4b ${L.name}: ${fall} – ${dx} px mit 1000 px/s, 3,2-fach gezoomt: in keinem Bild ein Streifen ohne Plan (${m.frei} px)${noetig ? `, schon in der Geste nachgezeichnet (${m.imZug}-mal; die Kulisse reicht nur ${z.kulisse} px)` : ` (Kulisse ${z.kulisse} px, ${m.imZug}-mal nachgezeichnet)`}`, Math.abs(z.ansicht.s / z.fit.s - 3.2) <= 0.2 && m.frei === 0 && (!noetig || m.imZug >= 1) && m.bilder > 5);
    pruefe(`A4b ${L.name}: … danach ist das Bild scharf (Vorschau übernommen, Etiketten neu gesetzt)`, n.css.k === 1 && n.css.tx === 0 && n.css.ty === 0 && n.etikettenNeu, JSON.stringify({ css: n.css, etikettenNeu: n.etikettenNeu }));
  }
}

// =========================================================================
// Teil 13 – Rückmeldung D7 aus der Vorschau am iPhone: „insbesondere beim
// Zoomen und Bewegen extrem verruckelt. Beim Antippen hat er auch einen
// leichten Verzug“ (entwurf-schritt3/d7-ruckeln.md). Je Ursache eine
// Prüfung, die ohne die Behebung scheitert:
//   A17  keine SVG-Filter und kein Mischmodus im Blatt (Safari rechnet sie
//        bei jedem Neuzeichnen Bildpunkt für Bildpunkt); die Körnung des
//        Papiers ist eine Rasterkachel auf einer festen Ebene über dem Plan
//        (sie wird nie neu gemalt)
//   A18  Zoomen und Ziehen: je Bild nur der CSS-Transform – kein Layout,
//        kein Neuzeichnen; ein üblicher Zug kommt ohne Neuzeichnen aus, mit
//        500 wie mit 1000 px/s, ebenso schnelle Wischer (bis 150 px mit
//        2500 px/s, alle 8 ms ein Ereignis); ein langer Zug (300 px)
//        zeichnet genau einmal nach (Funde der Prüfung nach D7)
//   A19  Antippen: der Steckbrief steht da, bevor neu gezeichnet wird
// =========================================================================
// CDP-Zähler des Browsers: wie oft er Layout und Stil berechnet hat
async function zaehler(page) {
  const { metrics } = await page.cdp.send('Performance.getMetrics');
  const wert = (n) => (metrics.find((m) => m.name === n) || {}).value || 0;
  return { layout: wert('LayoutCount'), stil: wert('RecalcStyleCount') };
}
async function teilFluessig(page) {
  const L = page.L;
  await page.cdp.send('Performance.enable');
  await oeffne(page, 'beispiel');
  // --- A17: Filter, Mischmodus, Körnung ---
  const filterFrei = () => page.evaluate(() => {
    const blatt = document.getElementById('plan');
    const alle = [...blatt.querySelectorAll('*')];
    return {
      filterElemente: blatt.querySelectorAll('filter, feTurbulence, feDisplacementMap').length,
      filterAttribute: alle.filter((e) => e.hasAttribute('filter')).length,
      cssFilter: alle.filter((e) => { const c = getComputedStyle(e); return c.filter !== 'none' || c.mixBlendMode !== 'normal'; }).map((e) => e.getAttribute('class') || e.tagName),
      mischInline: blatt.innerHTML.includes('mix-blend-mode'),
    };
  });
  await tippeAuf(page, '.plan-legendeknopf'); // die Legende mit ihren Symbolen auf
  await warte(250);
  const ohne = await filterFrei();
  await tippeAuf(page, '.plan-legende .plan-karte__zu');
  await tippeObjekt(page, 'beispiel', HAUS); // Steckbrief mit Symbol
  const ohneSb = await filterFrei();
  await esc(page);
  pruefe(`A17 ${L.name}: kein SVG-Filter und kein Mischmodus im Blatt – Plan, Legende, Steckbrief-Symbol, Nordpfeil und Maßstab (Safari rechnet sie Bildpunkt für Bildpunkt)`, [ohne, ohneSb].every((x) => x.filterElemente === 0 && x.filterAttribute === 0 && x.cssFilter.length === 0 && !x.mischInline), JSON.stringify({ ohne, ohneSb }));
  const korn = () => page.evaluate(() => {
    const k = document.querySelector('.plan-korn'), fl = document.querySelector('.plan-flaeche'), bild = document.querySelector('.plan-bild'), z = window.planSeite.zustand();
    if (!k || !fl || !bild) return { fehlt: true }; // (ohne die Ebene: die Prüfung scheitert, der Teil läuft weiter)
    const c = getComputedStyle(k), rk = k.getBoundingClientRect(), rf = fl.getBoundingClientRect();
    return {
      sichtbar: c.display !== 'none',
      bilder: (c.backgroundImage.match(/url\("?data:image\/png/g) || []).length,
      // deckt die ganze Planfläche, liegt über dem Plan (später im selben
      // Bereich) und fängt keine Finger
      deckt: Math.abs(rk.left - rf.left) < 0.6 && Math.abs(rk.top - rf.top) < 0.6 && Math.abs(rk.width - rf.width) < 0.6 && Math.abs(rk.height - rf.height) < 0.6,
      ueberDemPlan: k.parentElement === fl && !!(bild.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING) && c.pointerEvents === 'none',
      lage: c.backgroundPosition, transform: c.transform, stil: z.stil,
    };
  });
  const k1 = await korn();
  const z0 = await zustand(page), g0 = z0.grundstueckPx;
  await zweiFinger(page, (g0.x1 + g0.x2) / 2, (g0.y1 + g0.y2) / 2, 50, 160);
  await ziehe(page, 120, 500, 140, 60, 600);
  const k2 = await korn();
  await setzeStil(page, 'sauber');
  const k3 = await korn();
  await setzeStil(page, 'skizze');
  pruefe(`A17 ${L.name}: Körnung des Papiers als Rasterkachel – in der Skizze eine feste Ebene über der ganzen Planfläche und über dem Plan (zwei Bilder, fängt keine Finger), die sich beim Zoomen und Ziehen nicht bewegt (nie neu gemalt), in „Sauber“ keine`, k1.sichtbar && k1.bilder === 2 && k1.deckt && k1.ueberDemPlan && k2.sichtbar && k2.deckt && k2.lage === k1.lage && k2.transform === k1.transform && k1.transform === 'none' && !k3.sichtbar, JSON.stringify({ k1, k2, k3 }));

  // --- A18: Zoomen – je Bild nur der Transform ---
  await oeffne(page, 'beispiel');
  const z1 = await zustand(page), g1 = z1.grundstueckPx, cx = (g1.x1 + g1.x2) / 2, cy = (g1.y1 + g1.y2) / 2;
  const punkte = (d) => [{ x: cx - d / 2, y: cy, id: 0 }, { x: cx + d / 2, y: cy, id: 1 }];
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte(60) });
  await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte(64) });
  await warte(80);
  const vor = await zaehler(page), zv = await zustand(page);
  for (let i = 1; i <= 20; i++) {
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte(64 + i * 5) });
    await warte(16);
  }
  await warte(80);
  const nach = await zaehler(page), zn = await zustand(page);
  await fingerHoch(page);
  pruefe(`A18 ${L.name}: Zwei-Finger-Zoom – je Bild nur der CSS-Transform: kein Layout (${nach.layout - vor.layout}), kein Neuzeichnen (${zn.zeichnungen - zv.zeichnungen}), höchstens eine Stil-Berechnung je Bewegung (${nach.stil - vor.stil} bei 20)`, nach.layout === vor.layout && zn.zeichnungen === zv.zeichnungen && nach.stil - vor.stil <= 22 && zn.css.k > 1.5, JSON.stringify({ vor, nach, k: zn.css.k }));

  // --- A18: ein üblicher Zug (150 px) nach dem Zoomen – ohne Neuzeichnen,
  // langsam wie zügig (Prüfung der Behebung: mit 1000 px/s zeichnete er
  // nach 90 px neu, weil die Regel das Tempo des Fingers vorausrechnete) ---
  await oeffne(page, 'beispiel');
  const z2 = await zustand(page), g2 = z2.grundstueckPx;
  await zweiFinger(page, (g2.x1 + g2.x2) / 2, (g2.y1 + g2.y2) / 2, 50, 160);
  const z3 = await zustand(page);
  pruefe(`A18 ${L.name}: 3,2-fach gezoomt (× ${(z3.ansicht.s / z3.fit.s).toFixed(2)}), breite Kulisse (${z3.kulisse} px)`, Math.abs(z3.ansicht.s / z3.fit.s - 3.2) <= 0.2 && z3.kulisse >= 200);
  let richtung = 1;
  for (const v of [500, 1000]) {
    // (hin und her, damit der Plan im Bild bleibt)
    const x0 = richtung > 0 ? 100 : 250;
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: 480, id: 1 }] });
    await page.evaluate(MESSUNG_START);
    const vorZug = await zaehler(page);
    const t0 = Date.now();
    for (;;) {
      const a = Math.min(1, (v * (Date.now() - t0)) / 1000 / 150); // 150 px mit v px/s
      await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + richtung * 150 * a, y: 480, id: 1 }] });
      if (a >= 1) break;
      await warte(16);
    }
    const m = await page.evaluate(MESSUNG_ENDE);
    const nachZug = await zaehler(page);
    const vorLos = await zustand(page);
    await page.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await warte(450);
    const z4 = await zustand(page);
    notiere(`${L.name}, üblicher Zug 150 px mit ${v} px/s (3,2-fach gezoomt, Kulisse ${z3.kulisse} px): ${m.bilder} Bilder, längste Pause ${m.pause} ms, ${m.imZug} Zeichnungen im Zug, Layout ${nachZug.layout - vorZug.layout}-mal`);
    pruefe(`A18 ${L.name}: ein üblicher Zug (150 px mit ${v} px/s) nach dem Zoomen kommt ohne Neuzeichnen aus: ${m.imZug}-mal nachgezeichnet, kein Layout, kein Streifen ohne Plan (${m.frei} px); danach Etiketten neu gesetzt`, m.imZug === 0 && nachZug.layout === vorZug.layout && m.frei === 0 && m.bilder > (v >= 1000 ? 3 : 5) && z4.etikettenNeu && z4.zeichnungen > vorLos.zeichnungen, JSON.stringify({ imZug: m.imZug, layout: nachZug.layout - vorZug.layout, frei: m.frei, bilder: m.bilder, etikettenNeu: z4.etikettenNeu }));
    richtung = -richtung;
  }

  // --- A18: schnelle Wischer wie am iPhone mit 120 Hz (alle 8 ms ein
  // Ereignis): 40, 80 und 150 px mit 1500 und 2500 px/s – kein einziges
  // Mal nachgezeichnet (vorher zeichnete ein schneller Finger schon nach
  // 15 px neu, mitten im Wischer) ---
  const WISCHER = async ({ strecke, v, richtung }) => {
    const fl = document.querySelector('.plan-flaeche');
    const r = fl.getBoundingClientRect();
    const x0 = r.left + (richtung > 0 ? 90 : 90 + strecke), y = r.top + 450;
    const ev = (typ, x) => fl.dispatchEvent(new PointerEvent(typ, { pointerId: 41, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
    const z0 = window.planSeite.zustand().zeichnungen;
    ev('pointerdown', x0);
    const t0 = performance.now();
    let x = x0, schritte = 0;
    for (;;) {
      await new Promise((w) => setTimeout(w, 8));
      const weg = Math.min(strecke, (v * (performance.now() - t0)) / 1000);
      x = x0 + richtung * weg;
      ev('pointermove', x);
      schritte++;
      if (weg >= strecke) break;
    }
    const imZug = window.planSeite.zustand().zeichnungen - z0;
    ev('pointerup', x);
    return { imZug, schritte };
  };
  const wischer = [];
  for (const strecke of [40, 80, 150]) {
    for (const v of [1500, 2500]) {
      const w = await page.evaluate(WISCHER, { strecke, v, richtung });
      wischer.push(`${strecke} px/${v} px/s: ${w.imZug} (${w.schritte} Ereignisse)`);
      richtung = -richtung;
      await warte(350);
    }
  }
  notiere(`${L.name}, schnelle Wischer (alle 8 ms ein Ereignis), Zeichnungen im Wischer: ${wischer.join(' | ')}`);
  pruefe(`A18 ${L.name}: schnelle Wischer (40, 80 und 150 px mit 1500 und 2500 px/s, alle 8 ms ein Ereignis wie am iPhone mit 120 Hz) – kein einziges Mal mitten im Wischer nachgezeichnet`, wischer.length === 6 && wischer.every((t) => /: 0 \(/.test(t)), wischer.join(' | '));

  // --- A18: ein langer Zug (300 px mit 1000 px/s, weiter als die Kulisse)
  // zeichnet genau einmal nach – wenn drei Viertel der Kulisse aufgebraucht
  // sind (vorher zweimal) – und zeigt dabei keinen Streifen ohne Plan ---
  const zLang = await zustand(page);
  const mLang = await ziehe(page, 45, 480, 300, 0, 1000, { messen: true });
  notiere(`${L.name}, langer Zug 300 px mit 1000 px/s (Kulisse ${zLang.kulisse} px): ${mLang.bilder} Bilder, längste Pause ${mLang.pause} ms (${mLang.beiPause}), ${mLang.imZug} Zeichnungen im Zug, breitester Streifen ohne Plan ${mLang.frei} px`);
  pruefe(`A18 ${L.name}: ein langer Zug (300 px mit 1000 px/s, Kulisse ${zLang.kulisse} px) zeichnet genau einmal nach (${mLang.imZug}-mal) – in keinem Bild ein Streifen ohne Plan (${mLang.frei} px)`, zLang.kulisse >= 200 && mLang.imZug === 1 && mLang.frei === 0 && mLang.bilder > 5, JSON.stringify({ imZug: mLang.imZug, frei: mLang.frei, bilder: mLang.bilder, pause: mLang.pause }));
}

// A19: Antippen eines Objekts, das unter der Karte des Steckbriefs läge
// (iPhone SE: das Haus) – der Steckbrief steht da, bevor neu gezeichnet
// wird: erst rückt der Plan nur per CSS, neu gezeichnet wird nach dem
// nächsten Bild. Vorher kostete das Neuzeichnen samt Malen die Zeit
// zwischen Tipp und Steckbrief.
async function teilTippVorZeichnen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  // Im Augenblick, in dem der Steckbrief erscheint (MutationObserver – er
  // meldet sich gleich nach dem Tipp, noch vor dem nächsten Bild): wurde da
  // schon neu gezeichnet?
  await page.evaluate(() => {
    const sb = document.querySelector('.plan-steckbrief');
    window.__beimSteckbrief = null;
    new MutationObserver(() => {
      if (!sb.hidden && !window.__beimSteckbrief) {
        const z = window.planSeite.zustand();
        window.__beimSteckbrief = { zeichnungen: z.zeichnungen, css: z.css, spaeter: z.spaeter };
      }
    }).observe(sb, { attributes: true, attributeFilter: ['hidden'] });
  });
  const z0 = await zustand(page);
  await tippeObjekt(page, 'beispiel', HAUS);
  await warte(300);
  const beim = await page.evaluate(() => window.__beimSteckbrief);
  const z1 = await zustand(page);
  const gerueckt = !!z1.ausweichen;
  pruefe(`A19 ${L.name}: Haus angetippt – der Plan rückt neben die Karte (${gerueckt ? 'ja' : 'nein'}); als der Steckbrief erschien, war noch nicht neu gezeichnet (der Plan nur per CSS verschoben), gleich danach schon – und alles steht, wo es soll`, gerueckt && beim && beim.zeichnungen === z0.zeichnungen && beim.spaeter === true && beim.css.k === 1 && (beim.css.tx !== 0 || beim.css.ty !== 0) && z1.zeichnungen === z0.zeichnungen + 1 && !z1.spaeter && z1.css.k === 1 && z1.css.tx === 0 && z1.css.ty === 0 && z1.steckbrief && z1.wahl === HAUS && Math.abs(z1.ansicht.oy - (z0.ansicht.oy + z1.ausweichen.dy)) < 0.01 && !(await objektUnterKarte(page, 'beispiel', HAUS)).unter, JSON.stringify({ beim, nachher: { zeichnungen: z1.zeichnungen, css: z1.css, ausweichen: z1.ausweichen, spaeter: z1.spaeter } }));
  // Steckbrief zu: der Plan rückt zurück (wie vorher)
  await tippeAuf(page, '.plan-steckbrief .plan-karte__zu');
  await warte(300);
  const z2 = await zustand(page);
  pruefe(`A19 ${L.name}: nach „×“ steht der Plan wieder wie vorher (eingepasst)`, eingepasst(z2) && !z2.steckbrief && !z2.ausweichen, JSON.stringify({ ansicht: z2.ansicht, fit: z2.fit }));
  // Gleich nach dem Tipp (noch vor dem Neuzeichnen) ein zweiter Tipp oder ein
  // Finger: Das Neuzeichnen wird erst nachgeholt – nichts verrutscht
  await tippeObjekt(page, 'beispiel', HAUS);
  await warte(300);
  await esc(page);
  const p = await punktVon(page, 'beispiel', HAUS);
  await page.evaluate(([x, y]) => {
    const fl = document.querySelector('.plan-flaeche');
    const ev = (typ) => fl.dispatchEvent(new PointerEvent(typ, { pointerId: 301, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: typ === 'pointerup' ? 0 : 1 }));
    ev('pointerdown');
    ev('pointerup'); // Steckbrief auf – Neuzeichnen steht aus
    ev('pointerdown'); // gleich wieder ein Finger: erst nachholen
    ev('pointerup');
  }, [p.x, p.y]);
  await warte(300);
  const z3 = await zustand(page);
  pruefe(`A19 ${L.name}: zwei Tipps gleich hintereinander – das ausstehende Neuzeichnen wird nachgeholt, der Plan steht neben der Karte, nichts verrutscht`, z3.steckbrief && !z3.spaeter && z3.css.tx === 0 && z3.css.ty === 0 && !!z3.ausweichen && !(await objektUnterKarte(page, 'beispiel', HAUS)).unter, JSON.stringify({ css: z3.css, ausweichen: z3.ausweichen, spaeter: z3.spaeter }));
}

// A3/A8: Mit offenem Steckbrief das Handy drehen – das gewählte Objekt liegt
// danach nicht unter der Karte (vorher: Haus 75 %, Garage 100 % darunter).
// Und: „Einpassen“ bei offenem Steckbrief – ebenso (vorher: Garage 100 %).
async function teilSteckbriefDrehen(page, andere) {
  const L = page.L;
  const erst = { width: L.w, height: L.h };
  const unter = [];
  for (const id of [HAUS, GARAGE]) {
    for (const [groesse, wie] of [[andere, 'gedreht'], [erst, 'zurückgedreht']]) {
      if (wie === 'gedreht') { await page.setViewportSize(erst); await warte(500); await oeffne(page, 'beispiel'); await tippeObjekt(page, 'beispiel', id); }
      await page.setViewportSize(groesse);
      await warte(700);
      const k = await karten(page);
      const u = await objektUnterKarte(page, 'beispiel', id);
      if (!k.steckbrief || u.unter) unter.push(`${id} ${wie} (${groesse.width} × ${groesse.height}): ${k.steckbrief ? 'unter der Karte' : 'Steckbrief zu'}`);
    }
  }
  pruefe(`A3/A8 ${L.name}: mit offenem Steckbrief gedreht (und zurück) – Haus und Garage liegen danach nicht unter der Karte`, unter.length === 0, unter.join(' | '));
  await page.setViewportSize(erst);
  await warte(500);
}
async function teilEinpassenMitSteckbrief(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const z0 = await zustand(page), g0 = z0.grundstueckPx;
  await zweiFinger(page, (g0.x1 + g0.x2) / 2, (g0.y1 + g0.y2) / 2, 60, 150);
  await tippeObjekt(page, 'beispiel', GARAGE);
  await tippeAuf(page, '.plan-einpassen');
  await warte(300);
  const u = await objektUnterKarte(page, 'beispiel', GARAGE);
  const k = await karten(page);
  pruefe(`A3/A4 ${L.name}: gezoomt, Garage angetippt, dann „Einpassen“ – die Garage liegt danach nicht unter der Karte des (offenen) Steckbriefs`, k.steckbrief && !u.unter, JSON.stringify({ steckbrief: k.steckbrief, ...u }));
}

// A3/A4/A8: Rückt der Plan beim Antippen neben die Karte, ist er nicht
// „selbst verschoben“: kein „Einpassen“, nach dem Schließen wieder
// eingepasst, Drehen passt neu ein (vorher: „Einpassen“ nach einem bloßen
// Tipp, der Plan blieb verschoben, Drehen passte nicht neu ein).
async function teilAntippenRuecken(page, andere) {
  const L = page.L;
  const erst = { width: L.w, height: L.h };
  await oeffne(page, 'beispiel');
  await tippeObjekt(page, 'beispiel', HAUS);
  const mit = await zustand(page);
  const gerueckt = !(mit.ansicht.ox === mit.fit.ox && mit.ansicht.oy === mit.fit.oy);
  const einpassenDa = await page.evaluate(() => !document.querySelector('.plan-einpassen').hidden);
  await tippeAuf(page, '.plan-steckbrief .plan-karte__zu');
  await warte(300);
  const zu = await zustand(page);
  pruefe(`A3/A4 ${L.name}: Haus angetippt – ${gerueckt ? 'der Plan rückt neben die Karte' : 'das Haus liegt schon neben der Karte'}, aber kein „Einpassen“ (nicht selbst gezoomt); nach „×“ wieder eingepasst`, !mit.selbstVerschoben && !einpassenDa && eingepasst(zu) && !zu.steckbrief, JSON.stringify({ gerueckt, selbstVerschoben: mit.selbstVerschoben, einpassenDa, nachher: { eingepasst: eingepasst(zu), ansicht: zu.ansicht, fit: zu.fit } }));
  // dann drehen: neu eingepasst wie frisch geöffnet
  await page.setViewportSize(andere);
  await warte(700);
  const gedreht = await zustand(page);
  await page.evaluate(() => window.planSeite.baustein().schliessePlan());
  await warte(400);
  await oeffne(page, 'beispiel');
  const frisch = (await zustand(page)).fit;
  pruefe(`A8 ${L.name}: nach Antippen und „×“ gedreht (${andere.width} × ${andere.height}) – neu eingepasst wie frisch geöffnet`, eingepasst(gedreht) && Math.abs(gedreht.ansicht.s - frisch.s) < 1e-6 && Math.abs(gedreht.ansicht.ox - frisch.ox) < 0.5 && Math.abs(gedreht.ansicht.oy - frisch.oy) < 0.5, JSON.stringify({ gedreht: gedreht.ansicht, frisch }));
  await page.setViewportSize(erst);
  await warte(500);
}

// A6/A8: Eine offene Legende bleibt beim Drehen des Handys offen
// (hochkant ↔ quer) – vorher ging sie bei jedem Lagewechsel zu.
async function teilLegendeDrehen(page, andere) {
  const L = page.L;
  const erst = { width: L.w, height: L.h };
  await oeffne(page, 'beispiel');
  await tippeAuf(page, '.plan-legendeknopf');
  await warte(250);
  const r = [];
  for (const [groesse, wie] of [[andere, 'gedreht'], [erst, 'zurückgedreht']]) {
    await page.setViewportSize(groesse);
    await warte(700);
    const k = await karten(page);
    const expanded = await page.evaluate(() => document.querySelector('.plan-legendeknopf').getAttribute('aria-expanded'));
    const zu = await verdeckteKnoepfe(page);
    r.push({ wie, legende: k.legende, expanded, verdeckt: zu });
  }
  pruefe(`A6/A8 ${L.name}: die offene Legende bleibt beim Drehen (${andere.width} × ${andere.height}) und zurück offen – „‹ Zurück“, Umschalter und Legende-Knopf bleiben antippbar`, r.every((x) => x.legende && x.expanded === 'true' && x.verdeckt.length === 0), JSON.stringify(r));
  await page.setViewportSize(erst);
  await warte(500);
}

// A5: Tastatur am Rechner – nach „Einpassen“ (mit Enter) bleibt der Fokus
// im Blatt, + zoomt weiter (vorher: Fokus auf body, + tat nichts); die
// Tab-Taste geht in der Reihenfolge, in der man die Knöpfe sieht: oben
// Zurück, Umschalter, Legende – dann unten − und + (vorher kamen − und +
// gleich nach „Zurück“).
async function teilTastatur(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  await page.keyboard.press('+'); await warte(250);
  await page.focus('.plan-einpassen');
  await page.keyboard.press('Enter'); await warte(300);
  const nach = await zustand(page);
  const fokus = await page.evaluate(() => { const a = document.activeElement; return { imBlatt: !!a && !!a.closest('#plan'), was: a ? a.tagName + (a.className ? '.' + String(a.className).split(' ')[0] : '') : null }; });
  await page.keyboard.press('+'); await warte(250);
  const plus = await zustand(page);
  pruefe(`A5 ${L.name}: Enter auf „Einpassen“ – eingepasst, der Fokus bleibt im Blatt (${fokus.was}), danach zoomt + weiter (× ${(plus.ansicht.s / nach.ansicht.s).toFixed(2)})`, eingepasst(nach) && fokus.imBlatt && Math.abs(plus.ansicht.s / nach.ansicht.s - 1.5) < 1e-6, JSON.stringify({ fokus, s: [nach.ansicht.s, plus.ansicht.s] }));
  // Tab-Reihenfolge (eingepasst: ohne „Einpassen“)
  await page.keyboard.press('Escape'); await warte(300);
  await oeffne(page, 'beispiel');
  const reihe = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab'); await warte(60);
    reihe.push(await page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim() : ''; }));
  }
  const stelle = (name) => reihe.indexOf(name);
  const oben = ['Zurück', 'Skizze', 'Sauber', 'Legende'].map(stelle), unten = ['Verkleinern', 'Vergrößern'].map(stelle);
  pruefe(`A5 ${L.name}: die Tab-Taste folgt der sichtbaren Lage – erst Zurück, Skizze, Sauber, Legende (oben), dann − und + (unten rechts)`, oben.every((i) => i >= 0) && unten.every((i) => i >= 0) && Math.max(...oben) < Math.min(...unten) && oben[0] < oben[1], reihe.join(' → '));
}

// A7: Neuladen bei offenem Blatt (Safari lädt einen Tab gern neu) – danach
// bleibt nach dem Schließen kein „gruenrissPlan“-Eintrag oben (vorher lag
// der alte Eintrag weiter oben, und ein Druck auf „Zurück“ tat nichts
// Sichtbares).
async function teilNeuladen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const vorher = await karten(page);
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.bereit === '1', null, { timeout: 30000 });
  const nachLaden = await karten(page);
  const laengen = [];
  const runden = [];
  for (let i = 0; i < 3; i++) {
    await oeffne(page, 'beispiel');
    const auf = await karten(page);
    await tippeAuf(page, '.plan-zurueck');
    await warte(400);
    const zu = await karten(page);
    runden.push({ auf: auf.offen && auf.eintrag, zu: !zu.offen && !zu.eintrag });
    laengen.push(await page.evaluate(() => history.length));
  }
  pruefe(`A7 ${L.name}: Neuladen bei offenem Blatt – danach öffnet und schließt es wieder, und nach jedem Schließen liegt kein „gruenrissPlan“-Eintrag oben; der Verlauf wächst nicht (${laengen.join(', ')})`, vorher.eintrag && nachLaden.eintrag && !nachLaden.offen && runden.every((r) => r.auf && r.zu) && laengen.every((l) => l === laengen[0]), JSON.stringify({ vorher, nachLaden, runden, laengen }));
}

// A7/A11: Ein Browser ohne showModal (Safari vor 15.4) – das Blatt geht
// trotzdem auf (mit dem Attribut „open“) und mit Esc wieder zu, ohne
// Seitenfehler (vorher: „Z.dialog.showModal is not a function“, das Blatt
// blieb stumm zu).
async function teilOhneShowModal(page) {
  const L = page.L;
  await page.evaluate(() => { delete HTMLDialogElement.prototype.showModal; delete HTMLDialogElement.prototype.close; });
  const meldung = await oeffne(page, 'beispiel');
  // (Auch hier ist die Seite darunter unsichtbar, solange das Blatt offen
  // ist, und danach wieder zu sehen – ohne showModal räumt beimSchliessen
  // sofort auf, vor dem Beobachter am Attribut „open“.)
  const auf = await page.evaluate(() => { const d = document.getElementById('plan'); return { open: d.hasAttribute('open'), versteckt: d.hidden, plan: !!document.querySelector('.plan-plan svg .pb-grundstueck'), darunter: document.documentElement.classList.contains('plan-offen') }; });
  await page.keyboard.press('Escape'); await warte(400);
  const zu = await page.evaluate(() => { const d = document.getElementById('plan'); return { open: d.hasAttribute('open'), versteckt: d.hidden, eintrag: !!(history.state && history.state.gruenrissPlan), darunter: document.documentElement.classList.contains('plan-offen'), liste: getComputedStyle(document.getElementById('liste')).visibility }; });
  const wieder = await oeffne(page, 'gebaeude');
  const wiederAuf = await page.evaluate(() => document.getElementById('plan').hasAttribute('open'));
  await tippeAuf(page, '.plan-zurueck'); await warte(400);
  const wiederZu = await page.evaluate(() => !document.getElementById('plan').hasAttribute('open'));
  pruefe(`A7 ${L.name}: ohne showModal und close (Safari vor 15.4) – das Blatt geht auf (Attribut „open“, mit Plan), mit Esc und „‹ Zurück“ wieder zu, kein Eintrag bleibt; die Seite darunter ist solange unsichtbar und danach wieder zu sehen`, meldung === null && auf.open && !auf.versteckt && auf.plan && auf.darunter && !zu.open && zu.versteckt && !zu.eintrag && !zu.darunter && zu.liste === 'visible' && wieder === null && wiederAuf && wiederZu, JSON.stringify({ meldung, auf, zu, wieder, wiederAuf, wiederZu }));
}

// A9: Für Vorlese-Programme sagt das Blatt einen Steckbrief an (ein
// unsichtbarer Bereich mit role="status") – vorher öffnete er stumm.
async function teilVorlesen(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const ansage = async () => page.evaluate(() => { const a = document.querySelector('#plan .plan-ansage'); if (!a) return null; const r = a.getBoundingClientRect(); return { text: a.textContent, role: a.getAttribute('role'), live: a.getAttribute('aria-live'), unsichtbar: r.width <= 1 && r.height <= 1 }; });
  await tippeObjekt(page, 'beispiel', GARAGE);
  const garage = await ansage();
  await tippeObjekt(page, 'beispiel', 'beispiel-16'); // Apfelbaum (mit Namen)
  const apfel = await ansage();
  await esc(page);
  const leer = await ansage();
  pruefe(`A9 ${L.name}: ein Steckbrief wird für Vorlese-Programme angesagt – „${garage && garage.text}“, „${apfel && apfel.text}“; nach dem Schließen still`, !!garage && garage.text === 'Steckbrief Garage: Fläche 33 m²' && garage.role === 'status' && garage.live === 'polite' && garage.unsichtbar && apfel.text === 'Steckbrief Apfelbaum (Baum): Krone Ø 5 m' && leer.text === '', JSON.stringify({ garage, apfel, leer }));
}

// A16 (Prüfung D, Z6): Ist jede Schätzung der Textbreite mindestens so breit,
// wie der Browser den Text zeichnet? (Vorher: Russisch 11 px, Chinesisch
// bis 75 px, Ziffern im Kästchen 10 px breiter als ihr Kasten.) Gemessen
// mit getBBox in beiden Schriften, in Etiketten- und kleiner Schrift.
async function teilTextbreiten(page) {
  const L = page.L;
  await oeffne(page, 'beispiel'); // lädt den Baustein und beide Schriften
  const ergebnis = await page.evaluate(async () => {
    const pb = await import('/src/planblatt.js');
    const pd = await import('/src/plandaten.js');
    const bs = await import('/src/beschriftung.js');
    const B = await import('/tests/daten/plan-beispiele.mjs');
    const namen = ['Kräuterbeet', 'WWWWMMMMWWWWMMMMWWWW', B.EMOJI_NAME, '🌹'.repeat(25), 'Sonnenbeet ☀ ❤', 'Gül bahçesi şık', 'Łąka przy płocie', 'Ελιά της γιαγιάς', 'حديقة الورود', 'גן הירקות של סבתא', 'สวนผักของยาย', 'गुलाब का बगीचा', ...Object.values(B.NAMEN_IN_SCHRIFTEN).flat()];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '1200'); svg.setAttribute('height', '100');
    svg.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden';
    document.body.append(svg);
    const zuBreit = [];
    let gemessen = 0;
    for (const stil of ['skizze', 'sauber']) {
      const sch = pd.STANDARD.schrift[stil];
      for (const [groesse, gewicht] of [sch.etikett, sch.klein]) {
        for (const name of namen) {
          const text = `${bs.kurzName(name)} · 12 m²`;
          // die Dateien der Schrift für diese Zeichen laden (so, wie das
          // Blatt es vor dem ersten Zeichnen tut)
          await document.fonts.load(`${gewicht} ${groesse}px ${sch.familie}`, text);
          const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          t.setAttribute('x', '10'); t.setAttribute('y', '60'); t.setAttribute('font-family', sch.familie); t.setAttribute('font-size', groesse); t.setAttribute('font-weight', gewicht);
          t.textContent = text;
          svg.append(t);
          const echt = t.getBBox().width, kasten = pb.textBreite(text, stil, [groesse, gewicht]) + 4;
          t.remove();
          gemessen++;
          if (echt > kasten) zuBreit.push(`${stil} ${groesse}px „${text}“: gezeichnet ${echt.toFixed(1)} px, Kasten ${kasten.toFixed(1)} px`);
        }
      }
    }
    svg.remove();
    return { gemessen, zuBreit };
  });
  pruefe(`A16 ${L.name}: jeder Text ist im Browser höchstens so breit wie sein Kasten (Schätzung + 4 px) – ${ergebnis.gemessen} Texte: Deutsch, Emoji, Ziffern im Kästchen, Türkisch, Polnisch, Russisch, Griechisch, Arabisch, Hebräisch, Thai, Hindi, Chinesisch; beide Schriften, beide Größen`, ergebnis.zuBreit.length === 0 && ergebnis.gemessen > 80, ergebnis.zuBreit.slice(0, 5).join(' | '));
}

// A3 (Fund der Prüfung nach dem Einmischen der Ruckel-Behebung): Ein
// Doppeltipp auf ein Objekt zählt einmal. Liegt das Objekt unter der Karte
// des Steckbriefs, rückt der Plan schon nach dem ersten Tipp – der zweite
// Tipp eines Doppeltipps (gleiche Stelle, 160 ms) öffnete dann den
// Steckbrief des Objekts, das jetzt dort liegt (am iPhone SE: ein
// Doppeltipp auf die Einfahrt öffnete „Garage“). Ebenso, wenn ein Tipp
// daneben den Steckbrief schließt und der Plan zurückrückt. Ein Tipp an
// anderer Stelle zählt gleich, einer an derselben Stelle nach 0,5 s, und ein
// Zug, der gleich nach dem Tipp dort beginnt, verschiebt den Plan.
// Gesucht wird ein passender Fall im Beispielgarten: ein Objekt, bei dem ein
// einfacher Tipp den Plan rücken lässt und ein Tipp an derselben Stelle
// 0,8 s später ein anderes Objekt trifft – sonst prüfte der Teil nichts.
async function teilDoppeltippObjekt(page) {
  const L = page.L;
  await oeffne(page, 'beispiel');
  const steckbriefZu = async () => { for (let i = 0; i < 3 && (await zustand(page)).steckbrief; i++) await esc(page); };
  const stelle = (p) => ({ x: p.x, y: p.y, frei: true });
  // Helfer in der Seite: Was träfe ein Tipp an dieser Stelle (Bildpunkte im
  // Fenster)? Wie im Baustein (tippe): erst ein Etikett bis 6 Bildpunkte
  // daneben, sonst objektBei. Und: Wie weit ist es bis zum nächsten Etikett?
  await page.evaluate(async () => {
    const pd = await import('/src/plandaten.js');
    const plan = pd.planAusGarten(window.planSeite.garten('beispiel'));
    const abstand = ([x, y], ecken) => {
      let drin = false, d = Infinity;
      for (let i = 0, j = ecken.length - 1; i < ecken.length; j = i++) {
        const [xi, yi] = ecken[i], [xj, yj] = ecken[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
        const dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, ((x - xi) * dx + (y - yi) * dy) / l2)) : 0;
        d = Math.min(d, Math.hypot(x - xi - t * dx, y - yi - t * dy));
      }
      return drin ? 0 : d;
    };
    // Bildpunkt im Fenster -> Bildpunkt der Zeichnung (ohne die Vorschau)
    const zeichnung = (x, y, z) => {
      const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
      return [(x - fl.left - z.css.tx) / z.css.k, (y - fl.top - z.css.ty) / z.css.k];
    };
    window.__plan = {
      pd, plan, abstand, zeichnung,
      trifft(x, y) {
        const z = window.planSeite.zustand();
        const [bx, by] = zeichnung(x, y, z);
        let beste = null, naechste = Infinity;
        for (const e of z.etiketten.gesetzt) { const d = abstand([bx, by], e.ecken); if (d <= 6 && d < naechste) [beste, naechste] = [e, d]; }
        if (beste) return beste.id;
        const { s, ox, oy } = z.ansicht;
        const t = pd.objektBei(plan, [(bx - ox) / s, (oy - by) / s], s);
        return t ? t.id || 'offen' : null;
      },
    };
  });
  // Die Objekte von unten nach oben (die Karte steht unten bzw. links unten)
  const ids = await page.evaluate(() => window.planSeite.garten('beispiel').objekte
    .map((o) => ({ id: o.id, p: window.planSeite.punktVon('beispiel', o.id) }))
    .filter((o) => o.p).sort((a, b) => b.p.y - a.p.y).map((o) => o.id));
  let fall = null;
  for (const id of ids) {
    await steckbriefZu();
    const p = await punktVon(page, 'beispiel', id);
    if (!p) continue;
    await tippe(page, p.x, p.y);
    await warte(300);
    const z1 = await zustand(page);
    if (z1.wahl !== id || !z1.ausweichen) continue; // (rückt nicht – oder ein Etikett gilt dort einem anderen)
    await warte(500); // jetzt zählt ein Tipp an derselben Stelle wieder
    await tippe(page, p.x, p.y);
    await warte(300);
    const z2 = await zustand(page);
    if (z2.steckbrief && z2.wahl && z2.wahl !== id) { fall = { id, p, ausweichen: z1.ausweichen, danach: z2.wahl }; break; }
  }
  pruefe(`A3 ${L.name}: Im Beispielgarten gibt es ein Objekt, bei dem der Plan nach dem Antippen rückt und an der Stelle des Tipps danach ein anderes liegt (${fall ? `${fall.id} rückt um ${Math.round(fall.ausweichen.dx)}/${Math.round(fall.ausweichen.dy)} px, danach liegt dort ${fall.danach}` : 'keins gefunden'}) – ein Tipp dort 0,8 s nach dem ersten trifft dieses andere`, !!fall);
  if (!fall) return;
  // 1. Doppeltipp auf das Objekt
  await steckbriefZu();
  await doppeltippBei(page, stelle(fall.p), 160);
  await warte(600);
  const z = await zustand(page);
  pruefe(`A3 ${L.name}: Doppeltipp (160 ms, gleiche Stelle) auf ${fall.id} – sein Steckbrief ist offen (nicht der von ${fall.danach}), der Plan ist gerückt`, z.steckbrief && z.wahl === fall.id && !!z.ausweichen, JSON.stringify({ steckbrief: z.steckbrief, wahl: z.wahl, ausweichen: z.ausweichen }));
  // 2. Ein Tipp an anderer Stelle gleich danach zählt: auf ein Objekt, das
  //    ein Tipp dort sicher trifft, mehr als 40 Bildpunkte daneben
  await steckbriefZu();
  await doppeltippBei(page, stelle(fall.p), 160);
  await warte(250);
  const anders = await page.evaluate(([liste, p0, ohne]) => {
    for (const id of liste) {
      if (id === ohne) continue;
      const q = window.planSeite.punktVon('beispiel', id);
      if (q && Math.hypot(q.x - p0.x, q.y - p0.y) > 40 && window.__plan.trifft(q.x, q.y) === id) return { id, x: q.x, y: q.y };
    }
    return null;
  }, [ids, fall.p, fall.id]);
  let zAnders = null;
  if (anders) {
    await tippe(page, anders.x, anders.y);
    await warte(400);
    zAnders = await zustand(page);
  }
  pruefe(`A3 ${L.name}: … ein Tipp an anderer Stelle gleich danach (binnen 0,5 s) zählt – er öffnet den Steckbrief von ${anders ? anders.id : '(kein Objekt gefunden)'}`, !!anders && zAnders.steckbrief && zAnders.wahl === anders.id, JSON.stringify({ anders, wahl: zAnders && zAnders.wahl }));
  // 3. Doppeltipp daneben, wo nichts liegt: Der erste Tipp schließt den
  //    Steckbrief, der Plan rückt zurück – der zweite öffnet dort keinen
  //    Steckbrief, auch wenn jetzt ein Objekt an der Stelle liegt
  await steckbriefZu();
  await tippe(page, fall.p.x, fall.p.y);
  await warte(400);
  const leer = await page.evaluate(() => {
    const { pd, plan, abstand } = window.__plan;
    const z = window.planSeite.zustand();
    const a = z.ausweichen;
    if (!a || z.css.k !== 1 || z.css.tx || z.css.ty) return null;
    const { s, ox, oy } = z.ansicht;
    const meter = ([x, y], o) => [(x - o.ox) / s, (o.oy - y) / s];
    const zurueck = { ox: ox - a.dx, oy: oy - a.dy };
    const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
    for (let y = z.frei.oben + 12; y < z.hoehe - z.frei.unten - 12; y += 4) {
      for (let x = z.frei.links + 12; x < z.breite - z.frei.rechts - 12; x += 4) {
        const nichts = [[0, 0], [-6, 0], [6, 0], [0, -6], [0, 6]].every(([dx, dy]) => !pd.objektBei(plan, meter([x + dx, y + dy], { ox, oy }), s));
        if (!nichts || z.etiketten.gesetzt.some((e) => abstand([x, y], e.ecken) < 14)) continue;
        const danach = pd.objektBei(plan, meter([x, y], zurueck), s);
        if (!danach) continue;
        const e = document.elementFromPoint(fl.left + x, fl.top + y);
        if (!e || !e.closest('.plan-flaeche')) continue;
        return { x: fl.left + x, y: fl.top + y, danach: danach.id || 'offen' };
      }
    }
    return null;
  });
  if (leer) {
    await doppeltippBei(page, stelle(leer), 160);
    await warte(600);
  }
  const zLeer = await zustand(page);
  pruefe(`A3 ${L.name}: … ein Doppeltipp daneben, wo nichts liegt (danach läge dort ${leer ? leer.danach : '(keine solche Stelle gefunden)'}) – der Steckbrief ist zu, der zweite Tipp öffnet keinen neuen`, !!leer && !zLeer.steckbrief && zLeer.wahl === null, JSON.stringify({ leer, steckbrief: zLeer.steckbrief, wahl: zLeer.wahl }));
  // 4. Ein Zug, der gleich nach einem Tipp an derselben Stelle beginnt,
  //    verschiebt den Plan (hineingezoomt – eingepasst federt er zurück);
  //    der Steckbrief bleibt der des angetippten Objekts
  await steckbriefZu();
  await page.keyboard.press('+'); await warte(300);
  await page.keyboard.press('+'); await warte(300);
  // (ein Objekt, das jetzt zu sehen ist, von oben her – unten erschiene die
  // Karte des Steckbriefs unter dem Finger, und der Zug begänne auf ihr)
  const q = await page.evaluate((liste) => {
    for (const id of liste.slice().reverse()) {
      const p = window.planSeite.punktVon('beispiel', id);
      if (p && window.__plan.trifft(p.x, p.y) === id) return p;
    }
    return null;
  }, ids);
  let vorZug = null, nachZug = null, verschoben = 0;
  if (q) {
    await tippe(page, q.x, q.y);
    await warte(150);
    vorZug = await zustand(page);
    if (L.finger) await ziehe(page, q.x, q.y, -60, -40, 600);
    else await mausZieht(page, q.x, q.y, -60, -40);
    nachZug = await zustand(page);
    verschoben = Math.hypot(nachZug.ansicht.ox - vorZug.ansicht.ox - vorZug.css.tx, nachZug.ansicht.oy - vorZug.ansicht.oy - vorZug.css.ty);
  }
  pruefe(`A3 ${L.name}: … ein Zug, der 150 ms nach einem Tipp an derselben Stelle beginnt, verschiebt den Plan (um ${Math.round(verschoben)} px) – der Steckbrief bleibt der von ${vorZug ? vorZug.wahl : '?'}`, !!q && verschoben > 40 && !!vorZug.wahl && nachZug.steckbrief && nachZug.wahl === vorZug.wahl, JSON.stringify({ q: !!q, verschoben, vor: vorZug && vorZug.wahl, nach: nachZug && nachZug.wahl }));
  await steckbriefZu();
}

// =========================================================================
// Teil B – in der App (Bauplan 6.3, Teil B; seit dem Einbau, Stufe E8)
// -------------------------------------------------------------------------
// Jetzt die echte App: „Meine Gärten“ und der Editor (index.html,
// src/main.js, src/editor.js) statt der Testseite. Die Gärten sind dieselben
// erfundenen wie in Teil A (tests/daten/plan-beispiele.mjs); sie liegen vorab
// im Speicher des Browsers – wie in den Tests „zeichnen“ und „vorschlaege“.
// Vom Luftbild kommen nur nachgestellte, einfarbige Kacheln (sonst ist der
// Dienst gesperrt, auch das Höhenmodell), die Adresssuche ist nachgestellt,
// und das Kataster antwortet immer aus dem Nachbau
// (tests/kataster-nachbau.cjs): Dieser Test fragt nie das echte Kataster.
// =========================================================================

// Texte der App, die hier wörtlich geprüft werden (Bauplan 5.5; in der App
// stehen sie in src/main.js, PLAN_TEXTE, und src/editor.js)
const APP_TEXT = {
  laden: 'Plan wird geladen …',
  nichtLadbar: 'Der Plan lässt sich gerade nicht öffnen – bitte die Seite neu laden.',
  keinUmriss: 'Für diesen Garten fehlt noch der Umriss des Grundstücks – einmal „Weiter planen“, dann geht es.',
  neutral: 'Wähle oben ein Objekt zum Zeichnen – oder tippe ein vorhandenes an, um es zu bearbeiten.',
};
// Die Aktionen unter jedem Garten in „Meine Gärten“, in dieser Reihenfolge
// („Plan ansehen“ an zweiter Stelle, Bauplan 4.7)
const AKTIONEN = ['Weiter planen', 'Plan ansehen', 'Als Datei sichern', 'Löschen'];
// Höchstens so hoch ist eine Aktion, die in einer Zeile steht (B1)
const AKTION_HOECHSTENS_PX = 34;
// Diese Dienste fragt die App selbst; im Test kommen sie nie ins Netz: Das
// Luftbild (und Höhenmodell) ist gesperrt, das Kataster ist der Nachbau, die
// Adresssuche ist nachgestellt. Jede Anfrage an einen anderen fremden Server
// lässt den Teil scheitern.
const APP_DIENSTE = ['www.wms.nrw.de', 'www.wfs.nrw.de', 'nominatim.openstreetmap.org'];
// Fremde Server für Schriften und Bausteine – die Planansicht braucht keinen
// davon (B8: rough.js und Caveat kommen aus dem Bündel der App)
const CDN = /googleapis|gstatic|jsdelivr|unpkg|cdnjs|bootstrapcdn|fontshare|typekit/i;
// Die Dateien des Plan-Bündels: im Entwicklungsserver einzelne Bausteine
// (src/planansicht.js, …, node_modules/.vite/deps/roughjs.js), im Bau ein
// Paket planansicht-….js mit seiner CSS
const PLAN_DATEIEN = /planansicht|plandaten|planblatt|schriftmasse|roughjs|caveat/i;
const PLAN_BUENDEL = /\/(?:src\/)?(?:assets\/)?planansicht[^/]*\.js(?:\?|$)/;
// Eine Kachel des nachgestellten Luftbilds: ein einziger Bildpunkt (PNG)
const KACHEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4YWMDAAMQAUEiFmcFAAAAAElFTkSuQmCC', 'base64');
// Meldungen der Konsole, die zum Testaufbau gehören: Was die Karte vom
// Luftbild-Dienst sonst noch fragt, ist gesperrt; die Grafik ohne
// Grafikkarte (SwiftShader) meldet gelegentlich, dass sie wartet.
const appHarmlos = (text) => /Failed to load resource|net::ERR_/.test(text) || (/Failed to fetch/.test(text) && /maplibre/.test(text)) || /GL Driver Message|GPU stall/.test(text);

// Eine frische Seite der App (eigener Browser-Kontext), die Gärten vorab im
// Speicher. safariFokus: wie Safari (iPhone und Mac) – ein Knopf bekommt
// beim Antippen und Anklicken keinen Fokus (nachgestellt: kein Fokuswechsel
// beim Drücken der Maus bzw. dem Tipp auf einen Knopf); dazu merkt sich die
// Seite in window.__fokusAufPlanKnopf, ob „Plan ansehen“ je den Fokus bekam.
async function neueAppSeite(browser, L, { gaerten = [], dpr = 2, safariFokus = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: L.w, height: L.h }, deviceScaleFactor: dpr, isMobile: L.finger, hasTouch: L.finger, locale: 'de-DE',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.L = L;
  // Fehler der Seite: jeder zählt am Ende des Teils als gescheiterte
  // Prüfung – außer denen, die ein Teil mit Absicht auslöst (page.erlaubt).
  page.fehler = [];
  page.erlaubt = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    const text = m.text();
    if (appHarmlos(text) || page.erlaubt.some((muster) => muster.test(text))) return;
    page.fehler.push(`Konsole (${m.type()}): ` + text.split('\n')[0].slice(0, 200));
  });
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch { /* Seite schon zu */ } });
  // Alle Anfragen (für B8), und welche an fremde Server gingen
  page.anfragen = [];
  page.fremd = [];
  page.cdn = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    page.anfragen.push({ url: r.url(), typ: r.resourceType(), eigen: u.host === SERVER });
    if (CDN.test(u.host)) page.cdn.push(r.url());
    if (/^(https?|wss?):$/.test(u.protocol) && u.host !== SERVER && !APP_DIENSTE.includes(u.host)) page.fremd.push(r.url());
  });
  // Kataster aus dem Nachbau (zählt jede Anfrage); vom Luftbild nur die
  // Kacheln, nachgestellt als einfarbiges Bild (wie im Test „vorschlaege“ –
  // sonst meldete die Karte jede Kachel als Fehler, und im Bau der App lässt
  // sich das nicht mehr von einem echten Fehler unterscheiden); sonst ist
  // der Dienst gesperrt, auch das Höhenmodell. Adresssuche nachgestellt
  // (keine Treffer).
  page.nachbau = kataster.katasterNachbau();
  await page.nachbau.anbinden(page);
  await page.route('**/www.wms.nrw.de/**', (r) => (new URL(r.request().url()).searchParams.get('REQUEST') === 'GetMap'
    ? r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: KACHEL }).catch(() => {})
    : r.abort().catch(() => {})));
  await page.route('**/nominatim.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'application/json', body: '[]' }));
  // Die Gärten vorab in den Speicher – nur beim ersten Laden, nicht noch
  // einmal beim Neuladen
  // (Nur auf der App selbst – eine leere Seite wie „about:blank“, auf die B9
  // zurückgeht, hat keinen Speicher.)
  await page.addInitScript((liste) => {
    if (!/^https?:$/.test(location.protocol)) return;
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
  if (safariFokus) {
    await page.addInitScript(() => {
      document.addEventListener('mousedown', (e) => { if (e.target && e.target.closest && e.target.closest('button')) e.preventDefault(); }, true);
      window.__fokusAufPlanKnopf = [];
      document.addEventListener('focusin', (e) => { if (e.target && e.target.closest && e.target.closest('.garten__aktion--plan, #ed-plan')) window.__fokusAufPlanKnopf.push(e.target.id || e.target.className); }, true);
    });
  }
  page.cdp = await ctx.newCDPSession(page);
  return page;
}

// Die App laden und warten, bis „Meine Gärten“ dasteht
async function appLaden(page) {
  await page.goto(ADRESSE);
  await page.waitForFunction(() => document.querySelectorAll('#gaerten-liste .garten').length > 0, null, { timeout: 30000 });
  await warte(600);
}

// Ein Knopf in der Zeile eines Gartens in „Meine Gärten“ (klasse: z. B.
// „.garten__aktion--plan“): in den sichtbaren Teil der Liste rollen, dann
// seine Mitte – und ob dort wirklich er liegt
const knopfImGarten = (page, name, klasse) => page.evaluate(([n, k]) => {
  const zeile = [...document.querySelectorAll('#gaerten-liste .garten')].find((g) => g.querySelector('.garten__name').textContent === n);
  const knopf = zeile && zeile.querySelector(k);
  if (!knopf) return null;
  knopf.scrollIntoView({ block: 'center' });
  const b = knopf.getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  const oben = document.elementFromPoint(x, y);
  return { x, y, frei: !!oben && (oben === knopf || knopf.contains(oben)) };
}, [name, klasse]);
// Ein Knopf der App (über seine Kennung): Mitte, und ob dort wirklich er liegt
const knopfMitte = (page, sel) => page.evaluate((s) => {
  const e = document.querySelector(s);
  if (!e || e.closest('[hidden]') || !e.getClientRects().length) return null;
  const b = e.getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  const oben = document.elementFromPoint(x, y);
  return { x, y, frei: !!oben && (oben === e || e.contains(oben)) };
}, sel);
async function tippeStelle(page, p, was) {
  if (!p || !p.frei) throw new Error(`nicht anzutippen: ${was}`);
  await tippe(page, p.x, p.y);
}
async function tippeImGarten(page, name, klasse) { await tippeStelle(page, await knopfImGarten(page, name, klasse), `${klasse} bei „${name}“`); }
async function tippeKnopf(page, sel) { await tippeStelle(page, await knopfMitte(page, sel), sel); }

// Ein Doppeltipp (Finger) bzw. Doppelklick (Maus) an einer Stelle, „abstand“
// Millisekunden auseinander – mit vorgegebenen Zeitpunkten (tippen.cjs).
async function doppeltippBei(page, p, abstand = 130) {
  if (!p || !p.frei) throw new Error('nicht anzutippen (Doppeltipp)');
  await (page.L.finger ? doppeltipp : doppelklick)(page, p, { abstand });
}

// Was das Blatt gerade zeigt – nur aus der Seite gelesen (so geht es auch mit
// dem Bau der App, ohne Zugriff auf den Baustein)
const blattStand = (page) => page.evaluate(() => {
  const d = document.getElementById('plan');
  const zuSehen = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const svg = document.querySelector('#plan .plan-plan svg');
  const q = (s) => document.querySelector(s);
  return {
    offen: !!d && d.open, versteckt: !!d && d.hidden, kinder: d ? d.childElementCount : -1,
    gezeichnet: !!document.querySelector('#plan .plan-plan svg .pb-grundstueck'),
    name: q('#plan .plan-titel__name') ? q('#plan .plan-titel__name').textContent : '',
    unter: q('#plan .plan-titel__unterzeile') ? q('#plan .plan-titel__unterzeile').textContent : '',
    vorlesen: svg && svg.getAttribute('role') === 'img' ? svg.getAttribute('aria-label') : null,
    quelle: d ? d.dataset.quelle || '' : '',
    steckbrief: zuSehen(q('#plan .plan-steckbrief')),
    legende: zuSehen(q('#plan .plan-legende')),
    hinweis: zuSehen(q('#plan .plan-hinweis')) ? q('#plan .plan-hinweis__text').textContent : '',
    pruefen: zuSehen(q('#plan .plan-hinweis__knopf')),
    leer: zuSehen(q('#plan .plan-leer')) ? q('#plan .plan-leer').innerText.replace(/\s+/g, ' ').trim() : '',
    stil: (q('#plan .plan-umschalter [aria-pressed="true"]') || { dataset: {} }).dataset.stil || '',
    texte: [...document.querySelectorAll('#plan .plan-plan svg .pb-schrift text')].map((t) => t.textContent),
    eintrag: !!(history.state && history.state.gruenrissPlan === true),
    laenge: history.length,
    fokus: document.activeElement ? document.activeElement.id || String(document.activeElement.className || document.activeElement.tagName) : '',
  };
});
const warteAufBlatt = (page) => page.waitForFunction(() => { const d = document.getElementById('plan'); return d && d.open && !d.hidden && !!document.querySelector('#plan .plan-plan svg .pb-grundstueck'); }, null, { timeout: 20000 });
const warteBlattZu = (page) => page.waitForFunction(() => { const d = document.getElementById('plan'); return !d || (!d.open && d.hidden); }, null, { timeout: 10000 });

// Die Hinweis-Zeile unter der Suchleiste (Meldungen aus der Liste)
const suchHinweis = (page) => page.evaluate(() => { const h = document.getElementById('search-hint'); return { text: h.textContent.trim(), fehler: h.classList.contains('is-error'), zuSehen: !h.hidden && h.getClientRects().length > 0 }; });
// Der unsichtbare Ansagebereich für Vorlese-Programme (#plan-ansage in
// index.html): Dort stehen die Meldungen zu „Plan ansehen“ zusätzlich (Fund
// der Prüfung des Einbaus: Die Hinweiszeilen sind keine Ansagebereiche).
// Ob er ein Ansagebereich ist, sagt seine Rolle „status“ – und dass er
// nicht ausgeblendet ist (unsichtbar ist er trotzdem: 1 × 1 Bildpunkt).
const planAnsage = (page) => page.evaluate(() => {
  const a = document.getElementById('plan-ansage');
  return a ? { text: a.textContent, rolle: a.getAttribute('role'), ausgeblendet: !!a.closest('[hidden]') || getComputedStyle(a).display === 'none' } : null;
});
const angesagt = (a, text) => !!a && a.rolle === 'status' && !a.ausgeblendet && a.text === text;

// Die Liste „Meine Gärten“: je Garten die Aktionen, ihre Höhe und ob ihr
// Text in einer Zeile steht (gemessen am Text selbst: ein Rechteck je Zeile)
const listeVermessen = (page) => page.evaluate(() => [...document.querySelectorAll('#gaerten-liste .garten')].map((g) => ({
  name: g.querySelector('.garten__name').textContent,
  aktionen: [...g.querySelectorAll('.garten__aktion')].map((b) => {
    const r = b.getBoundingClientRect();
    const bereich = document.createRange();
    bereich.selectNodeContents(b);
    const zeilen = new Set([...bereich.getClientRects()].filter((z) => z.width > 0).map((z) => Math.round(z.top))).size;
    return { text: b.textContent.trim(), hoch: Math.round(r.height), zeilen, rechts: Math.round(r.right) };
  }),
  breite: Math.round(g.getBoundingClientRect().width),
})));
const fensterBreite = (page) => page.evaluate(() => ({ seite: document.documentElement.scrollWidth, fenster: innerWidth }));

// Den Editor für einen Garten aus „Meine Gärten“ öffnen
async function oeffneImEditor(page, name) {
  await tippeImGarten(page, name, '.garten__oeffnen');
  await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden, null, { timeout: 20000 });
  await warte(1000); // (kurz nach dem Öffnen zählen Tipps auf die Leiste noch nicht)
}
// Die Leiste des Editors: zu sehen? Hinweis, sichtbare Knöpfe der Reihe nach,
// steht „Plan ansehen“ hinter „Schließen“?
const leisteStand = (page) => page.evaluate(() => {
  const zuSehen = (e) => !!e && !e.hidden && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const leiste = document.getElementById('ed-toolbar');
  const plan = document.getElementById('ed-plan'), zu = document.getElementById('ed-close');
  const p = zuSehen(plan) ? plan.getBoundingClientRect() : null, z = zuSehen(zu) ? zu.getBoundingClientRect() : null;
  return {
    offen: zuSehen(leiste),
    hinweis: document.getElementById('ed-hint').textContent,
    knoepfe: [...leiste.querySelectorAll('.toolbar__actions > button')].filter(zuSehen).map((b) => b.textContent.trim()),
    plan: zuSehen(plan),
    // im Aufbau direkt hinter „Schließen“ – und auf dem Bildschirm rechts
    // daneben oder (umgebrochen) in der Reihe darunter
    hinterSchliessen: !!p && !!z && zu.nextElementSibling === plan && (p.left >= z.right - 1 || p.top >= z.bottom - 1),
    pruefkarte: zuSehen(document.getElementById('ed-pruefkarte')),
    warnung: zuSehen(document.getElementById('ed-warnung')),
    eigenschaften: zuSehen(document.getElementById('ed-eigenschaften')),
  };
});
// Wie der Editor gerade aussieht – um zu sehen, ob er nach dem Blatt noch
// genau so dasteht: Leiste, Etiketten auf der Karte (Text und Lage),
// gewählter Typ, „Rückgängig“/„Wiederholen“ und der gespeicherte Garten
const editorBild = (page, id) => page.evaluate((k) => {
  const zuSehen = (e) => !!e && !e.hidden && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const knopf = (s) => { const e = document.querySelector(s); return zuSehen(e) && !e.disabled ? 'an' : 'aus'; };
  return JSON.stringify({
    leiste: zuSehen(document.getElementById('ed-toolbar')),
    hinweis: document.getElementById('ed-hint').textContent,
    knoepfe: [...document.querySelectorAll('#ed-toolbar .toolbar__actions > button')].filter(zuSehen).map((b) => b.textContent.trim()),
    typ: (document.querySelector('.chip.is-active') || { dataset: {} }).dataset.typ || null,
    verlauf: knopf('#ed-zurueck') + '/' + knopf('#ed-vor'),
    griffe: document.querySelectorAll('.ed-griff').length,
    etiketten: [...document.querySelectorAll('.masslabel')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return `${e.textContent}@${Math.round(r.left)},${Math.round(r.top)}`; }),
    gespeichert: localStorage.getItem('gruenriss:garten:' + k),
  });
}, id);
// Wo zwei editorBild-Stände sich unterscheiden (für die Meldung)
function bildUnterschied(a, b) {
  const x = JSON.parse(a), y = JSON.parse(b);
  return Object.keys(x).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => `${k}: ${JSON.stringify(x[k]).slice(0, 160)} → ${JSON.stringify(y[k]).slice(0, 160)}`).join(' | ');
}

// Meter auf dem Grundstück -> Bildpunkte im Editor, ausgemessen an den vier
// Seitenlängen des (rechteckigen) Grundstücks – wie im Test „zeichnen“.
// Nur aufrufen, solange kein Objekt ausgewählt ist.
async function messeGrundstueck(page, breite, tiefe) {
  const s = await page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  if (s.length !== 4) throw new Error(`Erwartet: die 4 Seitenlängen des Grundstücks – gefunden: ${s.length} (${s.map((e) => e.text).join(', ')})`);
  const nachX = [...s].sort((a, b) => a.x - b.x), nachY = [...s].sort((a, b) => a.y - b.y);
  const links = nachX[0], rechts = nachX[3], oben = nachY[0], unten = nachY[3];
  const mitte = { x: (links.x + rechts.x + oben.x + unten.x) / 4, y: (links.y + rechts.y + oben.y + unten.y) / 4 };
  const ex = { x: (rechts.x - links.x) / breite, y: (rechts.y - links.y) / breite };
  const ey = { x: (oben.x - unten.x) / tiefe, y: (oben.y - unten.y) / tiefe };
  page.px = (x, y) => [mitte.x + (x - breite / 2) * ex.x + (y - tiefe / 2) * ey.x, mitte.y + (x - breite / 2) * ex.y + (y - tiefe / 2) * ey.y];
}
const tippeMeter = (page, x, y) => { const [px, py] = page.px(x, y); return tippe(page, px, py); };

// Ein Punkt auf dem Blatt, an dem ein Tipp genau dieses Objekt trifft (wie
// punktVon der Testseite – hier mit dem Garten als Angabe, denn die App
// verrät ihren Garten nicht) – oder null. Den Zustand des Blatts
// (planZustand) gibt es nur im Entwicklungsserver: Dort ist
// src/planansicht.js eine eigene Datei. Die Seite holt sich genau die Datei,
// die auch die App geladen hat – mit derselben Adresse bekommt sie dasselbe
// Modul. (Hat sich die Datei geändert, während der Server lief, hängt Vite
// ein „?t=…“ an; ohne das bekäme die Seite ein zweites, leeres Exemplar.)
const punktImBlatt = (page, garten, id) => page.evaluate(async ([g, i]) => {
  const pd = await import('/src/plandaten.js'); // (nur Rechnen – jedes Exemplar rechnet gleich)
  const modul = performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /\/src\/planansicht\.js(\?|$)/.test(n)).pop() || '/src/planansicht.js';
  const z = (await import(modul)).planZustand();
  if (!z) return null;
  const plan = pd.planAusGarten(g);
  const o = plan.objekte.find((x) => x.id === i);
  if (!o) return null;
  const punkte = o.mitte ? [o.mitte] : o.punkte ? o.punkte : o.form.flat(2);
  const u = o.umriss || { x1: Math.min(...punkte.map((p) => p[0])), x2: Math.max(...punkte.map((p) => p[0])), y1: Math.min(...punkte.map((p) => p[1])), y2: Math.max(...punkte.map((p) => p[1])) };
  const { s, ox, oy } = z.ansicht;
  const flaeche = document.querySelector('.plan-flaeche');
  const r = flaeche.getBoundingClientRect();
  const frei = ([x, y]) => x > z.frei.links && x < z.breite - z.frei.rechts && y > z.frei.oben && y < z.hoehe - z.frei.unten
    && [[0, 0], [-4, -4], [4, -4], [-4, 4], [4, 4]].every(([dx, dy]) => { const e = document.elementFromPoint(r.left + x + dx, r.top + y + dy); return !!e && !!e.closest('.plan-flaeche'); });
  const n = 24, cx = (u.x1 + u.x2) / 2, cy = (u.y1 + u.y2) / 2;
  const kandidaten = [];
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) kandidaten.push([u.x1 + ((u.x2 - u.x1) * a) / n, u.y1 + ((u.y2 - u.y1) * b) / n]);
  kandidaten.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
  for (const p of kandidaten) {
    const t = pd.objektBei(plan, p, s);
    const bild = [ox + p[0] * s, oy - p[1] * s];
    if (t && t.id === o.id && frei(bild)) return { x: r.left + bild[0], y: r.top + bild[1], frei: true };
  }
  return null;
}, [garten, id]);

// Ein Teil von Teil B: frische Seite der App, Ablauf, am Ende die Fehler der
// Seite und die Anfragen an fremde Server als eigene Prüfungen
function teilAppMacher(browser) {
  return async function teilApp(nr, name, deckt, L, optionen, ablauf) {
    if (NUR.length && !deckt.some((a) => NUR.includes(a)) && !NUR.includes('T' + String(nr).toUpperCase())) return;
    if (!dran(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} (${deckt.join(', ')}) ---`);
    let page;
    try {
      page = await neueAppSeite(browser, L, optionen);
      await appLaden(page);
    } catch (e) {
      pruefe(`Teil ${nr}: die App lädt`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      if (page) await page.context().close().catch(() => {});
      return;
    }
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: path.join(AUSGABE, `planansicht-abbruch-teil-${nr}.png`) }).catch(() => {});
    }
    await warte(500); // auch späte Fehler noch mitnehmen
    pruefe(`Teil ${nr}: keine Seitenfehler, keine Warnungen, kein unerwartetes Browser-Fenster`, page.fehler.length === 0, page.fehler.slice(0, 5).join(' | '));
    pruefe(`Teil ${nr}: keine Anfragen an fremde Server (nichts von googleapis, jsdelivr & Co.), das Kataster nur aus dem Nachbau`, page.fremd.length === 0 && page.cdn.length === 0 && page.nachbau.fehler.length === 0, JSON.stringify({ fremd: page.fremd.slice(0, 3), cdn: page.cdn.slice(0, 3), nachbau: page.nachbau.fehler.slice(0, 2) }));
    await page.context().close();
  };
}

// Am Handy tippen, am Rechner klicken – auf einen Knopf, den Playwright
// dafür selbst ins Bild rollt (etwa einen Typ in der Reihe der Typen)
const tippeSel = (page, sel) => (page.L.finger ? page.tap(sel) : page.click(sel));

// B1 – „Meine Gärten“: „Plan ansehen“ an zweiter Stelle, jede Aktion
// einzeilig; das Blatt öffnet den richtigen Garten, „‹ Zurück“ gibt den
// Fokus zurück, gespeichert wird nichts.
async function teilBListe(page) {
  const L = page.L;
  const liste = await listeVermessen(page);
  const folge = liste.filter((g) => JSON.stringify(g.aktionen.map((a) => a.text)) !== JSON.stringify(AKTIONEN)).map((g) => `${g.name}: ${g.aktionen.map((a) => a.text).join(' | ')}`);
  pruefe(`B1 ${L.name}: In „Meine Gärten“ steht unter jedem Garten „Plan ansehen“ an zweiter Stelle (${AKTIONEN.join(' · ')}) – ${liste.length} Gärten`, liste.length >= 3 && folge.length === 0, folge.join(' | '));
  const fb = await fensterBreite(page);
  const mehrzeilig = liste.flatMap((g) => g.aktionen.filter((a) => a.hoch > AKTION_HOECHSTENS_PX || a.zeilen !== 1 || a.rechts > fb.fenster).map((a) => `${g.name}/${a.text}: ${a.hoch} px, ${a.zeilen} Zeile(n), rechts bei ${a.rechts}`));
  pruefe(`B1 ${L.name}: jede Aktion einzeilig (höchstens ${AKTION_HOECHSTENS_PX} px hoch, ihr Text in einer Zeile), nichts ragt zur Seite hinaus (gemessen: ${[...new Set(liste.flatMap((g) => g.aktionen.map((a) => a.hoch)))].join('/')} px)`, mehrzeilig.length === 0 && fb.seite <= fb.fenster, mehrzeilig.join(' | ') + ' ' + JSON.stringify(fb));
  await foto(page, `b1-${L.kurz}-liste`);

  const speicherVorher = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  const laenge0 = await page.evaluate(() => history.length);
  await tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(400);
  const b = await blattStand(page);
  const leiste = await leisteStand(page);
  pruefe(`B1 ${L.name}: „Plan ansehen“ öffnet das Blatt dieses Gartens („${b.name}“, „${b.unter}“) – ohne Editor, mit einem Eintrag im Verlauf`, b.offen && !b.versteckt && b.gezeichnet && b.name === SOLL.beispiel.name && b.unter === unterzeileFuer('beispiel', L.w) && b.vorlesen === SOLL.beispiel.vorlesen && b.quelle === 'liste' && b.eintrag && b.laenge <= laenge0 + 1 && !b.steckbrief && !leiste.offen, JSON.stringify({ ...b, texte: b.texte.length, leiste: leiste.offen }));
  await foto(page, `b1-${L.kurz}-blatt`);
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(400);
  const nach = await blattStand(page);
  const fokus = await page.evaluate(() => { const e = document.activeElement; return e && e.classList.contains('garten__aktion--plan') ? e.closest('.garten').querySelector('.garten__name').textContent : (e ? e.tagName + '.' + e.className : ''); });
  const speicherNachher = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  pruefe(`B1 ${L.name}: „‹ Zurück“ schließt das Blatt – der Fokus steht wieder auf „Plan ansehen“ dieses Gartens, kein Eintrag des Blatts bleibt im Verlauf, der Speicher ist unverändert`, !nach.offen && nach.versteckt && !nach.eintrag && fokus === 'Probeweg 5' && speicherNachher === speicherVorher, JSON.stringify({ offen: nach.offen, eintrag: nach.eintrag, fokus, speicherGleich: speicherNachher === speicherVorher }));
}

// Der zweite Tipp eines Doppeltipps auf „Plan ansehen“ – beim ersten Öffnen
// (der Baustein lädt noch) und danach (er ist schon da, das Blatt steht
// sofort): Das Blatt geht auf, sonst nichts – kein Steckbrief, keine Karte,
// derselbe Stil, ein einziger Eintrag im Verlauf. (Gefunden beim Einbau, E8:
// Ohne Schutz traf der zweite Tipp am Handy das eben erschienene Blatt und
// öffnete den Steckbrief des Objekts, das dort lag.)
async function zweiterTippZaehltNicht(page, wo, stelle, { abstand = 130 } = {}) {
  const L = page.L;
  const laenge0 = await page.evaluate(() => history.length);
  await doppeltippBei(page, await stelle(), abstand);
  await warteAufBlatt(page);
  await warte(700);
  const b = await blattStand(page);
  const legendeSoll = L.lage === 'breit'; // am Rechner steht die Legende von Anfang an als Spalte da
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page).catch(() => {});
  await warte(400);
  const zu = await blattStand(page);
  // (Zwei Einträge im Verlauf hieße: Nach dem einen Schritt zurück läge noch
  // einer des Blatts oben.)
  pruefe(`B1/B2 ${L.name}, ${wo}: Doppeltipp auf „Plan ansehen“ (${abstand} ms) – das Blatt geht auf, sonst nichts: kein Steckbrief, Legende wie immer (${legendeSoll ? 'offen' : 'zu'}), Stil „Skizze“; ein einziger Eintrag im Verlauf (nach „‹ Zurück“ ist er weg)`, b.offen && b.gezeichnet && !b.steckbrief && b.legende === legendeSoll && b.stil === 'skizze' && b.eintrag && b.laenge <= laenge0 + 1 && !zu.offen && !zu.eintrag, JSON.stringify({ offen: b.offen, steckbrief: b.steckbrief, legende: b.legende, stil: b.stil, eintrag: b.eintrag, laenge: `${laenge0} → ${b.laenge}`, nachZurueck: { offen: zu.offen, eintrag: zu.eintrag } }));
}

// B1 am iPhone 13: dazu der Doppeltipp in der Liste und „Weiter planen“ im
// leeren Garten (es öffnet den Editor mit diesem Garten)
async function teilBListeHandy(page) {
  await teilBListe(page);
  // (Der Baustein ist jetzt geladen – das Blatt steht nach einem Tipp sofort.)
  await zweiterTippZaehltNicht(page, 'Liste, Baustein geladen', () => knopfImGarten(page, 'Probeweg 11', '.garten__aktion--plan'));
  await zweiterTippZaehltNicht(page, 'Liste, langsamer Doppeltipp', () => knopfImGarten(page, 'Probeweg 5', '.garten__aktion--plan'), { abstand: 300 });

  await tippeImGarten(page, 'Probeweg 7', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(400);
  const leer = await blattStand(page);
  pruefe(`B1 ${page.L.name}: Der leere Garten zeigt „Noch nichts eingezeichnet.“ mit „Weiter planen“`, leer.offen && leer.leer === 'Noch nichts eingezeichnet. Weiter planen' && leer.name === SOLL.leer.name, JSON.stringify({ leer: leer.leer, name: leer.name }));
  await tippeKnopf(page, '#plan .plan-leer .plan-knopf-haupt');
  await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden, null, { timeout: 20000 });
  await warte(1000);
  const nach = await blattStand(page);
  const l = await leisteStand(page);
  const eingabe = await page.evaluate(() => document.getElementById('search-input').value);
  pruefe(`B1/B2 ${page.L.name}: „Weiter planen“ auf dem Blatt schließt es und öffnet den Editor mit diesem Garten – im leeren Garten steht „Automatisch erfassen“ da, „Plan ansehen“ nicht`, !nach.offen && !nach.eintrag && l.offen && eingabe === 'Probeweg 7' && l.knoepfe.includes('Automatisch erfassen') && !l.plan, JSON.stringify({ blatt: nach.offen, eintrag: nach.eintrag, leiste: l, eingabe }));
}

// B1 am Rechner: dazu „Plan wird geladen …“ (dauert das Laden länger als
// 300 ms) und „Prüfen“ aus der Liste
async function teilBListeRechner(page) {
  // Das Laden des Bausteins dauert diesmal: Die Anfrage wartet, bis der Test
  // sie freigibt.
  let freigeben;
  const schranke = new Promise((weiter) => { freigeben = weiter; });
  await page.route(PLAN_BUENDEL, async (route) => { await schranke; await route.continue().catch(() => {}); });
  const vorher = await suchHinweis(page);
  await tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan');
  await warte(120);
  const frueh = await suchHinweis(page);
  await warte(600);
  const spaet = await suchHinweis(page);
  const ansageLaden = await planAnsage(page);
  freigeben();
  await warteAufBlatt(page);
  await warte(400);
  const danach = await suchHinweis(page);
  await page.unroute(PLAN_BUENDEL);
  pruefe(`B1 ${page.L.name}: Dauert das Laden, steht nach 300 ms „${APP_TEXT.laden}“ unter der Suchleiste (vorher nicht – nichts blitzt auf) und danach wieder, was vorher dastand`, frueh.text === vorher.text && spaet.text === APP_TEXT.laden && spaet.zuSehen && danach.text === vorher.text && danach.fehler === vorher.fehler && danach.zuSehen === vorher.zuSehen, JSON.stringify({ vorher, frueh: frueh.text, spaet, danach }));
  pruefe(`B1 ${page.L.name}: … und Vorlese-Programme sagen „${APP_TEXT.laden}“ an (unsichtbarer Ansagebereich mit role="status")`, angesagt(ansageLaden, APP_TEXT.laden), JSON.stringify(ansageLaden));
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(300);
  await teilBListe(page);
  // Doppelklick (Maus) auf „Plan ansehen“ – der zweite Klick träfe das Blatt
  await zweiterTippZaehltNicht(page, 'Liste', () => knopfImGarten(page, 'Probeweg 11', '.garten__aktion--plan'), { abstand: 150 });

  // „Prüfen“: im Garten mit offenen Vorschlägen
  await tippeImGarten(page, 'Probeweg 13', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(400);
  const b = await blattStand(page);
  pruefe(`B1 ${page.L.name}: Garten mit offenen Vorschlägen – auf dem Blatt „${SOLL.vorschlaege.hinweis}“ mit „Prüfen“`, b.hinweis === SOLL.vorschlaege.hinweis && b.pruefen, JSON.stringify({ hinweis: b.hinweis, pruefen: b.pruefen }));
  await tippeKnopf(page, '#plan .plan-hinweis__knopf');
  await page.waitForFunction(() => { const k = document.getElementById('ed-pruefkarte'); return !!k && !k.hidden && k.getClientRects().length > 0; }, null, { timeout: 20000 });
  await warte(600);
  const nach = await blattStand(page);
  const l = await leisteStand(page);
  const eingabe = await page.evaluate(() => document.getElementById('search-input').value);
  pruefe(`B1 ${page.L.name}: „Prüfen“ (aus der Liste) schließt das Blatt, öffnet den Garten im Editor und beginnt die Prüfung – die Prüf-Karte ist offen, „Plan ansehen“ nicht zu sehen`, !nach.offen && !nach.eintrag && l.pruefkarte && !l.plan && eingabe === 'Probeweg 13', JSON.stringify({ blatt: nach.offen, pruefkarte: l.pruefkarte, plan: l.plan, eingabe }));
  await tippeKnopf(page, '#pk-spaeter');
  await warte(600);
  const spaeter = await leisteStand(page);
  pruefe(`B2 ${page.L.name}: … nach „Später“ steht „Plan ansehen“ wieder da (hinter „Schließen“)`, !spaeter.pruefkarte && spaeter.plan && spaeter.hinterSchliessen, JSON.stringify(spaeter));
}

// B2 – der Knopf im Editor: nur in Ruhe mit Objekten, hinter „Schließen“;
// nicht beim Zeichnen, beim Bearbeiten, während einer Suche; „Plan wird
// geladen …“ in der Leiste; das Blatt zeigt den Plan aus dem Editor; der
// Fokus kommt zurück; ein Doppeltipp öffnet nur das Blatt.
async function teilBEditor(page) {
  const L = page.L;
  await oeffneImEditor(page, 'Probeweg 5');
  const ruhe = await leisteStand(page);
  pruefe(`B2 ${L.name}: In Ruhe (Garten mit Objekten) steht „Plan ansehen“ hinter „Schließen“ – Knöpfe: ${ruhe.knoepfe.join(' · ')}`, ruhe.offen && ruhe.plan && ruhe.hinterSchliessen && ruhe.hinweis === APP_TEXT.neutral && ruhe.knoepfe.indexOf('Plan ansehen') === ruhe.knoepfe.indexOf('Schließen') + 1, JSON.stringify(ruhe));
  await foto(page, `b2-${L.kurz}-leiste`);

  // Zeichnen: ein Typ ist gewählt
  await tippeSel(page, '.chip[data-typ="beet"]');
  await warte(400);
  const zeichnen = await leisteStand(page);
  await tippeSel(page, '.chip[data-typ="beet"]'); // (wieder abwählen)
  await warte(500);
  const wieder1 = await leisteStand(page);
  // Bearbeiten: die Terrasse angetippt
  await messeGrundstueck(page, 22, 38);
  await tippeMeter(page, 8.5, 17.5);
  await warte(600);
  const bearbeiten = await leisteStand(page);
  await tippeKnopf(page, '#ed-confirm');
  await warte(500);
  const wieder2 = await leisteStand(page);
  pruefe(`B2 ${L.name}: nicht beim Zeichnen (Typ „Beet“ gewählt) und nicht beim Bearbeiten (Terrasse angetippt) – danach jedes Mal wieder da`, !zeichnen.plan && !bearbeiten.plan && bearbeiten.eigenschaften && wieder1.plan && wieder2.plan, JSON.stringify({ zeichnen: zeichnen.knoepfe, bearbeiten: bearbeiten.knoepfe, wieder1: wieder1.plan, wieder2: wieder2.plan }));

  // Während einer Suche („Automatisch ergänzen“): Die Antwort des Katasters
  // lässt auf sich warten, bis der Test sie (als Fehler) freigibt.
  // (Gefunden beim Einbau, E5: Sonst ginge nach der Suche die Prüf-Karte
  // hinter dem Blatt auf.)
  // (Die Suche meldet das Scheitern auf der Konsole – hier mit Absicht.)
  page.erlaubt.push(/Failed to fetch/);
  let loslassen;
  const halt = new Promise((weiter) => { loslassen = weiter; });
  await page.route('**/www.wfs.nrw.de/**', async (route) => { await halt; await route.abort().catch(() => {}); });
  await tippeKnopf(page, '#ed-ergaenzen');
  await warte(500);
  const suche = await leisteStand(page);
  loslassen();
  await page.waitForFunction((t) => document.getElementById('ed-hint').textContent !== t, suche.hinweis, { timeout: 10000 }).catch(() => {});
  await warte(500);
  const nachSuche = await leisteStand(page);
  await page.unroute('**/www.wfs.nrw.de/**');
  pruefe(`B2 ${L.name}: nicht, solange eine Suche läuft („${suche.hinweis.slice(0, 40)}…“) – danach wieder („${nachSuche.hinweis.slice(0, 50)}…“)`, !suche.plan && nachSuche.plan && nachSuche.hinweis !== suche.hinweis, JSON.stringify({ suche: suche.knoepfe, nach: nachSuche.knoepfe }));
  // (Die Meldung zur Suche steht einmal da; ein Tipp auf einen Typ und
  // wieder weg bringt den gewohnten Hinweis zurück.)
  await tippeSel(page, '.chip[data-typ="beet"]');
  await warte(300);
  await tippeSel(page, '.chip[data-typ="beet"]');
  await warte(500);

  // „Plan ansehen“ – das Laden dauert (wie oben in der Liste)
  let freigeben;
  const schranke = new Promise((weiter) => { freigeben = weiter; });
  await page.route(PLAN_BUENDEL, async (route) => { await schranke; await route.continue().catch(() => {}); });
  const laenge0 = await page.evaluate(() => history.length);
  await tippeKnopf(page, '#ed-plan');
  await warte(120);
  const frueh = await leisteStand(page);
  await warte(600);
  const spaet = await leisteStand(page);
  freigeben();
  await warteAufBlatt(page);
  await warte(400);
  await page.unroute(PLAN_BUENDEL);
  const b = await blattStand(page);
  pruefe(`B2 ${L.name}: Dauert das Laden, steht nach 300 ms „${APP_TEXT.laden}“ in der Leiste (vorher nicht)`, frueh.hinweis === APP_TEXT.neutral && spaet.hinweis === APP_TEXT.laden, JSON.stringify({ frueh: frueh.hinweis, spaet: spaet.hinweis }));
  pruefe(`B2 ${L.name}: Das Blatt zeigt den Plan aus dem Editor („${b.name}“) – über dem Editor, mit einem Eintrag im Verlauf`, b.offen && b.gezeichnet && b.quelle === 'editor' && b.name === SOLL.beispiel.name && b.vorlesen === SOLL.beispiel.vorlesen && b.eintrag && b.laenge <= laenge0 + 1, JSON.stringify({ ...b, texte: b.texte.length }));
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(400);
  const zu = await leisteStand(page);
  const fokus = await page.evaluate(() => (document.activeElement || {}).id || '');
  pruefe(`B2 ${L.name}: Nach „‹ Zurück“ ist der Editor wie vorher – der gewohnte Hinweis ist zurück, der Fokus steht auf „Plan ansehen“`, zu.offen && zu.plan && zu.hinweis === APP_TEXT.neutral && fokus === 'ed-plan', JSON.stringify({ hinweis: zu.hinweis, plan: zu.plan, fokus }));

  // Doppeltipp auf „Plan ansehen“ – das Blatt steht jetzt sofort
  await zweiterTippZaehltNicht(page, 'Editor', () => knopfMitte(page, '#ed-plan'), { abstand: L.finger ? 130 : 150 });
}

// B2 – mit der Prüf-Karte von Schritt 2: „Plan ansehen“ ist nicht zu sehen,
// solange sie offen ist; „Prüfen“ auf dem Blatt (aus dem Editor) öffnet sie.
async function teilBPruefKarte(page) {
  const L = page.L;
  await oeffneImEditor(page, 'Probeweg 13');
  const ruhe = await leisteStand(page);
  pruefe(`B2 ${L.name}: Garten mit 4 offenen Vorschlägen – in Ruhe „Plan ansehen“ hinter „Schließen“ (${ruhe.knoepfe.join(' · ')})`, ruhe.plan && ruhe.hinterSchliessen && ruhe.knoepfe.includes('Vorschläge prüfen (4)'), JSON.stringify(ruhe));
  await tippeKnopf(page, '#ed-pruefen');
  await page.waitForFunction(() => { const k = document.getElementById('ed-pruefkarte'); return !!k && !k.hidden && k.getClientRects().length > 0; }, null, { timeout: 10000 });
  await warte(500);
  const pk = await leisteStand(page);
  const unter = await page.evaluate(() => { const b = document.getElementById('ed-plan'); return !b.hidden && b.getClientRects().length > 0; });
  pruefe(`B2 ${L.name}: Solange die Prüf-Karte offen ist, ist „Plan ansehen“ nicht zu sehen`, pk.pruefkarte && !pk.plan && !unter, JSON.stringify(pk));
  await tippeKnopf(page, '#pk-spaeter');
  await warte(600);
  const spaeter = await leisteStand(page);
  pruefe(`B2 ${L.name}: … nach „Später“ wieder`, !spaeter.pruefkarte && spaeter.plan, JSON.stringify(spaeter));
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(400);
  const b = await blattStand(page);
  pruefe(`B2 ${L.name}: Auf dem Blatt (aus dem Editor) steht „${SOLL.vorschlaege.hinweis}“ mit „Prüfen“`, b.offen && b.quelle === 'editor' && b.hinweis === SOLL.vorschlaege.hinweis && b.pruefen, JSON.stringify({ hinweis: b.hinweis, pruefen: b.pruefen }));
  await tippeKnopf(page, '#plan .plan-hinweis__knopf');
  await page.waitForFunction(() => { const k = document.getElementById('ed-pruefkarte'); return !!k && !k.hidden && k.getClientRects().length > 0; }, null, { timeout: 10000 });
  await warte(600);
  const nach = await blattStand(page);
  const l = await leisteStand(page);
  pruefe(`B2 ${L.name}: „Prüfen“ schließt das Blatt und beginnt die Prüfung – die Prüf-Karte ist offen, „Plan ansehen“ nicht zu sehen, kein Eintrag des Blatts bleibt im Verlauf`, !nach.offen && !nach.eintrag && l.pruefkarte && !l.plan, JSON.stringify({ blatt: nach.offen, eintrag: nach.eintrag, leiste: l }));
  await tippeKnopf(page, '#pk-spaeter');
  await warte(500);
}

// B1/B2 – Das Laden dauert (beim ersten „Plan ansehen“, langsames Netz),
// und inzwischen fängt man etwas anderes an: Dann geht das Blatt danach
// nicht mehr auf – nicht über der Prüf-Karte, nicht mitten in einer
// Zeichnung, nicht über der Startseite und nicht mit dem Plan eines anderen
// Gartens (Fund der Prüfung des Einbaus). Der Baustein wartet, bis der Test
// ihn freigibt; danach geht „Plan ansehen“ wie gewohnt.
const INZWISCHEN = {
  pruefkarte: { wie: '„Vorschläge prüfen (4)“ getippt – die Prüf-Karte ist offen', garten: 'Probeweg 13', aus: 'editor' },
  zeichnen: { wie: 'Typ „Beet“ gewählt und zwei Ecken gesetzt', garten: 'Probeweg 5', aus: 'editor' },
  schliessen: { wie: '„Schließen“ getippt – die Startseite ist zu sehen', garten: 'Probeweg 5', aus: 'editor' },
  anderer: { wie: '„Schließen“, dann „Probeweg 11“ aus „Meine Gärten“ geöffnet', garten: 'Probeweg 5', aus: 'editor' },
  liste: { wie: 'in „Meine Gärten“ bei „Probeweg 11“ „Weiter planen“ getippt', garten: 'Probeweg 5', aus: 'liste' },
};
const pruefKarteOffen = (page) => page.waitForFunction(() => { const k = document.getElementById('ed-pruefkarte'); return !!k && !k.hidden && k.getClientRects().length > 0; }, null, { timeout: 10000 });
async function teilBInzwischen(page, fall) {
  const L = page.L;
  const f = INZWISCHEN[fall];
  if (f.aus === 'editor') await oeffneImEditor(page, f.garten);
  if (fall === 'zeichnen') await messeGrundstueck(page, 22, 38); // (in Ruhe ausmessen)
  const laenge0 = await page.evaluate(() => history.length);
  let freigeben;
  const schranke = new Promise((weiter) => { freigeben = weiter; });
  await page.route(PLAN_BUENDEL, async (route) => { await schranke; await route.continue().catch(() => {}); });
  if (f.aus === 'editor') await tippeKnopf(page, '#ed-plan');
  else await tippeImGarten(page, f.garten, '.garten__aktion--plan');
  await warte(600); // („Plan wird geladen …“ steht jetzt da)
  // Inzwischen etwas anderes
  if (fall === 'pruefkarte') {
    await tippeKnopf(page, '#ed-pruefen');
    await pruefKarteOffen(page);
  } else if (fall === 'zeichnen') {
    await tippeSel(page, '.chip[data-typ="beet"]');
    await warte(400);
    await tippeMeter(page, 3, 3);
    await warte(300);
    await tippeMeter(page, 7, 3);
  } else if (fall === 'schliessen' || fall === 'anderer') {
    await tippeKnopf(page, '#ed-close');
    await page.waitForFunction(() => document.getElementById('ed-toolbar').hidden, null, { timeout: 10000 });
    await warte(800);
    if (fall === 'anderer') {
      if (await page.evaluate(() => document.getElementById('gaerten').hidden)) await tippeKnopf(page, '#gaerten-knopf');
      await page.waitForFunction(() => !document.getElementById('gaerten').hidden, null, { timeout: 10000 });
      await warte(400);
      await oeffneImEditor(page, 'Probeweg 11');
    }
  } else if (fall === 'liste') {
    await tippeImGarten(page, 'Probeweg 11', '.garten__aktion--weiter');
    await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden, null, { timeout: 20000 });
    await warte(1000);
  }
  await warte(400);
  const zwischen = await leisteStand(page);
  // Jetzt kommt der Baustein (und mit ihm, ohne den Schutz, das Blatt)
  freigeben();
  await warte(2500);
  await page.unroute(PLAN_BUENDEL);
  const b = await blattStand(page);
  const l = await leisteStand(page);
  const eingabe = await page.evaluate(() => document.getElementById('search-input').value);
  const kurz = { blatt: { offen: b.offen, name: b.name, quelle: b.quelle, eintrag: b.eintrag, laenge: `${laenge0} → ${b.laenge}` }, zwischen: { offen: zwischen.offen, hinweis: zwischen.hinweis.slice(0, 40), pruefkarte: zwischen.pruefkarte }, leiste: { offen: l.offen, hinweis: l.hinweis.slice(0, 40), pruefkarte: l.pruefkarte }, eingabe };
  let dahinter = true;
  if (fall === 'pruefkarte') dahinter = l.pruefkarte;
  else if (fall === 'zeichnen') dahinter = l.offen && /^2 Punkt/.test(l.hinweis) && !l.plan;
  else if (fall === 'schliessen') dahinter = !l.offen;
  else dahinter = l.offen && l.plan && eingabe === 'Probeweg 11';
  pruefe(`B${f.aus === 'liste' ? 1 : 2} ${L.name}: Das Laden dauert, inzwischen ${f.wie} – danach geht das Blatt nicht auf (kein Eintrag im Verlauf), und dahinter bleibt alles, wie es ist`, !b.offen && b.versteckt && !b.eintrag && b.laenge === laenge0 && dahinter, JSON.stringify(kurz));
  await foto(page, `b-inzwischen-${fall}-${L.kurz}`);
  // Aufräumen – und danach geht „Plan ansehen“ wie gewohnt (der Baustein
  // ist jetzt da)
  if (fall === 'pruefkarte') {
    await tippeKnopf(page, '#pk-spaeter');
    await warte(600);
    const spaeter = await leisteStand(page);
    pruefe(`B2 ${L.name}: … nach „Später“ steht der gewohnte Hinweis da (nicht „${APP_TEXT.laden}“), und „Plan ansehen“ wieder`, spaeter.plan && spaeter.hinweis !== APP_TEXT.laden && !spaeter.pruefkarte, JSON.stringify({ hinweis: spaeter.hinweis, plan: spaeter.plan }));
  } else if (fall === 'zeichnen') {
    await tippeKnopf(page, '#ed-cancel');
    await warte(500);
  }
  if (fall !== 'schliessen') {
    await tippeKnopf(page, '#ed-plan');
    await warteAufBlatt(page);
    await warte(400);
    const wieder = await blattStand(page);
    const soll = fall === 'pruefkarte' ? SOLL.vorschlaege.name : fall === 'zeichnen' ? SOLL.beispiel.name : SOLL.schmal.name;
    pruefe(`B2 ${L.name}: … danach öffnet „Plan ansehen“ das Blatt wie gewohnt („${wieder.name}“)`, wieder.offen && wieder.quelle === 'editor' && wieder.name === soll, JSON.stringify({ offen: wieder.offen, name: wieder.name }));
    await tippeKnopf(page, '#plan .plan-zurueck');
    await warteBlattZu(page);
  }
}

// B1/B2 – Ein Doppeltipp auf den Knopf, der das Blatt schließt („‹ Zurück“,
// „Prüfen“): Der zweite Tipp trifft nicht die App darunter – die
// Flächenbilanz klappt nicht auf oder zu, das Suchfeld bekommt nicht den
// Fokus, die Prüf-Karte springt nicht weiter (Fund der Prüfung des
// Einbaus). Andere Tipps zählen gleich wieder: an anderer Stelle sofort,
// an derselben Stelle nach 0,5 s.
const bilanzKopf = (page) => page.evaluate(() => { const k = document.getElementById('bilanz-kopf'); return k ? k.getAttribute('aria-expanded') : null; });
const fokusIst = (page) => page.evaluate(() => { const e = document.activeElement; if (!e) return ''; if (e.classList.contains('garten__aktion--plan')) return 'Plan ansehen bei ' + e.closest('.garten').querySelector('.garten__name').textContent; return e.id || String(e.className || e.tagName); });
async function teilBDoppeltippZu(page) {
  const L = page.L;
  const abstand = L.finger ? 200 : 180;
  const blattAusEditor = async () => { await tippeKnopf(page, '#ed-plan'); await warteAufBlatt(page); await warte(700); };
  // 1. Editor, „‹ Zurück“ doppelt
  await oeffneImEditor(page, 'Probeweg 5');
  await blattAusEditor();
  const bilanz0 = await bilanzKopf(page);
  await doppeltippBei(page, await knopfMitte(page, '#plan .plan-zurueck'), abstand);
  await warteBlattZu(page).catch(() => {});
  await warte(900);
  const zu1 = await blattStand(page);
  const bilanz1 = await bilanzKopf(page);
  const fokus1 = await fokusIst(page);
  pruefe(`B2 ${L.name}: Doppeltipp auf „‹ Zurück“ (${abstand} ms) im Editor – das Blatt geht zu, sonst nichts: Die Flächenbilanz bleibt ${bilanz0 === 'true' ? 'auf' : 'zu'}geklappt, der Fokus steht auf „Plan ansehen“`, !zu1.offen && !zu1.eintrag && bilanz1 === bilanz0 && fokus1 === 'ed-plan', JSON.stringify({ blatt: zu1.offen, eintrag: zu1.eintrag, bilanz: `${bilanz0} → ${bilanz1}`, fokus: fokus1 }));
  // 2. … ein Tipp an anderer Stelle gleich danach zählt (er trifft dort
  // den Kopf der Flächenbilanz), ebenso einer an derselben Stelle nach
  // 0,7 s
  for (const [wie, versatz, ms] of [['an anderer Stelle (120 Bildpunkte daneben), 250 ms danach', 120, 250], ['an derselben Stelle, 700 ms danach', 0, 700]]) {
    await blattAusEditor();
    const p = await knopfMitte(page, '#plan .plan-zurueck');
    const vor = await bilanzKopf(page);
    await tippe(page, p.x, p.y);
    await warte(ms);
    const unter = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('#bilanz-kopf'); }, [p.x + versatz, p.y]);
    await tippe(page, p.x + versatz, p.y);
    await warte(700);
    const nach = await bilanzKopf(page);
    pruefe(`B2 ${L.name}: … ein Tipp ${wie} zählt wie immer – die Flächenbilanz klappt ${vor === 'true' ? 'zu' : 'auf'}`, unter && (await blattStand(page)).offen === false && nach !== vor, JSON.stringify({ unterDemTipp: unter, bilanz: `${vor} → ${nach}` }));
    if (nach !== vor) { await tippeKnopf(page, '#bilanz-kopf'); await warte(500); } // (wieder wie vorher)
  }
  await tippeKnopf(page, '#ed-close');
  await page.waitForFunction(() => document.getElementById('ed-toolbar').hidden, null, { timeout: 10000 });
  await warte(800);

  // 3. „Meine Gärten“, „‹ Zurück“ doppelt
  if (await page.evaluate(() => document.getElementById('gaerten').hidden)) await tippeKnopf(page, '#gaerten-knopf');
  await page.waitForFunction(() => !document.getElementById('gaerten').hidden, null, { timeout: 10000 });
  await warte(500);
  await tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(700);
  await doppeltippBei(page, await knopfMitte(page, '#plan .plan-zurueck'), abstand);
  await warteBlattZu(page).catch(() => {});
  await warte(900);
  const zu3 = await blattStand(page);
  const fokus3 = await fokusIst(page);
  pruefe(`B1 ${L.name}: Doppeltipp auf „‹ Zurück“ (${abstand} ms) in „Meine Gärten“ – das Blatt geht zu, der Fokus steht auf „Plan ansehen“ (nicht im Suchfeld darunter)`, !zu3.offen && !zu3.eintrag && fokus3 === 'Plan ansehen bei Probeweg 5', JSON.stringify({ blatt: zu3.offen, fokus: fokus3 }));

  // 4. Editor mit offenen Vorschlägen, „Prüfen“ doppelt
  await oeffneImEditor(page, 'Probeweg 13');
  await blattAusEditor();
  await doppeltippBei(page, await knopfMitte(page, '#plan .plan-hinweis__knopf'), abstand);
  await pruefKarteOffen(page).catch(() => {});
  await warte(900);
  const zu4 = await blattStand(page);
  const pk = await page.evaluate(() => ({ nummer: document.getElementById('pk-nummer').textContent, status: document.getElementById('pk-status').textContent, offen: !document.getElementById('ed-pruefkarte').hidden }));
  const fokus4 = await fokusIst(page);
  pruefe(`B2 ${L.name}: Doppeltipp auf „Prüfen“ (${abstand} ms) – das Blatt geht zu, die Prüf-Karte beginnt mit „Vorschlag 1“ („${pk.status}“), der zweite Tipp wählt keinen anderen Vorschlag`, !zu4.offen && !zu4.eintrag && pk.offen && pk.nummer === 'Vorschlag 1' && !/ von /.test(pk.status) && fokus4 === 'pk-nummer', JSON.stringify({ blatt: zu4.offen, pk, fokus: fokus4 }));
  await tippeKnopf(page, '#pk-spaeter');
  await warte(500);
}

// B2 – Doppeltipp auf „Plan ansehen“ dort, wo auf dem Blatt danach der Plan
// liegt (iPhone 13 quer: der Knopf steht unten mittig, auf dem Blatt liegt
// dort der Hauszugang). Ohne den Schutz (siehe zweiterTippZaehltNicht)
// öffnete der zweite Tipp hier einen Steckbrief – am iPhone 13 hochkant
// und am Rechner liegt an der Stelle leeres Papier, und eine Prüfung
// dort merkte nicht, wenn der Klick nicht ans Blatt weitergegeben würde
// (Fund der Prüfung des Einbaus).
async function teilBEditorQuer(page) {
  await oeffneImEditor(page, 'Probeweg 5');
  // Erst einmal öffnen und schließen: Dann ist der Baustein da, und das
  // Blatt steht nach dem ersten Tipp sofort (sonst träfe der zweite Tipp
  // noch die Leiste).
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(500);
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(800);
  const p = await knopfMitte(page, '#ed-plan');
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(700);
  // Was läge auf dem Blatt unter der Stelle des Knopfs? (Sonst prüfte der
  // Teil nichts.)
  const darunter = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('.plan-flaeche'); }, [p.x, p.y]);
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(800);
  pruefe(`B2 ${page.L.name}: Auf dem Blatt liegt dort, wo im Editor „Plan ansehen“ steht, der Plan (sonst prüfte der folgende Doppeltipp nichts)`, darunter, JSON.stringify(p));
  await zweiterTippZaehltNicht(page, 'Editor, der Knopf über dem Plan', () => knopfMitte(page, '#ed-plan'));
}

// B4 – ein eben getippter Name steht auf dem Blatt – auch, wenn das
// Speichern scheitert (voller Speicher)
async function teilBName(page, gartenMitNamen) {
  const L = page.L;
  await oeffneImEditor(page, 'Probeweg 5');
  await messeGrundstueck(page, 22, 38);
  // Die Terrasse antippen, ihren Namen tippen und gleich „Fertig“ (ohne Enter)
  await tippeMeter(page, 8.5, 17.5);
  await warte(600);
  await tippeKnopf(page, '#ed-name');
  await page.keyboard.type('Sonnenterrasse', { delay: 20 });
  await tippeKnopf(page, '#ed-confirm');
  await warte(500);
  const gespeichert = await page.evaluate(() => (JSON.parse(localStorage.getItem('gruenriss:garten:g-beispiel')).objekte.find((o) => o.id === 'beispiel-5') || {}).name || '');
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(400);
  let b = await blattStand(page);
  let p = await punktImBlatt(page, gartenMitNamen(['Sonnenterrasse']), 'beispiel-5');
  let sb = null;
  if (p) { await tippe(page, p.x, p.y); await warte(400); sb = await steckbrief(page); }
  const etikett1 = b.texte.find((t) => t.startsWith('Sonnenterrasse'));
  pruefe(`B4 ${L.name}: Ein eben getippter Name („Sonnenterrasse“, danach gleich „Fertig“) steht auf dem Blatt – der Steckbrief heißt so${L.lage === 'breit' ? ', das Etikett auch' : ''} (${etikett1 ? `„${etikett1}“` : 'Etikett weggelassen'})`, gespeichert === 'Sonnenterrasse' && b.offen && !!sb && sb.titel === 'Sonnenterrasse' && sb.typ === 'Terrasse' && (L.lage !== 'breit' || etikett1 === 'Sonnenterrasse · 45 m²'), JSON.stringify({ gespeichert, steckbrief: sb, etikett: etikett1 || null }));
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(400);

  // Jetzt ist der Speicher voll: Jeder Versuch, einen Garten zu speichern,
  // scheitert (wie im Test „gaerten“). Die App meldet das auch auf der
  // Konsole – hier mit Absicht.
  page.erlaubt.push(/Speichern fehlgeschlagen/);
  await page.evaluate(() => {
    const echt = Storage.prototype.setItem;
    Storage.prototype.setItem = function (schluessel, wert) {
      if (String(schluessel).startsWith('gruenriss:garten:')) throw new DOMException('voll', 'QuotaExceededError');
      return echt.call(this, schluessel, wert);
    };
  });
  const speicherVorher = await page.evaluate(() => localStorage.getItem('gruenriss:garten:g-beispiel'));
  await tippeMeter(page, 15.5, 34.5); // das Gewächshaus
  await warte(600);
  await tippeKnopf(page, '#ed-name');
  await page.keyboard.type('Tomatenhaus', { delay: 20 });
  // Gleich „Fertig“ (ohne Enter): Mit dem Tipp verlässt der Name das Feld,
  // der Editor versucht zu speichern, und die Warnung erscheint. Sie steht
  // unter den Knöpfen und schob die Leiste früher mitten im Tipp ein Stück
  // höher (am Rechner um 25 px, am iPhone 13 um 42 px): Das Loslassen traf
  // die Warnung bzw. die Leiste, und erst ein zweiter Tipp wirkte (gefunden
  // beim Einbau, E8 – ein Verhalten des Editors von früher). Jetzt kommt die
  // Warnung erst nach dem Tipp, und der erste Tipp auf „Fertig“ wirkt.
  await tippeKnopf(page, '#ed-confirm');
  await warte(500);
  const erster = await leisteStand(page);
  pruefe(`B4 ${L.name}: Speicher voll, nach dem Namen gleich „Fertig“ (ohne Enter) – schon der erste Tipp beendet die Bearbeitung, danach steht die Warnung da`, erster.warnung && !erster.eigenschaften && !erster.knoepfe.includes('Fertig'), JSON.stringify({ warnung: erster.warnung, eigenschaften: erster.eigenschaften, knoepfe: erster.knoepfe }));
  // (Wirkte er nicht, beendet ein zweiter Tipp die Bearbeitung – damit der
  // Rest des Teils trotzdem prüfen kann, was auf dem Blatt steht.)
  if (erster.eigenschaften) {
    await tippeKnopf(page, '#ed-confirm');
    await warte(500);
  }
  const l = await leisteStand(page);
  const speicherNachher = await page.evaluate(() => localStorage.getItem('gruenriss:garten:g-beispiel'));
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(400);
  b = await blattStand(page);
  p = await punktImBlatt(page, gartenMitNamen(['Sonnenterrasse', 'Tomatenhaus']), 'beispiel-12');
  sb = null;
  if (p) { await tippe(page, p.x, p.y); await warte(400); sb = await steckbrief(page); }
  const etikett2 = b.texte.find((t) => t.startsWith('Tomatenhaus'));
  pruefe(`B4 ${L.name}: Speicher voll – der Name „Tomatenhaus“ ist nicht gespeichert (die Warnung steht da), steht aber trotzdem auf dem Blatt: Es zeigt den Plan aus dem Editor (Steckbrief „Tomatenhaus“${etikett2 ? `, Etikett „${etikett2}“` : ''})`, l.warnung && speicherNachher === speicherVorher && !speicherNachher.includes('Tomatenhaus') && b.offen && !!sb && sb.titel === 'Tomatenhaus' && sb.typ === 'Gewächshaus' && (L.lage !== 'breit' || etikett2 === 'Tomatenhaus · 9 m²'), JSON.stringify({ warnung: l.warnung, gespeichertGleich: speicherNachher === speicherVorher, steckbrief: sb, etikett: etikett2 || null }));
  await foto(page, `b4-${L.kurz}-voller-speicher`);
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(300);
}

// B5 – Solange das Blatt offen ist, wirken die Tasten des Editors nicht;
// Esc schließt nur das Blatt (der Reihe nach erst den Steckbrief)
async function teilBTasten(page, gartenMitNamen) {
  const L = page.L;
  await oeffneImEditor(page, 'Probeweg 5');
  await messeGrundstueck(page, 22, 38);
  // Eine Änderung, die „Rückgängig“ zurücknehmen könnte: ein Name
  await tippeMeter(page, 8.5, 17.5);
  await warte(600);
  await tippeKnopf(page, '#ed-name');
  await page.keyboard.type('Sonnenterrasse', { delay: 20 });
  await tippeKnopf(page, '#ed-confirm');
  await warte(500);
  const bild0 = await editorBild(page, 'g-beispiel');
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(400);
  for (const taste of ['Control+z', 'Control+y', 'Control+Shift+z', 'Delete', 'Backspace']) { await page.keyboard.press(taste); await warte(250); }
  const offen = await blattStand(page);
  await page.keyboard.press('Escape');
  await warteBlattZu(page);
  await warte(400);
  const zu = await blattStand(page);
  const bild1 = await editorBild(page, 'g-beispiel');
  pruefe(`B5 ${L.name}: Bei offenem Blatt ändern Strg + Z, Strg + Y, Strg + Umschalt + Z, Entf und Rücktaste nichts – Esc schließt nur das Blatt, der Editor steht unverändert da (Name, „Rückgängig“ bedienbar)`, offen.offen && !zu.offen && !zu.eintrag && bild1 === bild0 && JSON.parse(bild0).verlauf === 'an/aus' && JSON.parse(bild0).leiste, bildUnterschied(bild0, bild1) || JSON.stringify({ offen: offen.offen, zu: zu.offen, verlauf: JSON.parse(bild0).verlauf }));
  // Mit offenem Steckbrief: Esc schließt erst ihn, dann das Blatt
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(400);
  const p = await punktImBlatt(page, gartenMitNamen(['Sonnenterrasse']), HAUS);
  if (p) { await tippe(page, p.x, p.y); await warte(400); }
  const mitSb = await blattStand(page);
  await page.keyboard.press('Escape');
  await warte(400);
  const nachEins = await blattStand(page);
  await page.keyboard.press('Escape');
  await warteBlattZu(page);
  await warte(400);
  const bild2 = await editorBild(page, 'g-beispiel');
  pruefe(`B5 ${L.name}: Mit offenem Steckbrief schließt das erste Esc nur ihn, das zweite das Blatt – der Editor bleibt, wie er war`, mitSb.steckbrief && nachEins.offen && !nachEins.steckbrief && bild2 === bild0, bildUnterschied(bild0, bild2) || JSON.stringify({ steckbrief: mitSb.steckbrief, nachEins: { offen: nachEins.offen, steckbrief: nachEins.steckbrief } }));
  // Jetzt wirken die Tasten wieder: Strg + Z nimmt den Namen zurück
  await page.keyboard.press('Control+z');
  await warte(500);
  const name = await page.evaluate(() => (JSON.parse(localStorage.getItem('gruenriss:garten:g-beispiel')).objekte.find((o) => o.id === 'beispiel-5') || {}).name || '');
  pruefe(`B5 ${L.name}: … und danach wirken die Tasten wieder: Strg + Z nimmt den Namen zurück`, name === '' && JSON.parse(await editorBild(page, 'g-beispiel')).verlauf === 'aus/an', `Name „${name}“`);
}

// B6 – Der Baustein lässt sich nicht laden (nach einem Update, ohne Netz):
// eine Meldung, kein halbes Blatt – in der Liste und im Editor
async function teilBNichtLadbar(page) {
  const L = page.L;
  // Die Konsole meldet das Scheitern – hier mit Absicht
  page.erlaubt.push(/Planansicht: Baustein nicht geladen/, /Failed to fetch dynamically imported module/, /error loading dynamically imported module/i, /Importing a module script failed/);
  await page.route(PLAN_BUENDEL, (route) => route.abort());
  const laenge0 = await page.evaluate(() => history.length);
  await tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan');
  await page.waitForFunction((t) => document.getElementById('search-hint').textContent.trim() === t, APP_TEXT.nichtLadbar, { timeout: 10000 }).catch(() => {});
  await warte(300);
  const h = await suchHinweis(page);
  const b = await blattStand(page);
  pruefe(`B6 ${L.name}, Liste: „${APP_TEXT.nichtLadbar}“ unter der Suchleiste – kein halbes Blatt (das Blatt ist zu und leer), kein Eintrag im Verlauf`, h.text === APP_TEXT.nichtLadbar && h.fehler && h.zuSehen && !b.offen && b.versteckt && b.kinder === 0 && !b.eintrag && b.laenge === laenge0, JSON.stringify({ h, offen: b.offen, kinder: b.kinder, eintrag: b.eintrag, laenge: `${laenge0} → ${b.laenge}` }));
  const ansage1 = await planAnsage(page);
  pruefe(`B6 ${L.name}, Liste: … und Vorlese-Programme sagen die Meldung an (role="status")`, angesagt(ansage1, APP_TEXT.nichtLadbar), JSON.stringify(ansage1));
  await foto(page, `b6-${L.kurz}-liste`);
  await oeffneImEditor(page, 'Probeweg 5');
  // (Die Ansage von eben leeren – es kommt dieselbe Meldung: Sie muss neu
  // hineinkommen.)
  await page.evaluate(() => { document.getElementById('plan-ansage').textContent = ''; });
  await tippeKnopf(page, '#ed-plan');
  await page.waitForFunction((t) => document.getElementById('ed-hint').textContent === t, APP_TEXT.nichtLadbar, { timeout: 10000 }).catch(() => {});
  await warte(300);
  const l = await leisteStand(page);
  const b2 = await blattStand(page);
  pruefe(`B6 ${L.name}, Editor: dieselbe Meldung in der Leiste – kein halbes Blatt, der Editor bleibt offen`, l.offen && l.hinweis === APP_TEXT.nichtLadbar && l.plan && !b2.offen && b2.kinder === 0 && !b2.eintrag, JSON.stringify({ hinweis: l.hinweis, offen: b2.offen, kinder: b2.kinder }));
  const ansage2 = await planAnsage(page);
  pruefe(`B6 ${L.name}, Editor: … und Vorlese-Programme sagen sie an (role="status")`, angesagt(ansage2, APP_TEXT.nichtLadbar), JSON.stringify(ansage2));
  // Die Meldung steht einmal da: Nach dem nächsten Schritt kommt der
  // gewohnte Hinweis zurück.
  await tippeSel(page, '.chip[data-typ="beet"]');
  await warte(300);
  await tippeSel(page, '.chip[data-typ="beet"]');
  await warte(500);
  pruefe(`B6 ${L.name}, Editor: … nach dem nächsten Schritt steht wieder der gewohnte Hinweis da`, (await leisteStand(page)).hinweis === APP_TEXT.neutral, (await leisteStand(page)).hinweis);
  await page.unroute(PLAN_BUENDEL);
}

// B7 – Ein alter Plan ohne Umriss: eine Meldung statt des Blatts; nach
// „Weiter planen“ (das holt den Umriss aus dem Kataster – hier: aus dem
// Nachbau) geht es – im Editor und danach auch aus der Liste
async function teilBAlterPlan(page) {
  const L = page.L;
  await tippeImGarten(page, 'Altgarten', '.garten__aktion--plan');
  await page.waitForFunction((t) => document.getElementById('search-hint').textContent.trim() === t, APP_TEXT.keinUmriss, { timeout: 10000 }).catch(() => {});
  await warte(300);
  const h = await suchHinweis(page);
  const b = await blattStand(page);
  pruefe(`B7 ${L.name}: Alter Plan ohne Umriss – „${APP_TEXT.keinUmriss}“ unter der Suchleiste, kein Blatt, keine Anfrage ans Kataster`, h.text === APP_TEXT.keinUmriss && h.fehler && !b.offen && b.versteckt && !b.eintrag && page.nachbau.anfragen === 0, JSON.stringify({ h, offen: b.offen, kataster: page.nachbau.anfragen }));
  const ansage = await planAnsage(page);
  pruefe(`B7 ${L.name}: … und Vorlese-Programme sagen die Meldung an (role="status")`, angesagt(ansage, APP_TEXT.keinUmriss), JSON.stringify(ansage));
  await tippeImGarten(page, 'Altgarten', '.garten__aktion--weiter');
  await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden, null, { timeout: 20000 });
  await warte(1000);
  const ring = await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('gruenriss:garten:g-altgarten')); return Array.isArray(g.flurstuecke[0].ring25832) && g.flurstuecke[0].ring25832.length > 3; });
  const l = await leisteStand(page);
  pruefe(`B7 ${L.name}: „Weiter planen“ holt den Umriss (eine Anfrage ans Kataster, hier aus dem Nachbau) und speichert ihn; im Editor steht „Plan ansehen“ da`, ring && page.nachbau.zahl('kennzeichen') === 1 && l.offen && l.plan, JSON.stringify({ ring, kataster: page.nachbau.liste.map((a) => a.art), plan: l.plan }));
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(400);
  const b2 = await blattStand(page);
  pruefe(`B7 ${L.name}: … dann geht es: Das Blatt zeigt „Altgarten“ mit dem Rosenbeet`, b2.offen && b2.gezeichnet && b2.name === 'Altgarten' && b2.texte.some((t) => t.startsWith('Rosenbeet')), JSON.stringify({ name: b2.name, texte: b2.texte }));
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(300);
  await tippeKnopf(page, '#ed-close');
  await page.waitForFunction(() => document.getElementById('ed-toolbar').hidden, null, { timeout: 10000 });
  await warte(800);
  // (Nach „Schließen“ ist die Liste zu – „Meine Gärten“ öffnet sie.)
  if (await page.evaluate(() => document.getElementById('gaerten').hidden)) await tippeKnopf(page, '#gaerten-knopf');
  await page.waitForFunction(() => !document.getElementById('gaerten').hidden, null, { timeout: 10000 });
  await warte(500);
  const anfragen = page.nachbau.anfragen;
  await tippeImGarten(page, 'Altgarten', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(400);
  const b3 = await blattStand(page);
  pruefe(`B7 ${L.name}: … und danach auch aus der Liste, ohne das Kataster noch einmal zu fragen`, b3.offen && b3.name === 'Altgarten' && page.nachbau.anfragen === anfragen, JSON.stringify({ offen: b3.offen, kataster: `${anfragen} → ${page.nachbau.anfragen}` }));
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
}

// B8 – Beim ersten Öffnen kommen nur eigene Dateien: der Baustein (JS und
// CSS) und die Handschrift Caveat – nur ihr lateinischer Teil; nichts von
// googleapis oder jsdelivr. Vorher ist nichts davon geladen, danach geht
// es auch ohne Netz. (Liest nur die Seite – so lässt sich der Teil auch
// gegen den Bau der App laufen lassen: … <Adresse von „vite preview“> TB8)
async function teilBDateien(page) {
  const L = page.L;
  const vorher = page.anfragen.filter((a) => PLAN_DATEIEN.test(a.url)).map((a) => a.url);
  pruefe(`B8 ${L.name}: Beim Start lädt die App nichts von der Planansicht (weder Baustein noch rough.js noch Caveat)`, vorher.length === 0, vorher.join(' | '));
  const n0 = page.anfragen.length;
  await tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(1200); // (auch Schriften, die etwas später kommen)
  const neu = page.anfragen.slice(n0).filter((a) => ['script', 'stylesheet', 'font', 'fetch', 'xhr', 'document'].includes(a.typ) && !APP_DIENSTE.some((d) => a.url.includes('//' + d + '/')));
  const kurz = (u) => u.replace(ADRESSE, '/').replace(/\?.*$/, '');
  const fremde = neu.filter((a) => !a.eigen).map((a) => a.url);
  const js = neu.filter((a) => a.typ === 'script' && /planansicht[^/]*\.js/.test(a.url));
  const css = neu.filter((a) => /planansicht[^/]*\.css/.test(a.url));
  const schriften = neu.filter((a) => a.typ === 'font').map((a) => kurz(a.url));
  const caveatLatein = schriften.filter((u) => /caveat-latin-wght-normal/.test(u));
  console.log(`      B8 beim ersten Öffnen geladen (${neu.length}): ${neu.map((a) => `${a.typ} ${kurz(a.url)}`).join(', ')}`);
  pruefe(`B8 ${L.name}: Beim ersten Öffnen nur eigene Dateien – der Baustein (JS: ${js.length}, CSS: ${css.length}) und die Handschrift Caveat, nur Latein (${schriften.join(', ') || 'keine Schrift'}); nichts von fremden Servern`, fremde.length === 0 && page.cdn.length === 0 && js.length >= 1 && css.length >= 1 && caveatLatein.length === 1 && schriften.length === 1, JSON.stringify({ fremde, cdn: page.cdn, schriften }));
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(300);

  // Ohne Netz (jede Anfrage scheitert): Der Baustein ist schon da – das
  // Blatt eines anderen Gartens geht trotzdem auf.
  const n1 = page.anfragen.length;
  await page.route('**/*', (route) => route.abort());
  await tippeImGarten(page, 'Probeweg 11', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(600);
  const b = await blattStand(page);
  const ohneNetz = page.anfragen.slice(n1).filter((a) => ['script', 'stylesheet', 'font'].includes(a.typ)).map((a) => kurz(a.url));
  pruefe(`B8 ${L.name}: Einmal geladen, geht das Blatt auch ohne Netz auf (ein anderer Garten, keine neue Datei nötig)`, b.offen && b.gezeichnet && b.name === SOLL.schmal.name && ohneNetz.length === 0, JSON.stringify({ offen: b.offen, name: b.name, angefragt: ohneNetz }));
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await page.unroute('**/*');
}

// B9 – Die Zurück-Geste aus dem Editor (history.back(), so wie die
// Wischgeste oder die Zurück-Taste des Browsers): Das Blatt geht zu, der
// Editor steht unverändert da, kein Eintrag des Blatts bleibt im Verlauf –
// auch nicht nach mehrmaligem Öffnen, auch nicht mit offenem Steckbrief.
async function teilBZurueck(page, beispiel) {
  const L = page.L;
  await oeffneImEditor(page, 'Probeweg 5');
  const bild0 = await editorBild(page, 'g-beispiel');
  const laenge0 = await page.evaluate(() => history.length);
  const schritte = [];
  for (let i = 1; i <= 3; i++) {
    await tippeKnopf(page, '#ed-plan');
    await warteAufBlatt(page);
    await warte(300);
    const offen = await blattStand(page);
    if (i === 3) {
      // diesmal mit offenem Steckbrief (das Haus)
      const p = await punktImBlatt(page, beispiel, HAUS);
      if (p) { await tippe(page, p.x, p.y); await warte(400); }
    }
    const mitSb = (await blattStand(page)).steckbrief;
    await page.evaluate(() => history.back());
    await warteBlattZu(page).catch(() => {});
    await warte(500);
    const zu = await blattStand(page);
    const bild = await editorBild(page, 'g-beispiel');
    schritte.push({ i, eintragOffen: offen.eintrag, laengeOffen: offen.laenge, steckbrief: mitSb, zu: !zu.offen && zu.versteckt, eintrag: zu.eintrag, laenge: zu.laenge, fokus: zu.fokus, gleich: bild === bild0, unterschied: bild === bild0 ? '' : bildUnterschied(bild0, bild) });
  }
  const ok = schritte.every((s) => s.eintragOffen && s.zu && !s.eintrag && s.laenge === laenge0 + 1 && s.laengeOffen === laenge0 + 1 && s.gleich && s.fokus === 'ed-plan');
  pruefe(`B9 ${L.name}: Zurück-Geste (history.back()) aus dem Editor, dreimal – das Blatt geht zu (auch mit offenem Steckbrief), der Editor steht unverändert da, kein Eintrag des Blatts bleibt, der Verlauf wächst nicht (${laenge0} → ${schritte.map((s) => s.laenge).join(', ')})`, ok && schritte[2].steckbrief, JSON.stringify(schritte));
  await foto(page, `b9-${L.kurz}-nach-zurueck`);
}

// B10 – Der Link „Lizenzen“ in der Quellenangabe der Karte (das „ⓘ“ unten
// rechts – kompakt, wie MapLibre sie zeigt; aufgeklappt, bis die Karte zum
// ersten Mal verschoben wird): Er steht dort, öffnet in einem neuen Tab, und
// seine Adresse – relativ zur Basis der App – liefert genau die Datei
// public/lizenzen.txt (Status 200). Er verdeckt nichts: Die aufgeklappte
// Quellenangabe bleibt eine Zeile, und kein Knopf der App liegt unter ihr –
// weder auf dem Startbildschirm (mit „Meine Gärten“) noch im Editor. (Am
// Handy liegt sie dort unter der Liste bzw. der Leiste, wie vorher die
// Quellenangabe des Luftbilds; am Rechner steht sie frei neben der Leiste
// und lässt sich antippen.) Angeklickt wird der Link nicht – er öffnete
// einen neuen Tab.
async function teilBLizenzLink(page) {
  const L = page.L;
  // (Die Angabe des Luftbilds kommt mit dem Kartenstil – kurz abwarten)
  await page.waitForFunction(() => /Geobasis/.test((document.querySelector('.maplibregl-ctrl-attrib-inner') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => {});
  const quellenangabe = () => page.evaluate(() => {
    const kasten = document.querySelector('.maplibregl-ctrl-attrib');
    if (!kasten) return null;
    const innen = kasten.querySelector('.maplibregl-ctrl-attrib-inner');
    const a = [...kasten.querySelectorAll('a')].find((e) => e.textContent.trim() === 'Lizenzen');
    const r = kasten.getBoundingClientRect();
    // Wie viele Zeilen? (Gezählt an den Zeilen ihres Texts – Rechtecke, deren
    // Oberkanten mehr als 4 px auseinanderliegen, stehen in verschiedenen
    // Zeilen; zugeklappt: 0)
    let zeilen = 0;
    if (innen) {
      const bereich = document.createRange();
      bereich.selectNodeContents(innen);
      let letzte = -Infinity;
      for (const oben of [...bereich.getClientRects()].filter((z) => z.width > 0).map((z) => z.top).sort((p, q) => p - q)) {
        if (oben > letzte + 4) zeilen++;
        letzte = oben;
      }
    }
    // Welcher sichtbare Knopf (oder Link, Eingabefeld) der App liegt unter
    // ihr? (In seiner Mitte liegt dann die Quellenangabe obenauf.)
    const knoepfe = [...document.querySelectorAll('button, a, input, select, summary')].filter((e) => !e.closest('.maplibregl-control-container') && !e.closest('[hidden]') && e.getClientRects().length);
    const darunter = knoepfe.filter((e) => {
      const b = e.getBoundingClientRect();
      if (b.width < 2 || b.height < 2) return false;
      const oben = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return !!oben && !!oben.closest('.maplibregl-ctrl-attrib');
    }).map((e) => e.id || String(e.className || e.tagName));
    let link = null;
    if (a) {
      const b = a.getBoundingClientRect();
      const oben = b.width ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null;
      link = { href: a.href, roh: a.getAttribute('href'), ziel: a.getAttribute('target'), rel: a.getAttribute('rel') || '', frei: !!oben && (oben === a || a.contains(oben)) };
    }
    return { text: innen ? innen.textContent.replace(/\s+/g, ' ').trim() : '', aufgeklappt: kasten.classList.contains('maplibregl-compact-show'), hoch: Math.round(r.height), zeilen, darunter, link };
  });
  const start = await quellenangabe();
  const link = start && start.link;
  const antwort = link ? await page.evaluate(async (u) => { try { const r = await fetch(u); return { status: r.status, text: await r.text() }; } catch (e) { return { status: 0, text: String(e) }; } }, link.href) : null;
  const datei = fs.readFileSync(path.join(WURZEL, 'public', 'lizenzen.txt'), 'utf8');
  pruefe(`B10 ${L.name}: In der Quellenangabe der Karte steht der Link „Lizenzen“ („${start ? start.text : '–'}“) – er öffnet in einem neuen Tab, seine Adresse (${link ? link.roh : '–'}) gilt relativ zur Basis der App und liefert genau public/lizenzen.txt (Status ${antwort ? antwort.status : '–'})`,
    !!link && start.text === 'Lizenzen | © Geobasis NRW (DOP)' && link.href === new URL('lizenzen.txt', ADRESSE).href && link.ziel === '_blank' && /\bnoopener\b/.test(link.rel) && !!antwort && antwort.status === 200 && antwort.text === datei,
    JSON.stringify({ text: start && start.text, link, status: antwort && antwort.status, gleich: !!antwort && antwort.text === datei }));
  await oeffneImEditor(page, 'Probeweg 5');
  const editor = await quellenangabe();
  await foto(page, `b10-${L.kurz}-quellenangabe-editor`);
  pruefe(`B10 ${L.name}: Die Quellenangabe verdeckt nichts – aufgeklappt eine Zeile (${start ? start.zeilen : '–'}), kein Knopf der App unter ihr, auf dem Startbildschirm wie im Editor${L.finger ? '' : '; am Rechner steht der Link im Editor frei neben der Leiste und lässt sich antippen'}`,
    !!start && !!editor && start.aufgeklappt && start.zeilen === 1 && editor.zeilen === 1 && start.darunter.length === 0 && editor.darunter.length === 0 && (L.finger || (!!editor.link && editor.link.frei)),
    JSON.stringify({ start: start && { hoch: start.hoch, zeilen: start.zeilen, darunter: start.darunter }, editor: editor && { hoch: editor.hoch, zeilen: editor.zeilen, darunter: editor.darunter, frei: editor.link && editor.link.frei } }));
}

// B1/B2 – Der Fokus nach dem Schließen, wie in Safari (Fund der Prüfung
// nach dem Einmischen der Ruckel-Behebung): Safari (iPhone und Mac) gibt
// einem Knopf beim Antippen und Anklicken keinen Fokus – nachgestellt mit
// safariFokus (siehe neueAppSeite). Trotzdem steht der Fokus nach dem
// Schließen wieder auf „Plan ansehen“ – über „‹ Zurück“, Esc und die
// Zurück-Geste, in „Meine Gärten“ und im Editor. Vorher lag er danach auf
// der Seite selbst (body), und Vorlese-Programme fingen oben an.
async function teilBFokusSafari(page) {
  const L = page.L;
  const wege = [
    ['„‹ Zurück“', () => tippeKnopf(page, '#plan .plan-zurueck')],
    ['Esc', () => page.keyboard.press('Escape')],
    ['die Zurück-Geste', () => page.evaluate(() => history.back())],
  ];
  const runde = async (wo, oeffnen, soll) => {
    const ergebnis = [];
    for (const [wie, schliessen] of wege) {
      await page.evaluate(() => { window.__fokusAufPlanKnopf.length = 0; });
      await oeffnen();
      await warteAufBlatt(page);
      await warte(400);
      const beimTipp = await page.evaluate(() => window.__fokusAufPlanKnopf.slice());
      await schliessen();
      await warteBlattZu(page);
      await warte(400);
      ergebnis.push({ wie, beimTipp, fokus: await fokusIst(page) });
    }
    pruefe(`B${wo === 'Editor' ? 2 : 1} ${L.name}, ${wo}, wie in Safari (der angetippte Knopf bekommt keinen Fokus): Nach dem Schließen über ${wege.map((w) => w[0]).join(', ')} steht der Fokus wieder auf „Plan ansehen“ – ${ergebnis.map((e) => `${e.wie}: ${e.fokus}`).join('; ')}`, ergebnis.every((e) => e.beimTipp.length === 0 && e.fokus === soll), JSON.stringify(ergebnis));
  };
  await runde('Meine Gärten', () => tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan'), 'Plan ansehen bei Probeweg 5');
  await oeffneImEditor(page, 'Probeweg 5');
  await runde('Editor', () => tippeKnopf(page, '#ed-plan'), 'ed-plan');
}

// B9 – Neuladen bei offenem Blatt (am iPhone lädt Safari Seiten im
// Hintergrund oft neu) – Fund der Prüfung nach dem Einmischen der
// Ruckel-Behebung: Danach liegt kein Eintrag des Blatts mehr oben im
// Verlauf, und schon der erste Schritt zurück verlässt die App. Vorher blieb
// der Eintrag liegen: Der erste Schritt zurück führte nur auf denselben
// Stand darunter – es geschah nichts Sichtbares, erst der zweite verließ
// die App. Das Blatt geht danach wie gewohnt auf und zu, der Verlauf wächst
// nicht.
async function teilBNeuladen(page) {
  const L = page.L;
  const laenge0 = await page.evaluate(() => history.length);
  await tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(400);
  const offen = await blattStand(page);
  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll('#gaerten-liste .garten').length > 0, null, { timeout: 30000 });
  await warte(800);
  const nachLaden = await blattStand(page);
  pruefe(`B9 ${L.name}: Neuladen bei offenem Blatt – danach ist das Blatt zu, und kein Eintrag des Blatts liegt mehr oben im Verlauf (Länge ${laenge0} → ${offen.laenge} → ${nachLaden.laenge})`, offen.offen && offen.eintrag && !nachLaden.offen && !nachLaden.eintrag && nachLaden.laenge === laenge0 + 1, JSON.stringify({ offen: { offen: offen.offen, eintrag: offen.eintrag }, nachLaden: { offen: nachLaden.offen, eintrag: nachLaden.eintrag, laenge: nachLaden.laenge } }));
  // Das Blatt geht wie gewohnt auf und zu
  await tippeImGarten(page, 'Probeweg 5', '.garten__aktion--plan');
  await warteAufBlatt(page);
  await warte(400);
  const wieder = await blattStand(page);
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(400);
  const zu = await blattStand(page);
  pruefe(`B9 ${L.name}: … danach öffnet „Plan ansehen“ das Blatt wie gewohnt (mit eigenem Eintrag), „‹ Zurück“ schließt es, der Verlauf wächst nicht (${zu.laenge})`, wieder.offen && wieder.eintrag && wieder.laenge === laenge0 + 1 && !zu.offen && !zu.eintrag && zu.laenge === laenge0 + 1, JSON.stringify({ wieder: { offen: wieder.offen, eintrag: wieder.eintrag, laenge: wieder.laenge }, zu: { offen: zu.offen, eintrag: zu.eintrag, laenge: zu.laenge } }));
  // Schon der erste Schritt zurück verlässt die App (der Test begann auf
  // einer leeren Seite – dorthin führt er)
  const app = page.url();
  await page.evaluate(() => { setTimeout(() => history.back(), 0); });
  await page.waitForURL((u) => u.href !== app, { timeout: 5000 }).catch(() => {});
  await warte(300);
  const danach = page.url();
  pruefe(`B9 ${L.name}: … und schon der erste Schritt zurück verlässt die App (jetzt: ${danach})`, danach !== app && !danach.startsWith(ADRESSE), danach);
}

// B5 – Enter auf „‹ Zurück“ festgehalten (Fund der Prüfung nach dem
// Einmischen der Ruckel-Behebung): Hält man Enter fest, schickt der Browser
// nach einer halben Sekunde Wiederholungen. Nach dem Schließen hat „Plan
// ansehen“ wieder den Fokus – die nächste Wiederholung öffnete das Blatt
// gleich wieder. Jetzt bleibt es zu, bis Enter losgelassen ist; ein neuer
// Druck auf Enter öffnet es wie gewohnt. In „Meine Gärten“ und im Editor.
async function teilBEnterFest(page) {
  const L = page.L;
  const enter = (art, wiederholung = false) => page.cdp.send('Input.dispatchKeyEvent', art === 'keyUp'
    ? { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }
    : { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, autoRepeat: wiederholung, text: '\r', unmodifiedText: '\r' });
  const runde = async (wo, fokussiere, soll) => {
    // „Plan ansehen“ mit der Tastatur öffnen
    await fokussiere();
    await page.keyboard.press('Enter');
    await warteAufBlatt(page);
    await warte(400);
    await page.focus('#plan .plan-zurueck');
    // Enter festhalten: erste Wiederholung nach 500 ms, dann alle 33 ms
    await enter('keyDown');
    for (let i = 0; i < 10; i++) { await warte(i === 0 ? 500 : 33); await enter('keyDown', true); }
    await enter('keyUp');
    await warte(1000);
    const nach = await blattStand(page);
    const fokus = await fokusIst(page);
    // Ein neuer Druck auf Enter öffnet das Blatt wie gewohnt
    await page.keyboard.press('Enter');
    await warteAufBlatt(page).catch(() => {});
    await warte(400);
    const neu = await blattStand(page);
    if (neu.offen) { await page.keyboard.press('Escape'); await warteBlattZu(page); await warte(300); }
    pruefe(`B5 ${L.name}, ${wo}: Enter auf „‹ Zurück“ festgehalten (10 Wiederholungen) – das Blatt bleibt zu, kein Eintrag bleibt, der Fokus steht auf „Plan ansehen“ (${fokus}); ein neuer Druck auf Enter öffnet es wieder`, !nach.offen && !nach.eintrag && fokus === soll && neu.offen, JSON.stringify({ offen: nach.offen, eintrag: nach.eintrag, fokus, neu: neu.offen }));
  };
  await runde('Meine Gärten', () => page.evaluate(() => {
    const zeile = [...document.querySelectorAll('#gaerten-liste .garten')].find((g) => g.querySelector('.garten__name').textContent === 'Probeweg 5');
    zeile.querySelector('.garten__aktion--plan').focus();
  }), 'Plan ansehen bei Probeweg 5');
  await oeffneImEditor(page, 'Probeweg 5');
  await runde('Editor', () => page.focus('#ed-plan'), 'ed-plan');
}

// B11 – Unter dem offenen Blatt ist die App unsichtbar (Fund der Prüfung
// nach dem Einmischen der Ruckel-Behebung): Im Editor ist jedes Etikett auf
// der Karte eine eigene Ebene des Browsers – im großen Testgarten (300
// Objekte) 305; der Browser malte sie unter dem Blatt bei jedem Bild mit,
// und Zoomen und Ziehen auf dem Blatt kamen schlechter mit als auf der
// Testseite (320 Ebenen statt 9). Jetzt sind Karte, Etiketten, Leiste,
// Suchfeld und Flächenbilanz unsichtbar, solange das Blatt offen ist, und
// es bleiben wenige Ebenen. Nach dem Schließen steht der Editor genau so da
// wie vorher (auch Bildpunkt für Bildpunkt), der Fokus auf „Plan ansehen“.
async function ebenenZaehlen(page) {
  await page.cdp.send('LayerTree.enable');
  let letzte = null;
  const horch = (e) => { if (e.layers) letzte = e.layers; };
  page.cdp.on('LayerTree.layerTreeDidChange', horch);
  // Der Browser meldet seine Ebenen, sobald er wieder malt – eine kleine
  // Änderung stößt das an. Auf einem ausgelasteten Rechner dauert es; darum
  // warten, bis die Meldung da ist, und dann noch, ob gleich eine neuere kommt.
  for (let i = 0; i < 40 && !letzte; i++) {
    await page.evaluate(() => { document.body.style.outline = document.body.style.outline ? '' : '0px solid transparent'; });
    await warte(250);
  }
  await warte(600);
  page.cdp.off('LayerTree.layerTreeDidChange', horch);
  await page.cdp.send('LayerTree.disable');
  return letzte ? { ebenen: letzte.length, gemalt: letzte.filter((l) => l.drawsContent).length } : null;
}
async function teilBDarunter(page, gross) {
  const L = page.L;
  const sichtbarkeit = () => page.evaluate(() => {
    const vis = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).visibility : 'fehlt'; };
    const marken = [...document.querySelectorAll('.maplibregl-marker')];
    return {
      klasse: document.documentElement.classList.contains('plan-offen'),
      karte: vis('#map'), leiste: vis('#ed-toolbar'), suche: vis('.search'), bilanz: vis('#bilanz'), blatt: vis('#plan'),
      etiketten: marken.length, etikettenZuSehen: marken.filter((m) => getComputedStyle(m).visibility === 'visible').length,
    };
  });
  await oeffneImEditor(page, gross.name);
  await warte(1500);
  const vorher = await sichtbarkeit();
  const bild0 = await editorBild(page, gross.id);
  const foto0 = await page.screenshot();
  await tippeKnopf(page, '#ed-plan');
  await warteAufBlatt(page);
  await warte(1500);
  const offen = await sichtbarkeit();
  const e = await ebenenZaehlen(page);
  await tippeKnopf(page, '#plan .plan-zurueck');
  await warteBlattZu(page);
  await warte(800);
  const nach = await sichtbarkeit();
  const bild1 = await editorBild(page, gross.id);
  const foto1 = await page.screenshot();
  const fokus = await fokusIst(page);
  notiere(`B11 ${L.name}: Ebenen bei offenem Blatt aus dem Editor des großen Testgartens: ${e ? `${e.ebenen} (gemalt ${e.gemalt})` : '?'}`);
  pruefe(`B11 ${L.name}: Aus dem Editor des großen Testgartens (${vorher.etiketten} Etiketten auf der Karte) – bei offenem Blatt sind Karte, Etiketten, Leiste, Suchfeld und Flächenbilanz unsichtbar, das Blatt zu sehen, und der Browser malt nur wenige Ebenen (${e ? e.ebenen : '?'}, höchstens 20)`, vorher.etiketten >= 300 && vorher.etikettenZuSehen === vorher.etiketten && offen.klasse && offen.karte === 'hidden' && offen.leiste === 'hidden' && offen.suche === 'hidden' && offen.bilanz === 'hidden' && offen.blatt === 'visible' && offen.etikettenZuSehen === 0 && !!e && e.ebenen <= 20, JSON.stringify({ vorher, offen, e }));
  pruefe(`B11 ${L.name}: … nach dem Schließen steht der Editor wieder da wie vorher – alles zu sehen, dieselben Etiketten an denselben Stellen, Bildpunkt für Bildpunkt gleich, der Fokus auf „Plan ansehen“`, !nach.klasse && nach.karte === 'visible' && nach.leiste === 'visible' && nach.etikettenZuSehen === vorher.etiketten && bild1 === bild0 && foto1.equals(foto0) && fokus === 'ed-plan', bildUnterschied(bild0, bild1) || JSON.stringify({ nach, fotoGleich: foto1.equals(foto0), fokus }));
}

// B10 – Die Lizenzliste public/lizenzen.txt ist gleich der Ausgabe von
// werkzeuge/lizenzen-erzeugen.mjs für den aktuellen Bau, nennt mindestens
// die Pakete aus dem Bauplan und kommt auch so aus dem Server
async function pruefeLizenzen() {
  console.log('\n--- Teil B10: Lizenzen (B10) ---');
  const { spawnSync } = require('child_process');
  const lauf = spawnSync(process.execPath, [path.join(WURZEL, 'werkzeuge', 'lizenzen-erzeugen.mjs'), '--pruefen'], { cwd: WURZEL, encoding: 'utf8' });
  const letzte = (lauf.stdout || '').trim().split('\n').pop();
  pruefe(`B10 public/lizenzen.txt ist gleich der Ausgabe von werkzeuge/lizenzen-erzeugen.mjs für den aktuellen Bau („${letzte}“)`, lauf.status === 0 && /ist aktuell/.test(letzte), (lauf.stderr || '').trim().split('\n').slice(-3).join(' | '));
  // Dasselbe in einer zweiten Arbeitskopie, deren node_modules nur eine
  // Verknüpfung auf das node_modules dieser ist (so richten die Prüfungen
  // ihre Kopien ein): Vite nennt die Dateien des Bündels dann mit ihrem
  // echten Ort – in der Liste müssen sie trotzdem als „node_modules/…“
  // stehen, sonst meldete --pruefen dort fälschlich „VERALTET“ (Fund der
  // Prüfung des Einbaus). Die Kopie liegt im Ordner für Zwischendateien des
  // Systems und ist danach wieder weg.
  const os = require('os');
  const kopie = fs.mkdtempSync(path.join(os.tmpdir(), 'gruenriss-lizenzen-'));
  let lauf2 = null;
  try {
    for (const teil of ['index.html', 'vite.config.js', 'package.json', 'src', 'public', 'werkzeuge']) fs.cpSync(path.join(WURZEL, teil), path.join(kopie, teil), { recursive: true });
    fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(kopie, 'node_modules'), 'dir');
    lauf2 = spawnSync(process.execPath, [path.join(kopie, 'werkzeuge', 'lizenzen-erzeugen.mjs'), '--pruefen'], { cwd: kopie, encoding: 'utf8' });
  } finally {
    fs.rmSync(kopie, { recursive: true, force: true });
  }
  const letzte2 = lauf2 ? (lauf2.stdout || '').trim().split('\n').pop() : '';
  pruefe(`B10 … auch in einer Arbeitskopie, deren node_modules nur eine Verknüpfung ist („${letzte2}“)`, !!lauf2 && lauf2.status === 0 && /ist aktuell/.test(letzte2), lauf2 ? (lauf2.stderr || '').trim().split('\n').slice(-3).join(' | ') : 'nicht gelaufen');
  const text = fs.readFileSync(path.join(WURZEL, 'public', 'lizenzen.txt'), 'utf8');
  const PAKETE = ['rough.js', 'hachure-fill', 'path-data-parser', 'points-on-curve', 'points-on-path', 'Schrift Caveat', 'Schrift Geist', 'MapLibre GL JS', 'proj4', 'mgrs', 'wkt-parser', 'polygon-clipping', 'splaytree', 'robust-predicates', 'three.js'];
  const anfang = text.indexOf('\nÜbersicht\n');
  const uebersicht = text.slice(anfang, text.indexOf('\n=====', anfang)); // (bis zum ersten Abschnitt mit einem Lizenztext)
  const fehlen = PAKETE.filter((p) => !new RegExp('^\\s+' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' ', 'm').test(uebersicht));
  const mapLibreHinweise = (uebersicht.match(/steckt in MapLibre GL JS/g) || []).length;
  const ofl = (text.match(/SIL OPEN FONT LICENSE Version 1\.1/g) || []).length;
  const mit = (text.match(/Permission is hereby granted, free of charge/g) || []).length;
  pruefe(`B10 Die Liste nennt rough.js und seine vier Bausteine, Caveat, Geist, MapLibre (mit ${mapLibreHinweise} eingebauten Bausteinen), proj4, mgrs, wkt-parser, polygon-clipping, splaytree, robust-predicates und three.js – mit vollen Texten (OFL ${ofl}×, MIT ${mit}×)`, fehlen.length === 0 && mapLibreHinweise >= 20 && ofl >= 2 && mit >= 10, 'fehlt: ' + fehlen.join(', '));
  let ausDemServer = null;
  try {
    const antwort = await fetch(new URL('lizenzen.txt', ADRESSE));
    ausDemServer = antwort.ok ? await antwort.text() : null;
  } catch { ausDemServer = null; }
  pruefe('B10 … und der Server liefert sie unverändert aus (…/lizenzen.txt)', ausDemServer === text, ausDemServer === null ? 'nicht abrufbar' : `${ausDemServer.length} statt ${text.length} Zeichen`);
}

// =========================================================================
// Ablauf
// =========================================================================
(async () => {
  // Zuerst: Sind rough.js und die Handschrift Caveat da? Sonst steht hier
  // auf Deutsch, was zu tun ist (mit dem genauen Befehl), und der Test endet.
  const { stellePlanPaketeSicher } = await import('./plan-pakete.mjs');
  stellePlanPaketeSicher();

  // Kein Netz: Der Browser findet keinen anderen Server als den
  // Entwicklungsserver (jede andere Adresse ist „nicht gefunden“).
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost', '--no-proxy-server'] });
  console.log(`Testseite ${SEITE} – Chromium ${browser.version()}\nBildschirmfotos: ${AUSGABE}`);

  // Ein Teil des Tests: frische Seite (eigener Kontext), Ablauf, am Ende die
  // Prüfungen von A11 (Fehler der Seite, fremde Anfragen, Speicher).
  async function teil(nr, name, deckt, L, optionen, ablauf) {
    if (NUR.length && !deckt.some((a) => NUR.includes(a)) && !NUR.includes('T' + String(nr).toUpperCase())) return;
    if (!dran(nr, /^1\./.test(nr) ? 'Teil 1' : nr)) return; // (Teil 1 bleibt zusammen, wegen A16 danach)
    console.log(`\n--- Teil ${nr}: ${name} (${deckt.join(', ')}) ---`);
    let page;
    try {
      page = await neueSeite(browser, L, optionen);
    } catch (e) {
      pruefe(`Teil ${nr}: die Testseite lädt`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      return;
    }
    let vorher = null;
    try {
      vorher = await speicherStand(page);
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: path.join(AUSGABE, `planansicht-abbruch-teil-${nr}.png`) }).catch(() => {});
    }
    await warte(500); // auch späte Fehler noch mitnehmen
    const nachher = await speicherStand(page).catch(() => null);
    pruefe(`A11 Teil ${nr}: keine Seitenfehler, keine Warnungen, kein unerwartetes Browser-Fenster`, page.fehler.length === 0, page.fehler.slice(0, 5).join(' | '));
    const speicherGleich = !!vorher && !!nachher && vorher.local === nachher.local && vorher.session === nachher.session;
    const gaertenGleich = !!vorher && !!nachher && vorher.gaerten.every((g, i) => g === nachher.gaerten[i]);
    pruefe(`A11 Teil ${nr}: keine Anfragen an fremde Server; localStorage, sessionStorage und die Gärten unverändert`, page.fremd.length === 0 && speicherGleich && gaertenGleich, JSON.stringify({ fremd: page.fremd.slice(0, 3), speicherGleich, gaertenGleich }));
    await page.context().close();
  }

  // Teil 1: je Fenstergröße
  for (const [i, L] of LAGEN.entries()) {
    await teil(`1.${i + 1}`, `Öffnen, Kopf, Knöpfe, Karten, Emoji – ${L.name} (${L.w} × ${L.h})`, ['A1', 'A2', 'A3', 'A6', 'A9', 'A13', 'A16'], L, {}, teilBlatt);
  }
  if ((!NUR.length || NUR.includes('A16')) && dran('A16', 'Teil 1')) {
    pruefe(`A16 das Emoji-Etikett („${'\u{1F1E9}\u{1F1EA} \u{1F468}\u200D\u{1F469}\u200D\u{1F467} \u{1F44D}\u{1F3FD} Beet'} · 32 m²“) steht in jedem Stil mindestens einmal auf dem Blatt (sonst prüfte A16 nichts) – Skizze: ${emojiGesetzt.skizze.join(', ') || 'nirgends'}; Sauber: ${emojiGesetzt.sauber.join(', ') || 'nirgends'}`, emojiGesetzt.skizze.length > 0 && emojiGesetzt.sauber.length > 0);
  }
  // Teil 2: Steckbriefe
  await teil(2, 'Steckbriefe – iPhone SE', ['A3'], lage('se'), {}, teilSteckbriefe);
  await teil('2b', 'Steckbriefe – Rechner', ['A3'], lage('rechner'), {}, teilSteckbriefe);
  // Teil 3: Zoomen mit zwei Fingern, Zoom-Hinweis
  await teil(3, 'Zoomen mit zwei Fingern – iPhone 13', ['A4', 'A6', 'A13'], lage('i13'), {}, teilZoomen);
  await teil('3b', 'Zoomen mit zwei Fingern – iPhone SE quer', ['A4', 'A6', 'A13'], lage('se-quer'), {}, teilZoomen);
  await teil('3c', 'Zoom-Hinweis – iPhone 13', ['A6', 'A13'], lage('i13'), {}, teilZoomHinweis);
  await teil('3d', 'Zoom-Hinweis und Legende – Tablet quer mit Finger', ['A6', 'A13'], { name: 'Tablet quer', kurz: 'tablet', w: 1024, h: 768, finger: true, lage: 'breit' }, {}, teilTablet);
  // Teil 4: Ziehen nach dem Zoomen (Pixeldichte 3 wie in der Messung)
  await teil(4, 'Ziehen nach dem Zoomen – iPhone 13, Pixeldichte 3', ['A4B'], lage('i13'), { dpr: 3 }, teilZiehen);
  // Teil 5: Rechner
  await teil(5, 'Maus und Tasten, Zeiten – Rechner', ['A5', 'A12', 'A13'], lage('rechner'), {}, teilRechner);
  await teil('5b', 'Maus und Tasten – Fenster 800 × 500', ['A5', 'A13'], lage('800x500'), {}, (page) => teilRechner(page, { zeiten: false }));
  // Teil 6: Zeiten am Handy
  await teil(6, 'Neu zeichnen nach einer Geste – iPhone SE', ['A12'], lage('se'), {}, teilNeuZeichnen);
  await teil('6b', 'Großer und riesiger Garten – iPhone 13', ['A12'], lage('i13'), {}, async (page) => { await oeffne(page, 'beispiel'); await zeitenGrosserGaerten(page); });
  // Teil 7: Schließen und Verlauf
  await teil(7, 'Schließen und Verlauf – Rechner', ['A7'], lage('rechner'), {}, teilSchliessen);
  await teil('7b', 'Schließen und Verlauf – iPhone SE quer', ['A7'], lage('se-quer'), {}, teilSchliessen);
  await teil('7c', 'Schließen und Verlauf – iPhone 13', ['A7'], lage('i13'), {}, teilSchliessen);
  await teil('7d', 'Schließen mitten im Zug – Rechner', ['A7'], lage('rechner'), {}, teilSchliessenImZug);
  await teil('7e', 'Schließen mitten im Zug oder Zoom – iPhone 13', ['A7'], lage('i13'), {}, teilSchliessenImZug);
  // Teil 8: Drehen und Fenstergröße
  await teil(8, 'Drehen – iPhone 13', ['A8'], lage('i13'), {}, (page) => teilDrehen(page, { width: 844, height: 390 }));
  await teil('8b', 'Drehen – iPhone SE', ['A8'], lage('se'), {}, (page) => teilDrehen(page, { width: 568, height: 320 }));
  await teil('8c', 'Fenstergröße – Rechner', ['A8'], lage('rechner'), {}, (page) => teilDrehen(page, { width: 800, height: 500 }));
  await teil('8d', 'Drehen, während ein Finger zieht – iPhone 13', ['A8'], lage('i13'), {}, (page) => teilDrehenImZug(page, { width: 844, height: 390 }));
  await teil('8e', 'Drehen, während ein Finger zieht – iPhone SE', ['A8'], lage('se'), {}, (page) => teilDrehenImZug(page, { width: 568, height: 320 }));
  // Teil 9: dunkles System
  await teil(9, 'Dunkles System – iPhone 13', ['A10'], lage('i13'), { dunkel: true }, teilDunkel);
  await teil('9b', 'Dunkles System – Rechner', ['A10'], lage('rechner'), { dunkel: true }, teilDunkel);
  // Teil 10: Schrift
  await teil(10, 'Schrift – iPhone 13', ['A14'], lage('i13'), {}, teilSchrift);
  await teil('10b', 'Schrift – Rechner', ['A14'], lage('rechner'), {}, teilSchrift);
  // Teil 11: Farbsehschwäche (Bildschirmfotos)
  await teil(11, 'Farbsehschwäche – Rechner', ['A15'], lage('rechner'), {}, teilFarbsehschwaeche);
  await teil('11b', 'Farbsehschwäche – iPhone 13', ['A15'], lage('i13'), {}, teilFarbsehschwaeche);
  // Teil 12: Funde der Prüfung D (Bedienung)
  await teil(12, 'Tipp auf ein Etikett – iPhone 13', ['A3'], lage('i13'), {}, teilEtikettAntippen);
  await teil('12b', 'Tipp auf ein Etikett – Rechner', ['A3'], lage('rechner'), {}, teilEtikettAntippen);
  await teil('12c', 'Zwei Finger schieben, einer hebt ab – iPhone 13, Pixeldichte 3', ['A4B'], lage('i13'), { dpr: 3 }, teilZweiFinger);
  await teil('12d', 'Zwei Finger schieben, einer hebt ab – iPhone SE', ['A4B'], lage('se'), {}, teilZweiFinger);
  await teil('12e', 'Steckbrief offen, dann drehen – iPhone 13', ['A3', 'A8'], lage('i13'), {}, (page) => teilSteckbriefDrehen(page, { width: 844, height: 390 }));
  await teil('12f', 'Steckbrief offen, dann drehen – iPhone SE', ['A3', 'A8'], lage('se'), {}, (page) => teilSteckbriefDrehen(page, { width: 568, height: 320 }));
  await teil('12g', 'Einpassen mit offenem Steckbrief – iPhone SE quer', ['A3', 'A4'], lage('se-quer'), {}, teilEinpassenMitSteckbrief);
  await teil('12h', 'Antippen rückt den Plan, ohne „selbst verschoben“ – iPhone SE quer', ['A3', 'A4', 'A8'], lage('se-quer'), {}, (page) => teilAntippenRuecken(page, { width: 320, height: 568 }));
  await teil('12i', 'Antippen rückt den Plan, ohne „selbst verschoben“ – iPhone SE', ['A3', 'A4', 'A8'], lage('se'), {}, (page) => teilAntippenRuecken(page, { width: 568, height: 320 }));
  await teil('12j', 'Legende bleibt beim Drehen offen – iPhone 13', ['A6', 'A8'], lage('i13'), {}, (page) => teilLegendeDrehen(page, { width: 844, height: 390 }));
  await teil('12k', 'Legende bleibt beim Drehen offen – iPhone 13 quer', ['A6', 'A8'], lage('i13-quer'), {}, (page) => teilLegendeDrehen(page, { width: 390, height: 844 }));
  await teil('12l', 'Tastatur: Fokus nach „Einpassen“, Tab-Reihenfolge – Rechner', ['A5'], lage('rechner'), {}, teilTastatur);
  await teil('12m', 'Neuladen bei offenem Blatt – iPhone 13', ['A7'], lage('i13'), {}, teilNeuladen);
  await teil('12n', 'Neuladen bei offenem Blatt – Rechner', ['A7'], lage('rechner'), {}, teilNeuladen);
  await teil('12o', 'Ohne showModal (Safari vor 15.4) – iPhone 13', ['A7', 'A11'], lage('i13'), {}, teilOhneShowModal);
  await teil('12p', 'Steckbrief für Vorlese-Programme – iPhone 13', ['A9'], lage('i13'), {}, teilVorlesen);
  await teil('12q', 'Textbreiten im Browser – Rechner', ['A16'], lage('rechner'), {}, teilTextbreiten);
  // Funde der Prüfung nach dem Einmischen der Ruckel-Behebung
  await teil('12r', 'Doppeltipp auf ein Objekt, das neben die Karte rückt – iPhone SE', ['A3'], lage('se'), {}, teilDoppeltippObjekt);
  await teil('12s', 'Doppelklick auf ein Objekt, das neben die Karte rückt – Fenster 800 × 500', ['A3'], lage('800x500'), {}, teilDoppeltippObjekt);
  // Teil 13: Rückmeldung D7 (Ruckeln am iPhone)
  await teil(13, 'Flüssig am iPhone: Filter, Körnung, Zoomen, Ziehen – iPhone 13, Pixeldichte 3', ['A17', 'A18'], lage('i13'), { dpr: 3 }, teilFluessig);
  await teil('13b', 'Antippen: Steckbrief vor dem Neuzeichnen – iPhone SE', ['A19'], lage('se'), {}, teilTippVorZeichnen);

  // =======================================================================
  // Teil B – in der App (Bauplan 6.3, Teil B)
  // =======================================================================
  // Die Gärten der App: der Beispielgarten, ein leerer, ein schmaler und
  // einer mit offenen Vorschlägen (wie in Teil A) …
  const B = await import('./daten/plan-beispiele.mjs');
  const beispiel = B.beispielGarten();
  const appGaerten = [beispiel, B.leererGarten(), B.schmalerGarten(), B.vorschlaegeGarten()];
  // … der Beispielgarten, wie ihn der Editor nach B4 hat: die Terrasse
  // („beispiel-5“) und das Gewächshaus („beispiel-12“) mit Namen
  const mitNamen = (namen) => {
    const g = JSON.parse(JSON.stringify(beispiel));
    ['beispiel-5', 'beispiel-12'].forEach((id, i) => { if (namen[i]) g.objekte.find((o) => o.id === id).name = namen[i]; });
    return g;
  };
  // … und für B7 ein alter Plan ohne Umriss – sein Flurstück ist
  // Flurstück A des Kataster-Nachbaus (erfunden), ein Rosenbeet liegt darauf
  const N = B.ort(kataster.OST0, kataster.NORD0);
  const altGarten = {
    format: 'gruenriss-garten', version: 5, id: 'g-altgarten', name: 'Altgarten', geaendert: Date.UTC(2026, 11, 10, 9),
    flurstuecke: [{ id: kataster.WERTE.A.id, info: '', lage: '', amtlicheFlaeche: null, ring25832: null }],
    objekte: [{ id: 'alt-beet', typ: 'beet', art: 'flaeche', name: 'Rosenbeet', coords: N.ring(B.R(20, 5, 26, 9)) }],
  };
  const teilApp = teilAppMacher(browser);
  const SE = lage('se'), I13 = lage('i13'), RECHNER = lage('rechner');
  const mit = { gaerten: appGaerten };
  await teilApp('B1.1', 'Liste – iPhone SE', ['B1'], SE, mit, teilBListe);
  await teilApp('B1.2', 'Liste, Doppeltipp, leerer Garten – iPhone 13', ['B1', 'B2'], I13, mit, teilBListeHandy);
  await teilApp('B1.3', 'Liste, „Plan wird geladen …“, Doppelklick, „Prüfen“ – Rechner', ['B1', 'B2'], RECHNER, mit, teilBListeRechner);
  await teilApp('B2.1', 'Knopf im Editor – iPhone 13', ['B2'], I13, mit, teilBEditor);
  await teilApp('B2.2', 'Knopf im Editor – Rechner', ['B2'], RECHNER, mit, teilBEditor);
  await teilApp('B2.3', 'Knopf im Editor und Prüf-Karte – iPhone 13', ['B2'], I13, mit, teilBPruefKarte);
  // (Funde der Prüfung des Einbaus: Das Laden dauert, inzwischen etwas
  // anderes; Doppeltipp beim Schließen; Doppeltipp auf „Plan ansehen“ über
  // dem Plan)
  await teilApp('B2.4', 'Laden dauert, inzwischen die Prüf-Karte – iPhone 13', ['B2'], I13, mit, (page) => teilBInzwischen(page, 'pruefkarte'));
  await teilApp('B2.5', 'Laden dauert, inzwischen gezeichnet – Rechner', ['B2'], RECHNER, mit, (page) => teilBInzwischen(page, 'zeichnen'));
  await teilApp('B2.6', 'Laden dauert, inzwischen „Schließen“ – Rechner', ['B2'], RECHNER, mit, (page) => teilBInzwischen(page, 'schliessen'));
  await teilApp('B2.7', 'Laden dauert, inzwischen ein anderer Garten – Rechner', ['B2'], RECHNER, mit, (page) => teilBInzwischen(page, 'anderer'));
  await teilApp('B1.4', 'Laden dauert, inzwischen „Weiter planen“ in der Liste – iPhone 13', ['B1'], I13, mit, (page) => teilBInzwischen(page, 'liste'));
  await teilApp('B2.8', 'Doppeltipp beim Schließen – iPhone 13', ['B1', 'B2'], I13, mit, teilBDoppeltippZu);
  await teilApp('B2.9', 'Doppelklick beim Schließen – Rechner', ['B1', 'B2'], RECHNER, mit, teilBDoppeltippZu);
  await teilApp('B2.10', 'Doppeltipp auf „Plan ansehen“ über dem Plan – iPhone 13 quer', ['B2'], lage('i13-quer'), mit, teilBEditorQuer);
  await teilApp('B4.1', 'Eben getippter Name, voller Speicher – Rechner', ['B4'], RECHNER, mit, (page) => teilBName(page, mitNamen));
  await teilApp('B4.2', 'Eben getippter Name, voller Speicher – iPhone 13', ['B4'], I13, mit, (page) => teilBName(page, mitNamen));
  await teilApp('B5', 'Tasten des Editors bei offenem Blatt – Rechner', ['B5'], RECHNER, mit, (page) => teilBTasten(page, mitNamen));
  await teilApp('B6', 'Baustein nicht ladbar – iPhone 13', ['B6'], I13, mit, teilBNichtLadbar);
  await teilApp('B7', 'Alter Plan ohne Umriss – iPhone 13', ['B7'], I13, { gaerten: [altGarten] }, teilBAlterPlan);
  await teilApp('B8', 'Dateien beim ersten Öffnen, dann ohne Netz – iPhone 13', ['B8'], I13, mit, teilBDateien);
  await teilApp('B9.1', 'Zurück-Geste aus dem Editor – iPhone 13', ['B9'], I13, mit, (page) => teilBZurueck(page, beispiel));
  await teilApp('B9.2', 'Zurück-Geste aus dem Editor – Rechner', ['B9'], RECHNER, mit, (page) => teilBZurueck(page, beispiel));
  // (Funde der Prüfung nach dem Einmischen der Ruckel-Behebung: Fokus wie in
  // Safari, Neuladen bei offenem Blatt, Enter festgehalten, die App unter
  // dem offenen Blatt)
  await teilApp('B1.5', 'Fokus nach dem Schließen, wie in Safari – iPhone 13', ['B1', 'B2'], I13, { ...mit, safariFokus: true }, teilBFokusSafari);
  await teilApp('B2.11', 'Fokus nach dem Schließen, wie in Safari – Rechner', ['B1', 'B2'], RECHNER, { ...mit, safariFokus: true }, teilBFokusSafari);
  await teilApp('B9.3', 'Neuladen bei offenem Blatt, dann Zurück – iPhone SE', ['B9'], SE, mit, teilBNeuladen);
  await teilApp('B5.2', 'Enter auf „‹ Zurück“ festgehalten – Rechner', ['B5'], RECHNER, mit, teilBEnterFest);
  const gross = B.grosserGarten(true);
  await teilApp('B11', 'Unter dem offenen Blatt ist die App unsichtbar – großer Garten aus dem Editor, iPhone 13', ['B11'], I13, { gaerten: [...appGaerten, gross] }, (page) => teilBDarunter(page, gross));
  // (B3, die Leiste, prüft der Test „zeichnen“: Teile 66 bis 70.)
  await teilApp('B10.1', 'Link „Lizenzen“ in der Quellenangabe der Karte – iPhone SE', ['B10'], SE, mit, teilBLizenzLink);
  await teilApp('B10.2', 'Link „Lizenzen“ in der Quellenangabe der Karte – Rechner', ['B10'], RECHNER, mit, teilBLizenzLink);
  if ((!NUR.length || NUR.includes('B10') || NUR.includes('TB10')) && dran('B10')) await pruefeLizenzen();

  await browser.close();
  if (messwerte.length) console.log('\nMesswerte:\n  ' + messwerte.join('\n  '));
  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
