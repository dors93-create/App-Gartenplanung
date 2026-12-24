// q01: Antippen, Steckbrief und Drehen des Handys.
//  Teil 1: Ein Tipp auf das Haus verschiebt den Plan (das Haus rückt über die
//          Karte des Steckbriefs). Gilt das danach als „selbst verschoben“?
//          („Einpassen“ steht da, nach dem Schließen bleibt der Plan
//          verschoben, beim Drehen wird nicht neu eingepasst)
//  Teil 2: Steckbrief offen, Handy drehen – liegt das gewählte Objekt danach
//          unter der Karte des Steckbriefs? (Bauplan 5.1 (3) und 5.3: das
//          gewählte Objekt rückt in jeder Lage neben die Karte)
const H = require('./hilfe.cjs');

// Messwerte im Browser: Grundstück (Anteil außerhalb des Fensters / des
// freien Bereichs), gewähltes Objekt (Anteil unter der Karte)
const MESSE = ([objektId]) => {
  const z = window.planSeite.zustand();
  const flaeche = (k) => Math.max(0, k.x2 - k.x1) * Math.max(0, k.y2 - k.y1);
  const schnitt = (a, b) => ({ x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), x2: Math.min(a.x2, b.x2), y2: Math.min(a.y2, b.y2) });
  const g = z.grundstueckPx;
  const fenster = { x1: 0, y1: 0, x2: z.breite, y2: z.hoehe };
  const frei = { x1: z.frei.links, y1: z.frei.oben, x2: z.breite - z.frei.rechts, y2: z.hoehe - z.frei.unten };
  const r = (wert) => Math.round(wert * 100) + ' %';
  const erg = {
    lage: z.lage, s: +z.ansicht.s.toFixed(2), fitS: +z.fit.s.toFixed(2), selbstVerschoben: z.selbstVerschoben,
    einpassen: !document.querySelector('.plan-einpassen').hidden, steckbrief: z.steckbrief, wahl: z.wahl,
    grundstueckAusserhalbFenster: r(1 - flaeche(schnitt(g, fenster)) / flaeche(g)),
    grundstueckAusserhalbFrei: r(1 - flaeche(schnitt(g, frei)) / flaeche(g)),
  };
  if (objektId) {
    // umgebendes Rechteck des Objekts auf dem Bildschirm (aus der grünen Markierung)
    const m = document.querySelector('.plan-auswahl');
    const teile = m ? [...m.querySelectorAll('*')].filter((e) => e.getBBox) : [];
    const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
    let k = null;
    for (const e of teile) {
      const b = e.getBoundingClientRect();
      if (!b.width && !b.height) continue;
      k = k ? { x1: Math.min(k.x1, b.left), y1: Math.min(k.y1, b.top), x2: Math.max(k.x2, b.right), y2: Math.max(k.y2, b.bottom) } : { x1: b.left, y1: b.top, x2: b.right, y2: b.bottom };
    }
    const kb = document.querySelector('.plan-steckbrief').getBoundingClientRect();
    const karte = { x1: kb.left, y1: kb.top, x2: kb.right, y2: kb.bottom };
    erg.objektUnterKarte = k && z.steckbrief ? r(flaeche(schnitt(k, karte)) / flaeche(k)) : '–';
    erg.objektPx = k && { x1: Math.round(k.x1 - fl.left), y1: Math.round(k.y1 - fl.top), x2: Math.round(k.x2 - fl.left), y2: Math.round(k.y2 - fl.top) };
    erg.kartePx = z.steckbrief ? { x1: Math.round(karte.x1), y1: Math.round(karte.y1), x2: Math.round(karte.x2), y2: Math.round(karte.y2) } : null;
  }
  return erg;
};
const messe = (page, id) => page.evaluate(MESSE, [id || null]);

(async () => {
  const log = H.protokoll('q01-antippen-drehen.txt');
  const browser = await H.starteBrowser();

  // --- Teil 1 --------------------------------------------------------------
  for (const [kurz, gedreht] of [['se', { width: 568, height: 320 }], ['se-quer', { width: 320, height: 568 }], ['i13-quer', { width: 390, height: 844 }]]) {
    const page = await H.neueSeite(browser, kurz);
    await H.tippePlanAnsehen(page, 'beispiel');
    await H.warte(2600);
    log(`== Teil 1, ${page.L.name}: frisch geöffnet`, await messe(page));
    await H.foto(page, `q01-${kurz}-1-frisch`);
    await H.tippeObjekt(page, 'beispiel', 'beispiel-1');
    log(`${page.L.name}: ein Tipp auf das Haus`, await messe(page, 'beispiel-1'));
    await H.foto(page, `q01-${kurz}-2-tipp-haus`);
    await H.tippeAuf(page, '.plan-steckbrief .plan-karte__zu');
    await H.warte(300);
    log(`${page.L.name}: Steckbrief mit „×“ geschlossen`, await messe(page));
    await H.foto(page, `q01-${kurz}-3-steckbrief-zu`);
    await page.setViewportSize(gedreht);
    await H.warte(700);
    log(`${page.L.name}: danach gedreht auf ${gedreht.width} × ${gedreht.height}`, await messe(page));
    await H.foto(page, `q01-${kurz}-4-gedreht`);
    // Vergleich: frisch geöffnet in der gedrehten Lage
    await H.tippeAuf(page, '.plan-zurueck');
    await H.warte(500);
    await H.tippePlanAnsehen(page, 'beispiel');
    log(`${page.L.name}: zum Vergleich in ${gedreht.width} × ${gedreht.height} frisch geöffnet`, await messe(page));
    if (page.fehler.length) log('  Fehler:', page.fehler);
    await page.context().close();
  }

  // --- Teil 2 --------------------------------------------------------------
  for (const [kurz, gedreht] of [['i13', { width: 844, height: 390 }], ['se', { width: 568, height: 320 }], ['i13-quer', { width: 390, height: 844 }]]) {
    for (const [id, was] of [['beispiel-1', 'Haus'], ['beispiel-2', 'Garage'], ['beispiel-16', 'Apfelbaum']]) {
      const page = await H.neueSeite(browser, kurz);
      await H.tippePlanAnsehen(page, 'beispiel');
      await H.warte(2600);
      await H.tippeObjekt(page, 'beispiel', id);
      const vor = await messe(page, id);
      await page.setViewportSize(gedreht);
      await H.warte(700);
      const nach = await messe(page, id);
      const bild = await H.foto(page, `q01-dreh-${kurz}-${was}`);
      log(`== Teil 2, ${page.L.name} → ${gedreht.width} × ${gedreht.height}, ${was} gewählt: vor dem Drehen unter der Karte ${vor.objektUnterKarte} (selbstVerschoben ${vor.selbstVerschoben}); nach dem Drehen unter der Karte ${nach.objektUnterKarte}, Lage ${nach.lage}, s ${nach.s} (eingepasst ${nach.fitS}), Objekt ${JSON.stringify(nach.objektPx)}, Karte ${JSON.stringify(nach.kartePx)} | Bild ${require('path').basename(bild)}`);
      if (page.fehler.length) log('  Fehler:', page.fehler);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
