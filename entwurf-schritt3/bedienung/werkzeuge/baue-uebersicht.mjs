// =========================================================================
// Baut uebersicht.png: die wichtigsten Zustände der Vorschau auf einem Bild
// (aus den Bildschirmfotos in bilder/, erzeugt von pruefe-attrappe.mjs)
// Aufruf: node baue-uebersicht.mjs   (Server auf Port 5322)
// =========================================================================
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, unlinkSync, statSync } from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const HIER = new URL("..", import.meta.url).pathname;
const geist = readFileSync("/tmp/claude-0/s/097523609901/scratchpad/ist3/node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2").toString("base64");

const reihen = [
  { titel: "Wege hinein – und das Blatt", kacheln: [
    ["se-01-meine-gaerten.png", "1", "„Meine Gärten“: neu „Plan ansehen“ neben „Weiter planen“"],
    ["se-02-editor.png", "2", "Editor: „Plan ansehen“ neben „Schließen“ (nur in Ruhe, nicht im leeren Garten)"],
    ["se-03-blatt-skizze.png", "3", "Das Blatt: Skizze, eingepasst. Zurück oben, Skizze/Sauber und Legende unten"],
    ["se-07-legende-sauber.png", "4", "„Sauber“ und Legende auf Knopfdruck – nur, was im Garten vorkommt"],
  ] },
  { titel: "Antippen, zoomen, Sonderfälle", kacheln: [
    ["se-05-steckbrief-haus.png", "5", "Antippen: Steckbrief mit Fläche und Herkunft („aus dem Kataster“)"],
    ["se-08-gezoomt.png", "6", "Zwei Finger: zoomen – Namen erscheinen, Maßstab passt sich an, „Einpassen“"],
    ["se-14-vorschlaege.png", "7", "Offene Vorschläge aus Schritt 2: nur ein Hinweis, nicht im Plan"],
    ["se-09-leer.png", "8", "Leerer Garten: Grundstück und Hinweis „Weiter planen“"],
  ] },
];
const unten = [
  ["i13-15-quer.png", "9", "Handy quer (iPhone 13): Bedienung an den Seiten, der Plan nutzt die ganze Höhe", 560],
  ["desktop-02-sauber-steckbrief.png", "10", "Rechner: Legende als Spalte, Mausrad, + und −, Esc", 640],
];
const kachel = ([datei, nr, text, breite = 290]) =>
  `<figure style="width:${breite}px"><img src="bilder/${datei}" style="width:${breite}px"><figcaption><b>${nr}</b> ${text}</figcaption></figure>`;
const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
@font-face{font-family:"Geist Variable";font-weight:100 900;src:url(data:font/woff2;base64,${geist}) format("woff2")}
body{margin:0;background:#f5f6f7;font-family:"Geist Variable",sans-serif;color:#1c1f23;width:1352px;padding:28px 34px 30px;box-sizing:border-box}
h1{margin:0;font-size:26px;font-weight:650} p.unter{margin:6px 0 4px;color:#6b7280;font-size:15px}
h2{margin:22px 0 10px;font-size:16px;font-weight:600;color:#374151}
.reihe{display:flex;gap:24px;align-items:flex-start}
figure{margin:0;background:#fff;border-radius:14px;box-shadow:0 1px 2px rgba(16,24,40,.05),0 8px 24px rgba(16,24,40,.08);padding:8px 8px 10px;box-sizing:content-box}
img{display:block;border-radius:8px;border:1px solid #eceef0;box-sizing:border-box}
figcaption{margin:8px 4px 0;font-size:13.5px;line-height:1.35;color:#374151}
figcaption b{display:inline-block;min-width:20px;height:20px;line-height:20px;border-radius:10px;background:#16a34a;color:#fff;text-align:center;font-size:12px;margin-right:4px}
</style></head><body>
<h1>Grünriss · Planansicht (Schritt 3) – Entwurf der Bedienung</h1>
<p class="unter">Klickbare Vorschau attrappe.html · erfundene Beispielgärten · iPhone SE (320 px), iPhone 13 quer, Rechner · Bildschirmfotos aus pruefe-attrappe.mjs</p>
${reihen.map((r) => `<h2>${r.titel}</h2><div class="reihe">${r.kacheln.map(kachel).join("")}</div>`).join("")}
<h2>Quer und am Rechner</h2><div class="reihe">${unten.map(kachel).join("")}</div>
</body></html>`;
const datei = HIER + ".uebersicht.html";
writeFileSync(datei, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1352, height: 900 }, deviceScaleFactor: 2 });
await page.goto("http://127.0.0.1:5322/.uebersicht.html");
await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: HIER + "uebersicht.png", fullPage: true });
await browser.close();
unlinkSync(datei);
console.log("uebersicht.png:", Math.round(statSync(HIER + "uebersicht.png").size / 1024), "KB");
