// =========================================================================
// Grünriss – Planansicht: das Planblatt in die Seite hängen
// (ENTWURF für Schritt 3 – der dünne Teil mit DOM; das Rechnen steht in
// planblatt.js)
// -------------------------------------------------------------------------
// Diese Datei wird NUR beim Öffnen geladen – im Editor so:
//
//   const { zeigePlanblatt } = await import("./planansicht.js");
//   const ansicht = await zeigePlanblatt(behaelter, garten, { beimAntippen });
//
// Mit ihr kommen erst dann rough.js (Buntstift-Striche) und die Handschrift
// Caveat ins Spiel: Vite legt alles in ein eigenes Paket, das die Seite beim
// ersten „Plan ansehen“ nachlädt. Die Karte braucht davon nichts.
//
// Was sie tut:
//   - auf die Schriften warten (sonst stünden die Etiketten erst in einer
//     Ersatzschrift da und sprängen dann um),
//   - das Blatt so breit rechnen, wie der Behälter ist (dann haben die
//     Schriften genau ihre Größe), und hineinsetzen,
//   - einen Tipp auf das Blatt in Blatt-Bildpunkte umrechnen, das Objekt
//     darunter markieren und seinen Steckbrief melden,
//   - beim Drehen des Handys (andere Breite) neu zeichnen.
// Wie Steckbrief, Umschalter und Zoom aussehen, entscheidet die Oberfläche
// (siehe Entwurf „Bedienung“); hier gibt es nur Rückrufe und Schalter.
// =========================================================================

// Die Handschrift fürs Planblatt (OFL, liegt mit der App aus – kein fremder
// Server). Geist hat die App schon (main.js).
import "@fontsource-variable/caveat";
import { auswahlUmriss, erstellePlan, steckbriefVon, trefferBei } from "./planblatt.js";

// So lange wird höchstens auf die Schriften gewartet (Millisekunden); danach
// erscheint das Blatt trotzdem.
const SCHRIFT_WARTEN_MS = 2000;
// Ein Tipp darf so viele Bildpunkte neben einer Linie liegen (wie im Editor).
const TREFFER_PX = 10;

// Auf die Schriften warten (höchstens SCHRIFT_WARTEN_MS)
export async function schriftenBereit(stil) {
  if (typeof document === "undefined" || !document.fonts) return;
  const laden =
    stil === "sauber"
      ? [document.fonts.load('400 12px "Geist Variable"'), document.fonts.load('600 21px "Geist Variable"')]
      : [document.fonts.load('500 19px "Caveat Variable"'), document.fonts.load('700 34px "Caveat Variable"')];
  await Promise.race([Promise.all(laden).catch(() => {}), new Promise((fertig) => setTimeout(fertig, SCHRIFT_WARTEN_MS))]);
}

// Das Planblatt in „behaelter“ zeigen. optionen:
//   stil          "skizze" (Vorgabe) oder "sauber"
//   zoom          1 (Vorgabe): Blatt so breit wie der Behälter; 2 = doppelt
//                 so breit (mehr Platz für Etiketten, der Behälter rollt)
//   umgebung      Häuser der Nachbarn (siehe planblatt.js), freiwillig
//   beimAntippen  (steckbrief, eintrag) => …  – null, wenn daneben getippt
// Rückgabe: eine kleine Steuerung { plan, stil(neu), zoom(neu), neuZeichnen(),
//   schliessen() }.
export async function zeigePlanblatt(behaelter, garten, optionen = {}) {
  let stil = optionen.stil === "sauber" ? "sauber" : "skizze";
  let zoom = optionen.zoom || 1;
  let plan = null;
  let gezeichneteBreite = 0;

  async function zeichne() {
    await schriftenBereit(stil);
    const breite = Math.round(Math.max(320, behaelter.clientWidth || 360) * zoom);
    plan = erstellePlan(garten, { stil, breite, umgebung: optionen.umgebung });
    gezeichneteBreite = behaelter.clientWidth;
    behaelter.innerHTML = plan.svg;
    const svg = behaelter.querySelector("svg");
    // Das Blatt füllt die Breite; die Höhe ergibt sich aus dem Seitenverhältnis.
    svg.style.display = "block";
    svg.style.width = breite + "px";
    svg.style.maxWidth = zoom === 1 ? "100%" : "none";
    svg.style.height = "auto";
    svg.addEventListener("click", beimKlick);
    return plan;
  }

  // Ein Tipp: Bildschirm -> Blatt-Bildpunkte, Objekt suchen, markieren
  function beimKlick(ereignis) {
    const svg = ereignis.currentTarget;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(ereignis.clientX, ereignis.clientY).matrixTransform(matrix.inverse());
    const massstab = svg.getBoundingClientRect().width / plan.breite || 1;
    const eintrag = trefferBei(plan, [p.x, p.y], TREFFER_PX / massstab);
    const auswahl = svg.querySelector(".pb-auswahl");
    if (auswahl) auswahl.innerHTML = auswahlUmriss(eintrag);
    if (optionen.beimAntippen) optionen.beimAntippen(steckbriefVon(eintrag), eintrag);
  }

  // Andere Breite (Handy gedreht, Fenster verändert)? Dann neu zeichnen.
  let warten = null;
  const beobachter =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => {
          clearTimeout(warten);
          warten = setTimeout(() => {
            if (Math.abs(behaelter.clientWidth - gezeichneteBreite) > 40) zeichne();
          }, 200);
        })
      : null;
  if (beobachter) beobachter.observe(behaelter);

  await zeichne();
  return {
    get plan() {
      return plan;
    },
    async stil(neu) {
      stil = neu === "sauber" ? "sauber" : "skizze";
      return zeichne();
    },
    async zoom(neu) {
      zoom = Math.max(1, Math.min(4, neu || 1));
      return zeichne();
    },
    neuZeichnen: zeichne,
    schliessen() {
      if (beobachter) beobachter.disconnect();
      clearTimeout(warten);
      behaelter.innerHTML = "";
    },
  };
}
