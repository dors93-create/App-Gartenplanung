// =========================================================================
// Browser-Test „Zeichnen“ (Desktop + Handy-Format)
// -------------------------------------------------------------------------
// Prüft die Werkzeuge, mit denen sich ein Garten so einzeichnen lässt, wie er
// wirklich ist:
//
//   U  Rückgängig und Wiederholen – über die beiden runden Knöpfe und über
//      die Tastatur (Strg + Z, Strg + Y); dazu der Hinweis, wenn der
//      Rest-Rasen wegfällt, weil nichts mehr frei ist.
//   B  Bäume nacheinander setzen; der nächste Baum wird so groß wie der
//      letzte.
//   R  Drehen am Dreh-Griff; ein Rechteck bleibt beim Ziehen einer Ecke ein
//      Rechteck; auf einer gedrehten Karte steht ein neues Rechteck gerade.
//   E  Neue Ecken herausziehen, Ecken antippen und löschen (auch mit Entf).
//   F  Über Kreuz angetippte Ecken werden der Reihe nach verbunden; ein
//      Garten von früher mit über Kreuz gezeichneter Fläche rechnet richtig.
//   N  Typ umstellen und Namen geben (auch: ein Name geht nicht verloren,
//      wenn das Feld nicht verlassen wird).
//   L  Zaun und Hecke als Linien: zeichnen, antippen, bearbeiten, Länge in
//      der Flächenbilanz.
//   H  Dasselbe am Handy: Größen, Lage, Eingabe.
//   D  Handy drehen: Das Grundstück wird neu eingepasst – außer man hat die
//      Karte selbst verschoben.
//
// Der Test braucht kein Netz: Luftbild und Kataster sind blockiert, die
// Adresssuche ist nachgestellt. Geprüft wird an einem erfundenen Grundstück
// (40 m × 30 m), das vorab als Garten im Speicher liegt und aus „Meine
// Gärten“ geöffnet wird – das Kataster wird dabei nicht gefragt.
//
// Stellen auf der Karte werden in Metern auf diesem Grundstück angegeben
// (x nach Osten 0 … 40, y nach Norden 0 … 30) und über die Maße des
// Grundstücks in Bildpunkte umgerechnet. So hängt der Test nicht davon ab,
// wo genau das Grundstück auf dem Bildschirm liegt.
//
// Der Test besteht aus Teilen, jeder mit einer frischen Seite.
// Aufruf: node tests/zeichnen.test.cjs http://127.0.0.1:5173/   (siehe browser.cjs)
// Nur einzelne Teile: … http://127.0.0.1:5173/ 1,2
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
// Bildschirmfotos landen in tests/ausgabe/ (nicht im Git).
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);
const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok: !!ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
const kopie = (x) => JSON.parse(JSON.stringify(x));

// -------------------------------------------------------------------------
// Das erfundene Grundstück und sein Garten
// -------------------------------------------------------------------------
// 40 m × 30 m im Messnetz des Katasters (UTM32), bei Rheda-Wiedenbrück.
const OST0 = 451000, NORD0 = 5744500;
const BREITE = 40, TIEFE = 30;
const FLURSTUECK = { id: 'TEST-0001', info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: 'Probeweg 1', amtlicheFlaeche: 1203, ring25832: [[OST0, NORD0], [OST0 + BREITE, NORD0], [OST0 + BREITE, NORD0 + TIEFE], [OST0, NORD0 + TIEFE], [OST0, NORD0]] };
const garten = (objekte = [], mehr = {}) => ({ format: 'gruenriss-garten', version: 2, id: 'g-probe', name: 'Probegarten', geaendert: 1765000000000, flurstuecke: [kopie(FLURSTUECK)], objekte, ...mehr });

// Texte der App, die hier wörtlich geprüft werden.
const HINWEIS_ZURUECK = 'Die letzte Änderung ist zurückgenommen.';
const HINWEIS_WIEDER = 'Die Änderung ist wiederhergestellt.';
const HINWEIS_REST_WEG = 'Es ist nichts mehr frei – der Rest-Rasen ist deshalb weggefallen. „Rückgängig“ holt ihn zurück.';
const HINWEIS_NEUTRAL = 'Wähle oben ein Objekt zum Zeichnen – oder tippe ein vorhandenes an, um es zu bearbeiten.';
const HINWEIS_BAUM_SETZEN = 'Tippe auf die Karte, um einen Baum zu setzen.';
const HINWEIS_BAEUME = 'Weitere Stellen antippen setzt weitere Bäume (gleich groß). „Fertig“ beendet das Setzen.';
const HINWEIS_FLAECHE_GRIFFE = 'Griffe ziehen zum Anpassen. „Fertig“ schließt die Bearbeitung ab. Am Pfeil drehen, an den kleinen Punkten neue Ecken herausziehen.';
const HINWEIS_LINIE_GRIFFE = 'Griffe ziehen zum Anpassen. „Fertig“ schließt die Bearbeitung ab. An den kleinen Punkten neue Ecken herausziehen.';
const HINWEIS_ECKE = 'Ecke ausgewählt – „Ecke löschen“ entfernt sie.';
const HINWEIS_DREI_ECKEN = 'Eine Fläche braucht mindestens drei Ecken.';
const HINWEIS_ZWEI_PUNKTE = 'Eine Linie braucht mindestens zwei Punkte.';
const HINWEIS_ENTWIRRT = 'Die Ecken waren über Kreuz angetippt – sie sind jetzt der Reihe nach verbunden.';
// Die Flächen-Typen in der Reihenfolge der App (src/typen.js).
const FLAECHEN_TYPEN = ['haus', 'gartenhaus', 'gewaechshaus', 'carport', 'stellplatz', 'terrasse', 'weg', 'pool', 'beet', 'rasen'];

// Umrechnung zwischen dem Messnetz des Katasters (UTM32, Meter) und Längen-
// und Breitengraden – wie in der App (src/messen.js).
const proj4Modul = require('proj4');
const proj4 = proj4Modul.default || proj4Modul;
proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
// Meter auf dem Grundstück [x, y] -> [Länge, Breite]
const lngLat = ([x, y]) => proj4('EPSG:25832', 'EPSG:4326', [OST0 + x, NORD0 + y]);
// [Länge, Breite] -> Meter auf dem Grundstück [x, y]
const meter = (p) => { const [o, n] = proj4('EPSG:4326', 'EPSG:25832', p); return [o - OST0, n - NORD0]; };

// -------------------------------------------------------------------------
// Kleine Helfer
// -------------------------------------------------------------------------
// „1.716 m²“ -> 1716
const zahl = (text) => parseInt(String(text).replace(/\./g, '').replace(/[^\d-]/g, ''), 10);
// „⌀ 9,9 m“ -> 9.9
const kommazahl = (text) => parseFloat(String(text).replace(/\./g, '').replace(/[^\d,]/g, '').replace(',', '.'));
const etwa = (a, b, spiel = 1) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= spiel;
// Überlappen sich zwei Rechtecke { l, o, r, u }?
const ueberlappt = (a, b) => !!a && !!b && a.l < b.r && b.l < a.r && a.o < b.u && b.o < a.u;
const texte = (werte) => werte.map((w) => w.text).join(', ');
const abstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Der Winkel an jeder Ecke eines geschlossenen Rings (in Grad).
const eckWinkel = (ring) => {
  const e = ring.slice(0, -1);
  return e.map((p, i) => {
    const a = e[(i + e.length - 1) % e.length]; const b = e[(i + 1) % e.length];
    const u = [a[0] - p[0], a[1] - p[1]]; const v = [b[0] - p[0], b[1] - p[1]];
    return (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI;
  });
};
// Kreuzen sich die Strecken a–b und c–d?
const kreuzen = (a, b, c, d) => {
  const seite = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]);
  return seite(a, b, c) * seite(a, b, d) < 0 && seite(c, d, a) * seite(c, d, b) < 0;
};
// Kreuzen sich die Kanten eines geschlossenen Rings?
const kreuztSich = (ring) => {
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) for (let k = i + 2; k < n; k++) {
    if (i === 0 && k === n - 1) continue; // Nachbarn über den Anfang hinweg
    if (kreuzen(ring[i], ring[i + 1], ring[k], ring[k + 1])) return true;
  }
  return false;
};
// Die Mitte einiger Punkte { x, y }.
const mitteVon = (punkte) => ({ x: punkte.reduce((s, p) => s + p.x, 0) / punkte.length, y: punkte.reduce((s, p) => s + p.y, 0) / punkte.length });
// Fehlermeldungen der Konsole, die zum Testaufbau gehören: Das Luftbild ist
// blockiert, die Karte meldet deshalb jede Kachel als nicht ladbar.
const harmlos = (text) => /Failed to load resource|net::ERR_/.test(text) || (/Failed to fetch/.test(text) && /maplibre/.test(text));

// -------------------------------------------------------------------------
// Eine frische Seite mit allem, was die Prüfungen brauchen
// -------------------------------------------------------------------------
async function neueSeite(browser, optionen = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000); // hängt ein Schritt, soll der Test nicht lange warten

  // Fehler der Seite: jeder zählt am Ende des Teils als gescheiterte Prüfung
  // – auch die Warnung, mit der die App meldet, dass sich eine Fläche nicht
  // berechnen ließ.
  page.fehler = [];
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => {
    const text = m.text();
    if (m.type() === 'error' && !harmlos(text)) page.fehler.push('Konsole: ' + text.split('\n')[0].slice(0, 200));
    if (m.type() === 'warning' && /ließ sich nicht berechnen/.test(text)) page.fehler.push('Warnung: ' + text.split('\n')[0].slice(0, 200));
  });
  // Dieser Test erwartet kein Fenster des Browsers („OK / Abbrechen“).
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* Seite schon zu */ } });

  // Kein Netz: Luftbild und Kataster blockiert (und gezählt), Adresssuche
  // nachgestellt (und gezählt).
  page.netz = { kataster: 0, suche: 0 };
  await page.route('**/www.wms.nrw.de/**', (r) => r.abort());
  await page.route('**/www.wfs.nrw.de/**', (r) => { page.netz.kataster++; r.abort(); });
  await page.route('**/nominatim.openstreetmap.org/**', (r) => { page.netz.suche++; r.fulfill({ contentType: 'application/json', body: '[]' }); });

  // Am Handy tippen, am Desktop klicken.
  const handy = !!optionen.hasTouch;
  page.tippe = (sel) => (handy ? page.tap(sel) : page.click(sel));
  page.tippeAuf = (x, y) => (handy ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));

  // Kleine Abfragen der Oberfläche.
  page.text = (sel) => page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', sel);
  page.sichtbar = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }, sel);
  page.hinweis = () => page.text('#ed-hint');
  // Wo liegt ein Element? { l, o, r, u, b, h } = links, oben, rechts, unten, Breite, Höhe (null = nicht zu sehen).
  page.rahmen = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), o: Math.round(r.top), r: Math.round(r.right), u: Math.round(r.bottom), b: Math.round(r.width), h: Math.round(r.height) }; }, sel);
  // Ein Knopf: zu sehen? bedienbar? { da, an }
  page.knopf = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return { da: !!e && e.getClientRects().length > 0, an: !!e && e.disabled !== true }; }, sel);
  // Die beiden runden Knöpfe in Kurzform: „an/aus“ für Rückgängig/Wiederholen.
  page.verlauf = async () => { const z = await page.knopf('#ed-zurueck'); const v = await page.knopf('#ed-vor'); return `${z.da && z.an ? 'an' : 'aus'}/${v.da && v.an ? 'an' : 'aus'}`; };
  // Die Etiketten der Objekte auf der Karte (Fläche bzw. Durchmesser): Text und Lage.
  page.werte = () => page.evaluate(() => [...document.querySelectorAll('.masslabel--wert')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  // Die Seitenlängen auf der Karte (Grundstück und ausgewähltes Objekt): Text und Lage.
  page.seiten = () => page.evaluate(() => [...document.querySelectorAll('.masslabel')].filter((e) => !e.classList.contains('masslabel--wert') && !e.classList.contains('masslabel--flaeche') && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  // Die Griffe des ausgewählten Objekts.
  page.griffe = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { verschieben: e.classList.contains('ed-griff--move'), radius: e.classList.contains('ed-griff--radius'), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }));
  // Die Ecken-Griffe des ausgewählten Objekts, der Reihe nach (wie die Ecken
  // im Plan) – und ob eine davon angetippt (rot markiert) ist.
  page.ecken = () => page.evaluate(() => [...document.querySelectorAll('.ed-griff')].filter((e) => e.getClientRects().length && !e.classList.contains('ed-griff--move') && !e.classList.contains('ed-griff--radius')).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, gewaehlt: e.classList.contains('ist-gewaehlt') }; }));
  // Die kleinen Punkte zwischen den Ecken (daran zieht man neue Ecken heraus).
  page.zwischen = () => page.evaluate(() => [...document.querySelectorAll('.ed-zwischen')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  // Der Dreh-Griff (oder null).
  page.dreh = () => page.evaluate(() => { const e = document.querySelector('.ed-dreh'); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  // Die „Pille“: der Griff zum Verschieben, der zugleich das Etikett des
  // ausgewählten Objekts trägt (oder null).
  page.pille = () => page.evaluate(() => { const e = document.querySelector('.ed-griff--etikett'); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { text: e.textContent, x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, o: r.top, r: r.right, u: r.bottom }; });
  // Die Zeile „Typ / Name“ beim Bearbeiten.
  page.eigenschaften = () => page.evaluate(() => {
    const zuSehen = (e) => !!e && e.getClientRects().length > 0;
    const typ = document.getElementById('ed-typ'); const name = document.getElementById('ed-name');
    return { da: zuSehen(document.getElementById('ed-eigenschaften')), typDa: zuSehen(typ), typ: typ.value, optionen: [...typ.options].map((o) => o.value), name: name.value, platzhalter: name.placeholder };
  });
  // Welcher Objekt-Typ oben gewählt ist (oder null).
  page.chip = () => page.evaluate(() => { const c = document.querySelector('.chip.is-active'); return c ? c.dataset.typ : null; });
  // Die Flächenbilanz: m² je Gruppe (eine Gruppe ohne Zeile fehlt) und die
  // Zeile darunter (Bäume, Hecke, Zaun – leer, wenn sie nicht zu sehen ist).
  page.bilanz = () => page.evaluate(() => {
    const qm = {};
    document.querySelectorAll('#bilanz-liste .bilanz__zeile').forEach((z) => { qm[z.dataset.gruppe] = parseInt(z.querySelector('.bilanz__qm').textContent.replace(/\./g, ''), 10); });
    const zusatz = document.getElementById('bilanz-baeume');
    return { qm, zusatz: zusatz && !zusatz.hidden ? zusatz.textContent : '' };
  });
  page.warteAufEditor = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(700); };
  // Der gespeicherte Garten.
  page.garten = (id = 'g-probe') => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), 'gruenriss:garten:' + id);

  // Meter auf dem Grundstück -> Bildpunkte. Berechnet aus den vier
  // Seitenlängen des Grundstücks (sie stehen an den Seitenmitten). Nur
  // aufrufen, solange kein Objekt ausgewählt ist (sonst kämen dessen
  // Seitenlängen dazu) und die Karte ruht.
  page.messeGrundstueck = async () => {
    const s = await page.seiten();
    if (s.length !== 4) throw new Error(`Erwartet: die 4 Seitenlängen des Grundstücks – gefunden: ${s.length}`);
    const nachX = [...s].sort((a, b) => a.x - b.x); const nachY = [...s].sort((a, b) => a.y - b.y);
    const links = nachX[0]; const rechts = nachX[3]; const oben = nachY[0]; const unten = nachY[3];
    const mitte = { x: (links.x + rechts.x + oben.x + unten.x) / 4, y: (links.y + rechts.y + oben.y + unten.y) / 4 };
    const ex = { x: (rechts.x - links.x) / BREITE, y: (rechts.y - links.y) / BREITE };
    const ey = { x: (oben.x - unten.x) / TIEFE, y: (oben.y - unten.y) / TIEFE };
    page.px = (x, y) => [mitte.x + (x - BREITE / 2) * ex.x + (y - TIEFE / 2) * ey.x, mitte.y + (x - BREITE / 2) * ex.y + (y - TIEFE / 2) * ey.y];
    page.pxJeMeter = Math.hypot(ex.x, ex.y);
    // … und umgekehrt: Bildpunkte -> Meter auf dem Grundstück.
    const det = ex.x * ey.y - ey.x * ex.y;
    page.inMetern = (px, py) => { const dx = px - mitte.x; const dy = py - mitte.y; return [BREITE / 2 + (dx * ey.y - ey.x * dy) / det, TIEFE / 2 + (ex.x * dy - dx * ex.y) / det]; };
  };
  // Auf eine Stelle des Grundstücks tippen (in Metern).
  page.tippeMeter = (x, y) => { const [px, py] = page.px(x, y); return page.tippeAuf(px, py); };
  // Liegt ein Etikett an dieser Stelle des Grundstücks (auf 10 Bildpunkte genau)?
  page.etikettBei = async (x, y) => { const [px, py] = page.px(x, y); const w = (await page.werte()).find((e) => Math.abs(e.x - px) <= 10 && Math.abs(e.y - py) <= 10); return w ? w.text : ''; };
  // Ein Stück aus der Karte herauszoomen (Mausrad über dem Grundstück) und
  // das Grundstück neu ausmessen – dann ist rundherum Platz.
  page.zoomeHeraus = async () => {
    const [x, y] = page.px(BREITE / 2, TIEFE / 2);
    await page.mouse.move(x, y); await page.mouse.wheel(0, 300); await page.waitForTimeout(1200);
    await page.messeGrundstueck();
  };
  // Mit der Maus ziehen: von Bildpunkt zu Bildpunkt.
  page.ziehe = async (von, nach) => {
    await page.mouse.move(von[0], von[1]); await page.mouse.down();
    await page.mouse.move(von[0] + 4, von[1] + 4, { steps: 2 });
    await page.mouse.move(nach[0], nach[1], { steps: 8 });
    await page.mouse.up(); await page.waitForTimeout(450);
  };
  return page;
}

// Füllt den Speicher, bevor die Seite zum ersten Mal lädt (nicht noch einmal
// beim Neuladen).
async function saeen(page, gaerten) {
  await page.addInitScript((liste) => {
    if (localStorage.getItem('test:gesaet')) return;
    localStorage.setItem('test:gesaet', '1');
    for (const g of liste) localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g));
  }, gaerten);
}

// Den Probegarten aus „Meine Gärten“ öffnen und das Grundstück ausmessen.
async function oeffneGarten(page, gaerten = [garten()]) {
  await saeen(page, gaerten);
  await page.goto(URL_APP); await page.waitForTimeout(1200);
  await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
  await page.messeGrundstueck();
}

// -------------------------------------------------------------------------
// Zeichnen und Bearbeiten im Editor
// -------------------------------------------------------------------------
// Eine Fläche als Rechteck zeichnen (Ecken in Metern). Danach ist die neue
// Fläche ausgewählt.
async function zeichneRechteck(page, typ, ecke1, ecke2) {
  await page.tippe(`.chip[data-typ="${typ}"]`); await page.waitForTimeout(150);
  await page.tippe('#ed-form-rechteck');
  await page.tippeMeter(ecke1[0], ecke1[1]); await page.waitForTimeout(150);
  await page.tippeMeter(ecke2[0], ecke2[1]); await page.waitForTimeout(400);
}
// Die Bearbeitung mit „Fertig“ abschließen.
async function fertig(page) { await page.tippe('#ed-confirm'); await page.waitForTimeout(250); }
// „Rückgängig“ bzw. „Wiederholen“ drücken.
async function zurueck(page) { await page.tippe('#ed-zurueck'); await page.waitForTimeout(350); }
async function vor(page) { await page.tippe('#ed-vor'); await page.waitForTimeout(350); }

(async () => {
  const browser = await chromium.launch();

  // Ein Teil des Tests: frische Seite, Ablauf, am Ende die Fehler der Seite.
  async function teil(nr, name, optionen, ablauf) {
    if (NUR.length && !NUR.includes(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} ---`);
    const page = await neueSeite(browser, optionen);
    try {
      await ablauf(page);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-zeichnen-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(500).catch(() => {}); // auch späte Fehler noch mitnehmen
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster, keine Anfrage ans Kataster`, page.fehler.length === 0 && page.netz.kataster === 0, page.fehler.join(' | ') + (page.netz.kataster ? ` | ${page.netz.kataster} Kataster-Anfrage(n)` : ''));
    await page.context().close();
  }

  // =======================================================================
  // Teil 1: Rückgängig und Wiederholen (Desktop)
  // =======================================================================
  await teil(1, 'Rückgängig und Wiederholen (Desktop)', {}, async (page) => {
    // Vorab eine Adresse ins Suchfeld tippen – das Feld wird gleich
    // ausgeblendet; später darf Strg + Z dort nichts auslösen.
    await saeen(page, [garten()]);
    await page.goto(URL_APP); await page.waitForTimeout(1200);
    await page.click('#search-input'); await page.keyboard.type('Mozartstraße', { delay: 15 }); await page.waitForTimeout(900);
    const suchenNachTippen = page.netz.suche;
    await page.click('#gaerten-knopf'); await page.waitForTimeout(300);
    await page.click('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor(); await page.waitForTimeout(300);
    await page.messeGrundstueck();

    // ---- die beiden Knöpfe ----
    const kz = await page.rahmen('#ed-zurueck'); const kv = await page.rahmen('#ed-vor'); const leiste = await page.rahmen('#ed-toolbar');
    pruefe('U1 Im offenen Editor stehen „Rückgängig“ und „Wiederholen“ als runde Knöpfe über der rechten Ecke der Werkzeugleiste (44 px, daumengroß)', !!kz && !!kv && kz.b === 44 && kz.h === 44 && kv.b === 44 && kv.h === 44 && kz.u <= leiste.o && kv.u <= leiste.o && leiste.o - kv.u <= 12 && kv.r === leiste.r && kz.r < kv.l, JSON.stringify({ kz, kv, leiste }));
    pruefe('U1 … mit Namen für Vorlese-Programme; am Anfang ist beides nicht bedienbar (nichts zurückzunehmen)', (await page.getAttribute('#ed-zurueck', 'aria-label')) === 'Rückgängig' && (await page.getAttribute('#ed-vor', 'aria-label')) === 'Wiederholen' && (await page.verlauf()) === 'aus/aus', await page.verlauf());

    // ---- eine Fläche zeichnen, zurücknehmen, wiederholen ----
    await zeichneRechteck(page, 'terrasse', [5, 5], [15, 12]);
    await fertig(page);
    const terrasse = (await page.garten()).objekte[0];
    pruefe('U2 Eine Terrasse gezeichnet (rund 70 m²): „Rückgängig“ ist jetzt bedienbar, „Wiederholen“ nicht', (await page.werte()).length === 1 && etwa(zahl(await page.etikettBei(10, 8.5)), 70, 2) && (await page.verlauf()) === 'an/aus', texte(await page.werte()) + ' · ' + (await page.verlauf()));
    await zurueck(page);
    pruefe('U2 „Rückgängig“: Die Terrasse ist weg – auf der Karte und im Speicher; die Leiste sagt es', (await page.werte()).length === 0 && (await page.garten()).objekte.length === 0 && (await page.hinweis()) === HINWEIS_ZURUECK, `${(await page.werte()).length} Etiketten, ${(await page.garten()).objekte.length} gespeichert, „${await page.hinweis()}“`);
    pruefe('U2 … jetzt ist „Wiederholen“ bedienbar, „Rückgängig“ nicht mehr', (await page.verlauf()) === 'aus/an', await page.verlauf());
    await vor(page);
    pruefe('U2 „Wiederholen“: Die Terrasse ist wieder da – dieselbe wie vorher (Kennung und Ecken), auch im Speicher', (await page.werte()).length === 1 && JSON.stringify((await page.garten()).objekte) === JSON.stringify([terrasse]) && (await page.hinweis()) === HINWEIS_WIEDER && (await page.verlauf()) === 'an/aus', `„${await page.hinweis()}“ · ${await page.verlauf()}`);

    // ---- Tastatur ----
    await page.keyboard.press('Control+z'); await page.waitForTimeout(350);
    const nachStrgZ = (await page.garten()).objekte.length;
    await page.keyboard.press('Control+y'); await page.waitForTimeout(350);
    const nachStrgY = (await page.garten()).objekte.length;
    await page.keyboard.press('Control+z'); await page.waitForTimeout(350);
    await page.keyboard.press('Control+Shift+z'); await page.waitForTimeout(350);
    pruefe('U3 Tastatur: Strg + Z nimmt zurück, Strg + Y wiederholt – ebenso Strg + Umschalt + Z', nachStrgZ === 0 && nachStrgY === 1 && (await page.garten()).objekte.length === 1, `${nachStrgZ} / ${nachStrgY} / ${(await page.garten()).objekte.length} Objekte`);
    pruefe('U3 … und löst dabei keine Adresssuche im ausgeblendeten Suchfeld aus (früher nahm der Browser dort die Eingabe zurück und suchte)', page.netz.suche === suchenNachTippen && !(await page.sichtbar('#search-input')), `${page.netz.suche} Suchen (nach dem Tippen waren es ${suchenNachTippen})`);

    // ---- ein Baum: setzen, verschieben; jeder Schritt einzeln zurück ----
    await page.click('.chip[data-typ="baum"]'); await page.tippeMeter(30, 20); await page.waitForTimeout(400);
    const griffBaum = (await page.griffe()).find((g) => g.verschieben);
    await page.ziehe([griffBaum.x, griffBaum.y], page.px(34, 24));
    await fertig(page);
    pruefe('U4 Ein Baum gesetzt und an eine andere Stelle gezogen', (await page.etikettBei(34, 24)) === '⌀ 6 m' && (await page.etikettBei(30, 20)) === '', texte(await page.werte()));
    await zurueck(page);
    pruefe('U4 „Rückgängig“ nimmt zuerst nur das Verschieben zurück: Der Baum steht wieder, wo er gesetzt wurde', (await page.etikettBei(30, 20)) === '⌀ 6 m' && (await page.etikettBei(34, 24)) === '' && (await page.werte()).length === 2, texte(await page.werte()));
    await zurueck(page);
    pruefe('U4 … beim zweiten Mal das Setzen: Der Baum ist weg, die Terrasse bleibt', (await page.werte()).length === 1 && (await page.garten()).objekte.length === 1 && (await page.garten()).objekte[0].typ === 'terrasse');
    await vor(page); await vor(page);
    pruefe('U4 Zweimal „Wiederholen“: Der Baum steht wieder an der Stelle, an die er gezogen wurde', (await page.etikettBei(34, 24)) === '⌀ 6 m' && (await page.werte()).length === 2 && (await page.verlauf()) === 'an/aus', texte(await page.werte()));

    // ---- ein ausgewähltes Objekt bleibt beim Zurücknehmen ausgewählt ----
    await page.tippeMeter(34, 24); await page.waitForTimeout(350); // den Baum auswählen
    const rand = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([rand.x, rand.y], [rand.x + 2 * page.pxJeMeter, rand.y]); // 2 m größer
    // (Beim Ziehen mit der Maus zählt jeder Bildpunkt: ± 1 Bildpunkt sind hier ± 0,1 m Durchmesser.)
    const gross = await page.etikettBei(34, 24);
    await zurueck(page);
    const griffeDanach = await page.griffe();
    pruefe('U5 Den Baum größer gezogen (⌀ 10 m) und zurückgenommen: wieder ⌀ 6 m – er bleibt ausgewählt, die Griffe sitzen an der kleinen Krone', etwa(kommazahl(gross), 10, 0.15) && (await page.etikettBei(34, 24)) === '⌀ 6 m' && griffeDanach.length === 2 && Math.abs(griffeDanach.find((g) => g.radius).x - rand.x) <= 2 && (await page.sichtbar('#ed-delete')), `${gross} -> ${await page.etikettBei(34, 24)}, ${griffeDanach.length} Griffe`);
    // Der zurückgeholte Baum lässt sich weiter bearbeiten (die Griffe gehören zum Baum von jetzt).
    const rand2 = griffeDanach.find((g) => g.radius);
    await page.ziehe([rand2.x, rand2.y], [rand2.x + page.pxJeMeter, rand2.y]); // 1 m größer
    pruefe('U5 … und lässt sich gleich weiter bearbeiten (⌀ 8 m, gespeichert)', etwa(kommazahl(await page.etikettBei(34, 24)), 8, 0.15) && etwa((await page.garten()).objekte.find((o) => o.typ === 'baum').radius, 4, 0.1), await page.etikettBei(34, 24));
    pruefe('U5 Nach einer neuen Änderung gibt es nichts mehr zu wiederholen', (await page.verlauf()) === 'an/aus', await page.verlauf());
    await fertig(page);

    // ---- der Rest-Rasen macht mit ----
    await page.click('.chip[data-typ="rasen"]'); await page.click('#ed-rest'); await page.waitForTimeout(400);
    await fertig(page);
    const rasenMitTerrasse = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    await page.tippeMeter(10, 8.5); await page.waitForTimeout(350); // die Terrasse auswählen …
    await page.click('#ed-delete'); await page.waitForTimeout(450); // … und löschen
    const rasenOhne = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    await zurueck(page);
    const rasenWieder = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    pruefe('U6 Rest-Rasen angelegt, Terrasse gelöscht (der Rasen wächst auf 1.200 m²), zurückgenommen: Die Terrasse ist wieder da, der Rasen spart sie wieder aus', etwa(rasenMitTerrasse, 1130, 2) && rasenOhne === 1200 && rasenWieder === rasenMitTerrasse && etwa(zahl(await page.etikettBei(10, 8.5)), 70, 2), `${rasenMitTerrasse} -> ${rasenOhne} -> ${rasenWieder} m²`);
    await zurueck(page);
    pruefe('U6 Noch einmal „Rückgängig“: Der Rest-Rasen ist wieder weg (Terrasse und Baum bleiben)', (await page.garten()).objekte.length === 2 && !(await page.garten()).objekte.some((o) => o.rest));
    await vor(page);
    pruefe('U6 „Wiederholen“ bringt ihn zurück – als Rest-Rasen, der weiter mitrechnet', (await page.garten()).objekte.filter((o) => o.rest === true).length === 1 && Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite)) === rasenMitTerrasse);

    // ---- nichts mehr frei: Der Rest-Rasen fällt weg – mit Hinweis ----
    // Ein Pool über das ganze Grundstück (und ein Stück darüber hinaus). Damit
    // die Ecken außerhalb des Grundstücks frei liegen (nicht unter der
    // Werkzeugleiste), wird vorher etwas herausgezoomt.
    await page.zoomeHeraus();
    await zeichneRechteck(page, 'pool', [-1.5, -1.5], [41.5, 31.5]);
    pruefe('U7 Eine Fläche über das ganze Grundstück gezeichnet: Der Rest-Rasen fällt weg, und die Leiste sagt es', !(await page.garten()).objekte.some((o) => o.rest) && (await page.hinweis()) === HINWEIS_REST_WEG, `„${await page.hinweis()}“`);
    await zurueck(page);
    pruefe('U7 „Rückgängig“ holt ihn zurück', (await page.garten()).objekte.filter((o) => o.rest === true).length === 1 && !(await page.garten()).objekte.some((o) => o.typ === 'pool') && (await page.hinweis()) === HINWEIS_ZURUECK);
    await page.screenshot({ path: 'z1-desktop-rueckgaengig.png' });

    // ---- mitten im Zeichnen: „Rückgängig“ nimmt den letzten Punkt zurück ----
    await page.click('.chip[data-typ="beet"]'); await page.click('#ed-form-frei');
    await page.tippeMeter(22, 4); await page.tippeMeter(30, 4); await page.tippeMeter(30, 9); await page.waitForTimeout(200);
    const dreiPunkte = { fertig: await page.sichtbar('#ed-finish'), verlauf: await page.verlauf(), hinweis: await page.hinweis() };
    await zurueck(page);
    const zweiPunkte = { fertig: await page.sichtbar('#ed-finish'), hinweis: await page.hinweis(), gespeichert: (await page.garten()).objekte.length };
    pruefe('U8 Beim freien Zeichnen (drei Ecken gesetzt) nimmt „Rückgängig“ die letzte Ecke zurück – der Plan selbst bleibt; „Wiederholen“ ruht solange', dreiPunkte.fertig && dreiPunkte.verlauf === 'an/aus' && !zweiPunkte.fertig && /^2 Punkt/.test(zweiPunkte.hinweis) && zweiPunkte.gespeichert === 3, `${dreiPunkte.hinweis} -> ${zweiPunkte.hinweis}`);
    await page.keyboard.press('Control+z'); await page.waitForTimeout(250);
    pruefe('U8 … ebenso Strg + Z (noch 1 Punkt)', /^1 Punkt/.test(await page.hinweis()), await page.hinweis());
    await page.click('#ed-cancel'); await page.waitForTimeout(250);

    // ---- Schließen und wieder öffnen: Der Verlauf beginnt neu ----
    const vorSchliessen = await page.verlauf();
    await page.click('#ed-close'); await page.waitForTimeout(500);
    await page.click('#gaerten-knopf').catch(() => {}); await page.waitForTimeout(300);
    if (!(await page.sichtbar('.garten__oeffnen'))) { await page.click('#gaerten-knopf'); await page.waitForTimeout(300); }
    await page.click('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    pruefe('U9 Editor geschlossen und den Garten neu geöffnet: Der Verlauf beginnt von vorn (nichts zurückzunehmen), der Plan ist unverändert', vorSchliessen.startsWith('an/') && (await page.verlauf()) === 'aus/aus' && (await page.garten()).objekte.length === 3 && (await page.werte()).length === 3, `${vorSchliessen} -> ${await page.verlauf()}`);
  });

  // =======================================================================
  // Teil 2: Rückgängig am Handy (hochkant)
  // =======================================================================
  await teil(2, 'Rückgängig am Handy', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    const kz = await page.rahmen('#ed-zurueck'); const kv = await page.rahmen('#ed-vor'); const leiste = await page.rahmen('#ed-toolbar'); const karte = await page.rahmen('#bilanz');
    const bild = page.viewportSize();
    pruefe('U1 Handy: Die beiden runden Knöpfe stehen über der Werkzeugleiste, ganz im Bild, 44 px groß – und verdecken weder Leiste noch Flächenbilanz', !!kz && !!kv && kz.b === 44 && kz.h === 44 && kv.b === 44 && kz.l >= 0 && kv.r <= bild.width && kz.u <= leiste.o && !ueberlappt(kz, karte) && !ueberlappt(kv, karte) && !ueberlappt(kz, kv), JSON.stringify({ kz, kv, leiste }));
    // Das Grundstück liegt nach dem Öffnen nicht unter den Knöpfen.
    const masse = await page.seiten();
    const unterKnopf = masse.filter((m) => [kz, kv].some((k) => m.x > k.l - 4 && m.x < k.r + 4 && m.y > k.o - 4 && m.y < k.u + 4)).length;
    pruefe('U1 Handy: Das Grundstück liegt nach dem Öffnen nicht unter den Knöpfen', masse.length === 4 && unterKnopf === 0 && Math.max(...masse.map((m) => m.y)) < kz.o, `unterstes Maß bei ${Math.round(Math.max(...masse.map((m) => m.y)))} px, Knöpfe ab ${kz.o} px`);

    await page.tap('.chip[data-typ="baum"]'); await page.tippeMeter(12, 15); await page.waitForTimeout(400);
    await fertig(page);
    await page.tap('.chip[data-typ="baum"]'); await page.tippeMeter(28, 15); await page.waitForTimeout(400);
    await fertig(page);
    pruefe('U2 Handy: zwei Bäume gesetzt', (await page.werte()).length === 2 && (await page.verlauf()) === 'an/aus', texte(await page.werte()));
    await zurueck(page);
    pruefe('U2 Handy: Ein Tipp auf „Rückgängig“ nimmt den zweiten Baum zurück', (await page.werte()).length === 1 && (await page.etikettBei(12, 15)) === '⌀ 6 m' && (await page.hinweis()) === HINWEIS_ZURUECK && (await page.verlauf()) === 'an/an', texte(await page.werte()));
    await vor(page);
    pruefe('U2 Handy: „Wiederholen“ bringt ihn zurück', (await page.werte()).length === 2 && (await page.etikettBei(28, 15)) === '⌀ 6 m' && (await page.garten()).objekte.length === 2);
    await page.screenshot({ path: 'z2-handy-rueckgaengig.png' });
  });

  // =======================================================================
  // Teil 3: Bäume nacheinander setzen (Desktop)
  // =======================================================================
  await teil(3, 'Bäume nacheinander (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    for (const [x, y] of [[5, 25], [12, 25], [19, 25]]) { await page.tippeMeter(x, y); await page.waitForTimeout(300); }
    const drei = [await page.etikettBei(5, 25), await page.etikettBei(12, 25), await page.etikettBei(19, 25)];
    pruefe('B1 „Baum“ gewählt und dreimal auf die Karte getippt: drei Bäume (je ⌀ 6 m) – das Werkzeug bleibt gewählt', drei.every((t) => t === '⌀ 6 m') && (await page.garten()).objekte.length === 3 && (await page.chip()) === 'baum', `${drei.join(' | ')} · Werkzeug: ${await page.chip()}`);
    const pille = await page.pille(); const [bx, by] = page.px(19, 25);
    pruefe('B1 … der zuletzt gesetzte Baum ist ausgewählt (Griff mit Durchmesser, Griff am Rand); die Leiste bietet „Fertig“ und „Löschen“ und sagt, wie es weitergeht', !!pille && pille.text === '⌀ 6 m' && Math.abs(pille.x - bx) <= 3 && Math.abs(pille.y - by) <= 3 && (await page.griffe()).length === 2 && (await page.knopf('#ed-confirm')).da && (await page.knopf('#ed-delete')).da && !(await page.knopf('#ed-cancel')).da && (await page.hinweis()) === HINWEIS_BAEUME, `„${await page.hinweis()}“`);

    // ---- der nächste Baum wird so groß wie der letzte ----
    const rand = (await page.griffe()).find((g) => g.radius);
    await page.ziehe([rand.x, rand.y], [rand.x + page.pxJeMeter, rand.y]); // 1 m größer: ⌀ 8 m
    const gezogen = await page.etikettBei(19, 25);
    await page.tippeMeter(27, 25); await page.waitForTimeout(300);
    const naechster = await page.etikettBei(27, 25);
    pruefe('B2 Den letzten Baum größer gezogen (⌀ 8 m): Der nächste Tipp setzt einen gleich großen Baum', etwa(kommazahl(gezogen), 8, 0.15) && etwa(kommazahl(naechster), 8, 0.15) && (await page.garten()).objekte.length === 4, `${gezogen} -> ${naechster}`);

    // ---- „Löschen“ beim Setzen ----
    await page.tippe('#ed-delete'); await page.waitForTimeout(300);
    pruefe('B3 „Löschen“ entfernt nur den eben gesetzten Baum – das Werkzeug bleibt gewählt, die Leiste bietet wieder „Abbrechen“', (await page.garten()).objekte.length === 3 && (await page.etikettBei(27, 25)) === '' && (await page.chip()) === 'baum' && (await page.hinweis()) === HINWEIS_BAUM_SETZEN && (await page.knopf('#ed-cancel')).da && !(await page.knopf('#ed-confirm')).da && !(await page.knopf('#ed-delete')).da, `${(await page.garten()).objekte.length} Bäume · „${await page.hinweis()}“`);
    await page.tippeMeter(27, 25); await page.waitForTimeout(300);
    pruefe('B3 … und der nächste Baum wird wieder ⌀ 8 m groß', etwa(kommazahl(await page.etikettBei(27, 25)), 8, 0.15), await page.etikettBei(27, 25));

    // ---- „Fertig“ beendet das Setzen ----
    await fertig(page);
    const b = await page.bilanz();
    pruefe('B4 „Fertig“ beendet das Setzen: kein Werkzeug mehr gewählt, keine Griffe; die Flächenbilanz zählt 4 Bäume', (await page.chip()) === null && (await page.griffe()).length === 0 && (await page.hinweis()) === HINWEIS_NEUTRAL && (await page.garten()).objekte.length === 4 && b.zusatz === '4 Bäume', `„${await page.hinweis()}“ · ${b.zusatz}`);
    await zurueck(page);
    pruefe('B5 Jeder Baum ist ein eigener Schritt: „Rückgängig“ nimmt nur den letzten zurück', (await page.garten()).objekte.length === 3 && (await page.etikettBei(27, 25)) === '' && (await page.etikettBei(19, 25)) !== '', texte(await page.werte()));

    // ---- Esc beendet das Setzen ebenso ----
    await page.tippe('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(33, 25); await page.waitForTimeout(300);
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('B6 Esc beendet das Setzen ebenso – der eben gesetzte Baum bleibt', (await page.chip()) === null && (await page.garten()).objekte.length === 4 && (await page.etikettBei(33, 25)) !== '' && (await page.griffe()).length === 0 && (await page.hinweis()) === HINWEIS_NEUTRAL, `${await page.chip()} · ${(await page.garten()).objekte.length} Objekte`);
    await page.screenshot({ path: 'z3-baeume.png' });
  });

  // =======================================================================
  // Teil 4: Drehen – und ein Rechteck bleibt ein Rechteck (Desktop)
  // =======================================================================
  await teil(4, 'Drehen und Rechtecke (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'terrasse', [8, 10], [18, 17]);
    const ecken = await page.ecken(); const dreh = await page.dreh(); const pille = await page.pille();
    const xs = ecken.map((e) => e.x); const ys = ecken.map((e) => e.y);
    pruefe('R1 Neue Terrasse (Rechteck, rund 70 m²) ausgewählt: vier Ecken, vier Punkte für neue Ecken – und darüber der Dreh-Griff, mittig, ein Stück über der obersten Ecke', ecken.length === 4 && (await page.zwischen()).length === 4 && !!dreh && Math.abs(dreh.x - (Math.min(...xs) + Math.max(...xs)) / 2) <= 2 && etwa(Math.min(...ys) - dreh.y, 44, 3) && !!pille && etwa(zahl(pille.text), 70, 2), JSON.stringify({ dreh, ecken: ecken.length, pille: pille && pille.text }));
    const [mx, my] = page.px(13, 13.5);
    pruefe('R1 … das Etikett mit der Fläche ist zugleich der Griff zum Verschieben und sitzt in der Mitte; die Seitenlängen stehen außen neben den Seiten', !!pille && Math.abs(pille.x - mx) <= 3 && Math.abs(pille.y - my) <= 3 && (await page.werte()).length === 1 && (await page.seiten()).filter((s) => s.x > Math.min(...xs) + 4 && s.x < Math.max(...xs) - 4 && s.y > Math.min(...ys) + 4 && s.y < Math.max(...ys) - 4).length === 0, JSON.stringify(pille));

    // ---- eine Vierteldrehung im Uhrzeigersinn ----
    const vorher = (await page.garten()).objekte[0].coords;
    const seitenVorher = (await page.seiten()).map((s) => s.text).sort().join(',');
    const r = Math.hypot(dreh.x - mx, dreh.y - my); const w0 = Math.atan2(dreh.y - my, dreh.x - mx);
    await page.mouse.move(dreh.x, dreh.y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { const w = w0 + (Math.PI / 2) * (i / 12); await page.mouse.move(mx + r * Math.cos(w), my + r * Math.sin(w)); }
    const beimDrehen = await page.hinweis();
    await page.mouse.up(); await page.waitForTimeout(450);
    const gedreht = (await page.garten()).objekte[0].coords;
    const m = gedreht.slice(0, -1).map(meter); const gx = m.map((p) => p[0]); const gy = m.map((p) => p[1]);
    pruefe('R2 Den Dreh-Griff eine Vierteldrehung um die Mitte geführt: Die Leiste zeigt dabei den Winkel („Gedreht um 90°“)', /^Gedreht um \d+°$/.test(beimDrehen) && etwa(Number((beimDrehen.match(/\d+/) || [])[0]), 90, 2), `„${beimDrehen}“`);
    pruefe('R2 … die Terrasse steht jetzt quer: 7 m breit, 10 m tief, um dieselbe Mitte – Fläche und Seitenlängen bleiben', etwa(Math.max(...gx) - Math.min(...gx), 7, 0.3) && etwa(Math.max(...gy) - Math.min(...gy), 10, 0.3) && etwa((Math.max(...gx) + Math.min(...gx)) / 2, 13, 0.2) && etwa((Math.max(...gy) + Math.min(...gy)) / 2, 13.5, 0.2) && (await page.pille()).text === pille.text && (await page.seiten()).map((s) => s.text).sort().join(',') === seitenVorher, `${(Math.max(...gx) - Math.min(...gx)).toFixed(2)} × ${(Math.max(...gy) - Math.min(...gy)).toFixed(2)} m · ${(await page.pille()).text}`);
    const ecken2 = await page.ecken(); const dreh2 = await page.dreh();
    pruefe('R3 Nach dem Loslassen steht der Dreh-Griff wieder mittig über der gedrehten Terrasse', !!dreh2 && Math.abs(dreh2.x - (Math.min(...ecken2.map((e) => e.x)) + Math.max(...ecken2.map((e) => e.x))) / 2) <= 2 && etwa(Math.min(...ecken2.map((e) => e.y)) - dreh2.y, 44, 3), JSON.stringify(dreh2));
    await zurueck(page);
    pruefe('R4 Das Drehen ist ein Schritt: „Rückgängig“ stellt die Terrasse wieder genau so hin wie vorher …', JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(vorher));
    await vor(page);
    pruefe('R4 … „Wiederholen“ dreht sie wieder', JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(gedreht));

    // ---- eine Ecke des (gedrehten) Rechtecks ziehen ----
    const ring0 = (await page.garten()).objekte[0].coords;
    const e0 = (await page.ecken())[0];
    const sx = Math.sign(e0.x - mx) || 1; const sy = Math.sign(e0.y - my) || 1;
    await page.ziehe([e0.x, e0.y], [e0.x + sx * page.pxJeMeter, e0.y + sy * 1.5 * page.pxJeMeter]);
    const ring1 = (await page.garten()).objekte[0].coords;
    const winkel = eckWinkel(ring1.map(meter));
    pruefe('R5 Eine Ecke des Rechtecks schräg nach außen gezogen: Es bleibt ein Rechteck – alle Winkel 90°, die gegenüberliegende Ecke bleibt, wo sie war', ring1.length === 5 && winkel.every((w) => etwa(w, 90, 0.5)) && JSON.stringify(ring1[2]) === JSON.stringify(ring0[2]) && JSON.stringify(ring1[0]) === JSON.stringify(ring1[4]), winkel.map((w) => w.toFixed(2) + '°').join(', '));
    const groesser = zahl((await page.pille()).text);
    pruefe('R5 … es ist größer geworden (8 m × 11,5 m = 92 m²); Etikett und Bilanz ziehen mit', etwa(groesser, 92, 3) && etwa((await page.bilanz()).qm.befestigt, groesser, 1), `${(await page.pille()).text} · Bilanz ${JSON.stringify((await page.bilanz()).qm)}`);

    // ---- eine frei gezeichnete Fläche: nur die gezogene Ecke bewegt sich ----
    await fertig(page);
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-frei');
    for (const [x, y] of [[24, 9], [33, 10], [32, 17], [25, 16]]) { await page.tippeMeter(x, y); await page.waitForTimeout(150); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const beetVor = (await page.garten()).objekte.find((o) => o.typ === 'beet').coords;
    const b0 = (await page.ecken())[0];
    await page.ziehe([b0.x, b0.y], [b0.x - page.pxJeMeter, b0.y]);
    const beetNach = (await page.garten()).objekte.find((o) => o.typ === 'beet').coords;
    pruefe('R6 Bei einer frei gezeichneten Fläche (kein Rechteck) bewegt sich beim Ziehen nur die gezogene Ecke', JSON.stringify(beetNach.slice(1, 4)) === JSON.stringify(beetVor.slice(1, 4)) && etwa(meter(beetVor[0])[0] - meter(beetNach[0])[0], 1, 0.15) && JSON.stringify(beetNach[0]) === JSON.stringify(beetNach[4]), `Ecke 1 um ${(meter(beetVor[0])[0] - meter(beetNach[0])[0]).toFixed(2)} m nach Westen`);
    await fertig(page);

    // ---- auf einer gedrehten Karte steht ein neues Rechteck gerade ----
    // Die Karte drehen: mit der rechten Maustaste waagerecht ziehen.
    const [fx, fy] = page.px(36, 25);
    await page.mouse.move(fx, fy); await page.mouse.down({ button: 'right' });
    await page.mouse.move(fx + 10, fy, { steps: 2 }); await page.mouse.move(fx + 30, fy, { steps: 6 });
    await page.mouse.up({ button: 'right' }); await page.waitForTimeout(800);
    await page.messeGrundstueck();
    const neigung = Math.atan2(page.px(1, 0)[1] - page.px(0, 0)[1], page.px(1, 0)[0] - page.px(0, 0)[0]) * 180 / Math.PI;
    await zeichneRechteck(page, 'weg', [22, 19], [30, 23]);
    const re = await page.ecken(); const [t1x, t1y] = page.px(22, 19); const [t2x, t2y] = page.px(30, 23);
    const reXs = [...new Set(re.map((e) => Math.round(e.x)))]; const reYs = re.map((e) => e.y);
    const gerade = re.length === 4 && re.every((e) => [t1x, t2x].some((x) => Math.abs(e.x - x) <= 2) && [t1y, t2y].some((y) => Math.abs(e.y - y) <= 2));
    pruefe('R7 Karte gedreht (um gut 20°), dann ein Rechteck gezogen: Es steht gerade auf dem Bildschirm, mit den Ecken genau an den beiden Tipps', Math.abs(neigung) > 10 && gerade && Math.max(...reYs) - Math.min(...reYs) > 20, `Karte um ${neigung.toFixed(1)}° gedreht · Ecken ${JSON.stringify(re.map((e) => [Math.round(e.x), Math.round(e.y)]))} · Tipps ${JSON.stringify([[t1x, t1y], [t2x, t2y]].map((p) => p.map(Math.round)))}`);
    const weg = (await page.garten()).objekte.find((o) => o.typ === 'weg');
    pruefe('R7 … im Plan ist es ein echtes Rechteck (alle Winkel 90°), und der Dreh-Griff steht auch hier über ihm', !!weg && eckWinkel(weg.coords.map(meter)).every((w) => etwa(w, 90, 0.5)) && !!(await page.dreh()) && (await page.dreh()).y < Math.min(...reYs) - 30, weg ? eckWinkel(weg.coords.map(meter)).map((w) => w.toFixed(2)).join('°, ') + '°' : 'kein Weg');
    await page.screenshot({ path: 'z4-drehen.png' });
  });

  // =======================================================================
  // Teil 5: Ecken einfügen und löschen (Desktop)
  // =======================================================================
  await teil(5, 'Ecken einfügen und löschen (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'beet', [22, 10], [32, 17]);
    const vorher = (await page.garten()).objekte[0].coords;
    const flaecheVorher = zahl((await page.pille()).text);

    // ---- den Punkt zwischen der 1. und 2. Ecke 2 m nach außen ziehen ----
    const ecken = await page.ecken(); const zw = (await page.zwischen())[0]; const pille = await page.pille();
    const rx = zw.x - pille.x; const ry = zw.y - pille.y; const rl = Math.hypot(rx, ry);
    const nach = [zw.x + (rx / rl) * 2 * page.pxJeMeter, zw.y + (ry / rl) * 2 * page.pxJeMeter];
    const seite = Math.hypot(ecken[1].x - ecken[0].x, ecken[1].y - ecken[0].y) / page.pxJeMeter;
    await page.ziehe([zw.x, zw.y], nach);
    const ring5 = (await page.garten()).objekte[0].coords;
    const flaeche5 = zahl((await page.pille()).text);
    const e5 = await page.ecken();
    pruefe('E1 Den kleinen Punkt zwischen zwei Ecken 2 m nach außen gezogen: Dort ist eine neue Ecke (5 Ecken, 5 Punkte), die Fläche ist um das neue Dreieck größer', ring5.length === 6 && e5.length === 5 && (await page.zwischen()).length === 5 && etwa(flaeche5 - flaecheVorher, seite, 2), `${flaecheVorher} -> ${flaeche5} m² (Seite ${seite.toFixed(1)} m)`);
    pruefe('E1 … die neue Ecke liegt genau dort, wo losgelassen wurde; die anderen Ecken bleiben', Math.abs(e5[1].x - nach[0]) <= 2 && Math.abs(e5[1].y - nach[1]) <= 2 && JSON.stringify([ring5[0], ...ring5.slice(2)]) === JSON.stringify(vorher), JSON.stringify({ neu: [Math.round(e5[1].x), Math.round(e5[1].y)], losgelassen: nach.map(Math.round) }));
    await zurueck(page);
    pruefe('E2 „Rückgängig“: wieder 4 Ecken, die Fläche wie vorher', (await page.garten()).objekte[0].coords.length === 5 && (await page.ecken()).length === 4 && zahl((await page.pille()).text) === flaecheVorher);
    await vor(page);
    pruefe('E2 „Wiederholen“: Die neue Ecke ist wieder da', (await page.ecken()).length === 5 && JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(ring5));

    // ---- eine Ecke antippen ----
    let e = await page.ecken();
    await page.mouse.click(e[2].x, e[2].y); await page.waitForTimeout(250);
    let jetzt = await page.ecken();
    pruefe('E3 Eine Ecke angetippt (nicht gezogen): Sie ist markiert, „Ecke löschen“ erscheint, die Leiste sagt es', jetzt.filter((x) => x.gewaehlt).length === 1 && jetzt[2].gewaehlt && (await page.knopf('#ed-ecke-weg')).da && (await page.hinweis()) === HINWEIS_ECKE, `„${await page.hinweis()}“`);
    await page.mouse.click(e[2].x, e[2].y); await page.waitForTimeout(250);
    pruefe('E3 … ein zweiter Tipp hebt die Wahl wieder auf', (await page.ecken()).every((x) => !x.gewaehlt) && !(await page.knopf('#ed-ecke-weg')).da && (await page.hinweis()) === HINWEIS_FLAECHE_GRIFFE, `„${await page.hinweis()}“`);

    // ---- Ziehen ist kein Tippen ----
    await page.ziehe([e[3].x, e[3].y], [e[3].x + page.pxJeMeter, e[3].y]);
    const nachZiehen = (await page.ecken()).filter((x) => x.gewaehlt).length;
    e = await page.ecken();
    await page.mouse.click(e[3].x, e[3].y); await page.waitForTimeout(250);
    pruefe('E4 Eine Ecke gezogen: Das zählt nicht als Tipp (keine Ecke markiert) – ein Tipp gleich danach wählt sie aber', nachZiehen === 0 && (await page.ecken())[3].gewaehlt, `nach dem Ziehen ${nachZiehen} markiert`);
    await page.mouse.click(e[3].x, e[3].y); await page.waitForTimeout(250); // wieder abwählen

    // ---- die erste Ecke löschen ----
    const vorLoeschen = (await page.garten()).objekte[0].coords;
    e = await page.ecken();
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250);
    await page.tippe('#ed-ecke-weg'); await page.waitForTimeout(300);
    const nachLoeschen = (await page.garten()).objekte[0].coords;
    pruefe('E5 Die erste Ecke angetippt, „Ecke löschen“: Sie ist weg; die anderen bleiben, und die Fläche bleibt geschlossen (Anfang = Ende)', nachLoeschen.length === 5 && JSON.stringify(nachLoeschen) === JSON.stringify([...vorLoeschen.slice(1, 5), vorLoeschen[1]]) && (await page.ecken()).length === 4 && !(await page.knopf('#ed-ecke-weg')).da && (await page.hinweis()) === HINWEIS_FLAECHE_GRIFFE, `${vorLoeschen.length - 1} -> ${nachLoeschen.length - 1} Ecken`);
    await zurueck(page);
    pruefe('E5 „Rückgängig“ holt die Ecke zurück', JSON.stringify((await page.garten()).objekte[0].coords) === JSON.stringify(vorLoeschen));
    await vor(page);

    // ---- mit Entf ----
    e = await page.ecken();
    await page.mouse.click(e[1].x, e[1].y); await page.waitForTimeout(250);
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    pruefe('E6 Ecke angetippt und Entf gedrückt: Gelöscht wird die Ecke – nicht die ganze Fläche', (await page.garten()).objekte.length === 1 && (await page.garten()).objekte[0].coords.length === 4 && (await page.ecken()).length === 3, `${(await page.garten()).objekte.length} Objekt(e), ${(await page.ecken()).length} Ecken`);
    e = await page.ecken();
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250);
    const hinweisMin = await page.hinweis(); const knopfMin = (await page.knopf('#ed-ecke-weg')).da;
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    pruefe('E7 Beim Dreieck lässt sich keine Ecke mehr löschen: kein Knopf, die Leiste sagt warum – und Entf löscht dann auch nicht die ganze Fläche', !knopfMin && hinweisMin === HINWEIS_DREI_ECKEN && (await page.garten()).objekte.length === 1 && (await page.ecken()).length === 3, `„${hinweisMin}“`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('E8 Esc beendet die Bearbeitung (keine Griffe mehr)', (await page.griffe()).length === 0 && (await page.zwischen()).length === 0 && !(await page.dreh()) && (await page.hinweis()) === HINWEIS_NEUTRAL, `„${await page.hinweis()}“`);
  });

  // =======================================================================
  // Teil 6: Über Kreuz gezeichnet (Desktop)
  // =======================================================================
  await teil(6, 'Über Kreuz gezeichnet (Desktop)', {}, async (page) => {
    // Ein Garten von früher: eine Terrasse, deren Ecken über Kreuz verbunden
    // sind (eine Schleife aus zwei Dreiecken à 10 m²), und ein Rest-Rasen.
    const schleife = [[10, 24], [20, 24], [10, 20], [20, 20], [10, 24]].map(lngLat);
    const ganz = [[0, 0], [BREITE, 0], [BREITE, TIEFE], [0, TIEFE], [0, 0]].map(lngLat);
    await oeffneGarten(page, [garten([{ id: 't-kreuz', typ: 'terrasse', art: 'flaeche', coords: schleife }, { id: 'r-rest', typ: 'rasen', art: 'flaeche', rest: true, multi: [[ganz]] }])]);
    const w0 = await page.werte(); const b0 = await page.bilanz();
    pruefe('F1 Ein Garten von früher mit einer über Kreuz gezeichneten Terrasse (zwei Schleifen à 10 m²): Etikett 20 m², der Rest-Rasen spart beide Schleifen aus (1.180 m²), die Bilanz nennt dieselben Zahlen', w0.some((w) => w.text === '20 m²') && w0.some((w) => w.text === '1.180 m²') && b0.qm.befestigt === 20 && b0.qm.gruen === 1180 && !(b0.qm.offen > 0), `${texte(w0)} | ${JSON.stringify(b0.qm)}`);

    // ---- ein Beet, dessen Ecken über Kreuz angetippt werden ----
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-frei');
    for (const [x, y] of [[24, 14], [34, 14], [24, 7], [34, 7]]) { await page.tippeMeter(x, y); await page.waitForTimeout(150); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const beet = (await page.garten()).objekte.find((o) => o.typ === 'beet');
    const beetQm = zahl((await page.pille()).text);
    pruefe('F2 Ein Beet mit über Kreuz angetippten Ecken gezeichnet: Die Ecken werden der Reihe nach verbunden (rund 70 m² statt zweier Dreiecke) – die Leiste sagt es', !!beet && !kreuztSich(beet.coords.map(meter)) && etwa(beetQm, 70, 3) && (await page.hinweis()) === HINWEIS_ENTWIRRT, `${(await page.pille()).text} · „${await page.hinweis()}“`);
    const rasen = Math.max(...(await page.werte()).map((w) => zahl(w.text)).filter(Number.isFinite));
    pruefe('F2 … der Rest-Rasen spart das ganze Beet aus; „Grün“ bleibt 1.180 m²', etwa(rasen + beetQm, 1180, 1) && (await page.bilanz()).qm.gruen === 1180, `Rasen ${rasen} m² + Beet ${beetQm} m²`);
    await fertig(page);

    // ---- der Reihe nach angetippt: kein Hinweis ----
    await page.tippe('.chip[data-typ="beet"]'); await page.tippe('#ed-form-frei');
    for (const [x, y] of [[24, 18], [34, 18], [29, 26]]) { await page.tippeMeter(x, y); await page.waitForTimeout(150); }
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    pruefe('F3 Der Reihe nach angetippt (ein Dreieck, 40 m²): Die Fläche bleibt, wie gezeichnet – ohne Hinweis', etwa(zahl((await page.pille()).text), 40, 2) && (await page.hinweis()) === HINWEIS_FLAECHE_GRIFFE, `${(await page.pille()).text} · „${await page.hinweis()}“`);
  });

  // =======================================================================
  // Teil 7: Typ und Name (Desktop)
  // =======================================================================
  await teil(7, 'Typ und Name (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'terrasse', [8, 10], [18, 17]);
    const ei = await page.eigenschaften();
    pruefe('N1 Beim Bearbeiten steht in der Leiste die Zeile „Typ / Name“: zur Wahl alle Flächen-Typen (keine Bäume, Zäune oder Hecken), gewählt „Terrasse“, der Name leer mit Beispiel', ei.da && ei.typDa && ei.typ === 'terrasse' && JSON.stringify(ei.optionen) === JSON.stringify(FLAECHEN_TYPEN) && ei.name === '' && ei.platzhalter === 'Name, z. B. Kräuterbeet', JSON.stringify(ei));
    const flaeche = zahl((await page.pille()).text);
    const b0 = await page.bilanz();
    await page.selectOption('#ed-typ', 'beet'); await page.waitForTimeout(300);
    const b1 = await page.bilanz();
    pruefe('N2 Typ auf „Beet“ umgestellt: gilt sofort (gespeichert) – in der Bilanz wandert die Fläche von „Befestigt“ zu „Grün“', (await page.garten()).objekte[0].typ === 'beet' && etwa(b0.qm.befestigt, flaeche, 1) && !(b1.qm.befestigt > 0) && etwa(b1.qm.gruen, flaeche, 1), `${JSON.stringify(b0.qm)} -> ${JSON.stringify(b1.qm)}`);
    await zurueck(page);
    pruefe('N2 „Rückgängig“ macht wieder eine Terrasse daraus – auch in der Zeile', (await page.garten()).objekte[0].typ === 'terrasse' && (await page.eigenschaften()).typ === 'terrasse' && etwa((await page.bilanz()).qm.befestigt, flaeche, 1));

    // ---- einen Namen geben ----
    await page.click('#ed-name'); await page.keyboard.type('Sitzplatz', { delay: 20 });
    const beimTippen = { pille: (await page.pille()).text, gespeichert: (await page.garten()).objekte[0].name };
    pruefe('N3 Namen „Sitzplatz“ eingetippt: Er steht schon beim Tippen auf dem Etikett (gespeichert wird beim Verlassen des Felds)', beimTippen.pille === `Sitzplatz · ${flaeche} m²` && beimTippen.gespeichert === undefined, JSON.stringify(beimTippen));
    // Die Rücktaste im Feld löscht Buchstaben – nicht die Fläche.
    await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace'); await page.keyboard.press('Delete');
    const nachRuecktaste = { objekte: (await page.garten()).objekte.length, name: (await page.eigenschaften()).name };
    await page.keyboard.type('tz'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    pruefe('N3 Rücktaste und Entf wirken im Feld auf den Text, nicht auf die Fläche; Enter speichert und verlässt das Feld', nachRuecktaste.objekte === 1 && nachRuecktaste.name === 'Sitzpla' && (await page.garten()).objekte[0].name === 'Sitzplatz' && !(await page.evaluate(() => document.activeElement && document.activeElement.id === 'ed-name')), JSON.stringify(nachRuecktaste));
    await zurueck(page);
    pruefe('N4 „Rückgängig“ nimmt den Namen zurück: Etikett wieder nur mit der Fläche, das Feld leer', (await page.garten()).objekte[0].name === undefined && (await page.pille()).text === `${flaeche} m²` && (await page.eigenschaften()).name === '', (await page.pille()).text);
    await vor(page);
    pruefe('N4 „Wiederholen“ bringt ihn zurück', (await page.garten()).objekte[0].name === 'Sitzplatz' && (await page.pille()).text === `Sitzplatz · ${flaeche} m²` && (await page.eigenschaften()).name === 'Sitzplatz');

    // ---- höchstens 40 Zeichen ----
    const langerName = 'Sehr langer Name für die Terrasse hinter dem Haus am Hang';
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type(langerName, { delay: 5 }); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    const lang = (await page.garten()).objekte[0].name;
    pruefe('N5 Ein Name hat höchstens 40 Zeichen – mehr nimmt das Feld nicht an', lang === langerName.slice(0, 40), `„${lang}“`);

    // ---- ein Name, bei dem das Feld nicht verlassen wird ----
    // Am Handy bleibt das Feld manchmal aktiv, wenn man woanders hintippt.
    // Nachgestellt: Knöpfe auslösen, ohne dass das Feld verlassen wird.
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type('Grillplatz', { delay: 10 });
    await page.evaluate(() => document.getElementById('ed-zurueck').click()); await page.waitForTimeout(300);
    pruefe('N6 Neuen Namen getippt und – ohne das Feld zu verlassen – „Rückgängig“: Zurückgenommen wird genau dieser Name, der vorige steht wieder da', (await page.garten()).objekte[0].name === lang && (await page.pille()).text === `${lang} · ${flaeche} m²` && (await page.eigenschaften()).name === lang, `„${(await page.garten()).objekte[0].name}“`);
    await page.evaluate(() => document.getElementById('ed-vor').click()); await page.waitForTimeout(300);
    pruefe('N6 … „Wiederholen“ bringt „Grillplatz“ zurück', (await page.garten()).objekte[0].name === 'Grillplatz');

    // ---- ein Baum: nur der Name ----
    await fertig(page);
    await page.tippe('.chip[data-typ="baum"]'); await page.tippeMeter(30, 22); await page.waitForTimeout(300);
    const beimSetzen = (await page.eigenschaften()).da;
    await fertig(page);
    await page.tippeMeter(30, 22); await page.waitForTimeout(300); // den Baum auswählen
    const eb = await page.eigenschaften();
    await page.click('#ed-name'); await page.keyboard.type('Apfelbaum'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    pruefe('N7 Ein Baum hat nur einen Typ: Zur Wahl steht nur der Name („z. B. Apfelbaum“) – auf dem Etikett steht er vor dem Durchmesser (beim Setzen ist die Zeile nicht da)', !beimSetzen && eb.da && !eb.typDa && eb.platzhalter === 'Name, z. B. Apfelbaum' && (await page.pille()).text === 'Apfelbaum · ⌀ 6 m' && (await page.garten()).objekte.find((o) => o.typ === 'baum').name === 'Apfelbaum', JSON.stringify(eb));

    // ---- der Rest-Rasen behält seinen Namen ----
    await fertig(page);
    await page.tippe('.chip[data-typ="rasen"]'); await page.tippe('#ed-rest'); await page.waitForTimeout(400);
    const er = await page.eigenschaften();
    await page.click('#ed-name'); await page.keyboard.type('Spielwiese'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    const rasenVor = (await page.werte()).map((w) => w.text).find((t) => t.startsWith('Spielwiese · '));
    await fertig(page);
    await zeichneRechteck(page, 'beet', [24, 20], [30, 25]);
    const beetQm = zahl((await page.pille()).text);
    await fertig(page);
    const rasenNach = (await page.werte()).map((w) => w.text).find((t) => t.startsWith('Spielwiese · '));
    pruefe('N8 Auch der Rest-Rasen lässt sich benennen (ohne Typ-Wahl) – und behält den Namen, wenn er sich an ein neues Beet anpasst', er.da && !er.typDa && !!rasenVor && !!rasenNach && etwa(zahl(rasenVor.split('·')[1]) - zahl(rasenNach.split('·')[1]), beetQm, 1), `${rasenVor} -> ${rasenNach} (Beet ${beetQm} m²)`);

    // ---- Editor schließen, ohne das Feld zu verlassen ----
    await page.tippeMeter(13, 13.5); await page.waitForTimeout(300); // die Terrasse
    await page.click('#ed-name'); await page.keyboard.press('Control+a'); await page.keyboard.type('Terrasse Süd', { delay: 10 });
    await page.evaluate(() => document.getElementById('ed-close').click()); await page.waitForTimeout(500);
    pruefe('N9 Neuen Namen getippt und – ohne das Feld zu verlassen – den Editor geschlossen: Der Name ist gespeichert', (await page.garten()).objekte.find((o) => o.typ === 'terrasse').name === 'Terrasse Süd' && (await page.werte()).some((w) => w.text === `Terrasse Süd · ${flaeche} m²`), texte(await page.werte()));
    await page.screenshot({ path: 'z7-namen.png' });
  });

  // =======================================================================
  // Teil 8: Zaun und Hecke (Desktop)
  // =======================================================================
  await teil(8, 'Zaun und Hecke (Desktop)', {}, async (page) => {
    await oeffneGarten(page);
    // Zuerst ein Rest-Rasen über das ganze Grundstück: Linien haben keine
    // Fläche – er bleibt, wie er ist.
    await page.tippe('.chip[data-typ="rasen"]'); await page.tippe('#ed-rest'); await page.waitForTimeout(400); await fertig(page);

    await page.tippe('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    const h0 = await page.hinweis();
    await page.tippeMeter(4, 6); await page.waitForTimeout(150);
    const h1 = { hinweis: await page.hinweis(), fertig: (await page.knopf('#ed-finish')).da };
    await page.tippeMeter(36, 6); await page.waitForTimeout(150);
    const h2 = { fertig: (await page.knopf('#ed-finish')).da, text: await page.text('#ed-finish') };
    await page.tippeMeter(36, 24); await page.waitForTimeout(150);
    pruefe('L1 „Zaun“ gewählt: Die Leiste sagt, dass die Punkte nacheinander anzutippen sind; „Linie fertig“ erscheint ab dem zweiten Punkt', h0 === '„Zaun“: Punkte der Linie nacheinander antippen.' && h1.hinweis === '1 Punkt(e) – weiter tippen oder „Linie fertig“.' && !h1.fertig && h2.fertig && h2.text === 'Linie fertig', JSON.stringify({ h0, h1, h2 }));
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    const zaun = (await page.garten()).objekte.find((o) => o.typ === 'zaun');
    const pille = await page.pille(); const seiten = (await page.seiten()).map((s) => s.text);
    pruefe('L1 „Linie fertig“: Der Zaun ist gespeichert (eine offene Linie aus 3 Punkten); sein Etikett nennt Typ und Länge (32 m + 18 m = 50 m), an den Abschnitten stehen ihre Längen', !!zaun && zaun.art === 'linie' && zaun.coords.length === 3 && !!pille && pille.text === 'Zaun · 50 m' && seiten.includes('32 m') && seiten.includes('18 m'), `${pille && pille.text} | ${seiten.join(', ')}`);
    pruefe('L1 … zum Bearbeiten: 3 Punkte, 2 Punkte für neue Ecken, kein Dreh-Griff (eine Linie dreht man an ihren Punkten) – die Leiste sagt es', (await page.ecken()).length === 3 && (await page.zwischen()).length === 2 && !(await page.dreh()) && (await page.hinweis()) === HINWEIS_LINIE_GRIFFE, `„${await page.hinweis()}“`);
    const b = await page.bilanz();
    pruefe('L1 Die Flächenbilanz nennt den Zaun mit seiner Länge – an den Flächen ändert er nichts (der Rest-Rasen bleibt 1.200 m²)', b.zusatz === 'Zaun 50 m' && b.qm.gruen === 1200 && (await page.werte()).some((w) => w.text === '1.200 m²'), `${b.zusatz} | ${JSON.stringify(b.qm)}`);
    const [lx, ly] = page.px(29, 6); // die Mitte des Zauns (25 m vom Anfang)
    const lab32 = (await page.seiten()).find((s) => s.text === '32 m');
    pruefe('L2 Das Etikett zum Verschieben steht neben der Mitte des Zauns, auf der Innenseite (über ihm); die Länge des Abschnitts steht auf der anderen Seite – nichts liegt auf der Linie', !!pille && Math.abs(pille.x - lx) <= 4 && pille.u < ly - 8 && !!lab32 && lab32.y > ly + 8, JSON.stringify({ pille, linie: [lx, ly].map(Math.round), lab32 }));

    // ---- antippen ----
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    const [tx, ty] = page.px(12, 6);
    await page.mouse.click(tx, ty + 6); await page.waitForTimeout(300);
    const knapp = await page.pille();
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    await page.mouse.click(tx, ty + 30); await page.waitForTimeout(300);
    const weiter = { pille: await page.pille(), hinweis: await page.hinweis() };
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('L3 Ein Tipp knapp neben den Zaun (6 Bildpunkte) wählt ihn – obwohl darunter der Rasen liegt', !!knapp && knapp.text === 'Zaun · 50 m', JSON.stringify(knapp));
    pruefe('L3 … ein Tipp ein Stück weiter weg (30 Bildpunkte) wählt den Rasen', !weiter.pille && weiter.hinweis.startsWith('Dieser Rasen füllt'), JSON.stringify(weiter));

    // ---- Entf und Strg + Z ----
    await page.mouse.click(tx, ty + 6); await page.waitForTimeout(300);
    await page.keyboard.press('Delete'); await page.waitForTimeout(300);
    const nachEntf = { zaun: (await page.garten()).objekte.some((o) => o.typ === 'zaun'), zusatz: (await page.bilanz()).zusatz };
    await page.keyboard.press('Control+z'); await page.waitForTimeout(300);
    pruefe('L4 Entf löscht den ausgewählten Zaun (auch aus der Bilanz), Strg + Z holt ihn zurück', !nachEntf.zaun && nachEntf.zusatz === '' && (await page.garten()).objekte.some((o) => o.typ === 'zaun') && (await page.bilanz()).zusatz === 'Zaun 50 m', JSON.stringify(nachEntf));

    // ---- eine Hecke aus zwei Punkten ----
    await page.tippe('.chip[data-typ="hecke"]'); await page.waitForTimeout(150);
    await page.tippeMeter(4, 27); await page.waitForTimeout(150); await page.tippeMeter(36, 27); await page.waitForTimeout(150);
    await page.tippe('#ed-finish'); await page.waitForTimeout(400);
    pruefe('L5 Eine Hecke aus zwei Punkten: „Hecke · 32 m“, 2 Punkte, 1 Punkt für eine neue Ecke, keine Abschnittslängen (nur ein Abschnitt); in der Bilanz erst die Hecke, dann der Zaun', (await page.pille()).text === 'Hecke · 32 m' && (await page.ecken()).length === 2 && (await page.zwischen()).length === 1 && (await page.seiten()).length === 4 && (await page.bilanz()).zusatz === 'Hecke 32 m · Zaun 50 m', `${(await page.pille()).text} | ${(await page.bilanz()).zusatz}`);
    let e = await page.ecken();
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250);
    pruefe('L6 Eine Linie aus zwei Punkten verliert keinen mehr: kein „Ecke löschen“, die Leiste sagt warum', !(await page.knopf('#ed-ecke-weg')).da && (await page.hinweis()) === HINWEIS_ZWEI_PUNKTE, `„${await page.hinweis()}“`);
    await page.mouse.click(e[0].x, e[0].y); await page.waitForTimeout(250); // wieder abwählen
    const zw = (await page.zwischen())[0];
    await page.ziehe([zw.x, zw.y], [zw.x, zw.y + 3 * page.pxJeMeter]); // 3 m nach Süden
    const laenge = kommazahl((await page.pille()).text);
    pruefe('L7 Den Punkt in der Mitte der Hecke 3 m nach Süden gezogen: eine neue Ecke – die Hecke ist jetzt 32,6 m lang (2 × √(16² + 3²))', (await page.ecken()).length === 3 && (await page.garten()).objekte.find((o) => o.typ === 'hecke').coords.length === 3 && etwa(laenge, 32.56, 0.15), (await page.pille()).text);
    const el = await page.eigenschaften();
    await page.selectOption('#ed-typ', 'zaun'); await page.waitForTimeout(300);
    const zusatz = (await page.bilanz()).zusatz;
    pruefe('L8 Bei einer Linie stehen nur Hecke und Zaun zur Wahl; umgestellt auf „Zaun“: Etikett und Bilanz ziehen mit', JSON.stringify(el.optionen) === '["hecke","zaun"]' && el.platzhalter === 'Name, z. B. Thujahecke' && (await page.pille()).text.startsWith('Zaun · ') && kommazahl((await page.pille()).text) === laenge && /^Zaun [\d,]+ m$/.test(zusatz) && etwa(kommazahl(zusatz), 50 + laenge, 0.11), `${JSON.stringify(el.optionen)} | ${(await page.pille()).text} | ${zusatz}`);

    // ---- Esc beim Zeichnen ----
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.tippe('.chip[data-typ="zaun"]'); await page.tippeMeter(10, 15); await page.waitForTimeout(150);
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    pruefe('L9 Esc mitten beim Zeichnen einer Linie: Das Werkzeug ist beendet, nichts Halbes bleibt zurück', (await page.chip()) === null && (await page.garten()).objekte.length === 3 && (await page.hinweis()) === HINWEIS_NEUTRAL, `${(await page.garten()).objekte.length} Objekte · „${await page.hinweis()}“`);
    await page.screenshot({ path: 'z8-zaun-hecke.png' });

    // ---- neu laden ----
    await page.reload(); await page.waitForTimeout(1200);
    await page.tippe('.garten__oeffnen:has-text("Probegarten")'); await page.warteAufEditor();
    const nachLaden = await page.werte();
    pruefe('L10 Neu geladen: Beide Zäune sind noch da – mit ihren Längen', nachLaden.some((w) => w.text === 'Zaun · 50 m') && nachLaden.filter((w) => w.text.startsWith('Zaun · ')).length === 2, texte(nachLaden));
  });

  // =======================================================================
  // Teil 9: Zeichnen am Handy (hochkant)
  // =======================================================================
  await teil(9, 'Zeichnen am Handy', { ...devices['iPhone 13'] }, async (page) => {
    await oeffneGarten(page);
    await zeichneRechteck(page, 'terrasse', [5, 15], [15, 22]);
    const leiste = await page.rahmen('#ed-toolbar'); const zeile = await page.rahmen('#ed-eigenschaften'); const typ = await page.rahmen('#ed-typ'); const name = await page.rahmen('#ed-name');
    const bild = page.viewportSize();
    const schrift = await page.evaluate(() => [getComputedStyle(document.getElementById('ed-typ')).fontSize, getComputedStyle(document.getElementById('ed-name')).fontSize]);
    pruefe('H1 Handy: Die Zeile „Typ / Name“ passt in die Werkzeugleiste – beide Felder nebeneinander, ganz im Bild, 40 px hoch, Schrift 16 px (sonst zoomt das iPhone beim Antippen hinein)', !!zeile && !!typ && !!name && zeile.o >= leiste.o && zeile.u <= leiste.u && typ.l >= 0 && name.r <= bild.width && typ.r <= name.l && typ.h >= 40 && name.h >= 40 && schrift.every((s) => s === '16px'), JSON.stringify({ leiste, zeile, typ, name, schrift }));
    const pille = await page.pille();
    pruefe('H2 Handy: Das Etikett der neuen Terrasse (zugleich ihr Griff) ist zu sehen – nicht unter der Leiste, den runden Knöpfen oder der Flächenbilanz', !!pille && pille.u < leiste.o && pille.l >= 0 && pille.r <= bild.width && !ueberlappt(pille, await page.rahmen('#ed-zurueck')) && !ueberlappt(pille, await page.rahmen('#ed-vor')) && !ueberlappt(pille, await page.rahmen('#bilanz')), JSON.stringify(pille));
    await page.tap('#ed-name'); await page.keyboard.type('Sitzplatz', { delay: 20 }); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    pruefe('H3 Handy: Namen eingetippt und mit der Eingabetaste bestätigt – gespeichert, das Etikett nennt ihn', (await page.garten()).objekte[0].name === 'Sitzplatz' && (await page.pille()).text.startsWith('Sitzplatz · '), (await page.pille()).text);
    // Die kleinen Punkte lassen sich auch knapp daneben greifen.
    const [a, b] = await page.ecken(); const zw = (await page.zwischen())[0];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const getroffen = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return !!el && !!el.closest('.ed-zwischen'); }, [zw.x + ((b.x - a.x) / d) * 14, zw.y + ((b.y - a.y) / d) * 14]);
    pruefe('H4 Handy: Den kleinen Punkt für eine neue Ecke trifft auch ein Finger knapp daneben (14 px neben seiner Mitte)', getroffen);
    await fertig(page);

    await page.tap('.chip[data-typ="baum"]'); await page.waitForTimeout(150);
    await page.tippeMeter(25, 20); await page.waitForTimeout(300); await page.tippeMeter(34, 20); await page.waitForTimeout(300);
    pruefe('H5 Handy: „Baum“ und zwei Tipps – zwei Bäume, das Werkzeug bleibt gewählt', (await page.garten()).objekte.filter((o) => o.typ === 'baum').length === 2 && (await page.chip()) === 'baum', `${(await page.garten()).objekte.filter((o) => o.typ === 'baum').length} Bäume`);
    await fertig(page);

    await page.tap('.chip[data-typ="zaun"]'); await page.waitForTimeout(150);
    await page.tippeMeter(4, 27); await page.waitForTimeout(200); await page.tippeMeter(36, 27); await page.waitForTimeout(200);
    await page.tap('#ed-finish'); await page.waitForTimeout(400);
    const zaun = await page.pille();
    pruefe('H6 Handy: Zaun mit zwei Tipps und „Linie fertig“ – „Zaun · 32 m“, das Etikett ganz im Bild', !!zaun && zaun.text === 'Zaun · 32 m' && zaun.l >= 0 && zaun.r <= bild.width && zaun.o > (await page.rahmen('#bilanz')).u, JSON.stringify(zaun));
    await page.screenshot({ path: 'z9-handy-zeichnen.png' });
  });

  // =======================================================================
  // Teil 10: Handy drehen
  // =======================================================================
  await teil(10, 'Handy drehen', { ...devices['iPhone 13 landscape'] }, async (page) => {
    await oeffneGarten(page);
    // Hochkant drehen: Das Grundstück wird neu eingepasst.
    await page.setViewportSize({ width: 390, height: 664 }); await page.waitForTimeout(1200);
    const s1 = await page.seiten(); const leiste = await page.rahmen('#ed-toolbar'); const karte = await page.rahmen('#bilanz');
    pruefe('D1 Im Querformat geöffnet, dann das Handy hochkant gedreht: Das Grundstück wird neu eingepasst – ganz im Bild, zwischen Flächenbilanz und Werkzeugleiste', s1.length === 4 && s1.every((s) => s.x > 0 && s.x < 390 && s.y > karte.u && s.y < leiste.o), JSON.stringify({ seiten: s1.map((s) => [Math.round(s.x), Math.round(s.y)]), karte, leiste }));
    await page.screenshot({ path: 'z10-handy-gedreht.png' });

    // Die Karte selbst verschieben, dann wieder quer drehen: Sie bleibt, wie
    // man sie hingeschoben hat.
    const m0 = mitteVon(await page.seiten());
    await page.mouse.move(195, 300); await page.mouse.down();
    await page.mouse.move(205, 300, { steps: 2 }); await page.mouse.move(275, 300, { steps: 8 });
    await page.waitForTimeout(300); // kurz halten: sonst gleitet die Karte nach dem Loslassen weiter
    await page.mouse.up(); await page.waitForTimeout(700);
    const m1 = mitteVon(await page.seiten());
    await page.setViewportSize({ width: 750, height: 342 }); await page.waitForTimeout(1200);
    const m2 = mitteVon(await page.seiten());
    pruefe('D2 Hat man die Karte selbst verschoben, bleibt sie beim Drehen so – das Grundstück wird nicht zurückgeholt', etwa(m1.x - m0.x, 80, 6) && etwa(m2.x - 375, m1.x - 195, 4) && etwa(m2.y - 171, m1.y - 332, 4), JSON.stringify({ m0, m1, m2 }));
  });

  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('SKRIPTFEHLER', e); process.exit(1); });
