// =========================================================================
// Stichprobe für den Bauplan Schritt 3: Kennt die Breiten-Tabelle des
// Entwurfs „zeichnen“ (schriftmasse.js) alle Zeichen, die auf dem Plan
// vorkommen – und fehlt „⌀“ dort genauso wie in den Schriften?
// -------------------------------------------------------------------------
// Ohne Browser misst planblatt.js Textbreiten mit dieser Tabelle. Fehlt ein
// Zeichen, wird geschätzt. Geprüft werden die Zeichen der Etiketten,
// Seitenlängen, Steckbriefe und Kopfzeile (Ziffern, Umlaute, Satzzeichen).
// Aufruf (im Ordner bauplan/): node werkzeuge/schriftmasse-pruefen.mjs
// =========================================================================
import { writeFileSync } from "node:fs";

const { BREITEN } = await import(new URL("../../zeichnen/schriftmasse.js", import.meta.url).href);

const NOETIG = "0123456789,. m²Ø·…–„“()%:-ÄÖÜäöüßabcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const zeilen = ["Breiten-Tabelle schriftmasse.js (Entwurf zeichnen) – " + new Date().toISOString(), ""];
for (const [schnitt, { zeichen }] of Object.entries(BREITEN)) {
  const da = new Set(Array.from(zeichen));
  const fehlt = Array.from(NOETIG).filter((z) => !da.has(z));
  zeilen.push(`${schnitt.padEnd(10)} ${String(da.size).padStart(3)} Zeichen · fehlend von den nötigen: ${fehlt.length ? fehlt.join(" ") : "keins"} · „⌀“ in der Tabelle: ${da.has("⌀") ? "ja" : "nein"}`);
}
const text = zeilen.join("\n") + "\n";
writeFileSync(new URL("../messungen/schriftmasse.txt", import.meta.url), text);
process.stdout.write(text);
