// p03: Was macht ein einfacher Tipp auf ein Objekt mit der Ansicht?
// (rueckeNebenKarte) – Ansicht danach, nach dem Schließen des Steckbriefs
// und nach dem Drehen des Handys. Dazu: Steckbrief offen und Handy drehen –
// liegt das gewählte Objekt dann unter der Karte?
const G = require('./gemeinsam.cjs');

// Wie viel vom Grundstück liegt außerhalb des freien Bereichs (Anteil der
// Fläche des umgebenden Rechtecks) und außerhalb des Fensters?
const lageGrundstueck = (page) => page.evaluate(() => {
  const z = window.planSeite.zustand();
  const g = z.grundstueckPx, f = z.frei;
  const flaeche = (a) => Math.max(0, a.x2 - a.x1) * Math.max(0, a.y2 - a.y1);
  const schnitt = (a, b) => ({ x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), x2: Math.min(a.x2, b.x2), y2: Math.min(a.y2, b.y2) });
  const frei = { x1: f.links, y1: f.oben, x2: z.breite - f.rechts, y2: z.hoehe - f.unten };
  const fenster = { x1: 0, y1: 0, x2: z.breite, y2: z.hoehe };
  const gesamt = flaeche(g);
  const einp = document.querySelector('.plan-einpassen');
  return {
    s: Math.round(z.ansicht.s * 100) / 100, fitS: Math.round(z.fit.s * 100) / 100, lage: z.lage,
    selbstVerschoben: z.selbstVerschoben, einpassenZuSehen: !einp.hidden,
    ausserhalbFrei: Math.round((1 - flaeche(schnitt(g, frei)) / gesamt) * 100) + ' %',
    ausserhalbFenster: Math.round((1 - flaeche(schnitt(g, fenster)) / gesamt) * 100) + ' %',
    grundstueckOben: Math.round(g.y1), freiOben: Math.round(f.oben),
    steckbrief: z.steckbrief, wahl: z.wahl,
  };
});
// Liegt das gewählte Objekt unter der Karte des Steckbriefs? (Rechteck)
const unterKarte = (page, key, id) => page.evaluate(async ([k, i]) => {
  const pd = await import('/src/plandaten.js');
  const plan = pd.planAusGarten(window.planSeite.garten(k));
  const o = plan.objekte.find((x) => x.id === i);
  const { s, ox, oy } = window.planSeite.zustand().ansicht;
  const fl = document.querySelector('.plan-flaeche').getBoundingClientRect();
  const b = { l: fl.left + ox + o.umriss.x1 * s, r: fl.left + ox + o.umriss.x2 * s, o: fl.top + oy - o.umriss.y2 * s, u: fl.top + oy - o.umriss.y1 * s };
  const sb = document.querySelector('.plan-steckbrief');
  if (sb.hidden) return { karte: false };
  const c = sb.getBoundingClientRect();
  const sx = Math.max(0, Math.min(b.r, c.right) - Math.max(b.l, c.left)), sy = Math.max(0, Math.min(b.u, c.bottom) - Math.max(b.o, c.top));
  return { karte: true, verdecktAnteil: Math.round((sx * sy) / ((b.r - b.l) * (b.u - b.o)) * 100) + ' %' };
}, [key, id]);

(async () => {
  const log = G.protokoll('p03-steckbrief-rueckt.txt');
  const browser = await G.starteBrowser();

  // A) Tipp aufs Haus, Steckbrief schließen (×), Handy drehen
  for (const [kurz, gedreht] of [['se', { w: 568, h: 320 }], ['se-quer', { w: 320, h: 568 }], ['i13-quer', { w: 390, h: 844 }], ['800x500', null]]) {
    const page = await G.neueSeite(browser, kurz);
    await G.tippePlanAnsehen(page, 'beispiel');
    await G.warte(2600); // Zoom-Hinweis abwarten
    log(`== ${kurz}: frisch geöffnet`, await lageGrundstueck(page));
    await G.tippeObjekt(page, 'beispiel', 'beispiel-1');
    log(`${kurz}: nach einem Tipp aufs Haus`, await lageGrundstueck(page));
    await G.foto(page, `p03-${kurz}-1-tipp-haus`);
    await G.tippeAuf(page, '.plan-steckbrief .plan-karte__zu');
    await G.warte(300);
    log(`${kurz}: Steckbrief mit × geschlossen`, await lageGrundstueck(page));
    await G.foto(page, `p03-${kurz}-2-steckbrief-zu`);
    if (gedreht) {
      await page.setViewportSize({ width: gedreht.w, height: gedreht.h });
      await G.warte(700);
      log(`${kurz}: Handy gedreht auf ${gedreht.w} × ${gedreht.h}`, await lageGrundstueck(page));
      await G.foto(page, `p03-${kurz}-3-gedreht`);
    }
    log(`${kurz}: Fehler ${JSON.stringify(page.fehler.filter((f) => !/GL Driver/.test(f)))}`);
    await page.context().close();
  }

  // B) Steckbrief offen, Handy drehen: liegt das gewählte Objekt unter der Karte?
  const objekte = [['beispiel-1', 'Haus'], ['beispiel-2', 'Garage'], ['beispiel-20', 'Hecke']];
  for (const [kurz, gedreht] of [['i13', { w: 844, h: 390 }], ['i13-quer', { w: 390, h: 844 }], ['se', { w: 568, h: 320 }]]) {
    for (const [id, name] of objekte) {
      const page = await G.neueSeite(browser, kurz);
      await G.tippePlanAnsehen(page, 'beispiel');
      await G.warte(2600);
      await G.tippeObjekt(page, 'beispiel', id);
      const vorher = await unterKarte(page, 'beispiel', id);
      const l1 = await lageGrundstueck(page);
      await page.setViewportSize({ width: gedreht.w, height: gedreht.h });
      await G.warte(700);
      const nachher = await unterKarte(page, 'beispiel', id);
      const l2 = await lageGrundstueck(page);
      log(`${kurz} → ${gedreht.w}×${gedreht.h}, ${name} gewählt: vor dem Drehen unter der Karte ${vorher.verdecktAnteil} (selbstVerschoben ${l1.selbstVerschoben}); nach dem Drehen ${nachher.karte ? nachher.verdecktAnteil : 'Karte zu'} (Lage ${l2.lage}, s ${l2.s} statt eingepasst ${l2.fitS}, außerhalb des freien Bereichs ${l2.ausserhalbFrei})`);
      if (nachher.karte && parseInt(nachher.verdecktAnteil, 10) > 0) await G.foto(page, `p03-dreh-${kurz}-${name}`);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
