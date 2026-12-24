// q05b: Chromiums echter Barrierebaum (CDP Accessibility.getFullAXTree):
// Stehen die Etiketten im Plan-Bild (role="img") als eigene Textknoten
// darin, oder ist das Bild ein einziges Element mit Namen?
const H = require('./hilfe.cjs');
(async () => {
  const log = H.protokoll('q05b-ax-baum.txt');
  const browser = await H.starteBrowser();
  const page = await H.neueSeite(browser, 'i13');
  await H.tippePlanAnsehen(page, 'beispiel');
  await H.warte(2700);
  await page.cdp.send('Accessibility.enable');
  const { nodes } = await page.cdp.send('Accessibility.getFullAXTree');
  const nachId = new Map(nodes.map((n) => [n.nodeId, n]));
  const name = (n) => (n.name && n.name.value) || '';
  const rolle = (n) => (n.role && n.role.value) || '';
  const bilder = nodes.filter((n) => rolle(n) === 'image' && /Bestandsplan|Norden/.test(name(n)));
  for (const b of bilder) {
    const kinder = [];
    const lauf = (id, tiefe) => { const n = nachId.get(id); if (!n) return; if (!n.ignored) kinder.push(`${'  '.repeat(tiefe)}${rolle(n)} "${name(n).slice(0, 40)}"`); for (const k of n.childIds || []) lauf(k, tiefe + 1); };
    for (const k of b.childIds || []) lauf(k, 1);
    log(`Bild „${name(b)}“ – nicht ignorierte Knoten darunter: ${kinder.length}${kinder.length ? '\n' + kinder.slice(0, 12).join('\n') : ''}`);
  }
  await browser.close();
  log.speichere();
})();
