// =========================================================================
// Browser-Test „Obergeschoss in 3D“ (public/grundriss-3d.html)
// -------------------------------------------------------------------------
// Prüft am Desktop und im Handy-Format: Die Szene wird gezeichnet, jeder
// Raum hat Möbel und jedes Möbelstück steht in seinem Raum, die drei
// Ansichten (Offen / Mit Dach / Grundriss), Raumwahl mit Infokarte,
// Antippen eines Möbelstücks und der Rundgang auf Augenhöhe.
// Braucht kein Netz: three.js liegt in public/vendor/.
// Aufruf: node tests/grundriss3d.test.cjs http://127.0.0.1:5173/   (siehe browser.cjs)
// =========================================================================
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const URL_SEITE = (process.argv[2] || 'http://127.0.0.1:5173/') + 'grundriss-3d.html';
const AUSGABE = path.join(__dirname, 'ausgabe');
fs.mkdirSync(AUSGABE, { recursive: true });

(async () => {
  // WebGL ohne Grafikkarte: Chromium zeichnet dann mit SwiftShader (Software)
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const fehler = [];
  const ergebnisse = [];
  const pruef = (name, ok, detail) => {
    ergebnisse.push({ name, ok: !!ok });
    console.log((ok ? 'OK    ' : 'FEHLER') + ' ' + name + (!ok && detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 900) : ''));
  };
  const neueSeite = async (name, optionen) => {
    const p = await browser.newPage(optionen);
    p.on('pageerror', e => fehler.push(name + ' PAGEERROR: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE/.test(m.text()))) fehler.push(name + ' CONSOLE: ' + m.text()); });
    p.on('dialog', d => { fehler.push(name + ' unerwartetes Fenster: ' + d.message()); d.dismiss(); });
    await p.goto(URL_SEITE);
    await p.waitForFunction(() => window.grundriss3d && !document.getElementById('laden'), null, { timeout: 30000 });
    await p.waitForTimeout(1200);
    return p;
  };
  const sichtbar = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && getComputedStyle(e).display !== 'none'; }, sel);

  // ---------------- Desktop ----------------
  const p = await neueSeite('desktop', { viewport: { width: 1280, height: 800 } });
  let z = await p.evaluate(() => grundriss3d.zustand());
  pruef('Szene wird gezeichnet (viele Dreiecke)', z.dreiecke > 20000, z);
  pruef('Start in der Ansicht „Offen“ ohne Dach', z.modus === 'offen' && !z.dach, z);

  const raeume = await p.evaluate(() => grundriss3d.RAEUME.map(r => ({ id: r.id, name: r.name, moebel: r.moebel.length })));
  pruef('neun Räume (inkl. Treppenhaus und Loggia)', raeume.length === 9, raeume);
  pruef('jeder Raum hat mindestens ein Möbelstück', raeume.every(r => r.moebel > 0), raeume.filter(r => !r.moebel));
  pruef('Raumliste unten zeigt alle Räume', (await p.locator('.chip').count()) === 9);
  pruef('Raumnamen schweben in der Szene', (await p.locator('.schild').count()) === 9 && await sichtbar(p, '#beschriftungen'));

  // Jedes Möbelstück steht (mit seinem Mittelpunkt) im eigenen Raum
  const falsch = await p.evaluate(() => {
    const innen = (pt, poly) => {   // Punkt-in-Vieleck (Strahlverfahren)
      let drin = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i], [xj, zj] = poly[j];
        if ((zi > pt.z) !== (zj > pt.z) && pt.x < (xj - xi) * (pt.z - zi) / (zj - zi) + xi) drin = !drin;
      }
      return drin;
    };
    return grundriss3d.moebelLagen().filter(m => {
      const raum = grundriss3d.RAEUME.find(r => r.name === m.raum);
      return !raum || !innen(m, raum.umriss);
    });
  });
  pruef('jedes Möbelstück steht in seinem Raum', falsch.length === 0, falsch);

  // Fehler, der einmal da war: Wände, die sich an Ecken überlappten, flimmerten.
  const ueberlapp = await p.evaluate(() => {
    const w = grundriss3d.WAENDE, paare = [];
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) {
      const dx = Math.min(w[i].x1, w[j].x1) - Math.max(w[i].x0, w[j].x0);
      const dz = Math.min(w[i].z1, w[j].z1) - Math.max(w[i].z0, w[j].z0);
      if (dx > 0.001 && dz > 0.001) paare.push([i, j, dx.toFixed(3), dz.toFixed(3)]);
    }
    return paare;
  });
  pruef('keine zwei Wände überlappen sich (sonst flimmert es)', ueberlapp.length === 0, ueberlapp);

  // Ansichten umschalten
  await p.click('[data-modus="dach"]'); await p.waitForTimeout(500);
  z = await p.evaluate(() => grundriss3d.zustand());
  pruef('„Mit Dach“ blendet das Dach ein', z.modus === 'dach' && z.dach, z);
  pruef('mit Dach keine Raumnamen', !(await sichtbar(p, '#beschriftungen')));
  const teileDach = z.wandTeile;
  // Fehler, der einmal da war: Neben jeder Gaube fiel die Mauer schräg ab und
  // ragte durchs Dach. Von oben gesehen muss überall zuerst das Dach kommen –
  // außer über der offenen Loggia (Dacheinschnitt) und dem Balkon.
  const durchsDach = await p.evaluate(() => {
    const funde = [];
    for (let x = 0.05; x < 11.46; x += 0.2) for (let z = 0.05; z < 11.0; z += 0.2) {
      if (x > 7.07 && x < 11.06 && z < 1.44) continue;
      const t = grundriss3d.senkrecht(x, z)[0];
      if (!t || t.gruppe !== 'dach') funde.push({ x: +x.toFixed(2), z: +z.toFixed(2), trifft: t && t.gruppe });
    }
    return funde;
  });
  pruef('mit Dach ragt keine Mauer durchs Dach', durchsDach.length === 0, durchsDach.slice(0, 8));
  await p.click('[data-modus="grundriss"]'); await p.waitForTimeout(500);
  z = await p.evaluate(() => grundriss3d.zustand());
  pruef('„Grundriss“: Dach weg, Wände niedrig neu gebaut', z.modus === 'grundriss' && !z.dach && z.wandTeile > 0 && z.wandTeile !== teileDach, { z, teileDach });
  pruef('genau ein Ansichtsknopf ist gedrückt', (await p.locator('.segment button[aria-pressed="true"]').count()) === 1);
  await p.click('[data-modus="offen"]'); await p.waitForTimeout(300);

  // Namen aus- und wieder einschalten
  await p.click('#knopf-schilder');
  pruef('Knopf „Namen“ blendet die Raumnamen aus', !(await sichtbar(p, '#beschriftungen')));
  await p.click('#knopf-schilder');
  await p.waitForTimeout(100);
  pruef('… und wieder ein', await sichtbar(p, '#beschriftungen'));

  // Raum wählen
  await p.locator('.chip', { hasText: 'Bad-2' }).click(); await p.waitForTimeout(1200);
  pruef('Raum-Chip öffnet die Infokarte', await sichtbar(p, '#info') && (await p.textContent('#info-titel')) === 'Bad-2');
  const liste = await p.locator('#info-liste li').allTextContents();
  pruef('Infokarte listet die Möbel des Raums', liste.includes('Badewanne') && liste.includes('Dusche (bodengleich)'), liste);
  pruef('gewählter Chip ist markiert', (await p.locator('.chip[aria-pressed="true"]').allTextContents()).join() === 'Bad-2');
  await p.locator('#info-liste li', { hasText: 'Badewanne' }).click();
  pruef('Tipp auf ein Möbel in der Liste zeigt seine Maße', (await p.textContent('#info-titel')) === 'Badewanne' && (await p.textContent('#info-unter')).includes('1,70'));
  await p.screenshot({ path: path.join(AUSGABE, 'grundriss3d-desktop-bad.png') });

  // Möbelstück direkt in der Szene antippen: Draufsicht, dann mitten auf den Esstisch
  await p.click('#knopf-uebersicht'); await p.waitForTimeout(1100);
  pruef('„Übersicht“ schließt die Infokarte', !(await sichtbar(p, '#info')));
  await p.click('#knopf-draufsicht'); await p.waitForTimeout(1200);
  const punkt = await p.evaluate(() => {
    // Bildschirmposition der Tischplatte ermitteln
    const lage = grundriss3d.moebelLagen().find(m => m.name === 'Esstisch');
    return grundriss3d.aufBildschirm(lage.x, 0.76, lage.z);
  });
  await p.mouse.click(punkt.x, punkt.y);
  await p.waitForTimeout(300);
  pruef('Antippen des Esstischs zeigt ihn in der Infokarte', (await p.textContent('#info-titel')) === 'Esstisch', await p.textContent('#info-titel'));

  // Fehler, der einmal da war: Nach dem Antippen eines Möbels war der Raum schon
  // „gewählt“, und der Raum-Chip hob die Auswahl dann auf, statt den Raum zu zeigen.
  await p.locator('.chip', { hasText: 'Wohnen' }).click(); await p.waitForTimeout(1100);
  pruef('Raum-Chip nach Möbel-Tipp zeigt den Raum (hebt nicht auf)', await sichtbar(p, '#info') && (await p.textContent('#info-titel')) === 'Wohnen/Essen/Kochen-2');
  await p.locator('.chip', { hasText: 'Wohnen' }).click(); await p.waitForTimeout(200);
  pruef('zweiter Tipp auf denselben Chip hebt die Auswahl auf', !(await sichtbar(p, '#info')) && (await p.locator('.chip[aria-pressed="true"]').count()) === 0);

  // Rundgang
  await p.locator('.chip', { hasText: 'Wohnen' }).click(); await p.waitForTimeout(1100);
  await p.click('#knopf-hinein'); await p.waitForTimeout(1500);
  z = await p.evaluate(() => grundriss3d.zustand());
  pruef('Rundgang: Augenhöhe mit Dach, Leiste sichtbar', z.rundgang && z.dach && await sichtbar(p, '#rundgang') && !(await sichtbar(p, '.werkzeuge')), z);
  await p.screenshot({ path: path.join(AUSGABE, 'grundriss3d-desktop-rundgang.png') });
  await p.click('#knopf-rundgang-ende'); await p.waitForTimeout(1200);
  z = await p.evaluate(() => grundriss3d.zustand());
  pruef('„Zurück“ beendet den Rundgang und stellt die Ansicht wieder her', !z.rundgang && z.modus === 'offen' && !z.dach && await sichtbar(p, '.werkzeuge'), z);

  // ---------------- Handy ----------------
  const m = await neueSeite('handy', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const lage = await m.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect();
    return { kopf: r('.kopf'), werkzeuge: r('.werkzeuge'), raeume: r('.raeume') };
  });
  pruef('Handy: Kopf, Werkzeuge und Raumliste überlappen nicht',
    lage.kopf.bottom <= lage.werkzeuge.top && lage.werkzeuge.bottom < lage.raeume.top && lage.werkzeuge.right <= 390, lage);
  await m.locator('.chip', { hasText: 'Kinderzimmer' }).tap(); await m.waitForTimeout(1200);
  const karte = await m.evaluate(() => document.getElementById('info').getBoundingClientRect());
  pruef('Handy: Infokarte passt auf den Bildschirm', karte.left >= 0 && karte.right <= 390 && karte.top > 0, karte);
  await m.screenshot({ path: path.join(AUSGABE, 'grundriss3d-handy.png') });

  pruef('keine Seitenfehler oder unerwarteten Fenster', fehler.length === 0, fehler);
  await browser.close();
  const fehlerAnzahl = ergebnisse.filter(e => !e.ok).length;
  console.log(`\n${ergebnisse.length - fehlerAnzahl} von ${ergebnisse.length} Prüfungen bestanden.`);
  process.exit(fehlerAnzahl ? 1 : 0);
})();
