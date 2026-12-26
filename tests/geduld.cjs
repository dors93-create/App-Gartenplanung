// Zeitgrenzen im Browser, die auch auf einem ausgelasteten Rechner stimmen –
// gemeinsame Helfer der Browser-Tests (tests/*.test.cjs).
//
// „Das Blatt ist nach 0,5 s fertig“, „beim Ziehen stockt nichts länger als
// 60 ms“: Gemessen wird mit der Uhr. Rechnen nebenher andere Programme – etwa
// zwei weitere Browser-Tests –, dauert alles länger, und die Prüfung
// scheitert, obwohl die App so schnell ist wie immer. Zwei Dinge helfen:
//
//   const { besterVersuch, gedraenge } = require('./geduld.cjs');
//
// 1. Mehrere Versuche, der beste zählt. Andere Programme können eine Messung
//    nur langsamer machen, nie schneller. Ist die App wirklich zu langsam,
//    hält kein Versuch die Grenze ein, und die Prüfung ist rot.
//
//      const m = await besterVersuch(async () => messeZug(page), (m) => m.pause <= 60);
//      pruefe('… ≤ 60 ms', m.pause <= 60);
//
// 2. Herausrechnen, was andere Programme gerade wegnehmen:
//
//      const eng = await gedraenge(page);      // 1 = der Rechner ist frei
//      const ms = (await messe(page)) / eng;
//
// Und umgekehrt – „solange das Kataster noch gefragt wird, sagt die Leiste
// …“: Dafür kam die nachgestellte Antwort früher eine feste Zeit später (0,6 s
// oder 3 s). Auf einem beschäftigten Rechner war sie dann manchmal schon da,
// bevor der Test hingesehen hatte. Mit einer Schranke kommt sie genau dann,
// wenn der Test sie freigibt:
//
//      dienst.schranke.zu();     // ab jetzt wartet jede Antwort des Dienstes
//      …tippen und nachsehen, was derweil zu sehen ist…
//      dienst.schranke.auf();    // jetzt kommt sie
//
// (Die Rechenzeiten der Tests ohne Browser misst rechenzeit.mjs. Und wer
// zweimal schnell tippt, nimmt tippen.cjs.)

/** Misst, bis ein Versuch gut ist, höchstens so oft; zurück kommt der letzte
 *  Versuch (der gute – oder, wenn keiner gut war, eben der letzte).
 *  messe(versuch) bekommt die Nummer des Versuchs, ab 1. Jeder Versuch, der
 *  nicht reicht, steht mit seinen Werten in der Ausgabe: Kommt das auch auf
 *  einem ruhigen Rechner vor, ist die App manchmal zu langsam. */
async function besterVersuch(messe, gut, hoechstens = 5) {
  let gemessen;
  for (let versuch = 1; versuch <= hoechstens; versuch++) {
    gemessen = await messe(versuch);
    if (gut(gemessen)) break;
    console.log(`  (Versuch ${versuch} von höchstens ${hoechstens} hält die Grenze nicht ein: ${JSON.stringify(gemessen)})`);
  }
  return gemessen;
}

/** Wie viel langsamer läuft diese Seite gerade, weil andere Programme
 *  rechnen? 1 heißt: gar nicht; 2: Sie bekommt nur die halbe Zeit.
 *  Gemessen wird an einer kleinen Rechnung, 60-mal hintereinander: Die
 *  schnellste zeigt, was der Rechner ungestört schafft, der Durchschnitt, was
 *  jetzt gerade übrig bleibt. Ein langsamer Rechner allein zählt nicht als
 *  Gedränge, und die kleinen Schwankungen auf einem ruhigen Rechner (bis zu
 *  einem Viertel) auch nicht: Dort gilt eine Zeitgrenze genau so, wie sie
 *  dasteht. */
const gedraenge = (page) => page.evaluate(() => {
  const rechne = () => { let s = 0; for (let i = 0; i < 400000; i++) s = (s * 31 + i) % 1000003; return s; };
  const zeiten = [];
  let summe = 0;
  for (let i = 0; i < 70; i++) {
    const t0 = performance.now();
    summe += rechne();
    if (i >= 10) zeiten.push(performance.now() - t0); // (die ersten zehn: warmlaufen)
  }
  window.__gedraenge = summe; // (sonst dürfte der Browser die Rechnung weglassen)
  const mal = zeiten.reduce((a, b) => a + b, 0) / zeiten.length / Math.min(...zeiten);
  return mal < 1.25 ? 1 : mal;
});

/** Eine Schranke für die Antworten eines nachgestellten Dienstes (anfangs
 *  offen). Der Nachbau wartet vor jeder Antwort auf `offen()`. */
function neueSchranke() {
  let wartend = null, oeffnen = null;
  return {
    zu() { if (!wartend) wartend = new Promise((weiter) => { oeffnen = weiter; }); },
    auf() { if (wartend) { oeffnen(); wartend = null; } },
    offen: async () => { if (wartend) await wartend; },
  };
}

module.exports = { besterVersuch, gedraenge, neueSchranke };
