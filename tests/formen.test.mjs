// =========================================================================
// Test des Bausteins src/formen.js (und der Linien-Maße in src/messen.js) –
// ohne Browser
// -------------------------------------------------------------------------
// Geprüft: Drehen verändert weder Längen noch Fläche; ein Rechteck aus zwei
// Tipps steht gerade (auch auf gedrehter Karte); eine gezogene Ecke lässt ein
// Rechteck ein Rechteck bleiben; über Kreuz angetippte Ecken werden entwirrt;
// die Breite einer Hecke, am Griff gezogen; Länge und Mitte einer Linie; wann
// ein Tipp neben der ersten Ecke eine Fläche schließt (schmale Wege, L-Formen,
// kleine Dreiecke, runde Formen).
// Aufruf: npm test
// =========================================================================
import proj4 from "proj4";

const f = await import(new URL("../src/formen.js", import.meta.url).href);
const m = await import(new URL("../src/messen.js", import.meta.url).href);
let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

// -------------------------------------------------------------------------
// Bausteine für die Prüfungen
// -------------------------------------------------------------------------
// Alle Formen werden hier in Metern beschrieben – im Messnetz des Katasters
// (UTM32), von einem Punkt in Rheda-Wiedenbrück aus – und für den Baustein in
// Grad umgerechnet (so kommen sie auch von der Karte).
proj4.defs("EPSG:25832", "+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs");
const OST0 = 451000, NORD0 = 5744500;
const punkt = (x, y) => proj4("EPSG:25832", "EPSG:4326", [OST0 + x, NORD0 + y]);
const meter = (p) => { const [e, n] = proj4("EPSG:4326", "EPSG:25832", p); return [e - OST0, n - NORD0]; };
const ring = (...ecken) => [...ecken.map(([x, y]) => punkt(x, y)), punkt(ecken[0][0], ecken[0][1])];
const etwa = (a, soll, spiel = 0.001) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const z = (wert, stellen = 3) => (Number.isFinite(wert) ? wert.toFixed(stellen) : String(wert));
const seiten = (r) => r.slice(0, -1).map((p, i) => m.abstandMeter(p, r[i + 1]));
const grad = (bogen) => (bogen * 180) / Math.PI;
// Der Winkel an der Ecke b (zwischen den Seiten b–a und b–c) in Grad, in Metern gemessen.
const winkelBei = (a, b, c) => { const [ax, ay] = meter(a), [bx, by] = meter(b), [cx, cy] = meter(c); return grad(Math.abs(Math.atan2((ax - bx) * (cy - by) - (ay - by) * (cx - bx), (ax - bx) * (cx - bx) + (ay - by) * (cy - by)))); };
const rechteWinkel = (r) => [0, 1, 2, 3].every((i) => etwa(winkelBei(r[(i + 3) % 4], r[i], r[(i + 1) % 4]), 90, 0.01));
const gleich = (p, q) => p[0] === q[0] && p[1] === q[1];

// -------------------------------------------------------------------------
// Drehen
// -------------------------------------------------------------------------
const haus = ring([0, 0], [12, 0], [12, 5], [7, 5], [7, 9], [0, 9]); // L-Form, 88 m²
const mitteHaus = m.ringMitte(haus);
const gedreht = f.drehe(haus, mitteHaus, (37 * Math.PI) / 180);
pruefe("Drehen: Alle Seiten sind danach auf den Millimeter so lang wie vorher", seiten(gedreht).every((s, i) => etwa(s, seiten(haus)[i])), seiten(gedreht).map((s) => z(s)).join(" · "));
pruefe("… die Fläche bleibt gleich (88 m²)", etwa(m.ringFlaeche(gedreht), 88, 0.001) && etwa(m.ringFlaeche(haus), 88, 0.001), z(m.ringFlaeche(gedreht), 4));
pruefe("… der Ring bleibt geschlossen, die Mitte bleibt, wo sie war", gleich(gedreht[0], gedreht[gedreht.length - 1]) && m.abstandMeter(m.ringMitte(gedreht), mitteHaus) < 0.001, z(m.abstandMeter(m.ringMitte(gedreht), mitteHaus), 6) + " m");
pruefe("… die übergebene Form wird nicht verändert", etwa(m.ringFlaeche(haus), 88, 0.001) && gleich(haus[0], punkt(0, 0)));
{
  // Um 37° gedreht: Die erste Seite zeigt danach 37° weiter gegen den Uhrzeigersinn.
  const vorher = f.richtung(haus[0], haus[1]);
  const nachher = f.richtung(gedreht[0], gedreht[1]);
  pruefe("… um genau den verlangten Winkel (37°), gegen den Uhrzeigersinn", etwa(grad(nachher - vorher), 37, 0.01), z(grad(nachher - vorher)) + "°");
}
{
  const viertel = f.drehe(haus, mitteHaus, Math.PI / 2);
  const zurueck = f.drehe(viertel, mitteHaus, -Math.PI / 2);
  const groessterVersatz = Math.max(...zurueck.map((p, i) => m.abstandMeter(p, haus[i])));
  pruefe("… hin und zurück gedreht liegt jede Ecke wieder an ihrem Platz", groessterVersatz < 0.0001, z(groessterVersatz, 7) + " m");
  let rundherum = haus;
  for (let i = 0; i < 360; i++) rundherum = f.drehe(rundherum, mitteHaus, Math.PI / 180);
  const drift = Math.max(...rundherum.map((p, i) => m.abstandMeter(p, haus[i])));
  pruefe("… auch nach 360 kleinen Schritten einmal rundherum (kein Wegdriften)", drift < 0.001, z(drift, 7) + " m");
}
pruefe("Richtung: Osten ist 0°, Norden 90°, Westen 180°", etwa(grad(f.richtung(punkt(0, 0), punkt(10, 0))), 0, 1) && etwa(grad(f.richtung(punkt(0, 0), punkt(0, 10))), 90, 1) && etwa(Math.abs(grad(f.richtung(punkt(0, 0), punkt(-10, 0)))), 180, 1), [[10, 0], [0, 10], [-10, 0]].map(([x, y]) => z(grad(f.richtung(punkt(0, 0), punkt(x, y))), 2)).join(" · "));
{
  const linie = [punkt(0, 0), punkt(10, 0), punkt(10, 6)];
  const g = f.drehe(linie, linie[0], Math.PI / 3);
  pruefe("Drehen geht auch mit einer Linie (offen): Länge bleibt 16 m", g.length === 3 && etwa(m.linienLaenge(g), 16) && gleich(g[0], linie[0]), z(m.linienLaenge(g)));
}

// -------------------------------------------------------------------------
// Rechteck aus zwei Tipps
// -------------------------------------------------------------------------
{
  const a = punkt(3, 4), c = punkt(11, 10);
  const r = f.rechteckAus(a, c);
  pruefe("Rechteck aus zwei Tipps: vier Ecken, geschlossen, die Tipps sind zwei gegenüberliegende Ecken", r.length === 5 && gleich(r[0], a) && gleich(r[2], c) && gleich(r[4], r[0]));
  pruefe("… mit vier rechten Winkeln – und es gilt als Rechteck", rechteWinkel(r) && f.istRechteck(r), [0, 1, 2, 3].map((i) => z(winkelBei(r[(i + 3) % 4], r[i], r[(i + 1) % 4]), 3)).join(" · "));
  // „Gerade“ heißt: wie auf der Karte, also nach Norden ausgerichtet. (Das Messnetz des Katasters ist dagegen
  // um gut ein halbes Grad verdreht – deshalb sind die Seiten hier nicht genau 8 m und 6 m lang.)
  pruefe("… steht gerade: Die erste Seite zeigt genau nach Osten, die zweite nach Norden; die Tipps liegen 10 m auseinander", etwa(grad(f.richtung(r[0], r[1])), 0, 0.001) && etwa(grad(f.richtung(r[1], r[2])), 90, 0.001) && etwa(Math.hypot(seiten(r)[0], seiten(r)[1]), 10) && etwa(m.ringFlaeche(r), seiten(r)[0] * seiten(r)[1], 0.001), seiten(r).map((s) => z(s)).join(" · ") + " · " + z(m.ringFlaeche(r)) + " m²");
  const schief = f.rechteckAus(a, c, 30);
  pruefe("… auf einer um 30° gedrehten Karte: immer noch ein Rechteck durch beide Tipps, aber anders ausgerichtet", f.istRechteck(schief) && rechteWinkel(schief) && gleich(schief[0], a) && gleich(schief[2], c) && Math.abs(seiten(schief)[0] - seiten(r)[0]) > 0.5, seiten(schief).map((s) => z(s)).join(" · "));
  // Auf einer um 30° im Uhrzeigersinn gedrehten Karte zeigt „rechts“ 30° nach Süden.
  const ersteSeite = grad(f.richtung(schief[0], schief[1]));
  pruefe("… seine erste Seite liegt waagerecht auf dem Bildschirm (30° von Osten nach Süden)", etwa(Math.abs(ersteSeite), 30, 0.01) || etwa(Math.abs(ersteSeite), 150, 0.01), z(ersteSeite, 2) + "°");
  const rueckwaerts = f.rechteckAus(c, a);
  pruefe("… von rechts oben nach links unten gezogen entsteht dasselbe Rechteck", f.istRechteck(rueckwaerts) && etwa(m.ringFlaeche(rueckwaerts), m.ringFlaeche(r), 0.001) && gleich(rueckwaerts[0], c) && gleich(rueckwaerts[2], a), z(m.ringFlaeche(rueckwaerts)) + " m²");
  // Liegen beide Tipps auf gleicher Höhe (oder aufeinander), hat das Rechteck
  // keine Fläche. Der Editor lässt einen solchen zweiten Tipp deshalb gar
  // nicht erst zu; rechnen lässt es sich trotzdem – ohne Fehlwerte.
  const flach = f.rechteckAus(a, [c[0], a[1]]);
  const aufeinander = f.rechteckAus(a, a);
  pruefe("… liegen beide Tipps auf gleicher Höhe oder aufeinander: ein Rechteck ohne Fläche, aber ohne Fehlwerte", [flach, aufeinander].every((q) => q.length === 5 && q.flat().every(Number.isFinite) && m.ringFlaeche(q) < 0.01), z(m.ringFlaeche(flach)) + " / " + z(m.ringFlaeche(aufeinander)) + " m²");
}
pruefe("Kein Rechteck: Dreieck, schiefes Viereck, Raute, Fünfeck, Unsinn", !f.istRechteck(ring([0, 0], [5, 0], [0, 5])) && !f.istRechteck(ring([0, 0], [8, 0], [9, 6], [0, 6])) && !f.istRechteck(ring([0, 0], [4, 3], [0, 6], [-4, 3])) && !f.istRechteck(haus) && !f.istRechteck(null) && !f.istRechteck([]));
pruefe("Ein gedrehtes Rechteck ist ein Rechteck – ein um 5 cm verzogenes nicht", f.istRechteck(f.drehe(ring([0, 0], [8, 0], [8, 6], [0, 6]), punkt(4, 3), 0.7)) && !f.istRechteck(ring([0, 0], [8, 0], [8.05, 6], [0, 6])));

// -------------------------------------------------------------------------
// Rechteck: eine Ecke ziehen
// -------------------------------------------------------------------------
{
  // Ein um 25° gedrehtes Rechteck 8 m × 6 m.
  const start = f.drehe(ring([0, 0], [8, 0], [8, 6], [0, 6]), punkt(0, 0), (25 * Math.PI) / 180);
  // Ecke 2 (gegenüber von Ecke 0) wird 2 m entlang der langen und 1 m entlang der kurzen Seite hinausgezogen.
  const lang = f.drehe([punkt(1, 0)], punkt(0, 0), (25 * Math.PI) / 180)[0];
  const [lx, ly] = meter(lang); // Einheitsrichtung der langen Seite in Metern
  const ziel = punkt(10 * lx - 7 * ly, 10 * ly + 7 * lx);
  const neu = f.zieheRechteckEcke(start, 2, ziel);
  pruefe("Ecke ziehen: Es bleibt ein Rechteck – jetzt 10 m × 7 m = 70 m²", f.istRechteck(neu) && rechteWinkel(neu) && etwa(seiten(neu)[0], 10) && etwa(seiten(neu)[1], 7) && etwa(m.ringFlaeche(neu), 70, 0.01), seiten(neu).map((s) => z(s)).join(" · ") + " · " + z(m.ringFlaeche(neu)) + " m²");
  pruefe("… die gegenüberliegende Ecke bleibt aufs Haar stehen, die gezogene liegt am Ziel", gleich(neu[0], start[0]) && m.abstandMeter(neu[2], ziel) < 0.001, z(m.abstandMeter(neu[2], ziel), 6) + " m");
  pruefe("… die Richtung der Seiten bleibt (25°)", etwa(grad(f.richtung(neu[0], neu[1])) - grad(f.richtung(start[0], start[1])), 0, 0.001));
  pruefe("… der Ring ist geschlossen, das Ausgangs-Rechteck unverändert", gleich(neu[0], neu[4]) && etwa(m.ringFlaeche(start), 48, 0.01));
  // Jede der vier Ecken lässt sich ziehen; die jeweils gegenüberliegende bleibt.
  const alle = [0, 1, 2, 3].map((nr) => {
    const hinaus = f.drehe([start[nr]], m.ringMitte(start), 0)[0]; // die Ecke selbst …
    const mitte = m.ringMitte(start);
    const zielNr = [mitte[0] + 1.5 * (hinaus[0] - mitte[0]), mitte[1] + 1.5 * (hinaus[1] - mitte[1])]; // … um die Hälfte weiter nach außen
    const r = f.zieheRechteckEcke(start, nr, zielNr);
    return f.istRechteck(r) && gleich(r[(nr + 2) % 4], start[(nr + 2) % 4]) && m.abstandMeter(r[nr], zielNr) < 0.001 && etwa(m.ringFlaeche(r), 48 * 1.25 * 1.25, 0.01);
  });
  pruefe("… das gilt für jede der vier Ecken (je 12,5 × … = 75 m²)", alle.every(Boolean), alle.join(" "));
  // Schräg gezogen (nicht entlang der Seiten): Die Ecke folgt dem Finger genau.
  const irgendwo = punkt(3, 11);
  const schraeg = f.zieheRechteckEcke(start, 2, irgendwo);
  pruefe("… auch schräg gezogen folgt die Ecke genau dem Finger", f.istRechteck(schraeg) && m.abstandMeter(schraeg[2], irgendwo) < 0.001 && gleich(schraeg[0], start[0]));
  // Über die feste Ecke hinweg: klappt um, bleibt ein Rechteck.
  const drueben = f.zieheRechteckEcke(start, 2, punkt(-5, -4));
  pruefe("… über die feste Ecke hinweg gezogen klappt es um und bleibt ein Rechteck", f.istRechteck(drueben) && m.ringFlaeche(drueben) > 1 && m.abstandMeter(drueben[2], punkt(-5, -4)) < 0.001);
  // Ganz zusammengeschoben: Es bleibt eine schmale Fläche (10 cm), kein Strich.
  const platt = f.zieheRechteckEcke(start, 2, start[1]);
  pruefe("… ganz zusammenschieben geht nicht: Es bleiben 10 cm Breite", Math.min(...seiten(platt)) > 0.099 && Math.min(...seiten(platt)) < 0.101 && m.ringFlaeche(platt) > 0.5, seiten(platt).map((s) => z(s)).join(" · "));
  const aufDieFeste = f.zieheRechteckEcke(start, 2, start[0]);
  pruefe("… auch nicht auf die feste Ecke selbst (10 cm × 10 cm)", seiten(aufDieFeste).every((s) => etwa(s, 0.1, 0.001)), seiten(aufDieFeste).map((s) => z(s)).join(" · "));
}

// -------------------------------------------------------------------------
// Die Breite einer Hecke am Griff ziehen
// -------------------------------------------------------------------------
{
  const breiter = f.zieheHeckenBreite;
  // „quer“ in Metern; bei 8 Bildpunkten je Meter (ein Garten am Handy) sind
  // 10 Bildpunkte 1,25 m.
  const px = (n, jeM) => n / jeM;
  pruefe("Heckenbreite: nicht gezogen (oder weniger als ein halber Schritt) bleibt sie genau, wie sie war – auch 1,37 m", breiter(0.8, 0, 8) === 0.8 && breiter(1.37, 0, 8) === 1.37 && breiter(1.37, px(0.9, 8), 8) === 1.37 && breiter(1.37, -px(0.9, 8), 8) === 1.37);
  pruefe("… von der Hecke weg gezogen wird sie breiter, zu ihr hin schmaler: am Handy (8 Bildpunkte je Meter) je 2 Bildpunkte um 0,1 m", breiter(0.8, px(2, 8), 8) === 0.9 && breiter(0.8, px(10, 8), 8) === 1.3 && breiter(1.5, -px(10, 8), 8) === 1 && breiter(0.8, px(34, 8), 8) === 2.5, [2, 10, 34].map((n) => breiter(0.8, px(n, 8), 8)).join(" / "));
  pruefe("… weit hineingezoomt (60 Bildpunkte je Meter) folgt der Rand genau dem Finger: 0,25 m gezogen, 0,5 m breiter (beide Seiten)", breiter(1, 0.25, 60) === 1.5 && breiter(1, 0.25, 40) === 1.5 && breiter(1, 0.25, 20) < 1.5, `${breiter(1, 0.25, 60)} / ${breiter(1, 0.25, 40)} / ${breiter(1, 0.25, 20)}`);
  // Alle Breiten, die sich ergeben, wenn man von ganz innen bis weit nach
  // außen zieht: jeder Schritt von 0,1 m, von 0,3 bis 6 – glatte Zahlen.
  const alle = [];
  for (let n = -60; n <= 240; n += 0.5) { const b = breiter(0.8, px(n, 8), 8); if (alle[alle.length - 1] !== b) alle.push(b); }
  const soll = Array.from({ length: 58 }, (_, i) => (i + 3) / 10);
  pruefe("… in Schritten von 0,1 m, von 0,3 m bis 6 m: Kein Schritt fehlt, keiner liegt daneben, lauter glatte Zahlen", JSON.stringify(alle) === JSON.stringify(soll) && f.HECKE_BREITE_MIN_M === 0.3 && f.HECKE_BREITE_MAX_M === 6, `${alle[0]} … ${alle[alle.length - 1]} (${alle.length} Breiten)`);
  pruefe("… eine breiter erkannte Hecke (8 m) bleibt, wie sie ist, bis man sie schmaler zieht – dann höchstens 6 m; eine schmalere (0,2 m) ebenso", breiter(8, 0, 8) === 8 && breiter(8, 1, 8) === 8 && breiter(8, -px(2, 8), 8) === 6 && breiter(0.2, -1, 8) === 0.2 && breiter(0.2, px(2, 8), 8) === 0.3, `${breiter(8, 1, 8)} / ${breiter(8, -px(2, 8), 8)} / ${breiter(0.2, px(2, 8), 8)}`);
}

// -------------------------------------------------------------------------
// Entwirren
// -------------------------------------------------------------------------
{
  // Ein Rechteck 10 m × 4 m, die Ecken im „Z“ angetippt: oben links, oben rechts, unten links, unten rechts.
  const z4 = [punkt(0, 4), punkt(10, 4), punkt(0, 0), punkt(10, 0)];
  const klar = f.entwirre(z4);
  const alsRing = (ecken) => [...ecken, ecken[0]];
  pruefe("Entwirren: Ein im „Z“ angetipptes Rechteck wird ein Rechteck (40 m² statt zweier Dreiecke)", klar !== z4 && etwa(m.ringFlaeche(alsRing(klar)), 40, 0.001) && m.teilstuecke(alsRing(klar)).length === 1, z(m.ringFlaeche(alsRing(klar))) + " m²");
  pruefe("… mit denselben vier Ecken; die erste bleibt die erste", klar.length === 4 && gleich(klar[0], z4[0]) && z4.every((p) => klar.some((q) => gleich(p, q))));
  pruefe("… die übergebene Liste bleibt, wie sie war", gleich(z4[2], punkt(0, 0)) && gleich(z4[1], punkt(10, 4)));
  const sauber = [punkt(0, 0), punkt(10, 0), punkt(10, 4), punkt(0, 4)];
  pruefe("Kreuzt sich nichts, kommt genau die übergebene Liste zurück", f.entwirre(sauber) === sauber && f.entwirre(haus.slice(0, -1)).length === 6);
  const dreieck = [punkt(0, 0), punkt(5, 0), punkt(0, 5)];
  pruefe("… ebenso bei einem Dreieck und bei zwei Punkten", f.entwirre(dreieck) === dreieck && f.entwirre(dreieck.slice(0, 2)).length === 2);
  // Ein Fünfzackstern (jede zweite Ecke eines Fünfecks): fünf Kreuzungen.
  const stern = [0, 2, 4, 1, 3].map((k) => punkt(10 * Math.cos((2 * Math.PI * k) / 5), 10 * Math.sin((2 * Math.PI * k) / 5)));
  const fuenfeck = f.entwirre(stern);
  const sollFuenfeck = (5 / 2) * 100 * Math.sin((2 * Math.PI) / 5);
  pruefe("Ein Fünfzackstern wird zum Fünfeck (keine Kreuzung mehr)", m.teilstuecke(alsRing(fuenfeck)).length === 1 && etwa(m.ringFlaeche(alsRing(fuenfeck)), sollFuenfeck, 0.01), z(m.ringFlaeche(alsRing(fuenfeck))) + " m², soll " + z(sollFuenfeck));
  // Viele Ecken kreuz und quer (fester Zufall): Am Ende kreuzt sich keine Kante mehr.
  let saat = 7;
  const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  const kreuzt = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const v = (x, y) => (x > 0 && y < 0) || (x < 0 && y > 0); return v(s(a, b, c), s(a, b, d)) && v(s(c, d, a), s(c, d, b)); };
  const kreuzungen = (ecken) => { const p = ecken.map(meter); let anzahl = 0; for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) { if (i === 0 && j === p.length - 1) continue; if (kreuzt(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length])) anzahl++; } return anzahl; };
  let alleGut = true, vorherSumme = 0;
  for (let lauf = 0; lauf < 200; lauf++) {
    const anzahl = 4 + Math.floor(zufall() * 9); // 4 bis 12 Ecken
    const wild = Array.from({ length: anzahl }, () => punkt(zufall() * 30, zufall() * 30));
    vorherSumme += kreuzungen(wild);
    const ergebnis = f.entwirre(wild);
    if (kreuzungen(ergebnis) !== 0 || ergebnis.length !== anzahl || !gleich(ergebnis[0], wild[0]) || !wild.every((p) => ergebnis.some((q) => gleich(p, q)))) alleGut = false;
  }
  pruefe("200 wild angetippte Flächen (4 bis 12 Ecken): danach kreuzt sich nirgends mehr etwas, alle Ecken sind noch da", alleGut && vorherSumme > 200, vorherSumme + " Kreuzungen vorher");
  // Doppelt angetippte Ecke (Doppeltipp): bringt nichts durcheinander.
  const doppelt = [punkt(0, 4), punkt(10, 4), punkt(10, 4), punkt(0, 0), punkt(10, 0)];
  pruefe("Eine doppelt angetippte Ecke stört nicht", kreuzungen(f.entwirre(doppelt)) === 0 && f.entwirre(doppelt).length === 5);
  // Alle Ecken auf einer Linie (auch durcheinander angetippt): Entwirren hält
  // an, alle Ecken bleiben – eine Fläche wird es trotzdem nicht (der Editor
  // meldet das, siehe „Fläche fertig“).
  const aufEinerLinie = [punkt(0, 0), punkt(10, 0), punkt(5, 0), punkt(2, 0)];
  const geordnet = f.entwirre(aufEinerLinie);
  pruefe("Ecken auf einer Linie: Entwirren hält an, alle Ecken bleiben, die Fläche bleibt null", geordnet.length === 4 && aufEinerLinie.every((p) => geordnet.some((q) => gleich(p, q))) && m.ringFlaeche(alsRing(geordnet)) < 0.01, z(m.ringFlaeche(alsRing(geordnet))) + " m²");
}

// -------------------------------------------------------------------------
// Linien (Zaun, Hecke)
// -------------------------------------------------------------------------
{
  const zaun = [punkt(0, 0), punkt(10, 0), punkt(10, 6), punkt(4, 6)];
  pruefe("Linie: 10 m + 6 m + 6 m sind 22 m", etwa(m.linienLaenge(zaun), 22), z(m.linienLaenge(zaun)));
  pruefe("… ihre Mitte liegt nach 11 m: 1 m hinter der ersten Ecke", m.abstandMeter(m.linienMitte(zaun), punkt(10, 1)) < 0.001, meter(m.linienMitte(zaun)).map((w) => z(w)).join(" / "));
  pruefe("… eine Linie aus zwei Punkten: die Mitte dazwischen", m.abstandMeter(m.linienMitte([punkt(0, 0), punkt(8, 0)]), punkt(4, 0)) < 0.001);
  pruefe("… ein einzelner Punkt oder lauter gleiche Punkte: Länge 0, Mitte dort", m.linienLaenge([punkt(2, 2)]) === 0 && gleich(m.linienMitte([punkt(2, 2), punkt(2, 2)]), punkt(2, 2)) && m.linienLaenge([]) === 0);
  pruefe("… eine Linie hat keine Fläche", m.objektFlaeche({ id: "z", typ: "zaun", art: "linie", coords: zaun }) === 0);
}

// -------------------------------------------------------------------------
// Weit weg von NRW: nichts stürzt ab
// -------------------------------------------------------------------------
{
  const orte = [[-89, 0], [0, 0], [179.9, 80], [8.3, 89.99], [-120, -45]];
  let gut = true;
  for (const ort of orte) {
    try {
      const r = [ort, [ort[0] + 0.001, ort[1]], [ort[0] + 0.001, ort[1] + 0.001 > 90 ? 90 : ort[1] + 0.001], [ort[0], ort[1] + 0.001 > 90 ? 90 : ort[1] + 0.001], ort];
      const werte = [...f.drehe(r, ort, 1).flat(), ...f.rechteckAus(r[0], r[2], 12).flat(), ...f.zieheRechteckEcke(r, 1, r[2]).flat(), ...f.entwirre(r.slice(0, 4)).flat(), f.richtung(ort, r[1]), m.linienLaenge(r), ...m.linienMitte(r)];
      f.istRechteck(r);
      if (!werte.every(Number.isFinite)) gut = false;
    } catch (fehler) { gut = false; console.log(fehler); }
  }
  pruefe("Auch weit weg von NRW (Äquator, Pol, Datumsgrenze) kommt überall eine Zahl heraus", gut);
}

// -------------------------------------------------------------------------
// Eine Fläche mit einem Tipp neben ihre erste Ecke schließen
// -------------------------------------------------------------------------
// Gerechnet wird in Bildpunkten, wie auf dem Bildschirm beim Öffnen des
// Probegartens: am iPhone 13 7,95 Bildpunkte je Meter, am iPhone SE 5,5, am
// Pixel 5 8,28, am Rechner 14,1 (Norden oben). Was der Editor mit einem Tipp
// macht: ersteEckeTipp sagt „schliessen“, „ecke“, „vorige“ (ein Tipp auf
// die zuletzt gesetzte Ecke – er zählt nicht) oder „unklar“; eine „ecke“
// höchstens 6 Bildpunkte neben der ersten Ecke wird – wie „unklar“ – nur ein
// Hinweis (siehe editor.js). Mit der Maus schließt ein Klick auf den ganzen
// sichtbaren Punkt (7 Bildpunkte, SICHER), mit dem Finger einer bis 4.
{
  const MASSSTAB = { i13: 7.95, se: 5.5, p5: 8.28, desk: 14.1 };
  const HOECHSTENS = { i13: 12, se: 12, p5: 12, desk: 9 };
  const SICHER = { i13: 4, se: 4, p5: 4, desk: 7 };
  const bildVon = (ecken, s) => ecken.map(([x, y]) => [x * s, -y * s]);
  // Der Tipp: „neben“ Bildpunkte neben der ersten Ecke (x nach rechts, y nach
  // unten) – oder „vor“ Bildpunkte vor einer gemeinten Ecke „ziel“ (Meter),
  // in Richtung erste Ecke.
  const tippe = (ecken, geraet, tipp) => {
    const s = MASSSTAB[geraet];
    const bild = bildVon(ecken, s);
    const a = bild[0];
    let t;
    if (tipp.neben) t = [a[0] + tipp.neben[0], a[1] + tipp.neben[1]];
    else if (tipp.aufLetzte) {
      // „aufLetzte“: so viele Bildpunkte neben der zuletzt gesetzten Ecke
      const e = bild[bild.length - 1];
      t = [e[0] + tipp.aufLetzte[0], e[1] + tipp.aufLetzte[1]];
    } else {
      const z = [tipp.ziel[0] * s, -tipp.ziel[1] * s];
      const d = Math.hypot(z[0] - a[0], z[1] - a[1]);
      t = [a[0] + ((z[0] - a[0]) * (d - tipp.vor)) / d, a[1] + ((z[1] - a[1]) * (d - tipp.vor)) / d];
      if (tipp.plus) t = [t[0] + tipp.plus[0], t[1] + tipp.plus[1]];
    }
    const abstand = Math.hypot(t[0] - a[0], t[1] - a[1]);
    const antwort = f.ersteEckeTipp(bild, bild, t, HOECHSTENS[geraet], SICHER[geraet]);
    const was =
      antwort === "schliessen" ? "schließt" : antwort === "vorige" ? "zählt nicht" : antwort === "unklar" || abstand <= 6 ? "Hinweis" : "Ecke";
    return { was, abstand: z(abstand, 1) };
  };
  const zeige = (e) => `${e.was} (${e.abstand} px neben der ersten Ecke)`;
  // Prüft eine Liste [Name, Ecken, Gerät, Tipp] gegen „soll“: "schließt",
  // "Ecke", "Hinweis", "zählt nicht" oder "nicht" (alles außer einem
  // Schluss).
  const passt = (e, soll) => (soll === "nicht" ? e.was !== "schließt" : e.was === soll);
  const pruefeListe = (name, liste, soll) => {
    const falsch = liste.map(([n, ecken, geraet, tipp]) => [n, tippe(ecken, geraet, tipp)]).filter(([, e]) => !passt(e, soll));
    pruefe(name, falsch.length === 0, falsch.map(([n, e]) => `${n}: ${zeige(e)}`).join(" | "));
  };
  const L_WEG = [[4, 10], [7, 10], [7, 28], [5.75, 28], [5.75, 11.25]];
  const U_WEG = [[10, 16], [10, 10], [18, 10], [18, 16], [16.75, 16], [16.75, 11.25], [11.25, 11.25]];
  const B1 = [[14.8, 20], [14.8, 22], [4, 22], [4, 14], [16, 14]];
  const EDGE = Math.sqrt(3);

  // Fertige Flächen: Ein Tipp knapp neben die erste Ecke schließt sie.
  pruefeListe("Erste Ecke: Ist eine Fläche fertig, schließt ein Tipp knapp daneben (bis 12 px) – Dreieck, L-Terrasse, Haus mit Versatz (gleich, wo begonnen), kleines Beet (auch am iPhone SE), schmaler Weg, kleines Eckbeet, runder Rasen", [
    ["Dreieck (iPhone 13), 10 px", [[22, 20], [32, 20], [27, 26]], "i13", { neben: [8, 6] }],
    ["L-Terrasse mit Absatz in der Mitte, 10 px", [[4, 14], [16, 14], [16, 20], [14.5, 20], [14.5, 22], [4, 22]], "i13", { neben: [0, 10] }],
    ["Haus mit Versatz, 10 px", [[22, 14], [32, 14], [32, 15], [37, 15], [37, 24], [22, 24]], "i13", { neben: [0, 10] }],
    ["Haus, an der 1-m-Seite des Versatzes begonnen, 10 px", [[32, 14], [32, 15], [37, 15], [37, 24], [22, 24], [22, 14]], "i13", { neben: [0, 10] }],
    ["L-Terrasse, am Absatz außen begonnen, 10 px", [[16, 20], [14.5, 20], [14.5, 22], [4, 22], [4, 14], [16, 14]], "i13", { neben: [10, 0] }],
    ["Beet 3 m × 2 m, 8 px (und kurze Seite zuerst)", [[5, 4], [8, 4], [8, 6], [5, 6]], "i13", { neben: [0, 8] }],
    ["Beet 3 m × 2 m am iPhone SE, 10 px", [[5, 4], [8, 4], [8, 6], [5, 6]], "se", { neben: [-6, 8] }],
    ["schmaler Weg mit allen 4 Ecken, 5,7 px", [[3, 1], [30, 1], [30, 2], [3, 2]], "i13", { neben: [-4, 4] }],
    ["Eckbeet 3 m × 3 m (Dreieck), 11 px", [[5, 10], [8, 10], [5, 13]], "i13", { neben: [-8, 8] }],
    ["Eckbeet 3 m × 3 m am iPhone SE, auf dem Punkt (7 px)", [[5, 10], [8, 10], [5, 13]], "se", { neben: [-5, 5] }],
    ["gleichseitiges Dreieck 4 m, 10 px", [[10, 10], [14, 10], [12, 10 + 2 * EDGE]], "i13", { neben: [8, 6] }],
    ["spitzes Dreieck (30°) an der Spitze begonnen, 10 px", [[10, 10], [10 + 3 * EDGE, 10], [10 + 3 * EDGE, 13]], "i13", { neben: [-6, 8] }],
    ["runder Rasen aus 16 Ecken, 10 px", Array.from({ length: 16 }, (_, i) => [20 + 4 * Math.cos((i * Math.PI) / 8), 15 + 4 * Math.sin((i * Math.PI) / 8)]), "i13", { neben: [10, 0] }],
  ], "schließt");
  pruefeListe("… ein Eckbeet (3 m × 3 m), am rechten Winkel begonnen, schließt ein Tipp 7 bis 12 px neben der ersten Ecke – innen, auf den Schenkeln und darüber hinaus",
    [[-7, 0], [0, 7], [-6, 6], [-8, 8], [0, 12], [-12, 0], [6, 5], [5.5, -5.5]].map((neben) => [`${neben}`, [[5, 10], [8, 10], [5, 13]], "i13", { neben }]), "schließt");
  // Prüfung 7: Ein Eckbeet oder Trapez, an einer spitzen Ecke begonnen – ein
  // Tipp daneben, wo keine Ecke sinnvoll wäre (er kehrte um, kreuzte eine
  // Seite oder machte die erste Ecke zur Geraden), schließt.
  pruefeListe("… ebenso an einer spitzen Ecke begonnen: Eckbeet (iPhone SE, iPhone 13) und Hochbeet-Trapez – ein Tipp 9 bis 11 px daneben schließt, wo keine Ecke sinnvoll wäre", [
    ["Eckbeet 3 m SE (+7,+7)", [[29, 5], [26, 5], [26, 8]], "se", { neben: [7, 7] }],
    ["Eckbeet 3 m SE (0,+9)", [[29, 5], [26, 5], [26, 8]], "se", { neben: [0, 9] }],
    ["Eckbeet 3 m SE (+10,0)", [[29, 5], [26, 5], [26, 8]], "se", { neben: [10, 0] }],
    ["Eckbeet 3 m SE, andere 45°-Ecke (−7,−7)", [[26, 8], [26, 5], [29, 5]], "se", { neben: [-7, -7] }],
    ["Eckbeet 2 m i13 (+9,0)", [[28, 5], [26, 5], [26, 7]], "i13", { neben: [9, 0] }],
    ["Eckbeet 2,5 m i13 (+8,+8)", [[28.5, 5], [26, 5], [26, 7.5]], "i13", { neben: [8, 8] }],
    ["Hochbeet-Trapez i13 (−8,+6)", [[12, 8], [18, 8], [16.5, 9.5], [13.5, 9.5]], "i13", { neben: [-8, 6] }],
    ["Hochbeet-Trapez i13 (−6,+8)", [[12, 8], [18, 8], [16.5, 9.5], [13.5, 9.5]], "i13", { neben: [-6, 8] }],
  ], "schließt");
  // Prüfung 7: Fertige Flächen mit einem sanften Knick an der ersten oder
  // letzten Ecke und runde Formen schließen – genau auf den Punkt und
  // daneben.
  const TEICH = [[19.39, 17.55], [20.93, 18.29], [22.34, 16.76], [22.96, 14.93], [22.42, 13.3], [20.94, 12.1], [19.01, 11.97], [17.36, 13.15], [17.05, 14.71], [17.44, 16.94]];
  const TEICH_SE = [[22.85, 14.02], [22.96, 16.17], [21.31, 17.82], [18.93, 17.61], [17.27, 15.81], [17.15, 13.51], [18.96, 12.26], [20.89, 12.74]];
  const KNICK_ZULETZT = [[5, 13.36], [5, 5], [25, 5], [25, 17], [15, 17]];
  const BUCHT = [[17, 9.5], [17, 12], [12, 12], [12, 9.5], [14.5, 9.0]];
  const KNICK_BEET = [[12, 11], [12, 8], [18, 8], [18, 11], [15, 11.8]];
  const ZWISCHENPUNKT = [[5, 17.5], [5, 5.5], [25, 5.5], [25, 17.5], [15, 17.5]];
  pruefeListe("… fertige Flächen mit sanftem Knick an der ersten oder letzten Ecke (Rasen, Beet mit Bucht, Rechteck mit Zwischenpunkt) und ungleich getippte Teiche schließen – genau auf dem Punkt und 4 bis 11 px daneben, mit Finger und Maus", [
    ...[0, 4, 8, 11].map((dx) => [`Rasen, Knick zuletzt, ${dx} px`, KNICK_ZULETZT, "i13", { neben: [-dx, 0] }]),
    ["Rasen, am Knick begonnen, 9 px", [[15, 17], [5, 13.36], [5, 5], [25, 5], [25, 17]], "i13", { neben: [0, -9] }],
    ...[0, 4, 8].map((dx) => [`Rasen, Knick zuletzt, Maus ${dx} px`, KNICK_ZULETZT, "desk", { neben: [-dx, 0] }]),
    ["Rechteck mit Zwischenpunkt zuletzt, genau", ZWISCHENPUNKT, "i13", { neben: [0, 0] }],
    ["Rechteck mit Zwischenpunkt zuletzt, 8 px", ZWISCHENPUNKT, "i13", { neben: [-8, 0] }],
    ["Teich 10 Ecken, genau", TEICH, "i13", { neben: [0, 0] }],
    ["Teich 10 Ecken, 8 px", TEICH, "i13", { neben: [-4, 7] }],
    ["Teich 10 Ecken, 8 px (andere Richtung)", TEICH, "i13", { neben: [-4, -7] }],
    ["Beet mit Bucht, genau", BUCHT, "i13", { neben: [0, 0] }],
    ["Beet mit Bucht, 9 px", BUCHT, "i13", { neben: [6, -7] }],
    ["Beet mit Bucht, Maus genau", BUCHT, "desk", { neben: [0, 0] }],
    ["Beet mit Bucht, an der Bucht begonnen, Maus genau", [[14.5, 9.0], [17, 9.5], [17, 12], [12, 12], [12, 9.5]], "desk", { neben: [0, 0] }],
    ["Teich 8 Ecken am iPhone SE, genau", TEICH_SE, "se", { neben: [0, 0] }],
    ["Teich 8 Ecken, Maus genau", TEICH_SE, "desk", { neben: [0, 0] }],
    ["Rasen 12 Ecken am Pixel 5, 4 px", [[17.02, 18.21], [15.1, 16.22], [15.24, 13.5], [16.68, 11.6], [18.8, 10.21], [21.06, 10.14], [23.24, 11.51], [24.65, 13.52], [24.6, 15.98], [23.37, 18.36], [21.51, 19.54], [18.97, 20.23]], "p5", { neben: [4, 0] }],
    ["Teich 9 Ecken, Maus genau", [[20.71, 17.58], [18.98, 17.21], [17.59, 15.89], [17.67, 14.27], [18.74, 12.91], [20.47, 12.46], [21.92, 13.32], [22.51, 14.95], [21.7, 16.34]], "desk", { neben: [0, 0] }],
    ["Beet 6 m × 3 m, Knick zuletzt, genau", KNICK_BEET, "i13", { neben: [0, 0] }],
    ["Beet 6 m × 3 m, Knick zuletzt, 8 px", KNICK_BEET, "i13", { neben: [0, 8] }],
    ["Beet 6 m × 3 m, Knick zuletzt, Maus genau", KNICK_BEET, "desk", { neben: [0, 0] }],
    ["Beet 6 m × 3 m, Knick zuletzt, Maus 6 px", KNICK_BEET, "desk", { neben: [0, 6] }],
    ["Rasen 20 m × 10 m, am Knick begonnen, genau", [[20, 16], [30, 15], [30, 5], [10, 5], [10, 15]], "i13", { neben: [0, 0] }],
  ], "schließt");
  // Am Knick selbst begonnen (die erste Seite läuft schräg): Ein Tipp 8 px
  // nach innen ist kein Absatz, sondern ein ungenauer Schluss-Tipp. Liegt der
  // Knick an der letzten Ecke, gibt ein Tipp dorthin, wo sonst die Ecke einer
  // Stufe läge, nur einen Hinweis – keine Phantom-Ecke.
  const AM_KNICK = [[20, 16], [30, 15], [30, 5], [10, 5], [10, 15]];
  const KNICK_LETZTE = [[30, 15], [30, 5], [10, 5], [10, 15], [20, 16]];
  const rund8 = (grad) => [8 * Math.cos((grad * Math.PI) / 180), 8 * Math.sin((grad * Math.PI) / 180)];
  pruefeListe("… ein Rasen, an seinem leichten Knick begonnen: ein Tipp 8 px nach innen (fünf Richtungen) schließt ihn",
    [45, 67.5, 90, 112.5, 135].map((grad) => [`${grad}°`, AM_KNICK, "i13", { neben: rund8(grad) }]), "schließt");
  // Prüfung 8: Liegt der leichte Knick an der letzten Ecke, ist die Form
  // trotzdem fertig – auch ein Tipp dorthin, wo sonst die Ecke einer Stufe
  // läge, schließt (eine Stufe quer zur ersten Seite, so klein gegen die
  // ganze Fläche, gibt es nicht).
  pruefeListe("… liegt der leichte Knick an der letzten Ecke, schließt auch ein Tipp dorthin, wo sonst die Ecke einer Stufe läge",
    [247.5, 292.5].map((grad) => [`${grad}°`, KNICK_LETZTE, "i13", { neben: rund8(grad) }]), "schließt");
  pruefeListe("… Parallelogramm und Trapez, an der stumpfen Ecke begonnen: ein Tipp 8 bis 10 px schräg neben die erste Ecke, nah an der Schluss-Seite, schließt", [
    ["Parallelogramm, iPhone 13", [[4, 0], [0, 0], [2, 2], [6, 2]], "i13", { neben: [9.2, -3.8] }],
    ["Trapez, iPhone 13", [[4.5, 1.5], [1.5, 1.5], [0, 0], [6, 0]], "i13", { neben: [9.2, 3.8] }],
    ["Parallelogramm, iPhone SE", [[4, 0], [6, 2], [2, 2], [0, 0]], "se", { neben: [-7.4, 3.1] }],
  ], "schließt");
  // Ein Tipp auf den Punkt selbst (bis 4 px) schließt jede dieser Flächen.
  {
    const formen = [KNICK_ZULETZT, BUCHT, KNICK_BEET, ZWISCHENPUNKT, TEICH, TEICH_SE, B1, L_WEG.concat([[4, 11.25]]), [[3, 12], [15, 12], [17.57, 13.2], [3, 13.2]]];
    const falsch = [];
    for (const ecken of formen) for (const geraet of ["i13", "se", "desk"]) for (let i = 0; i < 8; i++) for (const r of [0, 2, 4]) {
      const w = (i * Math.PI) / 4;
      const e = tippe(ecken, geraet, { neben: [r * Math.cos(w), r * Math.sin(w)] });
      if (e.was !== "schließt") falsch.push(`${JSON.stringify(ecken[0])} ${geraet} ${r} px: ${e.was}`);
    }
    pruefe("… ein Tipp auf den Punkt selbst (bis 4 px) schließt eine fertige Fläche immer – auch bei sanftem Knick, Teich, L-Terrasse, L-Weg und Weg mit schrägem Ende", falsch.length === 0, falsch.slice(0, 6).join(" | "));
  }

  // Noch fehlt eine Ecke nah an der ersten: Der Tipp auf sie wird eine Ecke
  // (oder ein Hinweis) – nie ein Schluss.
  const offene = [];
  for (const vor of [0, 1, 2, 3]) {
    offene.push([`schmaler L-Weg, ${vor} px vor der letzten Ecke`, L_WEG, "i13", { ziel: [4, 11.25], vor }]);
    offene.push([`schmaler U-Weg, ${vor} px vor der letzten Ecke`, U_WEG, "i13", { ziel: [11.25, 16], vor }]);
    offene.push([`schmaler L-Weg am Pixel 5, ${vor} px vor`, L_WEG, "p5", { ziel: [4, 11.25], vor }]);
    offene.push([`L-Weg 1,5 m breit, ${vor} px vor`, [[4, 10], [7.5, 10], [7.5, 28], [6, 28], [6, 11.5]], "i13", { ziel: [4, 11.5], vor }]);
  }
  for (const vor of [0, 1, 2]) offene.push([`schmaler L-Weg am iPhone SE, ${vor} px vor`, L_WEG, "se", { ziel: [4, 11.25], vor }]);
  for (const arm of [2.5, 3.5]) offene.push([`L-Weg mit ${arm}-m-Arm, 2 px vor`, [[4, 10], [4 + arm, 10], [4 + arm, 28], [4 + arm - 1.25, 28], [4 + arm - 1.25, 11.25]], "i13", { ziel: [4, 11.25], vor: 2 }]);
  offene.push(["Weg 1 m, die vierte Ecke", [[3, 1], [30, 1], [30, 2]], "i13", { ziel: [3, 2], vor: 0 }]);
  offene.push(["Beet 3 m × 2 m am iPhone SE, die vierte Ecke (2 px vor ihr)", [[5, 4], [8, 4], [8, 6]], "se", { ziel: [5, 6], vor: 2 }]);
  for (const geraet of ["i13", "p5", "se"]) for (const vor of [0, 1.5]) offene.push([`L-Terrasse am Absatz begonnen (${geraet}), ${vor} px vor der letzten Ecke`, B1, geraet, { ziel: [16, 20], vor }]);
  offene.push(["L-Terrasse (1,5-m-Absatz) am Absatz begonnen, iPhone SE", [[14.5, 20], [14.5, 22], [4, 22], [4, 14], [16, 14]], "se", { ziel: [16, 20], vor: 0 }]);
  offene.push(["L-Terrasse am Absatz begonnen, kurze Seite zuerst, iPhone SE", [[14.8, 20], [16, 20], [16, 14], [4, 14], [4, 22]], "se", { ziel: [14.8, 22], vor: 0 }]);
  offene.push(["L-Terrasse an der Nachbarecke des Absatzes begonnen, iPhone SE", [[14.8, 22], [4, 22], [4, 14], [16, 14], [16, 20]], "se", { ziel: [14.8, 20], vor: 0 }]);
  offene.push(["Haus am Versatz begonnen (die 1-m-Seite fehlt noch)", [[32, 15], [37, 15], [37, 24], [22, 24], [22, 14]], "i13", { ziel: [32, 14], vor: 0 }]);
  offene.push(["Haus am Versatz begonnen, andersherum", [[32, 14], [22, 14], [22, 24], [37, 24], [37, 15]], "i13", { ziel: [32, 15], vor: 0 }]);
  offene.push(["L-Terrasse, Absatz zuletzt (1,2 m)", [[16, 20], [16, 14], [4, 14], [4, 22], [14.8, 22]], "i13", { ziel: [14.8, 20], vor: 0 }]);
  pruefeListe("… fehlt dagegen noch eine Ecke nah an der ersten, schließt der Tipp auf sie die Fläche nie: schmaler L- und U-Weg (iPhone 13, SE, Pixel 5, auch 1–3 px vor der Ecke), vierte Ecke eines Wegs oder kleinen Beets, L-Terrasse oder Haus am Absatz begonnen (gleich, in welcher Richtung)", offene, "nicht");
  // Prüfung 7: Wege mit schrägem fernem Ende, L- und U-Wege vom Ende aus,
  // Trapez-Beete, ein Zwischenpunkt auf einer Seite.
  const schraeg = (w, phi) => [[3, 12], [15, 12], [15 + w / Math.tan((phi * Math.PI) / 180), 12 + w]];
  const offene7 = [];
  for (const phi of [20, 25, 30, 35]) for (const geraet of ["i13", "se", "p5"]) offene7.push([`Weg 1,2 m, fernes Ende ${phi}° schräg (${geraet})`, schraeg(1.2, phi), geraet, { ziel: [3, 13.2], vor: 0 }]);
  offene7.push(["Weg 1,2 m, 30° schräg, 1 px vor der Ecke", schraeg(1.2, 30), "i13", { ziel: [3, 13.2], vor: 1 }]);
  offene7.push(["Weg 1 m, 30° schräg, Pixel 5", schraeg(1, 30), "p5", { ziel: [3, 13], vor: 0 }]);
  offene7.push(["Beet 0,6 m, 25° schräg, mit der Maus (8,5 px)", schraeg(0.6, 25), "desk", { ziel: [3, 12.6], vor: 0 }]);
  offene7.push(["L-Weg am iPhone SE vom Ende aus, außen entlang: Innenecke", [[10, 5], [13, 5], [13, 23], [11.75, 23]], "se", { ziel: [11.75, 6.25], vor: 0 }]);
  offene7.push(["L-Weg 1 m (Arm 2 m) vom Ende aus: Innenecke", [[10, 5], [12, 5], [12, 15], [11, 15]], "i13", { ziel: [11, 6], vor: 0 }]);
  offene7.push(["U-Weg 1 m vom Ende aus: Innenecke", [[18, 7], [18, 5], [10, 5], [10, 7], [11, 7], [11, 6]], "i13", { ziel: [17, 6], vor: 0 }]);
  offene7.push(["L-Weg am iPhone SE, an der Innenecke begonnen", [[1.75, 1.25], [1.75, 18], [3, 18], [3, 0]], "se", { ziel: [0, 0], vor: 0 }]);
  offene7.push(["Trapez-Beet am iPhone SE, an einer oberen Ecke begonnen", [[23, 7], [24, 5], [20, 5]], "se", { ziel: [21, 7], vor: 0 }]);
  offene7.push(["… andersherum", [[21, 7], [20, 5], [24, 5]], "se", { ziel: [23, 7], vor: 0 }]);
  offene7.push(["Quadrat-Beet 2 m am iPhone SE, die vierte Ecke", [[5, 4], [7, 4], [7, 6]], "se", { ziel: [5, 6], vor: 0 }]);
  offene7.push(["L-Terrasse am Absatz begonnen, mit Zwischenpunkt auf einer Seite", [[14.8, 20], [14.8, 22], [4, 22], [4, 18], [4, 14], [16, 14]], "i13", { ziel: [16, 20], vor: 0 }]);
  offene7.push(["… mit leicht geknickter Seite", [[14.8, 20], [14.8, 22], [4, 22], [3.65, 18], [4, 14], [16, 14]], "i13", { ziel: [16, 20], vor: 0 }]);
  offene7.push(["Haus am Versatz begonnen, mit Zwischenpunkt auf der Nordwand", [[32, 15], [37, 15], [37, 24], [29.5, 24], [22, 24], [22, 14]], "i13", { ziel: [32, 14], vor: 0 }]);
  pruefeListe("… ebenso (Prüfung 7): Weg mit schrägem fernem Ende (20–35°, iPhone 13, SE, Pixel 5, Maus), L- und U-Weg vom Ende oder von der Innenecke aus, Trapez-Beet, Quadrat-Beet, L-Terrasse oder Haus am Absatz mit einem Zwischenpunkt auf einer Seite", offene7, "nicht");
  pruefeListe("… und als Ecke (nicht nur als Hinweis): schmaler Weg mit schrägem Ende, L-Weg und L-Terrasse mit Zwischenpunkt", [
    ["Weg 1,2 m, 25° schräg, iPhone 13", schraeg(1.2, 25), "i13", { ziel: [3, 13.2], vor: 0 }],
    ["Weg 1 m, 30° schräg, Pixel 5", schraeg(1, 30), "p5", { ziel: [3, 13], vor: 0 }],
    ["L-Weg am iPhone SE vom Ende aus", [[10, 5], [13, 5], [13, 23], [11.75, 23]], "se", { ziel: [11.75, 6.25], vor: 0 }],
    ["L-Terrasse mit Zwischenpunkt", [[14.8, 20], [14.8, 22], [4, 22], [4, 18], [4, 14], [16, 14]], "i13", { ziel: [16, 20], vor: 0 }],
    ["Haus mit Zwischenpunkt", [[32, 15], [37, 15], [37, 24], [29.5, 24], [22, 24], [22, 14]], "i13", { ziel: [32, 14], vor: 0 }],
  ], "Ecke");
  const genau = [
    ["L-Weg, genau auf die letzte Ecke", tippe(L_WEG, "i13", { ziel: [4, 11.25], vor: 0 }), "Ecke"],
    ["L-Terrasse am Absatz begonnen, genau auf die letzte Ecke", tippe(B1, "i13", { ziel: [16, 20], vor: 0 }), "Ecke"],
    ["… am iPhone SE, 1,5 px davor (5,1 px neben der ersten Ecke)", tippe(B1, "se", { ziel: [16, 20], vor: 1.5 }), "Hinweis"],
    ["Weg 1 m, genau auf die vierte Ecke", tippe([[3, 1], [30, 1], [30, 2]], "i13", { ziel: [3, 2], vor: 0 }), "Ecke"],
    // Schräge Ecken in der Form (eine leicht geknickte Seite): Die schräge
    // Schluss-Seite könnte gewollt sein – nur ein Hinweis.
    ["L-Terrasse mit leicht geknickter Seite, auf die Absatz-Ecke", tippe([[14.8, 20], [14.8, 22], [4, 22], [3.65, 18], [4, 14], [16, 14]], "i13", { ziel: [16, 20], vor: 0 }), "Hinweis"],
  ];
  pruefe("… genau auf die fehlende Ecke getippt, wird sie gesetzt; ganz nah an der ersten Ecke (bis 6 px) oder bei einer Form mit schrägen Ecken kommt ein Hinweis",
    genau.every(([, e, soll]) => e.was === soll), genau.map(([name, e]) => `${name}: ${zeige(e)}`).join(" | "));

  // Mit der Maus zählt nur ein Klick auf den Punkt selbst (9 px).
  {
    const dreieck = [[24, 13], [34, 13], [29, 17]];
    const neun = Array.from({ length: 8 }, (_, i) => tippe(dreieck, "desk", { neben: [9 * Math.cos((i * Math.PI) / 4), 9 * Math.sin((i * Math.PI) / 4)] }));
    const zehn = tippe(dreieck, "desk", { neben: [10, 0] });
    pruefe("… mit der Maus schließt ein Klick bis 9 px neben der ersten Ecke (dem Punkt selbst), einer 10 px daneben nicht", neun.every((e) => e.was === "schließt") && zehn.was !== "schließt", [...neun, zehn].map(zeige).join(" | "));
  }
  // ---- Prüfung 8 ----
  // Ein zweiter Tipp auf die eben gesetzte Ecke (ein Doppeltipp) zählt nicht
  // – auch wenn sie nah an der ersten liegt: Er schließt die Fläche nicht.
  pruefeListe("Prüfung 8: Ein Tipp auf die zuletzt gesetzte Ecke zählt nicht – auch nah an der ersten Ecke (L-Terrasse am Absatz, U-Beet, L-Weg am iPhone SE, mit der Maus), genau darauf und bis 3 px daneben", [
    ["L-Terrasse am Absatz, genau auf die 3. Ecke", [[16, 20], [15, 20], [15, 21]], "i13", { aufLetzte: [0, 0] }],
    ["… 2 px daneben", [[16, 20], [15, 20], [15, 21]], "i13", { aufLetzte: [2, 0] }],
    ["… 3 px daneben (zur ersten Ecke hin)", [[16, 20], [15, 20], [15, 21]], "i13", { aufLetzte: [2, 2] }],
    ["… am Pixel 5", [[16, 20], [15, 20], [15, 21]], "p5", { aufLetzte: [0, 0] }],
    ["U-Beet, auf die 6. Ecke", [[12, 2], [18, 2], [18, 7], [17, 7], [17, 3], [13, 3]], "i13", { aufLetzte: [0, 0] }],
    ["L-Weg am iPhone SE, auf die Innenecke", [[10, 5], [13, 5], [13, 23], [11.75, 23], [11.75, 6.25]], "se", { aufLetzte: [-1, 1] }],
    ["Maus: genau auf die letzte Ecke (8 px neben der ersten)", [[16, 20], [10, 20], [10, 24], [15.6, 24], [15.6, 20.4]], "desk", { aufLetzte: [0, 0] }],
  ], "zählt nicht");
  // Ein fertiges Trapez (eine Kante leicht schräg, sonst rechte Winkel)
  // und ein Rasen an einer schiefen Grenze: Ein Schluss-Tipp schräg neben die
  // erste Ecke schließt – auch dort, wo bei einer Stufe deren Ecke läge.
  const TRAPEZ_NW = [[4, 22], [4, 14], [16, 14], [16, 23]];
  const TRAPEZ_NO = [[16, 23], [16, 14], [4, 14], [4, 22]];
  const SCHIEF = [[6.05, 17], [25, 17], [25, 5], [5, 5]];
  pruefeListe("… ein Trapez-Rasen (Kante 1 m schräg) und ein Rasen an einer 5° schiefen Grenze schließen mit einem Tipp schräg neben die erste Ecke (iPhone 13, Pixel 5, iPhone SE); mit der Maus ein Klick auf den Rand des Punkts", [
    ...["i13", "p5", "se"].flatMap((g) => [
      ...[[3, -9], [-3, -9], [5, -8], [-6, -6]].map((n) => [`Trapez, NW-Ecke zuerst, ${n} (${g})`, TRAPEZ_NW, g, { neben: n }]),
      ...[[-6, 6], [-5, 7]].map((n) => [`Trapez, NO-Ecke zuerst, ${n} (${g})`, TRAPEZ_NO, g, { neben: n }]),
    ]),
    ["Trapez, 5,8 px schräg (kein Hinweis)", TRAPEZ_NW, "i13", { neben: [3, -5] }],
    ...[[-9, -5], [-9, 5], [-8, -7], [-7, 4], [-8, -5]].map((n) => [`Rasen 20 m × 12 m, Westseite 5° schräg, ${n}`, SCHIEF, "i13", { neben: n }]),
    ...[[-6, -2], [-6, 2], [-6, -3], [-5, -3]].map((n) => [`Maus: Terrasse 12 m × 8 m, 3° schräg, ${n}`, [[5.419, 17], [17, 17], [17, 9], [5, 9]], "desk", { neben: n }]),
  ], "schließt");
  // Ein Beet an einem geknickten Zaun, am Knick begonnen: Die Schluss-Seite
  // läuft am geraden Teil des Zauns entlang – keine Stufe, kein Hinweis.
  // Ebenso ein sanfter Knick an der letzten Ecke: keine Phantom-Ecke.
  pruefeListe("… ein Beet an einem um 6–8° geknickten Zaun, am Knick begonnen, schließt mit einem Tipp nach innen (auch mit der Maus); ein Rasen mit sanftem Knick (0,5 m) an der letzten Ecke ebenso", [
    ...[[0, -6], [-5, -5], [3, -7]].map((n) => [`Knickzaun 8°, ${n}`, [[13, 5], [18.94, 5.84], [18.66, 7.82], [12.86, 7], [5, 7], [5, 5]], "i13", { neben: n }]),
    ...[[0, -5], [2, -6], [-3, -5]].map((n) => [`Maus: Knickzaun 6°, ${n}`, [[16, 10], [10, 10], [10, 12], [15.895, 12], [19.769, 12.407], [19.978, 10.418]], "desk", { neben: n }]),
    ...[[-7, -3], [-6, -6], [-3, -7], [3, -7], [6, -6]].map((n) => [`Rasen, Knick 0,5 m zuletzt (Pixel 5), ${n}`, [[25, 17.5], [25, 5.5], [5, 5.5], [5, 17.5], [15, 18]], "p5", { neben: n }]),
  ], "schließt");
  // Eine Öffnung in einer geraden Seite – Nische, Abzweig, Schlitz –, an
  // einer ihrer Ecken begonnen und zuerst außen herum gezeichnet: Der Tipp
  // auf die andere Ecke der Öffnung wird eine Ecke.
  const NISCHE = [[9, 12], [5, 12], [5, 20], [15, 20], [15, 12]];
  pruefeListe("… eine Öffnung in einer geraden Seite (Haus mit Nische, T-Weg, U-Beet mit Schlitz), an ihrer Ecke begonnen: Der Tipp auf die andere Ecke der Öffnung wird eine Ecke (iPhone 13, Pixel 5, SE, auch 3 px neben der Linie)", [
    ...["i13", "p5"].flatMap((g) => [
      [`Haus mit 1,2-m-Nische (${g})`, NISCHE, g, { ziel: [10.2, 12], vor: 0 }],
      [`T-Weg 1,2 m (${g})`, [[15.2, 7.2], [25, 7.2], [25, 6], [5, 6], [5, 7.2]], g, { ziel: [14, 7.2], vor: 0 }],
      [`U-Beet mit 1-m-Schlitz (${g})`, [[22, 8], [20, 8], [20, 5], [25, 5], [25, 8]], g, { ziel: [23, 8], vor: 0 }],
    ]),
    ["Haus mit 1,8-m-Nische am iPhone SE", NISCHE, "se", { ziel: [10.8, 12], vor: 0 }],
    ["Haus mit Nische, Tipp 3 px neben der Linie", NISCHE, "i13", { ziel: [10.2, 12], vor: 0, plus: [0, 3] }],
  ], "Ecke");
  pruefeListe("… ist auch die nächste Ecke der Nische noch offen (iPhone SE), schließt ein Tipp auf sie nicht", [
    ["Haus mit Nische, innere Ecke", [...NISCHE, [10.2, 12]], "se", { ziel: [10.2, 13], vor: 0 }],
  ], "nicht");
  pruefeListe("… ein fertiges Rechteck, an einem Punkt mitten auf einer Seite begonnen, schließt ein Tipp neben die Seite", [
    ["Rechteck, Tipp 8 px nach außen", [[15, 17.5], [5, 17.5], [5, 5.5], [25, 5.5], [25, 17.5]], "i13", { neben: [0, -8] }],
  ], "schließt");
  // Ein Eckbeet, am rechten Winkel begonnen, sieht nach drei Ecken genauso
  // aus wie ein Trapez, dem die vierte Ecke fehlt: Ein Tipp außen neben dem
  // letzten Schenkel ist dann nur ein Hinweis – keine Phantom-Ecke.
  pruefeListe("… ein Eckbeet, am rechten Winkel begonnen: ein Tipp außen neben dem letzten Schenkel (wo auch die vierte Ecke eines Trapezes liegen könnte) gibt einen Hinweis", [
    ...[[9, 5], [8, 7], [6, 8]].map((n) => [`Eckbeet 3 m, ${n}`, [[40, 30], [37, 30], [40, 27]], "i13", { neben: n }]),
    ["… andersherum gezeichnet, (−5,−9)", [[40, 30], [40, 27], [37, 30]], "i13", { neben: [-5, -9] }],
    ["Eckbeet 4 m am iPhone SE, (8,5)", [[40, 30], [36, 30], [40, 26]], "se", { neben: [8, 5] }],
    ["Trapez-Beet am iPhone SE, die vierte Ecke", [[23, 7], [24, 5], [20, 5]], "se", { ziel: [21, 7], vor: 0 }],
  ], "Hinweis");
  // Mit der Maus schließt ein Klick auf den ganzen sichtbaren Punkt (bis
  // 7 px) eine fertige Fläche immer.
  {
    const formen = [KNICK_ZULETZT, BUCHT, KNICK_BEET, ZWISCHENPUNKT, TEICH, TEICH_SE, TRAPEZ_NW, SCHIEF, [[16, 10], [10, 10], [10, 12], [15.895, 12], [19.769, 12.407], [19.978, 10.418]], [[5.419, 17], [17, 17], [17, 9], [5, 9]]];
    const falsch = [];
    for (const ecken of formen) for (let i = 0; i < 16; i++) for (const r of [5, 6, 7]) {
      const w = (i * Math.PI) / 8;
      const e = tippe(ecken, "desk", { neben: [r * Math.cos(w), r * Math.sin(w)] });
      if (e.was !== "schließt") falsch.push(`${JSON.stringify(ecken[0])} ${r} px ${i * 22.5}°: ${e.was}`);
    }
    pruefe("… mit der Maus schließt ein Klick auf den sichtbaren Punkt (bis 7 px) eine fertige Fläche immer", falsch.length === 0, falsch.slice(0, 6).join(" | "));
  }
  // Größer gezeichnet wird die erste Ecke nur, wenn ein Tipp auf den ganzen
  // Punkt (9 px) schließt.
  {
    const rundum = (ecken, geraet) => f.schliesstRundum(bildVon(ecken, MASSSTAB[geraet]), bildVon(ecken, MASSSTAB[geraet]), 9, HOECHSTENS[geraet]);
    const r = [rundum([[5, 4], [11, 4], [11, 8], [5, 8]], "i13"), rundum(TEICH, "i13"), rundum(B1, "i13"), rundum([[3, 1], [30, 1], [30, 2]], "i13")];
    pruefe("… die erste Ecke ist größer gezeichnet, wenn jeder Tipp auf sie schließt: Beet und Teich ja – L-Terrasse am Absatz begonnen und Weg mit 3 Ecken nicht (dort fehlt wohl noch eine Ecke nah an ihr)", r[0] && r[1] && !r[2] && !r[3], r.join(" · "));
  }
  // Hauptrichtungen einer Form.
  {
    const dreh = (ecken, grad) => { const w = (grad * Math.PI) / 180; return ecken.map(([x, y]) => [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)]); };
    const L = [[0, 0], [12, 0], [12, 6], [10.8, 6], [10.8, 8]];
    const h1 = f.hauptrichtungen(bildVon(dreh(L, 30), 7.95));
    const h2 = f.hauptrichtungen(bildVon(TEICH, 7.95));
    const h3 = f.hauptrichtungen(bildVon([[14.8, 20], [14.8, 22], [4, 22], [3.65, 18], [4, 14], [16, 14]], 7.95));
    const abw = Math.abs((((h1.winkel + 30) % 90) + 90) % 90);
    pruefe("… Hauptrichtungen: Eine um 30° gedrehte L-Form ist rechtwinklig (Richtung 30°), ein Teich nicht, eine L-Terrasse mit einer leicht geknickten Seite rechtwinklig, aber nicht ganz",
      h1.rechtwinklig && h1.ganzRechtwinklig && Math.min(abw, 90 - abw) < 0.5 && !h2.rechtwinklig && h3.rechtwinklig && !h3.ganzRechtwinklig,
      `${z(h1.winkel, 1)}° ${h1.rechtwinklig}/${h1.ganzRechtwinklig} · Teich ${h2.rechtwinklig} · geknickt ${h3.rechtwinklig}/${h3.ganzRechtwinklig}`);
  }
  // Knick: gerade weiter 0°, rechtwinklig 90°, umkehren 180°; aufeinander: keiner.
  const k = [f.knickGrad([0, 0], [10, 0], [20, 0]), f.knickGrad([0, 0], [10, 0], [10, 10]), f.knickGrad([0, 0], [10, 0], [0, 0]), f.knickGrad([0, 0], [0, 0], [5, 5])];
  pruefe("… der Knick einer Ecke: gerade 0°, rechtwinklig 90°, umkehren 180°; zwei Punkte aufeinander: keiner", etwa(k[0], 0, 0.01) && etwa(k[1], 90, 0.01) && etwa(k[2], 180, 0.01) && k[3] === null, k.map((w) => (w === null ? "null" : z(w, 1))).join(" · "));
}

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
