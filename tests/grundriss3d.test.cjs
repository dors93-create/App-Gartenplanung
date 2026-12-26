// =========================================================================
// Browser-Test „Obergeschoss in 3D“ (public/grundriss-3d.html)
// -------------------------------------------------------------------------
// Prüft am Desktop und im Handy-Format: Die Szene wird gezeichnet, jeder
// Raum hat Möbel und jedes Möbelstück steht in seinem Raum, nichts ragt
// durchs Dach, die drei Ansichten (Offen / Mit Dach / Grundriss), die
// beiden Ebenen (1. OG und DG mit Empore), das Dachfenster im Bad, der
// Abstellraum (Tür an der gebauten Stelle, alles Gewünschte untergebracht,
// im Alltag geschlossen, Innenleben und Wäscheständer per Umschalter, beim
// Öffnen stößt nichts an)
// samt Planungsmappe (abstellraum-planung.html, gleiche Maße wie im Modell),
// Raumwahl mit Infokarte, Antippen eines Möbelstücks und der Rundgang.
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
  const neueSeiteMappe = async () => {
    const m = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    m.on('pageerror', e => fehler.push('mappe PAGEERROR: ' + e.message));
    m.on('console', x => { if (x.type() === 'error') fehler.push('mappe CONSOLE: ' + x.text()); });
    await m.goto(URL_SEITE.replace('grundriss-3d.html', 'abstellraum-planung.html'));
    await m.waitForFunction(() => window.planung);
    return m;
  };
  const sichtbar = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.closest('[hidden]') && getComputedStyle(e).display !== 'none'; }, sel);

  // ---------------- Desktop ----------------
  const p = await neueSeite('desktop', { viewport: { width: 1280, height: 800 } });
  let z = await p.evaluate(() => grundriss3d.zustand());
  pruef('Szene wird gezeichnet (viele Dreiecke)', z.dreiecke > 20000, z);
  pruef('Start in der Ansicht „Offen“ im 1. OG, ohne Dach und ohne Empore', z.modus === 'offen' && z.etage === 'og' && !z.dach && !z.empore, z);

  const raeume = await p.evaluate(() => grundriss3d.RAEUME.map(r => ({ id: r.id, name: r.name, ebene: r.ebene, moebel: r.moebel.length })));
  pruef('zehn Räume: neun im 1. OG (inkl. Treppenhaus und Loggia), die Empore im DG',
    raeume.length === 10 && raeume.filter(r => r.ebene === 'og').length === 9 && raeume.find(r => r.id === 'empore')?.ebene === 'dg', raeume);
  pruef('jeder Raum hat mindestens ein Möbelstück', raeume.every(r => r.moebel > 0), raeume.filter(r => !r.moebel));
  pruef('Raumliste unten zeigt die neun Räume des 1. OG', (await p.locator('.chip:not([hidden])').count()) === 9);
  pruef('Raumnamen schweben in der Szene', (await p.locator('.schild').count()) === 10 && await sichtbar(p, '#beschriftungen'));

  // Fehler, der einmal da war: Der Boden flackerte. Fußböden lagen nur 3 mm über
  // der Rohdecke und Teppiche steckten halb im Boden; die Grafikkarte konnte die
  // Flächen nicht sicher trennen (besonders auf dem Handy).
  pruef('gegen Flackern: genauer Tiefenpuffer und ausreichender Nahbereich', z.logTiefe === true && z.nah >= 0.05, z);
  const hoehen = await p.evaluate(() => grundriss3d.hoehen());
  pruef('jeder Fußboden liegt mindestens 8 mm über seiner Rohdecke',
    hoehen.boeden.every(b => b.y - b.ueber >= 0.008), hoehen.boeden);
  pruef('jeder Teppich liegt auf dem Fußboden, nicht darin',
    hoehen.teppiche.length >= 5 && hoehen.teppiche.every(t => t.unten >= hoehen.boeden.find(b => b.id === t.raumId).y + 0.001), hoehen.teppiche);

  // Nichts ragt durchs Dach: jedes Teil jedes Möbelstücks bleibt unter der
  // Dachschräge (bzw. Gaubendecke) – wichtig vor allem auf der Empore.
  const durchsDachMoebel = await p.evaluate(() => {
    const g = grundriss3d;
    return g.moebelTeile().filter(t => t.raumId !== 'loggia').filter(t =>
      t.y1 > Math.min(g.raumHoehe(t.x0, t.x1, t.z0), g.raumHoehe(t.x0, t.x1, t.z1)) + 0.01)
      .map(t => ({ name: t.name, y1: +t.y1.toFixed(3), z0: +t.z0.toFixed(2), z1: +t.z1.toFixed(2) }));
  });
  pruef('kein Möbelstück ragt durchs Dach', durchsDachMoebel.length === 0, durchsDachMoebel.slice(0, 6));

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

  // Abstellraum (Abst. 2/1): Fehler, der einmal da war – die Tür lag laut Plan
  // gegenüber der Wohnungstür. Gebaut ist sie daneben, im Nordteil der Wand;
  // wo sie im Plan steht, sitzt der Heizkreisverteiler.
  const abst = await p.evaluate(() => {
    const g = grundriss3d;
    const wand = g.WAENDE.find(w => w.x0 === 2.06 && w.z0 === 4.585);
    const tueren = wand.oeff.filter(o => o.art === 'tuer' && o.von > 5.9);
    const teile = g.moebelTeile();
    const imFlurVorDerTuer = teile.filter(t => t.raumId === 'flur' && t.x0 < 2.95 && t.z0 < 6.83 && t.z1 > 6.07).map(t => t.name);
    const namen = [...new Set(teile.filter(t => t.raumId === 'abst1').map(t => t.name))];
    // Verteiler und Stromkasten: man muss selten hin, im Notfall aber schnell. Davor
    // stehen nur Schränke mit Revisionstüren (Pos. 12 unten, Pos. 7 oben), sonst nichts.
    const imAbst = t => t.raumId === 'abst1' && !/Bestand|Bügelbrett/.test(t.name);
    // (der kompakte Luftentfeuchter steht in der offenen Nische, aber nicht vor den Kästen)
    const vorDenKaesten = [...new Set(teile.filter(t => imAbst(t) && t.x1 > 1.6 && t.z1 > 7.135 && t.y0 < 1.25
      && !/Revisionstüren|Luftentfeuchter/.test(t.name)).map(t => t.name))];
    // offene Nische für den Router zwischen Unterschrank und Hängeschrank (WLAN)
    const inDerNische = [...new Set(teile.filter(t => imAbst(t) && t.x1 > 1.84 && t.z1 > 7.135
      && t.y1 > 0.92 && t.y0 < 1.28 && !/Luftentfeuchter/.test(t.name)).map(t => t.name))];
    // der Luftentfeuchter steht in der Nische auf dem Unterschrank: nicht vor dem Router,
    // nicht vor dem Kabelkanal des Stromkastens, nicht auf dem Boden (dort fährt der Saugroboter)
    const lf = teile.filter(t => /Luftentfeuchter/.test(t.name));
    const luftentfeuchter = { x0: Math.min(...lf.map(t => t.x0)), z0: Math.min(...lf.map(t => t.z0)),
      z1: Math.max(...lf.map(t => t.z1)), y0: Math.min(...lf.map(t => t.y0)), y1: Math.max(...lf.map(t => t.y1)) };
    // der Gang vor den Schränken der Flurwand bleibt frei
    const imGang = [...new Set(teile.filter(t => imAbst(t) && t.x1 > 1.6 && t.x0 < 1.79 && t.z1 > 7.135 && t.y0 < 1.25).map(t => t.name))];
    // unter der Empore ist die Decke 2,50 m hoch: nichts darf hineinragen
    const durchDecke = teile.filter(t => t.y1 > g.DECKE_OG + 0.001 && t.y0 < g.DECKE_OG
      && g.innen((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2, g.EMPORE_DECKE)).map(t => t.name);
    return { tueren, imFlurVorDerTuer, namen, vorDenKaesten, inDerNische, imGang, luftentfeuchter, durchDecke: [...new Set(durchDecke)] };
  });
  pruef('Abstellraum: genau eine Tür, im Nordteil neben (nicht gegenüber) der Wohnungstür',
    abst.tueren.length === 1 && abst.tueren[0].von >= 5.97 && abst.tueren[0].bis <= 7.0, abst.tueren);
  pruef('Abstellraum: im Flur steht nichts vor der Tür (sie schlägt nach außen auf)', abst.imFlurVorDerTuer.length === 0, abst.imFlurVorDerTuer);
  const gewuenscht = [/Wasch-Trocken-Säule/, /Ausziehbrett/, /Waschmittel/, /2 Wäschekörbe/, /Bügelbrett/, /Getränkekisten/,
                      /Schuh/, /Wäscheständer/, /Akkusauger/, /Koffer/, /Klopapier/, /Küchenrolle/, /Besen/,
                      /Heizkreisverteiler/, /Stromkasten/, /Saugroboter/];
  pruef('Abstellraum: alles Gewünschte ist untergebracht', gewuenscht.every(m => abst.namen.some(n => m.test(n))),
    { fehlt: gewuenscht.filter(m => !abst.namen.some(n => m.test(n))).map(String), namen: abst.namen });
  pruef('Abstellraum: vor Verteiler und Stromkasten nur Schränke mit Revisionstüren', abst.vorDenKaesten.length === 0, abst.vorDenKaesten);
  pruef('Abstellraum: offene Nische für den Router bleibt frei', abst.inDerNische.length === 0, abst.inDerNische);
  const lf = abst.luftentfeuchter;
  pruef('Abstellraum: Luftentfeuchter in der Nische neben (nicht vor) Router und Kabelkanal',
    lf.x0 > 1.84 && lf.y0 >= 0.9 && lf.y1 < 1.30 && lf.z0 > 7.135 && lf.z1 < 7.62, lf);
  pruef('Abstellraum: der Gang vor den Schränken der Flurwand bleibt frei', abst.imGang.length === 0, abst.imGang);
  pruef('kein Möbelstück ragt in die Decke unter der Empore', abst.durchDecke.length === 0, abst.durchDecke);

  // Wunsch: geschlossener Look. Im Alltag sind alle Fronten zu; Innenleben und
  // Wäscheständer zeigt der Umschalter in der Infokarte.
  const hwr = await p.evaluate(() => {
    const g = grundriss3d;
    const teile = () => g.moebelTeile().filter(t => t.raumId === 'abst1');
    const da = (t, z) => t.zustand === null || t.zustand.split(' ').includes(z);
    const start = { zustand: g.zustand().innenleben,
                    falsch: teile().filter(t => t.sichtbar !== da(t, 'zu')).map(t => t.name + ' ' + t.zustand) };
    // freier Gang zwischen den geschlossenen Schränken (der Luftentfeuchter steht am Ende des Gangs)
    const fest = teile().filter(t => t.sichtbar && !/Bestand|Luftentfeuchter/.test(t.name));
    const west = Math.max(...fest.filter(t => t.x0 < 1.2).map(t => t.x1));
    const ost = Math.min(...fest.filter(t => t.x1 > 1.2).map(t => t.x0));
    // In jedem Zustand darf nichts aneinanderstoßen: Auszüge, Türen, Bügelbrett und
    // Wäscheständer gegen alles, was dann sonst im Raum steht (das Bügelbrett liegt
    // auf seiner Schublade in Pos. 2 – dieses Paar gehört zusammen).
    const stoesse = {};
    for (const z of ['zu', 'auf', 'trocknen']) {
      const ts = teile().filter(t => da(t, z));
      const beweglich = ts.filter(t => t.zustand !== null);
      const liste = new Set();
      for (const a of beweglich) for (const b of ts) {
        if (a.name === b.name || (/^Pos\. 2a? /.test(a.name) && /^Pos\. 2a? /.test(b.name))) continue;
        const ueber = k => Math.min(a[k + '1'], b[k + '1']) - Math.max(a[k + '0'], b[k + '0']);
        if (ueber('x') > 0.002 && ueber('y') > 0.002 && ueber('z') > 0.002) liste.add(a.name.slice(0, 8) + ' ↔ ' + b.name.slice(0, 8));
      }
      stoesse[z] = [...liste];
    }
    return { start, gang: +(ost - west).toFixed(3), stoesse };
  });
  pruef('Abstellraum: im Alltag sind alle Fronten zu (geschlossener Look)', hwr.start.zustand === 'zu' && hwr.start.falsch.length === 0, hwr.start);
  pruef('Abstellraum: zwischen den geschlossenen Schränken bleiben mindestens 80 cm Gang (auch an den Griffen)', hwr.gang >= 0.80, hwr.gang);
  pruef('Abstellraum: beim Öffnen stößt nichts an (Fronten zu, Innenleben, Wäscheständer)',
    Object.values(hwr.stoesse).every(l => l.length === 0), hwr.stoesse);
  // Vorbilder: Bügelbrett aus der Schublade, Wäscheständer zum Ausziehen und Kippen, Roboter-Parkplatz
  const vorbild = await p.evaluate(() => {
    const teile = grundriss3d.moebelTeile().filter(t => t.raumId === 'abst1');
    const von = (name, z) => teile.filter(t => t.name.startsWith(name) && t.zustand === z);
    const huelle = ts => ({ x0: Math.min(...ts.map(t => t.x0)), x1: Math.max(...ts.map(t => t.x1)), y0: Math.min(...ts.map(t => t.y0)),
                            y1: Math.max(...ts.map(t => t.y1)), z0: Math.min(...ts.map(t => t.z0)), z1: Math.max(...ts.map(t => t.z1)) });
    // das Bügelbrett ist der höchste Teil, der aus Pos. 2 weit herausragt
    const brett = huelle(von('Pos. 2 ', 'auf').filter(t => t.x1 > 1.3 && t.y1 < 1.2));
    const fluegel = huelle(von('Pos. 3 ', 'trocknen').filter(t => t.y1 - t.y0 < 0.03));
    const waesche = huelle(von('Pos. 3 ', 'trocknen'));
    // vor der Roboter-Nische (Pos. 5, bis 50 cm hoch) muss der Boden frei sein – in jedem Zustand
    const nische = huelle(teile.filter(t => t.name.startsWith('Pos. 5 ') && t.zustand === null && t.y1 < 0.2));
    const imWeg = [...new Set(teile.filter(t => !t.name.startsWith('Pos. 5 ') && t.y0 < 0.15 && t.x1 > 0.92
      && t.x0 < 1.8 && t.z1 > 7.82 && t.z0 < 8.28).map(t => t.name))];
    return { brett, fluegel, waesche, nische, imWeg };
  });
  pruef('Bügelbrett aus der Schublade: Arbeitshöhe 88–95 cm, ragt in den Gang, ohne die Flurwand-Schränke zu berühren',
    vorbild.brett.y1 >= 0.88 && vorbild.brett.y1 <= 0.95 && vorbild.brett.x1 > 1.5 && vorbild.brett.x1 < 1.80, vorbild.brett);
  pruef('Wäscheständer: Flügel waagerecht auf ca. 95 cm, beidseitig, Wäsche hängt frei über dem Boden',
    Math.abs(vorbild.fluegel.y0 - 0.95) < 0.03 && vorbild.fluegel.z1 - vorbild.fluegel.z0 > 1.0 && vorbild.waesche.y0 > 0.4, vorbild);
  pruef('Saugroboter: Station in der Nische, davor bleibt der Boden frei', vorbild.nische.z0 > 7.8 && vorbild.imWeg.length === 0, vorbild);
  // Umschalter in der Infokarte: nur im Abstellraum, drei Zustände
  await p.evaluate(() => grundriss3d.waehleRaum('abst1'));
  await p.waitForTimeout(300);
  const umschalterDa = await sichtbar(p, '#schraenke');
  await p.click('#schraenke [data-hwr="auf"]');
  const nachAuf = await p.evaluate(() => ({ z: grundriss3d.zustand().innenleben,
    sichtbarAuf: grundriss3d.moebelTeile().filter(t => t.raumId === 'abst1' && t.zustand === 'auf' && t.sichtbar).length,
    gedrueckt: document.querySelector('#schraenke [aria-pressed="true"]').dataset.hwr }));
  await p.click('#schraenke [data-hwr="trocknen"]');
  const nachTrocknen = await p.evaluate(() => ({ z: grundriss3d.zustand().innenleben,
    staender: grundriss3d.moebelTeile().filter(t => t.zustand === 'trocknen' && t.sichtbar).length,
    offen: grundriss3d.moebelTeile().filter(t => t.zustand === 'auf' && t.sichtbar).length }));
  await p.click('#schraenke [data-hwr="zu"]');
  const nachZu = await p.evaluate(() => grundriss3d.zustand().innenleben);
  await p.evaluate(() => grundriss3d.waehleRaum('bad'));
  await p.waitForTimeout(300);
  const umschalterImBad = await sichtbar(p, '#schraenke');
  await p.evaluate(() => grundriss3d.waehleRaum(null));
  pruef('Abstellraum: Umschalter „Fronten zu / Innenleben / Wäscheständer“ wirkt (und nur dort)',
    umschalterDa && !umschalterImBad && nachAuf.z === 'auf' && nachAuf.sichtbarAuf > 50 && nachAuf.gedrueckt === 'auf'
    && nachTrocknen.z === 'trocknen' && nachTrocknen.staender > 5 && nachTrocknen.offen === 0 && nachZu === 'zu',
    { umschalterDa, umschalterImBad, nachAuf, nachTrocknen, nachZu });

  // Planungsmappe des Abstellraums (wie vom Küchenstudio): gleiche Maße wie im 3D-Modell
  const teileAbst = await p.evaluate(() => grundriss3d.moebelTeile().filter(t => t.raumId === 'abst1'));
  const mappe = await neueSeiteMappe();
  const planung = await mappe.evaluate(() => ({
    POS: window.planung.POS,
    zeilen: document.querySelectorAll('#liste tr').length,
    zeichnungen: [...document.querySelectorAll('svg.zeichnung')].map(s => ({ id: s.id, teile: s.querySelectorAll('rect,line,path,circle').length })),
    bilder: [...document.querySelectorAll('.bilder img')].map(i => i.getAttribute('src'))
  }));
  pruef('Planungsmappe: Positionsliste vollständig', planung.zeilen === planung.POS.length && planung.POS.length >= 14, planung.zeilen);
  pruef('Planungsmappe: Grundriss und vier Wandansichten sind gezeichnet',
    planung.zeichnungen.length === 5 && planung.zeichnungen.every(z => z.teile > 20), planung.zeichnungen);
  const bilderDa = await mappe.evaluate(async srcs => (await Promise.all(srcs.map(s => fetch(s).then(r => r.ok && r.headers.get('content-type').includes('image'))))).every(Boolean), planung.bilder);
  pruef('Planungsmappe: die sechs Ansichten (Bilder) sind vorhanden', planung.bilder.length === 6 && bilderDa, planung.bilder);
  const abweichung = [];
  for (const pos of planung.POS.filter(q => q.x0 != null && q.modell)) {
    // die Mappe bemaßt die geschlossenen Schränke (Auszüge, Brett und Flügel stehen nur offen vor)
    const ts = teileAbst.filter(t => t.name.startsWith(pos.modell) && (t.zustand === null || t.zustand.split(' ').includes('zu')));
    if (!ts.length) { abweichung.push({ pos: pos.nr, fehlt: true }); continue; }
    const cm = v => Math.round(v * 1000) / 10;
    const ist = { y0: cm(Math.min(...ts.map(t => t.z0)) - 5.97), y1: cm(Math.max(...ts.map(t => t.z1)) - 5.97),
                  x0: cm(Math.min(...ts.map(t => t.x0)) - 0.30), x1: cm(Math.max(...ts.map(t => t.x1)) - 0.30),
                  oben: cm(Math.max(...ts.map(t => t.y1))) };
    // an den Wänden zählt die Lage entlang der Wand (Auszüge und Griffe stehen vor), sonst auch quer dazu
    const pruefe = ['y0', 'y1', 'oben', ...(['W', 'O'].includes(pos.wand) ? [] : ['x0', 'x1'])];
    const falsch = pruefe.filter(k => Math.abs(ist[k] - pos[k]) > 2);
    if (falsch.length) abweichung.push({ pos: pos.nr, falsch, ist, plan: Object.fromEntries(pruefe.map(k => [k, pos[k]])) });
  }
  pruef('Planungsmappe und 3D-Modell haben dieselben Maße (auf 2 cm)', abweichung.length === 0, abweichung);
  await mappe.close();
  const mappeHandy = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  mappeHandy.on('pageerror', e => fehler.push('mappe-handy PAGEERROR: ' + e.message));
  await mappeHandy.goto(URL_SEITE.replace('grundriss-3d.html', 'abstellraum-planung.html'));
  await mappeHandy.waitForFunction(() => window.planung);
  const breite = await mappeHandy.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  pruef('Planungsmappe im Handy-Format: nichts ragt seitlich heraus', breite[0] <= breite[1], breite);
  await mappeHandy.close();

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
  // Mit Dach liegt die Empore als Decke über den Räumen im Westteil: Innenwände enden darunter
  const innenOben = await p.evaluate(() => grundriss3d.innenwandOben());
  pruef('mit Dach enden die Innenwände an der Decke unter der Empore', z.empore && innenOben <= 2.501, { innenOben, z });
  // Wunsch: Im Hauptbad fehlte ein Fenster – laut Plan ein Dachflächenfenster über dem WC
  const badFenster = await p.evaluate(() => {
    const f = grundriss3d.DACHFENSTER.find(w => w.raum === 'bad');
    if (!f) return null;
    const x = (f.x0 + f.x1) / 2, z = (f.z0 + f.z1) / 2;
    const [bx0, bz0] = grundriss3d.RAEUME.find(r => r.id === 'bad').umriss[0], [bx1, bz1] = grundriss3d.RAEUME.find(r => r.id === 'bad').umriss[2];
    return { imBad: x > bx0 && x < bx1 && z > bz0 && z < bz1, oben: grundriss3d.senkrecht(x, z)[0] };
  });
  pruef('das Bad hat ein Dachfenster, das von oben im Dach sitzt',
    badFenster && badFenster.imBad && badFenster.oben && badFenster.oben.name === 'Dachfenster-Glas', badFenster);
  await p.click('[data-modus="grundriss"]'); await p.waitForTimeout(500);
  z = await p.evaluate(() => grundriss3d.zustand());
  pruef('„Grundriss“: Dach weg, Wände niedrig neu gebaut', z.modus === 'grundriss' && !z.dach && z.wandTeile > 0 && z.wandTeile !== teileDach, { z, teileDach });
  pruef('genau ein Ansichtsknopf ist gedrückt', (await p.locator('[aria-label="Ansicht"] button[aria-pressed="true"]').count()) === 1);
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

  // ---------------- DG: Empore ----------------
  await p.click('[data-etage="dg"]'); await p.waitForTimeout(1200);
  z = await p.evaluate(() => grundriss3d.zustand());
  pruef('Knopf „DG“ zeigt die Empore (Ansicht bleibt „Offen“)', z.etage === 'dg' && z.empore && z.modus === 'offen' && !z.dach, z);
  pruef('im DG zeigt die Raumliste nur die Empore', (await p.locator('.chip:not([hidden])').allTextContents()).join() === 'Empore');
  pruef('genau ein Ebenenknopf ist gedrückt', (await p.locator('[aria-label="Ebene"] button[aria-pressed="true"]').allTextContents()).join() === 'DG');
  const empore = await p.evaluate(() => {
    const g = grundriss3d, r = g.RAEUME.find(x => x.id === 'empore');
    return {
      unterDach: r.umriss.every(([, zz]) => g.dachHoehe(zz) >= g.EMPORE_HOEHE - 0.001),
      boden: r.boden3d.position.y, soll: g.EMPORE_HOEHE + g.BODEN_Y,
      treppe: g.treppeOben(), emporeHoehe: g.EMPORE_HOEHE,
      fenster: g.DACHFENSTER.some(f => f.raum === 'empore')
    };
  });
  pruef('Fußboden der Empore liegt überall unter dem Dach', empore.unterDach, empore);
  pruef('die Treppe endet genau auf der Höhe der Empore', Math.abs(empore.treppe - empore.emporeHoehe) < 0.005 && Math.abs(empore.boden - empore.soll) < 0.001, empore);
  pruef('über der Empore sitzt ein Dachfenster (laut Plan)', empore.fenster, empore);
  await p.locator('.chip', { hasText: 'Empore' }).click(); await p.waitForTimeout(1200);
  const emporeListe = await p.locator('#info-liste li').allTextContents();
  pruef('Empore-Chip öffnet die Infokarte mit ihren Möbeln', (await p.textContent('#info-titel')) === 'Empore'
    && emporeListe.includes('Schlafsofa für Gäste') && emporeListe.includes('Schreibtisch unter dem Dachfenster'), emporeListe);
  await p.screenshot({ path: path.join(AUSGABE, 'grundriss3d-desktop-empore.png') });
  await p.click('#knopf-hinein'); await p.waitForTimeout(1500);
  z = await p.evaluate(() => grundriss3d.zustand());
  const dachUeberAuge = await p.evaluate(a => grundriss3d.dachHoehe(a[2]), z.auge);
  pruef('Rundgang auf der Empore: Augenhöhe über dem Emporenboden, unter dem Dach',
    z.rundgang && Math.abs(z.auge[1] - (empore.soll + 1.6)) < 0.01 && z.auge[1] < dachUeberAuge - 0.2, { auge: z.auge, dachUeberAuge });
  await p.click('#knopf-rundgang-ende'); await p.waitForTimeout(1200);
  await p.click('[data-etage="og"]'); await p.waitForTimeout(1200);
  z = await p.evaluate(() => grundriss3d.zustand());
  pruef('zurück im 1. OG: Empore ausgeblendet, neun Räume in der Liste', z.etage === 'og' && !z.empore && (await p.locator('.chip:not([hidden])').count()) === 9, z);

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
  console.log(`\nERGEBNIS: ${ergebnisse.length - fehlerAnzahl} von ${ergebnisse.length} Prüfungen bestanden`);
  process.exit(fehlerAnzahl ? 1 : 0);
})();
