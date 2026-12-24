// =========================================================================
// Test des Bausteins planblatt.js (Entwurf Schritt 3: Planblatt) – ohne
// Browser
// -------------------------------------------------------------------------
// Geprüft: Das Blatt ist gültiges SVG in beiden Stilen; es zeigt jedes
// Objekt des Gartens (alle Typen, auch Nachbarbaum, Rest-Rasen, Hecke und
// Zaun mit Breite) und den noch offenen Rest; ruhiges Bild (gleicher Garten
// = gleiches Bild, ein verschobenes Objekt ändert die anderen nicht);
// Etiketten wie im Editor, gemessen wie messen.js, ohne Überdeckung;
// Legende nur mit vorkommenden Typen; Maßstab mit runder Länge; Nordpfeil
// und Drehung; Kopf mit Name, Fläche und Datum; Antippen und Steckbrief;
// unvollständige und fehlerhafte Gärten.
// Aufruf (im Ordner entwurf-schritt3/zeichnen): node planblatt.test.mjs
// Beim Einbau: tests/planblatt.test.mjs, Pfade auf ../src/… umstellen und
// in „npm test“ aufnehmen.
// =========================================================================
import polygonClipping from "polygon-clipping";

const pb = await import(new URL("./planblatt.js", import.meta.url).href);
const bsp = await import(new URL("./beispielgaerten.mjs", import.meta.url).href);
const messen = await import(new URL("../../src/messen.js", import.meta.url).href);
let ok = 0, bad = 0;
const pruefe = (name, bedingung, detail = "") => { bedingung ? ok++ : bad++; console.log((bedingung ? "OK    " : "FEHLER") + " " + name + (detail ? "  -> " + detail : "")); };

// -------------------------------------------------------------------------
// Bausteine für die Prüfungen
// -------------------------------------------------------------------------
// Ist der Text wohlgeformtes XML? (Jedes Tag wird geschlossen, richtig
// verschachtelt, Attribute in Anführungszeichen.) Ein kleiner Prüfer genügt –
// das SVG baut planblatt.js selbst, ohne fremde Bausteine.
function wohlgeformt(xml) {
  const stapel = [];
  const tag = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"<]*"|\s+[\w:-]+='[^'<]*')*)\s*(\/?)>/g;
  let pos = 0, m;
  while ((m = tag.exec(xml))) {
    const zwischen = xml.slice(pos, m.index);
    if (zwischen.includes("<") || /&(?!amp;|lt;|gt;|quot;|#\d+;)/.test(zwischen)) return "Text zwischen Tags ungültig bei " + m.index;
    pos = tag.lastIndex;
    const [, zu, name, , selbst] = m;
    if (zu) { if (stapel.pop() !== name) return "falsch geschlossen: " + name; }
    else if (!selbst) stapel.push(name);
  }
  if (xml.slice(pos).trim()) return "Rest nach dem letzten Tag";
  return stapel.length ? "offen geblieben: " + stapel.join(",") : "";
}
const gruppe = (svg, id) => { const m = svg.match(new RegExp(`<g data-id="${id}"[^>]*>(.*?)</g>(?=<g data-id|<g class="pb-grundstueck"|</g>)`, "s")); return m ? m[1] : null; };
const kennungen = (svg) => [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const etwa = (a, soll, spiel) => Number.isFinite(a) && Math.abs(a - soll) <= spiel;
const ueberlappen = (a, b) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
const garten = bsp.beispielGarten();
const umgebung = bsp.beispielUmgebung();
const skizze = pb.erstellePlan(garten, { stil: "skizze", breite: 1000, umgebung });
const sauber = pb.erstellePlan(garten, { stil: "sauber", breite: 1000, umgebung });

// -------------------------------------------------------------------------
// Das Blatt als SVG
// -------------------------------------------------------------------------
pruefe("Skizze: wohlgeformtes SVG mit Maßen und viewBox", skizze.svg.startsWith("<svg ") && wohlgeformt(skizze.svg) === "" && skizze.svg.includes(`viewBox="0 0 1000 ${skizze.hoehe}"`), wohlgeformt(skizze.svg));
pruefe("Sauber: wohlgeformtes SVG", sauber.svg.startsWith("<svg ") && wohlgeformt(sauber.svg) === "", wohlgeformt(sauber.svg));
pruefe("keine kaputten Zahlen im SVG (NaN, undefined, Infinity)", !/NaN|undefined|Infinity/.test(skizze.svg + sauber.svg));
pruefe("Skizze mit Papier- und Buntstift-Filter, Farbe multipliziert", skizze.svg.includes("<feTurbulence") && skizze.svg.includes("mix-blend-mode:multiply") && skizze.svg.includes("Caveat Variable"));
pruefe("Sauber ohne Filter, glatte Flächen, Schrift Geist", !sauber.svg.includes("<filter") && !sauber.svg.includes("mix-blend-mode") && sauber.svg.includes("Geist Variable"));
const idsS = kennungen(skizze.svg), idsC = kennungen(sauber.svg);
pruefe("Kennungen im SVG eindeutig – auch mit beiden Blättern auf einer Seite", new Set(idsS).size === idsS.length && new Set(idsC).size === idsC.length && !idsS.some((id) => idsC.includes(id)), idsS.length + " + " + idsC.length);
pruefe("Text sicher geschrieben: ein Name mit < > & \" bleibt Text", (() => { const g = { ...garten, name: 'Garten <b>"Meyer" & Söhne</b>' }; const p = pb.erstellePlan(g, { stil: "sauber" }); return wohlgeformt(p.svg) === "" && !p.svg.includes("<b>") && p.svg.includes("&lt;b&gt;&quot;Meyer&quot; &amp; Söhne"); })());

// -------------------------------------------------------------------------
// Inhalt: jedes Objekt, alle Typen, der offene Rest
// -------------------------------------------------------------------------
const alleIds = garten.objekte.map((o) => o.id);
pruefe("jedes Objekt des Gartens steht genau einmal auf dem Blatt (beide Stile)", alleIds.every((id) => skizze.svg.split(`data-id="${id}"`).length === 2 && sauber.svg.split(`data-id="${id}"`).length === 2), alleIds.join(","));
pruefe("… jedes mit Strichen oder Flächen (nicht leer)", alleIds.every((id) => (gruppe(skizze.svg, id) || "").includes("<path") && (gruppe(sauber.svg, id) || "").includes("<path")));
pruefe("Stapelfolge wie im Editor: Rasen unten, Gebäude über Belägen, Bäume darüber, Linien oben", (() => { const pos = (id) => skizze.svg.indexOf(`data-id="${id}"`); return pos("rasen") < pos("terrasse") && pos("terrasse") < pos("haus") && pos("haus") < pos("apfel") && pos("apfel") < pos("hecke"); })());
pruefe("Nachbarbaum: heller als ein Baum und gestrichelt umrandet", (() => { const n = gruppe(sauber.svg, "nachbar-1"), b = gruppe(sauber.svg, "apfel"); return n.includes("stroke-dasharray") && !b.includes("stroke-dasharray") && n.includes("#d5e6b3") && b.includes("#a6cf62"); })());
const hecke = sauber.eintraege.find((e) => e.id === "hecke"), zaun = sauber.eintraege.find((e) => e.id === "zaun");
pruefe("Hecke so breit, wie sie ist (0,8 m auf dem Blatt), der Zaun als dünne Linie", etwa(hecke.halbeBreite * 2, 0.8 * sauber.massstab, 0.01) && zaun.halbeBreite < hecke.halbeBreite / 2, `Hecke ${(hecke.halbeBreite * 2).toFixed(1)} px bei ${sauber.massstab.toFixed(2)} px/m, Zaun ${zaun.halbeBreite.toFixed(1)} px`);
pruefe("… eine Hecke ohne Angabe bekommt 0,8 m", (() => { const g = { ...garten, objekte: garten.objekte.map((o) => (o.id === "hecke" ? { ...o, breite: undefined } : o)) }; const p = pb.erstellePlan(g, { stil: "sauber" }); const e = p.eintraege.find((x) => x.id === "hecke"); return etwa(e.halbeBreite * 2, 0.8 * p.massstab, 0.01); })());
// Der offene Rest – nachgerechnet in Metern: Grundstück minus alle Flächen
const R = (x1, y1, x2, y2) => [[[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]];
const flaechenM = [R(0.9, 22.6, 23.4, 31.1), R(5, 13, 15, 22), R(17, 12, 20.2, 18.5), R(6, 22, 13, 26), R(8.5, 0, 9.7, 13), R(2.2, 29.3, 12.2, 30.9)];
const grundM = [[[0, 0], [24, 0], [24.6, 33], [0, 32], [0, 0]]];
const offenM = polygonClipping.difference(grundM, ...flaechenM);
const flaecheM = (form) => form.reduce((s, v) => s + v.reduce((t, ring, i) => { let d = 0; for (let k = 0; k < ring.length - 1; k++) d += ring[k][0] * ring[k + 1][1] - ring[k + 1][0] * ring[k][1]; return t + (i ? -1 : 1) * Math.abs(d) / 2; }, 0), 0);
pruefe("noch offen: genau der Teil des Grundstücks ohne Fläche (nachgerechnet in Metern)", etwa(sauber.offenQm, flaecheM(offenM), 0.05), `${sauber.offenQm.toFixed(2)} gegen ${flaecheM(offenM).toFixed(2)} m²`);
pruefe("… schraffiert, mit Etikett „noch offen · 468 m²“", skizze.svg.includes('data-id="offen"') && sauber.svg.includes(">noch offen · 468 m²<"));
// Rest-Rasen: veralteter Stand im Speicher -> wie im Editor neu berechnet
const mitRest = { ...garten, objekte: [...garten.objekte, { id: "rest", typ: "rasen", art: "flaeche", rest: true, multi: [[bsp.ring([[0, 0], [24, 0], [24.6, 33], [0, 32]])]] }] };
const planRest = pb.erstellePlan(mitRest, { stil: "sauber" });
const rest = planRest.eintraege.find((e) => e.id === "rest");
pruefe("Rest-Rasen: auf aktuellem Stand wie im Editor (füllt genau den offenen Rest), dann ist nichts mehr offen", rest && etwa(rest.flaecheQm, sauber.offenQm, 0.05) && planRest.offenPx === null && !planRest.legende.includes("offen"), rest && `${rest.flaecheQm.toFixed(2)} m²`);
pruefe("… gezeichnet wie Rasen, Etikett „Rasen · 468 m²“", planRest.svg.includes(`url(#pb-sauber-gras)`) && planRest.etiketten.kaesten.some((k) => k.id === "rest" && k.text === "Rasen · 468 m²"));

// -------------------------------------------------------------------------
// Ruhiges Bild
// -------------------------------------------------------------------------
pruefe("gleicher Garten, gleiches Blatt – Strich für Strich (Skizze)", pb.erstellePlan(garten, { stil: "skizze", breite: 1000, umgebung }).svg === skizze.svg);
const verschoben = { ...garten, objekte: garten.objekte.map((o) => (o.id === "beet" ? { ...o, coords: bsp.ring([[2.2, 28.3], [12.2, 28.3], [12.2, 29.9], [2.2, 29.9]]) } : o)) };
const planV = pb.erstellePlan(verschoben, { stil: "skizze", breite: 1000, umgebung });
pruefe("ein Beet verschoben: Haus, Bäume, Hecke und Zaun bleiben Strich für Strich gleich", ["haus", "garage", "apfel", "baum-2", "nachbar-1", "hecke", "zaun", "terrasse", "weg"].every((id) => gruppe(planV.svg, id) === gruppe(skizze.svg, id)) && gruppe(planV.svg, "beet") !== gruppe(skizze.svg, "beet"));

// -------------------------------------------------------------------------
// Etiketten: Text wie im Editor, gemessen wie messen.js, keine Überdeckung
// -------------------------------------------------------------------------
const texte = Object.fromEntries(sauber.etiketten.kaesten.map((k) => [k.id, k.text]));
pruefe("Etiketten: Name · Fläche, ⌀ beim Baum, Länge bei Linien, Typ bei Flächen ohne Namen", texte.terrasse === "Terrasse · 28 m²" && texte.beet === "Staudenbeet · 16 m²" && texte.apfel === "Apfelbaum · ⌀ 6 m" && texte["baum-2"] === "⌀ 4 m" && texte.hecke === "Hecke · 19,5 m" && texte.haus === "Haus · 90 m²", JSON.stringify(texte));
pruefe("Nachbarbaum: „Nachbarbaum · ⌀ 7 m“ (in der Handschrift mit „Ø“, das Caveat hat)", texte["nachbar-1"] === "Nachbarbaum · ⌀ 7 m" && skizze.etiketten.kaesten.some((k) => k.text === "Nachbarbaum · Ø 7 m"));
const zaunObj = garten.objekte.find((o) => o.id === "zaun"), rasenObj = garten.objekte.find((o) => o.id === "rasen");
pruefe("gemessen wie messen.js (UTM-Meter): Zaun und Rasen", texte.zaun === "Zaun · " + pb.fMeter(messen.linienLaenge(zaunObj.coords)) && texte.rasen === "Rasen · " + pb.fQm(messen.objektFlaeche(rasenObj)), texte.zaun + " / " + texte.rasen);
pruefe("am Rechner (1000 px) bekommt jedes Objekt sein Etikett", sauber.etiketten.weggelassen.length === 0 && skizze.etiketten.weggelassen.length === 0, sauber.etiketten.weggelassen.join(",") + "|" + skizze.etiketten.weggelassen.join(","));
const kollision = (p) => { const k = [...p.etiketten.kaesten.map((x) => x.box), ...p.etiketten.seitenlaengen.map((x) => x.box)]; for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) if (ueberlappen(k[i], k[j])) return i + "/" + j; return ""; };
pruefe("Etiketten und Seitenlängen überdecken sich nicht (beide Stile, Rechner und Handy)", [skizze, sauber, pb.erstellePlan(garten, { stil: "skizze", breite: 390, umgebung }), pb.erstellePlan(garten, { stil: "sauber", breite: 390 })].every((p) => kollision(p) === ""));
pruefe("Etiketten bleiben im Planrahmen", sauber.etiketten.kaesten.every((k) => k.box.x1 >= sauber.rahmen.x1 && k.box.x2 <= sauber.rahmen.x2 && k.box.y1 >= sauber.rahmen.y1 && k.box.y2 <= sauber.rahmen.y2));
const haus = sauber.etiketten.kaesten.find((k) => k.id === "haus");
pruefe("Haus: Etikett IN dem Haus, nicht daneben", haus && haus.innen && !haus.fuehrung);
pruefe("Seitenlängen des Grundstücks: 24 m, 24,6 m, 32 m, 33 m", ["24 m", "24,6 m", "32 m", "33 m"].every((t) => sauber.etiketten.seitenlaengen.some((s) => s.text === t)), sauber.etiketten.seitenlaengen.map((s) => s.text).join(", "));
pruefe("lange Namen auf 20 Zeichen gekürzt – ganze Zeichen, auch Emojis und Flaggen", pb.kurzName("Kräuterspirale am Südhang hinten") === "Kräuterspirale am S…" && pb.kurzName("🇩🇪".repeat(25)) === "🇩🇪".repeat(19) + "…" && pb.kurzName("Rosen 🌹") === "Rosen 🌹");
pruefe("Textbreite: wächst mit dem Text, Emojis zählen breit, fette Schrift ist breiter", pb.textBreite("Haus", "geist", 12, 400) < pb.textBreite("Haus · 90 m²", "geist", 12, 400) && pb.textBreite("🌹", "caveat", 20, 500) > pb.textBreite("o", "caveat", 20, 500) && pb.textBreite("Garten", "caveat", 20, 700) > pb.textBreite("Garten", "caveat", 20, 400));

// -------------------------------------------------------------------------
// Legende, Maßstab, Nordpfeil, Kopf
// -------------------------------------------------------------------------
pruefe("Legende: genau die vorkommenden Typen, dazu „noch offen“ und Nachbarhaus", JSON.stringify(sauber.legende) === JSON.stringify(["haus", "garage", "terrasse", "weg", "beet", "rasen", "baum", "nachbarbaum", "hecke", "zaun", "offen", "umgebung"]), sauber.legende.join(","));
pruefe("… ohne Nachbarhäuser und ohne offenen Rest stehen die beiden nicht drin", !planRest.legende.includes("offen") && !planRest.legende.includes("umgebung"));
const ml = (m, max) => pb.massstabsLaenge(m, max);
pruefe("Maßstab: runde Längen (1, 2, 5, 10, 20, 50 m …), so lang wie möglich", ml(20, 230).meter === 10 && ml(6, 230).meter === 20 && ml(2.4, 230).meter === 50 && ml(60, 230).meter === 2 && ml(100, 150).meter === 1 && ml(20, 230).teile === 5 && ml(6, 230).teile === 4);
pruefe("… auf dem Blatt: „0“ und „10 m“ beim Beispielgarten", sauber.svg.includes(">0</text>") && sauber.svg.includes(">10 m</text>"));
pruefe("Kopf: Name, Grundstück 790 m² (amtlich 792 m²), Stand 20.12.2026", sauber.svg.includes(">Lindenweg 7 (Beispiel)<") && sauber.svg.includes("Grundstück 790 m² (amtlich 792 m²)") && sauber.svg.includes("Stand 20.12.2026"));
const gedreht = pb.erstellePlan(garten, { stil: "sauber", drehung: 90 });
const mitte = (p, id) => p.eintraege.find((e) => e.id === id).mittePx;
const nordAlt = mitte(sauber, "apfel")[1] < mitte(sauber, "baum-2")[1] + 50, ostNeu = mitte(gedreht, "nachbar-1")[1] > mitte(gedreht, "baum-2")[1];
pruefe("Drehung 90°: Osten zeigt nach unten, der Nordpfeil nach rechts", nordAlt && ostNeu && gedreht.svg.includes('<g transform="rotate(90 '));
pruefe("ohne Drehung: Norden oben (der Nachbarbaum im Osten liegt rechts)", mitte(sauber, "nachbar-1")[0] > mitte(sauber, "baum-2")[0] && !sauber.svg.includes('<g transform="rotate('));

// -------------------------------------------------------------------------
// Anordnung am Rechner und am Handy
// -------------------------------------------------------------------------
const handy = pb.erstellePlan(garten, { stil: "sauber", breite: 390, umgebung });
pruefe("Rechner (1000 px): Legende rechts neben dem Plan", (() => { const m = sauber.svg.match(/<g class="pb-legende" data-typ="haus"><path d="M([\d.]+) ([\d.]+)/); return m && Number(m[1]) > sauber.rahmen.x2; })());
pruefe("Handy (390 px): Legende unter dem Plan, Blatt 390 px breit", handy.breite === 390 && (() => { const m = handy.svg.match(/<g class="pb-legende" data-typ="haus"><path d="M([\d.]+) ([\d.]+)/); return m && Number(m[2]) > handy.rahmen.y2; })());
pruefe("Handy: Etiketten etwas kleiner, aber mindestens 85 % der Größe am Rechner", (() => { const g = [...handy.svg.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1])); return Math.min(...g) >= 11 * 0.85 - 0.01; })());

// -------------------------------------------------------------------------
// Antippen und Steckbrief
// -------------------------------------------------------------------------
const e = (id) => sauber.eintraege.find((x) => x.id === id);
const beetMitte = e("beet").formPx[0][0].reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]);
pruefe("Tipp auf den Apfelbaum: der Apfelbaum", pb.trefferBei(sauber, e("apfel").mittePx).id === "apfel");
pruefe("Tipp auf das Beet im Rasen: das Beet (das kleinste unter dem Finger)", pb.trefferBei(sauber, beetMitte).id === "beet");
pruefe("Tipp knapp neben die Hecke (fast genau): die Hecke", pb.trefferBei(sauber, [e("hecke").pktePx[0][0] + 2, (e("hecke").pktePx[0][1] + e("hecke").pktePx[1][1]) / 2]).id === "hecke");
pruefe("Tipp in den offenen Rest: „noch offen“, ganz daneben: nichts", pb.trefferBei(sauber, [e("weg").kasten.x2 + 40, e("weg").kasten.y2 - 20]).id === "offen" && pb.trefferBei(sauber, [2, 2]) === null);
const sb = (id) => pb.steckbriefVon(e(id));
pruefe("Steckbrief Apfelbaum: Typ, Krone ⌀ 6 m, selbst eingezeichnet", JSON.stringify(sb("apfel")) === JSON.stringify({ titel: "Apfelbaum", zeilen: [["Typ", "Baum"], ["Krone", "⌀ 6 m"], ["Herkunft", "selbst eingezeichnet"]] }), JSON.stringify(sb("apfel")));
pruefe("Steckbrief Garage: Fläche, Herkunft Kataster mit Stand und amtlicher Bezeichnung", JSON.stringify(sb("garage").zeilen) === JSON.stringify([["Fläche", "21 m²"], ["Herkunft", "Kataster (Stand 15.10.2024)"], ["Im Kataster", "Gebäude zum Parken"]]), JSON.stringify(sb("garage")));
pruefe("Steckbrief Hecke: Länge, Höhe 1,8 m, Breite 0,8 m, Höhenmodell", JSON.stringify(sb("hecke").zeilen) === JSON.stringify([["Länge", "19,5 m"], ["Höhe", "1,8 m"], ["Breite", "0,8 m"], ["Herkunft", "Höhenmodell (Stand 29.06.2024)"]]), JSON.stringify(sb("hecke")));
pruefe("Steckbrief Nachbarbaum und offener Rest erklären sich", sb("nachbar-1").zeilen.some(([, w]) => w.includes("beim Nachbarn")) && pb.steckbriefVon(pb.trefferBei(sauber, [e("weg").kasten.x2 + 40, e("weg").kasten.y2 - 20])).titel === "Noch offen");
pruefe("Markierung des angetippten Objekts in der Akzentfarbe", pb.auswahlUmriss(e("apfel")).includes("#16a34a") && pb.auswahlUmriss(null) === "");

// -------------------------------------------------------------------------
// Unvollständige und fehlerhafte Gärten
// -------------------------------------------------------------------------
const leer = pb.erstellePlan({ ...garten, objekte: [] }, { stil: "skizze" });
pruefe("Garten ohne Objekte: Grundstück ganz „noch offen“, Legende nur damit", wohlgeformt(leer.svg) === "" && JSON.stringify(leer.legende) === '["offen"]' && etwa(leer.offenQm, 789.6, 0.05), leer.offenQm.toFixed(2));
const fremd = pb.erstellePlan({ ...garten, objekte: [...garten.objekte, { id: "x", typ: "teich", art: "flaeche", coords: bsp.ring([[15, 26], [19, 26], [19, 29], [15, 29]]) }] }, { stil: "sauber" });
pruefe("unbekannter Typ aus einer fremden Datei: schlicht gezeichnet, in der Legende unter seinem Namen", fremd.svg.includes('data-id="x" data-typ="teich"') && fremd.legende.includes("teich") && fremd.svg.includes(">teich<"));
const ohneUmriss = pb.erstellePlan({ ...garten, flurstuecke: [{ ...garten.flurstuecke[0], ring25832: null }] }, { stil: "sauber" });
pruefe("Flurstück ohne Umriss (alter Plan): Blatt mit den Objekten, Hinweis im Kopf", wohlgeformt(ohneUmriss.svg) === "" && ohneUmriss.svg.includes("Grundstück ohne Umriss") && ohneUmriss.eintraege.length === garten.objekte.length);
const fern = pb.erstellePlan({ ...garten, objekte: [...garten.objekte, { id: "fern", typ: "baum", art: "kreis", center: [0.5, 0.5], radius: 3 }] }, { stil: "sauber", breite: 1000, umgebung });
pruefe("ein Objekt weit weg (Fehler in den Daten) verkleinert das Blatt nicht und bricht nichts", etwa(fern.massstab, sauber.massstab, 1e-9) && !/NaN|Infinity/.test(fern.svg));
const kreuz = { id: "kreuz", typ: "beet", art: "flaeche", coords: bsp.ring([[15, 27], [19, 30], [19, 27], [15, 30]]) };
const planK = pb.erstellePlan({ ...garten, objekte: [...garten.objekte, kreuz] }, { stil: "sauber" });
pruefe("„über Kreuz“ gezeichnetes Beet: beide Schleifen gefüllt, Fläche wie messen.js (6 m²)", planK.eintraege.find((x) => x.id === "kreuz").formPx.length === 2 && pb.etikettText(kreuz) === "Beet · " + pb.fQm(messen.objektFlaeche(kreuz)) && pb.fQm(messen.objektFlaeche(kreuz)) === "6 m²");
pruefe("Optionen außerhalb der Grenzen: Breite auf 320 bis 2400 px begrenzt, unbekannter Stil = Skizze", pb.erstellePlan(garten, { breite: 50 }).breite === 320 && pb.erstellePlan(garten, { breite: 99999 }).breite === 2400 && pb.erstellePlan(garten, { stil: "aquarell" }).stil === "skizze");

// -------------------------------------------------------------------------
// Größere Gärten (Rechenzeit grob – genau misst werkzeuge/rechenzeit.cjs)
// -------------------------------------------------------------------------
const gross = bsp.grosserGarten(true);
let t0 = performance.now();
const planG = pb.erstellePlan(gross, { stil: "skizze", breite: 1000 });
const dauer = performance.now() - t0;
pruefe("großer Garten (95 m × 95 m, 300 Objekte, Rest-Rasen): gültiges Blatt, unter 3 s ohne Browser", wohlgeformt(planG.svg) === "" && planG.eintraege.length === 300 && dauer < 3000, `${dauer.toFixed(0)} ms, ${(planG.svg.length / 1024).toFixed(0)} KB`);
const kaestenG = planG.etiketten.kaesten.map((k) => k.box);
pruefe("… auch dort überdecken sich die Etiketten nicht", kaestenG.every((a, i) => kaestenG.every((b, j) => i === j || !ueberlappen(a, b))), planG.etiketten.gesetzt.length + " gesetzt, " + planG.etiketten.weggelassen.length + " weggelassen");

console.log(`\nERGEBNIS: ${ok} von ${ok + bad} Prüfungen bestanden`);
process.exit(bad ? 1 : 0);
