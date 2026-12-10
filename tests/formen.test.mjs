// =========================================================================
// Test des Bausteins src/formen.js (und der Linien-Maße in src/messen.js) –
// ohne Browser
// -------------------------------------------------------------------------
// Geprüft: Drehen verändert weder Längen noch Fläche; ein Rechteck aus zwei
// Tipps steht gerade (auch auf gedrehter Karte); eine gezogene Ecke lässt ein
// Rechteck ein Rechteck bleiben; über Kreuz angetippte Ecken werden entwirrt;
// Länge und Mitte einer Linie.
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

console.log(`\n${ok} bestanden, ${bad} fehlgeschlagen`);
process.exit(bad ? 1 : 0);
