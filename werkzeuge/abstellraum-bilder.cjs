// =========================================================================
// Erzeugt die Ansichten (Perspektiven) für die Planungsmappe des
// Abstellraums (public/abstellraum-planung.html) aus dem 3D-Modell.
// Aufruf (Server muss laufen, z. B. „npm run dev“ oder python3 -m http.server
// im Ordner public/):
//   node werkzeuge/abstellraum-bilder.cjs http://localhost:5173/
// Ergebnis: public/abstellraum-ansicht-1.jpg bis -3.jpg
// =========================================================================
const { chromium } = require('playwright');
const path = require('path');
const BASIS = process.argv[2] || 'http://localhost:5173/';
const ZIEL = path.join(__dirname, '..', 'public');

// Blickpunkte wie im Küchenstudio: Die Kamera steht hinter einer Wand und
// „schneidet“ sie mit der vorderen Schnittebene (nah) weg – man sieht die
// gegenüberliegende Wand frontal. Auge/Ziel in Metern, Bildwinkel in Grad,
// nah = Abstand der Schnittebene vor der Kamera.
const ANSICHTEN = [
  // Schrankzeile an der Westwand, gesehen von der Flurwand aus
  { datei: 'abstellraum-ansicht-1.jpg', auge: [5.4, 1.35, 7.15], ziel: [0.3, 1.25, 7.15], winkel: 34, nah: 3.65,
    ausblenden: ['Deckenwäschetrockner'] },
  // Flurwand mit Tür, Hochschrank, Hängeschrank, Verteiler – gesehen von der Westwand aus
  { datei: 'abstellraum-ansicht-2.jpg', auge: [-3.0, 1.35, 7.15], ziel: [2.06, 1.25, 7.15], winkel: 34, nah: 4.32,
    ausblenden: ['Bügelbrett', 'Deckenwäschetrockner', 'Luftentfeuchter'] },
  // fast senkrecht von oben in den Raum (Decke weggeschnitten)
  { datei: 'abstellraum-ansicht-3.jpg', auge: [1.18, 6.6, 7.75], ziel: [1.18, 0, 7.15], winkel: 31, nah: 4.05 }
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
      // Teile, die mitten im Schnitt stehen würden, für diese Ansicht ausblenden
      for (const g of moebelGruppe.children) {
        const name = g.userData.moebel?.name || '';
        g.visible = !(a.ausblenden || []).some(t => name.includes(t));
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
