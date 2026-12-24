// Prüfung D – r7b: Das Gartenhaus, das kein (fast) Rechteck ist, wird mit
// PLAN_TYPEN.gartenhaus.mittel gefüllt (symbolGartenhaus), nicht mit „hell“
// – Z12 rechnet nur mit „hell“. Kleinster ΔE00 (8 Sichten wie Z12) dieser
// Füllung gegen jeden anderen Flächen-Typ. Nur lesen.
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
const q = (p) => new URL(p, import.meta.url).href;
const pd = await import(q("../../../src/plandaten.js"));
const pb = await import(q("../../../src/planblatt.js"));
const src = (await import("node:fs")).readFileSync(new URL("./r7-datenfarben.mjs", import.meta.url), "utf8");
// Farbrechnung aus r7 übernehmen (gleicher Text)
const teil = src.slice(src.indexOf("const hex ="), src.indexOf("const papier ="));
const f = new Function(teil + "\nreturn { hex, mische, MACHADO, sicht, lab, de2000 };")();
const papier = pd.STANDARD.papier.sauber;
const gh = pb.PLAN_TYPEN.gartenhaus;
const farbe = (hell, dk, fassung) => (fassung === "grundton" ? f.hex(hell) : f.mische(hell, papier, dk));
for (const [typ, t] of Object.entries(pb.PLAN_TYPEN)) {
  if (typ === "gartenhaus" || ["baum", "nachbarbaum", "hecke", "zaun"].includes(typ)) continue;
  let d = Infinity, wo = "";
  for (const fassung of ["grundton", "sauber"]) for (const art of Object.keys(f.MACHADO)) {
    const x = f.de2000(f.lab(f.sicht(farbe(gh.mittel, gh.sauberDeckkraft, fassung), art)), f.lab(f.sicht(farbe(t.hell, t.sauberDeckkraft, fassung), art)));
    if (x < d) [d, wo] = [x, `${fassung}, ${art}`];
  }
  if (d < 10) console.log(`Gartenhaus (nicht rechteckig, Füllung ${gh.mittel}) / ${typ}: ΔE00 ${d.toFixed(1)} (${wo})`);
}
