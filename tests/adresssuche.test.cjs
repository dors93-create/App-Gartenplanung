// =========================================================================
// Browser-Test „Adresssuche“: das Suchfeld und die Regeln des Dienstes
// -------------------------------------------------------------------------
// Grünriss fragt den Adressdienst (Nominatim) nur, wenn jemand sucht – mit
// Enter oder dem Knopf „Suchen“, nie schon beim Tippen –, höchstens einmal
// pro Sekunde und nach derselben Adresse nur einmal (warum, steht in
// docs/karte-und-grundstueck.md). Geprüft wird das am Rechner und am Handy:
// iPhone 13 hochkant (390 × 664) und quer (844 × 342), dazu das kleinste
// Handy (320 × 568).
//
//   Teile 1 bis 4   Tippen, der Knopf „Suchen“, Treffer – je eine Größe
//   Teile 5 bis 8   Doppeltipp, Enter, Weitertippen, Abstand, Merken – ebenso
//   Teile 9 und 10  Zusammenspiel mit „Meine Gärten“ und dem offenen Editor
//   Teil 11         wie viele Antworten sich die Seite merkt
//   Teile 12 und 13 schon getippt, bevor die App geladen ist
//
// Den Rest prüft „feinheiten“: die Nachfrage mit dem Bundesland, die
// Zeitgrenze, was bei einer hängenden Suche geschieht.
//
// Kein Netz: Den Adressdienst stellt der Test nach (antwortAuf), das Luftbild
// ist gesperrt, und jede andere fremde Adresse gilt als Fehler. Was nur am
// Gerät zu sehen ist – dass die Bildschirmtastatur zugeht und ihre Taste
// „Suchen“ heißt –, prüft er an seiner Stelle: Das Feld verliert den Fokus.
//
// Aufruf: node tests/adresssuche.test.cjs http://127.0.0.1:5173/   (siehe browser.cjs)
// Nur einzelne Teile: … http://127.0.0.1:5173/ 2,5
// =========================================================================
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
// Zwei schnelle Tipps oder Klicks mit vorgegebenen Zeitpunkten
const { doppeltipp, doppelklick } = require('./tippen.cjs');
const { neueSchranke } = require('./geduld.cjs');
const { sucheAdresse, sucheFertig } = require('./adresse.cjs');
// Das erfundene Grundstück der Nachbauten (für einen Garten in „Meine Gärten“)
const { GRUNDSTUECK_RING } = require('./hoehen-nachbau.cjs');
// Bildschirmfotos landen in tests/ausgabe/ (nicht im Git).
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });
process.chdir(AUSGABE);

const URL_APP = process.argv[2] || 'http://127.0.0.1:5173/';
const NUR = (process.argv[3] || '').split(',').map(Number).filter(Boolean);

// Die vier Größen. finger: Hier wird getippt, sonst geklickt.
const DESKTOP = { name: 'Desktop', optionen: { viewport: { width: 1280, height: 800 } } };
const HANDY = { name: 'iPhone 13', finger: true, optionen: devices['iPhone 13'] };
const QUER = { name: 'iPhone 13 quer', finger: true, optionen: { ...devices['iPhone 13'], viewport: { width: 844, height: 342 } } };
const KLEIN = { name: 'kleinstes Handy', finger: true, optionen: { ...devices['iPhone 13'], viewport: { width: 320, height: 568 } } };
const GROESSEN = [DESKTOP, HANDY, QUER, KLEIN];

// Die Texte der App (src/main.js, oben).
const START_HINWEIS = 'Gib deine Adresse ein, um zu starten.';
const SUCH_HINWEIS = 'Mit Hausnummer und Ort, dann „Suchen“.';
const NICHTS_GEFUNDEN = 'Keine Adresse in NRW gefunden. Bitte Eingabe prüfen – Grünriss gibt es bisher nur für Nordrhein-Westfalen.';
const NICHT_ERREICHBAR = 'Die Adresssuche ist gerade nicht erreichbar.';

// -------------------------------------------------------------------------
// Der nachgestellte Adressdienst
// -------------------------------------------------------------------------
const NRW = { state: 'Nordrhein-Westfalen', 'ISO3166-2-lvl4': 'DE-NW' };
const NACHBARLAND = { state: 'Niedersachsen', 'ISO3166-2-lvl4': 'DE-NI' };
const treffer = (nummer, strasse, ort, land = NRW) => ({ lat: '51.8487816', lon: '8.2891470', name: '', display_name: `${nummer}, ${strasse}, ${ort}, Musterstadt, Kreis Musterland, ${land.state}, 40000, Deutschland`, address: { house_number: nummer, road: strasse, ...land } });
// Was er antwortet, hängt von der Straße ab:
//   Beispielweg 12   drei Treffer: Beispielweg 12, 12 a und 12 b
//   Langeweg 12      fünf – mehr liefert er nie
//   Nebenan 12       nur einer jenseits der Landesgrenze: Dann fragt die App
//                    einmal nach, mit „Nordrhein-Westfalen“ dahinter
//   Nirgends 12      nichts
//   Kaputt 12        eine Fehlermeldung (Status 500)
//   Stotterweg 12    beim ersten Mal ist ein Treffer nicht zu lesen (ihm fehlt
//                    die Bezeichnung), danach alles wie beim Beispielweg
function antwortAuf(frage, zumErstenMal) {
  const [, strasse, nummer] = /^\s*([^\d]+?)\s*(\d+)/.exec(frage) || [null, 'Beispielweg', '1'];
  if (/kaputt/i.test(strasse)) return null;
  if (/stotterweg/i.test(strasse) && zumErstenMal) return [treffer(nummer, 'Stotterweg', 'Musterdorf'), { lat: '51.8487816', lon: '8.2891470', address: NRW }];
  if (/nirgends/i.test(strasse)) return [];
  if (/nebenan/i.test(strasse) && !/Nordrhein-Westfalen/.test(frage)) return [treffer(nummer, 'Nebenan', 'Grenzdorf', NACHBARLAND)];
  const zusaetze = /langeweg/i.test(strasse) ? ['', ' a', ' b', ' c', ' d'] : ['', ' a', ' b'];
  return zusaetze.map((z, i) => treffer(nummer + z, /langeweg/i.test(strasse) ? 'Langeweg' : /nebenan/i.test(strasse) ? 'Nebenan' : 'Beispielweg', ['Musterdorf', 'Nebendorf', 'Hinterdorf', 'Oberdorf', 'Unterdorf'][i]));
}

// -------------------------------------------------------------------------
// Prüfen und eine frische Seite
// -------------------------------------------------------------------------
const ergebnisse = [];
const pruefe = (name, ok, detail = '') => { ergebnisse.push({ name, ok }); console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (detail ? '  -> ' + detail : '')); };
// Zum Testaufbau gehört: Das Luftbild ist gesperrt (die Karte meldet jede
// Kachel als nicht ladbar).
const harmlos = (t) => /Failed to load resource|net::ERR_/.test(t) || (/Failed to fetch/.test(t) && /maplibre/.test(t));

async function neueSeite(browser, groesse) {
  const ctx = await browser.newContext({ locale: 'de-DE', ...groesse.optionen });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  page.fehler = [];
  page.erlaubt = []; // Meldungen in der Konsole, die ein Teil mit Absicht auslöst
  page.on('pageerror', (e) => page.fehler.push('Seitenfehler: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !harmlos(m.text()) && !page.erlaubt.some((muster) => muster.test(m.text()))) page.fehler.push('Konsole: ' + m.text().split('\n')[0].slice(0, 200)); });
  page.on('dialog', async (d) => { page.fehler.push(`Unerwartetes Browser-Fenster (${d.type()}): ${d.message()}`); try { await d.dismiss(); } catch (e) { /* Seite schon zu */ } });

  // Der Adressdienst: jede Anfrage mit ihrem Text und ob die Seite sie
  // abgebrochen hat. Ist die Schranke zu, wartet die Antwort (geduld.cjs).
  page.fragen = [];
  page.schranke = neueSchranke();
  const hier = new URL(URL_APP).origin;
  await page.route((u) => u.origin !== hier && u.protocol.startsWith('http'), async (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'nominatim.openstreetmap.org') {
      if (u.hostname !== 'www.wms.nrw.de') page.fehler.push('Fremde Anfrage: ' + u.hostname);
      return r.abort().catch(() => {});
    }
    const q = u.searchParams.get('q'), zumErstenMal = !page.fragen.some((f) => f.q === q);
    page.fragen.push({ q, anfrage: r.request(), abgebrochen: false });
    await page.schranke.offen();
    const antwort = antwortAuf(q, zumErstenMal);
    return r.fulfill(antwort ? { contentType: 'application/json', body: JSON.stringify(antwort) } : { status: 500, body: 'kaputt' }).catch(() => {});
  });
  // Wann jede Anfrage an den Dienst hinausgeht (von) und wann sie zu Ende ist
  // (bis: die Antwort ist da oder die Seite hat sie abgebrochen), nach der Uhr
  // der Seite. (Der Browser nennt das nur für nicht abgebrochene Anfragen.)
  await page.addInitScript(() => {
    const echt = window.fetch.bind(window);
    window.anfragen = [];
    window.fetch = (adresse, ...mehr) => {
      const antwort = echt(adresse, ...mehr);
      if (String(adresse).includes('nominatim')) {
        const anfrage = { von: performance.now() };
        const zuEnde = () => { anfrage.bis = performance.now(); };
        antwort.then(zuEnde, zuEnde);
        window.anfragen.push(anfrage);
      }
      return antwort;
    };
  });
  // Der Abstand zwischen je zwei Anfragen: vom Ende der einen bis zum Beginn
  // der nächsten. Mit ab: nur die Anfragen ab dieser Nummer.
  page.abstaende = async (ab = 0) => { const alle = (await page.evaluate(() => window.anfragen)).slice(ab); return alle.slice(1).map((a, i) => Math.round(a.von - alle[i].bis)); };
  page.on('requestfailed', (anfrage) => { const f = page.fragen.find((x) => x.anfrage === anfrage); if (f) f.abgebrochen = true; });
  // Warten, bis nach den ersten n Anfragen noch eine hinausgegangen ist.
  page.frageRaus = async (n) => { for (let i = 0; i < 250 && page.fragen.length <= n; i++) await page.waitForTimeout(20); };

  page.tippe = (sel) => (groesse.finger ? page.tap(sel) : page.click(sel));
  // Zweimal schnell auf dieselbe Stelle: mit dem Finger oder der Maus
  page.doppelt = (sel) => (groesse.finger ? doppeltipp : doppelklick)(page, sel);

  // Die Suchleiste auf einen Blick: Was steht im Feld, was ist zu sehen?
  page.stand = () => page.evaluate(() => {
    const da = (sel) => { const e = document.querySelector(sel); return !!e && e.getClientRects().length > 0; };
    const feld = document.getElementById('search-input');
    return { feld: feld.value, fokus: document.activeElement === feld, knopf: da('#search-knopf'), spinner: da('#search-spinner'), treffer: da('#search-results') ? document.querySelectorAll('.results__item').length : 0, hinweis: da('#search-hint') ? document.getElementById('search-hint').textContent.trim() : '', bedienfeld: da('#gp-panel'), liste: da('#gaerten') };
  });
  // Die Treffer: Steht jeder ganz in der Liste (über der Quellenangabe) und im
  // Fenster? Und trifft ein Tipp auf seine Mitte wirklich ihn?
  page.treffer = () => page.evaluate(() => {
    const liste = document.getElementById('search-results').getBoundingClientRect();
    const unten = Math.min(document.querySelector('.results__quelle').getBoundingClientRect().top, window.innerHeight);
    return [...document.querySelectorAll('.results__item')].map((e) => {
      const r = e.getBoundingClientRect();
      const getroffen = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { ganz: r.top >= liste.top - 1 && r.bottom <= unten + 1, tippbar: !!getroffen && e.contains(getroffen) };
    });
  });
  // Warten, bis die Karte angekommen ist: Die Spitze der Stecknadel steht
  // dann genau in der Mitte des Fensters. Rückgabe: Ist sie es?
  page.angekommen = async () => {
    const bild = page.viewportSize();
    for (let i = 0; i < 120; i++) {
      const [x, y] = await page.evaluate(() => { const r = document.querySelector('.marker').getBoundingClientRect(); return [r.left + r.width / 2, r.bottom]; });
      if (Math.abs(x - bild.width / 2) < 1.5 && Math.abs(y - bild.height / 2) < 1.5) return true;
      await page.waitForTimeout(100);
    }
    return false;
  };
  return page;
}

(async () => {
  const browser = await chromium.launch();

  // Ein Teil des Tests: frische Seite, Ablauf, am Ende die Fehler der Seite.
  async function teil(nr, name, groesse, ablauf) {
    if (NUR.length && !NUR.includes(nr)) return;
    console.log(`\n--- Teil ${nr}: ${name} (${groesse.name}) ---`);
    const page = await neueSeite(browser, groesse);
    try {
      await ablauf(page, groesse);
    } catch (e) {
      pruefe(`Teil ${nr} läuft ohne Abbruch durch`, false, String(e && e.message ? e.message : e).split('\n')[0]);
      await page.screenshot({ path: `abbruch-adresssuche-teil-${nr}.png` }).catch(() => {});
    }
    await page.waitForTimeout(400).catch(() => {});
    pruefe(`Teil ${nr}: keine Fehler auf der Seite, kein unerwartetes Browser-Fenster, keine fremde Anfrage`, page.fehler.length === 0, page.fehler.join(' | '));
    await page.context().close();
  }
  // Die App öffnen. In Safari bekommt ein angetippter Knopf keinen Fokus –
  // anders als hier in Chromium. Ohne ihr Zutun behielte dort also das Feld
  // ihn, und die Tastatur bliebe offen: So ist es am Handy nachgestellt.
  const oeffneApp = async (page, finger = false) => {
    await page.goto(URL_APP); await page.evaluate(() => document.fonts.ready.then(() => {})); await page.waitForTimeout(900);
    if (finger) await page.evaluate(() => document.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }));
  };

  // =======================================================================
  // Teile 1 bis 4: Tippen, der Knopf „Suchen“, Treffer
  // =======================================================================
  const suchen = async (page, { finger }) => {
    const TEXT = 'Beispielweg 12, Musterstadt';
    // Wann der Knopf zu sehen ist – je Fall: soll und ist (AS6).
    const faelle = [];
    const fall = (name, soll, stand) => faelle.push({ name, soll, ist: stand.knopf });

    await oeffneApp(page, finger);
    const leer = await page.stand();
    fall('leeres Feld', false, leer);
    const platzhalter = await page.evaluate(() => {
      const feld = document.getElementById('search-input'), stil = getComputedStyle(feld), schrift = getComputedStyle(feld, '::placeholder');
      const stift = document.createElement('canvas').getContext('2d');
      stift.font = `${schrift.fontWeight} ${schrift.fontSize} ${schrift.fontFamily}`;
      return { text: Math.ceil(stift.measureText(feld.placeholder).width), platz: Math.floor(feld.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight)) };
    });
    pruefe('AS1 Leeres Feld: „Gib deine Adresse ein, um zu starten.“, kein Knopf „Suchen“, der Platzhalter ist ganz zu lesen', leer.hinweis === START_HINWEIS && !leer.knopf && platzhalter.text <= platzhalter.platz, JSON.stringify({ hinweis: leer.hinweis, knopf: leer.knopf, platzhalter }));

    // ---- Tippen, Zeichen für Zeichen – und dann drei Sekunden warten ----
    await page.tippe('#search-input');
    await page.keyboard.type(TEXT, { delay: 25 }); await page.waitForTimeout(3000);
    const getippt = await page.stand();
    const schild = await page.evaluate(() => { const h = document.getElementById('search-hint'), r = document.createRange(); r.selectNodeContents(h); return { zeilen: new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size, grund: getComputedStyle(h).backgroundColor }; });
    fall('Adresse getippt', true, getippt);
    pruefe('AS2 Tippen allein fragt den Dienst nie – auch nicht, wenn man danach 3 s wartet', page.fragen.length === 0 && getippt.feld === TEXT && getippt.treffer === 0 && !getippt.spinner, `${page.fragen.length} Anfragen`);
    pruefe('AS2 … darunter steht in einer Zeile „Mit Hausnummer und Ort, dann „Suchen“.“ – auf weißem Grund, zu lesen auch über einem dunklen Luftbild', getippt.hinweis === SUCH_HINWEIS && schild.zeilen === 1 && schild.grund === 'rgb(255, 255, 255)', `„${getippt.hinweis}“, ${schild.zeilen} Zeile(n), Grund ${schild.grund}`);

    // ---- Der Knopf: Lage, Größe, Aussehen ----
    const mass = await page.evaluate(() => {
      const knopf = document.getElementById('search-knopf'), feld = document.getElementById('search-input');
      const k = knopf.getBoundingClientRect(), f = feld.getBoundingClientRect(), leiste = document.querySelector('.search__box').getBoundingClientRect(), stil = getComputedStyle(knopf);
      // Die Tippfläche: So weit trifft man von der Mitte aus noch den Knopf –
      // und zwar in dem ganzen Rechteck, das sich daraus ergibt.
      const trifft = (x, y) => document.elementFromPoint(x, y) === knopf;
      const mx = k.left + k.width / 2, my = k.top + k.height / 2;
      const weit = (dx, dy) => { let n = 0; while (n < 200 && trifft(mx + dx * (n + 1), my + dy * (n + 1))) n++; return n; };
      const [l, r, o, u] = [weit(-1, 0), weit(1, 0), weit(0, -1), weit(0, 1)];
      const ecken = [[-l, -o], [r, -o], [-l, u], [r, u]].every(([x, y]) => trifft(mx + x, my + y));
      const stift = document.createElement('canvas').getContext('2d');
      const schrift = getComputedStyle(feld); stift.font = `${schrift.fontWeight} ${schrift.fontSize} ${schrift.fontFamily}`;
      return {
        tippflaeche: [l + r + 1, o + u + 1], ecken,
        imFeld: k.left >= leiste.left && k.right <= leiste.right && k.top >= leiste.top && k.bottom <= leiste.bottom,
        nebenDemText: f.right <= k.left, textPlatz: Math.floor(f.width), hausnummer: Math.ceil(stift.measureText('Beispielweg 12').width),
        schrift: stil.fontSize, farbe: stil.color, grund: stil.backgroundColor,
      };
    });
    pruefe('AS3 Der Knopf „Suchen“: eine kleine grüne Pille im Feld, ihre Tippfläche ist mindestens 44 × 44 groß', mass.tippflaeche.every((x) => x >= 44) && mass.ecken && mass.imFeld && ['13px', '14px'].includes(mass.schrift) && mass.farbe === 'rgb(255, 255, 255)' && mass.grund === 'rgb(22, 163, 74)', JSON.stringify(mass));
    pruefe('AS3 … er liegt neben dem Text, nicht darauf (auch am kleinsten Handy hat „Beispielweg 12“ daneben Platz)', mass.nebenDemText && mass.textPlatz >= mass.hausnummer, JSON.stringify({ text: mass.hausnummer, platz: mass.textPlatz }));

    // ---- Suchen mit dem Knopf (die Antwort kommt, wenn der Test es sagt) ----
    page.schranke.zu();
    await page.tippe('#search-knopf'); await page.frageRaus(0); await page.waitForTimeout(200);
    const laeuft = await page.stand();
    fall('die Suche läuft', false, laeuft);
    page.schranke.auf(); await page.waitForSelector('.results__item'); await page.waitForTimeout(150);
    const gefunden = await page.stand(); const liste = await page.treffer();
    fall('die Treffer stehen da', false, gefunden);
    pruefe(`AS4 ${finger ? 'Tipp' : 'Klick'} auf „Suchen“: genau eine Anfrage, wie getippt; solange sie läuft, dreht sich an seiner Stelle der Spinner`, page.fragen.length === 1 && page.fragen[0].q === TEXT && laeuft.spinner && !laeuft.knopf && gefunden.treffer === 3 && !gefunden.spinner, JSON.stringify({ fragen: page.fragen.map((f) => f.q), laeuft, gefunden }));
    pruefe(finger ? 'AS4 … das Feld verliert den Fokus – so geht die Bildschirmtastatur zu' : 'AS4 … der Cursor bleibt im Feld, obwohl der Knopf dabei verschwindet', laeuft.fokus === !finger && gefunden.fokus === !finger, `Fokus im Feld: ${laeuft.fokus} / ${gefunden.fokus}`);
    pruefe('AS4 … alle drei Treffer sind ganz zu sehen, und nichts liegt darauf', liste.length === 3 && liste.every((t) => t.ganz && t.tippbar), JSON.stringify(liste));
    await page.screenshot({ path: `adresssuche-treffer-${page.viewportSize().width}.png` });

    // ---- Einen Treffer wählen ----
    await page.tippe('li:nth-child(2) > .results__item'); await page.waitForTimeout(200);
    const gewaehlt = await page.stand();
    const da = await page.angekommen();
    fall('ein Treffer ist gewählt', false, gewaehlt);
    pruefe(`AS5 ${finger ? 'Tipp' : 'Klick'} auf den zweiten Treffer: „Beispielweg 12 a“ steht im Feld, die Karte fliegt hin, das Bedienfeld ist da`, gewaehlt.feld === 'Beispielweg 12 a' && gewaehlt.treffer === 0 && gewaehlt.bedienfeld && da && page.fragen.length === 1, JSON.stringify({ ...gewaehlt, angekommen: da }));

    // ---- Wann der Knopf zu sehen ist: die übrigen Fälle ----
    await page.tippe('#search-input'); await page.keyboard.press('End'); await page.keyboard.type('x');
    fall('nach dem Wählen weitergetippt', true, await page.stand());
    const kurz = [];
    for (const [text, soll] of [['Be', false], ['  Be  ', false], ['Bei', true], ['', false]]) {
      await page.fill('#search-input', text);
      const s = await page.stand();
      fall(text ? `„${text}“` : 'wieder geleert', soll, s); kurz.push(s.hinweis);
    }
    await sucheAdresse(page, 'Nirgends 3'); await sucheFertig(page);
    const nichts = await page.stand();
    fall('„Keine Adresse in NRW gefunden …“ steht da', false, nichts);
    await page.fill('#search-input', 'Nirgends 3 ');
    const nurLeerzeichen = await page.stand();
    fall('… und nur ein Leerzeichen dahinter', false, nurLeerzeichen);
    await page.fill('#search-input', 'Nirgends 34');
    const anders = await page.stand();
    fall('… und dann weitergetippt', true, anders);
    page.erlaubt = [/Nominatim antwortet mit Status 500/]; // (die App schreibt den Fehler in die Konsole)
    await sucheAdresse(page, 'Kaputt 1'); await sucheFertig(page);
    const kaputt = await page.stand(); const vorher = page.fragen.length;
    fall('„… gerade nicht erreichbar.“ steht da', true, kaputt);
    await page.tippe('#search-knopf'); await sucheFertig(page);
    const nochmal = await page.stand();
    fall('… und noch einmal versucht, wieder nichts', true, nochmal);
    const falsch = faelle.filter((f) => f.soll !== f.ist);
    pruefe(`AS6 Der Knopf „Suchen“ steht genau dann da, wenn er etwas tut (${faelle.length} Fälle)`, falsch.length === 0, falsch.length ? 'falsch: ' + falsch.map((f) => `${f.name} – ${f.ist ? 'zu sehen' : 'nicht zu sehen'}`).join(' | ') : faelle.map((f) => `${f.name}: ${f.ist ? 'ja' : 'nein'}`).join(', '));
    pruefe('AS6 … darunter: bis zwei Zeichen der Start-Hinweis, ab drei der Such-Hinweis; „nichts gefunden“ geht beim Weitertippen weg (nicht schon bei einem Leerzeichen am Rand)', kurz.join('|') === [START_HINWEIS, START_HINWEIS, SUCH_HINWEIS, START_HINWEIS].join('|') && nichts.hinweis === NICHTS_GEFUNDEN && nurLeerzeichen.hinweis === NICHTS_GEFUNDEN && anders.hinweis === SUCH_HINWEIS, JSON.stringify({ kurz, nichts: nichts.hinweis, nurLeerzeichen: nurLeerzeichen.hinweis, anders: anders.hinweis }));
    pruefe('AS6 … nach „nicht erreichbar“ fragt ein Tipp auf den Knopf noch einmal', kaputt.hinweis === NICHT_ERREICHBAR && nochmal.hinweis === NICHT_ERREICHBAR && page.fragen.length === vorher + 1, `${page.fragen.length - vorher} Anfrage(n)`);

    // ---- Fünf Treffer, während unten das Bedienfeld steht ----
    await sucheAdresse(page, 'Langeweg 12, Musterstadt'); await page.waitForSelector('.results__item'); await page.waitForTimeout(150);
    const oben = await page.treffer(); const bild = await page.evaluate(() => ({ unten: Math.round(document.getElementById('search-results').getBoundingClientRect().bottom), hoehe: window.innerHeight, seite: document.scrollingElement.scrollHeight }));
    await page.evaluate(() => { const l = document.getElementById('search-results'); l.scrollTop = l.scrollHeight; }); await page.waitForTimeout(150);
    const unten = await page.treffer();
    const bedienfeld = (await page.stand()).bedienfeld;
    pruefe('AS7 Fünf Treffer, unten steht schon das Bedienfeld: Die Liste passt ganz ins Fenster und liegt obenauf; der erste und – die Liste gescrollt – der letzte Treffer sind ganz zu sehen und zu treffen', bedienfeld && oben.length === 5 && oben[0].ganz && oben[0].tippbar && unten[4].ganz && unten[4].tippbar && oben.every((t) => !t.ganz || t.tippbar) && bild.unten <= bild.hoehe && bild.seite <= bild.hoehe, JSON.stringify({ oben, unten: unten[4], bild }));
  };
  for (const [i, groesse] of GROESSEN.entries()) await teil(1 + i, 'Tippen, der Knopf „Suchen“, Treffer', groesse, suchen);

  // =======================================================================
  // Teile 5 bis 8: Doppeltipp, Enter, Weitertippen, Abstand, Merken
  // =======================================================================
  const schonen = async (page, { finger }) => {
    const TEXT = 'Beispielweg 21, Musterstadt';
    const tippen = finger ? 'Doppeltipp' : 'Doppelklick';
    await oeffneApp(page, finger);
    let n; // so viele Anfragen gab es vor dem Schritt

    // ---- Zweimal schnell auf „Suchen“ ----
    // Beim ersten Mal antwortet der Dienst erst, wenn der zweite Tipp längst
    // vorbei ist – und auch die Sekunde, nach der noch eine Anfrage
    // hinausgehen dürfte. Beim zweiten Mal ist die Antwort gemerkt.
    const doppelt = async ({ antwortSpaet = false } = {}) => {
      if (antwortSpaet) page.schranke.zu();
      await page.doppelt('#search-knopf');
      if (antwortSpaet) { await page.waitForTimeout(1300); page.schranke.auf(); }
      await page.waitForSelector('.results__item', { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(600);
      return { ...(await page.stand()), markiert: await page.evaluate(() => { const f = document.getElementById('search-input'); return f.selectionEnd - f.selectionStart; }) };
    };
    const inOrdnung = (s) => s.treffer === 3 && s.feld === TEXT && !s.bedienfeld && s.fokus === !finger && s.markiert === 0;
    await page.fill('#search-input', TEXT);
    const d1 = await doppelt({ antwortSpaet: true });
    pruefe(`AS8 ${tippen} auf „Suchen“: eine Anfrage, die Treffer stehen da, gewählt ist keiner; der zweite ${finger ? 'Tipp holt die Tastatur nicht zurück' : 'Klick markiert nichts im Feld'}`, page.fragen.length === 1 && inOrdnung(d1), JSON.stringify({ anfragen: page.fragen.length, ...d1 }));
    await page.fill('#search-input', 'Beispielweg'); await page.fill('#search-input', TEXT); // (ändern und zurück: Der Knopf steht wieder da)
    const dazwischen = await page.stand();
    const d2 = await doppelt();
    pruefe(`AS8 … ebenso, wenn die Antwort schon gemerkt ist und die Treffer sofort dastehen`, dazwischen.knopf && dazwischen.treffer === 0 && page.fragen.length === 1 && inOrdnung(d2), JSON.stringify({ knopf: dazwischen.knopf, anfragen: page.fragen.length, ...d2 }));

    // ---- Enter ----
    n = page.fragen.length;
    await sucheAdresse(page, 'Beispielweg 22, Musterstadt'); await page.waitForSelector('.results__item');
    const e1 = await page.stand();
    if (finger) {
      pruefe('AS9 Enter (am Handy die Taste „Suchen“ der Tastatur) sucht, und das Feld verliert den Fokus', page.fragen.length - n === 1 && e1.treffer === 3 && !e1.fokus && !e1.bedienfeld && (await page.getAttribute('#search-input', 'enterkeyhint')) === 'search', JSON.stringify(e1));
    } else {
      await page.keyboard.press('Enter'); await page.waitForTimeout(200);
      const e2 = await page.stand();
      pruefe('AS9 Enter sucht, der Cursor bleibt im Feld; ein zweites Enter wählt den obersten Treffer', page.fragen.length - n === 1 && e1.treffer === 3 && e1.fokus && !e1.bedienfeld && e2.feld === 'Beispielweg 22' && e2.bedienfeld, JSON.stringify({ e1, e2 }));
      await page.fill('#search-input', 'Beispielweg 23, Musterstadt'); await page.click('#search-knopf'); await page.waitForSelector('.results__item');
      const e3 = await page.stand();
      await page.keyboard.press('Enter'); await page.waitForTimeout(200);
      const e4 = await page.stand();
      pruefe('AS9 … ebenso Klick auf „Suchen“, dann Enter', page.fragen.length - n === 2 && e3.treffer === 3 && e3.fokus && e4.feld === 'Beispielweg 23' && e4.treffer === 0, JSON.stringify({ e3, e4 }));
      // Ohne Maus: Mit der Tabulatortaste kommt man vom Feld auf den Knopf.
      await page.fill('#search-input', 'Beispielweg 24, Musterstadt'); await page.keyboard.press('Tab');
      const aufDemKnopf = await page.evaluate(() => document.activeElement.id);
      await page.keyboard.press('Enter'); await page.waitForSelector('.results__item');
      const e5 = await page.stand();
      pruefe('AS9 … ebenso ganz ohne Maus: Tabulator, Enter auf dem Knopf (danach ist der Cursor wieder im Feld)', aufDemKnopf === 'search-knopf' && page.fragen.length - n === 3 && e5.treffer === 3 && e5.fokus && e5.feld === 'Beispielweg 24, Musterstadt', JSON.stringify({ aufDemKnopf, ...e5 }));
      // Von dort weiter auf die Treffer – nicht nur der oberste lässt sich
      // ohne Maus wählen.
      const titel = () => page.evaluate(() => (document.activeElement.querySelector('.results__title') || document.activeElement).textContent);
      await page.keyboard.press('Tab'); const t1 = await titel(); await page.keyboard.press('Tab'); const t2 = await titel();
      const rahmen = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
      await page.keyboard.press('Enter'); await page.waitForTimeout(200);
      const e7 = await page.stand();
      pruefe('AS9 … der Tabulator führt weiter auf jeden Treffer (mit Rahmen), Enter wählt ihn, und der Cursor steht wieder im Feld', t1 === 'Beispielweg 24' && t2 === 'Beispielweg 24 a' && rahmen === 'solid' && e7.feld === 'Beispielweg 24 a' && e7.treffer === 0 && e7.fokus && e7.bedienfeld, JSON.stringify({ t1, t2, rahmen, ...e7 }));
      // Esc schließt die Treffer – vom Feld aus und von einem Treffer. Danach
      // holt Enter sie wieder.
      const zu = (s) => s.treffer === 0 && s.knopf && s.hinweis === SUCH_HINWEIS && s.fokus && s.feld === 'Beispielweg 24, Musterstadt';
      await sucheAdresse(page, 'Beispielweg 24, Musterstadt'); await page.waitForSelector('.results__item');
      await page.keyboard.press('Escape'); const esc1 = await page.stand();
      await page.keyboard.press('Enter'); await page.waitForSelector('.results__item', { timeout: 3000 }).catch(() => {}); await page.keyboard.press('Tab');
      await page.keyboard.press('Escape'); const esc2 = await page.stand();
      pruefe('AS9 … Esc schließt die Treffer, aus dem Feld wie von einem Treffer; „Suchen“ steht wieder da, und Enter holt sie ohne Anfrage zurück', zu(esc1) && zu(esc2) && page.fragen.length - n === 3, JSON.stringify({ esc1, esc2, anfragen: page.fragen.length - n }));
      // In einem niedrigen Fenster passen fünf Treffer nicht in die Liste.
      await page.setViewportSize({ width: 844, height: 342 });
      await sucheAdresse(page, 'Langeweg 24, Musterstadt'); await page.waitForSelector('.results__item');
      const ganz = [];
      for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(60); ganz.push((await page.treffer())[i].ganz); }
      await page.setViewportSize(DESKTOP.optionen.viewport);
      pruefe('AS9 … ist die Liste zu lang für das Fenster, rollt sie mit: Der Treffer, auf dem man steht, ist immer ganz zu sehen (nicht unter der Quellenangabe)', ganz.length === 5 && ganz.every(Boolean), ganz.join(', '));
      // Festgehalten schickt die Taste immer weiter – hier ist die Antwort
      // gemerkt, die Treffer stehen also schon beim ersten Mal da.
      await page.fill('#search-input', 'Beispielweg'); await page.fill('#search-input', TEXT);
      for (let i = 0; i < 4; i++) { await page.keyboard.down('Enter'); await page.waitForTimeout(40); }
      await page.keyboard.up('Enter'); await page.waitForTimeout(200);
      const e6 = await page.stand();
      pruefe('AS9 … ein festgehaltenes Enter zählt einmal: Es sucht, wählt aber keinen Treffer', e6.treffer === 3 && e6.feld === TEXT, JSON.stringify(e6));
    }

    // ---- Weitertippen: Was nicht mehr passt, ist sofort weg ----
    // Ein Zeichen anhängen und im selben Augenblick nachsehen (noch ehe die
    // Seite irgendetwas anderes tun könnte).
    const tippeWeiter = () => page.evaluate(() => {
      const feld = document.getElementById('search-input');
      feld.focus(); feld.setSelectionRange(feld.value.length, feld.value.length);
      document.execCommand('insertText', false, '5');
      const da = (sel) => !document.querySelector(sel).hidden;
      return { feld: feld.value, treffer: da('#search-results'), spinner: da('#search-spinner'), knopf: da('#search-knopf'), hinweis: document.getElementById('search-hint').textContent.trim() };
    });
    const allesWeg = (s) => /5$/.test(s.feld) && !s.treffer && !s.spinner && s.knopf && s.hinweis === SUCH_HINWEIS;
    await sucheAdresse(page, 'Beispielweg 3'); await page.waitForSelector('.results__item');
    const w1 = await tippeWeiter();
    pruefe('AS10 Weitertippen: Die alten Treffer sind im selben Augenblick weg, der Knopf ist wieder da', allesWeg(w1), JSON.stringify(w1));
    n = page.fragen.length; page.schranke.zu();
    await sucheAdresse(page, 'Beispielweg 4'); await page.frageRaus(n);
    const w2 = await tippeWeiter(); await page.waitForTimeout(150);
    page.schranke.auf(); await page.waitForTimeout(700);
    const w2b = await page.stand();
    pruefe('AS10 … eine laufende Suche bricht ab: Der Spinner ist weg, die Anfrage auch, und ihre Antwort kommt nicht mehr', allesWeg(w2) && page.fragen.length - n === 1 && page.fragen.at(-1).abgebrochen && w2b.treffer === 0 && w2b.hinweis === SUCH_HINWEIS, JSON.stringify({ w2, abgebrochen: page.fragen.at(-1).abgebrochen, danach: w2b }));
    n = page.fragen.length;
    await sucheAdresse(page, 'Nebenan 6'); await page.frageRaus(n); await page.waitForTimeout(250);
    const w3 = await page.stand(); const w3b = await tippeWeiter(); await page.waitForTimeout(1500);
    pruefe('AS10 … die Nachfrage mit dem Bundesland, die noch wartet, geht nicht mehr hinaus', w3.spinner && allesWeg(w3b) && page.fragen.slice(n).map((f) => f.q).join() === 'Nebenan 6' && (await page.stand()).treffer === 0, page.fragen.slice(n).map((f) => f.q).join(' | '));
    n = page.fragen.length;
    await sucheAdresse(page, 'Beispielweg 7'); await page.frageRaus(n);
    await sucheAdresse(page, 'Beispielweg 8'); await page.waitForTimeout(250);
    const w4 = await page.stand(); const w4b = await tippeWeiter(); await page.waitForTimeout(1500);
    pruefe('AS10 … und eine Suche, die noch auf ihre Sekunde wartet, auch nicht', w4.spinner && allesWeg(w4b) && page.fragen.slice(n).map((f) => f.q).join() === 'Beispielweg 7', page.fragen.slice(n).map((f) => f.q).join(' | '));

    // ---- Abstand: eine Sekunde ab dem Ende der vorigen Anfrage ----
    // Hier braucht der Dienst 400 ms für seine Antwort, und die zweite Suche
    // bricht nach 400 ms ab (die dritte löst sie ab). Danach muss jedes Mal
    // eine ganze Sekunde Ruhe sein, nicht nur der Rest seit dem Absenden: Beim
    // Dienst kämen die Anfragen sonst enger an, sobald eine länger unterwegs
    // ist als die nächste – so wie die erste, die noch die Verbindung aufbaut.
    n = page.fragen.length; page.schranke.zu();
    await sucheAdresse(page, 'Beispielweg 31, Musterstadt'); await page.frageRaus(n); await page.waitForTimeout(400);
    page.schranke.auf(); await page.waitForSelector('.results__item'); page.schranke.zu();
    await sucheAdresse(page, 'Beispielweg 32, Musterstadt'); await page.waitForTimeout(150);
    const wartet = await page.stand();
    await page.frageRaus(n + 1); await page.waitForTimeout(400);
    await sucheAdresse(page, 'Beispielweg 33, Musterstadt'); await page.waitForTimeout(150);
    const wartetWieder = await page.stand();
    page.schranke.auf(); await page.waitForSelector('.results__item');
    const [nachAntwort, nachAbbruch] = await page.abstaende(n);
    pruefe('AS11 Drei Suchen kurz nacheinander: Jede geht frühestens 1 s nach der Antwort auf die vorige hinaus – oder nach deren Abbruch (solange dreht sich der Spinner)', page.fragen.length - n === 3 && page.fragen[n + 1].abgebrochen && nachAntwort >= 990 && nachAbbruch >= 990 && [wartet, wartetWieder].every((s) => s.spinner && s.treffer === 0), `${nachAntwort} ms nach der Antwort, ${nachAbbruch} ms nach dem Abbruch`);

    // ---- Merken ----
    n = page.fragen.length;
    await sucheAdresse(page, '  BEISPIELWEG   31,  musterstadt '); await page.waitForTimeout(300);
    const m1 = await page.stand();
    pruefe('AS12 Dieselbe Adresse noch einmal, anders geschrieben (Großbuchstaben, mehr Leerzeichen): dieselben Treffer ohne Anfrage', page.fragen.length === n && m1.treffer === 3 && (await page.innerText('.results__title')) === 'Beispielweg 31', JSON.stringify({ anfragen: page.fragen.length - n, ...m1 }));
    await sucheAdresse(page, 'Nirgends 9'); await sucheFertig(page);
    await page.fill('#search-input', 'Nirgends'); await sucheAdresse(page, 'Nirgends 9'); await page.waitForTimeout(300);
    const m2 = await page.stand();
    pruefe('AS12 … auch „nichts gefunden“ ist gemerkt', page.fragen.length - n === 1 && m2.hinweis === NICHTS_GEFUNDEN, `${page.fragen.length - n} Anfrage(n), „${m2.hinweis}“`);
    n = page.fragen.length; page.erlaubt = [/Nominatim antwortet mit Status 500/, /Nominatim antwortet ohne lesbare Trefferliste/];
    await sucheAdresse(page, 'Kaputt 2'); await sucheFertig(page);
    await page.press('#search-input', 'Enter'); await sucheFertig(page);
    pruefe('AS12 … ein Fehler dagegen nicht: Die nächste Suche fragt wieder', page.fragen.length - n === 2 && (await page.stand()).hinweis === NICHT_ERREICHBAR, `${page.fragen.length - n} Anfragen`);
    n = page.fragen.length;
    await sucheAdresse(page, 'Stotterweg 2'); await sucheFertig(page);
    const m3 = await page.stand();
    await page.tippe('#search-knopf'); await sucheFertig(page);
    const m4 = await page.stand();
    pruefe('AS12 … ebenso wenig eine Antwort, in der ein Treffer nicht zu lesen ist: „… gerade nicht erreichbar.“, und beim nächsten Tipp auf „Suchen“ sind die Treffer da', m3.hinweis === NICHT_ERREICHBAR && m3.treffer === 0 && m3.knopf && page.fragen.length - n === 2 && m4.treffer === 3, JSON.stringify({ anfragen: page.fragen.length - n, erst: m3.hinweis, dann: m4.treffer }));
    const speicher = await page.evaluate(async () => JSON.stringify({ lokal: { ...localStorage }, sitzung: { ...sessionStorage }, cookies: document.cookie, datenbanken: (await indexedDB.databases()).map((d) => d.name), ablagen: await caches.keys() }));
    pruefe('AS12 … im Speicher des Browsers steht nichts davon (Adressen sind privat)', !/beispielweg|musterstadt|nirgends|nebenan|kaputt|stotterweg/i.test(speicher), speicher);

    // Und über alle Suchen dieses Teils – auch die abgebrochenen: Nach jeder
    // Anfrage war mindestens eine Sekunde Ruhe.
    const abstaende = await page.abstaende();
    pruefe(`AS13 Alle ${page.fragen.length} Anfragen dieses Teils: Zwischen zweien liegt immer mindestens 1 s`, abstaende.length === page.fragen.length - 1 && Math.min(...abstaende) >= 990, `Abstände ${abstaende.join(', ')} ms`);
  };
  for (const [i, groesse] of GROESSEN.entries()) await teil(5 + i, 'Doppeltipp, Enter, Weitertippen, Abstand, Merken', groesse, schonen);

  // =======================================================================
  // Teile 9 und 10: „Meine Gärten“ und der offene Editor
  // =======================================================================
  const mitGarten = async (page, { finger }) => {
    // Ein leerer Garten mit gespeichertem Umriss: Er öffnet sich ohne Kataster.
    const garten = { format: 'gruenriss-garten', version: 6, id: 'g-suche', name: 'Probegarten', geaendert: 1765000000000, flurstuecke: [{ id: 'TEST-0001', info: 'Flurstück 1, Flur 1, Gemarkung Probe', lage: 'Probeweg 1', amtlicheFlaeche: 1200, ring25832: GRUNDSTUECK_RING }], objekte: [] };
    await page.addInitScript((g) => localStorage.setItem('gruenriss:garten:' + g.id, JSON.stringify(g)), garten);
    await oeffneApp(page, finger);
    const editorOffen = async () => { await page.waitForFunction(() => !document.getElementById('ed-toolbar').hidden); await page.waitForTimeout(500); };

    // ---- Etwas anderes tun, während eine Suche läuft: Sie bricht ab ----
    // Der Dienst antwortet hier immer erst, wenn das andere schon getan ist.
    // Rückgabe: Was ist danach zu sehen, und hat die Seite die Anfrage
    // abgebrochen (und keine weitere geschickt)?
    const waehrendEinerSuche = async (suche, was) => {
      const n = page.fragen.length;
      page.schranke.zu(); await suche(); await page.frageRaus(n);
      await was();
      page.schranke.auf(); await page.waitForTimeout(500);
      return { ...(await page.stand()), abgebrochen: page.fragen.length === n + 1 && page.fragen[n].abgebrochen };
    };
    const tippeUndSuche = () => sucheAdresse(page, 'Beispielweg 12, Musterstadt');
    // Steht die Liste schon da, geht es nur mit dem Knopf: Tippen klappt sie zu.
    const sucheMitKnopf = () => page.tippe('#search-knopf');

    const g1 = await waehrendEinerSuche(tippeUndSuche, async () => { await page.tippe('#gaerten-knopf'); await page.waitForTimeout(250); });
    pruefe('AS14 „Meine Gärten“ aufgeschlagen, während eine Adresssuche läuft: Die Suche bricht ab – die Liste bleibt stehen, statt gleich wieder den Treffern zu weichen', g1.abgebrochen && g1.liste && g1.treffer === 0 && !g1.spinner && g1.knopf, JSON.stringify(g1));
    // „Plan ansehen“ lädt beim ersten Mal seinen Baustein – hier so lange, bis
    // auch die Antwort des Adressdienstes da wäre.
    const baustein = neueSchranke(); baustein.zu();
    await page.route(/planansicht[^/]*\.js/, async (r) => { await baustein.offen(); return r.continue().catch(() => {}); });
    const g2 = await waehrendEinerSuche(sucheMitKnopf, () => page.tippe('.garten__aktion--plan'));
    baustein.auf();
    const blatt = await page.waitForSelector('#plan[open]', { timeout: 8000 }).then(() => true, () => false);
    if (blatt) { await page.waitForTimeout(600); await page.keyboard.press('Escape'); await page.waitForSelector('#plan[open]', { state: 'hidden' }); }
    const g2b = await page.stand();
    pruefe('AS14 … „Plan ansehen“ in der Liste: Das Blatt geht auf, und danach steht die Liste noch da', g2.abgebrochen && blatt && g2b.liste && g2b.treffer === 0 && g2b.knopf, JSON.stringify({ abgebrochen: g2.abgebrochen, blatt, ...g2b }));
    const g3 = await waehrendEinerSuche(sucheMitKnopf, async () => { await page.tippe('.garten__oeffnen'); await editorOffen(); });
    const imEditor = await page.evaluate(() => ({ leiste: !document.querySelector('.search').hidden, treffer: document.querySelectorAll('.results__item').length, spinner: !document.getElementById('search-spinner').hidden }));
    pruefe('AS14 … ein Garten aus der Liste geöffnet: Die Suche bricht ab, ihre Treffer kommen nicht mehr', g3.abgebrochen && !imEditor.leiste && imEditor.treffer === 0 && !imEditor.spinner, JSON.stringify({ abgebrochen: g3.abgebrochen, ...imEditor }));

    // Der Editor ist offen, die Suchleiste ausgeblendet: Dort rührt sich
    // nichts – auch nicht, wenn der Browser den Text im Feld ändert (etwa mit
    // Strg + Z) oder das Formular trotzdem abschickt.
    let n = page.fragen.length;
    await page.evaluate(() => { const feld = document.getElementById('search-input'); feld.value = 'Beispielweg 13'; feld.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('search-form').requestSubmit(); feld.value = 'Probegarten'; }); await page.waitForTimeout(1300);
    pruefe('AS14 … solange der Editor offen ist, fragt das ausgeblendete Suchfeld nichts', page.fragen.length === n, `${page.fragen.length - n} Anfrage(n)`);
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    const zu = await page.stand();
    await page.tippe('#search-input'); await page.keyboard.press('End'); await page.keyboard.type(' 5');
    const weiter = await page.stand();
    pruefe('AS14 … danach steht sein Name im Suchfeld – ohne den Knopf „Suchen“; er kommt, sobald man tippt', zu.feld === 'Probegarten' && !zu.knopf && weiter.feld === 'Probegarten 5' && weiter.knopf, JSON.stringify({ zu, weiter }));

    // Unten steht nach „Schließen“ noch „Garten erfassen“. Hier wartet gerade
    // die Nachfrage mit dem Bundesland auf ihre Sekunde.
    n = page.fragen.length;
    await sucheAdresse(page, 'Nebenan 12'); await page.frageRaus(n); await page.waitForTimeout(200);
    const wartet = await page.stand();
    await page.tippe('#gp-aktion'); await editorOffen(); await page.waitForTimeout(1200);
    const gefragt = page.fragen.slice(n).map((f) => f.q).join(' | ');
    await page.tippe('#ed-close'); await page.waitForTimeout(500);
    const danach = await page.stand();
    pruefe('AS14 „Garten erfassen“, während eine Adresssuche läuft: Auch sie bricht ab – die Nachfrage geht nicht mehr hinaus, und nach „Schließen“ stehen keine Treffer da', wartet.spinner && gefragt === 'Nebenan 12' && danach.treffer === 0 && !danach.spinner && danach.knopf && danach.feld === 'Nebenan 12', JSON.stringify({ gefragt, ...danach }));
    const datei = { name: 'dateigarten.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...garten, id: 'g-datei', name: 'Dateigarten' })) };
    const g4 = await waehrendEinerSuche(tippeUndSuche, async () => { await page.setInputFiles('#gaerten-datei', datei); await page.waitForTimeout(250); });
    pruefe('AS14 … ebenso „Garten aus Datei laden“: Die Liste und „„Dateigarten“ wurde geladen. …“ bleiben stehen', g4.abgebrochen && g4.liste && g4.treffer === 0 && /^„Dateigarten“ wurde geladen\./.test(g4.hinweis), JSON.stringify(g4));
  };
  await teil(9, '„Meine Gärten“ und der offene Editor', DESKTOP, mitGarten);
  await teil(10, '„Meine Gärten“ und der offene Editor', HANDY, mitGarten);

  // =======================================================================
  // Teil 11: Höchstens 50 Antworten
  // -----------------------------------------------------------------------
  // 51 Suchen mit je einer Sekunde Abstand dauerten fast eine Minute: Hier
  // vergehen die kurzen Wartezeiten der Seite sofort.
  // =======================================================================
  await teil(11, 'Höchstens 50 Antworten merkt sich die Seite', DESKTOP, async (page) => {
    await page.addInitScript(() => { const echt = window.setTimeout.bind(window); window.setTimeout = (was, ms, ...mit) => echt(was, ms <= 1000 ? 0 : ms, ...mit); });
    await oeffneApp(page);
    const suche = async (nummer) => { const n = page.fragen.length; await sucheAdresse(page, `Beispielweg ${nummer}`); await page.waitForSelector('.results__item'); return page.fragen.length - n; };
    let gefragt = 0;
    for (let nummer = 1; nummer <= 51; nummer++) gefragt += await suche(nummer);
    const zweite = await suche(2); const erste = await suche(1);
    pruefe('AS15 51 Adressen gesucht: An die letzten 50 erinnert sich die Seite noch (die 2. kommt ohne Anfrage), die älteste ist weggefallen (die 1. fragt wieder)', gefragt === 51 && zweite === 0 && erste === 1, JSON.stringify({ gefragt, zweite, erste }));
  });

  // =======================================================================
  // Teile 12 und 13: Schon getippt, bevor die App geladen ist
  // -----------------------------------------------------------------------
  // Bei langsamem Netz steht das Suchfeld ein paar Sekunden da, ehe die App
  // geladen ist. Hier warten ihre Skripte, bis der Test sie freigibt.
  // =======================================================================
  const fruehGetippt = async (page) => {
    const TEXT = 'Beispielweg 12, Musterstadt';
    const skripte = neueSchranke(); skripte.zu();
    let seitenaufrufe = 0;
    page.on('request', (anfrage) => { if (anfrage.isNavigationRequest()) seitenaufrufe++; });
    await page.route((u) => u.origin === new URL(URL_APP).origin, async (r) => { if (r.request().resourceType() === 'script') await skripte.offen(); return r.continue().catch(() => {}); });
    await page.goto(URL_APP, { waitUntil: 'commit' }); await page.waitForSelector('#search-input');
    await page.tippe('#search-input'); await page.keyboard.type(TEXT, { delay: 15 });
    await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    const vorher = { adresse: page.url(), seitenaufrufe, feld: await page.inputValue('#search-input') };
    pruefe('AS16 Enter, bevor die App geladen ist: Die Seite lädt nicht neu, der Text bleibt stehen – und kommt nicht in die Adresszeile', vorher.adresse === new URL(URL_APP).href && vorher.seitenaufrufe === 1 && vorher.feld === TEXT, JSON.stringify(vorher));
    skripte.auf(); await page.waitForSelector('#search-knopf', { timeout: 5000 }).catch(() => {});
    const geladen = await page.stand();
    if (geladen.knopf) { await page.tippe('#search-knopf'); await page.waitForSelector('.results__item'); }
    pruefe('AS16 … ist sie da, zählt der Text wie eben getippt: „Suchen“ und der passende Hinweis stehen da, und ein Tipp darauf sucht', geladen.feld === TEXT && geladen.knopf && geladen.hinweis === SUCH_HINWEIS && page.fragen.map((f) => f.q).join() === TEXT, JSON.stringify({ ...geladen, fragen: page.fragen.map((f) => f.q) }));
  };
  await teil(12, 'Schon getippt, bevor die App geladen ist', DESKTOP, fruehGetippt);
  await teil(13, 'Schon getippt, bevor die App geladen ist', HANDY, fruehGetippt);

  // =======================================================================
  const bad = ergebnisse.filter((e) => !e.ok);
  console.log(`\nERGEBNIS: ${ergebnisse.length - bad.length} von ${ergebnisse.length} Prüfungen bestanden` + (bad.length ? ' – FEHLER: ' + bad.map((b) => b.name).join(' ; ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error('SKRIPTFEHLER', e); process.exit(1); });
