// =========================================================================
// Grünriss – Flächenbilanz (die Karte oben im Editor)
// -------------------------------------------------------------------------
// Solange der Editor offen ist, zeigt oben eine kleine Karte, wie sich das
// Grundstück aufteilt:
//
//   Kopf      Name des Gartens und Grundstücksfläche – zugleich der Knopf,
//             der die Einzelheiten auf- und zuklappt (zugeklappt und mit
//             Sommerbild steht vor der Fläche „Sommerbild 2024 ·“, siehe
//             luftbildzeile.js)
//   Balken    ein schmaler, unterteilter Balken: je Gruppe ein Stück, so
//             breit wie ihr Anteil (ohne Beschriftung – die Zahlen stehen
//             direkt darunter)
//   Liste     je Gruppe eine Zeile: Farbfeld, Name, m² und Prozent
//   Bäume     ihre Anzahl (sie haben in der Bilanz keine Fläche) – die
//             eigenen und die des Nachbarn getrennt („1 Baum · 6 beim
//             Nachbarn“), dahinter die Länge von Hecke und Zaun (die Fläche
//             der Hecken steckt schon oben in „Grün“)
//   Vorschläge  sind welche offen (siehe vorschlaege.js), sagt eine Zeile,
//             dass sie nicht mitgezählt sind: „Nicht mitgezählt: 9 offene
//             Vorschläge“ – erst „Stimmt“ macht aus einem Vorschlag ein
//             Objekt, das hier zählt
//   Hinweis   nur im seltenen Fall, dass sich nichts berechnen lässt
//
// Diese Datei füllt nur das Grundgerüst aus index.html. Gerechnet wird in
// bilanz.js; die Gestaltung (auch die Farben der Gruppen) steht in style.css.
// =========================================================================

import { berechneBilanz, abweichendeAmtlicheFlaeche, baeumeText } from "./bilanz.js";
import { flaecheVon } from "./gaerten.js";
import { bilanzZeile } from "./vorschlaege.js";

// Auf großen Fenstern (mindestens 600 px breit und mehr als 480 px hoch) ist
// die Karte beim Öffnen aufgeklappt. Auf kleineren – am Handy, hochkant wie
// quer – zeigt sie zunächst nur den Kopf, damit vom Garten mehr zu sehen ist.
// Dieselbe Grenze steht in style.css.
const AUFGEKLAPPT_AB = "(min-width: 600px) and (min-height: 481px)";

// Zahlen hübsch auf Deutsch.
const fQm = (wert) => Math.round(wert).toLocaleString("de-DE") + " m²";
const fProzent = (wert) => wert + " %";
// Längen wie auf den Etiketten der Karte: höchstens eine Nachkommastelle.
const fMeter = (wert) => wert.toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " m";

// Ein Teil der Bilanz in Worten, z. B. „Bebaut: 429 m² (20 %)“ – für den
// kleinen Hinweis am Balken und für Vorlese-Programme.
const inWorten = (teil) =>
  `${teil.name}: ${fQm(teil.qm)} (${fProzent(teil.prozent)})`;

// Ein HTML-Element mit Klasse (und, wenn angegeben, Text) erzeugen.
function element(art, klasse, text) {
  const el = document.createElement(art);
  el.className = klasse;
  if (text !== undefined) el.textContent = text;
  return el;
}

// -------------------------------------------------------------------------
// Richtet die Karte ein. Rückgabe: { zeige, verberge, fuelle }.
// -------------------------------------------------------------------------
export function initBilanzKarte() {
  const karte = document.getElementById("bilanz");
  const kopf = document.getElementById("bilanz-kopf");
  const elName = document.getElementById("bilanz-name");
  const elFlaeche = document.getElementById("bilanz-flaeche");
  const details = document.getElementById("bilanz-details");
  const balken = document.getElementById("bilanz-balken");
  const liste = document.getElementById("bilanz-liste");
  const elBaeume = document.getElementById("bilanz-baeume");
  const elVorschlaege = document.getElementById("bilanz-vorschlaege");
  const elHinweis = document.getElementById("bilanz-hinweis");
  const leiste = document.getElementById("ed-toolbar");

  // -----------------------------------------------------------------------
  // Auf- und Zuklappen: Der Kopf ist ein Knopf; „aria-expanded“ sagt
  // Vorlese-Programmen, ob die Einzelheiten gerade zu sehen sind.
  // -----------------------------------------------------------------------
  // Die Klasse „ist-zugeklappt“ braucht die Gestaltung: Am Handy im
  // Querformat ist die zugeklappte Karte schmal (siehe style.css).
  function klappe(offen) {
    details.hidden = !offen;
    kopf.setAttribute("aria-expanded", offen ? "true" : "false");
    karte.classList.toggle("ist-zugeklappt", !offen);
  }
  kopf.addEventListener("click", () => klappe(details.hidden));

  // -----------------------------------------------------------------------
  // Die Karte darf die Werkzeugleiste nie verdecken. Deren Höhe wechselt (je
  // nach Fensterbreite und Hinweistext); wir geben sie deshalb laufend an
  // die Gestaltung weiter. style.css begrenzt damit die Höhe der Karte – ist
  // zu wenig Platz, lassen sich die Einzelheiten in der Karte rollen.
  // (Sehr alte Browser kennen „ResizeObserver“ nicht; dort gilt ein fester
  // Schätzwert aus style.css.)
  // -----------------------------------------------------------------------
  function meldeLeistenHoehe() {
    karte.style.setProperty("--leiste-hoehe", leiste.offsetHeight + "px");
  }
  if (window.ResizeObserver) {
    new ResizeObserver(meldeLeistenHoehe).observe(leiste);
  }

  // -----------------------------------------------------------------------
  // Zeiger über einem Stück des Balkens oder einer Zeile der Liste: Beide
  // gehören zusammen und werden gemeinsam hervorgehoben – die übrigen Stücke
  // treten zurück. So sieht man, welches Stück zu welcher Zeile gehört.
  // -----------------------------------------------------------------------
  function hebeHervor(gruppe) {
    details.querySelectorAll("[data-gruppe]").forEach((el) => {
      el.classList.toggle("ist-aktiv", el.dataset.gruppe === gruppe);
    });
    balken.classList.toggle("hat-aktiv", Boolean(gruppe));
  }
  details.addEventListener("pointerover", (ereignis) => {
    const el = ereignis.target.closest("[data-gruppe]");
    hebeHervor(el ? el.dataset.gruppe : null);
  });
  details.addEventListener("pointerleave", () => hebeHervor(null));

  return {
    // Die Karte einblenden (beim Öffnen des Editors). Auf breiten Fenstern
    // aufgeklappt, auf schmalen zunächst zugeklappt.
    zeige() {
      klappe(window.matchMedia(AUFGEKLAPPT_AB).matches);
      karte.hidden = false;
      // Die Höhe der Werkzeugleiste gleich mitgeben (nicht erst im nächsten
      // Augenblick): Wer die Karte direkt nach dem Einblenden ausmisst – das
      // tut main.js beim Einpassen des Grundstücks –, sieht sie dann schon in
      // ihrer endgültigen Größe.
      meldeLeistenHoehe();
    },

    // Die Karte ausblenden (beim Schließen des Editors).
    verberge() {
      karte.hidden = true;
    },

    // Die Karte mit dem aktuellen Stand füllen.
    //   name         Name des Gartens
    //   flurstuecke  seine Flurstücke (mit Umriss und amtlicher Fläche)
    //   grundstueck  die Grundstücksfläche auf der Karte (Form, siehe bilanz.js)
    //   objekte      die eingezeichneten Objekte
    //   offeneVorschlaege  wie viele Vorschläge noch offen sind (sie zählen
    //                nicht mit – die Bilanz bekommt sie gar nicht zu sehen)
    fuelle({ name, flurstuecke, grundstueck, objekte, offeneVorschlaege = 0 }) {
      // Die Grundstücksfläche, wie die App sie überall zeigt: aus dem
      // amtlichen Umriss gerechnet (null, falls ein Umriss fehlt).
      const gerechnet = flaecheVon({ flurstuecke });
      const bilanz = berechneBilanz(grundstueck, objekte, gerechnet);

      // Kopf: „Mozartstraße 3“ und „2.146 m² · amtlich 2.149 m²“. Die
      // amtliche Fläche steht nur dabei, wenn sie bekannt ist und abweicht –
      // in einem eigenen Stück: Ist die Karte zugeklappt und das Sommerbild
      // zu sehen, fällt sie weg, und vor der Fläche steht „Sommerbild 2024 ·“
      // (siehe luftbildzeile.js und style.css).
      const amtlich = abweichendeAmtlicheFlaeche(flurstuecke, bilanz.gesamt);
      elName.textContent = name;
      elFlaeche.textContent = fQm(bilanz.gesamt);
      if (amtlich !== null) {
        elFlaeche.append(element("span", "bilanz__amtlich", " · amtlich " + fQm(amtlich)));
      }

      // Balken: je Gruppe ein Stück, so breit wie ihr Anteil. Die Farbe kommt
      // über die Klasse aus style.css.
      balken.textContent = "";
      liste.textContent = "";
      bilanz.teile.forEach((teil) => {
        const stueck = element("span", "bilanz__teil bilanz__teil--" + teil.id);
        stueck.dataset.gruppe = teil.id;
        stueck.style.flexGrow = String(teil.anteil * 1000);
        stueck.title = inWorten(teil);
        balken.append(stueck);

        // Liste: Farbfeld, Name, m², Prozent. Die Schrift bleibt in den
        // Textfarben – die Farbe der Gruppe trägt nur das Farbfeld.
        const zeile = element("li", "bilanz__zeile");
        zeile.dataset.gruppe = teil.id;
        zeile.append(
          element("span", "bilanz__farbe bilanz__farbe--" + teil.id),
          element("span", "bilanz__gruppe", teil.name),
          element("span", "bilanz__qm", fQm(teil.qm)),
          element("span", "bilanz__prozent", fProzent(teil.prozent)),
        );
        liste.append(zeile);
      });
      balken.setAttribute(
        "aria-label",
        "Aufteilung des Grundstücks – " + bilanz.teile.map(inWorten).join(", "),
      );
      // Ließ sich die Aufteilung nicht berechnen (das kommt praktisch nicht
      // vor), steht statt Balken und Liste ein kurzer Hinweis da – lieber
      // keine Zahlen als falsche.
      const berechnet = bilanz.teile.length > 0;
      balken.hidden = !berechnet;
      liste.hidden = !berechnet;
      elHinweis.hidden = berechnet;

      // Unter der Liste, was sich nicht in m² sagt: die Anzahl der Bäume und
      // die Länge von Zaun und Hecke – z. B. „3 Bäume · Hecke 18 m · Zaun 42,5 m“.
      // Nachbarbäume zählen für sich: „1 Baum · 6 beim Nachbarn“, ganz ohne
      // eigene Bäume „6 Nachbarbäume“ (siehe baeumeText in bilanz.js).
      const zusatz = [];
      const baeume = baeumeText(bilanz.baeume, bilanz.nachbarbaeume);
      if (baeume) zusatz.push(baeume);
      (bilanz.linien || []).forEach((l) => zusatz.push(`${l.name} ${fMeter(l.meter)}`));
      elBaeume.hidden = zusatz.length === 0;
      elBaeume.textContent = zusatz.join(" · ");

      // Offene Vorschläge zählen nicht mit – das sagt eine eigene Zeile
      // („Nicht mitgezählt: 9 offene Vorschläge“, Text aus vorschlaege.js).
      const offen = offeneVorschlaege > 0;
      elVorschlaege.hidden = !offen;
      elVorschlaege.textContent = offen ? bilanzZeile(offeneVorschlaege) : "";
    },
  };
}
