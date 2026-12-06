// =========================================================================
// Erzeugt die Ansichten (Perspektiven) für die Planungsmappe des
// Abstellraums (public/abstellraum-planung.html) aus dem 3D-Modell.
// Aufruf (Server muss laufen, z. B. „npm run dev“ oder python3 -m http.server
// im Ordner public/):
//   node werkzeuge/abstellraum-bilder.cjs http://localhost:5173/
// Ergebnis: public/abstellraum-ansicht-1.jpg bis -6.jpg
// =========================================================================
const { chromium } = require('playwright');
const path = require('path');
const BASIS = process.argv[2] || 'http://localhost:5173/';
const ZIEL = path.join(__dirname, '..', 'public');

// Blickpunkte wie im Küchenstudio: Die Kamera steht hinter einer Wand und
// „schneidet“ sie mit der vorderen Schnittebene (nah) weg – man sieht die
// gegenüberliegende Wand frontal. Auge/Ziel in Metern, Bildwinkel in Grad,
// nah = Abstand der Schnittebene vor der Kamera.
// zustand: "zu" (Alltag), "auf" (Innenleben) oder "trocknen" (Wäscheständer abgeklappt);
// nurOffen: Liste von Möbeln, die zusätzlich offen gezeigt werden.
// Möbel anderer Räume werden immer ausgeblendet, dazu die unter „ausblenden“.
const OST = ['Pos. 7', 'Pos. 8', 'Pos. 9', 'Bestand', 'Pos. 11'];
const ANSICHTEN = [
  // 1: Schrankzeile an der Westwand im Alltag (alles zu), gesehen von der Flurwand aus
  { datei: 'abstellraum-ansicht-1.jpg', auge: [5.4, 1.35, 7.15], ziel: [0.3, 1.25, 7.15], winkel: 34, nah: 3.65, zustand: 'zu' },
  // 2: Innenleben der Schrankzeile, schräg aus der Ecke am Abst. 2/2
  { datei: 'abstellraum-ansicht-2.jpg', auge: [3.0, 1.7, 9.6], ziel: [0.8, 1.1, 7.0], winkel: 44, nah: 2.0, zustand: 'auf', ausblenden: OST },
  // 3: Schuh-Hochauszug von der offenen Seite (nur er ist offen)
  { datei: 'abstellraum-ansicht-3.jpg', auge: [1.95, 1.55, 6.3], ziel: [1.0, 1.15, 7.55], winkel: 55, nah: 0.05, zustand: 'zu', nurOffen: ['Pos. 4'], ausblenden: OST },
  // 4: Wäscheständer ausgezogen, Flügel heruntergeklappt (von der Tür aus)
  { datei: 'abstellraum-ansicht-4.jpg', auge: [2.0, 1.8, 6.02], ziel: [1.0, 0.95, 7.45], winkel: 62, nah: 0.05, zustand: 'trocknen', ausblenden: OST },
  // 5: Bügelbrett aus der Schublade, Wäschekippen offen, Ausziehbrett mit Korb
  { datei: 'abstellraum-ansicht-5.jpg', auge: [1.95, 1.6, 7.95], ziel: [0.95, 0.85, 6.75], winkel: 55, nah: 0.05, zustand: 'zu', nurOffen: ['Pos. 1', 'Pos. 2'], ausblenden: OST },
  // 6: Saugroboter-Parkplatz, Klappe hochgeschwenkt
  { datei: 'abstellraum-ansicht-6.jpg', auge: [1.85, 0.55, 7.7], ziel: [0.7, 0.26, 8.1], winkel: 58, nah: 0.05, zustand: 'zu', nurOffen: ['Pos. 5'], ausblenden: OST }
];

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1.5 });
  await page.goto(BASIS + 'grundriss-3d.html');
  await page.waitForFunction(() => window.grundriss3d && !document.getElementById('laden'));
  await page.waitForTimeout(1500);
  // Oberfläche ausblenden, nur die Szene zeigen
  await page.addStyleTag({ content: 'body > *:not(#buehne) { display: none !important; }' });
  for (const a of ANSICHTEN) {
    await page.evaluate(a => {
      grundriss3d.setzeModus('offen');
      grundriss3d.zeigeInnenleben(a.zustand);
      // nur der Abstellraum; Teile, die mitten im Schnitt stehen würden, ausblenden
      for (const g of moebelGruppe.children) {
        const m = g.userData.moebel || {}, name = m.name || '';
        g.visible = m.raumId === 'abst1' && !(a.ausblenden || []).some(t => name.includes(t));
        // einzelne Möbel öffnen
        if ((a.nurOffen || []).some(t => name.includes(t))) {
          g.traverse(o => { if (o.userData.hwr) o.visible = o.userData.hwr.split(' ').includes('auf'); });
        }
      }
      kamera.fov = a.winkel; kamera.near = a.nah; kamera.updateProjectionMatrix();
      // die Kamera darf nah heran und waagerecht schauen (sonst hält die Steuerung Abstand)
      steuerung.minDistance = 0.01; steuerung.maxPolarAngle = Math.PI;
      const [x, y, z] = a.ziel, [ax, ay, az] = a.auge;
      grundriss3d.nah([x, y, z], [ax - x, ay - y, az - z]);
    }, a);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(ZIEL, a.datei), type: 'jpeg', quality: 84 });
    console.log('geschrieben:', a.datei);
  }
  await browser.close();
})();
