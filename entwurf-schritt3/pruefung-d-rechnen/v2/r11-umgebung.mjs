// Prüfung D – r11: Verhalten bei Objekten zwischen 15 und 150 m (dort, wo
// die Mutanten m04/m07 überleben). Erfundenes Grundstück 30 m × 20 m:
//   A  Baum 40 m östlich der Grenze (ganz außerhalb der 15 m)
//   B  Zaun, der an der Grenze beginnt und 100 m nach Osten läuft
// Erwartet (Bauplan 3.3/P8): A nicht gezeichnet, gezählt, Satz im Fuß;
// B gezeichnet, Rahmen höchstens Grundstück + 15 m + 1 m. Nur lesen.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const B = await import(q("../../../tests/daten/plan-beispiele.mjs"));
const { bereinigeGarten } = await import(q("../../../src/gaerten.js"));
const G = B.ort(452600, 5744600);
const g = bereinigeGarten({ format: "gruenriss-garten", version: 5, id: "g-r11", name: "Umgebungsweg 1", geaendert: Date.UTC(2026, 11, 20),
  flurstuecke: [{ id: "R11", info: "", lage: "", amtlicheFlaeche: null, ring25832: G.ringUtm(B.R(0, 0, 30, 20)) }],
  objekte: [
    { id: "baum40", typ: "baum", art: "kreis", center: G.punkt(70, 10), radius: 3 },
    { id: "zaun100", typ: "zaun", art: "linie", coords: [G.punkt(30, 5), G.punkt(130, 5)] },
  ] });
const p = pd.planAusGarten(g);
const pk = p.grundstueck.flat(2), gx2 = Math.max(...pk.map((x) => x[0])), gx1 = Math.min(...pk.map((x) => x[0]));
console.log(`Objekte auf dem Blatt: ${p.objekte.map((o) => o.id).join(", ")}; ausserhalb = ${p.ausserhalb}`);
console.log(`Fuß: ${JSON.stringify(pd.fussVon(p))}`);
console.log(`Rahmen rechts ${p.rahmen.x2.toFixed(2)} m, Grundstück rechts ${gx2.toFixed(2)} m → ${(p.rahmen.x2 - gx2).toFixed(2)} m darüber (soll höchstens 16 m: 15 m Umgebung + 1 m Rand)`);
console.log(`Rahmen links ${p.rahmen.x1.toFixed(2)} m, Grundstück links ${gx1.toFixed(2)} m → ${(gx1 - p.rahmen.x1).toFixed(2)} m (Rand 1 m)`);
