// =========================================================================
// Vorschau-Seite des Planblatt-Entwurfs (nicht Teil der App)
// -------------------------------------------------------------------------
// Zeigt, wie der Editor die Planansicht öffnen würde: Erst der Knopf „Plan
// ansehen“ lädt planansicht.js nach (mit rough.js und der Handschrift).
// Für die Messungen stellt die Seite window.planMessung bereit.
// =========================================================================
import "@fontsource-variable/geist";
import { beispielGarten, beispielUmgebung, kleinerGarten, mittlererGarten, grosserGarten } from "../beispielgaerten.mjs";

const GAERTEN = {
  beispiel: () => ({ garten: beispielGarten(), umgebung: beispielUmgebung() }),
  klein: () => ({ garten: kleinerGarten() }),
  mittel: () => ({ garten: mittlererGarten() }),
  gross: () => ({ garten: grosserGarten(false) }),
  "gross-rest": () => ({ garten: grosserGarten(true) }),
};
const behaelter = document.getElementById("blatt");
const karte = document.getElementById("steckbrief");
const umschalter = document.querySelector(".umschalter");
let ansicht = null;
let stil = new URLSearchParams(location.search).get("stil") === "sauber" ? "sauber" : "skizze";

function zeigeSteckbrief(steckbrief) {
  if (!steckbrief) { karte.hidden = true; return; }
  karte.querySelector("h2").textContent = steckbrief.titel;
  const dl = karte.querySelector("dl");
  dl.replaceChildren();
  for (const [name, wert] of steckbrief.zeilen) {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = name;
    dd.textContent = wert;
    dl.append(dt, dd);
  }
  karte.hidden = false;
}

async function oeffne() {
  const wahl = GAERTEN[document.getElementById("garten").value]();
  const { zeigePlanblatt } = await import("../planansicht.js"); // erst jetzt geladen
  if (ansicht) ansicht.schliessen();
  ansicht = await zeigePlanblatt(behaelter, wahl.garten, { stil, umgebung: wahl.umgebung, beimAntippen: zeigeSteckbrief });
  umschalter.hidden = false;
  for (const b of umschalter.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.stil === stil));
  document.documentElement.dataset.fertig = stil + "-" + Date.now();
}
document.getElementById("oeffnen").addEventListener("click", oeffne);
document.getElementById("garten").addEventListener("change", () => ansicht && oeffne());
umschalter.addEventListener("click", async (e) => {
  const knopf = e.target.closest("button[data-stil]");
  if (!knopf || knopf.dataset.stil === stil) return;
  stil = knopf.dataset.stil;
  zeigeSteckbrief(null);
  await oeffne();
});
karte.querySelector(".zu").addEventListener("click", () => zeigeSteckbrief(null));

// Für die Messung (werkzeuge/rechenzeit.cjs): rechnen, einsetzen, malen –
// je Durchgang die Zeiten in Millisekunden.
// „ohneFilter“: die Skizze ohne Papier- und Stiftfilter einsetzen – zeigt,
// was die Filter beim Malen kosten.
window.planMessung = async (gartenName, messStil, breite, durchgaenge, ohneFilter = false) => {
  const { erstellePlan } = await import("../planblatt.js");
  const { schriftenBereit } = await import("../planansicht.js");
  await schriftenBereit(messStil);
  const wahl = GAERTEN[gartenName]();
  const ergebnisse = [];
  for (let i = 0; i < durchgaenge; i++) {
    const t0 = performance.now();
    const plan = erstellePlan(wahl.garten, { stil: messStil, breite, umgebung: wahl.umgebung });
    const t1 = performance.now();
    behaelter.innerHTML = ohneFilter ? plan.svg.replace(/ filter="url\([^)]*\)"/g, "") : plan.svg;
    behaelter.querySelector("svg").getBoundingClientRect(); // Aufbau erzwingen
    const t2 = performance.now();
    await new Promise((fertig) => requestAnimationFrame(() => requestAnimationFrame(fertig)));
    const t3 = performance.now();
    ergebnisse.push({ rechnen: t1 - t0, einsetzen: t2 - t1, malen: t3 - t2, kb: plan.svg.length / 1024, objekte: wahl.garten.objekte.length });
  }
  return ergebnisse;
};
window.planBereit = true;
