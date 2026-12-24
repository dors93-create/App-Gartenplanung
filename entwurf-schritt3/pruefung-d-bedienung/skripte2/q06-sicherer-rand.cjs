// q06: iPhone mit Notch und Home-Leiste (sichere Ränder nachgestellt über
// CDP Emulation.setSafeAreaInsetsOverride): iPhone 13 hochkant (oben 47,
// unten 34) und quer (links 47, rechts 47, unten 21). Liegen Knöpfe im
// sicheren Bereich? Ist das Grundstück frei? Verdecken Karten Knöpfe?
const H = require('./hilfe.cjs');

const PRUEFE = () => {
  const ins = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:env(safe-area-inset-left,0px);top:env(safe-area-inset-top,0px);right:env(safe-area-inset-right,0px);bottom:env(safe-area-inset-bottom,0px)'; document.body.append(d); const r = d.getBoundingClientRect(); d.remove(); return { l: r.left, o: r.top, r: innerWidth - r.right, u: innerHeight - r.bottom }; })();
  const knoepfe = [...document.querySelectorAll('#plan button')].filter((b) => !b.closest('[hidden]') && b.getClientRects().length);
  const probleme = [];
  for (const b of knoepfe) {
    const r = b.getBoundingClientRect();
    const name = (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 16);
    if (r.left < ins.l - 0.5 || r.top < ins.o - 0.5 || r.right > innerWidth - ins.r + 0.5 || r.bottom > innerHeight - ins.u + 0.5) probleme.push(`„${name}“ ragt in den unsicheren Rand (${Math.round(r.left)},${Math.round(r.top)}–${Math.round(r.right)},${Math.round(r.bottom)})`);
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!e || !(b === e || b.contains(e))) probleme.push(`„${name}“ verdeckt von ${e ? e.className || e.tagName : 'nichts'}`);
  }
  const z = window.planSeite.zustand();
  const g = z.grundstueckPx;
  const frei = { x1: z.frei.links, y1: z.frei.oben, x2: z.breite - z.frei.rechts, y2: z.hoehe - z.frei.unten };
  if (g.x1 < frei.x1 - 0.5 || g.y1 < frei.y1 - 0.5 || g.x2 > frei.x2 + 0.5 || g.y2 > frei.y2 + 0.5) probleme.push(`Grundstück ${JSON.stringify(g)} ragt aus dem freien Bereich ${JSON.stringify(frei)}`);
  if (g.x1 < ins.l || g.y1 < ins.o || g.x2 > innerWidth - ins.r || g.y2 > innerHeight - ins.u) probleme.push('Grundstück ragt in den unsicheren Rand');
  return { insets: ins, lage: z.lage, s: +z.ansicht.s.toFixed(2), probleme };
};

(async () => {
  const log = H.protokoll('q06-sicherer-rand.txt');
  const browser = await H.starteBrowser();
  for (const [kurz, insets] of [['i13', { top: 47, bottom: 34, left: 0, right: 0 }], ['i13-quer', { top: 0, bottom: 21, left: 47, right: 47 }]]) {
    for (const garten of ['beispiel', 'vorschlaege', 'leer']) {
      const page = await H.neueSeite(browser, kurz);
      await page.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
      await H.warte(200);
      await H.tippePlanAnsehen(page, garten);
      await H.warte(2700);
      let r = await page.evaluate(PRUEFE);
      log(`${page.L.name} mit sicheren Rändern ${JSON.stringify(r.insets)}, ${garten}: Lage ${r.lage}, s ${r.s} – ${r.probleme.length ? r.probleme.join(' | ') : 'alles frei'}`);
      await H.foto(page, `q06-${kurz}-${garten}-blatt`);
      if (garten === 'beispiel') {
        await H.tippeObjekt(page, garten, 'beispiel-1');
        r = await page.evaluate(PRUEFE);
        log(`  … Steckbrief (Haus) offen: ${r.probleme.length ? r.probleme.join(' | ') : 'alle Knöpfe antippbar'}`);
        await H.foto(page, `q06-${kurz}-${garten}-steckbrief`);
        await H.tippeAuf(page, '.plan-legendeknopf');
        await H.warte(300);
        r = await page.evaluate(PRUEFE);
        log(`  … Legende offen: ${r.probleme.length ? r.probleme.join(' | ') : 'alle Knöpfe antippbar'}`);
        await H.foto(page, `q06-${kurz}-${garten}-legende`);
      }
      if (page.fehler.length) log('  Fehler', page.fehler);
      await page.context().close();
    }
  }
  await browser.close();
  log.speichere();
})();
