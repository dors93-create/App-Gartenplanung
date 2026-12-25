// Zwei schnelle Tipps, Klicks oder Tastendrücke – gemeinsamer Helfer der
// Browser-Tests (tests/*.test.cjs).
//
// Ob die App zwei Tipps als Doppeltipp versteht, entscheidet sie nach der
// Zeit zwischen ihnen (beim Setzen von Bäumen höchstens 0,3 s, bei Knöpfen
// höchstens 0,5 s, …). Früher tippte der Test einfach zweimal: tippen, 0,1 s
// warten, tippen. Den Zeitpunkt trug dabei der Browser ein – und zwar erst,
// wenn der Tipp bei ihm ankam. War der Rechner ausgelastet oder zeichnete die
// Karte gerade, lagen die beiden Tipps für die App dann manchmal 0,6 s
// auseinander, und die Prüfung scheiterte, obwohl die App alles richtig
// machte. Ein echter Finger kennt das nicht: Bei ihm zählt, wann er das Glas
// berührt.
//
// Darum geben wir dem Browser die Zeitpunkte hier selbst vor (über sein
// Prüf-Protokoll, CDP: „timestamp“, in Sekunden). Für die App liegen die
// beiden Tipps so immer genau `abstand` Millisekunden auseinander.
//
//   const { doppeltipp, doppelklick, zweimalTaste } = require('./tippen.cjs');
//   await doppeltipp(page, [120, 300]);                   // Finger, 0,13 s
//   await doppeltipp(page, [120, 300], { abstand: 90, dann: [130, 300] });
//   await doppelklick(page, '#ed-confirm');               // Maus, auf einen Knopf
//   await zweimalTaste(page, 'Enter', { abstand: 60 });
//
// Wo?   [x, y] oder { x, y } in Bildpunkten – oder ein Selektor: die Mitte
//       des Elements (es muss zu sehen, nicht gesperrt und nicht verdeckt sein)
// Wie?  abstand     Millisekunden zwischen beiden (sonst 130)
//       dann        wohin der zweite geht, wenn nicht auf dieselbe Stelle
//                   (ein Selektor wird erst nach dem ersten Tipp gesucht)
//       dazwischen  was nach dem ersten geschehen soll, etwa warten, bis ein
//                   Knopf verschwunden ist – das darf auch länger dauern: Für
//                   die App bleibt es bei `abstand`
//       ab          siehe „rechtzeitig“
//
// RECHTZEITIG: Einige Sperren der App laufen nach der echten Uhr – etwa „nach
// dem Öffnen zoomt die Karte 0,4 s lang nicht“. Verarbeitet die Seite den
// zweiten Tipp auf einem ausgelasteten Rechner erst danach, ist die Sperre
// schon vorbei, und der Versuch sagt nichts über die App. Darum geben die
// Helfer zurück, wie lange es wirklich gedauert hat: { ms }, vom ersten Tipp
// (mit `ab`: ab dem Erscheinen dieses Elements), bis die Seite den zweiten
// verarbeitet hat. `rechtzeitig` wiederholt einen solchen Versuch:
//
//   await rechtzeitig(500, async () => {
//     …alles von vorn vorbereiten…
//     return doppeltipp(page, schild);
//   });

const warte = (ms) => new Promise((weiter) => setTimeout(weiter, ms));

// So nah muss der zweite Klick am ersten liegen, damit der Browser selbst
// daraus einen Doppelklick macht (Bildpunkte).
const BROWSER_DOPPELKLICK_PX = 4;

/** Wohin? Die Stelle in Bildpunkten, [x, y]. */
async function stelle(page, wo) {
  if (Array.isArray(wo)) return wo;
  if (typeof wo !== 'string') return [wo.x, wo.y];
  const gefunden = await page.waitForFunction((sel) => {
    const e = document.querySelector(sel);
    if (!e || e.disabled || !e.getClientRects().length) return null;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const oben = document.elementFromPoint(x, y);
    return oben && (oben === e || e.contains(oben)) ? [x, y] : null;
  }, wo, { timeout: 5000 }).catch(() => { throw new Error(`nicht anzutippen (fehlt, gesperrt oder verdeckt): ${wo}`); });
  return gefunden.jsonValue();
}

// Ein einzelner Tipp mit dem Finger, ein Klick mit der Maus, ein Druck auf
// eine Taste – je mit vorgegebenem Zeitpunkt (Sekunden seit 1970).
async function finger(cdp, [x, y], zeit) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp: zeit });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: zeit });
}
async function maus(cdp, [x, y], zeit, anzahl) {
  const teil = (type, mehr) => cdp.send('Input.dispatchMouseEvent', { type, x, y, timestamp: zeit, ...mehr });
  await teil('mouseMoved', {});
  await teil('mousePressed', { button: 'left', buttons: 1, clickCount: anzahl });
  await teil('mouseReleased', { button: 'left', buttons: 0, clickCount: anzahl });
}
// (Nur die Tasten, die die Tests brauchen: Nummer der Taste und ihr Zeichen.)
const TASTEN = { Enter: [13, '\r'], ' ': [32, ' '] };
async function taste(cdp, name, zeit) {
  const [windowsVirtualKeyCode, text] = TASTEN[name];
  const was = { key: name, code: name === ' ' ? 'Space' : name, windowsVirtualKeyCode, timestamp: zeit };
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', text, unmodifiedText: text, ...was });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...was });
}

// Eine Stoppuhr in der Seite: Sie merkt sich den Zeitpunkt des ersten Tipps,
// wann das Element `ab` erschienen ist, und wann die Seite zuletzt einen Tipp
// verarbeitet hat.
const uhrStellen = (page, ab) => page.evaluate((sel) => {
  const uhr = { erster: null, erschienen: null, zuletzt: null };
  const merke = (e) => { if (uhr.erster === null) uhr.erster = e.timeStamp; uhr.zuletzt = performance.now(); };
  const arten = ['touchend', 'mouseup', 'keyup', 'click', 'dblclick'];
  for (const art of arten) window.addEventListener(art, merke, true);
  const element = sel && document.querySelector(sel);
  const beobachter = new MutationObserver(() => { if (uhr.erschienen === null && !element.hidden) uhr.erschienen = performance.now(); });
  if (element) beobachter.observe(element, { attributes: true, attributeFilter: ['hidden'] });
  uhr.halt = () => { for (const art of arten) window.removeEventListener(art, merke, true); beobachter.disconnect(); };
  window.tippUhr = uhr;
}, ab);
// Abgelesen wird sie nach dem nächsten Bild: Den „click“ eines Fingertipps
// meldet der Browser der Seite einen Augenblick nach dem Ende der Berührung.
const uhrAblesen = (page) => page.evaluate(() => new Promise((weiter) => {
  requestAnimationFrame(() => {
    const uhr = window.tippUhr; uhr.halt();
    weiter(Math.round(uhr.zuletzt - (uhr.erschienen === null ? uhr.erster : uhr.erschienen)));
  });
}));

async function zweimal(page, einmal, wo, { abstand = 130, dann = null, dazwischen = null, ab = null } = {}) {
  const erste = await stelle(page, wo);
  const cdp = await page.context().newCDPSession(page);
  try {
    await uhrStellen(page, ab);
    const beginn = Date.now();
    await einmal(cdp, erste, beginn / 1000, 1);
    if (dazwischen) await dazwischen();
    const zweite = dann === null ? erste : await stelle(page, dann);
    // Den zweiten Tipp nie früher schicken, als er für die App gelten soll:
    // Einen Zeitpunkt in der Zukunft nimmt sie nicht an.
    await warte(beginn + abstand - Date.now());
    const nah = Math.hypot(zweite[0] - erste[0], zweite[1] - erste[1]) <= BROWSER_DOPPELKLICK_PX;
    await einmal(cdp, zweite, (beginn + abstand) / 1000, nah ? 2 : 1);
    return { ms: await uhrAblesen(page) };
  } finally {
    await cdp.detach().catch(() => {});
  }
}

/** Zweimal schnell mit dem Finger tippen (nur auf Seiten mit Touch). */
const doppeltipp = (page, wo, wie) => zweimal(page, finger, wo, wie);

/** Zweimal schnell mit der Maus klicken. */
const doppelklick = (page, wo, wie) => zweimal(page, maus, wo, wie);

/** Zweimal schnell dieselbe Taste drücken (sie gilt dem Element mit Fokus). */
const zweimalTaste = (page, name, { abstand = 130 } = {}) => zweimal(page, (cdp, _, zeit) => taste(cdp, name, zeit), [0, 0], { abstand });

/**
 * Wiederholt einen Versuch, bis die Seite den zweiten Tipp binnen `frist`
 * Millisekunden verarbeitet hat – höchstens fünfmal, dann ist die Prüfung rot
 * (siehe RECHTZEITIG oben). Wiederholt wird NUR, wenn der Rechner zu langsam
 * war – nie, weil das Ergebnis nicht gefällt. `versuch(nr)` bereitet alles von
 * vorn vor und gibt zurück, was der Helfer zurückgibt.
 */
async function rechtzeitig(frist, versuch, hoechstens = 5) {
  const dauern = [];
  while (dauern.length < hoechstens) {
    const { ms } = await versuch(dauern.length + 1);
    if (ms < frist) return { ms };
    dauern.push(ms);
  }
  throw new Error(`Der Rechner ist zu langsam: Den zweiten Tipp verarbeitete die Seite erst nach ${dauern.join(', ')} ms (nötig: unter ${frist})`);
}

module.exports = { doppeltipp, doppelklick, zweimalTaste, rechtzeitig };
