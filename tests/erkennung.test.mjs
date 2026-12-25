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
//    Laubbaum, zwei sich berührende Kronen, ein Baum mit zwei Buckeln, zwei
//    verwachsene Kronen mit deutlicher Senke (zwei Bäume – der abgetrennte
//    nie in Runde 1, auch nicht nahe der Schwelle und unter Messrauschen),
//    eine Krone an Zellen ohne Höhe (nicht geteilt) und große, unregelmäßige
//    Kronen (je ein Baum), ein kleiner Baum als Schulter einer großen Krone
//    (bleibt unerkannt, verändert sie aber nicht), Bäume an und jenseits der
//    Grenze, jedes Merkmal einzeln, Hecken an der Grenze (innen, auf der
//    Grenze, beim Nachbarn, über Eck), eine Hecke, die stellenweise
//    niedriger ist oder kurz fehlt (eine lange Hecke), kurze geschnittene
//    Hecken (bleiben), Autos (nie eine lange Hecke, nie in Runde 1,
//    verlängern keine Hecke), Konifere und Strauch hinter einer Hecke
//    (verlängern sie nicht), ein kleiner Baum in der Hecke und eine Mauer
//    am Haus (keine Hecke), Hauswand und Dachkante an der Grenze (keine
//    Hecke), eine Hecke an der Hausecke (ab der Ecke), eine Hecke über einen
//    Baum in ihrer Flucht hinweg (so hoch und breit wie die Hecke allein;
//    vor einem höheren Gebüsch des Nachbarn wird das Stück dahinter ein
//    eigenes, nie in Runde 1 – auch unter Messrauschen; nicht versetzt,
//    nicht über eine Einfahrt, nicht in Auto, Beet oder Haus hinein, nicht
//    über einen großen Baum oder einen 3 m neben der Flucht) und die
//    Gegenproben aus der Prüfung der Brücke (Kronenrand eines Nachbarbaums
//    – auch über dem Ende der Hecke und länglich –, Carport ohne Kataster,
//    große Krone, eine weitere Krone nach der Brücke, Schuppen ohne
//    Kataster, Autos in vielen Lagen, Carport-Kante oder niedriges Auto
//    zwischen dem Baum und einer weiteren Hecke, ein Haus oder eine
//    Lücke im Höhenmodell hinter dem Baum, Beet und flaches Dach – je in
//    mehreren Lagen, teils unter Messrauschen), die gemessene Länge einer
//    Hecke mit Brücke (eine gewöhnliche Lücke zählt mit, auch wenn die
//    Stücke etwas versetzt sind), ein Baum im Garten, dessen Krone ein
//    Keim ist, ein Schuppen
//    (auch als Anbau), Häuser mit und ohne Eintrag im Kataster (ein Haus,
//    das dort fehlt, wird immer ein Vorschlag), das Runden der Höhen (jede
//    0,1-m-Stufe eine eigene Zahl), der Rückfall
//    auf die groben Klassen (Spannen statt Höhen), kaputte Eingaben, ein
//    Gitter, das nur 1 m fein ist, gleiche Ergebnisse bei gleicher Eingabe
//    und die Rechenzeit.
// 2. Echte Höhen der Live-Probe vom 23.12.2026 (tests/daten/hoehen/) mit
//    dem Kataster-Auszug tests/daten/erkennung/coesfeld_kataster.json:
//    Bild A mit Flurstück 13, dem Beispielgarten der Attrappe (4 bis 6
//    eigene Bäume, eine Hecke, kein Baum in einem Gebäude, die Rechenzeit;
//    im ganzen Block teilt die Trennung keine Krone – auch nicht, wenn das
//    Bild knapp neben einer Krone endet; unter Messrauschen kommt kein
//    abgetrennter Baum in Runde 1), und das Standardbild D (Rückfall) gegen
//    das feine Bild B derselben Stelle (dort läuft die Hecke im
//    Nachbargarten über den Fuß eines Baums hinweg).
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
const { OST0, NORD0, P, zurueck, rechteck, GRUNDSTUECK, kegel, kuppel, ellipse, quader, haus, auto, garten, abstand, zufallsfolge, verrausche } = K;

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
// Die Schwellen: wie im Entwurf – dazu die nachgeschärften (Kronen trennen,
// Hecken weiterverfolgen und vor etwas Höherem oder einem Auto beenden, über
// einen Baum in ihrer Flucht hinweg, Zweifelhaftes nie in Runde 1)
// -------------------------------------------------------------------------
pruefe("Schwellen (STANDARD) wie im Entwurf, dazu die nachgeschärften (trenn…, heckeFolge…, heckeLuecke, heckeHoeher…, heckeBruecke…, heckeFluchtFenster, heckeZweifel…, heckeAuto…, zweifelMax)", gleich(E.STANDARD, {
  baumMinHoehe: 3, baumKroneAnteil: 0.4, baumKroneMin: 1.5, baumAnstieg: 0.3, baumVerschmelzen: 0.8, baumMinFlaeche: 2.5, baumAbstandHaus: 1.0, nachbarMinFlaeche: 1,
  trennAbstand: 2.5, trennAnteil: 0.65, trennMinHoehe: 5, trennSenke: 0.5,
  heckeMinHoehe: 1.0, heckeMaxHoehe: 6.5, heckeMaxBreite: 3.5, heckeMinLaenge: 3, heckeAussen: 2.0, heckeInnen: 5.0, heckeAbstandHaus: 0.75,
  heckeFolgeHoehe: 0.6, heckeFolgeBreite: 2.0, heckeLuecke: 2.0, heckeHoeherPlus: 1.0, heckeHoeherFaktor: 1.5,
  heckeBrueckeAbstand: 1.0, heckeBrueckeMax: 6.0, heckeFluchtFenster: 4, heckeZweifelAnteil: 0.5, heckeZweifelAbKrone: 0.5, heckeZweifelStrecke: 1.0,
  heckeAutoMinLaenge: 2.5, heckeAutoLaenge: 5.5, heckeAutoHoehe: 1.6, heckeAutoBreiteJeHoehe: 0.8, heckeAutoBreiteUnten: 1.5,
  hausMinHoehe: 1.8, hausMaxHoehe: 5.0, hausMinFlaeche: 3, hausMaxFlaeche: 40, hausAbstandKataster: 0.75,
  minSicherheit: 0.3, randEmpfohlen: 8, zweifelMax: 0.55,
}), JSON.stringify(E.STANDARD));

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
  // Zwei Bäume in einer Krone trennen (findeBaeume, Schritt 3b): Stehen zwei
  // Bäume dicht nebeneinander, verwachsen ihre Kronen im Höhenmodell zu
  // einer. Hier zwei Laubbäume, 13 und 12 m hoch, Kronen je 5 m breit
  // (Kronenansatz 4 m), die Stämme 3,5 m auseinander: Zwischen den Spitzen
  // liegt eine Senke von gut 1 m.
  const formen = [kuppel(23, 25, 13, 2.5, 4), kuppel(26.5, 25, 12, 2.5, 4)];
  const zwei = erkenne(garten(formen));
  const ohneTrennung = E.erkenne(garten(formen), { trennSenke: Infinity });
  const [a, b] = [...zwei.baeume].sort((p, q) => q.hoehe - p.hoehe);
  pruefe("Zwei verwachsene Kronen mit deutlicher Senke (13 und 12 m hoch, Stämme 3,5 m auseinander): zwei Bäume – ohne die Trennung wäre es einer", zwei.baeume.length === 2 && ohneTrennung.baeume.length === 1, `${zwei.baeume.length} Bäume, ohne Trennung ${ohneTrennung.baeume.length}: ${JSON.stringify(zwei.baeume.map((t) => [zurueck(t.spitze).map((v) => +v.toFixed(1)), t.hoehe, t.radius]))}`);
  pruefe("… jeder an seiner Stelle (Spitze auf 0,5 m genau), 13 und 12 m hoch, Kronenradius je 2,5 m ± 0,6 m, keine Merkmale", a && b && abstand(a.spitze, 23, 25) <= 0.5 && abstand(b.spitze, 26.5, 25) <= 0.5 && a.hoehe === 13 && b.hoehe === 12 && etwa(a.radius, 2.5, 0.6) && etwa(b.radius, 2.5, 0.6) && gleich(a.merkmale, []) && gleich(b.merkmale, []), JSON.stringify(zwei.baeume.map((t) => [zurueck(t.spitze).map((v) => +v.toFixed(2)), t.hoehe, t.radius, t.merkmale])));
  // Ob dort wirklich zwei Bäume stehen, entscheidet das Höhenmodell nicht
  // verlässlich (siehe unten, Messrauschen): Der abgetrennte, niedrigere Baum
  // ist nie sicherer als zweifelMax – er kommt einzeln zum Prüfen, nie über
  // „Alle übernehmen“. Der höhere bleibt sicher.
  const ohneDeckel = E.erkenne(garten(formen), { zweifelMax: 1 }).baeume.find((t) => t.hoehe === 12);
  pruefe("… der abgetrennte (12 m) nie in Runde 1: Sicherheit höchstens zweifelMax (0,55, unter 0,6) – ohne diesen Deckel wäre er so sicher wie der höhere; der höhere (13 m) bleibt in Runde 1", a && b && a.sicherheit >= V.SICHER_AB && b.sicherheit <= E.STANDARD.zweifelMax && E.STANDARD.zweifelMax < V.SICHER_AB && ohneDeckel && ohneDeckel.sicherheit >= V.SICHER_AB, a && b && `13 m: ${a.sicherheit}, 12 m: ${b.sicherheit} (ohne Deckel ${ohneDeckel && ohneDeckel.sicherheit})`);
  // Eine Krone, an der Zellen ohne Höhe liegen (eine Lücke im Höhenmodell),
  // ist angeschnitten: Ihr fehlt ein Stück, und die Trennung könnte sich
  // dort verrechnen. Sie wird nicht geteilt. Hier dasselbe Paar, links neben
  // der Krone des 13 m hohen Baums ein Streifen ohne Höhen (1 m breit).
  const mitLuecke = garten(formen);
  const werte = Float32Array.from(mitLuecke.gitter.werte);
  for (let j = 0; j < mitLuecke.gitter.zeilen; j++) for (let i = 0; i < mitLuecke.gitter.spalten; i++) {
    const x = (i + 0.5) * K.ZELLE, y = K.HOEHE_M - (j + 0.5) * K.ZELLE;
    if (x >= 19.5 && x <= 20.5 && y >= 23.5 && y <= 26.5) werte[j * mitLuecke.gitter.spalten + i] = NaN;
  }
  const luecke = erkenne({ ...mitLuecke, gitter: { ...mitLuecke.gitter, werte } });
  pruefe("Dasselbe Paar, an der Krone eine Lücke im Höhenmodell (Zellen ohne Höhe): nicht geteilt – ein Baum", luecke.baeume.length === 1, JSON.stringify(luecke.baeume.map((t) => [zurueck(t.spitze).map((v) => +v.toFixed(1)), t.hoehe, t.radius])));
}
{
  // Nahe an den Schwellen der Trennung (so knapp wie das bestätigte Paar im
  // Probegarten): zwei künstliche Bäume, 13 und 12,5 m hoch, Kronenansatz
  // 5 m, ihre Spitzen 2,7 m auseinander (schräg im Raster), dazwischen gut
  // 0,5 m Senke.
  // Ohne Rauschen werden es zwei Bäume; der abgetrennte kommt in Runde 2.
  const paar = garten([kuppel(25 - 1.275, 25 - 0.525, 13, 2.25, 5), kuppel(25 + 1.275, 25 + 0.525, 12.5, 2.25, 5)]);
  const runde1 = (e) => e.baeume.filter((t) => !hat(t, "nachbar") && t.sicherheit >= V.SICHER_AB);
  const ohne = erkenne(paar);
  const hoch = ohne.baeume.find((t) => t.hoehe === 13);
  pruefe("Zwei Bäume nahe an den Schwellen der Trennung (Spitzen 2,7 m auseinander, gut 0,5 m Senke): zwei Bäume – in Runde 1 nur der höhere (13 m), der abgetrennte darunter", ohne.baeume.length === 2 && runde1(ohne).length === 1 && runde1(ohne)[0] === hoch && ohne.baeume.every((t) => t === hoch || t.sicherheit <= E.STANDARD.zweifelMax), JSON.stringify(ohne.baeume.map((t) => [t.hoehe, t.sicherheit])));
  // Leichtes Messrauschen (siehe verrausche in kuenstlich.mjs: eine zufällige
  // Höhe in der Stufe jeder Zelle, Streuung 0,05 m) kippt die Trennung: mal
  // zwei Bäume, mal einer. Was in Runde 1 kommt, bleibt aber gleich – genau
  // der höhere Baum, in jedem Lauf. (Feste Zufallsfolge: 20 Läufe, jedes Mal
  // dieselben.)
  const zufall = zufallsfolge(1);
  let geteilt = 0;
  const abweichend = [];
  for (let lauf = 1; lauf <= 20; lauf++) {
    const e = E.erkenne({ ...paar, gitter: verrausche(paar.gitter, 0.05, zufall) });
    if (e.baeume.length >= 2) geteilt++;
    const r1 = runde1(e);
    if (r1.length !== 1 || !(abstand(r1[0].spitze, 25 - 1.275, 25 - 0.525) <= 1)) abweichend.push(`Lauf ${lauf}: ${JSON.stringify(e.baeume.map((t) => [t.hoehe, t.sicherheit]))}`);
  }
  pruefe(`… unter leichtem Messrauschen (20 Läufe, feste Zufallsfolge): mal geteilt, mal nicht (geteilt in ${geteilt} von 20) – in Runde 1 aber jedes Mal genau der höhere Baum`, geteilt > 0 && geteilt < 20 && abweichend.length === 0, abweichend.slice(0, 3).join(" · "));
}
{
  // Eine große, unregelmäßige Krone bleibt ein Baum. (a) Zwei Buckel weit
  // auseinander, aber ohne Senke dazwischen: zwei Kuppeln, 12 und 11,8 m
  // hoch, Kronen je 6 m breit, 3,5 m auseinander – so hoch verwachsen
  // (Kronenansatz 9 m), dass die Krone dazwischen kaum einsinkt.
  const flach = erkenne(garten([kuppel(23.25, 25, 12, 3, 9), kuppel(26.75, 25, 11.8, 3, 9)]));
  pruefe("Eine unregelmäßige Krone mit flacher Senke (zwei Buckel 3,5 m auseinander, dazwischen kaum tiefer): ein Baum", flach.baeume.length === 1, JSON.stringify(flach.baeume.map((t) => [t.hoehe, t.radius, t.merkmale])));
  // (b) Eine große Krone (13 m breit, 11 m hoch) mit zwei Buckeln von gut
  // 12 m, 3 m auseinander: Dazwischen sinkt sie gut 0,5 m ein – aber beide
  // Buckel liegen nah an der Mitte der großen Krone.
  const gross = erkenne(garten([kuppel(25, 25, 11, 6.5, 4), kuppel(23.5, 25, 12, 1.5, 10.2), kuppel(26.5, 25, 11.8, 1.5, 10.2)]));
  pruefe("… eine große Krone mit zwei Buckeln nah ihrer Mitte (Senke gut 0,5 m): ein Baum", gross.baeume.length === 1 && etwa(gross.baeume[0].radius, 6.5, 1), JSON.stringify(gross.baeume.map((t) => [t.hoehe, t.radius, t.merkmale])));
}
{
  // Ein kleiner Baum als „Schulter“ einer großen Krone (Grenze der Methode,
  // siehe Kopf von erkennung.js): 4 m hoch, Krone 4 m breit, direkt neben
  // einem 14 m hohen Baum (Krone 8 m breit, Ansatz 5 m). Er hat im
  // Höhenmodell keine eigene Spitze – sein Gipfel geht in den Hang der großen
  // Krone über – und sieht aus wie deren unterer Saum. (So stand im
  // Probegarten ein eigener Baum neben zwei großen Kronen.) Für sich allein
  // wird er gefunden; neben der großen Krone nicht. Das prüft dieser Test
  // nicht als Ziel, sondern damit sich nichts unbemerkt ändert: Die große
  // Krone bleibt genau ein Baum, so groß und an derselben Stelle wie ohne
  // die Schulter – die Schulter macht sie nicht breiter und wird kein
  // falscher zweiter Baum. (Eine Suche nach solchen Schultern fand in
  // Münster-Roxel nur Säume großer Baumgruppen, je nach Höhenschwelle andere –
  // darum ist sie nicht eingebaut.)
  const fehler = [];
  let alleinGefunden = 0, schulterFehlt = 0;
  for (const dx of [0, 0.2, 0.4]) {
    const gross = kuppel(25 + dx, 25, 14, 4, 5), klein = kuppel(29.6 + dx, 25, 4, 2, 2);
    const allein = erkenne(garten([gross])).baeume, mit = erkenne(garten([gross, klein])).baeume, kleinAllein = erkenne(garten([klein])).baeume;
    if (kleinAllein.length === 1 && abstand(kleinAllein[0].spitze, 29.6 + dx, 25) <= 0.75) alleinGefunden++;
    if (!mit.some((t) => abstand(t.spitze, 29.6 + dx, 25) <= 1)) schulterFehlt++;
    if (!(allein.length === 1 && mit.length === 1 && abstand(mit[0].spitze, 25 + dx, 25) <= 0.75 && Math.abs(mit[0].radius - allein[0].radius) <= 0.3 && mit[0].hoehe === allein[0].hoehe)) fehler.push(`${dx}: ${JSON.stringify(mit.map((t) => [zurueck(t.spitze).map((v) => +v.toFixed(1)), t.hoehe, t.radius]))} (allein ${JSON.stringify(allein.map((t) => t.radius))})`);
  }
  pruefe("Ein kleiner Baum als Schulter einer großen Krone (ohne eigene Spitze, 3 Lagen): Die große Krone bleibt genau ein Baum – so breit und an derselben Stelle wie ohne die Schulter (± 0,3 m); für sich allein wird der kleine Baum gefunden", fehler.length === 0 && alleinGefunden === 3, fehler.join(" · ") || `allein gefunden: ${alleinGefunden} von 3`);
  if (schulterFehlt) hinweisOffen(`Ein kleiner Baum ohne eigene Spitze direkt an einer großen Krone (ihre „Schulter“) wird nicht gefunden (in ${schulterFehlt} von 3 Lagen) – im Höhenmodell nicht vom Saum der großen Krone zu unterscheiden (selbst einzeichnen).`);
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
{
  // Hecken weiterverfolgen (verfolgeHecken): eine Hecke an der Südgrenze
  // (y = 10, Mitte 0,8 m innen, 1,2 m breit) – 6 m lang 1,8 m hoch, dann
  // 6 m nur 1 m hoch (jung oder frisch geschnitten; im Höhenmodell gut
  // 0,7 m), eine Lücke von 0,75 m (im Höhenmodell gut 1,5 m) und noch einmal
  // 5 m mit 1 m Höhe. Ganz von x = 12 bis x = 29,75.
  const formen = [quader(15, 10.8, 6, 1.2, 1.8), quader(21, 10.8, 6, 1.2, 1), quader(27.25, 10.8, 5, 1.2, 1)];
  const erg = erkenne(garten(formen));
  const hk = erg.hecken[0];
  const linie = hk && hk.linie.map(zurueck);
  pruefe("Hecke mit niedrigem Stück und kleiner Lücke: EINE lange Hecke über alle drei Stücke (rund 17,5 m, ± 1,5 m)", erg.hecken.length === 1 && etwa(hk.laenge, 17.5, 1.5) && linie.every(([x, y]) => etwa(y, 10.8, 0.4)) && Math.min(...linie.map((p) => p[0])) <= 13 && Math.max(...linie.map((p) => p[0])) >= 28.5, JSON.stringify(erg.hecken.map((h) => [h.laenge, h.hoehe, h.breite, h.linie.map(zurueck).map((p) => p.map((v) => +v.toFixed(1)))])));
  // So viel fand die Erkennung, bevor sie Hecken weiterverfolgte: nur das
  // hohe Stück.
  const ohneFolgen = E.erkenne(garten(formen), { heckeFolgeHoehe: E.STANDARD.heckeMinHoehe, heckeLuecke: 1 });
  pruefe("… ohne das Weiterverfolgen nur das hohe Stück (höchstens 7,5 m)", ohneFolgen.hecken.length === 1 && ohneFolgen.hecken[0].laenge <= 7.5, JSON.stringify(ohneFolgen.hecken.map((h) => h.laenge)));
  pruefe("… meist niedriger als 1 m: etwas unsicherer – nicht in Runde 1 (unter 0,6)", hk && hk.hoehe < 1 && hk.sicherheit < V.SICHER_AB, hk && `${hk.hoehe} m, Sicherheit ${hk.sicherheit}`);
  // Eine Hecke beginnt nur, wo sie deutlich ist: Dieselbe Hecke überall nur
  // 1 m hoch ist keine.
  const niedrig = erkenne(garten([quader(21, 10.8, 18, 1.2, 1)]));
  pruefe("… dieselbe Hecke überall nur 1 m hoch (im Höhenmodell gut 0,7 m): keine Hecke – sie beginnt nur, wo sie deutlich ist", niedrig.hecken.length === 0, JSON.stringify(niedrig.hecken.map((h) => h.laenge)));
  // Weiterverfolgt wird nur, solange sie schmal bleibt: Ein breites, flaches
  // Beet (4 m breit, 0,7 m hoch, 8 m lang) genau in der Flucht der Hecke
  // verlängert sie nicht. Gegenprobe: Ohne diese Grenze (heckeFolgeBreite)
  // liefe sie über das ganze Beet. (Ein Beet von 6 m Länge hielte auch die
  // Auto-Regel auf – darum ist dieses Beet länger als ein Auto.)
  const allein = erkenne(garten([quader(16, 10.8, 8, 1.2, 1.8)]));
  const mitBeet = [quader(16, 10.8, 8, 1.2, 1.8), quader(25.5, 10.8, 8, 4, 0.7)];
  const beet = erkenne(garten(mitBeet));
  const ohneBreite = E.erkenne(garten(mitBeet), { heckeFolgeBreite: 100 });
  pruefe("… ein breites, flaches Beet (4 m breit, 0,7 m hoch) in der Flucht einer Hecke verlängert sie nicht – ohne die Breitengrenze liefe sie darüber", allein.hecken.length === 1 && beet.hecken.length === 1 && beet.hecken[0].laenge === allein.hecken[0].laenge && ohneBreite.hecken.length === 1 && ohneBreite.hecken[0].laenge >= allein.hecken[0].laenge + 5, JSON.stringify([allein.hecken.map((h) => h.laenge), beet.hecken.map((h) => h.laenge), ohneBreite.hecken.map((h) => h.laenge)]));
}
{
  // Kurze geschnittene Hecken bleiben: 2 m hoch, 1 bis 1,5 m breit, 4,5 bis
  // 6 m lang, an der Süd- und an der Ostgrenze, je 5 Lagen quer zum Raster.
  // Im Höhenmodell sind sie so breit wie hoch – genau wie ein Auto. Sie
  // werden darum nicht verworfen (vorher fehlte so die Hälfte von ihnen),
  // aber kommen auch nicht in Runde 1.
  const fehler = [];
  let zahl = 0;
  for (const B of [1.0, 1.2, 1.5]) for (const L of [4.5, 5, 5.5, 6]) for (const dy of [0, 0.1, 0.2, 0.3, 0.4]) for (const seite of ["süd", "ost"]) {
    zahl++;
    const erg = erkenne(garten([seite === "süd" ? quader(25, 10.8 + dy, L, B, 2) : quader(50 - 0.8 - dy, 25, L, B, 2, 90)]));
    const hk = erg.hecken[0];
    if (erg.hecken.length !== 1 || !(hk.laenge >= L - 2 && hk.laenge <= L) || hk.sicherheit >= V.SICHER_AB) fehler.push(`${seite} ${B} × ${L} m, ${dy}: ${JSON.stringify(erg.hecken.map((h) => [h.laenge, h.sicherheit]))}`);
  }
  pruefe(`Kurze geschnittene Hecken (2 m hoch, 1–1,5 m breit, 4,5–6 m lang; ${zahl} Lagen): jede wird gefunden – in Runde 2`, fehler.length === 0, fehler.slice(0, 4).join(" · "));
  // Eine Hecke aus zwei solchen Stücken (je 4,5 m, 1 m Lücke): Sie bleibt –
  // als zwei kurze Vorschläge in Runde 2. Verbunden werden die beiden nicht:
  // Zwei Autos hintereinander sähen genauso aus.
  const zwei = [];
  let zahlZwei = 0;
  for (const [H, B] of [[2, 1.2], [1.8, 1.5]]) for (const dx of [0, 0.1, 0.2, 0.3, 0.4]) for (const dy of [0, 0.2, 0.4]) for (const seite of ["süd", "ost"]) {
    zahlZwei++;
    const a = 22 + dx, b = a + 5.5;
    const formen = seite === "süd" ? [quader(a, 10.8 + dy, 4.5, B, H), quader(b, 10.8 + dy, 4.5, B, H)] : [quader(50 - 0.8 - dy, a, 4.5, B, H, 90), quader(50 - 0.8 - dy, b, 4.5, B, H, 90)];
    const erg = erkenne(garten(formen));
    if (!(erg.hecken.length === 2 && erg.hecken.every((h) => h.laenge >= 3 && h.laenge <= 5 && h.sicherheit < V.SICHER_AB))) zwei.push(`${seite} ${H}/${B} ${dx}/${dy}: ${JSON.stringify(erg.hecken.map((h) => [h.laenge, h.sicherheit]))}`);
  }
  pruefe(`… eine Hecke aus zwei 4,5-m-Stücken mit 1 m Lücke (${zahlZwei} Lagen): bleibt – als zwei kurze Stücke in Runde 2, nicht verbunden`, zwei.length === 0, zwei.slice(0, 4).join(" · "));
}
{
  // Ein Auto sieht im Höhenmodell aus wie ein kurzes Stück geschnittener
  // Hecke (siehe STANDARD, heckeAuto…). Es wird darum höchstens ein kurzer
  // Vorschlag in Runde 2: nie in Runde 1, nie länger als 5 m – und zwei Autos
  // hintereinander werden nie zu einer Hecke verbunden. Ein Pkw (4,5 × 1,8 m,
  // 1,5 m hoch) parallel zur Grenze, 0,9 bis 3 m von ihr entfernt (Mitte), an
  // jeder der vier Grenzen und in 5 Lagen im Raster; dazu zwei Autos
  // hintereinander mit 1 m Abstand. (Vor dem Weiterverfolgen wurden zwei
  // hintereinander in 3 Lagen eine Hecke von 9 m in Runde 1.)
  const lagen = [], fehler = [];
  for (const d of [0.9, 1.2, 1.9, 3]) for (const dx of [0, 0.1, 0.2, 0.3, 0.4]) {
    lagen.push([`süd ${d}/${dx}`, [auto(30 + dx, 10 + d)]], [`nord ${d}/${dx}`, [auto(30 + dx, 40 - d)]], [`west ${d}/${dx}`, [auto(10 + d, 25 + dx, 90)]], [`ost ${d}/${dx}`, [auto(50 - d, 25 + dx, 90)]]);
    lagen.push([`zwei ${d}/${dx}`, [auto(27 + dx, 10 + d), auto(32.5 + dx, 10 + d)]]);
  }
  for (const [name, formen] of lagen) {
    const erg = erkenne(garten(formen));
    if (erg.hecken.some((h) => h.laenge > 5 || h.sicherheit >= V.SICHER_AB)) fehler.push(`${name}: ${JSON.stringify(erg.hecken.map((h) => [h.laenge, h.sicherheit]))}`);
  }
  pruefe(`Ein Auto an der Grenze wird nie eine Hecke in Runde 1 und nie eine lange – auch nicht zwei hintereinander (${lagen.length} Lagen)`, fehler.length === 0, fehler.slice(0, 4).join(" · "));
  // Ein Auto am Ende einer Hecke, in ihrer Flucht: 1,1, 1,2 oder 1,5 m hoch
  // (im Höhenmodell knapp 1 bis gut 1,3 m), 0,5 bis 1,5 m hinter ihr, in drei
  // Lagen im Raster. Die Hecke wird höchstens 0,5 m länger als ohne Auto und
  // kommt wie ohne Auto nicht in Runde 1: Sie endet vor dem Auto, auch vor
  // seiner weichen Kante (siehe kappeAnstieg). Das Auto selbst ist höchstens
  // ein eigenes kurzes Stück in Runde 2. (Vorher wurde die Hecke so bis zu
  // 13 m lang und kam in Runde 1.)
  const amEnde = [];
  for (const dx of [0, 0.2, 0.4]) {
    const hecke = quader(17 + dx, 10.8, 8, 1.2, 1.8);
    const allein = erkenne(garten([hecke])).hecken;
    for (const H of [1.1, 1.2, 1.5]) for (const abst of [0.5, 1, 1.5]) {
      const erg = erkenne(garten([hecke, auto(21 + dx + abst + 2.25, 10.9, 0, H)]));
      const zuLang = erg.hecken.filter((h) => h.laenge > allein[0].laenge + 0.5 && !(h.laenge <= 5 && h.sicherheit < V.SICHER_AB));
      if (allein.length !== 1 || allein[0].sicherheit >= V.SICHER_AB || zuLang.length || erg.hecken.some((h) => h.sicherheit >= V.SICHER_AB)) amEnde.push(`${dx}: Auto ${H} m, ${abst} m dahinter: ${JSON.stringify(erg.hecken.map((h) => [h.laenge, h.sicherheit]))} (allein ${JSON.stringify(allein.map((h) => [h.laenge, h.sicherheit]))})`);
    }
  }
  // Gegenprobe ohne die Auto-Regel (heckeAutoLaenge 0): Die Hecke liefe über
  // das niedrige Auto hinweg und käme in Runde 1.
  const ohneRegel = E.erkenne(garten([quader(17, 10.8, 8, 1.2, 1.8), auto(24.25, 10.9, 0, 1.1)]), { heckeAutoLaenge: 0 }).hecken;
  pruefe("… ein Auto (1,1 / 1,2 / 1,5 m hoch) 0,5 bis 1,5 m hinter einer Hecke: Sie wird höchstens 0,5 m länger als ohne Auto und kommt nicht in Runde 1; das Auto ist höchstens ein kurzes Stück in Runde 2 – ohne die Auto-Regel liefe die Hecke darüber (Runde 1)", amEnde.length === 0 && ohneRegel.some((h) => h.laenge >= 12 && h.sicherheit >= V.SICHER_AB), amEnde.slice(0, 3).join(" · ") || JSON.stringify(ohneRegel.map((h) => [h.laenge, h.sicherheit])));
}
{
  // Etwas viel Höheres in der Flucht gehört nicht zur Hecke (siehe
  // heckeHoeherPlus, heckeHoeherFaktor): eine Hecke (8 m lang, 1,8 m hoch),
  // 1 bis 2 m hinter ihrem Ende eine Konifere (Kegel, 6 m hoch, 2,5 m breit)
  // oder ein Großstrauch (Kuppel, 4 m hoch, 2,5 m breit), in drei Lagen im
  // Raster. Die Hecke endet vor der Mitte des Objekts, wird höchstens 0,5 m
  // länger als ohne es und kommt nicht in Runde 1. (Im Probegarten hing so
  // ein gut 6 m hoher Block hinter 2 m Lücke an einer Hecke und hob sie in
  // Runde 1.)
  const fehler = [];
  for (const dx of [0, 0.2, 0.4]) {
    const hecke = quader(17 + dx, 10.8, 8, 1.2, 1.8);
    const allein = erkenne(garten([hecke])).hecken;
    for (const [name, form] of [["Konifere", (x) => kegel(x, 10.8, 6, 1.25, 1)], ["Großstrauch", (x) => kuppel(x, 10.8, 4, 1.25, 1)]]) for (const abst of [1, 1.5, 2]) {
      const mitte = 21 + dx + abst + 1.25;
      const erg = erkenne(garten([hecke, form(mitte)]));
      const bis = Math.max(...erg.hecken.flatMap((h) => h.linie.map((p) => zurueck(p)[0])));
      if (erg.hecken.length !== 1 || bis >= mitte || erg.hecken[0].laenge > allein[0].laenge + 0.5 || erg.hecken[0].sicherheit >= V.SICHER_AB) fehler.push(`${dx}: ${name} ${abst} m dahinter (Mitte x = ${mitte}): ${JSON.stringify(erg.hecken.map((h) => [h.laenge, h.sicherheit]))} bis x = ${bis.toFixed(2)}`);
    }
  }
  // Gegenprobe ohne die Höhenregel: Die Hecke liefe über die Konifere hinweg.
  const ohneRegel = E.erkenne(garten([quader(17, 10.8, 8, 1.2, 1.8), kegel(23.75, 10.8, 6, 1.25, 1)]), { heckeHoeherPlus: 100 }).hecken;
  const ohneBis = Math.max(...ohneRegel.flatMap((h) => h.linie.map((p) => zurueck(p)[0])));
  pruefe("Eine Konifere oder ein Großstrauch 1 bis 2 m hinter einer Hecke: Sie endet vor der Mitte des Objekts, wird höchstens 0,5 m länger und kommt nicht in Runde 1 – ohne die Höhenregel liefe sie darüber hinweg", fehler.length === 0 && ohneBis > 23.75, fehler.slice(0, 3).join(" · ") || `ohne Regel bis x = ${ohneBis.toFixed(2)}`);
  // Bekannte Grenze: Liegt zwischen Hecke und Strauch keine 1 m Lücke in den
  // deutlichen Wällen, zählen sie zu einer Kette – ob die Höhen „zusammen-
  // passen“, misst der Median des Strauchstücks, und der liegt in einer
  // Rasterlage genau auf der Schwelle. Dann reicht die Hecke (wie vor dem
  // Nachschärfen) über den Strauch, bleibt aber in Runde 2.
  const grenzfall = erkenne(garten([quader(17.3, 11.1, 8, 1.2, 1.8), kuppel(23.55, 11.1, 4, 1.25, 1)])).hecken;
  if (grenzfall.some((h) => Math.max(...h.linie.map((p) => zurueck(p)[0])) >= 23.55)) hinweisOffen(`Ein Großstrauch 1 m hinter einer Hecke wird in einer Rasterlage noch Teil von ihr (${grenzfall.map((h) => `${de(h.laenge)} m, Sicherheit ${de(h.sicherheit)}`).join("; ")}) – wie vor dem Nachschärfen, nur Runde 2.`);
  // Ein kleiner Baum (6 m hoch, Krone 3 m breit) 1 m hinter dem Heckenende:
  // Die Hecke endet vor ihm, und er bleibt ein Baum – kein kurzes, hohes
  // „Heckenstück“ (siehe erkenne: der Fuß einer Krone).
  const baum = erkenne(garten([quader(17, 10.8, 8, 1.2, 1.8), kuppel(23.5, 10.8, 6, 1.5, 2)]));
  pruefe("… ein kleiner Baum 1 m hinter dem Heckenende: Die Hecke endet vor ihm, und er bleibt ein Baum (kein Heckenstück)", baum.hecken.length === 1 && Math.max(...baum.hecken[0].linie.map((p) => zurueck(p)[0])) < 22 && baum.baeume.length === 1 && abstand(baum.baeume[0].spitze, 23.5, 10.8) <= 0.75, JSON.stringify([baum.hecken.map((h) => [h.laenge, h.hoehe]), baum.baeume.map((b) => [zurueck(b.spitze).map((v) => +v.toFixed(1)), b.hoehe])]));
}
{
  // Eine Mauer am Haus ist keine Hecke: Ein Haus aus dem Kataster 0,5 m vor
  // der Südgrenze, daran eine Gartenmauer entlang der Grenze (8 m lang,
  // 0,8 m dick, 1,5 m hoch – im Höhenmodell unter 1 m).
  const kataster = { gebaeude: [rechteck(21, 10.5, 8, 7.5)] };
  const mauer = erkenne(garten([haus(21, 10.5, 8, 7.5, 4.5, 8), quader(33, 10.9, 8, 0.8, 1.5)], kataster));
  pruefe("Eine Mauer am Haus (aus dem Kataster) entlang der Grenze: keine Hecke", mauer.hecken.length === 0 && mauer.baeume.length === 0, JSON.stringify(mauer.hecken.map((h) => [h.laenge, h.hoehe])));
  // Eine Hecke, die am Haus endet, wird nicht am Haus vorbei bis zur Mauer
  // weiterverfolgt.
  const bisHaus = erkenne(garten([quader(16, 10.8, 8, 1.2, 1.8), haus(21, 10.5, 8, 7.5, 4.5, 8), quader(33, 10.9, 8, 0.8, 1.5)], kataster));
  const hk = bisHaus.hecken[0];
  pruefe("… eine Hecke, die am Haus endet: nur die Hecke (bis vor das Haus), nicht am Haus vorbei bis zur Mauer", bisHaus.hecken.length === 1 && hk.linie.every((p) => zurueck(p)[0] <= 20.5), hk && JSON.stringify(hk.linie.map(zurueck).map((p) => p.map((v) => +v.toFixed(1)))));
}
{
  // Hauswand und Dachkante an der Grenze sind keine Hecke – auch nicht an der
  // Hausecke. Ein Nachbarhaus (im Kataster) mit seiner Wand genau auf der
  // Nordgrenze (y = 40): (a) Satteldach, Traufe 3 m, 0,5 m Dachüberstand in
  // den Garten – eine weiche Dachkante; (b) ohne Überstand, Traufe 5 m. Je
  // drei Lagen im Raster.
  const fehler = [];
  for (const dx of [0, 0.2, 0.4]) {
    const kat = { gebaeude: [rechteck(12 + dx, 40, 12, 8)] };
    for (const [name, form] of [["Dachkante", haus(12 + dx, 40, 12, 8, 3, 6)], ["Hauswand", haus(12 + dx, 40, 12, 8, 5, 8, 0)]]) {
      const erg = erkenne(garten([form], kat));
      if (erg.hecken.length || erg.baeume.length) fehler.push(`${name} ${dx}: ${JSON.stringify(erg.hecken.map((h) => [h.laenge, h.hoehe]))} ${erg.baeume.length} Bäume`);
    }
  }
  pruefe("Ein Nachbarhaus mit der Wand auf der Grenze – mit weicher Dachkante (0,5 m Überstand) oder als hohe Wand ohne Überstand (3 Lagen): keine Hecke, kein Baum", fehler.length === 0, fehler.join(" · "));
  // Eine Hecke an der Hausecke: Sie läuft 4 m an der Hauswand entlang und
  // dann noch 10 m über die Hausecke hinaus (Mitte 0,8 m innen, 1,2 m breit,
  // 1,8 m hoch). Gefunden wird sie ab der Hausecke, wie bisher. An der
  // Hauswand selbst nicht: Dort sieht sie im Höhenmodell aus wie die
  // Dachkante (siehe Kopf von erkennung.js) – an echten Häusern ist die
  // Dachkante auch 1,5 m vor der Wand nicht selten noch über 1 m hoch.
  const ecke = [];
  for (const dx of [0, 0.2, 0.4]) {
    const erg = erkenne(garten([haus(12 + dx, 40, 12, 8, 3, 6), quader(27 + dx, 39.2, 14, 1.2, 1.8)], { gebaeude: [rechteck(12 + dx, 40, 12, 8)] }));
    const x = erg.hecken.flatMap((h) => h.linie.map((p) => zurueck(p)[0]));
    if (!(erg.hecken.length === 1 && Math.min(...x) <= 26 + dx && Math.min(...x) >= 24 + dx && Math.max(...x) >= 33.5 + dx && erg.hecken[0].linie.every((p) => etwa(zurueck(p)[1], 39.2, 0.4)))) ecke.push(`${dx}: ${JSON.stringify(erg.hecken.map((h) => [h.laenge, h.linie.map(zurueck).map((p) => p.map((v) => +v.toFixed(1)))]))}`);
  }
  pruefe("… eine Hecke an der Hausecke (4 m an der Wand entlang, 10 m darüber hinaus; 3 Lagen): eine Hecke ab der Hausecke (bis 2 m danach) bis zu ihrem Ende – nicht an der Hauswand entlang", ecke.length === 0, ecke.join(" · "));
}
{
  // Eine Hecke über einen Baum hinweg (verfolgeHecken, Schritt 2b): an der
  // Südgrenze (y = 10) eine Hecke, Mitte 0,8 m innen, 1,2 m breit, 1,8 m
  // hoch, 10 m lang (x = 12 bis 22); dann ein kleiner Baum (5 m hoch, Krone
  // 3,6 m breit), dessen Stamm 0,5 m jenseits der Grenze steht – seine Krone
  // wächst mit der Hecke zusammen –; dahinter dieselbe Hecke in derselben
  // Flucht noch 6,5 m (x = 26,5 bis 33). Je drei Lagen im Raster. (Vorher
  // endete die Hecke am Baum, dahinter begann eine zweite.)
  const hecke = (dx, x0 = 17, laenge = 10, y = 10.8, hoehe = 1.8) => quader(x0 + dx, y, laenge, 1.2, hoehe);
  const baum = (dx) => kuppel(24.5 + dx, 9.5, 5, 1.8, 2);
  const dahinter = (dx, y = 10.8, hoehe = 1.8) => quader(29.75 + dx, y, 6.5, 1.2, hoehe);
  const gebuesch = (dx) => quader(29.75 + dx, 8.6, 6.5, 3.2, 2.2);
  const xVon = (h) => h.linie.map((p) => zurueck(p)[0]);
  const von = (h) => Math.min(...xVon(h)), bis = (h) => Math.max(...xVon(h));
  const inFlucht = (h) => h.linie.every((p) => etwa(zurueck(p)[1], 10.8, 0.4));
  const runde1 = (h) => h.sicherheit >= V.SICHER_AB && h.seite !== "aussen";
  const einmal = (erg, dx) => erg.hecken.length === 1 && von(erg.hecken[0]) <= 13 + dx && bis(erg.hecken[0]) >= 32.5 + dx && inFlucht(erg.hecken[0]);
  const kurz = (erg) => JSON.stringify(erg.hecken.map((h) => [h.laenge, h.hoehe, h.sicherheit, +von(h).toFixed(1), +bis(h).toFixed(1)]));
  // Wo endet die Hecke (die bei x ≤ 14 beginnt) ohne die Brücke (heckeBrueckeMax 0)?
  const endeOhne = (eingabe) => {
    const vorn = E.erkenne(eingabe, { heckeBrueckeMax: 0 }).hecken.filter((h) => von(h) <= 14);
    return vorn.length ? Math.max(...vorn.map(bis)) : NaN;
  };
  const fehler = [], ohneBruecke = [];
  for (const dx of [0, 0.2, 0.4]) {
    const formen = [hecke(dx), baum(dx), dahinter(dx)];
    const erg = erkenne(garten(formen));
    const b = erg.baeume.find((t) => abstand(t.spitze, 24.5 + dx, 9.5) <= 1);
    // Höhe und Breite wie die der Hecke allein (± 0,1 m): Was hinter dem Baum
    // nur in der Flucht gesehen ist, zählt dafür nicht.
    const allein = erkenne(garten([hecke(dx)])).hecken[0];
    const hk = erg.hecken[0];
    if (!(einmal(erg, dx) && runde1(hk) && etwa(hk.hoehe, allein.hoehe, 0.1) && etwa(hk.breite, allein.breite, 0.1) && erg.baeume.length === 1 && b)) fehler.push(`${dx}: ${kurz(erg)} Bäume ${erg.baeume.length} (allein ${allein.hoehe} m hoch, ${allein.breite} m breit)`);
    // Gegenprobe ohne die Brücke (heckeBrueckeMax 0): zwei Hecken
    const ohne = E.erkenne(garten(formen), { heckeBrueckeMax: 0 });
    if (ohne.hecken.length !== 2) ohneBruecke.push(`${dx}: ${kurz(ohne)}`);
  }
  pruefe("Hecke über einen Baum hinweg: Ein kleiner Baum steht in der Flucht einer Hecke, die dahinter weiterläuft (3 Lagen) – eine Hecke über den Fuß des Baums hinweg (x ≤ 13 bis ≥ 32,5, überall in ihrer Flucht ± 0,4 m), in Runde 1, so hoch und so breit wie die Hecke allein (± 0,1 m); der Baum bleibt ein eigener Baum; ohne die Brücke wären es zwei Hecken", fehler.length === 0 && ohneBruecke.length === 0, [...fehler, ...ohneBruecke].join(" · "));
  // Wie im Probegarten: Hinter dem Baum schließt zur Nachbarseite etwas
  // Höheres an (ein Gebüsch, 3,2 m breit, 2,2 m hoch). Einen Wall, der auf
  // beiden Seiten auf den Boden fällt, gibt es dort nicht mehr – die Hecke
  // läuft trotzdem in ihrer Flucht weiter (fluchtWall). Von dort ist aber nur
  // ihre Gartenseite zu sehen, so wie die Kante eines Carports oder der Rand
  // einer Krone: Dieses Stück wird ein eigenes, zweifelhaftes Stück (nie in
  // Runde 1), und die Hecke vor dem Baum bleibt, wie sie ohne die Brücke
  // wäre (bis auf 0,5 m an derselben Stelle zu Ende, in Runde 1). Das Stück
  // dahinter liegt in ihrer Flucht, beginnt hinter der Krone (x ≥ 24) und
  // reicht bis ans Ende (x ≥ 32). Ist die Hecke dahinter niedriger (1,2 statt
  // 1,8 m), ist das Stück höchstens 1,5 m hoch – das Gebüsch (2,2 m) zählt
  // nicht mit. Auch unter leichtem Messrauschen (20 Läufe, feste
  // Zufallsfolge).
  const geteilt = (erg, ende, dx, hoehe) => {
    const vorn = erg.hecken.find((h) => von(h) <= 13 + dx);
    const hinten = erg.hecken.find((h) => h !== vorn && von(h) >= 24 + dx && bis(h) >= 32 + dx && inFlucht(h));
    return Boolean(vorn && hinten && etwa(bis(vorn), ende, 0.5) && runde1(vorn) && hinten.sicherheit <= E.STANDARD.zweifelMax && (hoehe > 1.5 || hinten.hoehe <= 1.5));
  };
  const probeArt = [];
  for (const dx of [0, 0.2, 0.4]) {
    for (const hoehe of [1.8, 1.2]) {
      const eingabe = garten([hecke(dx), baum(dx), dahinter(dx, 10.8, hoehe), gebuesch(dx)]);
      const erg = erkenne(eingabe);
      if (!geteilt(erg, endeOhne(eingabe), dx, hoehe)) probeArt.push(`${dx}/${hoehe} m: ${kurz(erg)} (ohne Brücke bis x = ${endeOhne(eingabe)})`);
    }
  }
  const zufall = zufallsfolge(4);
  const rausch = garten([hecke(0), baum(0), dahinter(0), gebuesch(0)]);
  let laeufeGeteilt = 0;
  for (let lauf = 0; lauf < 20; lauf++) {
    const eingabe = { ...rausch, gitter: verrausche(rausch.gitter, 0.05, zufall) };
    if (geteilt(E.erkenne(eingabe), endeOhne(eingabe), 0, 1.8)) laeufeGeteilt++;
  }
  pruefe(`… hinter dem Baum schließt zur Nachbarseite ein höheres Gebüsch an (3 Lagen, auch niedriger dahinter): Die Hecke vor dem Baum bleibt, wie sie ohne die Brücke wäre (Runde 1), dahinter ein eigenes Stück in ihrer Flucht, nie in Runde 1, nicht so hoch wie das Gebüsch – unter Messrauschen in ${laeufeGeteilt} von 20 Läufen`, probeArt.length === 0 && laeufeGeteilt >= 18, probeArt.join(" · "));
  // Gegenproben: Nicht verbunden wird, was nicht in derselben Flucht
  // weiterläuft oder kein Baum erklärt – und die Hecke wird über den Baum
  // hinweg auch nicht in etwas anderes hinein verlängert:
  //   - zwei getrennte Hecken mit einem Baum dazwischen, aber versetzt (die
  //     zweite 2 m weiter innen);
  //   - eine Lücke mit Boden in der Flucht (eine Einfahrt, 5,5 m), daneben
  //     ein Baum (seine Krone reicht bis 0,6 m an die Flucht);
  //   - hinter dem Baum in der Flucht ein Auto, ein breites Beet (4 m breit,
  //     0,8 m hoch) oder ein Haus an der Grenze (im Kataster);
  //   - ein großer Baum (Krone 7 m breit): Die Brücke wäre länger als
  //     heckeBrueckeMax – dahinter beginnt eine eigene Hecke;
  //   - ein Baum, dessen Krone 3 m neben der Flucht endet (weiter als
  //     heckeBrueckeAbstand): Er steht nicht in ihrer Flucht.
  const gegen = [];
  for (const dx of [0, 0.2, 0.4]) {
    const vorn = erkenne(garten([hecke(dx), baum(dx)])).hecken;
    const bis0 = vorn.length ? bis(vorn[0]) : NaN;
    const versetzt = erkenne(garten([hecke(dx), baum(dx), dahinter(dx, 12.8)]));
    if (!(versetzt.hecken.length === 2 && versetzt.hecken.some((h) => bis(h) <= 23.5 + dx) && versetzt.hecken.some((h) => von(h) >= 26 + dx))) gegen.push(`versetzt ${dx}: ${kurz(versetzt)}`);
    const einfahrt = erkenne(garten([hecke(dx), kuppel(24.3 + dx, 8.4, 5, 1.8, 2), quader(30.75 + dx, 10.8, 6.5, 1.2, 1.8)]));
    if (einfahrt.hecken.length !== 2) gegen.push(`Einfahrt ${dx}: ${kurz(einfahrt)}`);
    for (const [name, form, extra] of [
      ["Auto", auto(29 + dx, 10.9, 0, 1.3), {}],
      ["Beet", quader(30 + dx, 12.2, 7, 4, 0.8), {}],
      ["Haus", haus(27 + dx, 9.4, 8, 6, 3, 6), { gebaeude: [rechteck(27 + dx, 9.4, 8, 6)] }],
    ]) {
      const erg = erkenne(garten([hecke(dx), baum(dx), form], extra));
      if (!(vorn.length === 1 && erg.hecken.every((h) => bis(h) <= bis0 + 0.5 || von(h) >= 26 + dx))) gegen.push(`${name} ${dx}: ${kurz(erg)} (ohne ${name}: bis x = ${bis0})`);
    }
    const gross = erkenne(garten([hecke(dx), kuppel(26 + dx, 9.5, 9, 3.5, 3), quader(33.5 + dx, 10.8, 7, 1.2, 1.8)]));
    if (gross.hecken.length !== 2) gegen.push(`großer Baum ${dx}: ${kurz(gross)}`);
    // Krone (Radius 1,8 m) mit der Mitte 5,6 m innen: Sie endet 3 m neben der Flucht
    const daneben = erkenne(garten([hecke(dx), kuppel(24.5 + dx, 16.4, 5, 1.8, 2), quader(29.25 + dx, 10.8, 7.5, 1.2, 1.8)]));
    if (daneben.hecken.length !== 2) gegen.push(`Krone 3 m neben der Flucht ${dx}: ${kurz(daneben)}`);
  }
  pruefe("… Gegenproben (je 3 Lagen): versetzt weiterlaufende Hecke, Einfahrt neben einem Baum, Auto, Beet oder Haus hinter dem Baum, großer Baum, eine Krone 3 m neben der Flucht – nichts wird über den Baum hinweg verbunden oder verlängert", gegen.length === 0, gegen.join(" · "));

  // Gegenproben aus der Prüfung der Brücke – keine Hecke hinter dem Baum,
  // nur etwas, das von der Gartenseite aussieht wie eine Hecke vor etwas
  // Höherem:
  //   - der Kronenrand eines Nachbarbaums am Ende der Hecke (4 Größen von 8 m
  //     Krone bis 16 m, 0,3 bis 0,8 m herein): Er war selbst der „Baum“ der
  //     Brücke, und sein Rand die Fortsetzung. Die Fortsetzung muss darum
  //     heckeMinLaenge über die ganze Krone hinausreichen, nicht nur über den
  //     Stamm. Die Krone beginnt am Ende der Hecke oder überdeckt es um 1,5
  //     oder 3 m. (Fund der Nachprüfung: Begann die Krone nur am Ende, war
  //     diese Prüfung blind – erst wenn sie das Ende überdeckt, liegt ihr
  //     Rand so in der Flucht, dass er ohne diese Regel eine Fortsetzung
  //     wäre.) Dazu eine längliche Krone entlang der Grenze (14 × 6 m), die
  //     das Ende überdeckt: Ihr Rand reicht über den Stamm hinaus, nicht aber
  //     über die ganze Krone. Die Hecke wird nicht länger als ohne Brücke –
  //     auch nicht unter Messrauschen (je 20 Läufe, Ø 10 m, 0,5 m herein, ab
  //     dem Ende und 1,5 m darüber).
  const krone = [];
  let zahlKrone = 0;
  const kronenRand = (name, form, dx) => {
    zahlKrone++;
    const eingabe = garten([hecke(dx), form]);
    const erg = erkenne(eingabe), ende = endeOhne(eingabe);
    if (!erg.hecken.every((h) => bis(h) <= ende + 0.5)) krone.push(`${name}, ${dx}: ${kurz(erg)} (ohne Brücke bis x = ${ende})`);
  };
  for (const ueberdeckt of [0, 1.5, 3])
    for (const ueber of [0.3, 0.5, 0.8])
      for (const dx of [0, 0.2, 0.4]) {
        for (const [R, H, unten] of [[4, 8, 2.5], [5, 10, 2], [6, 12, 4], [8, 14, 5]]) kronenRand(`Krone Ø ${2 * R} m, ${ueber} m herein, ${de(ueberdeckt)} m über dem Ende`, kuppel(22 + R - ueberdeckt + dx, 10 + ueber - R, H, R, unten), dx);
        if (ueberdeckt > 0) kronenRand(`längliche Krone 14 × 6 m, ${ueber} m herein, ${de(ueberdeckt)} m über dem Ende`, ellipse(29 - ueberdeckt + dx, 10 + ueber - 3, 10, 7, 3, 2.5), dx);
      }
  let zuLang = 0;
  for (const mitte of [27, 25.5]) {
    const kronenRausch = garten([hecke(0), kuppel(mitte, 5.5, 10, 5, 2)]), zufallK = zufallsfolge(7);
    for (let lauf = 0; lauf < 20; lauf++) {
      const eingabe = { ...kronenRausch, gitter: verrausche(kronenRausch.gitter, 0.05, zufallK) };
      const ende = endeOhne(eingabe);
      if (E.erkenne(eingabe).hecken.some((h) => bis(h) > ende + 1)) zuLang++;
    }
  }
  pruefe(`Gegenprobe: der Kronenrand eines Nachbarbaums am Ende der Hecke (4 Größen und eine längliche Krone, die Krone ab dem Ende oder 1,5 bzw. 3 m darüber, 3 Lagen der Krone, je 3 Lagen im Raster; ${zahlKrone} Fälle) – die Hecke wird nicht länger als ohne Brücke (± 0,5 m); unter Messrauschen zu lang in ${zuLang} von 40 Läufen`, krone.length === 0 && zuLang === 0, krone.join(" · "));
  //   - die Kante eines Carports beim Nachbarn (flach, 2,3 oder 2,8 m hoch,
  //     nicht im Kataster, 0,3 oder 0,8 m herein) oder der Rand einer großen
  //     Krone (Ø 16 m) direkt hinter dem kleinen Baum: Von der Gartenseite
  //     sieht das aus wie die Hecke vor Sträuchern im Probegarten. Was über
  //     das Ende der Hecke ohne Brücke hinausreicht, ist darum ein eigenes,
  //     zweifelhaftes Stück – nie in Runde 1;
  const kante = [];
  const nurZweifel = (erg, ende) => erg.hecken.every((h) => bis(h) <= ende + 0.5 || (h.sicherheit <= E.STANDARD.zweifelMax && von(h) >= ende));
  for (const dx of [0, 0.2, 0.4]) {
    for (const ueber of [0.3, 0.8])
      for (const H of [2.3, 2.8]) {
        const eingabe = garten([hecke(dx), baum(dx), quader(29 + dx, 10 + ueber - 1.5, 6, 3, H)]);
        if (!nurZweifel(erkenne(eingabe), endeOhne(eingabe))) kante.push(`Carport ${ueber} m herein, ${H} m hoch, ${dx}: ${kurz(erkenne(eingabe))}`);
      }
    const eingabe = garten([hecke(dx), baum(dx), kuppel(30 + dx, 2.5, 14, 8, 5)]);
    if (!nurZweifel(erkenne(eingabe), endeOhne(eingabe))) kante.push(`große Krone ${dx}: ${kurz(erkenne(eingabe))}`);
  }
  pruefe("Gegenprobe: die Kante eines Carports ohne Kataster beim Nachbarn oder der Rand einer großen Krone direkt hinter dem kleinen Baum (je 3 Lagen) – was über das Ende der Hecke ohne Brücke hinausreicht, ist ein eigenes Stück und nie in Runde 1", kante.length === 0, kante.join(" · "));
  //   - nach einer echten Brücke (Hecke – Baum – Hecke) der Rand einer
  //     weiteren Nachbarkrone gleich hinter dem Ende (Ø 8 oder 10 m, 0,3 m
  //     herein; die Hecke dahinter 1,8 m hoch – ein eigener Keim – oder 1,2 m,
  //     dann nur schwache Wälle): Sobald die Hecke hinter dem Baum wieder als
  //     Wall oder Keim zu sehen ist, gelten die gewöhnlichen Regeln; sie endet
  //     an ihrem echten Ende (x ≤ 34), nicht am Kronenrand entlang.
  const spaeter = [];
  for (const [R, H, unten] of [[5, 10, 3.5], [4, 8, 2.5]])
    for (const hoehe of [1.8, 1.2])
      for (const dx of [0, 0.2, 0.4]) {
        const erg = erkenne(garten([hecke(dx), baum(dx), dahinter(dx, 10.8, hoehe), kuppel(31.5 + R + dx, 10.3 - R, H, R, unten)]));
        if (!(erg.hecken.every((h) => bis(h) <= 34 + dx) && erg.hecken.some((h) => bis(h) >= 31.5 + dx))) spaeter.push(`Ø ${2 * R} m, dahinter ${hoehe} m, ${dx}: ${kurz(erg)}`);
      }
  pruefe("Gegenprobe: nach einer echten Brücke der Rand einer weiteren Nachbarkrone gleich hinter dem Ende (2 Größen, Hecke dahinter 1,8 oder 1,2 m hoch, 3 Lagen) – die Hecke endet an ihrem echten Ende", spaeter.length === 0, spaeter.join(" · "));
  //   - ein Schuppen mit Satteldach, der nicht im Kataster steht, zwischen
  //     zwei Stücken Hecke – über der Grenze oder beim Nachbarn (Wand auf der
  //     Grenze oder 0,5 m herein), 3 Größen, 0,3 bis 1,8 m Abstand: Er war
  //     sonst selbst der „Baum“ der Brücke (die Hecke lief mitten durch ihn
  //     oder an seiner Traufe entlang, und sein Gartenhaus-Vorschlag fiel
  //     weg). Verglichen wird mit dem Ergebnis ohne Brücke: Die Brücke führt
  //     nie über ihn hinweg, und seine Gartenhaus-Vorschläge bleiben. (Ein
  //     Schuppen fast ohne Lücke zur Hecke im eigenen Garten wurde schon vor
  //     der Brücke mit ihr verbunden – das prüft dieser Test nicht.)
  const schuppen = [];
  let ghMit = 0, ghOhne = 0;
  for (const y0 of [8.5, 7.0, 7.5])
    for (const luecke of [0.3, 0.7, 1.2, 1.8])
      for (const [B, T, traufe, first] of [[4, 3, 2.8, 3.8], [3, 2.5, 2.5, 3.3], [5, 3, 2.6, 4.0]])
        for (const dx of [0, 0.2, 0.4]) {
          const x0 = 22 + luecke + 0.3;
          const eingabe = garten([hecke(dx), haus(x0 + dx, y0, B, T, traufe, first, 0.3), quader(x0 + B + 0.3 + luecke + 3.25 + dx, 10.8, 6.5, 1.2, 1.8)]);
          const erg = erkenne(eingabe), ohne = E.erkenne(eingabe, { heckeBrueckeMax: 0 });
          const durch = (e) => e.hecken.some((h) => von(h) < x0 + dx - 1 && bis(h) > x0 + B + dx + 1);
          ghMit += erg.gartenhaeuser.length;
          ghOhne += ohne.gartenhaeuser.length;
          if ((durch(erg) && !durch(ohne)) || erg.gartenhaeuser.length < ohne.gartenhaeuser.length) schuppen.push(`${y0}/${luecke} m/${B} × ${T} m/${dx}: ${kurz(erg)}, ${erg.gartenhaeuser.length} Gartenhäuser (ohne Brücke ${ohne.gartenhaeuser.length})`);
        }
  const schuppenRausch = garten([hecke(0), haus(23, 8.5, 4, 3, 2.8, 3.8, 0.3), quader(30.55, 10.8, 6.5, 1.2, 1.8)]), zufallS = zufallsfolge(9);
  let durchRausch = 0;
  for (let lauf = 0; lauf < 20; lauf++) {
    const eingabe = { ...schuppenRausch, gitter: verrausche(schuppenRausch.gitter, 0.05, zufallS) };
    if (E.erkenne(eingabe).hecken.some((h) => von(h) < 22 && bis(h) > 28)) durchRausch++;
  }
  pruefe(`Gegenprobe: ein Schuppen ohne Kataster (Satteldach) zwischen zwei Stücken Hecke, über der Grenze oder beim Nachbarn (3 Größen, 4 Abstände, 3 Lagen) – keine Brücke über ihn hinweg, seine Gartenhaus-Vorschläge bleiben (${ghMit} wie ohne Brücke ${ghOhne}); unter Messrauschen über ihn hinweg in ${durchRausch} von 20 Läufen`, schuppen.length === 0 && ghMit === ghOhne && ghMit > 0 && durchRausch === 0, schuppen.join(" · "));
  //   - ein Auto hinter dem Baum (auf der Grenze, auf der Flucht, im Garten
  //     über die Flucht, beim Nachbarn 0,3 m herein; 1,0, 1,2 oder 1,3 m hoch;
  //     3,5, 5 oder 6,5 m hinter dem Stamm): Ein Auto sieht im Höhenmodell
  //     aus wie ein kurzes Stück Hecke. Die Fortsetzung wird zur Probe so
  //     verfolgt wie danach die Hecke – auch das Auto schneidet sie dabei ab
  //     –, und ein niedriges Auto (um 1 m) ist hinter dem Baum nicht deutlich.
  //     Was über das Ende der Hecke ohne Auto hinausreicht, ist ein eigenes
  //     Stück und nie in Runde 1. Steht hinter dem Baum erst 2,5 m Hecke und
  //     dann ein Auto, reicht die Fortsetzung bis vor das Auto keine
  //     heckeMinLaenge weit: keine Brücke, kein Stück hinter dem Baum.
  const autos = [];
  for (const dx of [0, 0.2, 0.4]) {
    const ende = endeOhne(garten([hecke(dx), baum(dx)]));
    for (const y of [10.0, 10.9, 11.6, 9.4])
      for (const hoehe of [1.0, 1.2, 1.3])
        for (const abst of [3.5, 5, 6.5]) {
          const erg = erkenne(garten([hecke(dx), baum(dx), auto(24.5 + abst + dx, y, 0, hoehe)]));
          if (!nurZweifel(erg, ende)) autos.push(`${hoehe} m bei y = ${y}, ${abst} m hinter dem Stamm, ${dx}: ${kurz(erg)} (ohne Auto bis x = ${ende})`);
        }
    const stummel = erkenne(garten([hecke(dx), baum(dx), quader(27.75 + dx, 10.8, 2.5, 1.2, 1.8), auto(31.55 + dx, 10.8, 0, 1.2)]));
    if (!stummel.hecken.every((h) => bis(h) <= ende + 0.5)) autos.push(`2,5 m Hecke vor einem Auto, ${dx}: ${kurz(stummel)} (ohne beides bis x = ${ende})`);
  }
  pruefe("Gegenprobe: ein Auto hinter dem Baum (4 Lagen, 3 Höhen, 3 Abstände, je 3 Lagen im Raster) – was über das Ende der Hecke hinausreicht, ist ein eigenes Stück, nie in Runde 1; steht dort erst 2,5 m Hecke und dann ein Auto, gibt es kein Stück hinter dem Baum", autos.length === 0, autos.join(" · "));
  //   - Fund der Nachprüfung: zwischen dem Baum und einer weiteren Hecke in
  //     derselben Flucht (6 m lang, 1,8 m hoch) die Kante eines Carports beim
  //     Nachbarn (flach, 2,3 oder 2,8 m hoch, 0,3 oder 0,8 m herein, 4 oder
  //     6 m lang, direkt oder 1 m vor der weiteren Hecke) oder ein niedriges
  //     Auto (1,0 oder 1,3 m hoch, auf der Grenze, auf der Flucht, im Garten
  //     über die Flucht, beim Nachbarn 0,3 m herein; 3,5 oder 5 m hinter dem
  //     Stamm). Die weitere Hecke ist ein Keim, und seine deutlichen Glieder
  //     zählten beim Anteil der Fortsetzung mit (heckeZweifelAnteil):
  //     Carport oder Auto kamen mit ihm in eine Hecke in Runde 1. Jetzt zählt
  //     das Stück bis zum ersten Keim für sich (zweifelhaft b in
  //     verfolgeHecken): Über Carport oder Auto reicht keine Hecke in Runde 1,
  //     die Hecke vor dem Baum bleibt in Runde 1, und die weitere Hecke wird
  //     gefunden – auch unter Messrauschen (je 20 Läufe für einen 6 m langen
  //     Carport direkt vor der weiteren Hecke und ein Auto auf der Grenze).
  //     Gegenprobe ohne diese Regel (heckeZweifelStrecke unendlich): Carport
  //     und Auto kämen mit in Runde 1.
  const zwischen = [];
  let zahlZwischen = 0, ohneRegelB = 0;
  // x0 bis x1: wo Carport oder Auto stehen; ab x2 die weitere Hecke (6 m)
  const zwischenFall = (eingabe, x0, x1, x2, dx, einstellungen) => {
    const erg = E.erkenne(eingabe, einstellungen);
    const darueber = erg.hecken.filter((h) => Math.min(bis(h), x1 + dx) - Math.max(von(h), x0 + dx) > 1 && runde1(h));
    const vorn = erg.hecken.find((h) => von(h) <= 13 + dx);
    const weitere = erg.hecken.some((h) => von(h) <= x2 + 1.5 + dx && bis(h) >= x2 + 4.5 + dx);
    return { erg, gut: darueber.length === 0 && Boolean(vorn && runde1(vorn)) && weitere, darueber: darueber.length > 0 };
  };
  const zwischenFaelle = (dx) => {
    const liste = [];
    for (const H of [2.3, 2.8]) for (const ueber of [0.3, 0.8]) for (const lang of [4, 6]) for (const abst of [0, 1]) {
      const x1 = 26 + lang, x2 = x1 + abst;
      liste.push([`Carport ${de(H)} m hoch, ${de(ueber)} m herein, ${lang} m lang, ${abst} m vor der Hecke`, [hecke(dx), baum(dx), quader(26 + lang / 2 + dx, 10 + ueber - 1.5, lang, 3, H), quader(x2 + 3 + dx, 10.8, 6, 1.2, 1.8)], 26, x1, x2]);
    }
    for (const y of [10.0, 10.9, 11.6, 9.4]) for (const hoehe of [1.0, 1.3]) for (const abstStamm of [3.5, 5]) {
      const xa = 24.5 + abstStamm, x2 = xa + 2.75;
      liste.push([`Auto ${de(hoehe)} m hoch bei y = ${de(y)}, ${de(abstStamm)} m hinter dem Stamm`, [hecke(dx), baum(dx), auto(xa + dx, y, 0, hoehe), quader(x2 + 3 + dx, 10.8, 6, 1.2, 1.8)], xa - 2.25, xa + 2.25, x2]);
    }
    return liste;
  };
  for (const dx of [0, 0.2, 0.4])
    for (const [name, formen, x0, x1, x2] of zwischenFaelle(dx)) {
      zahlZwischen++;
      const eingabe = garten(formen);
      const fall = zwischenFall(eingabe, x0, x1, x2, dx);
      alleErgebnisse.push(fall.erg);
      if (!fall.gut) zwischen.push(`${name}, ${dx}: ${kurz(fall.erg)}`);
      if (zwischenFall(eingabe, x0, x1, x2, dx, { heckeZweifelStrecke: Infinity }).darueber) ohneRegelB++;
    }
  let zwischenRausch = 0;
  for (const [formen, x0, x1, x2] of [
    [[hecke(0), baum(0), quader(29, 8.8, 6, 3, 2.8), quader(35, 10.8, 6, 1.2, 1.8)], 26, 32, 32],
    [[hecke(0), baum(0), auto(28, 10.0, 0, 1.0), quader(33.75, 10.8, 6, 1.2, 1.8)], 25.75, 30.25, 30.75],
  ]) {
    const g = garten(formen), zufallZ = zufallsfolge(31);
    for (let lauf = 0; lauf < 20; lauf++) {
      const erg = E.erkenne({ ...g, gitter: verrausche(g.gitter, 0.05, zufallZ) });
      const vorn = erg.hecken.find((h) => von(h) <= 13);
      if (erg.hecken.some((h) => Math.min(bis(h), x1) - Math.max(von(h), x0) > 1 && runde1(h)) || !(vorn && runde1(vorn)) || !erg.hecken.some((h) => von(h) <= x2 + 1.5 && bis(h) >= x2 + 4.5)) zwischenRausch++;
    }
  }
  pruefe(`Fund der Nachprüfung: eine Carport-Kante oder ein niedriges Auto zwischen dem Baum und einer weiteren Hecke in derselben Flucht (${zahlZwischen} Fälle) – darüber reicht keine Hecke in Runde 1, die Hecke vor dem Baum bleibt in Runde 1, die weitere Hecke wird gefunden; unter Messrauschen falsch in ${zwischenRausch} von 40 Läufen – ohne die Regel „bis zum ersten Keim“ in Runde 1 in ${ohneRegelB} Fällen`, zwischen.length === 0 && zwischenRausch === 0 && ohneRegelB >= 10, zwischen.slice(0, 4).join(" · "));
  // Bekannte Grenze (kein Fehler, aber sichtbar): Ein Carport direkt hinter
  // dem Baum und direkt vor der weiteren Hecke (4 m lang) wächst im
  // Höhenmodell mit der Krone zusammen, die Krone wirkt größer; zwischen ihr
  // und der weiteren Hecke bleibt dann nur gut 1 m Carport-Kante zu sehen.
  // Unter Messrauschen reicht das nicht immer.
  {
    const g = garten([hecke(0), baum(0), quader(28, 9.3, 4, 3, 2.3), quader(33, 10.8, 6, 1.2, 1.8)]), zufallG = zufallsfolge(31);
    let inRunde1 = 0;
    for (let lauf = 0; lauf < 20; lauf++) if (E.erkenne({ ...g, gitter: verrausche(g.gitter, 0.05, zufallG) }).hecken.some((h) => Math.min(bis(h), 30) - Math.max(von(h), 26) > 1 && runde1(h))) inRunde1++;
    if (inRunde1) hinweisOffen(`Ein 4 m langer Carport direkt hinter einem Baum und direkt vor einer weiteren Hecke kommt unter Messrauschen in ${inRunde1} von 20 Läufen mit ihr in Runde 1 (ohne Rauschen nicht; vor der Regel „bis zum ersten Keim“ fast immer).`);
  }
  //   - ein kleines Haus aus dem Kataster in der Flucht hinter dem Baum – in
  //     der Lücke der Brücke (direkt hinter der Krone) oder kurz hinter dem
  //     Anfang der Fortsetzung: Keine Brücke und keine Fortsetzung führt über
  //     ein Haus (es wäre sonst nur eine Lücke von weniger als heckeLuecke);
  //   - ein breites, niedriges Beet hinter dem Baum, das in der Flucht liegt
  //     (2,5 m breit, 0,9 m hoch): Es ist zur Gartenseite nicht schmal wie
  //     eine Hecke – keine Fortsetzung.
  const hausBeet = [];
  for (const dx of [0, 0.2, 0.4]) {
    for (const [x0, laenge] of [[26.4, 0.8], [26.2, 1.2]]) {
      const erg = erkenne(garten([hecke(dx), baum(dx), haus(x0 + dx, 9.6, laenge, 1.6, 2.2, 2.8, 0), quader(31.25 + dx, 10.8, 6.5, 1.2, 1.8)], { gebaeude: [rechteck(x0 + dx, 9.6, laenge, 1.6)] }));
      if (erg.hecken.some((h) => von(h) < 25 + dx && bis(h) > 28 + dx)) hausBeet.push(`Haus ${laenge} m bei x = ${x0}, ${dx}: ${kurz(erg)}`);
    }
    const beet = garten([hecke(dx), baum(dx), quader(30 + dx, 10.75, 7, 2.5, 0.9)]);
    if (!erkenne(beet).hecken.every((h) => bis(h) <= endeOhne(beet) + 0.5)) hausBeet.push(`Beet ${dx}: ${kurz(erkenne(beet))}`);
  }
  pruefe("Gegenprobe: ein kleines Haus aus dem Kataster in der Flucht hinter dem Baum (in der Lücke oder kurz hinter dem Anfang der Fortsetzung) und ein breites, niedriges Beet in der Flucht (je 3 Lagen) – keine Hecke über das Haus, keine Fortsetzung über das Beet", hausBeet.length === 0, hausBeet.join(" · "));
  //   - hinter dem Baum fehlen jenseits der Flucht die Höhen (Zellen ohne
  //     Höhe, eine Lücke im Höhenmodell, bis 0,2 oder 0,4 m an die Flucht):
  //     Was dort steht, ist nicht bekannt – also wird dort auch nicht nur
  //     nach der Gartenseite weiterverfolgt (fluchtWall prüft die Seite des
  //     Nachbarn auf 0,5 m).
  const luecke = [];
  const ohneHoehe = (eingabe, x0, x1, yMax) => {
    const g = eingabe.gitter, werte = Float32Array.from(g.werte);
    for (let j = 0; j < g.zeilen; j++) for (let i = 0; i < g.spalten; i++) {
      const x = (i + 0.5) * g.zelle, y = K.HOEHE_M - (j + 0.5) * g.zelle;
      if (x >= x0 && x <= x1 && y < yMax) werte[j * g.spalten + i] = NaN;
    }
    return { ...eingabe, gitter: { ...g, werte } };
  };
  for (const dx of [0, 0.2, 0.4])
    for (const yMax of [10.6, 10.4]) {
      const eingabe = ohneHoehe(garten([hecke(dx), baum(dx), dahinter(dx)]), 26 + dx, 34 + dx, yMax);
      const erg = erkenne(eingabe);
      if (!erg.hecken.every((h) => bis(h) <= 23.5 + dx)) luecke.push(`${dx}/${yMax}: ${kurz(erg)}`);
    }
  pruefe("Gegenprobe: hinter dem Baum fehlen jenseits der Flucht die Höhen (2 Lagen der Lücke, je 3 Lagen im Raster) – dort wird nicht weiterverfolgt", luecke.length === 0, luecke.join(" · "));

  // Was eine Brücke bringt, ist nicht gemessen: die Lücke über den Baum
  // hinweg. Sie macht die Hecke länger, aber nicht sicherer (bewerteHecke,
  // gemessenLaenge). Zwei Stücke von je 4,5 m mit einem Baum dazwischen: eine
  // Hecke, aber nicht sicherer als dieselbe Hecke ohne Lücke (9 m, ± 0,02) –
  // ohne diese Regel zählte die Lücke mit, und sie wäre so sicher wie eine
  // 13 m lange Hecke. (So kam in Münster-Roxel ein 4-m-Stück aus Runde 2 in
  // Runde 1.)
  const gemessen = [];
  for (const dx of [0, 0.2, 0.4]) {
    const erg = erkenne(garten([hecke(dx, 19.75, 4.5), baum(dx), quader(28.75 + dx, 10.8, 4.5, 1.2, 1.8)]));
    const ganz = erkenne(garten([hecke(dx, 22, 9)])).hecken[0];
    const hk = erg.hecken.find((h) => von(h) <= 18.5 + dx && bis(h) >= 30 + dx);
    if (!(hk && ganz && hk.sicherheit <= ganz.sicherheit + 0.02)) gemessen.push(`${dx}: ${kurz(erg)} (ohne Lücke ${ganz && ganz.sicherheit})`);
  }
  pruefe("Zwei Stücke Hecke (je 4,5 m) über einen Baum verbunden: eine Hecke, aber nicht sicherer als dieselbe Hecke ohne Lücke (die Lücke zählt nicht als gemessene Länge; 3 Lagen)", gemessen.length === 0, gemessen.join(" · "));
  // Fund der Nachprüfung: Eine gewöhnliche Lücke zählt dagegen als gemessene
  // Länge – auch wenn die beiden Stücke ein wenig gegeneinander versetzt
  // sind. (Gemessen wurde zuerst der schräge Abstand der Mitten; schon
  // 2,5 m entlang der Seite mit etwas Versatz galten dann als Brücke, und
  // eine Hecke ganz ohne Baum fiel aus Runde 1.) Zwei Stücke (je 4,5 oder
  // 5 m, 1,8 m hoch) mit 1,8 bis 2,2 m Lücke, das zweite 0,25 oder 0,5 m
  // weiter innen, an der Süd- und an der Ostgrenze, je 3 Lagen im Raster:
  // Wird daraus eine Hecke über beide Stücke, ist sie genau so sicher wie
  // mit beiden Stücken in einer Flucht (± 0,02).
  const versatzFehler = [];
  let paare = 0;
  const ueberBeide = (hecken, seite, a, b) => hecken.find((h) => {
    const w = h.linie.map((p) => zurueck(p)[seite === "süd" ? 0 : 1]);
    return Math.min(...w) <= a + 1 && Math.max(...w) >= b - 1;
  });
  for (const L of [4.5, 5]) for (const luecke of [1.8, 2.0, 2.2]) for (const seite of ["süd", "ost"]) for (const dx of [0, 0.2, 0.4]) {
    const a0 = 12 + dx, b0 = a0 + L + luecke;
    const formen = (v) => (seite === "süd"
      ? [quader(a0 + L / 2, 10.8, L, 1.2, 1.8), quader(b0 + L / 2, 10.8 + v, L, 1.2, 1.8)]
      : [quader(50 - 0.8, a0 + L / 2, L, 1.2, 1.8, 90), quader(50 - 0.8 - v, b0 + L / 2, L, 1.2, 1.8, 90)]);
    const inFlucht0 = ueberBeide(erkenne(garten(formen(0))).hecken, seite, a0, b0 + L);
    for (const v of [0.25, 0.5]) {
      const hk = ueberBeide(erkenne(garten(formen(v))).hecken, seite, a0, b0 + L);
      if (!(hk && inFlucht0)) continue;
      paare++;
      if (!etwa(hk.sicherheit, inFlucht0.sicherheit, 0.02)) versatzFehler.push(`${seite} ${de(L)} + ${de(luecke)} + ${de(L)} m, ${de(v)} m versetzt, ${dx}: ${hk.laenge} m, Sicherheit ${hk.sicherheit} (in einer Flucht ${inFlucht0.sicherheit})`);
    }
  }
  pruefe(`Fund der Nachprüfung: zwei Stücke Hecke ganz ohne Baum mit einer gewöhnlichen Lücke, das zweite 0,25 oder 0,5 m versetzt – als eine Hecke so sicher wie in einer Flucht (${paare} Paare)`, versatzFehler.length === 0 && paare >= 12, versatzFehler.slice(0, 4).join(" · "));
  // Ein zweifelhaftes Stück hinter dem Baum wird mit nichts verbunden: Dort,
  // wo die Hecke vor dem Gebüsch endet, folgt hier ein Stück in anderer
  // Flucht (1,2 m weiter außen, 2 m hoch). Hinge es sich an, liefe die Linie
  // von einer Flucht in die andere (und vor diesen Korrekturen fiel so im
  // Probegarten je nach Rasterlage die ganze Hecke aus Runde 1).
  const andere = [];
  const yVon = (h) => h.linie.map((p) => zurueck(p)[1]);
  for (const dx of [0, 0.2, 0.4]) {
    const erg = erkenne(garten([hecke(dx), baum(dx), dahinter(dx), gebuesch(dx), quader(35.5 + dx, 9.6, 4, 1.2, 2.0)]));
    const vorn = erg.hecken.find((h) => von(h) <= 13 + dx);
    const fuerSich = erg.hecken.some((h) => von(h) >= 33 + dx && yVon(h).every((y) => etwa(y, 9.6, 0.4)));
    const beide = erg.hecken.some((h) => yVon(h).some((y) => etwa(y, 10.8, 0.3)) && yVon(h).some((y) => etwa(y, 9.6, 0.3)));
    if (!(vorn && runde1(vorn) && bis(vorn) <= 23.5 + dx && fuerSich && !beide)) andere.push(`${dx}: ${kurz(erg)}`);
  }
  pruefe("… dahinter ein Stück in 1,2 m anderer Flucht (3 Lagen): bleibt für sich, nicht mit dem zweifelhaften Stück verbunden; die Hecke vor dem Baum bleibt in Runde 1", andere.length === 0, andere.join(" · "));
  // Hinter dem Baum, solange nur die Flucht bekannt ist, endet die Hecke an
  // etwas viel Höherem in ihrer Flucht wie an einem höheren Wall: Der
  // Anstieg davor gehört zum anderen (kappeAnstieg). Das zweifelhafte Stück
  // vor dem Gebüsch endet so vor dem weichen Rand der nächsten Krone (Ø 8 m,
  // 0,5 m herein, ihr Rand in der Flucht bei x ≈ 34) – nicht an ihr entlang –,
  // und es beginnt erst hinter der Krone des kleinen Baums (x ≥ 24).
  // (Zählte etwas viel Höheres dort wie eine Lücke, begann das Stück schon
  // an der Krone des kleinen Baums und lief bis an den Rand der nächsten –
  // im Probegarten je nach Rasterlage ein gutes Stück zu weit.)
  const naechste = [];
  for (const dx of [0, 0.2, 0.4]) {
    const erg = erkenne(garten([hecke(dx), baum(dx), quader(32.5 + dx, 10.8, 12, 1.2, 1.8), quader(32.5 + dx, 8.6, 12, 3.2, 2.2), kuppel(36 + dx, 7.3, 10, 4, 3)]));
    const hinten = erg.hecken.filter((h) => von(h) > 22.5 + dx);
    if (!(hinten.length === 1 && von(hinten[0]) >= 24 + dx && bis(hinten[0]) <= 32.6 + dx && bis(hinten[0]) >= 30 + dx)) naechste.push(`${dx}: ${kurz(erg)}`);
  }
  pruefe("… hinter dem Baum vor dem Gebüsch, dann die nächste Krone (3 Lagen): Das Stück beginnt hinter der Krone des kleinen Baums und endet vor dem Anstieg zur nächsten (wie an einem höheren Wall)", naechste.length === 0, naechste.join(" · "));
  // Was nach einem zweifelhaften Stück als Keim wieder deutlich ist, gehört
  // nicht mehr zu ihm: Hinter dem Gebüsch folgt ein Keim (4,5 m) und dann
  // eine niedrigere Hecke (1,2 m, 5 m) – vom Keim bis zum Ende eine Hecke,
  // sicherer als zweifelMax, so wie ohne den Baum davor.
  const keimDanach = [];
  for (const dx of [0, 0.2, 0.4]) {
    const erg = erkenne(garten([hecke(dx), baum(dx), quader(30 + dx, 10.8, 7, 1.2, 1.8), quader(30 + dx, 8.6, 7, 3.2, 2.2), quader(35.75 + dx, 10.8, 4.5, 1.2, 1.8), quader(40.5 + dx, 10.8, 5, 1.2, 1.2)]));
    if (!erg.hecken.some((h) => von(h) <= 34.5 + dx && bis(h) >= 42 + dx && h.sicherheit > E.STANDARD.zweifelMax)) keimDanach.push(`${dx}: ${kurz(erg)}`);
  }
  pruefe("… nach dem zweifelhaften Stück ein Keim und eine niedrigere Hecke (3 Lagen): vom Keim bis zum Ende eine Hecke, nicht zweifelhaft", keimDanach.length === 0, keimDanach.join(" · "));
  // Steht der Stamm in der Flucht, ist die Krone dort ein viel höherer Wall:
  // Der Anstieg zu ihr gehört zum Baum, auch wenn die Hecke über ihn
  // hinweggeht. Die Hecke vor dem Baum endet darum wie ohne die Brücke
  // (± 0,25 m), hier vor einem Gebüsch dahinter.
  const anstieg = [];
  for (const dx of [0, 0.2, 0.4]) {
    const eingabe = garten([hecke(dx), kuppel(24.3 + dx, 10.8, 5, 1.8, 2.5), dahinter(dx), gebuesch(dx)]);
    const vorn = erkenne(eingabe).hecken.find((h) => von(h) <= 13 + dx);
    if (!(vorn && etwa(bis(vorn), endeOhne(eingabe), 0.25))) anstieg.push(`${dx}: ${kurz(erkenne(eingabe))} (ohne Brücke bis x = ${endeOhne(eingabe)})`);
  }
  pruefe("… der Stamm in der Flucht (3 Lagen): Die Hecke vor dem Baum endet wie ohne die Brücke (± 0,25 m) – der Anstieg zur Krone gehört zum Baum", anstieg.length === 0, anstieg.join(" · "));
  // Gegenproben zur Lage des Baums: ein breites Beet (4 m, 0,8 m hoch) in der
  // Flucht zwischen Hecke und Fortsetzung, daneben ein Baum, dessen Krone 3 m
  // neben der Flucht endet – keine Brücke über das Beet (er steht nicht in
  // ihrer Flucht, heckeBrueckeAbstand); dasselbe Beet (2,5 m lang) zwischen
  // dem Ende der Hecke und einem kleinen Baum in ihrer Flucht – der Baum
  // steht nicht gleich hinter ihrem Ende (seine Krone beginnt erst nach mehr
  // als heckeLuecke); und ein flaches Dach, das nicht im Kataster steht
  // (4,5 × 7 m, 4,2 m hoch, beim Nachbarn), zwischen zwei Stücken Hecke –
  // kein „Baum“ für eine Brücke (ein Häuschen-Fund).
  const lage = [];
  for (const dx of [0, 0.2, 0.4]) {
    const beet = erkenne(garten([hecke(dx), quader(25 + dx, 10.8, 5, 4, 0.8), kuppel(25 + dx, 16.5, 5, 1.8, 2), quader(31.25 + dx, 10.8, 6.5, 1.2, 1.8)]));
    if (beet.hecken.some((h) => von(h) < 22.5 + dx && bis(h) > 28 + dx)) lage.push(`Beet ${dx}: ${kurz(beet)}`);
    const weit = erkenne(garten([hecke(dx), quader(23.25 + dx, 10.8, 2.5, 4, 0.8), kuppel(25.8 + dx, 9.8, 4.5, 1.3, 1.8), quader(30.75 + dx, 10.8, 6.5, 1.2, 1.8)]));
    if (weit.hecken.some((h) => von(h) < 22.5 + dx && bis(h) > 28 + dx)) lage.push(`Beet vor dem Baum ${dx}: ${kurz(weit)}`);
    const dach = erkenne(garten([hecke(dx), quader(24.75 + dx, 7.5, 4.5, 7, 4.2), quader(30.75 + dx, 10.8, 6.5, 1.2, 1.8)]));
    if (dach.hecken.some((h) => von(h) < 22.5 + dx && bis(h) > 27.5 + dx)) lage.push(`flaches Dach ${dx}: ${kurz(dach)}`);
  }
  pruefe("… Gegenproben (je 3 Lagen): ein Beet in der Flucht und ein Baum 3 m daneben, ein Beet zwischen Hecke und Baum, ein flaches Dach ohne Kataster zwischen zwei Stücken Hecke – keine Brücke", lage.length === 0, lage.join(" · "));
  // Bekannte Grenzen (kein Fehler, aber sichtbar): Ein Gebäude ohne Eintrag im
  // Kataster, das höher ist als ein Gartenhaus (über hausMaxHoehe), ist für
  // die Erkennung ein „Baum“ (siehe den Hinweis zu Häusern ohne Kataster) –
  // und trägt dann auch eine Brücke. Und ein Auto, das ohne Lücke an ein
  // kurzes Stück Hecke anschließt, bildet mit ihm einen Keim (wie vor der
  // Brücke); steht davor ein Baum, kann die Hecke darüber hinweg bis an das
  // Ende des Autos reichen.
  let blockBruecke = 0, autoKeim = 0;
  for (const dx of [0, 0.2, 0.4]) {
    const block = erkenne(garten([hecke(dx), quader(24.75 + dx, 7, 4.5, 8, 5.6), quader(30.75 + dx, 10.8, 6.5, 1.2, 1.8)]));
    if (block.hecken.some((h) => von(h) < 22.5 + dx && bis(h) > 27.5 + dx && runde1(h))) blockBruecke++;
    const anAuto = erkenne(garten([hecke(dx), baum(dx), quader(27.75 + dx, 10.8, 2.5, 1.2, 1.8), auto(31.3 + dx, 10.8, 0, 1.2)]));
    if (anAuto.hecken.some((h) => bis(h) > 31 + dx && runde1(h))) autoKeim++;
  }
  if (blockBruecke) hinweisOffen(`Ein flaches Gebäude ohne Kataster, 5,6 m hoch, zwischen zwei Stücken Hecke wird als „Baum“ überbrückt – in ${blockBruecke} von 3 Lagen eine Hecke darüber hinweg in Runde 1.`);
  if (autoKeim) hinweisOffen(`Ein Auto direkt (ohne Lücke) hinter 2,5 m Hecke wird mit ihr ein Keim; hinter einem Baum reicht die Hecke dann in ${autoKeim} von 3 Lagen bis ans Ende des Autos (Runde 1).`);
  // Ein Baum im Garten neben der Flucht (Krone 3,6 m breit, 5 m hoch, reicht
  // bis 0,1 m an die Flucht): Seine Krone ist selbst ein Keim in anderer
  // Flucht (sie liegt ganz im Querschnitt). Die Hecke endet an diesem Keim –
  // und geht über den Baum hinweg, wenn sie dahinter in ihrer Flucht
  // weiterläuft, so wie bei einem Baum jenseits der Grenze. (In einer der
  // drei Lagen liegt in der Flucht neben der Krone mehr Boden, als die Hecke
  // überbrückt – dort nicht.)
  let innen = 0;
  const innenAus = [];
  for (const dx of [0, 0.2, 0.4]) {
    const erg = erkenne(garten([hecke(dx), kuppel(24.5 + dx, 12.7, 5, 1.8, 2), dahinter(dx)]));
    if (erg.hecken.some((h) => von(h) <= 13 + dx && bis(h) >= 32 + dx && inFlucht(h))) innen++;
    innenAus.push(`${dx}: ${kurz(erg)}`);
  }
  pruefe(`Ein Baum im Garten neben der Flucht, dessen Krone selbst ein Keim ist: Die Hecke geht über ihn hinweg in ${innen} von 3 Lagen`, innen >= 2, innenAus.join(" · "));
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
    // Dieselbe Regel für sich gefragt – danach richten sich die Suche im
    // Editor („nicht erreichbar“) und die Ablage der Sitzung (nicht merken).
    const warum = E.warumLeer(eingabe);
    pruefe(`… warumLeer sagt dasselbe: ${hinweis ? `„${hinweis}“` : "null"}`, warum === hinweis, JSON.stringify(warum));
  }
  // Ringsum Höhen, nur für das Grundstück keine einzige (eine Lücke im
  // Datenbestand, die gerade den Garten trifft): „keine-hoehen“. Eine
  // einzige Höhe im Grundstück genügt – dann wird gerechnet („luecken“).
  {
    const mitLuecke = garten([]);
    const { spalten, zeilen, zelle, west, nord } = mitLuecke.gitter;
    const [xs, ys] = [0, 1].map((a) => GRUNDSTUECK[0].map((p) => p[a]));
    let ringsum = 0, einer = -1;
    for (let j = 0; j < zeilen; j++) for (let i = 0; i < spalten; i++) {
      const x = west + (i + 0.5) * zelle, y = nord - (j + 0.5) * zelle, k = j * spalten + i;
      if (x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys)) { mitLuecke.gitter.werte[k] = NaN; einer = k; } else ringsum++;
    }
    const ohne = E.warumLeer(mitLuecke), hinweiseOhne = erkenne(mitLuecke).hinweise;
    mitLuecke.gitter.werte[einer] = 0;
    const mitEiner = E.warumLeer(mitLuecke), hinweiseEiner = erkenne(mitLuecke).hinweise;
    pruefe("Eine Lücke genau auf dem Grundstück, ringsum Höhen: „keine-hoehen“ (erkenne und warumLeer) – mit einer einzigen Höhe darin wird gerechnet (warumLeer null, Hinweis „luecken“)", ringsum > 1000 && ohne === "keine-hoehen" && gleich(hinweiseOhne, ["keine-hoehen"]) && mitEiner === null && gleich(hinweiseEiner, ["luecken"]), JSON.stringify({ ringsum, ohne, hinweiseOhne, mitEiner, hinweiseEiner }));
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
  // Die Hecke ist im Sommerbild vom selben Flugtag gut 10 m lang. Seit
  // Hecken weiterverfolgt werden (verfolgeHecken), findet die Erkennung sie
  // ganz – vorher fehlten ihre niedrigeren Enden (8 m). Sie endet an der
  // Krone des Grenzbaums (etwas viel Höheres, siehe heckeHoeherPlus); ohne
  // diese Grenze reichte sie bis unter die Krone (11,5 m).
  pruefe("… genau eine Hecke: an der Nordgrenze beim Nachbarn (seite „aussen“), rund 10 m lang und 1,8 m hoch", erg.hecken.length === 1 && hk.seite === "aussen" && etwa(hk.laenge, 10, 0.75) && etwa(hk.hoehe, 1.8, 0.3), JSON.stringify(erg.hecken.map((h) => [h.laenge, h.hoehe, h.breite, h.seite])));
  const imGebaeude = erg.baeume.filter((b) => GEBAEUDE.some((ring) => imRing(b.mitte, ring) || imRing(b.spitze, ring)));
  pruefe("… kein Baum in einem Gebäude aus dem Kataster (weder Mitte noch Spitze)", erg.baeume.length > 0 && imGebaeude.length === 0, JSON.stringify(imGebaeude.map((b) => b.mitte)));
  pruefe("… „nachbar“ tragen genau die Bäume, deren Spitze außerhalb des Flurstücks steht", erg.baeume.every((b) => hat(b, "nachbar") === !imRing(b.spitze, FLURSTUECK_13)), JSON.stringify(erg.baeume.map((b) => [b.merkmale, imRing(b.spitze, FLURSTUECK_13)])));
  // „an-grenze“ wird von Zellmitte zu Zellmitte gemessen; an der Grenzlinie
  // selbst heißt das: mit dem Merkmal höchstens 1 m, ohne mehr als 0,5 m.
  const grenzAbstand = erg.baeume.map((b) => [hat(b, "an-grenze"), +abstandZurLinie(b.spitze, FLURSTUECK_13).toFixed(2)]);
  pruefe("… „an-grenze“ passt zur Grenzlinie: mit dem Merkmal steht die Spitze höchstens 1 m von ihr, ohne mehr als 0,5 m", grenzAbstand.some(([an]) => an) && grenzAbstand.every(([an, d]) => (an ? d <= 1 : d > 0.5)), JSON.stringify(grenzAbstand));
  pruefe("… Hinweis „rand-knapp“ (Bild A reicht nur 7,8 m östlich über das Flurstück hinaus) – sonst keiner", gleich(erg.hinweise, ["rand-knapp"]), JSON.stringify(erg.hinweise));
  // Der ganze Block (102 m × 102 m) statt des Ausschnitts: dieselben Funde
  const blockGitter = await liesGitter("A_coesfeld_block");
  const block = erkenne({ ...eingabe, gitter: blockGitter });
  pruefe("… im ganzen Block A (204 × 204 Zellen) dieselben Funde wie im Ausschnitt", gleich(block.baeume, erg.baeume) && gleich(block.hecken, erg.hecken) && gleich(block.gartenhaeuser, erg.gartenhaeuser), funde(block));
  // Zwei Bäume in einer Krone trennen – aber keine große, unregelmäßige
  // Krone zerteilen: Im ganzen Block (gut 80 Kronen, darunter mehrere große
  // mit Buckeln) teilt die Trennung keine einzige. Verglichen wird jede
  // Zelle: zu welcher Krone sie gehört, mit und ohne Trennung.
  const mitTrennung = E.erkenne({ ...eingabe, gitter: blockGitter }, { mitRaster: true });
  const ohneTrennung = E.erkenne({ ...eingabe, gitter: blockGitter }, { mitRaster: true, trennSenke: Infinity });
  const kronenZahl = (e) => new Set(e.raster.kronen.filter((L) => L > 0)).size;
  pruefe("… die Trennung zweier Bäume teilt im ganzen Block keine Krone (große, unregelmäßige Kronen bleiben je ein Baum)", kronenZahl(mitTrennung) >= 30 && gleich(Array.from(mitTrennung.raster.kronen), Array.from(ohneTrennung.raster.kronen)), `${kronenZahl(mitTrennung)} Kronen mit, ${kronenZahl(ohneTrennung)} ohne Trennung`);
  // … auch nicht, wenn das Bild knapp neben einer Krone endet: Eine Krone am
  // Rand des Gitters ist angeschnitten und wird nicht geteilt (sonst stand
  // dort, in der letzten Zeile, eine Scheinspitze). Block A, an der Süd- oder
  // Westseite beschnitten – so, dass der Rand durch eine große Krone läuft.
  const beschnitten = [];
  for (const [seite, m] of [["sued", 1], ["sued", 22], ["west", 11]]) {
    const r = { ...infoA, [seite]: infoA[seite] + m };
    const g = await liesGitter("A_coesfeld_block", r);
    const mit = E.erkenne({ ...eingabe, gitter: g }, { mitRaster: true }), ohneT = E.erkenne({ ...eingabe, gitter: g }, { mitRaster: true, trennSenke: Infinity });
    beschnitten.push([`${seite === "sued" ? "Süd" : "West"} −${m} m`, kronenZahl(mit), kronenZahl(ohneT)]);
  }
  pruefe("… auch nicht in Block A, an der Süd- oder Westseite beschnitten (eine angeschnittene Krone wird nicht geteilt)", beschnitten.every(([, a, b]) => a === b && a >= 30), beschnitten.map(([n, a, b]) => `${n}: ${a} Kronen mit, ${b} ohne Trennung`).join(" · "));
  // Unter leichtem Messrauschen (siehe verrausche in kuenstlich.mjs) teilt
  // die Trennung im Block hier und da doch eine Krone – ob dort zwei Bäume
  // stehen, entscheidet das Höhenmodell nicht verlässlich. Darum kommt so ein
  // abgetrennter Baum nie in Runde 1. Geprüft am ganzen Block als ein großer
  // Garten (alle Bäume darin zählen als eigene), 4 Läufe mit fester
  // Zufallsfolge: Jeder Baum, den es nur mit der Trennung gibt, liegt unter
  // 0,6.
  const ganzerBlock = [[infoA.west + 10, infoA.sued + 10], [infoA.ost - 10, infoA.sued + 10], [infoA.ost - 10, infoA.nord - 10], [infoA.west + 10, infoA.nord - 10]];
  const zufall = zufallsfolge(5);
  let laeufeMitTeilung = 0;
  const inRunde1 = [];
  for (let lauf = 1; lauf <= 4; lauf++) {
    const g = verrausche(blockGitter, 0.05, zufall);
    const ein = { gitter: g, grundstueck: [ganzerBlock], gebaeude: GEBAEUDE };
    const mit = E.erkenne(ein), ohneT = E.erkenne(ein, { trennSenke: Infinity });
    const abgetrennt = mit.baeume.filter((b) => !ohneT.baeume.some((t) => Math.hypot(t.spitze[0] - b.spitze[0], t.spitze[1] - b.spitze[1]) <= 0.5));
    if (abgetrennt.length) laeufeMitTeilung++;
    for (const b of abgetrennt) if (b.sicherheit >= V.SICHER_AB) inRunde1.push(`Lauf ${lauf}: ${b.hoehe} m, Sicherheit ${b.sicherheit}`);
  }
  pruefe(`… unter leichtem Messrauschen teilt die Trennung im Block mal eine Krone (in ${laeufeMitTeilung} von 4 Läufen) – ein so abgetrennter Baum kommt nie in Runde 1`, laeufeMitTeilung > 0 && inRunde1.length === 0, inRunde1.join(" · "));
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
  // Seit eine Hecke über einen Baum in ihrer Flucht hinweggeht (Schritt 2b in
  // verfolgeHecken), reicht dieser Streifen an der Südgrenze (Hecke oder
  // Mauer) bis kurz vor die Schuppen in der Ecke. Vorher endete er an einem
  // Baum, der an ihm steht; dahinter läuft er nach dem Höhenmodell und dem
  // Luftbild vom Sommer 2024 weiter.
  const ohneBruecke = E.erkenne({ gitter: B, grundstueck: [NACHBARGARTEN], gebaeude: GEBAEUDE }, { heckeBrueckeMax: 0 }).hecken;
  pruefe("… sie läuft über den Fuß eines Baums an der Grenze hinweg bis kurz vor die Schuppen in der Ecke: rund 21 m (± 1 m) – ohne die Brücke endete sie am Baum (rund 13 m)", heckeFein.length === 1 && etwa(heckeFein[0].laenge, 21.4, 1) && ohneBruecke.length === 1 && etwa(ohneBruecke[0].laenge, 12.9, 1), JSON.stringify([heckeFein.map((h) => h.laenge), ohneBruecke.map((h) => h.laenge)]));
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
// Rechenzeit großer Grundstücke: Sie wächst mit der Fläche, nicht mit
// Fläche mal Fläche
// -------------------------------------------------------------------------
// Das echte Bild A (102 m × 102 m) 3 × 3-mal aneinandergelegt – 306 m je
// Seite, mit seinen Gebäuden an jeder Stelle, das Grundstück ist der Rahmen
// ohne 15 m Rand. Neunmal die Fläche braucht etwa die neunfache Zeit
// (gemessen: das 10-Fache), nicht die achtzigfache: Vorher öffnete die
// Suche nach Gartenhäusern für jeden Fleck das ganze Gitter (gemessen: das
// 82-Fache), und die Seite stand bei so einem Grundstück fast 20 Sekunden
// still (Fund der Prüfung von Schritt 2). Die Grenze, das 30-Fache, lässt
// nach beiden Seiten viel Luft. Verglichen wird mit Bild A allein im selben
// Lauf – so hängt es kaum am Rechner; es zählt je der schnellere von zwei
// Läufen (eine kurze Last nebenher stört dann nicht). Die Funde bleiben
// dieselben wie vorher (gezählt mit der alten Rechnung: 607 Bäume, 15
// Hecken, 28 Gartenhäuser).
{
  const info = JSON.parse(fs.readFileSync(new URL("A_coesfeld_block.json", HOEHEN), "utf-8")).rahmen;
  const bild = await H.pngZuRgba(new Uint8Array(fs.readFileSync(new URL("A_coesfeld_block.png", HOEHEN))));
  const seite = info.ost - info.west;
  const gekachelt = (n) => {
    const breite = bild.breite * n, hoehe = bild.hoehe * n;
    const rgba = new Uint8ClampedArray(breite * hoehe * 4);
    for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++)
      for (let y = 0; y < bild.hoehe; y++)
        rgba.set(bild.rgba.subarray(4 * y * bild.breite, 4 * (y + 1) * bild.breite), 4 * ((ty * bild.hoehe + y) * breite + tx * bild.breite));
    const rahmen = { west: info.west, nord: info.nord, ost: info.west + n * seite, sued: info.nord - n * seite };
    const gitter = H.gitterAusBild({ breite, hoehe, rgba }, H.mitGroesse(rahmen));
    const gebaeude = [];
    for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++)
      for (const ring of GEBAEUDE) gebaeude.push(ring.map(([x, y]) => [x + tx * seite, y - ty * seite]));
    const g = 15;
    const grund = [[rahmen.west + g, rahmen.sued + g], [rahmen.ost - g, rahmen.sued + g], [rahmen.ost - g, rahmen.nord - g], [rahmen.west + g, rahmen.nord - g], [rahmen.west + g, rahmen.sued + g]];
    return { gitter, grundstueck: [grund], gebaeude };
  };
  const schnellster = (eingabe) => {
    let best = Infinity, erg = null;
    for (let i = 0; i < 2; i++) {
      const t0 = performance.now();
      erg = E.erkenne(eingabe);
      best = Math.min(best, performance.now() - t0);
    }
    return { ms: best, erg };
  };
  const eins = schnellster(gekachelt(1));
  const neun = schnellster(gekachelt(3));
  alleErgebnisse.push(neun.erg);
  const faktor = neun.ms / eins.ms;
  pruefe("Rechenzeit: Bild A 3 × 3-mal aneinandergelegt (306 m je Seite, 612 × 612 Zellen) braucht höchstens das 30-Fache von Bild A allein (neunmal die Fläche) – die Zeit wächst mit der Fläche, nicht mit Fläche mal Fläche", faktor <= 30, `Bild A ${eins.ms.toFixed(0)} ms, 3 × 3 ${neun.ms.toFixed(0)} ms – Faktor ${faktor.toFixed(1)}`);
  pruefe("… dabei dieselben Funde wie mit der alten Rechnung: 607 Bäume, 15 Hecken, 28 Gartenhäuser", neun.erg.baeume.length === 607 && neun.erg.hecken.length === 15 && neun.erg.gartenhaeuser.length === 28, `${neun.erg.baeume.length} Bäume, ${neun.erg.hecken.length} Hecken, ${neun.erg.gartenhaeuser.length} Gartenhäuser`);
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
