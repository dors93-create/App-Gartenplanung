// =========================================================================
// Bauplan Schritt 3 – Nachprüfung Fund 1: Ziehen mit einem Finger nach dem
// Hineinzoomen – wird der Rand leer, und was hilft?
// -------------------------------------------------------------------------
// Grundlage ist die Attrappe (entwurf-schritt3/bedienung/attrappe.html, nur
// gelesen). Dieses Skript liefert sie über einen eigenen kleinen Server
// (Port 5321) aus und baut dabei – nur im Speicher – eine Probe ein:
//   k            Kulisse: so viele Bildpunkte ist das Plan-SVG in jede
//                Richtung größer als der Bildschirm (k = 0: wie die
//                Attrappe/der Bauplan bisher – das SVG ist genau so groß
//                wie der Bildschirm, die 60 px Rand gelten nur für die
//                Auswahl der Objekte und werden abgeschnitten)
//   nachzeichnen schon WÄHREND des Zugs neu zeichnen (gleicher Maßstab),
//                sobald die halbe Kulisse aufgebraucht ist, höchstens alle
//                „takt“ ms – die Objekte stehen danach wieder bündig, neue
//                kommen dazu
//   hintergrund  eine feste Papier-Ebene (Farbe und Körnung) hinter dem
//                Plan: ein Streifen ohne Objekte zeigt dann Papier mit
//                Körnung statt glatter Fläche
// Gemessen wird beim iPhone 13 (390 × 844, Pixeldichte 3), 3,2-fach
// gezoomt, ein Zug von 300 px nach rechts – langsam (300 px/s) und zügig
// (1000 px/s), CPU ungebremst und 4-fach gebremst:
//   - größter freier Streifen (Bildpunkte ohne Plan-SVG) in einem Bild,
//   - Zahl und Dauer der Zeichnungen während des Zugs,
//   - längste Pause zwischen zwei Bildern (Ruckeln) und Bilder > 50 ms,
//   - Dauer einer Zeichnung in Ruhe (Zeichnen bis übernächstes Bild).
// Der Finger bewegt sich nach der Uhr (wie ein echter Finger): Ist die
// Seite beschäftigt, springt der nächste Punkt entsprechend weiter.
// Dazu Bildschirmfotos (Pixeldichte 2) mitten im Zug.
// Aufruf: node p1-verschieben.cjs → ../messungen/p1-verschieben.txt
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 5321;
const ATTRAPPE = path.join(__dirname, "../../bedienung/attrappe.html");
const BILDER = path.join(__dirname, "../messungen/bilder");
fs.mkdirSync(BILDER, { recursive: true });

// ---- Die Probe in die Attrappe einbauen (nur im Speicher) ----------------
function ersetze(text, alt, neu) {
  const n = text.split(alt).length - 1;
  if (n !== 1) throw new Error(`Stelle ${n}-mal gefunden: ${alt.slice(0, 60)}`);
  return text.replace(alt, () => neu);
}
let html = fs.readFileSync(ATTRAPPE, "utf8");
html = ersetze(html,
  'svg.replaceChildren();\n  svg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);\n  svg.setAttribute("width", breite);\n  svg.setAttribute("height", hoehe);\n  const defs = el("defs");\n  svg.append(defs);\n  const rahmen = [0, 0, breite, hoehe];',
  `svg.replaceChildren();
  const K = svg.id === "plan" && window.PROBE ? PROBE.k : 0;
  const KK = svg.id === "plan" && window.PROBE && PROBE.k > 0 ? PROBE.k : 60;
  svg.setAttribute("viewBox", \`\${-K} \${-K} \${breite + 2 * K} \${hoehe + 2 * K}\`);
  svg.setAttribute("width", breite + 2 * K);
  svg.setAttribute("height", hoehe + 2 * K);
  if (svg.id === "plan") { svg.style.left = -K + "px"; svg.style.top = -K + "px"; svg.style.transformOrigin = K + "px " + K + "px"; if (window.PROBE && PROBE.hintergrund) probeHintergrund(stil, breite, hoehe); }
  const defs = el("defs");
  svg.append(defs);
  const rahmen = [-K, -K, breite + 2 * K, hoehe + 2 * K];`);
html = ersetze(html,
  '  svg.append(el("rect", { x: 0, y: 0, width: breite, height: hoehe, fill: stil === "skizze" ? FARBE.papier : FARBE.papierSauber }));\n  if (stil === "skizze") svg.append(el("rect", { x: 0, y: 0, width: breite, height: hoehe, filter: "url(#papierFaser)" }));',
  '  svg.append(el("rect", { x: -K, y: -K, width: breite + 2 * K, height: hoehe + 2 * K, fill: stil === "skizze" ? FARBE.papier : FARBE.papierSauber }));\n  if (stil === "skizze") svg.append(el("rect", { x: -K, y: -K, width: breite + 2 * K, height: hoehe + 2 * K, filter: "url(#papierFaser)" }));');
html = ersetze(html,
  "return x2 >= -60 && x1 <= breite + 60 && y2 >= -60 && y1 <= hoehe + 60;",
  "return x2 >= -KK && x1 <= breite + KK && y2 >= -KK && y1 <= hoehe + KK;");
html = ersetze(html,
  'if (geste.art === "ziehen") { setzeCss(geste.k0, geste.tx0 + dx, geste.ty0 + dy); flaecheEl.classList.add("zieht"); }',
  'if (geste.art === "ziehen") { setzeCss(geste.k0, geste.tx0 + dx, geste.ty0 + dy); flaecheEl.classList.add("zieht"); if (window.PROBE && PROBE.nachzeichnen) probeNachzeichnen(ev, geste); }');
const PROBE_CODE = `<script>
// --- Probe (nur für die Messung p1-verschieben.cjs) ---
function probeNachzeichnen(ev, g) {
  if (B.css.k !== 1) return;                        // nur reines Verschieben
  if (performance.now() - PROBE.letzte < PROBE.takt) return;
  if (Math.abs(B.css.tx) < PROBE.k / 2 && Math.abs(B.css.ty) < PROBE.k / 2) return;
  B.ansicht = { s: B.ansicht.s, ox: B.ansicht.ox + B.css.tx, oy: B.ansicht.oy + B.css.ty };
  const t0 = performance.now();
  zeichne();
  PROBE.zeichnungen.push(performance.now() - t0);
  PROBE.letzte = performance.now();
  g.x0 = ev.clientX; g.y0 = ev.clientY; g.tx0 = 0; g.ty0 = 0; g.k0 = 1;
}
let probeEbeneSchluessel = "";
function probeHintergrund(stil, breite, hoehe) {
  const schluessel = stil + breite + "x" + hoehe;
  if (schluessel === probeEbeneSchluessel) return;
  probeEbeneSchluessel = schluessel;
  let ebene = document.getElementById("papier-ebene");
  if (!ebene) {
    ebene = document.createElementNS(NS, "svg");
    ebene.id = "papier-ebene";
    ebene.setAttribute("style", "position:absolute;left:0;top:0;pointer-events:none");
    document.getElementById("blatt-flaeche").insertBefore(ebene, document.getElementById("plan"));
  }
  ebene.replaceChildren();
  ebene.setAttribute("width", breite); ebene.setAttribute("height", hoehe);
  const defs = el("defs"); ebene.append(defs);
  if (stil === "skizze") legeFilterAn(defs, [0, 0, breite, hoehe], "pe-");
  ebene.append(el("rect", { x: 0, y: 0, width: breite, height: hoehe, fill: stil === "skizze" ? FARBE.papier : FARBE.papierSauber }));
  if (stil === "skizze") ebene.append(el("rect", { x: 0, y: 0, width: breite, height: hoehe, filter: "url(#pe-papierFaser)" }));
}
window.probeMessung = {
  laeuft: false, bilder: [],
  start() {
    this.laeuft = true; this.bilder = []; PROBE.zeichnungen = []; PROBE.letzte = 0;
    const schritt = (t) => {
      if (!this.laeuft) return;
      const r = planSvg.getBoundingClientRect();
      const frei = Math.max(0, r.left, innerWidth - r.right, r.top, innerHeight - r.bottom);
      this.bilder.push({ t, frei });
      requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  },
  stop() {
    this.laeuft = false;
    const b = this.bilder;
    let pause = 0, lang = 0;
    for (let i = 1; i < b.length; i++) { const d = b[i].t - b[i - 1].t; pause = Math.max(pause, d); if (d > 50) lang++; }
    return { bilder: b.length, maxFrei: Math.round(Math.max(0, ...b.map((x) => x.frei))), pause: Math.round(pause), lang, zeichnungen: PROBE.zeichnungen.map((x) => Math.round(x)) };
  },
};
</script>`;
html = ersetze(html, "</body>", PROBE_CODE + "\n</body>");

const server = http.createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(html); });

const FORMEN = [
  { name: "A wie Bauplan bisher (SVG = Bildschirm, kein Nachzeichnen)", k: 0, nachzeichnen: false, hintergrund: false },
  { name: "B Kulisse 60 px, Nachzeichnen im Zug", k: 60, nachzeichnen: true, hintergrund: false },
  { name: "C Kulisse 120 px, Nachzeichnen im Zug", k: 120, nachzeichnen: true, hintergrund: false },
  { name: "D Kulisse 200 px, Nachzeichnen im Zug", k: 200, nachzeichnen: true, hintergrund: false },
  { name: "E Kulisse 120 px, ohne Nachzeichnen", k: 120, nachzeichnen: false, hintergrund: false },
];
const TAKT = 120;

async function seite(browser, form, dpr) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true });
  await ctx.addInitScript((p) => { window.PROBE = { ...p, zeichnungen: [], letzte: 0 }; sessionStorage.setItem("vorschau:zoomhinweis", "1"); }, { k: form.k, nachzeichnen: form.nachzeichnen, hintergrund: form.hintergrund, takt: TAKT });
  const s = await ctx.newPage();
  const fehler = [];
  s.on("pageerror", (e) => fehler.push(String(e)));
  await s.goto(`http://127.0.0.1:${PORT}/attrappe.html`);
  await s.waitForFunction(() => document.documentElement.dataset.bereit === "1");
  await s.evaluate(() => window.vorschau.oeffne("g-beispiel"));
  await s.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(s);
  return { ctx, s, cdp, fehler };
}
async function zoomen(s) {
  await s.evaluate(() => { window.vorschau.einpassen(); window.vorschau.zoome(3.2); });
  await s.waitForTimeout(400);
}
// Ein Finger zieht „strecke“ px nach rechts mit v px/s (nach der Uhr)
async function ziehe(s, cdp, { strecke, v, foto }) {
  const x0 = 100, y0 = 500;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0, id: 1 }] });
  await s.evaluate(() => window.probeMessung.start());
  const t0 = Date.now();
  let fotoGemacht = false;
  for (;;) {
    const d = Math.min(strecke, (v * (Date.now() - t0)) / 1000);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + d, y: y0, id: 1 }] });
    if (foto && !fotoGemacht && d >= 0.8 * strecke) { await s.screenshot({ path: foto }); fotoGemacht = true; }
    if (d >= strecke) break;
    await new Promise((weiter) => setTimeout(weiter, 16));
  }
  const m = await s.evaluate(() => window.probeMessung.stop());
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await s.waitForTimeout(500);
  m.danach = await s.evaluate(() => Math.round(B.letzte.ms));
  return m;
}

(async () => {
  await new Promise((ok) => server.listen(PORT, "127.0.0.1", ok));
  const browser = await chromium.launch();
  const zeilen = [
    `Ziehen nach dem Zoomen – Attrappe mit Probe, Chromium ${browser.version()} (ohne Grafikkarte), iPhone 13 (390×844, Pixeldichte 3), Beispielgarten, Skizze, 3,2-fach gezoomt, Zug 300 px nach rechts – ${new Date().toISOString()}`,
    `Nachzeichnen im Zug höchstens alle ${TAKT} ms, sobald die halbe Kulisse aufgebraucht ist. „frei“ = breitester Streifen ohne Plan in einem Bild; „Pause“ = längste Zeit zwischen zwei Bildern.`,
    "",
  ];
  const fehlerAlle = [];
  for (const form of FORMEN) {
    zeilen.push(form.name);
    for (const cpu of [1, 4]) {
      const { ctx, s, cdp, fehler } = await seite(browser, form, 3);
      if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
      await zoomen(s);
      const ruhe = await s.evaluate(() => window.vorschau.misseBild(7));
      const teile = [`  CPU ×${cpu}: Zeichnen in Ruhe ${Math.round(ruhe.median)} ms (${Math.round(ruhe.min)}–${Math.round(ruhe.max)})`];
      for (const v of [300, 1000]) {
        await zoomen(s);
        const m = await ziehe(s, cdp, { strecke: 300, v });
        teile.push(`${v} px/s: frei ${m.maxFrei} px, ${m.zeichnungen.length} Zeichnungen im Zug${m.zeichnungen.length ? " (" + m.zeichnungen.join("/") + " ms)" : ""}, Pause ${m.pause} ms, Bilder > 50 ms: ${m.lang} von ${m.bilder}, danach ${m.danach} ms`);
      }
      zeilen.push(teile.join(" | "));
      fehlerAlle.push(...fehler);
      await ctx.close();
    }
  }
  // Bildschirmfotos für Menschen (Pixeldichte 2): A und C, dazu C mit fester Papier-Ebene
  zeilen.push("");
  for (const [form, datei] of [[FORMEN[0], "p1-zug-A-wie-bauplan.png"], [FORMEN[2], "p1-zug-C-nachzeichnen.png"], [{ ...FORMEN[4], hintergrund: true }, "p1-zug-E-ohne-nachzeichnen-mit-papierebene.png"]]) {
    const { ctx, s, cdp, fehler } = await seite(browser, form, 2);
    await zoomen(s);
    const m = await ziehe(s, cdp, { strecke: 300, v: 300, foto: path.join(BILDER, datei) });
    zeilen.push(`Bild ${datei}: ${form.name}${form.hintergrund ? " + feste Papier-Ebene" : ""} – Foto bei 240 von 300 px; frei im ganzen Zug ${m.maxFrei} px`);
    fehlerAlle.push(...fehler);
    await ctx.close();
  }
  zeilen.push("", `Seitenfehler: ${fehlerAlle.length ? fehlerAlle.join(" | ") : "keine"}`);
  await browser.close();
  server.close();
  const text = zeilen.join("\n") + "\n";
  fs.writeFileSync(path.join(__dirname, "../messungen/p1-verschieben.txt"), text);
  process.stdout.write(text);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
