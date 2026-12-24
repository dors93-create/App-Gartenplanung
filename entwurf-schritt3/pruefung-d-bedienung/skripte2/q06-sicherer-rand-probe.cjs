// q06 (Probe): Kann Chromium die sicheren Ränder eines iPhones (Notch,
// Home-Leiste) nachstellen? (CDP Emulation.setSafeAreaInsetsOverride)
const H = require('./hilfe.cjs');
(async () => {
  const browser = await H.starteBrowser();
  const page = await H.neueSeite(browser, 'i13');
  try {
    await page.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } });
    await H.warte(200);
    const v = await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:env(safe-area-inset-top,0px);left:0;width:1px;height:env(safe-area-inset-bottom,0px)'; document.body.append(d); const r = d.getBoundingClientRect(); d.remove(); return { oben: r.top, unten: r.height }; });
    console.log('setSafeAreaInsetsOverride geht:', JSON.stringify(v));
  } catch (e) {
    console.log('setSafeAreaInsetsOverride geht nicht:', e.message.split('\n')[0]);
  }
  await browser.close();
})();
