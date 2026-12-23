// =========================================================================
// Grünriss – Luftbild-Zeile in der Flächenbilanz: Flugdatum und Sommerbild
// -------------------------------------------------------------------------
// Solange der Editor offen ist, steht in der Flächenbilanz eine kleine
// Zeile: von wann das Luftbild ist, z. B. „Luftbild vom 27.02.2026 · ohne
// Laub“. Ist es nicht im Sommer aufgenommen, legt der Knopf „Sommerbild“
// das jüngste belaubte Luftbild aus dem Archiv des Landes über das aktuelle;
// ein zweiter Tipp nimmt es wieder weg. (Der Knopf heißt immer gleich; ob
// das Sommerbild zu sehen ist, zeigt sein grüner Rand – und für
// Vorlese-Programme „aria-pressed“.) Gibt es kein Sommerbild oder antwortet
// das Archiv nicht, steht das in einer kurzen Zeile darunter – das Datum
// des Luftbilds bleibt dabei stehen.
//
// Das Sommerbild ist eine eigene Ebene der Karte, direkt über dem aktuellen
// Luftbild. Beim Zurückschalten wird sie samt ihrer Quelle entfernt – dabei
// bricht die Karte auch Kacheln ab, die noch unterwegs sind. (Würde man
// stattdessen nur die Kacheln der einen Luftbild-Quelle austauschen, könnte
// eine verspätete Kachel des falschen Jahrgangs stehen bleiben.)
//
// Gefragt wird der Dienst erst, wenn ein Garten offen ist, das Archiv erst
// beim ersten Tipp auf „Sommerbild“. Die Antworten merkt sich die Zeile je
// Luftbild-Kachel des Landes (1 km × 1 km) – öffnet man denselben Garten
// noch einmal, fragt sie nicht neu. Gemerkt wird nur eine echte Antwort des
// Dienstes, keine Fehlermeldung. Beim Schließen des Editors zeigt die Karte
// wieder das aktuelle Luftbild.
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

// Name von Quelle und Ebene des Sommerbilds auf der Karte.
const SOMMERBILD = "nrw-dop-sommer";

// Geschützte Leerzeichen: „05.03.2026 · ohne Laub“ bricht nie mittendurch um
// (sonst stünde „Laub“ allein in der nächsten Zeile, oder der Punkt am Ende
// einer Zeile). Umbrechen kann die Zeile dann nur nach „Luftbild vom“.
const NBSP = "\u00a0";
const ungetrennt = (text) => text.replace(/ /g, NBSP);

// Die Hinweise unter der Zeile.
const HINWEIS_KEIN_SOMMERBILD = "Für diese Stelle gibt es kein Sommerbild.";
const HINWEIS_ARCHIV_FEHLT = "Sommerbild gerade nicht abrufbar.";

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

// Eine Antwort holen – mit Zeitgrenze. Rückgabe: der Text der Antwort. Nur
// eine echte Auskunft des Dienstes (GML, „msGMLOutput“) gilt; eine
// Fehlermeldung (sie kommt beim Kartendienst oft mit Status 200) oder eine
// abgeschnittene Antwort ist ein Fehler – sie wird nicht gemerkt, beim
// nächsten Mal fragt die App neu.
async function hole(adresse) {
  const abbruch = new AbortController();
  const uhr = setTimeout(() => abbruch.abort(), WARTEZEIT_MS);
  try {
    const antwort = await fetch(adresse, { signal: abbruch.signal });
    if (!antwort.ok) throw new Error("Status " + antwort.status);
    const text = await antwort.text();
    if (!/<msGMLOutput[\s>]/.test(text) || !/<\/msGMLOutput>/.test(text)) {
      throw new Error("Keine Auskunft des Dienstes");
    }
    return text;
  } finally {
    clearTimeout(uhr);
  }
}

// -------------------------------------------------------------------------
// Richtet die Zeile ein. „dienste“: die Adressen aus main.js –
//   ebene          die Ebene der Karte mit dem aktuellen Luftbild (das
//                  Sommerbild kommt direkt darüber)
//   quellenangabe  die Quellenangabe des Luftbilds
//   kachelnArchiv  (jahrgang) => Kachel-Adresse eines Jahrgangs im Archiv
//   infoAktuell    der Dienst des aktuellen Luftbilds (für das Flugdatum)
//   infoArchiv     der Dienst des Archivs (für die Sommerbilder)
// Rückgabe: { zeige(parcels), verberge() }.
// -------------------------------------------------------------------------
export function initLuftbildZeile(map, dienste) {
  const zeile = document.getElementById("luftbild");
  const elText = document.getElementById("luftbild-text");
  const knopf = document.getElementById("luftbild-sommer");
  const elHinweis = document.getElementById("luftbild-hinweis");

  // Gemerkte Antworten je Kachel: { aktuell: Datum|null, archiv: Liste }
  const gemerkt = new Map();
  let punkt = null; // Mitte des offenen Grundstücks (EPSG:25832)
  let sommerAn = false; // liegt gerade das Sommerbild über dem aktuellen?
  let aktuell = null; // Flugdatum des aktuellen Luftbilds
  // Jede neue Anzeige bekommt eine Nummer. Kommt eine Antwort erst, wenn
  // schon ein anderer Garten offen ist, gehört sie nicht mehr hierher.
  let nr = 0;

  // ---- das Sommerbild auf der Karte ----
  function entferneSommerbild() {
    if (map.getLayer(SOMMERBILD)) map.removeLayer(SOMMERBILD);
    if (map.getSource(SOMMERBILD)) map.removeSource(SOMMERBILD);
  }
  function zeigeSommerbild(jahrgang) {
    entferneSommerbild();
    map.addSource(SOMMERBILD, {
      type: "raster",
      tiles: [dienste.kachelnArchiv(jahrgang)],
      tileSize: 256,
      attribution: dienste.quellenangabe,
    });
    // Direkt über das aktuelle Luftbild – unter alles andere (die weiße
    // Abdeckung um das Grundstück, die Objekte, die Maße): also vor die
    // Ebene, die jetzt gleich über dem Luftbild liegt (gibt es keine, kommt
    // das Sommerbild ganz nach oben).
    const ebenen = map.getLayersOrder();
    const i = ebenen.indexOf(dienste.ebene);
    const darueber = i >= 0 && i + 1 < ebenen.length ? ebenen[i + 1] : undefined;
    map.addLayer({ id: SOMMERBILD, type: "raster", source: SOMMERBILD }, darueber);
  }

  // ---- die Zeile ----
  // text: was in der Zeile steht. knopfZustand: "an" (bedienbar), "aus"
  // (ausgegraut – solange das Sommerbild gesucht wird oder wenn es keines
  // gibt) oder null (kein Knopf). hinweis: eine kurze Meldung darunter.
  function schreibe(text, knopfZustand, hinweis = "") {
    elText.textContent = text;
    elHinweis.textContent = hinweis;
    elHinweis.hidden = !hinweis;
    knopf.hidden = knopfZustand === null;
    knopf.setAttribute("aria-disabled", knopfZustand === "aus" ? "true" : "false");
    knopf.setAttribute("aria-pressed", sommerAn ? "true" : "false");
  }
  const knopfAus = () => knopf.getAttribute("aria-disabled") === "true";

  // „Luftbild vom 05.03.2026 · ohne Laub“
  function textAktuell() {
    if (!aktuell) return "Luftbild: Flugdatum nicht abrufbar";
    const laub = laubText(aktuell);
    return `Luftbild vom ${ungetrennt(datumText(aktuell) + (laub ? " · " + laub : ""))}`;
  }

  // Die Zeile für das aktuelle Luftbild – mit Knopf „Sommerbild“, wenn das
  // Bild nicht ohnehin im Sommer aufgenommen ist.
  function schreibeAktuell(knopfZustand = "an", hinweis = "") {
    const mitKnopf = !!aktuell && !istSommer(aktuell);
    schreibe(textAktuell(), mitKnopf ? knopfZustand : null, hinweis);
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
    // Ausgegraut (es wird schon gesucht, oder es gibt kein Sommerbild): nichts tun.
    if (!punkt || knopfAus()) return;
    const meineNr = nr;
    // Sommerbild wieder weg: das aktuelle Luftbild liegt darunter bereit.
    if (sommerAn) {
      sommerAn = false;
      entferneSommerbild();
      schreibeAktuell();
      return;
    }
    // Das Sommerbild suchen und zeigen
    schreibe("Sommerbild wird gesucht …", "aus");
    try {
      const fluege = await frageArchiv(meineNr);
      if (meineNr !== nr) return;
      const sommerbild = juengstesSommerbild(fluege);
      if (!sommerbild) {
        // Das Datum bleibt stehen, der Knopf bleibt ausgegraut da.
        schreibeAktuell("aus", HINWEIS_KEIN_SOMMERBILD);
        return;
      }
      sommerAn = true;
      zeigeSommerbild(sommerbild.jahrgang);
      schreibe(`Sommerbild vom ${ungetrennt(datumText(sommerbild.datum) + " · mit Laub")}`, "an");
    } catch {
      if (meineNr !== nr) return;
      // Der Knopf bleibt bedienbar – für einen neuen Versuch.
      schreibeAktuell("an", HINWEIS_ARCHIV_FEHLT);
    }
  });

  return {
    // Die Zeile für einen geöffneten Garten zeigen und das Flugdatum holen.
    // Die Zeile ist sofort da (mit „wird abgefragt“) und gleich hoch wie mit
    // Knopf (siehe style.css): So ändert die Flächenbilanz ihre Höhe nicht,
    // wenn die Antwort kommt – das Grundstück wurde ja schon passend zu ihr
    // eingepasst.
    zeige(parcels) {
      const meineNr = ++nr;
      entferneSommerbild();
      sommerAn = false;
      aktuell = null;
      punkt = mitteIn25832(parcels);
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

    // Beim Schließen des Editors: wieder nur das aktuelle Luftbild.
    verberge() {
      nr++;
      entferneSommerbild();
      sommerAn = false;
      punkt = null;
    },
  };
}
