# Bauplan Lücke 4 – Handy-Bedienung

Stand 25.12.2026 · technisch · Grundlage: `entwurf.md` (Empfehlung „A +
hochkant aufräumen“), die Sammlung aller offenen Punkte
(`werkstatt-l4/inventar/liste.md`, 41 Punkte, 7 „HINWEIS (offen)“), die
Messung der Live-App (`werkstatt-l4/messen/`, 405 Messungen) und die
Vorschau samt Messung (`vorschau/handy-vorschau.html`,
`werkstatt-l4/entwurf/masse.json`, 440 Fotos). Pfade unter
`/tmp/claude-0/s/097523609901/scratchpad/`, wo nicht anders gesagt.

**Noch kein Umbau in `src/`.** Zeilennummern meinen den Live-Stand
feb7390; mit dem Einbau von Schritt 4 (C8–C10) verschieben sie sich. Lücke 4
wird erst danach gebaut (Abschnitt 6).

---

## 0 Kurz gesagt

- **Drei Lagen** (eine Stelle: neues `src/lage.js`, dieselben Abfragen in
  `style.css`):
  - **quer** = `(orientation: landscape) and (max-height: 480px)` – jedes
    Handy quer, auch das kleinste (568 × 320; heute fällt es durch die
    600-px-Regel der Bilanz in die Hochkant-Anordnung, Punkt F2), und
    niedrige Rechner-Fenster;
  - **hoch** = sonst schmaler als 600 px;
  - **breit** = alles andere (Rechner, Tablet) – **unverändert**.
- **Quer: eine Spalte rechts** (`--seite: clamp(300px, 40vw, 360px)`): oben
  die Flächenbilanz (Kopfzeile mit „Plan“, Rückgängig, Wiederholen),
  darunter die Leiste, die Knöpfe unten am Rand. Das Grundstück wird links
  neben der Spalte über die ganze Höhe eingepasst; der Platz „für die
  höchste Leiste“ entfällt quer.
- **Hoch: die Leiste bleibt unten**, aber Rückgängig/Wiederholen und
  „Plan ansehen“ ziehen in die Kopfzeile der Bilanz (ein JS-Umzug,
  `ordneNachLage`), der Hinweis steht über den Knöpfen, die Auswahl „Typ“
  ist breit genug, die Begründung der Prüf-Karte steht ganz, Tippflächen
  44 px, „Kleiner“/„Größer“ mit Abstand, ein Tipp auf die Karte klappt die
  Bilanz zu.
- **Gemessen in der Vorschau** (Garten 40 × 30 m, Grundstück in Ruhe in
  Bildpunkten; „App“ = Messung der Live-App):

  | Gerät | App heute | Vorschau heute | Vorschau Empfehlung | verdeckt (schlimmster Zustand) heute → Empfehlung |
  |---|---|---|---|---|
  | iPhone SE 320 × 568 | 222 × 168 | 223 × 167 | 230 × 173 | 0,5 % → 0 %; Typ abgeschnitten → ganz |
  | SE 2./3. 375 × 667 | 316 × 238 | 310 × 233 | 315 × 236 | 0 % → 0 %; Begründung Teil B gekürzt → ganz |
  | iPhone 13 390 × 664 (Safari) | 312 × 236 | 306 × 230 | 330 × 248 | 0 % → 0 % |
  | iPhone SE quer 568 × 320 | 74 × 56 | 74 × 56 | **202 × 152** | 78,9 % → 0 % |
  | SE 2./3. quer 667 × 375 | 170 × 128 | 172 × 129 | **301 × 226** | 15,9 % → 0 % |
  | iPhone 13 quer 844 × 342 (Safari, Ränder 47/47/21) | 150 × 114 | 152 × 114 | **367 × 275** | 31,6 % → 0 % |
  | iPhone 13 quer 844 × 390 | 180 × 136 | 181 × 135 | **368 × 276** | 6,7 % → 0 % |
  | Rechner 1280 × 800 | 576 × 434 | 573 × 430 | 573 × 430 (gleich) | 0 % → 0 % |

  Die Vorschau bildet „heute“ auf wenige Bildpunkte genau nach (sie nutzt
  die echte `style.css` und dieselbe Rechnung wie `passeKarteEin`); die
  Werte der Empfehlung sind damit belastbare Sollwerte für den Einbau.

---

## 1 Festlegungen (mit Grund)

| | Festlegung | Grund |
|---|---|---|
| **L1** | Lagen hoch / quer / breit wie oben; `src/lage.js` exportiert die beiden Abfragen und `lageJetzt()`, `beobachteLage(cb)`. `style.css` schreibt dieselben Abfragen (Kommentar an beiden Stellen, wie heute bei `AUFGEKLAPPT_AB`). | Eine Definition für CSS, Einpassen und Umzug. Quer zählt nach Höhe, nicht nach Breite – sonst bliebe das kleinste Handy quer in der Hochkant-Anordnung (F2). Die Planansicht macht es schon so (`STANDARD.lageQuer` in `plandaten.js`). |
| **L2** | Quer: Spalte rechts, Breite `clamp(300px, 40vw, 360px)` (568 → 300, 667 → 300, 844 → 338, 926 → 360). Oben die Bilanz (zugeklappt 56 px), 8 px darunter die Leiste bis zum unteren Rand. Ränder: `max(8px, env(safe-area-inset-*))`. | 300 px ist das Kleinste, in dem die Prüf-Karte ohne Umbruch der Knopfreihen und mit dreizeiliger Begründung neben die Bilanz passt (in der Vorschau am iPhone SE quer gemessen: passt mit 6 px Luft). 40 % lässt dem Grundstück den größeren Teil. |
| **L3** | Rückgängig/Wiederholen (`.toolbar__verlauf`) und „Plan ansehen“ (`#ed-plan`) ziehen am Handy (hoch **und** quer) in eine Kopfzeile der Bilanz (`.bilanz__kopfzeile`): `[Kopf (Name, Fläche, Pfeil)] [Plan] [↶] [↷]`. Am Rechner zurück an ihren heutigen Platz. Umzug per JS (`ordneNachLage`), keine doppelten Knöpfe. | Dort stehen sie fest – sie rücken nie mehr mit der Leiste (die 0,8-s-Regel `verlaufFesthalten` wird am Handy wirkungslos, bleibt für den Rechner). Die Leiste verliert in Ruhe eine Knopfreihe (R2). Ein Umzug statt CSS-`position: fixed`: keine Stapel-Konflikte mit der Bilanz, Tab-Reihenfolge stimmt, Zustand (`disabled`, `hidden`) bleibt an einem Element. |
| **L4** | `#ed-plan` zeigt in der Kopfzeile „Plan“ mit Symbol, am kleinsten Handy (≤ 374 px) und in schmalen Spalten (quer ≤ 700 px breit) nur das Symbol; `aria-label`/`title` „Plan ansehen“. Sichtbar wie heute nur in Ruhe (`planInRuhe`). | Der Name des Gartens braucht in der Kopfzeile Platz; das Symbol allein ist mit „Plan ansehen“ beschriftet. |
| **L5** | Hoch: Hinweis (und Warnung) über den Knöpfen – per CSS (`#ed-toolbar` als Flex-Spalte, `order`). Quer: Hinweis oben bei den Inhalten, Knöpfe unten an der Spalte. | Die Leiste wächst nach oben; was unter dem Hinweis steht, bleibt stehen, wenn er eine Zeile länger wird – kein Knopf rückt unter den Finger. |
| **L6** | Auswahl „Typ“ am Handy `max-width: 64%` (statt 45 %), Namensfeld `min-width: 84px`, Platzhalter „Name“ bis 374 px Breite. | 320 px: 174 statt 122 px Platz – „Gewächshaus“ und „Nachbarbaum“ (149/150 px in Chromium) passen, auch mit Safaris breiterem Pfeil (am Gerät nachmessen). |
| **L7** | Begründung der Prüf-Karte am Handy bis 5 Zeilen (heute 2, bis 374 px 3). | Teil B (Schritt 4) braucht bis 390 px drei Zeilen; quer in der Spalte bis vier. Nie mehr „…“ (P1, P5). |
| **L8** | Tippflächen 44 px durch `::after` mit negativem Rand an `.chip`, `.btn` (Leiste, Prüf-Karte, Kopfzeile), `.seg`, `.bilanz__luftbild-knopf`, `.garten__aktion` – nur am Handy. Ränder nur so weit, wie der Abstand zur Nachbarzeile reicht (Zeilenabstand 8–10 px → ±4/5 px). | Apple empfiehlt 44 pt; die Leiste wird dadurch nicht höher (Q3). Die Griffe auf der Karte bleiben (Abschnitt 9). |
| **L9** | Einpassen quer: links neben der Spalte, `padding = { top: max(32, oben+24), left: max(30, links+16), right: Breite − Spalte.links + 28, bottom: max(28, unten+14) }`. Hoch: wie heute (`platzFuerLeiste`, Höchstwert über alle Zustände, Grenze 55 %), aber ohne runde Knöpfe über der Leiste. Breit: unverändert. | Quer ist die Spalte in jedem Zustand gleich breit – nichts muss vorgehalten werden, das Grundstück bekommt die ganze Höhe. Hoch bleibt das bewährte „Platz für die höchste Leiste“, nur kleiner. |
| **L10** | Quer steht die Typen-Reihe nur in Ruhe. Beim Zeichnen nennt der Hinweis den Typ (wie heute), „Abbrechen“ führt zurück; beim Bearbeiten steht dort Typ/Name. | Sonst reicht die Höhe der Spalte am iPhone SE quer beim Zeichnen nicht (Typen + Segmente + Hinweis + zwei Knopfreihen). |
| **L11** | Quer: Prüf-Karte als Spalte (untereinander wie hochkant), Knopfreihen links bündig, Knöpfe `padding: 9px 10px`. Die heutige Raster-Form (`@media (max-height: 480px)`, Knöpfe rechts) entfällt. | In der Spalte ist Breite knapp, Höhe da: Begründung ganz, Schild „Vorschlag 3“ frei (P1–P4). |
| **L12** | Quer: Bilanz in der Spalte; aufgeklappt liegt sie über der Leiste (z-index über ihr), nie über dem Grundstück; Luftbild-Zeile unter dem Kopf; Liste einspaltig. Hoch: wie heute, dazu klappt ein Tipp auf die Karte sie zu (der Tipp wählt dann nichts). | Quer verdeckte die aufgeklappte Bilanz bis 100 % des Grundstücks; hochkant 51–100 % – der Tipp auf die Karte ist der übliche Weg, so etwas zu schließen. |
| **L13** | MapLibre-Bedienelemente unten rechts (Quellenangabe, + und −) quer links neben die Spalte. | Sonst lägen sie unter der Spalte. |
| **L14** | Niedrige Rechner-Fenster (≤ 480 px hoch, quer) bekommen die Spalte mit. | Sie teilen schon heute die Quer-Regeln (Inventar Abschnitt 6); die Spalte ist dort besser als die Leiste unten. Prüfung mit 1000 × 450. |

**Rückfall-Festlegung zu L3** (falls die Nutzerin bei F3 „b“ wählt):
Rückgängig/Wiederholen in einer Fußzeile der Leiste unten rechts, links
daneben „Schließen“ (`.toolbar__fuss`); die Leiste wird hoch etwa 50 px
höher, quer passt es nur mit zugeklappter Bilanz während der Prüf-Karte.
Alles Übrige bleibt.

---

## 2 Messgrößen und Sollwerte

**Geräte für Messung und Tests** (Viewport in CSS-Pixeln; Fotos mit
`deviceScaleFactor: 2`):

| Kürzel | Größe | Hinweis |
|---|---|---|
| SE | 320 × 568 | iPhone SE 1. Gen. (Playwright „iPhone SE“) |
| SE-q | 568 × 320 | dasselbe quer |
| SE3 | 375 × 667 | SE 2./3. Gen. |
| SE3-q | 667 × 375 | quer |
| i13 | 390 × 664 | iPhone 13 hoch, Safari-Sichtfläche (Gerät der Nutzerin: 390 × 844, Safari) |
| i13-q | 750 × 342 | Playwright „iPhone 13 landscape“ (wie die bestehenden Tests) |
| i13-qs | 844 × 342, Ränder 47/47/21 | Safari quer mit `viewport-fit=cover`; Ränder über CDP `Emulation.setSafeAreaInsetsOverride` (so hat es die Messung gemacht) |
| i15max / -q | 430 × 932 / 932 × 430 | größtes Handy (Spalte 360 px) |
| PC-niedrig | 1000 × 450 | niedriges Rechner-Fenster (L14) |
| PC | 1280 × 800, 1366 × 768, 1280 × 720 | Rechner – Grundlinie, darf sich nicht ändern |

**Sollwerte** (aus der Vorschau, Garten 40 × 30 m; der Einbau darf um
± 5 % abweichen):

- Quer: Grundstück mindestens SE-q 200 × 150, SE3-q 300 × 225, i13-qs
  360 × 270; in **keinem** Zustand ein Teil des Grundstücks, ein Griff, die
  Pille, das Schild „Vorschlag n“ oder eine Seitenlänge unter Spalte oder
  Kopfzeile.
- Hoch: Grundstück nicht kleiner als heute; in Ruhe mit Vorschlägen
  (i13, SE3) höchstens zwei Knopfreihen; nichts verdeckt (auch SE mit dem
  längsten Satz des Zauberstabs, heute W2/B4).
- Nichts abgeschnitten: Typ-Auswahl (SE, SE3), jede Begründung aus
  `LAENGSTE_TEXTE` beider Teile, jede Knopfbeschriftung, die Statuszeile
  (Teil B mit Kurzform).
- Rückgängig, Wiederholen und „Plan“ stehen am Handy in jedem Zustand an
  derselben Stelle (± 0 px).
- Rechner: Leiste, Bilanz, runde Knöpfe und Grundstück wie in der
  Grundlinie (± 1 px, Abschnitt 7.4).

**Messwerkzeug:** `werkstatt-l4/messen/skripte/messen.cjs` (Live-App, alle
Zustände) wird in H0 für den Stand mit Schritt 4 wiederholt und nach dem
Umbau noch einmal – die Tabelle „vorher/nachher“ kommt in den Bericht.
Die Vorschau hat dafür `window.__masse()` (Grundstück, verdeckter Anteil,
Griffe, Schild, gekürzte Texte); `werkstatt-l4/entwurf/skripte/fotos.cjs`
fotografiert und misst sie.

---

## 3 Dateien und Änderungen

| Datei | Änderung |
|---|---|
| `index.html` | In `#bilanz` eine Kopfzeile: `<div class="bilanz__kopfzeile">` um `#bilanz-kopf` (der Kopf bleibt der Knopf zum Auf- und Zuklappen – kein Knopf im Knopf). `#ed-plan` bekommt Symbol und zwei Beschriftungen (`<span class="lang">Plan ansehen</span><span class="kurz">Plan</span>`, `aria-label="Plan ansehen"`). Sonst keine neue Struktur. |
| `src/lage.js` (neu) | `LAGE_QUER`, `LAGE_HOCH`, `lageJetzt()`, `beobachteLage(cb)` (matchMedia, ein Rückruf bei jedem Wechsel), `sichereRaender()` (liest `env(safe-area-inset-*)` über ein unsichtbares Prüf-Element). Nur Rechnen und Abfragen, keine Karte. |
| `src/style.css` | Neuer Abschnitt „13. Handy: hoch und quer (Lücke 4)“ am Ende; die heutigen Quer-Regeln von Prüf-Karte (`@media (max-height: 480px)`, Z. 1006–1042) und Bilanz (`(min-width: 600px) and (max-height: 480px)`, Z. 1180–1201 und 1460–1501) gehen darin auf. Einzelheiten 3.1. |
| `src/editor.js` | `ordneNachLage`, Platz und freie Bereiche je Lage, Typen-Reihe quer, Platzhalter, Bilanz-Tipp. Einzelheiten 3.2. |
| `src/main.js` | `passeKarteEin` (Z. 1006–1083) mit der Quer-Regel L9; beim Drehen erst `ordneNachLage`, dann einpassen (Z. 1107). |
| `src/bilanzkarte.js` | `istOffen()`, `klappeZu()` für den Bilanz-Tipp; `meldeLeistenHoehe` nur noch hoch nötig (quer setzt die Spalte die Höhe). `AUFGEKLAPPT_AB` bleibt (am Handy zugeklappt). |
| `src/vorschlagkarte.js` | Nichts an der Logik; die Kurzform der Statuszeile (Teil B) misst weiter die Zeilen. Nur Kommentar: quer steht die Karte in der Spalte. |
| `src/luftbildzeile.js` | Nichts; die Zeile steht quer unter dem Kopf (CSS). |
| `src/flaechenvorschlaege.js`, `vorschlaege.js` | Keine Texte geändert. |
| `src/planansicht.*` | Nichts (Abschnitt 5.3). |
| Tests | Abschnitt 7: neuer Browser-Test `handy`, `tests/lage.test.mjs` in `npm test`, angepasste Teile in `zeichnen`, `vorschlaege`, `rasen-bilanz`, `planansicht`, `rasenwege`, `zauberstab-bedienung`. |
| `CLAUDE.md` | Stand (Lücke 4 umgesetzt), die Absätze zu runden Knöpfen, Einpassen, Flächenbilanz quer, Prüf-Karte quer; die „noch offen“-Absätze (Z. 258–264, 671–677, 793–797, 806–807 und die Vermerke in den Test-Absätzen Z. 1248–1251, 1338–1341) fallen weg; Z. 238–240 („im Querformat schmal in der linken Ecke“) wird zur Spalte rechts; Projektstruktur (`lage.js`), Tests (`handy`). |

### 3.1 `src/style.css` im Einzelnen

```css
/* 13. Handy: hoch und quer (Lücke 4) – dieselben Abfragen wie src/lage.js */
@media (max-width: 599px), (orientation: landscape) and (max-height: 480px) {
  /* gemeinsam am Handy */
  .bilanz__kopfzeile { display: flex; align-items: center; min-height: 56px; }
  .bilanz__kopfzeile .bilanz__kopf { flex: 1 1 auto; min-width: 0; }
  .bilanz__name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bilanz:not(.ist-zugeklappt) .bilanz__name { white-space: normal; }  /* aufgeklappt ganz */
  .bilanz__kopfzeile .toolbar__verlauf { position: static; display: flex; gap: 6px; padding-right: 6px; }
  .bilanz__kopfzeile .rundknopf { background: var(--bg); box-shadow: none; }
  #ed-plan .lang { display: none; }                 /* in der Kopfzeile „Plan“ */
  #ed-toolbar { display: flex; flex-direction: column; }
  .toolbar__hint, .toolbar__warnung { order: 1; }   /* L5 */
  .toolbar__actions { order: 2; }
  .feld--typ { max-width: 64%; }                     /* L6 */
  .feld--name { min-width: 84px; }
  .pruefkarte__begruendung { -webkit-line-clamp: 5; line-clamp: 5; }  /* L7 */
  .toolbar__stufen { gap: 8px; }                     /* „Kleiner“/„Größer“ */
  .chip, .btn, .seg { position: relative; }          /* L8 */
  .chip::after { content: ""; position: absolute; inset: -5px -3px; }
  #ed-toolbar .btn::after, .bilanz__kopfzeile .btn::after { content: ""; position: absolute; inset: -4px -3px; }
  .seg::after { content: ""; position: absolute; inset: -7px -2px; }
}
@media (orientation: landscape) and (max-height: 480px) {
  :root { --seite: clamp(300px, 40vw, 360px); }
  .bilanz { left: auto; right: max(8px, env(safe-area-inset-right)); top: max(8px, env(safe-area-inset-top));
            transform: none; width: var(--seite); max-height: calc(100dvh - …); z-index: 12; }
  #ed-toolbar { left: auto; right: max(8px, env(safe-area-inset-right)); transform: none; width: var(--seite);
                top: calc(max(8px, env(safe-area-inset-top)) + 64px); bottom: max(8px, env(safe-area-inset-bottom));
                overflow-y: auto; }
  .toolbar__actions { margin-top: auto; position: sticky; bottom: -12px; background: var(--surface); }
  .toolbar__actions .btn { flex: 1 1 auto; }
  .seg-group { display: flex; } .seg { flex: 1 1 auto; padding: 7px 8px; white-space: nowrap; }
  .pruefkarte { display: flex; flex-direction: column; }      /* L11 */
  .bilanz__liste { display: block; } .bilanz__luftbild { max-width: none; padding: 0 14px 8px; }
  .maplibregl-ctrl-bottom-right { right: calc(var(--seite) + max(8px, env(safe-area-inset-right)) + 8px); }
}
```

(Skizze, nicht wörtlich: die genauen Werte stehen in der Vorschau,
`vorschau/quelle/vorlage.html`, Abschnitte „NEU …“. Die Vorschau nutzt
Hilfs-Behälter `toolbar__oben/unten`; im Einbau genügt `position: sticky`
für die Knöpfe – keine neue Struktur in `index.html`.)

### 3.2 `src/editor.js` im Einzelnen

- **`ordneNachLage(lage)`** (neu, beim Start und bei jedem Wechsel aus
  `beobachteLage`): am Handy `.toolbar__verlauf` und `#ed-plan` in
  `.bilanz__kopfzeile` (hinter den Kopf), am Rechner zurück
  (`.toolbar__verlauf` als erstes Kind von `#ed-toolbar`, `#ed-plan` ans
  Ende von `.toolbar__actions`). Wird gerade ein Griff gezogen oder läuft
  „Ändern“, wartet der Umzug bis zum Loslassen (wie „Was von außen kommt,
  wartet“ in CLAUDE.md).
- **`verlaufBox`** (Z. 1152) ist schon ein festgehaltener Verweis; die
  Stellen, die `toolbar.querySelector(".toolbar__verlauf")` neu suchen
  (Z. 1599 in `freierBereich`, Z. 1727 in `platzFuerLeiste`), nehmen
  `verlaufBox` und fragen `toolbar.contains(verlaufBox)`.
- **`verlaufFesthalten` & Co.** (Z. 1158–1360) bleiben. Am Handy stehen
  die Knöpfe in der Kopfzeile fest – `verlaufBox.style.transform` bleibt
  leer, es wird nichts festgehalten. Kommentar dazu; Test „bewegt sich
  nicht“ (7.3, H3).
- **`platzFuerLeiste()`** (Z. 1725): quer `return { seite: Breite der
  Spalte }` (kein Messen der Zustände); hoch wie heute, aber mit den
  Knöpfen in der Kopfzeile ist `mitKnoepfen === leiste` und
  `knoepfeLinks === Breite` – der Zweig „links neben den Knöpfen“ in
  `passeKarteEin` greift dann nur noch am Rechner. Die Zustände von
  Schritt 4 (Zauberstab mit `FV.LAENGSTE_TEXTE.zauberstab`, Prüf-Karte
  `missMitLaengstenTexten(miss, { mitB: true })`) misst sie weiter mit.
- **`freierBereich()`** (Z. 1596): bleibt allgemein (Rechtecke von Leiste,
  Bilanz – die Kopfzeile ist Teil der Bilanz).
- **`freieMitte()`** (Z. 1698): quer `{ x: Spalte.links / 2, y: Höhe / 2 }`.
- **`freieRechtecke()`** (Z. 3323): quer ein Rechteck links der Spalte über
  die ganze Höhe (die Bilanz steht in der Spalte); hoch wie heute.
  `zeigeImFreien` (Z. 3353) und `schildLage` (Z. 3272) brauchen sonst
  nichts.
- **`aktualisiere()`** (Z. 2976): `chipBox.hidden = nurPruefung ||
  (lage === "quer" && modus !== "neutral")` (L10); nach dem Wechsel der
  Lage einmal `aktualisiere()` und `aktualisiereChipRand()`.
- **Platzhalter** (Z. 2836): „Name“ bei Breite ≤ 374 px.
- **Bilanz-Tipp** (L12): im Klick der Karte zuerst `if (lage === "hoch" &&
  bilanzKarte.istOffen()) { bilanzKarte.klappeZu(); return; }` – vor jeder
  Wahl oder Ecke.

### 3.3 `src/main.js` – `passeKarteEin`

```js
const lage = lageJetzt();
if (lage === "quer") {
  const spalte = document.getElementById("ed-toolbar").getBoundingClientRect();
  const r = sichereRaender();
  const padding = { top: Math.max(32, r.oben + 24), left: Math.max(30, r.links + 16),
                    right: breite - (spalte.left - karte.left) + 28, bottom: Math.max(28, r.unten + 14) };
  kamera = map.cameraForBounds(rahmen, { padding, maxZoom: 20 });
} else {
  // wie heute (kameraMitLeiste, Bilanz daneben/darunter)
}
```

Beim Drehen (`map.on("resize")`, Z. 1107): erst `ordneNachLage`, dann
`passeKarteEin` – sonst misst sie die Leiste noch in der alten Lage.

---

## 4 Die Zustände – hoch und quer

| Zustand | hoch (Leiste unten) | quer (Spalte rechts) |
|---|---|---|
| Ruhe | Typen-Reihe, Hinweis, „Automatisch ergänzen“ / „Vorschläge prüfen (n)“ / „Schließen“ – i13 zwei Reihen (heute drei) | Typen-Reihe (wischbar), Hinweis; Knöpfe unten, über die Breite |
| Zeichnen (Fläche, Rechteck, Linie, Bäume) | wie heute, Hinweis über den Knöpfen | ohne Typen-Reihe; Segmente über die ganze Breite; Hinweis; Knöpfe unten |
| Bearbeiten | Typen-Reihe, Typ/Name (Typ ganz), Hinweis, Knöpfe | Typ/Name, Hinweis, Knöpfe; alle Griffe frei |
| Prüf-Karte Teil A / B | wie heute, Begründung ganz | Karte als Spalte, Begründung ganz, Schild frei |
| „Ändern“ | wie Bearbeiten | wie Bearbeiten |
| Zauberstab (Schritt 4) | Segmente (C9: schmaler bis 374 px), Satz, „Kleiner“/„Größer“ mit Abstand, „Übernehmen“, „Abbrechen“ | in der Spalte, zwei Knopfreihen, Satz bis drei Zeilen |
| Suche läuft | wie heute | wie heute, in der Spalte |
| Bilanz aufgeklappt | wie heute; Tipp auf die Karte klappt zu | in der Spalte, über der Leiste |
| Rückfrage-Fenster | unverändert (quer zweispaltig wie heute) | unverändert |

### 4.1 Was Schritt 4 dazubringt

- **Zauberstab:** dritte Segment-Taste (C9) – in der Spalte ist Platz
  (Segmente einzeilig mit `padding: 7px 8px`); hoch bleibt die C9-Regel bis
  374 px. W2 (runde Knöpfe in der Südost-Ecke am SE) entfällt, weil die
  Knöpfe in der Kopfzeile stehen. W5: Abstand 8 px.
- **Teil B:** dieselbe Prüf-Karte; Begründungen bis 5 Zeilen (L7). Die
  längste („Teil einer größeren Rasenfläche, nicht aus dem Sommer – unter
  Bäumen kann Rasen fehlen, bitte prüfen.“) braucht hoch bei 375 px drei
  Zeilen (Vorschau); die Messung der App fand mit den längsten Texten von
  Teil B auch bei 390 px eine gekürzte Begründung. Die Leiste wird dadurch
  nur höher, wenn die Prüf-Karte der höchste Zustand ist (in der Vorschau
  nicht der Fall).
- **Längste Hinweise von Teil B** (`FV.LAENGSTE_TEXTE.leiste`) misst
  `platzFuerLeiste` hoch mit; quer egal.

### 4.2 Was Schritt 5 dazubringt (Planansicht – Regeln, kein Umbau in Lücke 4)

Die Planansicht hat ihre eigene Lage (`lage-hochkant/quer/breit`,
`planansicht.css`). Lücke 4 ändert sie nicht, gibt Schritt 5 aber diese
Regeln mit (für dessen Bauplan, Punkte PA2–PA5):

- **Quer** stehen die neuen Karten („Stelle“, „Boden“, „Fingerprobe“,
  Steckbrief mit Monats-Band) in der Spalte rechts, wo schon die Legende
  steht (`min(250px, 44vw)`), nicht unten zwischen linker Spalte und
  Knöpfen (`dialog.planansicht.lage-quer .plan-steckbrief`, heute). Weiter
  „eine Karte zur Zeit“.
- **Hoch** unten wie geplant; Umschalter „Bestand · Sonne · Boden“ unten
  links; Zeitraum-Knöpfe bei 320 px mit „Jahr“.
- Tippflächen 44 px, nichts abgeschnitten bei 320 px, kein Text über dem
  Plan, den der Finger braucht.
- Der Tipp im Thema Sonne (Karte „Stelle“) wird wie im Editor erst nach
  dem Loslassen ohne Zug ein Tipp (8 px Schwelle).

---

## 5 Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Safari zeichnet anders als Chromium (`<select>`-Breite, `dvh`, `env()`, `position: sticky` in Scroll-Behältern) | Typ doch knapp, Spalte ragt unter die Notch, Knöpfe rollen weg | Werte mit Luft (64 %, 6 px Rest am SE quer); Vorschau als Testseite am iPhone der Nutzerin vor dem Einbau (F4); Fallback ohne `sticky`: Knöpfe außerhalb des Scroll-Bereichs (wie die Vorschau mit `toolbar__oben/unten`) |
| Drehen mitten im Ziehen, Zeichnen oder „Ändern“ | Umzug der Knöpfe unter dem Finger | `ordneNachLage` wartet bis zum Loslassen; Test „drehen während eines Zugs“ |
| Zwei Anordnungen (hoch/quer) verdoppeln die Kombinationen | Lücken in den Tests | ein eigener Test `handy` (7.3) über alle Geräte und Zustände; bestehende Tests behalten ihre Geräte |
| Rückgängig oben ist weiter weg für den Daumen | weniger bequem einhändig | Frage F3; Rückfall „Fußzeile“ beschrieben (Abschnitt 1) |
| Quer keine Typen-Reihe beim Zeichnen | Typwechsel braucht „Abbrechen“ | Hinweis nennt den Typ; Prüfung im Test |
| Lange Gartennamen in der Kopfzeile | „Breitgarten 40…“ | aufgeklappt ganz; `title`; „Plan“ nur als Symbol, wo es eng ist |
| Niedrige Rechner-Fenster bekommen die Spalte (L14) | eine sichtbare Änderung am Rechner | gewollt (dort besser); Prüfung 1000 × 450; die Fenster ab 481 px Höhe bleiben exakt gleich (Grundlinie) |
| Einbau gleichzeitig mit Schritt 4 oder 5 | Konflikte in `editor.js`, `main.js`, `style.css` | strikt nach Schritt 4 (live) und vor dem Einbau von Schritt 5 |
| `verlaufFesthalten` am Handy nur noch scheinbar nötig | jemand entfernt es später, der Rechner verliert den Schutz | Kommentar; Rechner-Tests der runden Knöpfe bleiben |

---

## 6 Reihenfolge

Erst wenn **Schritt 4 live ist** (C8–C10 eingebaut, C12/C13 erledigt) –
beide ändern `editor.js`, `main.js`, `style.css` und die Tests. Vor dem
Einbau von Schritt 5 (der die Planansicht erweitert, Lücke 4 gibt ihm die
Regeln aus 4.2).

- **H0 Vorbereitung:** neue Arbeitskopie vom dann aktuellen Live-Stand;
  Messung (`messen.cjs`) für den Stand mit Schritt 4 wiederholen;
  Rechner-Grundlinie speichern (7.4); Rückmeldung zu F1–F5 und – wenn F4 =
  a – zur Testseite am iPhone.
- **H1 Gerüst quer:** `lage.js`, CSS-Abschnitt 13 (quer), `passeKarteEin`
  quer, `freieRechtecke`/`freieMitte`, MapLibre-Elemente.
- **H2 Kopfzeile:** `index.html` (Kopfzeile, Plan-Beschriftungen),
  `ordneNachLage`, `verlaufBox`-Stellen, Typen-Reihe quer.
- **H3 Hochkant aufräumen:** Hinweis über den Knöpfen, Typ-Auswahl,
  Platzhalter, Begründung, Tippflächen, „Kleiner“/„Größer“, Bilanz-Tipp.
- **H4 Schritt-4-Zustände** in der Spalte prüfen (Zauberstab, Teil B,
  Statuszeile), `platzFuerLeiste` hoch neu messen.
- **H5 Tests:** `handy.test.cjs`, `lage.test.mjs`, die sieben „HINWEIS
  (offen)“ zu Prüfungen (7.1), angepasste Teile (7.2); alle Browser-Tests
  (knapp 40 min + `handy` etwa 10 min), `npm test`.
- **H6 Abschluss:** CLAUDE.md; Prüfung (Workflow wie bei Lücke 3);
  Messung vorher/nachher in den Bericht; veröffentlichen nach der
  vereinbarten Arbeitsweise; die Testseite (falls F4 = a) wieder entfernen.

---

## 7 Tests

### 7.1 Aus „HINWEIS (offen)“ werden Prüfungen

| # | Fundstelle (Live-Stand) | wird zu |
|---|---|---|
| 1 | `tests/zeichnen.test.cjs:1495` (T14, Ausnahme Z. 1488–1494) – Zaun an der Südgrenze quer unter der Leiste | Quer (i13-q, i13-qs, SE-q): Griffe und Pille des Zauns frei, nicht unter der Spalte; die „AUSNAHME, vorläufig“ fällt weg |
| 2 | `tests/zeichnen.test.cjs:4405` (T65) – „Nachbarbaum“/„Gewächshaus“ abgeschnitten (SE) | SE und SE3: Auswahl mindestens so breit wie Text + Pfeil, für jeden Typ der Art |
| 3 | `tests/zeichnen.test.cjs:4545` (T68) – Leiste in Ruhe verdeckt den Süden (SE quer) | Quer: Grundstück samt Seitenlängen frei, ohne und mit Vorschlägen, mit dem längsten Hinweis |
| 3b | `tests/zeichnen.test.cjs:4568` – „HINWEIS (Bauplan 6.4)“: „Plan ansehen“ kostet eine Knopfreihe | Hoch: „Plan“ in der Kopfzeile; Ruhe mit Vorschlägen höchstens zwei Knopfreihen (i13, SE3) |
| 4 | `tests/vorschlaege.test.cjs:962` (T8) – Begründung quer mit „…“ | Jede Begründung aus `LAENGSTE_TEXTE` (beide Teile) ganz, auf allen Geräten hoch und quer |
| 5 | `tests/vorschlaege.test.cjs:964` (T8) – Leiste verdeckt den Süden (SE quer) | SE-q: Südrand frei, auch mit offener Prüf-Karte |
| 6 | `tests/vorschlaege.test.cjs:1510` (T19) – Schild nach dem Drehen nicht frei | SE quer gedreht: Schild „Vorschlag 3“ ganz frei |
| 7 | `zauberstab-bedienung.test.cjs:865` (Schritt 4, C9) – runde Knöpfe ragen in die Südost-Ecke (SE) | SE: runde Knöpfe in der Kopfzeile, Südrand und Seitenlängen frei, auch mit dem längsten Satz |

Dazu entfallen im Kopf von `zeichnen` (Z. 117–127, 159–170) und
`vorschlaege` (Z. 49–54) die Absätze über diese Vermerke.

### 7.2 Bestehende Tests, die sich ändern

- **`zeichnen`:** runde Knöpfe (42 × `#ed-zurueck`, 15 × `#ed-vor`, 14 ×
  `.toolbar__verlauf`): Klicks gehen weiter über die IDs. Die Teile zum
  Festhalten und Gleiten (Q10, Z. 2057, 2213, 2433 …) laufen am Rechner wie
  bisher; am Handy prüfen sie stattdessen „bewegt sich nicht“. Z. 512
  (`leiste.querySelector('.toolbar__verlauf')`) → `document.querySelector`.
  T66–T70 (Leiste in Ruhe, „Plan ansehen“): neue Sollwerte (Abschnitt 2).
  T20–T23, T27–T33 (Griffe und Seitenlängen am Südrand frei) zusätzlich
  quer. T65: siehe 7.1.
- **`vorschlaege`:** T7/T8 (Prüf-Karte am SE, hoch und quer), T19/T20
  (Schilder und Drehen) – quer in der Spalte; „Später“ bleibt in der Karte.
- **`rasen-bilanz`:** T7–T9 (Bilanz quer, Grenze 599/600 px): quer jetzt in
  der Spalte, auch bei 568 × 320; die Grenze 599/600 gilt nur noch für
  „hoch“ gegen „breit“.
- **`planansicht`:** „Plan ansehen“ im Editor heißt am Handy „Plan“
  (`aria-label` „Plan ansehen“); Locator über `#ed-plan`.
- **`rasenwege`, `zauberstab-bedienung`** (Schritt 4): Leistenhöhen hoch
  neu, Zauberstab und Teil B zusätzlich quer.
- **`gaerten`, `feinheiten`, `ablauf`:** „Schließen“ bleibt in der Leiste –
  voraussichtlich keine Änderung außer Lage-Prüfungen am Handy.

### 7.3 Neuer Browser-Test `handy` (`tests/handy.test.cjs`)

Ohne Netz: Kataster- und Höhen-Nachbau, Luftbild und Archiv nachgestellt
wie in `zeichnen`/`vorschlaege`; die erfundenen Gärten der Messung
(40 × 30 mit 7 Vorschlägen und Teil B, 7 × 30, 80 × 45, 12 × 9, 45 × 12).
In `tests/browser.cjs` eintragen.

- **Geräte:** alle aus Abschnitt 2.
- **Zustände:** Ruhe (± Vorschläge, längster Hinweis), Zeichnen (Rasen vor
  der ersten Ecke, Gewächshaus, Ecken, Rechteck, Linie, Bäume), Bearbeiten
  (Süd-Beet, Zaun Süd, Nachbarbaum, Gewächshaus, Ecke löschen), Prüf-Karte
  A und B mit den längsten Texten, „Ändern“, Zauberstab mit dem längsten
  Satz, Suche läuft, Bilanz aufgeklappt.
- **Prüfungen je Zustand:**
  - H1 Grundstück frei: Südkante, Seitenlängen, Griffe, Pille, Dreh-Griff
    nicht unter Leiste, Spalte, Bilanz oder Kopfzeile, nicht aus dem Bild.
  - H2 Nichts abgeschnitten: Typ-Auswahl, Begründungen, Knöpfe
    (`scrollWidth ≤ clientWidth`), Statuszeile.
  - H3 Kopfzeile: Rückgängig, Wiederholen, „Plan“ dort; ihre Lage in allen
    Zuständen gleich (± 0 px).
  - H4 Tippflächen: `elementFromPoint` 20 px über und unter der Mitte jedes
    Knopfs trifft ihn, nie den Nachbarn.
  - H5 Größe: quer mindestens die Sollwerte, hoch nicht kleiner als vorher.
  - H6 Rechner gleich: Grundlinie (7.4) ± 1 px.
  - H7 Drehen hoch → quer → hoch in jedem Zustand: alles wieder an seinem
    Platz, gezeigter Vorschlag im Bild, kein Seitenfehler; Drehen während
    eines Zugs am Griff.
  - H8 Bilanz hoch aufgeklappt: Tipp auf die Karte klappt zu und wählt
    nichts.
- Bildschirmfotos nach `tests/ausgabe/handy/`.

### 7.4 Rechner-Grundlinie

In H0 (vor dem Umbau) misst ein kleines Skript am Rechner (1280 × 800,
1366 × 768, 1280 × 720) in jedem Zustand die Rahmen von Leiste, Bilanz,
runden Knöpfen und Grundstück und speichert sie
(`tests/daten/handy-grundlinie.json`); `handy` H6 vergleicht danach.
Damit ist „am Rechner wird nichts schlechter“ eine Prüfung, kein
Versprechen.

### 7.5 `npm test`

`tests/lage.test.mjs`: `lageJetzt` für alle Geräte aus Abschnitt 2 und die
Grenzen 599/600 px Breite und 480/481 px Höhe (mit einer nachgestellten
`matchMedia`), Breite der Spalte (`clamp`) für 568, 667, 750, 844, 932 px,
`sichereRaender` mit und ohne Werte.

---

## 8 Was am Gerät zu prüfen bleibt

Nur am iPhone der Nutzerin (am besten mit der Vorschau als Testseite, F4):
die echte Sichtfläche in Safari quer (Ränder, Notch auf beiden Seiten),
die Breite der Typ-Auswahl in Safari, die Tastatur beim Namensfeld (hoch
und quer), ob ein Zwei-Finger-Zug auf Leiste oder Bilanz die ganze Seite
vergrößert (Q4) und ob Wischen vom linken Rand die App verlässt (Q5).

---

## 9 Was bewusst nicht in Lücke 4 kommt

- **Größere Griffe** (Ecken 18 px ohne Zusatzrand): An ihnen hängen die
  Regeln für Tipp und Zug (8 px Schwelle, erste Ecke, Doppeltipp) – ein
  eigener kleiner Schritt nach der Probe am Gerät.
- **Tastatur** (VisualViewport beim Namensfeld), **Seitenzoom sperren**,
  **Zurück-Wischen** (Verlaufseintrag für den Editor): erst, wenn die
  Probe am Gerät zeigt, dass es stört (F5).
- **„Meine Gärten“ je Browser getrennt** (S3): nur ein Hinweis, wenn F5 =
  b.
- **Die Planansicht** (Schritt 3) – unverändert; Schritt 5 übernimmt die
  Regeln aus 4.2.
- **Aus den Varianten B und C** (Kacheln, „⋯“, Griff zum Einklappen) – im
  Entwurf verworfen; die Vorschau zeigt sie zum Vergleich.
- **Texte:** keine Änderung an Hinweisen oder Begründungen – die
  Empfehlung kommt ohne kürzere Fassungen aus.

---

## 10 Vorschau (für den Einbau nützlich)

- `vorschau/handy-vorschau.html` – eine Datei, erzeugt mit
  `node entwurf-luecke4/vorschau/quelle/baue.mjs` aus
  `vorschau/quelle/vorlage.html` (enthält die echte `src/style.css` und die
  Schrift Geist). Fassungen über das Fenster „⚙ Vorschau“ oder die
  Adresse: `#v=heute|a|b|c|empf&z=ruhe|zeichnen|bearbeiten|bearbeiten-lang|pruefen|pruefen-b|zauberstab|bilanz&g=breit|schmal`,
  `?foto=1` blendet die Lasche aus.
- Werkstatt (nicht im Projekt): `werkstatt-l4/entwurf/skripte/fotos.cjs`
  (Fotos und Maße, `masse.json`, `uebersicht.txt`),
  `werkstatt-l4/entwurf/skripte/bedienung.cjs` (Bedien-Test: Zeichnen,
  Rückgängig, Prüfen, Drehen, Fenster – alle Fassungen ohne Fehler),
  `werkstatt-l4/entwurf/skripte/bilder.py` (Übersichtsbilder).
