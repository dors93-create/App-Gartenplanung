// =========================================================================
// Test des Bausteins src/erkennung.js – ohne Browser, ohne Netz
// -------------------------------------------------------------------------
// Die Erkennung bekommt das Höhengitter genau so, wie hoehen.js es liefert,
// und gibt keine Texte aus, nur Zahlen und Kennwörter (Merkmale, Seite der
// Hecke, Hinweise). Geprüft wird an zwei Arten von Gärten:
//
// 1. Künstliche Gärten (tests/kuenstlich.mjs): Formen wie Kegel, Kuppel,
//    Quader und Haus, weichgezeichnet wie das echte Höhenmodell und auf die
//    Stufen von hoehen.js gerundet. Geprüft: ein Kegel-Baum (Nadelbaum), ein
//    Laubbaum, zwei sich berührende Kronen, ein Baum mit zwei Buckeln,
//    Bäume an und jenseits der Grenze, jedes Merkmal einzeln, Hecken an der
//    Grenze (innen, auf der Grenze, beim Nachbarn, über Eck), ein Schuppen
//    (auch als Anbau), Häuser mit und ohne Eintrag im Kataster (ein Haus,
//    das dort fehlt, wird immer ein Vorschlag), das Runden der Höhen (jede
//    0,1-m-Stufe eine eigene Zahl), der Rückfall
//    auf die groben Klassen (Spannen statt Höhen), kaputte Eingaben, ein
//    Gitter, das nur 1 m fein ist, gleiche Ergebnisse bei gleicher Eingabe
//    und die Rechenzeit.
// 2. Echte Höhen der Live-Probe vom 23.12.2026 (tests/daten/hoehen/) mit
//    dem Kataster-Auszug tests/daten/erkennung/coesfeld_kataster.json:
//    Bild A mit Flurstück 13, dem Beispielgarten der Attrappe (4 bis 6
//    eigene Bäume, eine Hecke, kein Baum in einem Gebäude, die Rechenzeit),
//    und das Standardbild D (Rückfall) gegen das feine Bild B derselben
//    Stelle.
// Aufruf: npm test (oder node tests/erkennung.test.mjs)
// =========================================================================
import fs from "node:fs";
import { isDeepStrictEqual as gleich } from "node:util";

const E = await import(new URL("../src/erkennung.js", import.meta.url).href);
const H = await import(new URL("../src/hoehen.js", import.meta.url).href);
const K = await import(new URL("./kuenstlich.mjs", import.meta.url).href);
// Nur für eine Frage: In welche Runde kommt ein Fund? (Die Runden macht
// vorschlaege.js.)
const V = await import(new URL("../src/vorschlaege.js", import.meta.url).href);
const { OST0, NORD0, P, zurueck, rechteck, GRUNDSTUECK, kegel, kuppel, ellipse, quader, haus, garten, abstand } = K;

let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };
// Bekannte, noch offene Schwächen: kein Fehler, aber sichtbar in der Ausgabe.
const hinweisOffen = (text) => console.log("HINWEIS (offen) " + text);
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const z1 = (v) => (Number.isFinite(v) ? v.toFixed(2) : String(v));
const hat = (fund, merkmal) => fund.merkmale.includes(merkmal);
// Liegt v genau auf einem Vielfachen von schritt (auf 0,5 m, 0,1 m … gerundet)?
const aufSchritt = (v, schritt) => Number.isFinite(v) && Math.abs(v / schritt - Math.round(v / schritt)) < 1e-6;
// Zahl auf Deutsch für die Hinweise: 0.9 → „0,9“
const de = (v) => String(v).replace(".", ",");
// Trägt ein Fund im Rückfall eine Spanne, und ist seine Höhe die Mitte genau
// dieser groben Klasse? (Die oberste Klasse ist nach oben offen: bis = null.)
const inGroberKlasse = (f) => Boolean(f.hoeheStufe) && H.GROBE_STUFEN.some((s, i) => s.mitte === f.hoehe && f.hoeheStufe.von === Math.max(0, s.unten) && f.hoeheStufe.bis === (i === H.GROBE_STUFEN.length - 1 ? null : s.oben));

// Jedes Ergebnis dieses Tests wird gesammelt: Am Ende prüfen wir, dass
// alle Kennwörter aus den festen Listen stammen und kein Fund ein Feld zu
// viel oder zu wenig hat.
const alleErgebnisse = [];
const erkenne = (eingabe, einstellungen) => {
  const erg = E.erkenne(eingabe, einstellungen);
  alleErgebnisse.push(erg);
  return erg;
};

// -------------------------------------------------------------------------
// Die Form des Gitters: genau die von hoehen.js
// -------------------------------------------------------------------------
// Ein Gitter als Bild, wie der Dienst es mit 0,25 m je Bildpunkt schickt:
// jede Zelle 2 × 2 Bildpunkte in der Farbe ihrer Stufe (fein: unser
// Farbstil; grob: die Farben des Standardbilds, unter 1 m durchsichtig).
function alsBild(gitter) {
  const breite = 2 * gitter.spalten, hoehe = 2 * gitter.zeilen;
  const rgba = new Uint8ClampedArray(breite * hoehe * 4);
  for (let y = 0; y < gitter.zeilen; y++) {
    for (let x = 0; x < gitter.spalten; x++) {
      const s = gitter.stufe[y * gitter.spalten + x];
      const farbe = gitter.genau === "grob" ? (s === 0 ? [0, 0, 0, 0] : [...H.GROBE_STUFEN[s].farbe, 255]) : [...H.farbeFuerStufe(s), 255];
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) rgba.set(farbe, 4 * ((2 * y + dy) * breite + 2 * x + dx));
    }
  }
  return { breite, hoehe, rgba };
}
{
  for (const grob of [false, true]) {
    const g = garten([kuppel(30, 20, 7, 3, 2.5), quader(25, 39.2, 20, 1.6, 2)], {}, { grob }).gitter;
    const { west, sued, ost, nord } = g;
    const gelesen = H.gitterAusBild(alsBild(g), H.mitGroesse({ west, sued, ost, nord }));
    pruefe(`Künstlicher Garten${grob ? " im Rückfall" : ""}: genau die Form von hoehen.js – als Bild durch gitterAusBild gelesen, ergibt sich dasselbe Gitter`, gleich(g, gelesen) && g.genau === (grob ? "grob" : "fein"), JSON.stringify(Object.keys(g)));
  }
}

// -------------------------------------------------------------------------
// Die Schwellen: unverändert aus dem Entwurf
// -------------------------------------------------------------------------
pruefe("Schwellen (STANDARD) wie im Entwurf: unverändert", gleich(E.STANDARD, {
  baumMinHoehe: 3, baumKroneAnteil: 0.4, baumKroneMin: 1.5, baumAnstieg: 0.3, baumVerschmelzen: 0.8, baumMinFlaeche: 2.5, baumAbstandHaus: 1.0, nachbarMinFlaeche: 1,
  heckeMinHoehe: 1.0, heckeMaxHoehe: 6.5, heckeMaxBreite: 3.5, heckeMinLaenge: 3, heckeAussen: 2.0, heckeInnen: 5.0, heckeAbstandHaus: 0.75,
  hausMinHoehe: 1.8, hausMaxHoehe: 5.0, hausMinFlaeche: 3, hausMaxFlaeche: 40, hausAbstandKataster: 0.75,
  minSicherheit: 0.3, randEmpfohlen: 8,
}));

// -------------------------------------------------------------------------
// Bäume
// -------------------------------------------------------------------------
{
  // Nadelbaum: Kegel, 9 m hoch, Krone 7 m breit (Radius 3,5 m), Krone ab 1 m.
  // Die spitze Krone wird im Höhenmodell weich – es zeigt nur gut 7 m. Der
  // Baustein soll melden, was das Höhenmodell zeigt (mehr weiß er nicht).
  const g = garten([kegel(25, 25, 9, 3.5, 1)]);
  const datenMax = Math.max(...g.gitter.werte);
  const erg = erkenne(g);
  const b = erg.baeume[0];
  pruefe("Kegel-Baum: genau ein Baum, nichts sonst", erg.baeume.length === 1 && erg.hecken.length === 0 && erg.gartenhaeuser.length === 0, JSON.stringify({ b: erg.baeume.length, h: erg.hecken.length, g: erg.gartenhaeuser.length }));
  pruefe("… Mittelpunkt auf 0,5 m genau, Spitze ebenso", b && abstand(b.mitte, 25, 25) <= 0.5 && abstand(b.spitze, 25, 25) <= 0.5, b && `${z1(abstand(b.mitte, 25, 25))} m / ${z1(abstand(b.spitze, 25, 25))} m daneben`);
  pruefe("… Höhe: so hoch, wie das Höhenmodell zeigt (± 0,5 m; dort ist die Spitze schon weich)", b && etwa(b.hoehe, datenMax, 0.5), b && `${b.hoehe} m gemeldet, ${datenMax} m im Höhenmodell, 9 m in Wirklichkeit`);
  pruefe("… Höhe auf 0,5 m gerundet", b && aufSchritt(b.hoehe, 0.5), b && `${b.hoehe} m`);
  pruefe("… Kronenradius zwischen 2,45 und 3,85 m (wahr: 3,5 m; die Krone endet bei 40 % der Höhe)", b && b.radius >= 2.45 && b.radius <= 3.85, b && `${b.radius} m`);
  pruefe("… eigener Baum, nicht an der Grenze, sicher (≥ 0,8)", b && !hat(b, "nachbar") && !hat(b, "an-grenze") && b.sicherheit >= 0.8, b && `${b.sicherheit} ${JSON.stringify(b.merkmale)}`);
  pruefe("… keine Texte: ein runder, frei stehender Baum hat keine Merkmale und kein Feld „begruendung“", b && gleich(b.merkmale, []) && !("begruendung" in b), b && JSON.stringify(b));
}
{
  // Laubbaum: Kuppel 7 m hoch, Krone 6 m breit, Kronenansatz 2,5 m
  const erg = erkenne(garten([kuppel(30, 20, 7, 3, 2.5)]));
  const b = erg.baeume[0];
  pruefe("Laubbaum: ein Baum, Mitte auf 0,5 m, Radius 3 m ± 0,6 m, Höhe 7 m ± 0,5 m", erg.baeume.length === 1 && abstand(b.mitte, 30, 20) <= 0.5 && etwa(b.radius, 3, 0.6) && etwa(b.hoehe, 7, 0.5), b && `${erg.baeume.length} Bäume, ${z1(abstand(b.mitte, 30, 20))} m daneben, r = ${b.radius} m, ${b.hoehe} m`);
}
{
  // Zwei Bäume, deren Kronen sich berühren (Mitten 6 m auseinander, Kronen 7 und 6 m breit)
  const erg = erkenne(garten([kuppel(22, 25, 10, 3.5, 3), kuppel(28, 25, 8, 3, 3)]));
  const [a, b] = [...erg.baeume].sort((p, q) => q.hoehe - p.hoehe);
  pruefe("Zwei sich berührende Kronen: zwei Bäume (nicht einer)", erg.baeume.length === 2, `${erg.baeume.length} Bäume`);
  pruefe("… der hohe: Mitte auf 0,7 m, 10 m ± 1 m hoch, Radius 3,5 m ± 0,9 m", a && abstand(a.mitte, 22, 25) <= 0.7 && etwa(a.hoehe, 10, 1) && etwa(a.radius, 3.5, 0.9), a && `${z1(abstand(a.mitte, 22, 25))} m, ${a.hoehe} m, r = ${a.radius}`);
  pruefe("… der niedrige: Mitte auf 0,7 m, 8 m ± 0,6 m hoch, Radius 3 m ± 0,8 m", b && abstand(b.mitte, 28, 25) <= 0.7 && etwa(b.hoehe, 8, 0.6) && etwa(b.radius, 3, 0.8), b && `${z1(abstand(b.mitte, 28, 25))} m, ${b.hoehe} m, r = ${b.radius}`);
}
{
  // Ein Baum mit zwei Buckeln (Krone 8 m breit, ein zweiter Gipfel 2,2 m neben der Spitze)
  const erg = erkenne(garten([kuppel(25, 25, 10, 4, 3), kuppel(27.2, 25, 9.7, 1.6, 8.5)]));
  pruefe("Ein Baum mit zwei Buckeln bleibt ein Baum", erg.baeume.length === 1, `${erg.baeume.length} Bäume: ${JSON.stringify(erg.baeume.map((b) => [b.hoehe, b.radius]))}`);
}
{
  // Nachbarbaum: Spitze 2 m außerhalb der Westgrenze (x = 10), Krone 8 m breit
  const erg = erkenne(garten([kuppel(8, 25, 9, 4, 3)]));
  const b = erg.baeume[0];
  pruefe("Nachbarbaum, dessen Krone hereinragt: gemeldet, mit dem Merkmal „nachbar“ (nicht „an-grenze“: die Spitze steht 2 m jenseits)", erg.baeume.length === 1 && gleich(b.merkmale, ["nachbar"]) && b.imGrundstueck >= 3 && b.imGrundstueck < b.kronenflaeche, b && `${b.imGrundstueck} von ${b.kronenflaeche} m² – ${JSON.stringify(b.merkmale)}`);
  const fern = erkenne(garten([kuppel(3, 25, 9, 3, 3)]));
  pruefe("… ein Baum 7 m jenseits der Grenze, der nicht hereinragt: nicht gemeldet", fern.baeume.length === 0, `${fern.baeume.length}`);
  const grenze = erkenne(garten([kuppel(10.5, 25, 8, 3, 2.5)]));
  pruefe("… ein Baum direkt an der Grenze (innen): eigener Baum mit dem Merkmal „an-grenze“", grenze.baeume.length === 1 && gleich(grenze.baeume[0].merkmale, ["an-grenze"]), grenze.baeume[0] && JSON.stringify(grenze.baeume[0].merkmale));
  // So steht der Grenzbaum im Nachbau des Höhen-Dienstes (Bauplan 6.2):
  // Stamm 0,6 m jenseits der Grenze – ein möglicher Nachbarbaum.
  const jenseits = erkenne(garten([kuppel(9.4, 25, 8, 3, 2.5)]));
  pruefe("… Stamm 0,6 m jenseits der Grenze: „nachbar“ und „an-grenze“ (ein möglicher Nachbarbaum)", jenseits.baeume.length === 1 && gleich(jenseits.baeume[0].merkmale, ["nachbar", "an-grenze"]), jenseits.baeume[0] && JSON.stringify(jenseits.baeume[0].merkmale));
}
{
  // Strauch (2,5 m) und niedriger Busch: keine Bäume
  const erg = erkenne(garten([kuppel(20, 20, 2.5, 1.5, 0.5), kuppel(35, 30, 1.2, 1, 0.3)]));
  pruefe("Sträucher unter 3 m: kein Baum", erg.baeume.length === 0, `${erg.baeume.length}`);
}
{
  // Merkmale der Krone – je eines an einer Form, die genau dieses trägt.
  // am-haus: Baum 8 m, Stamm 1,3 m neben einer Garage (im Kataster, 2,6 m hoch)
  const amHaus = erkenne(garten([quader(30, 25, 6, 3, 2.6), kuppel(34.3, 25, 8, 3, 2.5)], { gebaeude: [rechteck(27, 23.5, 6, 3)] }));
  const frei = erkenne(garten([kuppel(34.3, 25, 8, 3, 2.5)]));
  pruefe("Merkmal „am-haus“: ein Baum 1,3 m neben einer Garage – und darum etwas unsicherer als derselbe Baum frei", amHaus.baeume.length === 1 && gleich(amHaus.baeume[0].merkmale, ["am-haus"]) && frei.baeume.length === 1 && amHaus.baeume[0].sicherheit < frei.baeume[0].sicherheit, JSON.stringify([amHaus.baeume.map((b) => [b.sicherheit, b.merkmale]), frei.baeume.map((b) => b.sicherheit)]));
  // laenglich: eine Krone als Ellipse, 10 m × 4 m (vielleicht mehrere Bäume)
  const lang = erkenne(garten([ellipse(30, 25, 8, 5, 2, 3)]));
  pruefe("Merkmal „laenglich“: eine Krone 10 m × 4 m", lang.baeume.length === 1 && gleich(lang.baeume[0].merkmale, ["laenglich"]), JSON.stringify(lang.baeume.map((b) => [b.sicherheit, b.merkmale])));
  const etwasLang = erkenne(garten([ellipse(30, 25, 8, 4, 2.2, 3)]));
  pruefe("… eine nur wenig längliche Krone (8 m × 4,4 m) trägt das Merkmal nicht – etwas unsicherer als eine runde ist sie trotzdem", etwasLang.baeume.length === 1 && gleich(etwasLang.baeume[0].merkmale, []) && frei.baeume[0] && etwasLang.baeume[0].sicherheit < frei.baeume[0].sicherheit, JSON.stringify(etwasLang.baeume.map((b) => [b.sicherheit, b.merkmale])));
  // flach: ein Flachdach 12 m × 12 m, 7 m hoch, das im Kataster fehlt
  const flach = erkenne(garten([quader(30, 25, 12, 12, 7)]));
  pruefe("Merkmal „flach“: ein Flachdach 12 × 12 m (7 m), das im Kataster fehlt – ein unsicherer Fund (unter 0,5)", flach.baeume.length === 1 && gleich(flach.baeume[0].merkmale, ["flach"]) && flach.baeume[0].sicherheit < 0.5 && flach.gartenhaeuser.length === 0, JSON.stringify(flach.baeume.map((b) => [b.sicherheit, b.merkmale])));
  // eckig: ein kleines Haus mit Satteldach (10 × 8 m), das im Kataster fehlt
  const eckig = erkenne(garten([haus(20, 20, 10, 8, 5, 8.5)]));
  pruefe("Merkmal „eckig“: ein kleines Haus (10 × 8 m), das im Kataster fehlt – ein unsicherer Fund (unter 0,5)", eckig.baeume.length === 1 && gleich(eckig.baeume[0].merkmale, ["eckig"]) && eckig.baeume[0].sicherheit < 0.5, JSON.stringify(eckig.baeume.map((b) => [b.sicherheit, b.merkmale])));
}

// -------------------------------------------------------------------------
// Hecken
// -------------------------------------------------------------------------
{
  // Hecke an der Nordgrenze (y = 40): 20 m lang, 1,6 m breit, 2 m hoch, Mitte 0,8 m innen.
  // (Im Höhenmodell ist sie wegen der weichen Kanten nur gut 1,7 m hoch.)
  const erg = erkenne(garten([quader(25, 39.2, 20, 1.6, 2)]));
  const hk = erg.hecken[0];
  pruefe("Hecke an der Grenze: genau eine Hecke, kein Baum, kein Häuschen", erg.hecken.length === 1 && erg.baeume.length === 0 && erg.gartenhaeuser.length === 0, JSON.stringify({ h: erg.hecken.length, b: erg.baeume.length, g: erg.gartenhaeuser.length }));
  pruefe("… 20 m lang (± 1,5 m), 2 m hoch (± 0,4 m), 1,6 m breit (± 0,5 m)", hk && etwa(hk.laenge, 20, 1.5) && etwa(hk.hoehe, 2, 0.4) && etwa(hk.breite, 1.6, 0.5), hk && `${hk.laenge} m lang, ${hk.hoehe} m hoch, ${hk.breite} m breit`);
  const lageOk = hk && hk.linie.every((p) => { const [x, y] = zurueck(p); return Math.abs(y - 39.2) <= 0.4 && x >= 14.5 && x <= 35.5; });
  pruefe("… Mittellinie auf 0,4 m genau auf der Hecke, als Linie mit 2 Punkten", lageOk && hk.linie.length === 2, hk && JSON.stringify(hk.linie.map(zurueck).map((p) => p.map((v) => +v.toFixed(2)))));
  pruefe("… an der Grenze auf der eigenen Seite (seite „innen“), sicher (≥ 0,75), ohne Texte", hk && hk.seite === "innen" && hk.sicherheit >= 0.75 && !("begruendung" in hk), hk && `${hk.sicherheit}: ${hk.seite}`);
  pruefe("… Höhe und Breite auf 0,1 m gerundet", hk && aufSchritt(hk.hoehe, 0.1) && aufSchritt(hk.breite, 0.1), hk && `${hk.hoehe} m, ${hk.breite} m`);
}
{
  // Hohe Thuja-Hecke (4,5 m, 1,5 m breit, 14 m lang) an der Ostgrenze (x = 50), auf der Grenze.
  // Im Höhenmodell ist sie wegen der weichen Kanten nur knapp 4 m hoch.
  const g = garten([quader(50, 25, 1.5, 14, 4.5)]);
  const datenMax = Math.max(...g.gitter.werte);
  const erg = erkenne(g);
  pruefe("Hohe Thuja-Hecke (4,5 m) auf der Grenze: eine Hecke (seite „grenze“) – keine Reihe von Bäumen", erg.hecken.length === 1 && erg.baeume.length === 0 && etwa(erg.hecken[0].hoehe, datenMax, 0.3) && erg.hecken[0].seite === "grenze", JSON.stringify({ hecken: erg.hecken.map((h) => [h.hoehe, h.seite]), baeume: erg.baeume.length, imHoehenmodell: datenMax }));
}
{
  // Hecke beim Nachbarn: Mitte 1 m jenseits der Nordgrenze (y = 40)
  const erg = erkenne(garten([quader(25, 41, 20, 1.4, 2)]));
  pruefe("Hecke 1 m jenseits der Grenze: eine Hecke beim Nachbarn (seite „aussen“)", erg.hecken.length === 1 && erg.hecken[0].seite === "aussen" && erg.baeume.length === 0, JSON.stringify(erg.hecken.map((h) => [h.laenge, h.seite])));
}
{
  // Hecke über Eck: an der Süd- (y = 10) und Westgrenze (x = 10), je 12 m, 1,5 m breit
  const erg = erkenne(garten([quader(16.5, 10.9, 12, 1.5, 2), quader(10.9, 16.5, 1.5, 12, 2)]));
  const hk = erg.hecken[0];
  pruefe("Hecke über Eck: eine einzige Linie mit Knick, gut 23 m lang", erg.hecken.length === 1 && hk.linie.length >= 3 && etwa(hk.laenge, 23.5, 2.5), JSON.stringify(erg.hecken.map((h) => ({ l: h.laenge, punkte: h.linie.length }))));
}
{
  // Mitten im Garten liegt kein Grenzstreifen – ein Wall dort ist keine Grenzhecke
  const erg = erkenne(garten([quader(30, 25, 12, 1, 2)]));
  pruefe("Wall mitten im Garten: keine Hecke an der Grenze", erg.hecken.length === 0, `${erg.hecken.length}`);
}

// -------------------------------------------------------------------------
// Schuppen und Haus
// -------------------------------------------------------------------------
{
  // Schuppen 3 m × 2,5 m, 2,4 m hoch, flaches Dach, um 20° gedreht, nicht im Kataster
  const erg = erkenne(garten([quader(40, 18, 3, 2.5, 2.4, 20)]));
  const g = erg.gartenhaeuser[0];
  pruefe("Schuppen: genau ein Gartenhaus-Vorschlag, kein Baum, keine Hecke", erg.gartenhaeuser.length === 1 && erg.baeume.length === 0 && erg.hecken.length === 0, JSON.stringify({ g: erg.gartenhaeuser.length, b: erg.baeume.length, h: erg.hecken.length }));
  pruefe("… 7,5 m² (± 2,5), 2,4 m hoch (± 0,2), 3 × 2,5 m (je ± 0,7)", g && etwa(g.flaeche, 7.5, 2.5) && etwa(g.hoehe, 2.4, 0.2) && etwa(g.laenge, 3, 0.7) && etwa(g.breite, 2.5, 0.7), g && `${g.flaeche} m², ${g.hoehe} m, ${g.laenge} × ${g.breite} m`);
  const mitte = g && g.ring.map(zurueck).reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]);
  pruefe("… Rechteck mit 4 Ecken, Mitte auf 0,5 m genau", g && g.ring.length === 4 && Math.hypot(mitte[0] - 40, mitte[1] - 18) <= 0.5, mitte && mitte.map((v) => v.toFixed(2)).join(", "));
  pruefe("… frei stehend: keine Merkmale, kein Text", g && gleich(g.merkmale, []) && !("begruendung" in g), g && JSON.stringify(g.merkmale));
  pruefe("… sicher (≥ 0,6)", g && g.sicherheit >= 0.6, g && `${g.sicherheit}`);
  // Steht der Schuppen im Kataster, wird er nicht vorgeschlagen
  const ecken = [[-1.5, -1.25], [1.5, -1.25], [1.5, 1.25], [-1.5, 1.25]].map(([u, v]) => { const a = (20 * Math.PI) / 180; return P(40 + u * Math.cos(a) - v * Math.sin(a), 18 + u * Math.sin(a) + v * Math.cos(a)); });
  const imKataster = erkenne(garten([quader(40, 18, 3, 2.5, 2.4, 20)], { gebaeude: [ecken] }));
  pruefe("… steht er im Kataster: kein Vorschlag", imKataster.gartenhaeuser.length === 0 && imKataster.baeume.length === 0, `${imKataster.gartenhaeuser.length} Häuschen, ${imKataster.baeume.length} Bäume`);
}
{
  // Schuppen 3 × 3 m (2,4 m) direkt an einer Garage aus dem Kataster: ein Anbau?
  const garage = quader(30, 25, 6, 3, 2.6), kataster = { gebaeude: [rechteck(27, 23.5, 6, 3)] };
  const anbau = erkenne(garten([garage, quader(34.5, 25, 3, 3, 2.4)], kataster));
  const frei = erkenne(garten([garage, quader(36, 25, 3, 3, 2.4)], kataster));
  pruefe("Merkmal „anbau“: ein Schuppen direkt an einer Garage aus dem Kataster – 1,5 m daneben nicht mehr", anbau.gartenhaeuser.length === 1 && gleich(anbau.gartenhaeuser[0].merkmale, ["anbau"]) && frei.gartenhaeuser.length === 1 && gleich(frei.gartenhaeuser[0].merkmale, []), JSON.stringify([anbau.gartenhaeuser.map((g) => [g.sicherheit, g.merkmale]), frei.gartenhaeuser.map((g) => [g.sicherheit, g.merkmale])]));
  pruefe("… der Anbau ist unsicherer als der frei stehende Schuppen", anbau.gartenhaeuser[0] && frei.gartenhaeuser[0] && anbau.gartenhaeuser[0].sicherheit < frei.gartenhaeuser[0].sicherheit);
}
{
  // Strauch 3 m hoch, rund, 3 m breit: kein Gartenhaus (rund und gewölbt)
  const erg = erkenne(garten([kuppel(35, 20, 3.2, 1.6, 1.2)]));
  pruefe("Runder Strauch (3,2 m): kein Gartenhaus", erg.gartenhaeuser.length === 0, JSON.stringify(erg.gartenhaeuser.map((g) => [g.sicherheit, g.laenge, g.breite])));
}
{
  // Haus 12 m × 9 m, Traufe 5 m, First 9 m, Dachüberstand 0,5 m; im Kataster steht die Außenwand
  const form = haus(20, 20, 12, 9, 5, 9);
  const kataster = [rechteck(20, 20, 12, 9)];
  const erg = erkenne(garten([form], { gebaeude: kataster }));
  pruefe("Haus aus dem Kataster: weder Baum noch Hecke noch Gartenhaus (auch nicht am weichen Rand)", erg.baeume.length === 0 && erg.hecken.length === 0 && erg.gartenhaeuser.length === 0, JSON.stringify({ b: erg.baeume.map((b) => [b.hoehe, b.merkmale]), h: erg.hecken.length, g: erg.gartenhaeuser.length }));
  // Mit Baum daneben (3 m neben der Wand): der Baum wird gefunden, das Haus nicht
  const mitBaum = erkenne(garten([form, kuppel(37, 24, 8, 2.5, 2.5)], { gebaeude: kataster }));
  pruefe("… mit einem Baum 2,5 m neben der Wand: genau dieser Baum", mitBaum.baeume.length === 1 && abstand(mitBaum.baeume[0].mitte, 37, 24) <= 0.8, JSON.stringify(mitBaum.baeume.map((b) => [zurueck(b.mitte).map((v) => +v.toFixed(1)), b.merkmale])));
  // Dasselbe Haus OHNE Kataster-Eintrag (etwa ein Neubau): Es zerfällt nicht
  // in mehrere „Bäume“. Wie sicher dieser eine Fund ist, entscheidet bei
  // diesem Haus (Dachneigung gut 40°) die Lage im Raster: Seine „Krone“
  // füllt ihr Rechteck zu etwa 0,88 – genau an der Schwelle für „eckig“.
  // Allgemein hängt es vor allem an Größe und Dachneigung (siehe die Messung
  // gleich danach). Darum braucht die Erkennung alle Gebäude aus dem
  // Kataster (Bauplan E10).
  const ohne = erkenne(garten([form]));
  pruefe("… dasselbe Haus ohne Eintrag im Kataster: höchstens ein Fund – kein Häuschen, keine Hecke", ohne.baeume.length <= 1 && ohne.gartenhaeuser.length === 0 && ohne.hecken.length === 0, JSON.stringify(ohne.baeume.map((t) => [t.sicherheit, t.merkmale])));
}
{
  // Ein Haus mit Satteldach, das im Kataster fehlt (Neubau, nicht
  // eingetragener Anbau): Was wird daraus? Gemessen an 6 Hausformen
  // (Traufe 5 m) in je 6 Lagen im Raster (Fund 3 der Prüfung von B1–B4):
  //   - Es wird IMMER ein Vorschlag – die Nutzerin sieht es und kann „Gibt es
  //     nicht“ sagen. Das prüft dieser Test.
  //   - Ein sicherer Baum in Runde 1 (also auch über „Alle übernehmen“) wird
  //     es vor allem bei größeren Häusern mit flacherem Dach (unter etwa
  //     40°): Ihre „Krone“ endet am größten Kronenradius, den die Erkennung
  //     einem Baum dieser (geringen) Höhe zutraut, und ist darum eher rund
  //     als eckig. Bei steilem Dach ist sie meist „eckig“ und unsicher (0,45,
  //     Runde 2). Die Lage im Raster gibt nur bei manchen Formen den
  //     Ausschlag. Wie oft genau, steht als Hinweis in der Ausgabe –
  //     gemessen, nicht hingeschrieben. (Die Schwellen werden an
  //     Probegärten nachgestellt, Bauplan F3.)
  const LAGEN = [[0, 0], [0.1, 0.15], [0.2, 0.35], [0.25, 0.25], [0.3, 0.05], [0.4, 0.4]];
  const FORMEN = [[14, 10, 30], [12, 9, 30], [10, 8, 30], [14, 10, 45], [12, 9, 45], [10, 8, 45]]; // Breite, Tiefe (m), Dachneigung (Grad)
  let immerVorschlag = true, runde1Gesamt = 0;
  const jeForm = FORMEN.map(([breit, tief, neigung]) => {
    const first = Math.round((5 + (tief / 2) * Math.tan((neigung * Math.PI) / 180)) * 10) / 10;
    let runde1 = 0;
    for (const [dx, dy] of LAGEN) {
      const erg = erkenne(garten([haus(24 + dx, 15 + dy, breit, tief, 5, first)]));
      const offen = V.ordne(V.ausErkennung(erg, { stand: "2024-06-29", genau: "fein" }), {});
      if (!offen.length) immerVorschlag = false;
      if (offen.some((v) => V.runde(v) === 1)) runde1++;
    }
    runde1Gesamt += runde1;
    return `${breit} × ${tief} m mit ${neigung}°: ${runde1} von ${LAGEN.length}`;
  });
  pruefe(`Ein Haus mit Satteldach, das im Kataster fehlt, wird immer ein Vorschlag – nie still übergangen (${FORMEN.length} Hausformen, je ${LAGEN.length} Lagen im Raster)`, immerVorschlag, jeForm.join(" · "));
  if (runde1Gesamt > 0) hinweisOffen(`Ein Haus, das im Kataster fehlt, wird ein sicherer Baum in Runde 1 („Alle übernehmen“) vor allem bei größeren Häusern mit flacherem Dach, bei steilem Dach meist Runde 2 – in so vielen Lagen je Hausform: ${jeForm.join(" · ")}. Schwellen an Probegärten nachstellen (Bauplan F3).`);
}

// -------------------------------------------------------------------------
// Höhen runden: jede 0,1-m-Stufe eine eigene Zahl
// -------------------------------------------------------------------------
// Die Höhen im Gitter sind Float32-Zahlen; die Mitte einer Stufe steht dort
// mit einem kleinen Rest (2,35 als 2,3499999, 2,45 als 2,45000005). Einfach
// gerundet zeigten zwei benachbarte Stufen dieselbe Zahl, und 2,1, 2,4 oder
// 2,6 m kämen nie vor (Fund 7 der Prüfung von B1–B4). Jetzt zeigt jede
// Stufe ihre Obergrenze: 2,30 bis 2,39 m → 2,4.
{
  const stufen = [];
  for (let cm = 180; cm < 300; cm += 10) stufen.push(cm); // 1,80 … 2,90 m
  const obergrenzen = stufen.map((cm) => (cm + 10) / 100);
  // Gartenhaus mit Flachdach, 3 × 3 m, ohne Weichzeichnen: Jede Zelle des
  // Dachs liegt genau in der Stufe.
  const haeuser = stufen.map((cm) => erkenne(garten([quader(40, 18, 3, 3, (cm + 4) / 100)], {}, { weich: 0.01 })).gartenhaeuser.map((g) => g.hoehe));
  pruefe("Höhe eines Gartenhauses: jede 0,1-m-Stufe von 1,8 bis 3 m ergibt eine eigene Höhe – ihre Obergrenze (1,80–1,89 m → 1,9 · 2,30–2,39 m → 2,4 · 2,90–2,99 m → 3)", haeuser.every((h) => h.length === 1) && gleich(haeuser.map((h) => h[0]), obergrenzen), JSON.stringify(haeuser));
  // Hecke mit flachem Kamm (20 m lang, 2,6 m breit) an der Nordgrenze
  const hecken = stufen.map((cm) => erkenne(garten([quader(30, 38.2, 20, 2.6, (cm + 4) / 100)])).hecken.map((h) => h.hoehe));
  pruefe("… ebenso die Höhe einer Hecke (flacher Kamm in der Stufe): jede Stufe von 1,8 bis 3 m ihre Obergrenze", hecken.every((h) => h.length === 1) && gleich(hecken.map((h) => h[0]), obergrenzen), JSON.stringify(hecken));
}
{
  // Garage an der Grenze (im Kataster): ihre weiche Kante ist keine Hecke
  const garage = quader(45, 13, 6, 3, 2.6);
  const erg = erkenne(garten([garage], { gebaeude: [rechteck(42, 11.5, 6, 3)] }));
  pruefe("Garage direkt an der Grenze (im Kataster): keine Hecke an ihrer Kante", erg.hecken.length === 0 && erg.gartenhaeuser.length === 0, JSON.stringify(erg.hecken.map((h) => [h.laenge, h.seite])));
}

// -------------------------------------------------------------------------
// Ein ganzer Garten auf einmal
// -------------------------------------------------------------------------
const GANZER_GARTEN = [
  haus(14, 16, 11, 9, 4.5, 8.5),
  kuppel(34, 30, 9, 3.5, 2.5),
  kegel(42, 20, 11, 2.5, 1),
  quader(30, 39.3, 16, 1.4, 2.2), // Hecke Nordgrenze
  quader(45, 34, 3, 3, 2.5, 10), // Gartenhaus
  kuppel(7.5, 14, 8, 4, 3), // Nachbarbaum ragt 1,5 m herein
];
const GANZER_KATASTER = { gebaeude: [rechteck(14, 16, 11, 9)] };
{
  const eingabe = garten(GANZER_GARTEN, GANZER_KATASTER);
  const vorher = Float32Array.from(eingabe.gitter.werte);
  const erg = erkenne(eingabe);
  const eigene = erg.baeume.filter((b) => !hat(b, "nachbar")), nachbarn = erg.baeume.filter((b) => hat(b, "nachbar"));
  pruefe("Ganzer Garten: 2 eigene Bäume, 1 Nachbarbaum, 1 Hecke, 1 Gartenhaus", eigene.length === 2 && nachbarn.length === 1 && erg.hecken.length === 1 && erg.gartenhaeuser.length === 1, JSON.stringify({ eigene: eigene.map((b) => [b.hoehe, b.merkmale]), nachbarn: nachbarn.length, hecken: erg.hecken.map((h) => [h.laenge, h.seite]), haeuser: erg.gartenhaeuser.map((g) => [g.laenge, g.breite]) }));
  pruefe("… jede Liste nach Sicherheit sortiert", ["baeume", "hecken", "gartenhaeuser"].every((k) => erg[k].every((v, i, a) => !i || a[i - 1].sicherheit >= v.sicherheit)));
  pruefe("… keine Hinweise (Gitter reicht 10 m über das Grundstück hinaus)", erg.hinweise.length === 0, JSON.stringify(erg.hinweise));
  // Gleiche Eingabe → gleiches Ergebnis
  pruefe("… gleiche Eingabe, gleiches Ergebnis", gleich(erg, erkenne(garten(GANZER_GARTEN, GANZER_KATASTER))));
  pruefe("… das Höhengitter bleibt unverändert (die Erkennung rechnet auf einer eigenen Kopie)", gleich(vorher, eingabe.gitter.werte));
  // Alle Punkte in UTM-Metern, auf den Zentimeter
  const punkte = [...erg.baeume.flatMap((b) => [b.mitte, b.spitze]), ...erg.hecken.flatMap((h) => h.linie), ...erg.gartenhaeuser.flatMap((g) => g.ring)];
  pruefe("… alle Punkte in UTM-Metern (EPSG:25832) im Gitter, auf den Zentimeter gerundet", punkte.length > 0 && punkte.every(([e, n]) => e >= OST0 && e <= OST0 + 60 && n >= NORD0 - 50 && n <= NORD0 && aufSchritt(e, 0.01) && aufSchritt(n, 0.01)), `${punkte.length} Punkte`);
  // Zwei Flurstücke: die Kante dazwischen ist keine Grenze
  const zwei = erkenne(garten([quader(30, 25, 1, 14, 2)], { grundstueck: [rechteck(10, 10, 20.5, 30), rechteck(30.5, 10, 19.5, 30)] }));
  pruefe("Zwei Flurstücke eines Gartens: an der Kante dazwischen keine Grenzhecke", zwei.hecken.length === 0, JSON.stringify(zwei.hecken.map((h) => [h.laenge, h.seite])));
}

// -------------------------------------------------------------------------
// Rückfall: nur die 10 groben Höhenklassen (gitter.genau = "grob")
// -------------------------------------------------------------------------
{
  const formen = [kegel(25, 25, 9, 3.5, 1), quader(25, 39.2, 20, 1.6, 2), kuppel(40, 20, 7, 3, 2.5)];
  const fein = erkenne(garten(formen));
  const grobGarten = garten(formen, {}, { grob: true });
  const grob = erkenne(grobGarten);
  const b = grob.baeume.find((t) => abstand(t.mitte, 25, 25) < 1.5);
  pruefe("Grobe Klassen: Die Erkennung merkt es an gitter.genau – beide Bäume gefunden, Mitte auf 1 m genau", grobGarten.gitter.genau === "grob" && grob.baeume.length === 2 && b, JSON.stringify(grob.baeume.map((t) => [zurueck(t.mitte).map((v) => +v.toFixed(1)), t.hoehe])));
  pruefe("… Höhe als Spanne „5 bis 10 m“ (hoeheStufe), als Zahl die Mitte der Klasse (7,5 m)", b && gleich(b.hoeheStufe, { von: 5, bis: 10 }) && b.hoehe === 7.5, b && JSON.stringify({ hoehe: b.hoehe, hoeheStufe: b.hoeheStufe }));
  pruefe("… unsicherer als mit genauen Höhen", b && fein.baeume[0] && b.sicherheit < Math.max(...fein.baeume.map((t) => t.sicherheit)), b && `${b.sicherheit} gegen ${fein.baeume.map((t) => t.sicherheit)}`);
  const hk = grob.hecken[0];
  pruefe("… die Hecke wird trotzdem gefunden: Spanne „1,5 bis 3 m“, Mitte 2,25 m", grob.hecken.length === 1 && gleich(hk.hoeheStufe, { von: 1.5, bis: 3 }) && hk.hoehe === 2.25, JSON.stringify(grob.hecken.map((h) => [h.hoehe, h.hoeheStufe])));
  pruefe("… mit dem Hinweis „grob“ – den es bei genauen Höhen nicht gibt", grob.hinweise.includes("grob") && !fein.hinweise.includes("grob"), JSON.stringify([grob.hinweise, fein.hinweise]));
  pruefe("… mit genauen Höhen gibt es keine Spannen (kein Feld hoeheStufe)", [...fein.baeume, ...fein.hecken].every((f) => !("hoeheStufe" in f)));
}
{
  // Auch das Gartenhaus bekommt im Rückfall eine Spanne.
  const erg = erkenne(garten(GANZER_GARTEN, GANZER_KATASTER, { grob: true }));
  const gh = erg.gartenhaeuser[0];
  pruefe("Grobe Klassen im ganzen Garten: das Gartenhaus mit Spanne „1,5 bis 3 m“ (Mitte 2,25 m)", gh && gleich(gh.hoeheStufe, { von: 1.5, bis: 3 }) && gh.hoehe === 2.25, JSON.stringify(erg.gartenhaeuser.map((g) => [g.hoehe, g.hoeheStufe])));
  pruefe("… jeder Fund hat seine Spanne, und seine Höhe ist die Mitte einer groben Klasse", [...erg.baeume, ...erg.hecken, ...erg.gartenhaeuser].every(inGroberKlasse), JSON.stringify([...erg.baeume, ...erg.hecken, ...erg.gartenhaeuser].map((f) => [f.hoehe, f.hoeheStufe])));
  // Die oberste Klasse ist nach oben offen („über 50 m“): bis = null
  const mast = erkenne(garten([kuppel(25, 25, 60, 5, 10)], {}, { grob: true }));
  pruefe("… die oberste Klasse ist nach oben offen: Spanne { von: 50, bis: null }", mast.baeume.length === 1 && gleich(mast.baeume[0].hoeheStufe, { von: 50, bis: null }) && mast.baeume[0].hoehe === 50, JSON.stringify(mast.baeume.map((t) => [t.hoehe, t.hoeheStufe])));
}

// -------------------------------------------------------------------------
// Leere und kaputte Eingaben – nie ein Absturz
// -------------------------------------------------------------------------
{
  const flach = erkenne(garten([]));
  pruefe("Flacher Garten (nur Rasen): keine Vorschläge, keine Hinweise", flach.baeume.length + flach.hecken.length + flach.gartenhaeuser.length === 0 && flach.hinweise.length === 0);
  const g = garten([]);
  const kaputt = [
    ["ohne Eingabe", undefined, "kein-gitter"],
    ["Eingabe null", null, "kein-gitter"],
    ["ohne Gitter", { grundstueck: GRUNDSTUECK, gebaeude: [] }, "kein-gitter"],
    ["Höhen passen nicht zum Gitter", { ...g, gitter: { ...g.gitter, werte: new Float32Array(10) } }, "kein-gitter"],
    ["Rand passt nicht zur Zahl der Zellen", { ...g, gitter: { ...g.gitter, ost: g.gitter.ost + 10 } }, "kein-gitter"],
    ["Rückfall ohne Klassen", { ...g, gitter: { ...g.gitter, genau: "grob", stufen: undefined } }, "kein-gitter"],
    ["ohne Grundstück", { ...g, grundstueck: [] }, "kein-grundstueck"],
    ["Grundstück außerhalb des Gitters", { ...g, grundstueck: [[[0, 0], [10, 0], [10, 10], [0, 10]]] }, "ausserhalb"],
    ["alle Höhen fehlen", { ...g, gitter: { ...g.gitter, werte: new Float32Array(120 * 100).fill(NaN) } }, "keine-hoehen"],
    ["unsinnige Ringe", { ...g, gebaeude: [null, 5, [[1, 2]], { ring: "x" }], grundstueck: [GRUNDSTUECK[0], [[NaN, 1]]] }, null],
  ];
  for (const [name, eingabe, hinweis] of kaputt) {
    let erg, fehler = "";
    try { erg = erkenne(eingabe); } catch (e) { fehler = e.message; }
    const leer = erg && erg.baeume.length + erg.hecken.length + erg.gartenhaeuser.length === 0;
    pruefe(`Kaputte Eingabe (${name}): kein Absturz, leeres Ergebnis${hinweis ? `, Hinweis „${hinweis}“` : ", kein Hinweis"}`, !fehler && leer && gleich(erg.hinweise, hinweis ? [hinweis] : []), fehler || JSON.stringify(erg && erg.hinweise));
  }
  // Gut ein Drittel des Grundstücks ohne Höhen (15 von 40 m Breite)
  const teil = garten([kuppel(30, 20, 7, 3, 2.5)]);
  for (let j = 0; j < 100; j++) for (let i = 20; i < 50; i++) { teil.gitter.werte[j * 120 + i] = NaN; teil.gitter.stufe[j * 120 + i] = H.KEINE_DATEN; }
  const t = erkenne(teil);
  pruefe("Gut ein Drittel des Grundstücks ohne Höhen: Hinweis „luecken“, der Baum wird trotzdem gefunden", t.hinweise.includes("luecken") && t.baeume.length === 1, JSON.stringify(t.hinweise));
  // Zu knapper Ausschnitt
  const knapp = erkenne({ ...garten([]), grundstueck: [rechteck(2, 2, 56, 46)] });
  pruefe("Gitter reicht kaum über das Grundstück hinaus: Hinweis „rand-knapp“ (Nachbarbäume fehlen vielleicht)", gleich(knapp.hinweise, ["rand-knapp"]), JSON.stringify(knapp.hinweise));
}

// -------------------------------------------------------------------------
// Ein Gitter, das in Wahrheit nur 1 m fein ist (so liefert der Dienst bei
// 0,5 m je Bildpunkt): je 2 × 2 Zellen gleich – Hinweis, Bäume trotzdem
// -------------------------------------------------------------------------
{
  const g = garten([kuppel(22, 25, 10, 3.5, 3), kuppel(35, 20, 7, 3, 2.5)]);
  const { spalten, zeilen, werte, stufe } = g.gitter;
  const grob1m = { ...g.gitter, werte: Float32Array.from(werte), stufe: Uint8Array.from(stufe) };
  for (let j = 0; j < zeilen; j++) for (let i = 0; i < spalten; i++) {
    const von = (j - (j % 2)) * spalten + (i - (i % 2));
    grob1m.werte[j * spalten + i] = werte[von];
    grob1m.stufe[j * spalten + i] = stufe[von];
  }
  const erg = erkenne({ ...g, gitter: grob1m });
  pruefe("1-m-Gitter (je 2 × 2 Zellen gleich): Hinweis „doppelt“, beide Bäume trotzdem gefunden", erg.hinweise.includes("doppelt") && erg.baeume.length === 2, JSON.stringify({ hinweise: erg.hinweise, baeume: erg.baeume.map((b) => b.hoehe) }));
  pruefe("… ein echtes 0,5-m-Gitter bekommt diesen Hinweis nicht", !erkenne(g).hinweise.includes("doppelt"));
}

// -------------------------------------------------------------------------
// Echte Höhen: Bild A (Coesfeld, 0,25 m je Bildpunkt, unser Farbstil) und
// Flurstück 13 – der Beispielgarten der Attrappe
// -------------------------------------------------------------------------
const KATASTER = JSON.parse(fs.readFileSync(new URL("./daten/erkennung/coesfeld_kataster.json", import.meta.url), "utf-8"));
const HOEHEN = new URL("./daten/hoehen/", import.meta.url);
const GEBAEUDE = KATASTER.gebaeude.map((g) => g.ring25832);
const FLURSTUECK_13 = KATASTER.flurstuecke.find((f) => f.id === "DENW51AL2000CHqLFL").ring25832;
const NACHBARGARTEN = KATASTER.flurstuecke.find((f) => f.id === "DENW51AL2000Bu2tFL").ring25832;

// Ein Bild der Live-Probe lesen – ganz oder nur einen Ausschnitt daraus
// (rahmen in ganzen Metern), so wie die App ihn anfragen würde.
async function liesGitter(name, rahmen) {
  const info = JSON.parse(fs.readFileSync(new URL(name + ".json", HOEHEN), "utf-8"));
  const bild = await H.pngZuRgba(new Uint8Array(fs.readFileSync(new URL(name + ".png", HOEHEN))));
  if (!rahmen) return H.gitterAusBild(bild, H.mitGroesse(info.rahmen));
  const je = 4; // Bildpunkte je Meter
  const x0 = (rahmen.west - info.rahmen.west) * je, y0 = (info.rahmen.nord - rahmen.nord) * je;
  const breite = (rahmen.ost - rahmen.west) * je, hoehe = (rahmen.nord - rahmen.sued) * je;
  const rgba = new Uint8ClampedArray(breite * hoehe * 4);
  for (let y = 0; y < hoehe; y++) rgba.set(bild.rgba.subarray(4 * ((y0 + y) * bild.breite + x0), 4 * ((y0 + y) * bild.breite + x0 + breite)), 4 * y * breite);
  return H.gitterAusBild({ breite, hoehe, rgba }, H.mitGroesse(rahmen));
}
// Liegt ein Punkt in einem Ring? (gerade-ungerade)
function imRing([x, y], ring) {
  let drin = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) drin = !drin;
  }
  return drin;
}
// Abstand eines Punkts zur Grenzlinie eines Rings (m)
function abstandZurLinie(p, ring) {
  let best = Infinity;
  for (let i = 0; i + 1 < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy));
  }
  return best;
}
const funde = (e) => `${e.baeume.filter((b) => !hat(b, "nachbar")).length} eigene Bäume, ${e.baeume.filter((b) => hat(b, "nachbar")).length} Nachbarbäume, ${e.hecken.length} Hecken, ${e.gartenhaeuser.length} Gartenhäuser`;

{
  // Der Ausschnitt, den die App holen würde: Flurstück 13 plus 15 m Rand –
  // soweit Bild A reicht (nach Osten nur 7,8 m, nach Norden 14,9 m).
  const voll = H.rahmenUm([{ ring25832: FLURSTUECK_13 }], H.RAND_M);
  const infoA = JSON.parse(fs.readFileSync(new URL("A_coesfeld_block.json", HOEHEN), "utf-8")).rahmen;
  const rahmen = { west: Math.max(voll.west, infoA.west), sued: Math.max(voll.sued, infoA.sued), ost: Math.min(voll.ost, infoA.ost), nord: Math.min(voll.nord, infoA.nord) };
  const gitter = await liesGitter("A_coesfeld_block", rahmen);
  const eingabe = { gitter, grundstueck: [FLURSTUECK_13], gebaeude: GEBAEUDE };
  const erg = erkenne(eingabe);
  const eigene = erg.baeume.filter((b) => !hat(b, "nachbar"));
  pruefe(`Echtes Bild A, Flurstück 13 (Ausschnitt ${gitter.spalten} × ${gitter.zeilen} Zellen, wie die App ihn holt): 4 bis 6 eigene Bäume`, gitter.genau === "fein" && eigene.length >= 4 && eigene.length <= 6, funde(erg));
  const hk = erg.hecken[0];
  pruefe("… genau eine Hecke: an der Nordgrenze beim Nachbarn (seite „aussen“), rund 8 m lang und 1,9 m hoch", erg.hecken.length === 1 && hk.seite === "aussen" && etwa(hk.laenge, 8, 1) && etwa(hk.hoehe, 1.9, 0.3), JSON.stringify(erg.hecken.map((h) => [h.laenge, h.hoehe, h.breite, h.seite])));
  const imGebaeude = erg.baeume.filter((b) => GEBAEUDE.some((ring) => imRing(b.mitte, ring) || imRing(b.spitze, ring)));
  pruefe("… kein Baum in einem Gebäude aus dem Kataster (weder Mitte noch Spitze)", erg.baeume.length > 0 && imGebaeude.length === 0, JSON.stringify(imGebaeude.map((b) => b.mitte)));
  pruefe("… „nachbar“ tragen genau die Bäume, deren Spitze außerhalb des Flurstücks steht", erg.baeume.every((b) => hat(b, "nachbar") === !imRing(b.spitze, FLURSTUECK_13)), JSON.stringify(erg.baeume.map((b) => [b.merkmale, imRing(b.spitze, FLURSTUECK_13)])));
  // „an-grenze“ wird von Zellmitte zu Zellmitte gemessen; an der Grenzlinie
  // selbst heißt das: mit dem Merkmal höchstens 1 m, ohne mehr als 0,5 m.
  const grenzAbstand = erg.baeume.map((b) => [hat(b, "an-grenze"), +abstandZurLinie(b.spitze, FLURSTUECK_13).toFixed(2)]);
  pruefe("… „an-grenze“ passt zur Grenzlinie: mit dem Merkmal steht die Spitze höchstens 1 m von ihr, ohne mehr als 0,5 m", grenzAbstand.some(([an]) => an) && grenzAbstand.every(([an, d]) => (an ? d <= 1 : d > 0.5)), JSON.stringify(grenzAbstand));
  pruefe("… Hinweis „rand-knapp“ (Bild A reicht nur 7,8 m östlich über das Flurstück hinaus) – sonst keiner", gleich(erg.hinweise, ["rand-knapp"]), JSON.stringify(erg.hinweise));
  // Der ganze Block (102 m × 102 m) statt des Ausschnitts: dieselben Funde
  const block = erkenne({ ...eingabe, gitter: await liesGitter("A_coesfeld_block") });
  pruefe("… im ganzen Block A (204 × 204 Zellen) dieselben Funde wie im Ausschnitt", gleich(block.baeume, erg.baeume) && gleich(block.hecken, erg.hecken) && gleich(block.gartenhaeuser, erg.gartenhaeuser), funde(block));
  // Ohne die Gebäude des Katasters: Häuser sähen aus wie Bäume
  const ohne = erkenne({ ...eingabe, gebaeude: [] });
  const inHaus = ohne.baeume.filter((b) => KATASTER.gebaeude.some((g) => g.funktion === "Wohngebäude" && imRing(b.mitte, g.ring25832)));
  pruefe("… ohne die Gebäude des Katasters hielte die Erkennung ein Wohnhaus für einen Baum (darum braucht sie alle Gebäude, auch die der Nachbarn)", inHaus.length >= 1, JSON.stringify(inHaus.map((b) => [b.hoehe, b.sicherheit])));
  // Bekannte Schwäche: das Gartenhaus mit flachem Dach an einer Baumkrone
  const uebersehen = KATASTER.uebersehen;
  const gefunden = erg.gartenhaeuser.some((g) => g.ring.some((p) => imRing(p, uebersehen.ring25832)) || uebersehen.ring25832.some((p) => imRing(p, g.ring)));
  if (!gefunden) hinweisOffen(`Das flache Gartenhaus in Flurstück 13 (${de(uebersehen.laenge)} × ${de(uebersehen.breite)} m, ${de(uebersehen.hoehe)} m hoch, an einer Baumkrone) findet die Erkennung nicht (Bauplan F2).`);

  // Rechenzeit für diesen einen Garten (Flurstück 13 mit Rand). Gemessen
  // wird siebenmal; es zählt der schnellste Lauf – so stört eine kurze Last
  // auf dem Rechner (etwa durch Browser-Tests nebenher) nicht.
  E.erkenne(eingabe); // aufwärmen
  const zeiten = [];
  for (let i = 0; i < 7; i++) { const t0 = performance.now(); E.erkenne(eingabe); zeiten.push(performance.now() - t0); }
  zeiten.sort((a, b) => a - b);
  pruefe("Rechenzeit für einen Garten (Flurstück 13 mit Rand, in Node) unter 100 ms", zeiten[0] < 100, `schnellster Lauf ${zeiten[0].toFixed(1)} ms, mittlerer ${zeiten[3].toFixed(1)} ms`);
}

// -------------------------------------------------------------------------
// Echte Höhen im Rückfall: Standardbild D gegen das feine Bild B derselben
// Stelle (62 m × 60 m; Flurstück 13 und der Nachbargarten im Westen reichen
// darüber hinaus)
// -------------------------------------------------------------------------
{
  const B = await liesGitter("B_coesfeld_ausschnitt"), D = await liesGitter("D_coesfeld_ausschnitt_standard");
  const fein = erkenne({ gitter: B, grundstueck: [FLURSTUECK_13], gebaeude: GEBAEUDE });
  const grob = erkenne({ gitter: D, grundstueck: [FLURSTUECK_13], gebaeude: GEBAEUDE });
  pruefe("Echtes Standardbild D (Rückfall), Flurstück 13: Hinweis „grob“, jeder Baum mit Spanne statt Höhe (hoehe = Mitte der Klasse)", D.genau === "grob" && grob.hinweise.includes("grob") && grob.baeume.length > 0 && grob.baeume.every(inGroberKlasse), JSON.stringify(grob.baeume.map((b) => [b.hoehe, b.hoeheStufe])));
  pruefe("… im feinen Bild B derselben Stelle: kein Hinweis „grob“, keine Spannen", B.genau === "fein" && !fein.hinweise.includes("grob") && fein.baeume.every((b) => !("hoeheStufe" in b)), JSON.stringify(fein.hinweise));
  // Jeder Baum aus D steht auch in B, und seine genaue Höhe aus B liegt in
  // der Spanne aus D (bis auf die Rundung auf 0,5 m).
  const paare = grob.baeume.map((g) => {
    const f = fein.baeume.reduce((best, b) => (Math.hypot(b.mitte[0] - g.mitte[0], b.mitte[1] - g.mitte[1]) < Math.hypot(best.mitte[0] - g.mitte[0], best.mitte[1] - g.mitte[1]) ? b : best), fein.baeume[0]);
    return { abstand: Math.hypot(f.mitte[0] - g.mitte[0], f.mitte[1] - g.mitte[1]), fein: f.hoehe, spanne: g.hoeheStufe };
  });
  pruefe("… jeder Baum aus D steht auch in B (höchstens 1,5 m daneben), und seine genaue Höhe aus B liegt in der Spanne aus D", paare.length > 0 && paare.every((p) => p.spanne && p.abstand <= 1.5 && p.fein >= p.spanne.von - 0.25 && p.fein < p.spanne.bis + 0.25), JSON.stringify(paare.map((p) => [+p.abstand.toFixed(1), p.fein, p.spanne && `${p.spanne.von}–${p.spanne.bis}`])));
  // Die Hecke im Nachbargarten im Westen
  const heckeFein = erkenne({ gitter: B, grundstueck: [NACHBARGARTEN], gebaeude: GEBAEUDE }).hecken;
  const heckeGrob = erkenne({ gitter: D, grundstueck: [NACHBARGARTEN], gebaeude: GEBAEUDE }).hecken;
  pruefe("… eine Hecke im Nachbargarten: in D mit der Spanne „1,5 bis 3 m“ (Mitte 2,25 m); ihre genaue Höhe aus B liegt darin", heckeGrob.length === 1 && heckeFein.length === 1 && gleich(heckeGrob[0].hoeheStufe, { von: 1.5, bis: 3 }) && heckeGrob[0].hoehe === 2.25 && heckeFein[0].hoehe >= 1.5 && heckeFein[0].hoehe < 3, JSON.stringify([heckeGrob.map((h) => [h.laenge, h.hoehe, h.hoeheStufe]), heckeFein.map((h) => [h.laenge, h.hoehe])]));
}

// -------------------------------------------------------------------------
// Rechenzeit: 100 m × 100 m (200 × 200 Zellen) mit vielen Bäumen
// -------------------------------------------------------------------------
{
  const w = 200, h = 200, roh = new Float32Array(w * h);
  let saat = 11;
  const zufall = () => { saat = (saat * 1664525 + 1013904223) % 4294967296; return saat / 4294967296; };
  const baeume = [];
  for (let i = 0; i < 70; i++) baeume.push([zufall() * 100, zufall() * 100, 4 + zufall() * 12, 1.5 + zufall() * 4]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + 0.5) * 0.5, y = 100 - (j + 0.5) * 0.5;
    let v = 0.05;
    for (const [cx, cy, Hb, R] of baeume) { const r = Math.hypot(x - cx, y - cy); if (r < R) v = Math.max(v, Hb * 0.4 + Hb * 0.6 * Math.sqrt(1 - (r / R) ** 2)); }
    roh[j * w + i] = v;
  }
  const gitter = K.alsGitter(roh, { west: OST0, sued: NORD0 - 100, ost: OST0 + 100, nord: NORD0 });
  const eingabe = { gitter, grundstueck: [[[OST0 + 10, NORD0 - 90], [OST0 + 90, NORD0 - 90], [OST0 + 90, NORD0 - 10], [OST0 + 10, NORD0 - 10]]], gebaeude: [] };
  E.erkenne(eingabe); // aufwärmen
  const t0 = performance.now();
  const n = 5;
  let erg;
  for (let i = 0; i < n; i++) erg = E.erkenne(eingabe);
  const ms = (performance.now() - t0) / n;
  alleErgebnisse.push(erg);
  pruefe("Rechenzeit für 100 m × 100 m unter 1 s (in Node)", ms < 1000, `${ms.toFixed(1)} ms je Durchlauf, ${erg.baeume.length} Bäume, ${erg.hecken.length} Hecken`);
}

// -------------------------------------------------------------------------
// Kennwörter und Felder – über alle Ergebnisse dieses Tests
// -------------------------------------------------------------------------
pruefe("Kennwörter: die festen Listen aus dem Bauplan (Merkmale, Seiten, Hinweise – dazu vier Hinweise für ein leeres Ergebnis)", gleich(E.MERKMALE, { baum: ["nachbar", "an-grenze", "am-haus", "laenglich", "flach", "eckig"], gartenhaus: ["anbau"] }) && gleich(E.SEITEN, ["innen", "grenze", "aussen"]) && gleich(E.HINWEISE, ["grob", "doppelt", "rand-knapp", "luecken", "kein-gitter", "kein-grundstueck", "ausserhalb", "keine-hoehen"]));
{
  const unbekannt = [];
  const reihenfolgeOk = (liste, fest) => liste.every((m, i) => fest.includes(m) && (!i || fest.indexOf(liste[i - 1]) < fest.indexOf(m)));
  for (const erg of alleErgebnisse) {
    for (const b of erg.baeume) if (!reihenfolgeOk(b.merkmale, E.MERKMALE.baum)) unbekannt.push(b.merkmale);
    for (const g of erg.gartenhaeuser) if (!reihenfolgeOk(g.merkmale, E.MERKMALE.gartenhaus)) unbekannt.push(g.merkmale);
    for (const h of erg.hecken) if (!E.SEITEN.includes(h.seite)) unbekannt.push(h.seite);
    for (const h of erg.hinweise) if (!E.HINWEISE.includes(h)) unbekannt.push(h);
  }
  const anzahl = alleErgebnisse.reduce((s, e) => s + e.baeume.length + e.hecken.length + e.gartenhaeuser.length, 0);
  const unsortiert = alleErgebnisse.filter((erg) => ["baeume", "hecken", "gartenhaeuser"].some((k) => erg[k].some((v, i, a) => i && a[i - 1].sicherheit < v.sicherheit)));
  pruefe("In allen Ergebnissen dieses Tests ist jede Liste nach Sicherheit sortiert, die sicherste zuerst", unsortiert.length === 0, `${unsortiert.length} unsortiert`);
  pruefe("… nur Wörter aus den festen Listen – Merkmale in ihrer festen Reihenfolge", unbekannt.length === 0, `${alleErgebnisse.length} Ergebnisse, ${anzahl} Funde${unbekannt.length ? ": " + JSON.stringify(unbekannt) : ""}`);
  // Genau diese Felder – keine Texte (die macht vorschlaege.js)
  const FELDER = {
    baeume: ["mitte", "spitze", "radius", "hoehe", "kronenflaeche", "imGrundstueck", "sicherheit", "merkmale"],
    hecken: ["linie", "laenge", "hoehe", "breite", "seite", "sicherheit"],
    gartenhaeuser: ["ring", "flaeche", "hoehe", "laenge", "breite", "sicherheit", "merkmale"],
  };
  const falsch = [];
  for (const erg of alleErgebnisse) {
    const grob = erg.hinweise.includes("grob");
    for (const [liste, felder] of Object.entries(FELDER)) {
      for (const f of erg[liste]) {
        const soll = [...felder, ...(grob ? ["hoeheStufe"] : [])].sort();
        if (!gleich(Object.keys(f).sort(), soll)) falsch.push([liste, Object.keys(f)]);
      }
    }
  }
  pruefe("… jeder Fund hat genau die beschriebenen Felder (kein Text wie „begruendung“; im Rückfall dazu „hoeheStufe“)", falsch.length === 0, falsch.length ? JSON.stringify(falsch.slice(0, 3)) : "");
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
