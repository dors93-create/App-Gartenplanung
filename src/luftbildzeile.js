// =========================================================================
// Grünriss – Luftbild-Zeile in der Flächenbilanz: Flugdatum und Sommerbild
// -------------------------------------------------------------------------
// Solange der Editor offen ist, steht oben in der Flächenbilanz eine kleine
// Zeile: von wann das Luftbild ist, z. B. „Luftbild vom 27.02.2026 · ohne
// Laub“. Ist es nicht im Sommer aufgenommen, holt ein Knopf „Sommerbild“
// das jüngste belaubte Luftbild aus dem Archiv des Landes auf die Karte;
// ein zweiter Tipp („Aktuelles Luftbild“) zeigt wieder das aktuelle.
//
// Gefragt wird der Dienst erst, wenn ein Garten offen ist, das Archiv erst
// beim ersten Tipp auf „Sommerbild“. Die Antworten merkt sich die Zeile je
// Luftbild-Kachel des Landes (1 km × 1 km) – öffnet man denselben Garten
// noch einmal, fragt sie nicht neu. Beim Schließen des Editors zeigt die
// Karte wieder das aktuelle Luftbild.
//
// Das Rechnen (Anfragen bauen, Antworten lesen) steht in luftbild.js.
// =========================================================================

import {
  EBENE_INFO_AKTUELL,
  EBENE_INFO_ARCHIV,
  infoAdresse,
  leseFluege,
  aktuellesFlugdatum,
  juengstesSommerbild,
  istSommer,
  datumText,
  laubText,
} from "./luftbild.js";

// So lange (Millisekunden) warten wir höchstens auf eine Antwort.
const WARTEZEIT_MS = 15000;

// Die Mitte des Grundstücks in Metern (EPSG:25832): die Mitte des Rahmens
// um alle Flurstücke – oder null, wenn kein Umriss bekannt ist.
function mitteIn25832(parcels) {
  let minO = Infinity, minN = Infinity, maxO = -Infinity, maxN = -Infinity;
  for (const p of parcels || []) {
    for (const [o, n] of p.ring25832 || []) {
      if (o < minO) minO = o;
      if (n < minN) minN = n;
      if (o > maxO) maxO = o;
      if (n > maxN) maxN = n;
    }
  }
  return Number.isFinite(minO) ? [(minO + maxO) / 2, (minN + maxN) / 2] : null;
}

// Die Kachel des Landes (1 km × 1 km), in der ein Punkt liegt – als Schlüssel
// für die gemerkten Antworten.
const kachelVon = ([o, n]) => `${Math.floor(o / 1000)}_${Math.floor(n / 1000)}`;

// Eine Antwort holen – mit Zeitgrenze. Rückgabe: der Text der Antwort.
async function hole(adresse) {
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), WARTEZEIT_MS);
  try {
    const antwort = await fetch(adresse, { signal: abbruch.signal });
    if (!antwort.ok) throw new Error("Status " + antwort.status);
    return await antwort.text();
  } finally {
    clearTimeout(uhr);
  }
}

// -------------------------------------------------------------------------
// Richtet die Zeile ein. „dienste“: die Adressen aus main.js –
//   quelle         die Raster-Quelle der Karte mit dem Luftbild
//   kachelnAktuell die Kachel-Adresse des aktuellen Luftbilds
//   kachelnArchiv  (jahrgang) => Kachel-Adresse eines Jahrgangs im Archiv
//   infoAktuell    der Dienst des aktuellen Luftbilds (für das Flugdatum)
//   infoArchiv     der Dienst des Archivs (für die Sommerbilder)
// Rückgabe: { zeige(parcels), verberge() }.
// -------------------------------------------------------------------------
export function initLuftbildZeile(map, dienste) {
  const zeile = document.getElementById("luftbild");
  const elText = document.getElementById("luftbild-text");
  const knopf = document.getElementById("luftbild-sommer");

  // Gemerkte Antworten je Kachel: { aktuell: Datum|null, archiv: Liste }
  const gemerkt = new Map();
  let punkt = null; // Mitte des offenen Grundstücks (EPSG:25832)
  let sommerAn = false; // zeigt die Karte gerade das Sommerbild?
  let sommerbild = null; // { datum, jahrgang } des angezeigten Sommerbilds
  let aktuell = null; // Flugdatum des aktuellen Luftbilds
  // Jede neue Anzeige bekommt eine Nummer. Kommt eine Antwort erst, wenn
  // schon ein anderer Garten offen ist, gehört sie nicht mehr hierher.
  let nr = 0;

  // Welches Luftbild die Karte zeigen soll.
  function zeigeAufKarte(kacheln) {
    const quelle = map.getSource(dienste.quelle);
    if (quelle && typeof quelle.setTiles === "function") quelle.setTiles([kacheln]);
  }

  function schreibe(text, knopfText) {
    elText.textContent = text;
    knopf.hidden = !knopfText;
    if (knopfText) knopf.textContent = knopfText;
    knopf.setAttribute("aria-pressed", sommerAn ? "true" : "false");
  }

  // Die Zeile für das aktuelle Luftbild: Datum, Laub, Knopf „Sommerbild“
  // (nur, wenn das Bild nicht ohnehin im Sommer aufgenommen ist).
  function schreibeAktuell() {
    if (!aktuell) {
      schreibe("Luftbild: Flugdatum nicht abrufbar", null);
      return;
    }
    const laub = laubText(aktuell);
    schreibe(
      `Luftbild vom ${datumText(aktuell)}` + (laub ? ` · ${laub}` : ""),
      istSommer(aktuell) ? null : "Sommerbild",
    );
  }

  // Das Flugdatum des aktuellen Luftbilds holen (oder aus dem Gedächtnis).
  async function frageAktuell(meineNr) {
    const kachel = kachelVon(punkt);
    const bekannt = gemerkt.get(kachel);
    if (bekannt && "aktuell" in bekannt) return bekannt.aktuell;
    const text = await hole(infoAdresse(dienste.infoAktuell, EBENE_INFO_AKTUELL, punkt, 5));
    const datum = aktuellesFlugdatum(leseFluege(text));
    if (meineNr === nr) gemerkt.set(kachel, { ...(gemerkt.get(kachel) || {}), aktuell: datum });
    return datum;
  }

  // Die Flüge im Archiv holen (oder aus dem Gedächtnis).
  async function frageArchiv(meineNr) {
    const kachel = kachelVon(punkt);
    const bekannt = gemerkt.get(kachel);
    if (bekannt && bekannt.archiv) return bekannt.archiv;
    const text = await hole(infoAdresse(dienste.infoArchiv, EBENE_INFO_ARCHIV, punkt, 100));
    const fluege = leseFluege(text);
    if (meineNr === nr) gemerkt.set(kachel, { ...(gemerkt.get(kachel) || {}), archiv: fluege });
    return fluege;
  }

  knopf.addEventListener("click", async () => {
    if (!punkt) return;
    const meineNr = nr;
    // Zurück zum aktuellen Luftbild
    if (sommerAn) {
      sommerAn = false;
      zeigeAufKarte(dienste.kachelnAktuell);
      schreibeAktuell();
      return;
    }
    // Das Sommerbild suchen und zeigen
    knopf.disabled = true;
    elText.textContent = "Sommerbild wird gesucht …";
    try {
      const fluege = await frageArchiv(meineNr);
      if (meineNr !== nr) return;
      sommerbild = juengstesSommerbild(fluege);
      if (!sommerbild) {
        schreibe("Für diese Stelle gibt es kein Sommerbild.", null);
        return;
      }
      sommerAn = true;
      zeigeAufKarte(dienste.kachelnArchiv(sommerbild.jahrgang));
      schreibe(
        `Sommerbild vom ${datumText(sommerbild.datum)} · mit Laub`,
        "Aktuelles Luftbild",
      );
    } catch {
      if (meineNr !== nr) return;
      schreibeAktuell();
      elText.textContent = "Sommerbild gerade nicht abrufbar.";
    } finally {
      if (meineNr === nr) knopf.disabled = false;
    }
  });

  return {
    // Die Zeile für einen geöffneten Garten zeigen und das Flugdatum holen.
    // Die Zeile ist sofort da (mit „wird abgefragt“): So ändert die
    // Flächenbilanz ihre Höhe nicht mehr, wenn die Antwort kommt – das
    // Grundstück wurde ja schon passend zu ihr eingepasst.
    zeige(parcels) {
      const meineNr = ++nr;
      if (sommerAn) zeigeAufKarte(dienste.kachelnAktuell);
      sommerAn = false;
      sommerbild = null;
      aktuell = null;
      punkt = mitteIn25832(parcels);
      knopf.disabled = false;
      zeile.hidden = false;
      if (!punkt) {
        schreibeAktuell();
        return;
      }
      schreibe("Luftbild: Flugdatum wird abgefragt …", null);
      frageAktuell(meineNr)
        .then((datum) => {
          if (meineNr !== nr) return;
          aktuell = datum;
          schreibeAktuell();
        })
        .catch(() => {
          if (meineNr !== nr) return;
          aktuell = null;
          schreibeAktuell();
        });
    },

    // Beim Schließen des Editors: wieder das aktuelle Luftbild.
    verberge() {
      nr++;
      if (sommerAn) zeigeAufKarte(dienste.kachelnAktuell);
      sommerAn = false;
      sommerbild = null;
      punkt = null;
      knopf.disabled = false;
    },
  };
}
