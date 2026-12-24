// =========================================================================
// Bauplan Schritt 3 – Nachprüfung Fund 3: <dialog>, Esc und Verlauf
// -------------------------------------------------------------------------
// Frage: Lässt sich mit einem echten <dialog> (showModal) und einem eigenen
// Verlaufseintrag (pushState) „Esc der Reihe nach“ bauen – erst Steckbrief,
// dann Legende, dann das Blatt –, und ist danach der eigene Eintrag wieder
// aus dem Verlauf verschwunden?
//
// Zwei Varianten auf einer kleinen Testseite (nur im Speicher, eigener
// Server auf Port 5321):
//   A  wie der Bauplan bisher: Esc über das cancel-Ereignis des Dialogs
//      (preventDefault, dann Steckbrief / Legende / history.back()).
//   B  wie die Prüfung vorschlägt: Esc im keydown des Dialogs selbst
//      (preventDefault, dann Steckbrief / Legende / history.back()); jedes
//      close-Ereignis räumt auf (liegt der eigene Eintrag noch oben →
//      history.back()); popstate schließt den Dialog.
// Geprüft wird jeweils:
//   1. Blatt öffnen (echter Klick), Steckbrief und Legende offen, 3 × Esc
//   2. Blatt öffnen, Knopf „Zurück“
//   3. Blatt öffnen, history.back() (wie Zurück-Taste/-Wischgeste)
//   4. Blatt öffnen, dialog.close() von außen (z. B. ein anderer Weg)
// Nach jedem Schritt: Dialog offen?, Steckbrief/Legende offen?, liegt der
// eigene Eintrag oben?, Länge des Verlaufs, Zahl der cancel-Ereignisse.
//
// Aufruf: node p3-dialog-esc.cjs  → ../messungen/p3-dialog-esc.txt
// =========================================================================
const { chromium } = require("/opt/node-tools/node_modules/playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 5321;
const SEITE = `<!doctype html><html lang="de"><meta charset="utf-8"><title>Dialog-Probe</title>
<button id="auf">Plan ansehen</button>
<dialog id="plan">
  <button id="zurueck">Zurück</button>
  <button id="obj">Objekt</button>
  <div id="steckbrief" hidden>Steckbrief</div>
  <div id="legende" hidden>Legende</div>
</dialog>
<script>
const variante = new URLSearchParams(location.search).get("v");
const d = document.getElementById("plan");
const sb = document.getElementById("steckbrief"), lg = document.getElementById("legende");
window.protokoll = []; window.cancelZahl = 0;
const eintragOben = () => !!(history.state && history.state.gruenrissPlan);
function oeffne() {
  d.hidden = false;
  d.showModal();
  try { history.pushState({ gruenrissPlan: true }, ""); } catch (e) { protokoll.push("pushState gescheitert"); }
  sb.hidden = false; lg.hidden = false;
}
// Das ganze Blatt schließen: über den Verlauf, wenn der Eintrag oben liegt
function blattZu() { if (eintragOben()) history.back(); else d.close(); }
document.getElementById("auf").onclick = oeffne;
document.getElementById("zurueck").onclick = blattZu;
window.addEventListener("popstate", () => { if (d.open) d.close(); });

if (variante === "A") {
  // Bauplan bisher: alles über cancel
  d.addEventListener("cancel", (e) => {
    cancelZahl++;
    const abbrechbar = e.cancelable;
    if (!sb.hidden) { e.preventDefault(); sb.hidden = true; protokoll.push("cancel(" + abbrechbar + ")→Steckbrief zu"); return; }
    if (!lg.hidden) { e.preventDefault(); lg.hidden = true; protokoll.push("cancel(" + abbrechbar + ")→Legende zu"); return; }
    e.preventDefault(); protokoll.push("cancel(" + abbrechbar + ")→Blatt zu"); blattZu();
  });
  d.addEventListener("close", () => { protokoll.push("close"); sb.hidden = true; lg.hidden = true; d.hidden = true; });
} else {
  // Vorschlag: Esc im keydown des Dialogs, close räumt immer auf
  d.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    if (!sb.hidden) { sb.hidden = true; protokoll.push("Esc→Steckbrief zu"); return; }
    if (!lg.hidden) { lg.hidden = true; protokoll.push("Esc→Legende zu"); return; }
    protokoll.push("Esc→Blatt zu"); blattZu();
  });
  // Andere Schließ-Wünsche (Android: Zurück-Taste am offenen Dialog): erst
  // eine Karte schließen, wenn der Browser das Abbrechen erlaubt
  d.addEventListener("cancel", (e) => {
    cancelZahl++;
    if (e.cancelable && (!sb.hidden || !lg.hidden)) {
      e.preventDefault();
      if (!sb.hidden) sb.hidden = true; else lg.hidden = true;
      protokoll.push("cancel(true)→Karte zu");
    } else protokoll.push("cancel(" + e.cancelable + ")→Dialog schließt");
  });
  d.addEventListener("close", () => {
    protokoll.push("close");
    sb.hidden = true; lg.hidden = true; d.hidden = true;
    if (eintragOben()) { protokoll.push("aufräumen: history.back()"); history.back(); }
  });
}
window.zustand = () => ({ offen: d.open, steckbrief: !sb.hidden, legende: !lg.hidden, eintragOben: eintragOben(), laenge: history.length, cancel: cancelZahl });
</script></html>`;

const server = http.createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(SEITE); });

(async () => {
  await new Promise((ok) => server.listen(PORT, "127.0.0.1", ok));
  const browser = await chromium.launch();
  const zeilen = [`Dialog-Probe, Chromium ${browser.version()}, Playwright ${require("/opt/node-tools/node_modules/playwright/package.json").version} – ${new Date().toISOString()}`, ""];
  const kurz = (z) => `offen ${z.offen ? "ja" : "nein"}, Steckbrief ${z.steckbrief ? "auf" : "zu"}, Legende ${z.legende ? "auf" : "zu"}, Eintrag oben ${z.eintragOben ? "JA" : "nein"}, Verlauf ${z.laenge}, cancel ${z.cancel}`;
  for (const v of ["A", "B"]) {
    zeilen.push(`Variante ${v}: ${v === "A" ? "Esc über cancel (Bauplan bisher)" : "Esc im keydown, close räumt auf (Vorschlag der Prüfung)"}`);
    const ctx = await browser.newContext();
    const s = await ctx.newPage();
    await s.goto(`http://127.0.0.1:${PORT}/?v=${v}`);
    const z = () => s.evaluate(() => window.zustand());
    const warte = () => s.waitForTimeout(200);
    // 1. dreimal Esc
    await s.click("#auf"); await warte();
    zeilen.push(`  geöffnet:            ${kurz(await z())}`);
    for (let i = 1; i <= 3; i++) {
      await s.keyboard.press("Escape"); await warte();
      zeilen.push(`  nach Esc ${i}:          ${kurz(await z())}`);
    }
    zeilen.push(`  Protokoll: ${(await s.evaluate(() => window.protokoll.splice(0))).join(" | ")}`);
    // 1b. dreimal Esc, dazwischen ein echter Klick in den Dialog
    await s.click("#auf"); await warte();
    for (let i = 1; i <= 3; i++) {
      await s.keyboard.press("Escape"); await warte();
      if (await s.evaluate(() => document.getElementById("plan").open)) await s.click("#obj");
    }
    zeilen.push(`  3 × Esc mit Klick dazwischen: ${kurz(await z())}`);
    zeilen.push(`  Protokoll: ${(await s.evaluate(() => window.protokoll.splice(0))).join(" | ")}`);
    // 2. Knopf „Zurück“
    await s.click("#auf"); await warte();
    await s.click("#zurueck"); await warte();
    zeilen.push(`  Knopf „Zurück“:      ${kurz(await z())}`);
    // 3. history.back() (Zurück-Taste / Wischgeste)
    await s.click("#auf"); await warte();
    await s.evaluate(() => history.back()); await warte();
    zeilen.push(`  history.back():      ${kurz(await z())}`);
    // 4. dialog.close() von außen
    await s.click("#auf"); await warte();
    await s.evaluate(() => document.getElementById("plan").close()); await warte();
    zeilen.push(`  dialog.close():      ${kurz(await z())}`);
    zeilen.push(`  Protokoll: ${(await s.evaluate(() => window.protokoll.splice(0))).join(" | ")}`);
    zeilen.push("");
    await ctx.close();
  }
  await browser.close();
  server.close();
  const text = zeilen.join("\n") + "\n";
  fs.writeFileSync(path.join(__dirname, "../messungen/p3-dialog-esc.txt"), text);
  process.stdout.write(text);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
