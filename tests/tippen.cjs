// Zwei schnelle Tipps, Klicks oder Tastendrücke – gemeinsamer Helfer der
// Browser-Tests (tests/*.test.cjs).
//
// Ob die App zwei Tipps als Doppeltipp versteht, entscheidet sie nach der
// Zeit zwischen ihnen (beim Setzen von Bäumen höchstens 0,3 s, bei Knöpfen
// höchstens 0,5 s, …). Früher tippte der Test einfach zweimal: tippen, 0,1 s
// warten, tippen. War der Rechner ausgelastet oder zeichnete die Karte
// gerade, lagen die beiden Tipps für die App dann manchmal 0,6 s
// auseinander, und die Prüfung scheiterte, obwohl die App alles richtig
// machte. Ein echter Finger kennt das nicht: Bei ihm zählt, wann er das Glas
// berührt. Darum zweierlei:
//
// 1. Die ZEITPUNKTE der beiden Tipps geben wir dem Browser selbst vor (über
//    sein Prüf-Protokoll, CDP: „timestamp“, in Sekunden). Für die App liegen
//    sie so immer genau `abstand` Millisekunden auseinander.
// 2. Die UHR DER SEITE wartet auf den zweiten Tipp: Einige Sperren der App
//    fragen nicht den Tipp, sondern die Uhr – etwa „nach dem Öffnen zoomt die
//    Karte 0,4 s lang nicht“. Darum läuft die Uhr der Seite nach dem ersten
//    Tipp nur bis zum Zeitpunkt des zweiten und bleibt dort stehen, bis die
//    Seite ihn verarbeitet hat (danach geht sie wieder richtig). Ebenso die
//    Wecker (setTimeout): Was erst nach dem zweiten Tipp an der Reihe wäre,
//    kommt auch erst danach. So geht es auf dem langsamsten Rechner zu wie
//    auf einem schnellen – eine zu kurze Sperre fällt trotzdem auf.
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
//                   Knopf verschwunden oder der Editor da ist – das darf auch
//                   länger dauern: Für die App bleibt es bei `abstand`
//       nachsehen   eine Funktion, die nachsieht, was kurz nach dem zweiten
//                   Tipp zu sehen ist – auch das in aller Ruhe: Die Uhr der
//                   Seite steht dafür noch einmal still, und zwar `nach`
//                   Millisekunden nach dem zweiten Tipp (sonst 0). Was sie
//                   zurückgibt, gibt auch doppeltipp() zurück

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

// Die Uhr der Seite: Ab dem ersten Tipp läuft sie bis zum Zeitpunkt des
// zweiten („halt“) und bleibt dort stehen, bis uhrWeiter sie freigibt.
const uhrAnhalten = (page, abstand) => page.evaluate((abstand) => {
  const echteUhr = performance.now.bind(performance), echterWecker = window.setTimeout;
  const warteEcht = (ms) => new Promise((weiter) => echterWecker(weiter, ms));
  let halt = Infinity, zweiter = Infinity, verarbeitet;
  const zweiterKlick = new Promise((weiter) => { verarbeitet = weiter; });
  const erster = (e) => { if (halt === Infinity) halt = zweiter = e.timeStamp + abstand; };
  const klick = (e) => { if (e.timeStamp >= zweiter - 1) verarbeitet(); };
  const arten = ['touchstart', 'mousedown', 'keydown'];
  for (const art of arten) window.addEventListener(art, erster, true);
  window.addEventListener('click', klick, true);

  performance.now = () => Math.min(echteUhr(), halt);
  window.setTimeout = (was, ms = 0, ...mit) => {
    const faellig = performance.now() + ms;
    if (faellig <= halt) return echterWecker(was, ms, ...mit);
    // Erst später fällig, als die Uhr geht: immer wieder nachsehen, ob es so
    // weit ist. (Mit setInterval, damit clearTimeout den Wecker abstellen
    // kann.)
    const nummer = setInterval(() => {
      if (performance.now() >= faellig) { clearInterval(nummer); was(...mit); }
    }, 5);
    return nummer;
  };

  // Hat die Seite den zweiten Tipp verarbeitet? (Den „click“ eines
  // Fingertipps meldet ihr der Browser erst einen Augenblick nach dem Ende
  // der Berührung – und nicht nach jedem Tipp.)
  const zweiterFertig = async () => { await Promise.race([zweiterKlick, warteEcht(300)]); await warteEcht(0); };
  window.tippUhr = {
    // Die Uhr noch `ms` weitergehen lassen, dann steht sie wieder.
    noch: async (ms) => {
      await zweiterFertig();
      halt = zweiter + ms;
      while (echteUhr() < halt) await warteEcht(5);
      await warteEcht(20); // (die Wecker, die bis dahin fällig sind)
    },
    // Ab jetzt geht sie wieder richtig.
    weiter: async () => {
      await zweiterFertig();
      delete performance.now;
      window.setTimeout = echterWecker;
      for (const art of arten) window.removeEventListener(art, erster, true);
      window.removeEventListener('click', klick, true);
    },
  };
}, abstand);
const uhrNoch = (page, ms) => page.evaluate((ms) => window.tippUhr.noch(ms), ms);
const uhrWeiter = (page) => page.evaluate(() => window.tippUhr.weiter());

async function zweimal(page, einmal, wo, { abstand = 130, dann = null, dazwischen = null, nach = 0, nachsehen = null } = {}) {
  const erste = await stelle(page, wo);
  const cdp = await page.context().newCDPSession(page);
  await uhrAnhalten(page, abstand);
  try {
    const beginn = Date.now();
    await einmal(cdp, erste, beginn / 1000, 1);
    if (dazwischen) await dazwischen();
    const zweite = dann === null ? erste : await stelle(page, dann);
    // Den zweiten Tipp nie früher schicken, als er für die App gelten soll:
    // Einen Zeitpunkt in der Zukunft nimmt sie nicht an.
    await warte(beginn + abstand - Date.now());
    const nah = Math.hypot(zweite[0] - erste[0], zweite[1] - erste[1]) <= BROWSER_DOPPELKLICK_PX;
    await einmal(cdp, zweite, (beginn + abstand) / 1000, nah ? 2 : 1);
    if (!nachsehen) return undefined;
    await uhrNoch(page, nach);
    return await nachsehen();
  } finally {
    // (Ist die Seite inzwischen eine andere, hat sie ohnehin eine neue Uhr.)
    await uhrWeiter(page).catch(() => {});
    await cdp.detach().catch(() => {});
  }
}

/** Zweimal schnell mit dem Finger tippen (nur auf Seiten mit Touch). */
const doppeltipp = (page, wo, wie) => zweimal(page, finger, wo, wie);

/** Zweimal schnell mit der Maus klicken. */
const doppelklick = (page, wo, wie) => zweimal(page, maus, wo, wie);

/** Zweimal schnell dieselbe Taste drücken (sie gilt dem Element mit Fokus). */
const zweimalTaste = (page, name, { abstand = 130 } = {}) => zweimal(page, (cdp, _, zeit) => taste(cdp, name, zeit), [0, 0], { abstand });

module.exports = { doppeltipp, doppelklick, zweimalTaste };
