// =========================================================================
// Grünriss – Planansicht: Bedienung des Blatts (Entwurf) und der Nachbau
// von „Meine Gärten“ und Editor für die Vorschau
// -------------------------------------------------------------------------
// Das Blatt liegt als Ebene über der App (in der App: über Karte und
// Editor). Es ändert nichts am Garten und speichert nichts – nur die Wahl
// Skizze/Sauber merkt es sich (hier für die Sitzung).
//
// Bedienung:
//   - Zurück: Knopf oben links, Zurück-Geste/-Taste des Browsers (das Blatt
//     legt einen Eintrag im Verlauf an), am Rechner auch Esc.
//   - Zoomen und Verschieben: zwei Finger; ein Finger verschiebt. Am
//     Rechner Mausrad, ziehen, + und −. „Einpassen“ zeigt wieder alles.
//     Während der Geste wird nur das fertige Bild vergrößert (flüssig),
//     danach neu gezeichnet – Striche und Schrift sind dann wieder scharf
//     und so groß wie vorher; Etiketten, die vorher keinen Platz hatten,
//     erscheinen.
//   - Antippen: Steckbrief des Objekts (wie im Editor: das kleinste unter
//     dem Finger). Tipp daneben schließt ihn.
//   - Legende: am Handy auf Knopfdruck (Karte unten bzw. rechts), am
//     Rechner von Anfang an als Spalte rechts.
// =========================================================================

// -------------------------------------------------------------------------
// 0. Daten und kleine Hilfen
// -------------------------------------------------------------------------
const GAERTEN = VORSCHAU_DATEN.map((d) => d.garten);
const ZUSATZ = new Map(VORSCHAU_DATEN.map((d) => [d.garten.id, d.zusatz]));
const PLAENE = new Map();
function planVon(id) {
  if (!PLAENE.has(id)) {
    const garten = GAERTEN.find((g) => g.id === id);
    PLAENE.set(id, garten ? bereitePlanVor(garten, ZUSATZ.get(id)) : null);
  }
  return PLAENE.get(id);
}
const $ = (id) => document.getElementById(id);
// HTML-Element bauen: h("li", { class: "garten" }, kind1, "Text", …)
function h(tag, attrs = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v);
  for (const k of kinder) e.append(k);
  return e;
}
const amtlichText = (plan) => {
  const gerechnet = Math.round(plan.gesamtQm), amtlich = plan.amtlichQm;
  return Number.isFinite(amtlich) && Math.abs(amtlich - gerechnet) >= 1
    ? `${qmText(gerechnet)} · amtlich ${qmText(amtlich)}` : qmText(gerechnet);
};
// Anteil „noch offen“ – wie die Flächenbilanz (src/bilanz.js) in ganzen Prozent
function offenProzent(id, plan) {
  const b = ZUSATZ.get(id) && ZUSATZ.get(id).bilanz;
  const teil = b && b.teile ? b.teile.find((t) => t.id === "offen") : null;
  if (teil) return teil.prozent;
  return Math.round((100 * plan.offenQm) / Math.max(plan.gesamtQm, 1));
}

// Kurze Meldung (verschwindet von selbst)
const toastApp = h("div", { class: "toast", role: "status", style: "position:fixed;z-index:30", hidden: "" });
document.body.append(toastApp);
let meldungUhr = 0;
function meldung(text, ms = 2800) {
  const t = $("blatt").hidden ? toastApp : $("toast");
  for (const x of [toastApp, $("toast")]) x.hidden = true;
  t.textContent = text;
  t.hidden = false;
  clearTimeout(meldungUhr);
  meldungUhr = setTimeout(() => { t.hidden = true; }, ms);
}
document.addEventListener("click", (ev) => {
  if (ev.target.closest("[data-ohne-funktion]")) meldung("In der Vorschau ohne Funktion.");
});

// -------------------------------------------------------------------------
// 1. Verlauf: Start ↔ Editor ↔ Blatt (Zurück-Geste und -Taste schließen das
//    Blatt, statt die App zu verlassen)
// -------------------------------------------------------------------------
let eigenerVerlauf = null; // nur, falls der Browser-Verlauf gesperrt ist (eingebettet)
const urlVon = (z) => (z.ansicht === "blatt" ? `#plan-${z.id}${z.quelle === "editor" ? "-editor" : ""}`
  : z.ansicht === "editor" ? `#editor-${z.id}` : location.pathname + location.search);
function geheZu(z, ersetzen = false) {
  if (!eigenerVerlauf) {
    try { history[ersetzen ? "replaceState" : "pushState"](z, "", urlVon(z)); } catch (fehler) { eigenerVerlauf = [{ ansicht: "liste" }]; }
  }
  if (eigenerVerlauf) { if (ersetzen) eigenerVerlauf.pop(); eigenerVerlauf.push(z); }
  zeigeZustand(z);
}
function zurueck() {
  if (!eigenerVerlauf) { history.back(); return; }
  if (eigenerVerlauf.length > 1) eigenerVerlauf.pop();
  zeigeZustand(eigenerVerlauf[eigenerVerlauf.length - 1]);
}
window.addEventListener("popstate", (ev) => zeigeZustand(ev.state));
function zeigeZustand(z) {
  z = z && z.ansicht ? z : { ansicht: "liste" };
  if (z.ansicht === "blatt" && planVon(z.id)) {
    if (z.quelle === "editor") zeigeEditor(z.id); else zeigeStart();
    oeffneBlatt(z.id, z.quelle);
    return;
  }
  if (!$("blatt").hidden) schliesseBlatt();
  if (z.ansicht === "editor" && planVon(z.id)) zeigeEditor(z.id); else zeigeStart();
}

// -------------------------------------------------------------------------
// 2. Start: „Meine Gärten“ (Nachbau aus main.js) – neu: „Plan ansehen“
// -------------------------------------------------------------------------
function zeigeStart() {
  $("editor").hidden = true;
  $("start").hidden = false;
}
function fuelleGaertenListe() {
  const ul = $("gaerten-liste");
  ul.replaceChildren();
  for (const g of GAERTEN) {
    const plan = planVon(g.id);
    const anzahl = g.objekte.length;
    const info = [qmText(plan.gesamtQm), anzahl === 0 ? "noch leer" : anzahl === 1 ? "1 Objekt" : `${anzahl} Objekte`,
      "geändert am " + new Date(g.geaendert).toLocaleDateString("de-DE")].join(" · ");
    const oeffnen = h("button", { type: "button", class: "garten__oeffnen" }, h("div", { class: "garten__name" }, g.name), h("div", { class: "garten__info" }, info));
    oeffnen.addEventListener("click", () => geheZu({ ansicht: "editor", id: g.id }));
    const weiter = h("button", { type: "button", class: "garten__aktion garten__aktion--weiter" }, "Weiter planen");
    weiter.addEventListener("click", () => geheZu({ ansicht: "editor", id: g.id }));
    const planKnopf = h("button", { type: "button", class: "garten__aktion garten__aktion--plan", "data-garten": g.id }, "Plan ansehen");
    planKnopf.addEventListener("click", () => geheZu({ ansicht: "blatt", id: g.id, quelle: "liste" }));
    const sichern = h("button", { type: "button", class: "garten__aktion", "data-ohne-funktion": "" }, "Als Datei sichern");
    const loeschen = h("button", { type: "button", class: "garten__aktion garten__aktion--loeschen", "data-ohne-funktion": "" }, "Löschen");
    ul.append(h("li", { class: "garten" }, oeffnen, h("div", { class: "garten__aktionen" }, weiter, planKnopf, sichern, loeschen)));
  }
}

// -------------------------------------------------------------------------
// 3. Editor (vereinfachter Nachbau) – neu: „Plan ansehen“ neben „Schließen“
// -------------------------------------------------------------------------
// Farben wie in src/typen.js; der Nachbarbaum (Schritt 2) heller und gestrichelt
const EDITOR_FARBEN = {
  haus: ["#9aa0a6", "#6b7280"], gartenhaus: ["#b08968", "#8a6a4f"], gewaechshaus: ["#a9d6cf", "#79b3aa"],
  carport: ["#aab2bd", "#828c99"], garage: ["#7f8ea3", "#5b6878"], ueberdachung: ["#c8c3ba", "#9c958a"],
  stellplatz: ["#bfc3c7", "#9298a0"], terrasse: ["#caa472", "#a07d4e"], weg: ["#cdbb98", "#a3916f"],
  pool: ["#5bb0d8", "#2f8fbf"], beet: ["#caa6d6", "#9a6fb0"], rasen: ["#8cc06a", "#5fa03f"],
  baum: ["#3f9b46", "#2f7a34"], nachbarbaum: ["#9fd3a3", "#3f9b46"], hecke: ["#2e6b35", "#1f4d25"], zaun: ["#7a5a3c", "#5b422b"],
};
const CHIPS = ["haus", "gartenhaus", "gewaechshaus", "carport", "stellplatz", "terrasse", "weg", "pool", "beet", "rasen", "baum", "hecke", "zaun"];
let editorId = null;
function zeigeEditor(id) {
  editorId = id;
  const plan = planVon(id);
  $("start").hidden = true;
  $("editor").hidden = false;
  $("ed-name").textContent = plan.name;
  $("ed-flaeche").textContent = amtlichText(plan);
  const chips = $("ed-chips");
  if (!chips.childElementCount) {
    for (const t of CHIPS) chips.append(h("span", { class: "chip" }, h("span", { class: "chip__farbe", style: `background:${EDITOR_FARBEN[t][0]}` }), typName(t)));
  }
  // „Plan ansehen“ nur, wenn es etwas zu sehen gibt – im leeren Garten steht
  // dort „Automatisch erfassen“ (so stehen nie beide zugleich in der Zeile)
  const leer = plan.objekte.length === 0;
  $("ed-plan").hidden = leer;
  $("ed-auto").hidden = !leer;
  zeichneEditorKarte(plan);
}
function zeichneEditorKarte(plan) {
  const svg = $("ed-karte"), W = innerWidth, H = innerHeight;
  const oben = document.querySelector(".bilanz").getBoundingClientRect().bottom + 34;
  const unten = H - document.querySelector(".toolbar").getBoundingClientRect().top + 74;
  const u = plan.rahmen, bw = u.x2 - u.x1, bh = u.y2 - u.y1;
  const s = Math.max(0.5, Math.min((W - 60) / bw, (H - oben - unten) / bh));
  const ox = (W - bw * s) / 2 - u.x1 * s, oy = oben + (H - oben - unten - bh * s) / 2 + u.y2 * s;
  const a = macheAnsicht({ s, ox, oy });
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const defs = el("defs");
  defs.innerHTML = `<filter id="luftbild-ersatz" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse">
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="4" seed="7"/>
    <feColorMatrix values="0 0 0 0 0.33  0 0 0 0 0.40  0 0 0 0 0.27  0 0 0 0.55 0"/></filter>`;
  svg.append(defs);
  // „Luftbild-Ersatz“: das echte Luftbild kommt vom Geodienst (hier nicht)
  svg.append(el("rect", { x: 0, y: 0, width: W, height: H, fill: "#5d6b4c" }));
  svg.append(el("rect", { x: 0, y: 0, width: W, height: H, filter: "url(#luftbild-ersatz)" }));
  const reihe = plan.objekte.slice().sort((p, q) => (PLAN_TYPEN[p.typ]?.rang ?? 2) - (PLAN_TYPEN[q.typ]?.rang ?? 2) || (q.m.flaeche || 0) - (p.m.flaeche || 0));
  for (const o of reihe) {
    const [fuell, rand] = EDITOR_FARBEN[o.typ] || ["#ccc", "#999"];
    if (o.m.form) svg.append(el("path", { d: formPfad(o.m.form, a), fill: fuell, "fill-opacity": 0.6, stroke: rand, "stroke-width": 1.5, "fill-rule": "evenodd" }));
    else if (o.m.mitte) svg.append(el("circle", { cx: a.p(o.m.mitte)[0], cy: a.p(o.m.mitte)[1], r: a.m(o.m.radius), fill: fuell, "fill-opacity": o.typ === "nachbarbaum" ? 0.35 : 0.6, stroke: rand, "stroke-width": 1.5, "stroke-dasharray": o.typ === "nachbarbaum" ? "5 4" : null }));
    else if (o.m.punkte) svg.append(el("path", { d: pfadAus(o.m.punkte.map(a.p), false), fill: "none", stroke: fuell, "stroke-width": o.typ === "hecke" ? 7 : 3, "stroke-linecap": "round" }));
  }
  // außerhalb des Grundstücks weiß (wie in der App)
  svg.append(el("path", { d: `M0 0H${W}V${H}H0Z` + formPfad(plan.grundstueck, a), fill: "#fff", "fill-opacity": 0.92, "fill-rule": "evenodd" }));
  svg.append(el("path", { d: formPfad(plan.grundstueck, a), fill: "none", stroke: "#1f2937", "stroke-width": 2 }));
}
$("ed-plan").addEventListener("click", () => geheZu({ ansicht: "blatt", id: editorId, quelle: "editor" }));
$("ed-schliessen").addEventListener("click", () => zurueck());

// -------------------------------------------------------------------------
// 4. Das Blatt
// -------------------------------------------------------------------------
const B = {
  id: null, plan: null, quelle: "liste",
  stil: sessionStorage.getItem("vorschau:stil") === "sauber" ? "sauber" : "skizze",
  lage: "hochkant", breite: 0, hoehe: 0,
  frei: null, fit: null, ansicht: null, selbstVerschoben: false,
  wahl: null, legendeOffen: false, letzte: null,
  css: { k: 1, tx: 0, ty: 0 }, // vorläufige Vergrößerung während einer Geste
};
const RAND_ETIKETT = 26; // Platz für die Seitenlängen rund um das Grundstück
const S_HOECHSTENS_EINGEPASST = 60; // ein winziges Grundstück nicht riesig zeigen
const sMax = () => Math.max(B.fit.s * 6, 80); // so weit lässt sich hineinzoomen
const flaecheEl = $("blatt-flaeche");
const planSvg = $("plan");

// Hochkant (Handy), quer (Handy gedreht) oder breit (Rechner, Tablet quer)
function lageVon(b, hh) { if (b >= 900 && hh >= 560) return "breit"; return b > hh ? "quer" : "hochkant"; }
function setzeLage() {
  B.lage = lageVon(innerWidth, innerHeight);
  for (const l of ["hochkant", "quer", "breit"]) $("blatt").classList.toggle("lage-" + l, B.lage === l);
}

// Wo darf der Plan liegen? Rund um die Bedienelemente bleibt er frei.
function freierRahmen() {
  const W = B.breite, H = B.hoehe;
  const r = (e) => (e && !e.hidden && e.getClientRects().length ? e.getBoundingClientRect() : null);
  const kopf = r(document.querySelector(".blatt__kopf")), fuss = r(document.querySelector(".umschalter"));
  const legKnopf = r($("blatt-legende-knopf")), rand = r($("rand-info")), zoom = r(document.querySelector(".zoomknoepfe"));
  const legende = B.legendeOffen ? r($("blatt-legende")) : null;
  const f = { links: 10, rechts: 10, oben: 10, unten: 10 };
  if (B.lage === "hochkant") {
    f.oben = (kopf ? kopf.bottom : 60) + 4;
    f.unten = H - Math.min(...[fuss, legKnopf, rand].filter(Boolean).map((x) => x.top)) + 4;
  } else if (B.lage === "quer") {
    f.links = Math.max(kopf ? kopf.right : 0, fuss ? fuss.right : 0) + 6;
    f.rechts = W - Math.min(...[legKnopf, rand].filter(Boolean).map((x) => x.left)) + 6;
  } else {
    f.oben = Math.max(kopf ? kopf.bottom : 0, fuss ? fuss.bottom : 0) + 8;
    f.unten = H - Math.min(...[rand, zoom].filter(Boolean).map((x) => x.top)) + 8;
    f.links = 16;
    f.rechts = legende ? W - legende.left + 12 : 16;
  }
  return f;
}
// Das ganze Grundstück in den freien Rahmen einpassen
function passendeAnsicht() {
  const f = B.frei, u = B.plan.rahmen;
  const bw = Math.max(u.x2 - u.x1, 1), bh = Math.max(u.y2 - u.y1, 1);
  const vb = Math.max(B.breite - f.links - f.rechts - 2 * RAND_ETIKETT, 40);
  const vh = Math.max(B.hoehe - f.oben - f.unten - 2 * RAND_ETIKETT, 40);
  const s = Math.min(vb / bw, vh / bh, S_HOECHSTENS_EINGEPASST);
  return { s, ox: f.links + RAND_ETIKETT + (vb - bw * s) / 2 - u.x1 * s, oy: f.oben + RAND_ETIKETT + (vh - bh * s) / 2 + u.y2 * s };
}
// Grenzen: nicht kleiner als eingepasst, nicht größer als sMax, und die
// Bildmitte bleibt über dem Grundstück (man verliert den Plan nicht).
function begrenze(a) {
  if (a.s <= B.fit.s * 1.0005) return { ...B.fit, eingepasst: true };
  if (a.s > sMax()) {
    const s = sMax(), cx = B.breite / 2, cy = B.hoehe / 2;
    const mx = (cx - a.ox) / a.s, my = (a.oy - cy) / a.s;
    a = { s, ox: cx - mx * s, oy: cy + my * s };
  }
  const u = B.plan.rahmen, mitteX = (B.breite / 2 - a.ox) / a.s, mitteY = (a.oy - B.hoehe / 2) / a.s;
  const zx = Math.min(Math.max(mitteX, u.x1), u.x2), zy = Math.min(Math.max(mitteY, u.y1), u.y2);
  return { s: a.s, ox: a.ox - (zx - mitteX) * a.s, oy: a.oy + (zy - mitteY) * a.s, eingepasst: false };
}

function zeichne() {
  planSvg.style.transform = "";
  B.css = { k: 1, tx: 0, ty: 0 };
  const f = B.frei;
  B.letzte = zeichnePlan(planSvg, B.plan, {
    stil: B.stil, ansicht: B.ansicht, breite: B.breite, hoehe: B.hoehe,
    etikettRahmen: { x1: f.links, y1: f.oben, x2: B.breite - f.rechts, y2: B.hoehe - f.unten },
  });
  markiereAuswahl(planSvg, B.plan, B.ansicht, B.wahl);
  zeichneRandInfo();
  $("blatt-einpassen").hidden = !B.selbstVerschoben;
  $("blatt").dataset.gezeichnet = String((Number($("blatt").dataset.gezeichnet) || 0) + 1);
}

// Nordpfeil und Maßstab (der Maßstab passt sich dem Zoom an)
function zeichneRandInfo() {
  const svg = $("rand-svg"), s = B.ansicht.s;
  const L = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find((l) => l * s >= 52) || 500;
  const lpx = L * s, x0 = 40, breite = Math.ceil(x0 + lpx + 34), hoehe = 46;
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);
  svg.setAttribute("width", breite);
  svg.setAttribute("height", hoehe);
  const defs = el("defs");
  svg.append(defs);
  if (B.stil === "skizze") legeFilterAn(defs, [0, 0, breite, hoehe], "rand-");
  const st = macheStift(B.stil, svg, defs), sch = SCHRIFT[B.stil];
  const g = el("g", B.stil === "skizze" ? { filter: "url(#rand-buntstift)", style: "mix-blend-mode:multiply" } : {});
  svg.append(g);
  const nx = 16, ny = 30;
  g.append(st.form(kreisPfad(nx, ny, 11), { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.7, rau: 0.6, seed: 41 }));
  g.append(st.form(pfadAus([[nx, ny - 15], [nx + 7, ny + 9], [nx, ny + 4]]), { fuellung: FARBE.graphit, deckkraft: 0.9, flaechig: true, sauberDeckkraft: 0.85, strich: FARBE.graphit, staerke: 1, rau: 0.4, seed: 42 }));
  g.append(st.form(pfadAus([[nx, ny - 15], [nx - 7, ny + 9], [nx, ny + 4]]), { strich: FARBE.graphit, staerke: 1, strichDeckkraft: 0.85, rau: 0.4, seed: 43 }));
  const text = (t, x, y, anker, groesse) => {
    const e = el("text", { x, y, "text-anchor": anker, "font-family": sch.familie, "font-weight": 600, "font-size": groesse, fill: sch.farbe });
    e.textContent = t;
    svg.append(e);
  };
  text("N", nx, 12, "middle", B.stil === "skizze" ? 16 : 11);
  // Balken: zwei Hälften, die erste gefüllt
  const y = 26, hb = 6;
  for (const [i, von, bis] of [[0, 0, 0.5], [1, 0.5, 1]]) {
    const d = pfadAus([[x0 + von * lpx, y], [x0 + bis * lpx, y], [x0 + bis * lpx, y + hb], [x0 + von * lpx, y + hb]]);
    g.append(st.form(d, { fuellung: i ? undefined : FARBE.graphit, flaechig: true, deckkraft: 0.8, sauberDeckkraft: 0.8, strich: FARBE.graphit, staerke: 0.9, strichDeckkraft: 0.85, rau: 0.4, einfach: true, seed: 50 + i }));
  }
  const gr = B.stil === "skizze" ? 15 : 10.5;
  text("0", x0, y + hb + 13, "middle", gr);
  text(`${zahlDe(L, L % 1 ? 1 : 0)} m`, x0 + lpx, y + hb + 13, "middle", gr);
}

// --- Öffnen und Schließen ---------------------------------------------------
function oeffneBlatt(id, quelle) {
  const plan = planVon(id);
  B.id = id; B.plan = plan; B.quelle = quelle; B.wahl = null; B.selbstVerschoben = false;
  const blatt = $("blatt");
  blatt.hidden = false;
  setzeLage();
  blatt.classList.toggle("sauber", B.stil === "sauber");
  for (const b of document.querySelectorAll(".umschalter button")) b.setAttribute("aria-pressed", String(b.dataset.stil === B.stil));
  // Kopf: Name, darunter „Bestandsplan · Fläche · Anteil noch offen“
  $("blatt-name").textContent = plan.name;
  const leer = plan.objekte.length === 0, offen = offenProzent(id, plan);
  const unterzeile = $("blatt-unterzeile");
  unterzeile.replaceChildren(h("span", { class: "unterzeile__art" }, "Bestandsplan · "),
    [qmText(plan.gesamtQm), leer ? "noch leer" : offen > 0 ? `${offen} % noch offen` : null].filter(Boolean).join(" · "));
  // Offene Vorschläge aus Schritt 2: nicht im Plan – nur ein Hinweis
  const n = plan.vorschlaegeOffen;
  $("blatt-hinweis").hidden = n === 0;
  $("blatt-hinweis-text").textContent = n === 1 ? "1 Vorschlag noch nicht geprüft – nicht im Plan." : `${n} Vorschläge noch nicht geprüft – nicht im Plan.`;
  $("blatt-leer").hidden = !leer;
  planSvg.setAttribute("aria-label", `Bestandsplan ${plan.name}: ${plan.objekte.length === 1 ? "1 Objekt" : plan.objekte.length + " Objekte"}, ${qmText(plan.gesamtQm)}`);
  $("steckbrief").hidden = true;
  B.legendeOffen = B.lage === "breit";
  $("blatt-legende").hidden = !B.legendeOffen;
  $("blatt-legende-knopf").setAttribute("aria-expanded", String(B.legendeOffen));
  if (B.legendeOffen) fuelleLegende();
  B.breite = flaecheEl.clientWidth;
  B.hoehe = flaecheEl.clientHeight;
  B.frei = freierRahmen();
  B.fit = passendeAnsicht();
  B.ansicht = { ...B.fit };
  zeichne();
  if (matchMedia("(pointer: coarse)").matches && !sessionStorage.getItem("vorschau:zoomhinweis") && !leer) {
    sessionStorage.setItem("vorschau:zoomhinweis", "1");
    meldung("Mit zwei Fingern vergrößern", 2400);
  }
}
function schliesseBlatt() {
  $("blatt").hidden = true;
  $("toast").hidden = true;
  B.plan = null;
  B.wahl = null;
}
$("blatt-zurueck").addEventListener("click", () => zurueck());
// „Prüfen“ (offene Vorschläge) und „Weiter planen“ (leerer Garten): in den Editor
function zumEditor(text) {
  if (B.quelle === "editor") zurueck();
  else geheZu({ ansicht: "editor", id: B.id }, true);
  if (text) setTimeout(() => meldung(text), 50);
}
$("blatt-hinweis-knopf").addEventListener("click", () => zumEditor("In der App öffnet sich hier die Prüf-Karte (Schritt 2)."));
$("leer-knopf").addEventListener("click", () => zumEditor(""));

// --- Skizze / Sauber --------------------------------------------------------
function setzeStil(stil) {
  B.stil = stil;
  sessionStorage.setItem("vorschau:stil", stil);
  $("blatt").classList.toggle("sauber", stil === "sauber");
  for (const b of document.querySelectorAll(".umschalter button")) b.setAttribute("aria-pressed", String(b.dataset.stil === stil));
  // Der Kopf hat in „Sauber“ eine andere Schrift – Rahmen neu bestimmen
  B.frei = freierRahmen();
  B.fit = passendeAnsicht();
  if (!B.selbstVerschoben) B.ansicht = { ...B.fit };
  zeichne();
  if (B.legendeOffen) fuelleLegende();
  if (B.wahl) zeichneSymbol($("steckbrief-symbol"), symbolTypVon(B.wahl), B.stil, 40, 28);
}
document.querySelector(".umschalter").addEventListener("click", (ev) => {
  const knopf = ev.target.closest("button[data-stil]");
  if (knopf && knopf.dataset.stil !== B.stil) setzeStil(knopf.dataset.stil);
});

// --- Legende ----------------------------------------------------------------
function fuelleLegende() {
  const ul = $("legende-liste");
  ul.replaceChildren();
  legendeVon(B.plan, true).forEach((e, i) => {
    const svg = document.createElementNS(NS, "svg");
    svg.id = "leg-" + i;
    svg.setAttribute("aria-hidden", "true");
    const li = h("li", {}, svg, h("span", {}, e.text));
    ul.append(li);
    zeichneSymbol(svg, e.typ, B.stil, 44, 30);
  });
}
function setzeLegende(offen) {
  B.legendeOffen = offen;
  $("blatt-legende").hidden = !offen;
  $("blatt-legende-knopf").setAttribute("aria-expanded", String(offen));
  if (offen) {
    fuelleLegende();
    if (B.lage === "hochkant") schliesseSteckbrief();
  }
  // Am Rechner ist die Legende eine Spalte: der Plan rückt und passt sich ein
  if (B.lage === "breit") {
    B.frei = freierRahmen();
    B.fit = passendeAnsicht();
    if (!B.selbstVerschoben) B.ansicht = { ...B.fit };
    zeichne();
  }
}
$("blatt-legende-knopf").addEventListener("click", () => setzeLegende(!B.legendeOffen));
$("legende-zu").addEventListener("click", () => setzeLegende(false));

// --- Steckbrief ---------------------------------------------------------------
const symbolTypVon = (o) => (o.typ === "offen" ? "offen" : o.typ);
function zeigeSteckbrief(o) {
  B.wahl = o;
  const sb = steckbriefVon(o);
  $("steckbrief-titel").textContent = sb.titel;
  $("steckbrief-typ").textContent = sb.typ;
  $("steckbrief-typ").hidden = !sb.typ;
  const dl = $("steckbrief-angaben");
  dl.replaceChildren();
  for (const [k, v] of sb.zeilen) {
    if (k) dl.append(h("dt", {}, k), h("dd", {}, v));
    else dl.append(h("dd", { class: "ganz" }, v));
  }
  zeichneSymbol($("steckbrief-symbol"), symbolTypVon(o), B.stil, 40, 28);
  if (B.lage === "hochkant" && B.legendeOffen) { B.legendeOffen = false; $("blatt-legende").hidden = true; $("blatt-legende-knopf").setAttribute("aria-expanded", "false"); }
  $("steckbrief").hidden = false;
  markiereAuswahl(planSvg, B.plan, B.ansicht, o);
  sichtbarMachen(o);
}
function schliesseSteckbrief() {
  B.wahl = null;
  $("steckbrief").hidden = true;
  markiereAuswahl(planSvg, B.plan, B.ansicht, null);
}
// Liegt das gewählte Objekt unter der Karte, rückt der Plan ein Stück hoch
function sichtbarMachen(o) {
  if (B.lage !== "hochkant") return;
  const karte = $("steckbrief").getBoundingClientRect();
  const u = o.m.umriss || umrissVon(o.m.form.flat(2));
  const [, cy] = macheAnsicht(B.ansicht).p([(u.x1 + u.x2) / 2, (u.y1 + u.y2) / 2]);
  const ziel = karte.top - 36;
  if (cy > ziel) {
    B.ansicht = { ...B.ansicht, oy: B.ansicht.oy - (cy - ziel) };
    B.selbstVerschoben = true;
    zeichne();
  }
}
$("steckbrief-zu").addEventListener("click", () => schliesseSteckbrief());

// --- Zoomen und Verschieben -------------------------------------------------------
function setzeCss(k, tx, ty) {
  B.css = { k, tx, ty };
  planSvg.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
}
// Faktor so begrenzen, dass der Maßstab im erlaubten Bereich bleibt (in der
// Geste darf er etwas über die Grenzen hinaus – danach federt er zurück)
function grenzeK(k) {
  const s = B.ansicht.s * k;
  return Math.min(Math.max(s, B.fit.s * 0.85), sMax() * 1.15) / B.ansicht.s;
}
function uebernehmeCss() {
  const { k, tx, ty } = B.css;
  const a = begrenze({ s: B.ansicht.s * k, ox: k * B.ansicht.ox + tx, oy: k * B.ansicht.oy + ty });
  B.selbstVerschoben = !a.eingepasst;
  B.ansicht = { s: a.s, ox: a.ox, oy: a.oy };
  zeichne();
}
function zoomUm(faktor, mx = B.breite / 2, my = B.hoehe / 2) {
  const k = grenzeK(faktor);
  setzeCss(k, mx - k * mx, my - k * my);
  uebernehmeCss();
}
function einpassen() {
  B.selbstVerschoben = false;
  B.ansicht = { ...B.fit };
  zeichne();
}
$("blatt-einpassen").addEventListener("click", einpassen);
$("zoom-rein").addEventListener("click", () => zoomUm(1.6));
$("zoom-raus").addEventListener("click", () => zoomUm(1 / 1.6));

// Finger, Maus und Stift (Pointer-Ereignisse)
const zeiger = new Map();
let geste = null;
const SCHWELLE = { touch: 8, pen: 5, mouse: 3 }; // ab so vielen Bildpunkten ist es ein Zug
flaecheEl.addEventListener("pointerdown", (ev) => {
  if (ev.pointerType === "mouse" && ev.button !== 0) return;
  flaecheEl.setPointerCapture(ev.pointerId);
  zeiger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (zeiger.size === 1) {
    geste = { art: "tipp", typ: ev.pointerType, x0: ev.clientX, y0: ev.clientY, t0: performance.now(), ...basis() };
  } else if (zeiger.size === 2) {
    const [p, q] = [...zeiger.values()];
    geste = { art: "zwei", d0: Math.hypot(q.x - p.x, q.y - p.y) || 1, m0: [(p.x + q.x) / 2, (p.y + q.y) / 2], ...basis() };
  }
});
const basis = () => ({ k0: B.css.k, tx0: B.css.tx, ty0: B.css.ty });
flaecheEl.addEventListener("pointermove", (ev) => {
  if (!zeiger.has(ev.pointerId) || !geste) return;
  zeiger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  if (geste.art === "zwei" && zeiger.size >= 2) {
    const [p, q] = [...zeiger.values()];
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, m = [(p.x + q.x) / 2, (p.y + q.y) / 2];
    const k = grenzeK((geste.k0 * d) / geste.d0);
    // Der Punkt unter der Anfangsmitte bleibt unter der Mitte der Finger
    const qx = (geste.m0[0] - geste.tx0) / geste.k0, qy = (geste.m0[1] - geste.ty0) / geste.k0;
    setzeCss(k, m[0] - k * qx, m[1] - k * qy);
    flaecheEl.classList.add("zieht");
  } else if (zeiger.size === 1 && geste.art !== "zwei") {
    const dx = ev.clientX - geste.x0, dy = ev.clientY - geste.y0;
    if (geste.art === "tipp" && Math.hypot(dx, dy) >= (SCHWELLE[geste.typ] || 6)) geste.art = "ziehen";
    if (geste.art === "ziehen") { setzeCss(geste.k0, geste.tx0 + dx, geste.ty0 + dy); flaecheEl.classList.add("zieht"); }
  }
});
function zeigerEnde(ev, abgebrochen) {
  if (!zeiger.has(ev.pointerId)) return;
  zeiger.delete(ev.pointerId);
  if (!geste) return;
  if (geste.art === "zwei" && zeiger.size === 1) {
    // ein Finger bleibt liegen: mit ihm weiter verschieben
    const [p] = [...zeiger.values()];
    geste = { art: "ziehen", typ: "touch", x0: p.x, y0: p.y, ...basis() };
    return;
  }
  if (zeiger.size > 0) return;
  const g = geste;
  geste = null;
  flaecheEl.classList.remove("zieht");
  if (g.art === "tipp") { if (!abgebrochen && performance.now() - g.t0 < 700) tippe(ev.clientX, ev.clientY); }
  else uebernehmeCss();
}
flaecheEl.addEventListener("pointerup", (ev) => zeigerEnde(ev, false));
flaecheEl.addEventListener("pointercancel", (ev) => zeigerEnde(ev, true));
// Mausrad (am Trackpad auch das Aufziehen mit zwei Fingern: ctrlKey)
let radUhr = 0;
flaecheEl.addEventListener("wheel", (ev) => {
  ev.preventDefault();
  const faktor = Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.012 : 0.0018));
  const k = grenzeK(B.css.k * faktor), f = k / B.css.k;
  setzeCss(k, ev.clientX - f * (ev.clientX - B.css.tx), ev.clientY - f * (ev.clientY - B.css.ty));
  clearTimeout(radUhr);
  radUhr = setTimeout(uebernehmeCss, 160);
}, { passive: false });
// Ein Tipp: was liegt dort? (Bildpunkt -> Meter, wie im Editor das kleinste)
function tippe(x, y) {
  const q = [(x - B.css.tx) / B.css.k, (y - B.css.ty) / B.css.k];
  const p = macheAnsicht(B.ansicht).zuMeter(q);
  const o = trefferBei(B.plan, p, 14 / B.ansicht.s);
  if (o) zeigeSteckbrief(o); else schliesseSteckbrief();
}

// Tasten (Rechner): Esc schließt erst den Steckbrief, dann das Blatt; + und − zoomen
document.addEventListener("keydown", (ev) => {
  if ($("blatt").hidden) return;
  if (ev.key === "Escape") {
    if (!$("steckbrief").hidden) schliesseSteckbrief();
    else if (B.legendeOffen && B.lage !== "breit") setzeLegende(false);
    else zurueck();
  } else if (ev.key === "+" || ev.key === "=") zoomUm(1.6);
  else if (ev.key === "-") zoomUm(1 / 1.6);
});

// Fenstergröße/Drehen: neu einpassen – außer man hat selbst verschoben
// (dann bleibt die Mitte, wie im Editor)
let groesseUhr = 0;
addEventListener("resize", () => { clearTimeout(groesseUhr); groesseUhr = setTimeout(nachGroessenwechsel, 120); });
function nachGroessenwechsel() {
  if (!$("editor").hidden && editorId) zeichneEditorKarte(planVon(editorId));
  if ($("blatt").hidden || !B.plan) return;
  const mitte = macheAnsicht(B.ansicht).zuMeter([B.breite / 2, B.hoehe / 2]);
  const vorher = B.lage;
  setzeLage();
  if (B.lage !== vorher) {
    // Legende: am Rechner als Spalte offen, am Handy zu (Karte würde den Plan verdecken)
    B.legendeOffen = B.lage === "breit";
    $("blatt-legende").hidden = !B.legendeOffen;
    $("blatt-legende-knopf").setAttribute("aria-expanded", String(B.legendeOffen));
    if (B.legendeOffen) fuelleLegende();
  }
  B.breite = flaecheEl.clientWidth;
  B.hoehe = flaecheEl.clientHeight;
  B.frei = freierRahmen();
  B.fit = passendeAnsicht();
  if (!B.selbstVerschoben) B.ansicht = { ...B.fit };
  else {
    const s = Math.max(B.ansicht.s, B.fit.s);
    B.ansicht = { s, ox: B.breite / 2 - mitte[0] * s, oy: B.hoehe / 2 + mitte[1] * s };
  }
  zeichne();
}

// -------------------------------------------------------------------------
// 5. Prüfhilfe für die automatischen Prüfungen (werkzeuge/pruefe-attrappe.mjs)
// -------------------------------------------------------------------------
window.vorschau = {
  oeffne: (id, quelle = "liste") => geheZu({ ansicht: "blatt", id, quelle }),
  stil: setzeStil,
  legende: setzeLegende,
  einpassen,
  zoome: zoomUm,
  waehle: (id) => { const o = B.plan.objekte.find((x) => x.id === id); if (o) zeigeSteckbrief(o); return !!o; },
  // Bildschirmpunkt eines Objekts (Mitte; bei Linien die Mitte des ersten Stücks)
  punktVon: (id) => {
    const o = B.plan.objekte.find((x) => x.id === id);
    if (!o) return null;
    const a = macheAnsicht(B.ansicht);
    if (o.m.mitte) return a.p(o.m.mitte);
    if (o.m.punkte) return a.p([(o.m.punkte[0][0] + o.m.punkte[1][0]) / 2, (o.m.punkte[0][1] + o.m.punkte[1][1]) / 2]);
    const ep = etikettPunkt(o.m.form[0]);
    return a.p(ep ? ep.p : mitteVon(o.m.form[0][0]));
  },
  zustand: () => {
    if (!B.plan) return null;
    const a = macheAnsicht(B.ansicht), u = B.plan.rahmen;
    const [x1, y1] = a.p([u.x1, u.y2]), [x2, y2] = a.p([u.x2, u.y1]);
    return { lage: B.lage, stil: B.stil, ansicht: B.ansicht, fit: B.fit, frei: B.frei, selbstVerschoben: B.selbstVerschoben,
      wahl: B.wahl ? B.wahl.id || B.wahl.typ : null, legende: B.legendeOffen, zeichnung: B.letzte,
      grundstueckPx: { x1, y1, x2, y2 }, breite: B.breite, hoehe: B.hoehe };
  },
  // Dauer bis zum fertigen Bild (Zeichnen + Darstellen, bis zum übernächsten Bild)
  misseBild: async (n = 5) => {
    const zeiten = [];
    for (let i = 0; i < n; i++) {
      const t = performance.now();
      zeichne();
      await new Promise((weiter) => requestAnimationFrame(() => requestAnimationFrame(weiter)));
      zeiten.push(performance.now() - t);
    }
    zeiten.sort((p, q) => p - q);
    return { median: zeiten[Math.floor(n / 2)], min: zeiten[0], max: zeiten[n - 1] };
  },
  // Mittlere Dauer des Zeichnens (ms) bei n Durchgängen
  misseZeichnen: (n = 5) => {
    const zeiten = [];
    for (let i = 0; i < n; i++) { const t = performance.now(); zeichne(); zeiten.push(performance.now() - t); }
    zeiten.sort((p, q) => p - q);
    return { median: zeiten[Math.floor(n / 2)], min: zeiten[0], max: zeiten[n - 1] };
  },
};

// -------------------------------------------------------------------------
// 6. Start: erst wenn die Schriften da sind (Etiketten werden vermessen)
// -------------------------------------------------------------------------
(async () => {
  await Promise.all([
    document.fonts.load('520 20px "Caveat Variable"'), document.fonts.load('700 20px "Caveat Variable"'),
    document.fonts.load('400 14px "Geist Variable"'), document.fonts.load('600 14px "Geist Variable"'),
  ]).catch(() => {});
  fuelleGaertenListe();
  const ziel = location.hash;
  try { history.replaceState({ ansicht: "liste" }, "", location.pathname + location.search); }
  catch (fehler) { eigenerVerlauf = [{ ansicht: "liste" }]; }
  let m;
  if ((m = /^#plan-(g-[\w-]+?)(-editor)?$/.exec(ziel)) && planVon(m[1])) {
    if (m[2]) geheZu({ ansicht: "editor", id: m[1] });
    geheZu({ ansicht: "blatt", id: m[1], quelle: m[2] ? "editor" : "liste" });
  } else if ((m = /^#editor-(g-[\w-]+)$/.exec(ziel)) && planVon(m[1])) {
    geheZu({ ansicht: "editor", id: m[1] });
  } else {
    zeigeZustand({ ansicht: "liste" });
  }
  document.documentElement.dataset.bereit = "1";
})();
