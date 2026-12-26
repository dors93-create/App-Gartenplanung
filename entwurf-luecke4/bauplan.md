# Bauplan Lücke 4 – Handy-Bedienung

Stand 25.12.2026 (nach der Prüfung „Bedienung“ und „Machbarkeit“, Abschnitt
12) · technisch · Grundlage: `entwurf.md` (Empfehlung „A + hochkant
aufräumen“), die Sammlung aller offenen Punkte
(`werkstatt-l4/inventar/liste.md`, 41 Punkte, 7 „HINWEIS (offen)“), die
Messung der Live-App (`werkstatt-l4/messen/`, 405 Messungen; die Größen mit
der Schrift Geist nachgemessen in `werkstatt-l4/einarbeiten/app-mit-geist.jsonl`)
und die Vorschau samt Messung (`vorschau/handy-vorschau.html`,
`werkstatt-l4-abschluss/lauf/masse.json`, 480 Fotos). Pfade unter
`/tmp/claude-0/s/097523609901/scratchpad/`, wo nicht anders gesagt.

**Noch kein Umbau in `src/`. Vorausgesetzt sind zwei Updates, die vorher
live gehen** (beide sind eingebaut, aber noch nicht veröffentlicht):

- **Hecken in echter Breite** (`claude/wip-hecke`, c7b97ef) mit dem runden
  Griff neben der ausgewählten Hecke, dazu **Hecken als Grün in der
  Flächenbilanz** (`claude/wip-hecke-bilanz`, eb85edf);
- **Schritt 4:** Rasen und Wege als Vorschläge, Zauberstab
  (`claude/wip-schritt4-einbau`, 96d022b).

Lücke 4 wird erst nach beiden gebaut (Abschnitt 6). Zeilennummern meinen,
wo nichts anderes steht, den Stand feb7390 – so war die App live, als dieser
Plan entstand. Beide Updates verschieben sie: Im Code nach den **Namen**
suchen, nicht nach der Zeile.

---

## 0 Kurz gesagt

- **Drei Lagen** (eine Stelle: neues `src/lage.js`, dieselben Abfragen in
  `style.css`):
  - **quer** = `(orientation: landscape) and (max-height: 480px)` – jedes
    Handy quer, auch das kleinste (568 × 320; heute fällt es durch die
    600-px-Regel der Bilanz in die Hochkant-Anordnung, Punkt F2), und
    niedrige Rechner-Fenster;
  - **hoch** = sonst schmaler als 600 px (auch schmale Rechner-Fenster und
    ein geteiltes iPad);
  - **breit** = alles andere (Rechner, Tablet) – **unverändert**.
- **Quer: eine Spalte rechts** (`--seite: clamp(300px, 40vw, 360px)`): oben
  die Flächenbilanz (Kopfzeile, fest 56 px, mit „Plan“, Rückgängig,
  Wiederholen), darunter die Leiste, die Knöpfe unten am Rand. Das
  Grundstück wird links neben der Spalte über die ganze Höhe eingepasst –
  mit 52 px Abstand für die Seitenlängen; der Platz „für die höchste
  Leiste“ entfällt quer.
- **Hoch: die Leiste bleibt unten**, aber Rückgängig/Wiederholen und
  „Plan ansehen“ ziehen in die Kopfzeile der Bilanz (ein JS-Umzug,
  `ordneNachLage`), der Hinweis steht über den Knöpfen, die Auswahl „Typ“
  ist breit genug, die Begründung der Prüf-Karte steht ganz, Tippflächen
  44 px ohne Überlappung, „Kleiner“/„Größer“ mit Abstand, ein Tipp auf die
  Karte klappt die Bilanz zu.
- **Gemessen** (Garten 40 × 30 m, Grundstück in Ruhe in Bildpunkten; „App“
  = Stand feb7390 mit Geist, „Vorschau“ = `masse.json`):

  | Gerät | App heute | Vorschau heute | Vorschau Empfehlung | verdeckt (schlimmster Zustand, Vorschau) heute → Empfehlung |
  |---|---|---|---|---|
  | iPhone SE 320 × 568 | 222 × 168 | 223 × 167 | 223 × 168 | 0,5 % → 0 %; Typ abgeschnitten → ganz |
  | SE 2./3. 375 × 667 | 308 × 233 | 310 × 233 | 315 × 236 | 0 % → 0 %; Begründung Teil B gekürzt → ganz |
  | iPhone 13 390 × 664 (Safari) | 304 × 230 | 306 × 230 | 330 × 248 | 0 % → 0 % |
  | iPhone SE quer 568 × 320 | 74 × 56 | 74 × 56 | **178 × 134** | 78,9 % → 0 % |
  | SE 2./3. quer 667 × 375 | 170 × 128 | 172 × 129 | **277 × 208** | 15,9 % → 0 % |
  | iPhone 13 quer 844 × 342 (Safari, Ränder 47/47/21) | 150 × 114 | 152 × 114 | **344 × 258** | 31,6 % → 0 % |
  | iPhone 13 quer 844 × 390 (Vorschau mit Rändern) | 180 × 136 | 181 × 135 | **344 × 258** | 6,7 % → 0 % |
  | Rechner 1280 × 800 | 568 × 430 | 573 × 430 | 573 × 430 (gleich) | 0 % → 0 % |

  Die App selbst (mit Geist): am SE quer in Ruhe 43 % verdeckt, beim
  Bearbeiten des Gewächshauses 82 %, Beet, Zaun und Nachbarbaum am Südrand
  nicht antippbar; am iPhone 13 quer (Safari) beim Bearbeiten am Südrand
  31 % und 9 von 10 Griffen. Die Vorschau bildet „heute“ auf wenige
  Bildpunkte genau nach (echte `style.css`, Geist, dieselbe Rechnung wie
  `passeKarteEin`); die Werte der Empfehlung sind damit belastbare
  Sollwerte. Mit der Empfehlung: in allen Zuständen kein Griff, keine
  Seitenlänge, kein Schild unter Spalte, Leiste oder Bilanz, Rückgängig an
  einer Stelle (Abschnitt 2).

  **Mit Schritt 4 wird „heute“ hochkant kleiner** (nachgemessen in der App,
  Stand 96d022b mit Geist): iPhone 13 **278 × 210** statt 304 × 230, SE
  2./3. **282 × 212** statt 308 × 233; SE hoch und alle Querformate bleiben
  gleich. Grund: Die Leiste wird dort auch mit den längsten Doppelsätzen
  nach einer Suche ausgemessen (bis 211 Zeichen, 4.1). Die Empfehlung bleibt
  auch damit bei 330 × 248 und 315 × 236. Der Vergleichswert „vorher“ ist
  deshalb die Messung in H0, nicht diese Tabelle.

---

## 1 Festlegungen (mit Grund)

| | Festlegung | Grund |
|---|---|---|
| **L1** | Lagen hoch / quer / breit wie oben; `src/lage.js` exportiert die beiden Abfragen und `lageJetzt()`, `beobachteLage(cb)`. `style.css` schreibt dieselben Abfragen (Kommentar an beiden Stellen, wie heute bei `AUFGEKLAPPT_AB`). | Eine Definition für CSS, Einpassen und Umzug. Quer zählt nach Höhe, nicht nach Breite – sonst bliebe das kleinste Handy quer in der Hochkant-Anordnung (F2). Die Planansicht hat eine eigene, ähnliche Lage (`plandaten.js` Z. 134–139: quer = jedes Querformat, breit ab 900 × 560); ein Fenster von 800 × 520 ist dort quer, im Editor breit. Lücke 4 ändert die Planansicht nicht; Schritt 5 kann `lage.js` übernehmen. |
| **L2** | Quer: Spalte rechts, Breite `clamp(300px, 40vw, 360px)` (568 → 300, 667 → 300, 844 → 338, 932 → 360). Oben die Bilanz (Kopfzeile fest 56 px), 8 px darunter die Leiste bis zum unteren Rand. Ränder: `max(8px, env(safe-area-inset-*))`. Reicht die Höhe nicht, rollt die **ganze** Spalte (nie ein Teil für sich), die Knöpfe unten bleiben stehen (`position: sticky`). | 300 px ist das Kleinste, in dem jede Knopfreihe (Ruhe, Prüf-Karte) einzeilig bleibt. Die Spalte nimmt am SE quer 53 % der Breite, am iPhone 13 quer 40 %. Gemessen mit allen längsten Texten (`LAENGSTE_TEXTE`, beide Teile): Ab 667 × 375 und am iPhone 13 quer (Safari) passt alles (bei 750 × 342 fehlt mit den längsten Texten der Prüf-Karte rechnerisch 1 px – beim Einbau etwas Luft lassen). Am iPhone SE quer rollt die Spalte in zwei Fällen: mit den längsten Texten der Prüf-Karte (23 px – die zweite Zeile der Statuszeile; die Antworten bleiben zu sehen) und in Ruhe mit dem längsten Doppelsatz nach einer Suche (25 px, 4.1; die Knöpfe bleiben zu sehen). Jeder einfache Hinweis steht dort ganz. |
| **L3** | Rückgängig/Wiederholen (`.toolbar__verlauf`) und „Plan ansehen“ (`#ed-plan`) ziehen am Handy (hoch **und** quer) in eine Kopfzeile der Bilanz (`.bilanz__kopfzeile`): `[Kopf (Name, Fläche, Pfeil)] 8 px [Plan] [↶] [↷]`. Die Kopfzeile ist **fest 56 px hoch**: Name und zweite Zeile einzeilig mit „…“, die amtliche Fläche steht dort nicht (aufgeklappt in den Einzelheiten: „Grundstück 2.146 m² · amtlich 2.149 m²“), mit Sommerbild (zugeklappt) steht statt der Fläche „Sommerbild 2024“. ↶/↷ 44 × 44 auf jeder Breite. Zwischen Kopf und Knöpfen 8 px ohne Tippziel. Am Rechner zurück an ihren heutigen Platz. Umzug per JS (`ordneNachLage`), keine doppelten Knöpfe. | Dort stehen sie fest – sie rücken nie mehr mit der Leiste, auch nicht, wenn „Plan“ verschwindet oder die Karte aufklappt (gemessen mit amtlicher Fläche, Sommerbild-Vermerk und langem Namen: ± 0 px; quer beginnt die Leiste immer bei oben + 64). Die 0,8-s-Regel `verlaufFesthalten` wird am Handy wirkungslos, bleibt für den Rechner. Die Leiste verliert in Ruhe eine Knopfreihe (R2). Ein Umzug statt CSS-`position: fixed`: keine Stapel-Konflikte, Tab-Reihenfolge stimmt, Zustand (`disabled`, `hidden`) bleibt an einem Element. Die 8 px Lücke: Ein Tipp knapp neben ↶ klappt nicht die Bilanz auf (hochkant verdeckte sie dann 62–100 % des Grundstücks). |
| **L4** | `#ed-plan` zeigt in der Kopfzeile ein Symbol und „Plan“ – hochkant ab 375 px Breite; am kleinsten Handy und in der Spalte quer nur das Symbol. Ein einziger Textknoten „Plan ansehen“ (am Handy ausgeblendet), die Kurzform per CSS (`::before { content: "Plan" }`), `aria-label` und `title` „Plan ansehen“. Ruhig grau wie die runden Knöpfe (`var(--bg)`, Textfarbe), nicht grün. Sichtbar wie heute nur in Ruhe (`planInRuhe`). | Der Name des Gartens braucht in der Kopfzeile Platz (Platz für den Text in Ruhe: SE 109, SE 2./3. 128, iPhone 13 143 px; quer 113, am iPhone 13 in Safari 151 px). Ein Textknoten: `textContent` bleibt „Plan ansehen“ (Tests vergleichen ihn). Grün ist der Hauptaktion und der Auswahl vorbehalten (CLAUDE.md, eine Akzentfarbe). |
| **L5** | Hoch: Hinweis (und Warnung) über den Knöpfen – per CSS (`#ed-toolbar` als Flex-Spalte, `order`; `.seg-group { align-self: flex-start }`, sonst würde der Umschalter auf volle Breite gestreckt). Quer: Hinweis oben bei den Inhalten, Knöpfe unten an der Spalte. | Die Leiste wächst nach oben; was unter dem Hinweis steht, bleibt stehen, wenn er eine Zeile länger wird – kein Knopf rückt unter den Finger. |
| **L6** | Auswahl „Typ“ am Handy `max-width: 64%` (statt 45 %), Namensfeld `min-width: 84px`, Platzhalter „Name“ bis 374 px Breite. Typ und Name 44 px hoch. | 320 px: 174 statt 122 px Platz – „Gewächshaus“ und „Nachbarbaum“ (145/146 px in Chromium mit Geist) passen, auch mit Safaris breiterem Pfeil (am Gerät nachmessen). |
| **L7** | Begründung der Prüf-Karte am Handy bis 5 Zeilen (heute 2, bis 374 px 3). | Teil B (Schritt 4) braucht hochkant bei 375 px drei Zeilen (bei 390 px reichen mit Geist zwei); quer in der Spalte drei. Nie mehr „…“ (P1, P5). Längere Texte gibt es derzeit nicht; käme einer, rollte quer am SE die Spalte. |
| **L8** | Tippflächen 44 px am Handy, durch unsichtbare Ränder (`::after`), die höchstens bis zur Mitte der Lücke zur Nachbarzeile reichen – sie berühren sich, überlappen nie: `.chip` −5/−3 px (die wischbare Typen-Reihe bekommt dafür innen 5 px Luft oben und unten, außen −5 px – sonst schneidet sie den Rand ab); `.btn` in Leiste und Prüf-Karte −4/−3; Prüf-Karte: Abstand der beiden Antwortreihen 8 statt 6 px, untere Reihe nach unten −6 (in die Statuszeile); „Später“ unten bis −11 (in den Titel); `.seg` −7/−2; „Plan“ −8/−3; „Sommerbild“ oben nur −2, unten −12 (er liegt direkt unter ↶/↷); `.garten__aktion` wie `.btn`. Typ und Name 44 px hoch (L6); ↶/↷ 44 px (L3). | Apple empfiehlt 44 pt; die Leiste wird dadurch nicht höher (Q3). In der Vorschau gemessen (`elementFromPoint`): jedes Tippziel ≥ 44 px, ein Tipp 1–3 px neben einem Knopf trifft nie den Nachbarn (echte Fingertipps: 3 px unter „Stimmt“ bleibt „Stimmt“, 3 px über „Haus“ wählt „Haus“). Die Griffe auf der Karte bleiben (Abschnitt 9). |
| **L9** | Einpassen quer: links neben der Spalte, `padding = { top: max(32, oben+24), left: max(30, links+16), right: Breite − Spalte.links + 52, bottom: max(28, unten+14) }` (52 = `ETIKETT_RAND_RECHTS_PX`). Hoch: wie heute (`platzFuerLeiste`, Höchstwert über alle Zustände, Grenze 55 %), aber ohne runde Knöpfe über der Leiste – dann hält der Rand unten `ETIKETT_RAND_UNTEN_PX` (28) statt `GRIFF_RAND_PX` (14) frei. Breit: unverändert. Dazu: Ragte eine Seitenlänge des gewählten Objekts trotzdem über den Bildrand oder unter Leiste, Spalte oder Bilanz (ein breites Etikett wie „12,5 m“, die Westseite hochkant), rückt sie herein – nur so weit, dass sie ganz frei steht (wie heute schon die Pille am Bildrand). | Die Seitenlängen stehen außen neben der Seite (6 px Abstand, 18 hoch, gut 40 breit). Mit 28 px quer rechts lägen sie an der Ostgrenze 11–29 px unter der Spalte, mit 14 px hochkant unten bis 10 px unter der Leiste. Quer ist die Spalte in jedem Zustand gleich breit – nichts muss vorgehalten werden, das Grundstück bekommt die ganze Höhe. Hoch kostet der größere Rand am iPhone 13 nichts (das Grundstück ist dort durch die Breite begrenzt). Innen statt hereinrücken wurde verworfen: bei kleinen Objekten läge die Zahl unter der Pille. |
| **L10** | Quer steht die Typen-Reihe nur in Ruhe. Beim Zeichnen nennt der Hinweis den Typ (wie heute), „Abbrechen“ führt zurück; beim Bearbeiten steht dort Typ/Name. | Sonst reicht die Höhe der Spalte am iPhone SE quer beim Zeichnen nicht (Typen + Segmente + Hinweis + zwei Knopfreihen). Folge: Wer quer beim Zeichnen den Typ wechseln will, tippt „Abbrechen“ und wählt neu (steht im Entwurf). |
| **L11** | Quer: Prüf-Karte als Spalte (untereinander wie hochkant), Abstände 5 px (zwischen den Antwortreihen 8), Knopfreihen links bündig, Knöpfe `padding: 9px 10px`. Die heutige Raster-Form (`@media (max-height: 480px)`, Knöpfe rechts) entfällt. | In der Spalte ist Breite knapp, Höhe da: Begründung ganz, Schild „Vorschlag 3“ frei (P1–P4). Mit 5 statt 6 px passt die Karte mit allen längsten Texten auch am iPhone 13 quer (Safari) ganz. |
| **L12** | Bilanz aufgeklappt: **hoch und quer** klappt ein Tipp auf die Karte sie zu (der Tipp wählt dann nichts); ebenso jeder Wechsel des Zustands (Objekt gewählt, Zeichnen, Prüfung – auch per Taste). Quer füllt sie die ganze Spalte und liegt über der Leiste (z-index über ihr), nie über dem Grundstück; solange ist die Leiste `inert` (nicht antippbar, nicht fokussierbar, für VoiceOver weg). Luftbild-Zeile unter dem Kopf, Liste einspaltig; die Einzelheiten stehen am Handy etwas enger als am Rechner. | Sonst käme man quer bei offener Bilanz ins Bearbeiten, während „Fertig“, „Löschen“, Typ und Name unsichtbar darunter lägen (Prüfung „Bedienung“), und Tastatur/VoiceOver erreichten verdeckte Knöpfe. Hochkant verdeckt sie 62–100 % des Grundstücks (SE, SE3, i13; heute 76–100 %) – der Tipp auf die Karte ist der übliche Weg, so etwas zu schließen. Etwas enger, damit sie quer bis zur letzten Zeile („Nicht mitgezählt …“) in die Spalte passt, auch am SE; nur dort rollt sie bis 21 px, wenn die Luftbild-Zeile dreizeilig wird („… Sommerbild gerade nicht abrufbar“) und die Zeile mit Bäumen, Hecke und Zaun umbricht. |
| **L13** | MapLibre-Bedienelemente am Handy (hoch und quer): **ohne „+“/„−“** (in den Handy-Lagen per CSS ausgeblendet; gezoomt wird mit zwei Fingern), die Quellenangabe startet im Editor **zugeklappt** (nur „ⓘ“, 24 × 24 – heute bleibt sie bis zum ersten Ziehen ausgeklappt, 218 × 24). Quer steht sie links neben der Spalte, unten (`right: Spalte + Rand + 8px`); hochkant wie heute hinter der Leiste. `freierBereich`, `freieRechtecke` und H1 zählen sie mit. | Neben der Spalte läge sonst die Südost-Ecke des Grundstücks unter den Zoom-Knöpfen (29 × 58) und der Süden unter der ausgeklappten Quellenangabe (Prüfung „Machbarkeit“). Mit 52 px Abstand (L9) liegt das ⓘ nie über dem Grundstück (gemessen). Am Rechner bleiben beide wie heute. |
| **L14** | Niedrige Rechner-Fenster (≤ 480 px hoch, quer) bekommen die Spalte, schmale (< 600 px, etwa ein geteiltes iPad) die Hochkant-Anordnung mit der Kopfzeile. | Sie teilen schon heute die Handy-Regeln der Bilanz (Inventar Abschnitt 6); die Spalte bzw. die Kopfzeile ist dort besser als die Leiste unten. Prüfung mit 1000 × 450 und 560 × 800 (Maus und Tastatur, 7.3/7.4). |
| **L15** | Breite einer Hecke: **schon vor Lücke 4 eingebaut** (`claude/wip-hecke`) als runder Griff mit Doppelpfeil auf der Karte (`.ed-breite`: 30 px, Tippfläche 46 px, 34 px neben dem Band); die Breite steht im Hinweis und beim Ziehen auf der Pille. Die Leiste bekommt dafür kein Feld, die Zeile Typ/Name bleibt. Lücke 4 baut daran nichts um, sie lässt ihm nur Platz: Der Griff sucht sich über `freierBereich()` selbst eine freie Stelle und weicht so auch der Spalte aus (3.2). | Am SE ist die Zeile Typ/Name voll (174 + 8 + 90 px). Am SE quer liegt der Griff heute unter Leiste oder Bilanz (in CLAUDE.md dort als „noch offen“ vermerkt); mit der Spalte steht er frei: gemessen in der Vorschau auf sieben Handy-Größen an allen vier Grenzen (lang und nur 2 m kurz) und über Eck, bei 0,8 und 3 m Breite. Dass Hecken mit ihrer Fläche als Grün zählen, ändert nur Zahlen der Bilanz (die Gruppe „Grün“ gibt es schon, die Länge steht wie bisher darunter) – keine neue Zeile, L12 bleibt. |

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
| i13-qs | 844 × 342, Ränder 47/47/21 | Safari quer mit `viewport-fit=cover`; Ränder über CDP `Emulation.setSafeAreaInsetsOverride` |
| i15max / -q | 430 × 932 / 932 × 430 | größtes Handy (Spalte 360 px) |
| PC-niedrig | 1000 × 450 | niedriges Rechner-Fenster (L14) |
| PC-schmal | 560 × 800 | schmales Mausfenster (L14) |
| PC | 1280 × 800, 1366 × 768, 1280 × 720, 600 × 700 | Rechner – Grundlinie, darf sich nicht ändern (600 × 700: das kleinste Fenster, das gleich bleibt) |

**Sollwerte** (aus der Vorschau, Garten 40 × 30 m; der Einbau darf um
± 5 % abweichen):

- Quer: Grundstück mindestens SE-q 178 × 134, SE3-q 277 × 208, i13-qs
  344 × 258; in **keinem** Zustand liegt ein Teil des Grundstücks, ein Griff
  (auch der für die Heckenbreite), die Pille, das Schild „Vorschlag n“ oder
  eine Seitenlänge des gewählten Objekts unter Spalte oder Kopfzeile und
  nie das „ⓘ“ über dem Grundstück (geprüft auch mit einem Beet in der
  Südost-Ecke, dem Zaun an der Südgrenze und einer Hecke an jeder Grenze).
- Hoch: Grundstück mindestens i13 330 × 248, SE3 315 × 236, SE 223 × 168
  (auch mit den Doppelsätzen aus 4.1), also nirgends kleiner als vorher; in
  Ruhe mit Vorschlägen (i13, SE3) höchstens zwei Knopfreihen; nichts
  verdeckt (auch SE mit dem längsten Satz des Zauberstabs, heute W2/B4;
  Seitenlängen am Südrand).
- Nichts abgeschnitten: Typ-Auswahl (SE, SE3), jede Begründung aus
  `LAENGSTE_TEXTE` beider Teile, jede Knopfbeschriftung (gemessen über die
  Breite des Texts, Abschnitt 7.3 H2), die Statuszeile (Teil B mit
  Kurzform).
- Ausnahmen, nur am kleinsten Handy: Am SE quer rollt die Spalte mit den
  längsten Texten der Prüf-Karte und mit dem längsten Doppelsatz nach einer
  Suche (L2); am SE hoch verdeckt dieser Doppelsatz in Ruhe 11 % des
  Grundstücks (heute 18 %) – bis zum nächsten Tipp.
- Ausnahme in jeder Lage, wie heute: Liegt ein Vorschlag jenseits der
  Grenze (ein Nachbarbaum weit im Westen), rückt die Karte ihn samt Schild
  herein. Ein Stück des Grundstücks kann dabei aus dem Bild oder unter die
  Spalte rücken (Vorschau: hoch bis 14 %, SE3-q 5 %); der gezeigte Vorschlag
  steht dann ganz frei.
- Gekürzt mit „…“ darf nur der Gartenname in der Kopfzeile sein.
- Rückgängig, Wiederholen und „Plan“ stehen am Handy in jedem Zustand an
  derselben Stelle (± 0 px) – auch mit amtlicher Fläche, Sommerbild-Vermerk
  und langem Namen, auch bei aufgeklappter Bilanz.
- Jede Tippfläche ≥ 44 px; ein Tipp 1–3 px neben einem Knopf trifft nie
  einen anderen.
- Rechner: Leiste, Bilanz, runde Knöpfe und Grundstück wie in der
  Grundlinie (± 1 px, Abschnitt 7.4).

**Messwerkzeug:** `werkstatt-l4/messen/skripte/messen.cjs` (Live-App, alle
Zustände) wird in H0 für den Stand mit Hecken und Schritt 4 wiederholt und
nach dem Umbau noch einmal – die Tabelle „vorher/nachher“ kommt in den
Bericht.
**Vorher den Messaufbau richten:** Die erste Messung lief ohne die Schrift
Geist (Vite verweigerte die Datei, weil `node_modules` ein Link war; die
Leisten waren 4–6 px niedriger). `node_modules` kopieren (nicht verlinken)
oder `server.fs.allow` setzen und vor jedem Messen prüfen, dass Geist
geladen ist (`document.fonts`) – so wie
`werkstatt-l4/einarbeiten/skripte/messen.cjs`. Die Vorschau hat dafür
`window.__masse()` (Grundstück, verdeckter Anteil, Griffe, Seitenlängen,
Schild, Bedienelemente, Kopfzeile, gekürzte Texte);
`werkstatt-l4-abschluss/skripte/fotos.cjs` fotografiert und misst sie.

---

## 3 Dateien und Änderungen

| Datei | Änderung |
|---|---|
| `index.html` | In `#bilanz` eine Kopfzeile: `<div class="bilanz__kopfzeile">` um `#bilanz-kopf` (der Kopf bleibt der Knopf zum Auf- und Zuklappen – kein Knopf im Knopf). `#ed-plan` bekommt ein Symbol, `aria-label` und `title` „Plan ansehen“ und **einen** Textknoten in einem `<span class="ed-plan__text">` (Kurzform per CSS, L4). In der zweiten Zeile des Kopfs ein eigener Trenner `<span class="bilanz__trenner"> · </span>` zwischen Vermerk und Fläche. In den Einzelheiten eine Zeile `.bilanz__amtlich-zeile`. Sonst keine neue Struktur. |
| `src/lage.js` (neu) | `LAGE_QUER`, `LAGE_HOCH`, `lageJetzt()`, `beobachteLage(cb)` (matchMedia, ein Rückruf bei jedem Wechsel), `sichereRaender()` (liest `env(safe-area-inset-*)` über ein unsichtbares Prüf-Element). Nur Rechnen und Abfragen, keine Karte. |
| `src/style.css` | Neuer Abschnitt „13. Handy: hoch und quer (Lücke 4)“ am Ende; die heutigen Quer-Regeln von Prüf-Karte (`@media (max-height: 480px)`, Z. 1006–1042) und Bilanz (`(min-width: 600px) and (max-height: 480px)`, Z. 1180–1201 und 1460–1501 – auch `padding: 0 14px 0 0` der Luftbild-Zeile) gehen darin auf. Einzelheiten 3.1. |
| `src/editor.js` | `ordneNachLage`, Platz und freie Bereiche je Lage, Typen-Reihe quer, Platzhalter, Bilanz-Tipp, Seitenlängen hereinrücken. Einzelheiten 3.2. |
| `src/main.js` | `passeKarteEin` (Z. 1006–1083) mit L9 (quer und der Rand unten hoch); beim Drehen erst `ordneNachLage`, dann einpassen (Z. 1107). Zoom-Knöpfe und Quellenangabe (Z. 228–232) bleiben, wie sie sind – CSS und der Editor stellen sie am Handy um (L13). |
| `src/bilanzkarte.js` | `istOffen()`, `klappeZu()` für den Bilanz-Tipp und den Zustandswechsel; die Zeile „Grundstück … · amtlich …“ in den Einzelheiten füllen (wie `bilanz__amtlich` im Kopf, nur wenn abweichend); `meldeLeistenHoehe` nur noch hoch nötig. `AUFGEKLAPPT_AB` bleibt (am Handy zugeklappt). |
| `src/luftbildzeile.js` | Vermerk ohne angehängtes „ · “ („Sommerbild 2024“) – den Trenner liefert das eigene Stück aus `index.html`; am Rechner sieht es aus wie heute. |
| `src/vorschlagkarte.js` | Nichts an der Logik; die Kurzform der Statuszeile (Teil B) misst weiter die Zeilen. Nur Kommentar: quer steht die Karte in der Spalte. |
| `src/flaechenvorschlaege.js`, `vorschlaege.js` | Keine Texte geändert. |
| `src/planansicht.*` | Nichts (Abschnitt 5.3 von Schritt 5 übernimmt die Regeln aus 4.2). |
| Tests | Abschnitt 7: neuer Browser-Test `handy`, `tests/lage.test.mjs` in `npm test`, angepasste Teile in `zeichnen`, `vorschlaege`, `rasen-bilanz`, `planansicht`, `rasenwege`, `zauberstab-bedienung`. |
| `CLAUDE.md` | Stand (Lücke 4 umgesetzt), die Absätze zu runden Knöpfen, Einpassen, Flächenbilanz quer, Prüf-Karte quer, Bedienelemente der Karte. Was dort zur Handy-Leiste „noch offen“ ist, fällt weg – nach „noch offen“ und „HINWEIS (offen)“ suchen: „Ausnahme, noch offen: Im Querformat …“ (Schritt 3a), „Noch offen, am kleinsten Handy …“ (Fahrplan-Schritt 2), das Ende von „Grenzen“ (Fahrplan-Schritt 3), der Griff der Heckenbreite am kleinsten Handy quer (kommt mit den Hecken), die runden Knöpfe beim Zauberstab am kleinsten Handy (kommt mit Schritt 4), der Punkt unter „Geplant“ und die Vermerke in den Test-Absätzen. „im Querformat steht sie schmal in der linken Ecke“ wird zur Spalte rechts; Projektstruktur (`lage.js`), Tests (`handy`, Laufzeit). |

### 3.1 `src/style.css` im Einzelnen

```css
/* 13. Handy: hoch und quer (Lücke 4) – dieselben Abfragen wie src/lage.js */
@media (max-width: 599px), (orientation: landscape) and (max-height: 480px) {
  /* Kopfzeile: fest 56 px, alles einzeilig (L3) */
  .bilanz__kopfzeile { display: flex; align-items: center; height: 56px; }
  .bilanz__kopfzeile .bilanz__kopf { flex: 1 1 auto; min-width: 0; padding: 9px 4px 9px 12px; gap: 4px; margin-right: 8px; }
  .bilanz__name, .bilanz__unterzeile { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bilanz__kopfzeile .bilanz__amtlich { display: none; }      /* steht aufgeklappt in den Einzelheiten */
  .bilanz.ist-zugeklappt.zeigt-sommerbild .bilanz__trenner,
  .bilanz.ist-zugeklappt.zeigt-sommerbild #bilanz-flaeche { display: none; }
  .bilanz__kopfzeile .toolbar__verlauf { position: static; display: flex; gap: 6px; padding-right: 6px; }
  .bilanz__kopfzeile .rundknopf { width: 44px; height: 44px; background: var(--bg); box-shadow: none; }
  .bilanz__kopfzeile #ed-plan { background: var(--bg); color: var(--text); border-radius: 999px; padding: 7px 11px; }
  .bilanz__kopfzeile #ed-plan .ed-plan__text { display: none; }
  .bilanz__kopfzeile #ed-plan::before { content: "Plan"; order: 1; }          /* L4 */
  /* Leiste hoch: Hinweis über den Knöpfen (L5) */
  #ed-toolbar { display: flex; flex-direction: column; }
  .toolbar__hint, .toolbar__warnung { order: 1; }
  .toolbar__actions { order: 2; }
  .seg-group { align-self: flex-start; }             /* nicht auf volle Breite strecken */
  .feld--typ { max-width: 64%; }                     /* L6 */
  .feld--name { min-width: 84px; }
  .toolbar__eigenschaften .feld { height: 44px; }
  .pruefkarte__begruendung { -webkit-line-clamp: 5; line-clamp: 5; }  /* L7 */
  #ed-zauber-stufen { gap: 8px; }                    /* „Kleiner“/„Größer“ … */
  #ed-zauber-stufen .btn { border-radius: var(--radius-sm); }  /* … jetzt zwei einzelne Knöpfe */
  /* L8: Tippflächen – Ränder berühren sich, überlappen nie */
  .chip, .btn, .seg, .bilanz__luftbild-knopf { position: relative; }
  .toolbar__chips { padding-top: 5px; margin-top: -5px; padding-bottom: 5px; margin-bottom: -1px; }
  .chip::after { content: ""; position: absolute; inset: -5px -3px; }
  #ed-toolbar .btn::after, .garten__aktion::after { content: ""; position: absolute; inset: -4px -3px; }
  .pruefkarte__knoepfe--neben:has(> .btn:not([hidden])) { margin-top: 2px; }
  .pruefkarte__knoepfe--neben .btn::after { bottom: -6px; }
  .pruefkarte .pruefkarte__spaeter::before { inset: -9px 0 -11px; }
  .seg::after { content: ""; position: absolute; inset: -7px -2px; }
  .bilanz__kopfzeile #ed-plan::after { content: ""; position: absolute; inset: -8px -3px; }
  .bilanz__luftbild-knopf::after { content: ""; position: absolute; inset: -2px -3px -12px; }
  /* L12: Einzelheiten der Bilanz etwas enger – quer passen sie so ganz in die Spalte */
  .bilanz__details { padding-bottom: 8px; }
  .bilanz__amtlich-zeile { margin: 0 0 6px; font-size: 12px; line-height: 1.3; color: var(--text-muted); }
  .bilanz__balken { margin-bottom: 7px; }
  .bilanz__zeile { padding-top: 2px; padding-bottom: 2px; }
  .bilanz__baeume { margin-top: 5px; padding-top: 6px; }
  .bilanz__vorschlaege { margin-top: 4px; }
  /* L13: ohne Zoom-Knöpfe */
  .maplibregl-ctrl-zoom-in, .maplibregl-ctrl-zoom-out { display: none; }
}
@media (max-width: 374px) {
  .bilanz__kopfzeile #ed-plan::before { content: none; }  /* am kleinsten Handy nur das Symbol */
}
@media (orientation: landscape) and (max-height: 480px) {
  :root { --seite: clamp(300px, 40vw, 360px); }
  .bilanz { left: auto; right: max(8px, env(safe-area-inset-right)); top: max(8px, env(safe-area-inset-top));
            transform: none; width: var(--seite); max-height: calc(100dvh - …); z-index: 12; }
  .bilanz:not(.ist-zugeklappt) { display: flex; min-height: calc(100dvh - …); }  /* füllt die Spalte, nicht das alte Raster */
  .bilanz:not(.ist-zugeklappt) .bilanz__luftbild { max-width: none; min-height: 36px; padding: 0 14px 4px; }
  .bilanz__kopfzeile #ed-plan::before { content: none; }           /* in der Spalte nur das Symbol */
  #ed-toolbar { left: auto; right: max(8px, env(safe-area-inset-right)); transform: none; width: var(--seite);
                top: calc(max(8px, env(safe-area-inset-top)) + 64px); bottom: max(8px, env(safe-area-inset-bottom));
                padding: 10px 12px 0; overflow-y: auto; }          /* rollt als Ganzes (L2) */
  .toolbar__actions { margin-top: auto; position: sticky; bottom: 0; padding-bottom: 12px; background: var(--surface); }
  .toolbar__actions .btn { flex: 1 1 auto; padding: 10px 12px; }
  .seg-group { display: flex; align-self: stretch; } .seg { flex: 1 1 auto; padding: 7px 8px; white-space: nowrap; }
  .pruefkarte { display: flex; flex-direction: column; gap: 5px; }   /* L11 */
  .pruefkarte__knoepfe--neben:has(> .btn:not([hidden])) { margin-top: 3px; }
  .bilanz__liste { display: block; }
  .maplibregl-ctrl-bottom-right { right: calc(var(--seite) + max(8px, env(safe-area-inset-right)) + 8px);
                                  bottom: max(8px, env(safe-area-inset-bottom)); margin: 0; }   /* L13 */
}
```

(Skizze, nicht wörtlich: die genauen Werte stehen in der Vorschau,
`vorschau/quelle/vorlage.html`, Abschnitte „NEU …“. „Kleiner“/„Größer“ über
die Kennung `#ed-zauber-stufen`: Gegen `.toolbar__stufen .btn:first-child`
aus Schritt 4, das nur die äußeren Ecken rundet, käme eine Regel mit der
Klasse allein nicht an. Die Vorschau nutzt Hilfs-Behälter
`toolbar__oben/unten`; im Einbau genügt `position: sticky` für die Knöpfe –
keine neue Struktur in `index.html`. In der Prüf-Karte quer stehen die
Antworten in der Spalte weit genug oben, dass sie auch beim Rollen am SE zu
sehen sind.)

### 3.2 `src/editor.js` im Einzelnen

- **`ordneNachLage(lage)`** (neu, beim Start und bei jedem Wechsel aus
  `beobachteLage`): am Handy `.toolbar__verlauf` und `#ed-plan` in
  `.bilanz__kopfzeile` (hinter den Kopf), am Rechner zurück
  (`.toolbar__verlauf` als erstes Kind von `#ed-toolbar`, `#ed-plan` ans
  Ende von `.toolbar__actions`). Wird gerade ein Griff gezogen oder läuft
  „Ändern“, wartet der Umzug bis zum Loslassen (wie „Was von außen kommt,
  wartet“ in CLAUDE.md). Beim ersten Mal am Handy die Quellenangabe
  zuklappen (Klasse `maplibregl-compact-show` entfernen, L13).
- **`verlaufBox`** (Z. 1152) ist schon ein festgehaltener Verweis. Alle
  Stellen, die die runden Knöpfe als Teil der Leiste behandeln, fragen
  künftig `toolbar.contains(verlaufBox)`: `freierBereich` (Z. 1599,
  sucht sie neu in der Leiste), `platzFuerLeiste` (Z. 1727) **und
  `freieRechtecke` (Z. 3326–3330)** – dort nimmt `[toolbar, verlaufBox]`
  heute die Oberkante beider als Unterkante des freien Bilds; stünde
  `verlaufBox` in der Kopfzeile (oben 14–33 px), bliebe hochkant kein
  freies Rechteck, und `zeigeImFreien` rückte keinen Vorschlag mehr herein
  (auch nicht nach dem Drehen, T19/T20).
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
  `missMitLaengstenTexten(miss, { mitB: true })`, die Doppelsätze
  `HINWEISE_NACH_SUCHE`) misst sie weiter mit.
- **`freierBereich()`** (Z. 1596): Rechtecke von Leiste, Bilanz (die
  Kopfzeile ist Teil der Bilanz) und den Bedienelementen der Karte
  (`.maplibregl-ctrl-bottom-right`, L13). Daran hängen auch der Griff für die
  Heckenbreite (`breitenLage`) und die Etiketten der Hecken
  (`heckenEtikettenAusrichten`): Stimmen die Rechtecke, weichen beide der
  Spalte von selbst aus.
- **`freieMitte()`** (Z. 1698): quer `{ x: Spalte.links / 2, y: Höhe / 2 }`.
- **`freieRechtecke()`** (Z. 3323): quer ein Rechteck links der Spalte über
  die ganze Höhe (die Bilanz steht in der Spalte); hoch wie heute, mit der
  `contains`-Frage oben. `zeigeImFreien` (Z. 3353) und `schildLage`
  (Z. 3272) brauchen sonst nichts.
- **`seitenEtiketten()`** (Z. 2085–2112): nach `daneben` prüfen, ob das
  Etikett ganz im freien Bild steht (Bildrand, Leiste, Spalte, Bilanz);
  sonst um den kürzesten Weg hereinrücken (L9). Gilt in allen Lagen – am
  Rechner trifft es nur Fälle, die heute abgeschnitten wären. Nicht bei
  Hecken: Ihre Längen stellt schon `heckenEtikettenAusrichten` ins Freie.
- **`aktualisiere()`** (Z. 2976): `chipBox.hidden = nurPruefung ||
  (lage === "quer" && modus !== "neutral")` (L10); nach dem Wechsel der
  Lage einmal `aktualisiere()` und `aktualisiereChipRand()`.
- **Platzhalter** (Z. 2836): „Name“ bei Breite ≤ 374 px.
- **Bilanz-Tipp und Zustandswechsel** (L12): im Klick der Karte zuerst
  `if (lageJetzt() !== "breit" && bilanzKarte.istOffen()) {
  bilanzKarte.klappeZu(); return; }` – vor jeder Wahl oder Ecke; bei jedem
  Wechsel von `modus` (auch per Taste) `bilanzKarte.klappeZu()`; quer
  `toolbar.inert = bilanzKarte.istOffen()`.

### 3.3 `src/main.js` – `passeKarteEin`

```js
const lage = lageJetzt();
if (lage === "quer") {
  const spalte = document.getElementById("ed-toolbar").getBoundingClientRect();
  const r = sichereRaender();
  const padding = { top: Math.max(32, r.oben + 24), left: Math.max(30, r.links + 16),
                    right: breite - (spalte.left - karte.left) + ETIKETT_RAND_RECHTS_PX,
                    bottom: Math.max(28, r.unten + 14) };
  kamera = map.cameraForBounds(rahmen, { padding, maxZoom: 20 });
} else {
  // wie heute (kameraMitLeiste, Bilanz daneben/darunter) – aber:
  // stehen keine runden Knöpfe über der Leiste (mitKnoepfen === leiste),
  // hält der Rand unten ETIKETT_RAND_UNTEN_PX frei statt GRIFF_RAND_PX.
}
```

Beim Drehen (`map.on("resize")`, Z. 1107): erst `ordneNachLage`, dann
`passeKarteEin` – sonst misst sie die Leiste noch in der alten Lage.

---

## 4 Die Zustände – hoch und quer

| Zustand | hoch (Leiste unten) | quer (Spalte rechts) |
|---|---|---|
| Ruhe | Typen-Reihe, Hinweis, „Automatisch ergänzen“ / „Vorschläge prüfen (n)“ / „Schließen“ – i13 zwei Reihen (heute drei) | Typen-Reihe (wischbar), Hinweis; Knöpfe unten, zwei Reihen („Vorschläge prüfen (n)“ und „Schließen“ nebeneinander) |
| Zeichnen (Fläche, Rechteck, Linie, Bäume) | wie heute, Hinweis über den Knöpfen | ohne Typen-Reihe; Segmente über die ganze Breite; Hinweis; Knöpfe unten |
| Bearbeiten | Typen-Reihe, Typ/Name (Typ ganz, 44 px), Hinweis, Knöpfe; Seitenlängen frei | Typ/Name, Hinweis, Knöpfe; alle Griffe und Seitenlängen frei |
| Bearbeiten einer Hecke | wie Bearbeiten; der Griff für die Breite steht auf der Karte, nicht in der Leiste (L15) | wie Bearbeiten; der Griff steht frei neben der Spalte |
| Prüf-Karte Teil A / B | wie heute, Begründung ganz | Karte als Spalte, Begründung ganz, Schild frei; SE mit längsten Texten: Spalte rollt |
| „Ändern“ | wie Bearbeiten | wie Bearbeiten |
| Zauberstab | drei Segmente (schmaler bis 374 px), Satz, „Kleiner“/„Größer“ mit Abstand, „Übernehmen“, „Abbrechen“ (nach dem ersten Übernehmen „Fertig“) | in der Spalte, zwei Knopfreihen, Satz bis drei Zeilen |
| Suche läuft | wie heute | wie heute, in der Spalte |
| Bilanz aufgeklappt | wie heute; Tipp auf die Karte oder Zustandswechsel klappt zu | füllt die Spalte, über der Leiste (Leiste `inert`); Tipp auf die Karte klappt zu |
| Rückfrage-Fenster | unverändert (quer zweispaltig wie heute; in H0 nachmessen, G1) | unverändert |

### 4.1 Was mit Schritt 4 und den Hecken schon da ist

Beides ist eingebaut (Stände oben); die Angaben hier sind am Code
nachgesehen.

- **Zauberstab:** die Zeile „Frei zeichnen | Rechteck | Zauberstab“, mit
  einer Vorschau auf der Karte „Kleiner“/„Größer“ (`#ed-zauber-stufen`),
  „Übernehmen“ und „Abbrechen“; nach dem ersten Übernehmen „Fertig“, das
  Werkzeug bleibt gewählt. „Restfläche als Rasen“ und „Plan ansehen“ stehen
  dabei nicht da. In der Spalte ist dafür Platz (Segmente einzeilig mit
  `padding: 7px 8px`); hoch bleibt die Regel aus Schritt 4 bis 374 px. W2
  (runde Knöpfe in der Südost-Ecke am SE) entfällt, weil die Knöpfe in der
  Kopfzeile stehen. W5: Abstand 8 px.
- **Teil B:** dieselbe Prüf-Karte; Begründungen bis 5 Zeilen (L7). Die
  längste („Teil einer größeren Rasenfläche, nicht aus dem Sommer – unter
  Bäumen kann Rasen fehlen, bitte prüfen.“) braucht hoch bei 375 px drei
  Zeilen; bei 390 px reichen zwei (mit Geist gemessen – die erste Messung
  der App ohne Geist fand dort eine gekürzte). Die Leiste wird dadurch
  nur höher, wenn die Prüf-Karte der höchste Zustand ist (in der Vorschau
  nicht der Fall).
- **Längste Hinweise nach einer Suche:** Schritt 4 hängt den Satz zu Rasen
  und Wegen hinter den zu Bäumen und Hecken (`HINWEISE_NACH_SUCHE` in
  `editor.js`). Der längste hat 211 Zeichen: „99 Gebäude aus dem Kataster
  übernommen. Bäume, Hecken oder Gartenhäuser hat das Höhenmodell nicht
  gefunden. Im Winterbild ist kaum Grün zu sehen – Rasen und Wege bitte mit
  dem Zauberstab oder selbst einzeichnen.“ `platzFuerLeiste` misst ihn hoch
  mit, darum schrumpft „heute“ (Abschnitt 0). In der Empfehlung bleibt das
  Grundstück auf allen Größen gleich groß (Vorschau); der Satz steht überall
  ganz da, nur am SE quer rollt die Spalte dafür 25 px, und am SE hoch liegt
  die Leiste über 11 % des Grundstücks (heute 18 %).
- **Hecken:** Der Hinweis „1,2 m breit – zum Ändern am Doppelpfeil ziehen. …“
  macht die Leiste nie höher als der beim Zaun (Prüfung EB42 dort). Zum
  Griff siehe L15.

### 4.2 Was Schritt 5 dazubringt (Planansicht – Regeln, kein Umbau in Lücke 4)

Die Planansicht hat ihre eigene Lage (`lage-hochkant/quer/breit`,
`planansicht.css`; Unterschied zu `lage.js` siehe L1). Lücke 4 ändert sie
nicht, gibt Schritt 5 aber diese Regeln mit (für dessen Bauplan, Punkte
PA2–PA5 und F4):

- **Quer** stehen die neuen Karten („Stelle“, „Boden“, „Fingerprobe“,
  Steckbrief mit Monats-Band) in der Spalte rechts, wo schon die Legende
  steht (`min(250px, 44vw)`), nicht unten zwischen linker Spalte und
  Knöpfen (`dialog.planansicht.lage-quer .plan-steckbrief`, heute). Weiter
  „eine Karte zur Zeit“.
- **Hoch** unten wie geplant; Umschalter „Bestand · Sonne · Boden“ unten
  links; Zeitraum-Knöpfe bei 320 px mit „Jahr“.
- Tippflächen 44 px ohne Überlappung (L8), nichts abgeschnitten bei 320 px,
  kein Text über dem Plan, den der Finger braucht.
- Der Tipp im Thema Sonne (Karte „Stelle“) wird wie im Editor erst nach
  dem Loslassen ohne Zug ein Tipp (8 px Schwelle).
- Ein Knopf „Sonne“ im Editor (nur falls Schritt 5 F1 mit b/c beantwortet
  wird, Punkt F4) kommt in die Luftbild-Zeile der aufgeklappten Bilanz –
  die Kopfzeile bleibt, wie sie ist.

---

## 5 Risiken

| Risiko | Folge | Gegenmittel |
|---|---|---|
| Safari zeichnet anders als Chromium (`<select>`-Breite, `dvh`, `env()`, `position: sticky` in Scroll-Behältern, `:has()`) | Typ doch knapp, Spalte ragt unter die Notch, Knöpfe rollen weg | Werte mit Luft (64 %); Vorschau als Testseite am iPhone der Nutzerin vor dem Einbau (F4); Fallback ohne `sticky`: Knöpfe außerhalb des Scroll-Bereichs (wie die Vorschau mit `toolbar__oben/unten`); `:has()` kann Safari seit 15.4 |
| Drehen mitten im Ziehen, Zeichnen oder „Ändern“ | Umzug der Knöpfe unter dem Finger | `ordneNachLage` wartet bis zum Loslassen; Test „drehen während eines Zugs“ |
| Zwei Anordnungen (hoch/quer) verdoppeln die Kombinationen | Lücken in den Tests | ein eigener Test `handy` (7.3) über alle Geräte und Zustände, gestaffelt; bestehende Tests behalten ihre Geräte |
| Rückgängig oben ist weiter weg für den Daumen | weniger bequem einhändig | Frage F3; Rückfall „Fußzeile“ beschrieben (Abschnitt 1) |
| Quer keine Typen-Reihe beim Zeichnen | Typwechsel braucht „Abbrechen“ | Hinweis nennt den Typ; im Entwurf gesagt; Prüfung im Test |
| Lange Gartennamen in der Kopfzeile | „Breitgarten 40…“ (129 px breit) in Ruhe am SE und am SE 2./3., hoch und quer; am iPhone 13 in Safari passt „Breitgarten 40×30“, beim Zeichnen, Bearbeiten und Prüfen (ohne „Plan“) überall | gewollt einzeilig (sonst rückten die Knöpfe); ganz zu sehen in „Meine Gärten“; „Plan“ wo eng nur als Symbol. Kein `title` als Ersatz – am Handy wirkt er nicht |
| Zoom-Knöpfe am Handy weg (L13) | wer sie benutzt hat, sucht sie | gezoomt wird am Handy mit zwei Fingern (die Nutzerin: „Zoomen klappt super“); im Entwurf gesagt; am Rechner bleiben sie |
| SE quer, längste Texte der Prüf-Karte | Spalte rollt 23 px (Statuszeile) | Antworten bleiben zu sehen; nur am kleinsten Handy; mit üblichen Texten passt sie (gemessen) |
| Niedrige oder schmale Rechner-Fenster bekommen die Handy-Anordnung (L14) | eine sichtbare Änderung am Rechner | gewollt (dort besser); Prüfung 1000 × 450 und 560 × 800 mit Maus und Tastatur; die Fenster ab 600 × 481 bleiben exakt gleich (Grundlinie) |
| Einbau gleichzeitig mit den Hecken, Schritt 4 oder Schritt 5 | Konflikte in `editor.js`, `main.js`, `style.css` | strikt nach den Hecken und Schritt 4 (beide live) und vor dem Einbau von Schritt 5 |
| `verlaufFesthalten` am Handy nur noch scheinbar nötig | jemand entfernt es später, der Rechner verliert den Schutz | Kommentar; Rechner-Tests der runden Knöpfe bleiben |

---

## 6 Reihenfolge

Erst wenn **die Hecken (Breite und Grün) und Schritt 4 live sind** – alle
ändern `editor.js`, `style.css` und die Tests, Schritt 4 auch `main.js`. Vor
dem Einbau von Schritt 5 (der die Planansicht erweitert, Lücke 4 gibt ihm
die Regeln aus 4.2).

- **H0 Vorbereitung:** neue Arbeitskopie vom dann aktuellen Live-Stand
  (prüfen, dass Hecken und Schritt 4 darin stecken); Messaufbau mit Geist
  (Abschnitt 2); Messung (`messen.cjs`) für diesen Stand wiederholen, dazu
  die Hecke mit ihrem Griff (L15); Rechner-Grundlinie speichern (7.4);
  **nachmessen, was bisher nur hochkant geprüft ist:** „Meine Gärten“ quer
  (S1 – Regel: quer mindestens zwei Gärten ganz zu sehen, sonst bekommt die
  Liste quer mehr Höhe), die Suche quer mit Tastatur (S4), die
  Grundstückswahl am SE und quer samt Rückfrage-Fenster (G1) – was dort
  verdeckt ist, kommt mit in H3, sonst bleibt es; Rückmeldung zu den Fragen
  F1–F5 und – wenn F4 = a – zur Testseite am iPhone.
- **H1 Gerüst quer:** `lage.js`, CSS-Abschnitt 13 (quer), `passeKarteEin`
  quer, `freierBereich`/`freieRechtecke`/`freieMitte`, MapLibre-Elemente.
- **H2 Kopfzeile:** `index.html` (Kopfzeile, Plan-Symbol, Trenner,
  amtliche Zeile), `ordneNachLage`, `verlaufBox`-Stellen samt
  `freieRechtecke`, Typen-Reihe quer, `luftbildzeile.js`.
- **H3 Hochkant aufräumen:** Hinweis über den Knöpfen, Typ-Auswahl,
  Platzhalter, Begründung, Tippflächen, „Kleiner“/„Größer“, Bilanz-Tipp,
  Seitenlängen hereinrücken, Rand unten (L9).
- **H4 Schritt-4-Zustände** in der Spalte prüfen (Zauberstab, Teil B,
  Statuszeile), `platzFuerLeiste` hoch neu messen.
- **H5 Tests:** `handy.test.cjs`, `lage.test.mjs`, die sieben „HINWEIS
  (offen)“ und der Griff der Heckenbreite zu Prüfungen (7.1), angepasste
  Teile (7.2); alle Browser-Tests
  (mit Schritt 4 rund eine Stunde, dazu `handy` etwa 25 min), `npm test`.
- **H6 Abschluss:** CLAUDE.md (auch die Laufzeit der Browser-Tests);
  Prüfung (Workflow wie bei Lücke 3); Messung vorher/nachher in den
  Bericht; veröffentlichen nach der vereinbarten Arbeitsweise; die
  Testseite (falls F4 = a) wieder entfernen.

---

## 7 Tests

### 7.1 Aus „HINWEIS (offen)“ werden Prüfungen

| # | Fundstelle (Stand feb7390) | wird zu |
|---|---|---|
| 1 | `tests/zeichnen.test.cjs:1495` (T14, Ausnahme Z. 1488–1494) – Zaun an der Südgrenze quer unter der Leiste | Quer (i13-q, i13-qs, SE-q): Griffe, Pille und Seitenlänge des Zauns frei, nicht unter der Spalte; die „AUSNAHME, vorläufig“ fällt weg |
| 2 | `tests/zeichnen.test.cjs:4405` (T65) – „Nachbarbaum“/„Gewächshaus“ abgeschnitten (SE) | SE und SE3: Auswahl mindestens so breit wie Text + Pfeil, für jeden Typ der Art |
| 3 | `tests/zeichnen.test.cjs:4545` (T68) – Leiste in Ruhe verdeckt den Süden (SE quer) | Quer: Grundstück samt Seitenlängen frei, ohne und mit Vorschlägen, mit dem längsten Hinweis |
| 3b | `tests/zeichnen.test.cjs:4568` – „HINWEIS (Bauplan 6.4)“: „Plan ansehen“ kostet eine Knopfreihe | Hoch: „Plan“ in der Kopfzeile; Ruhe mit Vorschlägen höchstens zwei Knopfreihen (i13, SE3) |
| 4 | `tests/vorschlaege.test.cjs:962` (T8) – Begründung quer mit „…“ | Jede Begründung aus `LAENGSTE_TEXTE` (beide Teile) ganz, auf allen Geräten hoch und quer |
| 5 | `tests/vorschlaege.test.cjs:964` (T8) – Leiste verdeckt den Süden (SE quer) | SE-q: Südrand frei, auch mit offener Prüf-Karte |
| 6 | `tests/vorschlaege.test.cjs:1510` (T19) – Schild nach dem Drehen nicht frei | SE quer gedreht: Schild „Vorschlag 3“ ganz frei (in der Vorschau nachgestellt: Nachbarbaum weit im Westen, hoch → quer → hoch, frei) |
| 7 | `zauberstab-bedienung.test.cjs:903` (Schritt 4, Stand 96d022b) – runde Knöpfe ragen in die Südost-Ecke (SE) | SE: runde Knöpfe in der Kopfzeile, Südrand und Seitenlängen frei, auch mit dem längsten Satz |
| 8 | kein Vermerk im Test, nur „Noch offen“ in CLAUDE.md (Hecken, Stand c7b97ef): Griff der Heckenbreite am SE quer oft nicht zu erreichen; EB41 prüft ihn bisher nur hochkant | SE-q, SE3-q, i13-qs: eine Hecke an jeder Grenze (auch eine 2 m kurze) – der Griff steht ganz frei |

Dazu entfallen im Kopf von `zeichnen` (Z. 117–127, 159–170) und
`vorschlaege` (Z. 49–54) die Absätze über diese Vermerke.

### 7.2 Bestehende Tests, die sich ändern

- **`zeichnen`:** runde Knöpfe (42 × `#ed-zurueck`, 15 × `#ed-vor`, 14 ×
  `.toolbar__verlauf`): Klicks gehen weiter über die IDs. Die Teile zum
  Festhalten und Gleiten (Q10, Z. 2057, 2213, 2433 …) laufen am Rechner wie
  bisher; am Handy prüfen sie stattdessen „bewegt sich nicht“. Z. 512
  (`leiste.querySelector('.toolbar__verlauf')`) → `document.querySelector`.
  T66–T70 (Leiste in Ruhe, „Plan ansehen“): neue Sollwerte (Abschnitt 2).
  T20–T23, T27–T33 (Griffe und Seitenlängen am Südrand und in der
  Südost-Ecke frei) zusätzlich quer. T65: siehe 7.1.
- **`vorschlaege`:** T7/T8 (Prüf-Karte am SE, hoch und quer), T19/T20
  (Schilder und Drehen) – quer in der Spalte; „Später“ bleibt in der Karte.
  Die runden Knöpfe sucht der Test an mehreren Stellen in der Leiste:
  Z. 241 (`ueber`), Z. 878 und 1302 (`leiste.querySelector('.toolbar__verlauf')`,
  ausgewertet u. a. in Z. 891, 952, 964 als `m.knoepfe`) – am Handy
  stehen sie in der Kopfzeile. SH1/SH4 (Z. 1307, 1321) erwarten „Plan
  ansehen“ unter den Knöpfen der Leiste – am Handy steht er in der
  Kopfzeile.
- **`rasen-bilanz`:** T7–T9 (Bilanz quer, Grenze 599/600 px): quer jetzt in
  der Spalte, auch bei 568 × 320; die Grenze 599/600 gilt nur noch für
  „hoch“ gegen „breit“. Die amtliche Fläche (Prüfung „die amtliche
  Fläche“) steht am Handy aufgeklappt in den Einzelheiten.
- **`planansicht`:** „Plan ansehen“ im Editor ist am Handy das Symbol bzw.
  „Plan“ (`aria-label` „Plan ansehen“, `textContent` unverändert); B2
  (Z. 2516: „hinter „Schließen““) prüft am Handy die Kopfzeile. Locator
  über `#ed-plan`.
- **`rasenwege`, `zauberstab-bedienung`** (Schritt 4): Leistenhöhen hoch
  neu, Zauberstab und Teil B zusätzlich quer. `zauberstab-bedienung`
  misst `knoepfeOben`/`knoepfeLinks` an `.toolbar__verlauf` (Stand 96d022b
  Z. 872–903 und 968–979) – am Handy entfällt das (Knöpfe in der
  Kopfzeile).
- **Hecken-Teile** (`zeichnen` T71–T77, `vorschlaege` T30, Stand c7b97ef):
  bleiben; EB41 (Griff an jedem Rand frei) und EB42 (Leiste nicht höher)
  laufen am Handy zusätzlich quer. `rasen-bilanz` T12 (Hecke als Grün,
  Stand eb85edf) läuft nur am Rechner und bleibt.
- **`gaerten`, `feinheiten`, `ablauf`:** „Schließen“ bleibt in der Leiste –
  voraussichtlich keine Änderung außer Lage-Prüfungen am Handy; dazu die
  Messungen aus H0 (S1, S4, G1).

### 7.3 Neuer Browser-Test `handy` (`tests/handy.test.cjs`)

Ohne Netz: Kataster- und Höhen-Nachbau, Luftbild und Archiv nachgestellt
wie in `zeichnen`/`vorschlaege`; die erfundenen Gärten der Messung
(40 × 30 mit 7 Vorschlägen und Teil B und abweichender amtlicher Fläche,
7 × 30, 80 × 45, 12 × 9, 45 × 12). In `tests/browser.cjs` eintragen.

- **Geräte gestaffelt:** alle aus Abschnitt 2 nur für H1 und H5 (Ruhe,
  Bearbeiten Süd-Beet, Prüf-Karte); alle übrigen Prüfungen an SE, SE-q,
  i13 und i13-qs; H6 an der Grundlinie, L14 an PC-niedrig und PC-schmal.
- **Zustände:** Ruhe (± Vorschläge, längster Hinweis, längster Doppelsatz),
  Zeichnen (Rasen vor der ersten Ecke, Gewächshaus, Ecken, Rechteck, Linie,
  Bäume), Bearbeiten (Süd-Beet, Beet in der Südost-Ecke, Zaun Süd, Hecke Ost
  und Süd, Nachbarbaum, Gewächshaus, Ecke löschen), Prüf-Karte A und B mit
  den längsten Texten, „Ändern“,
  Zauberstab mit dem längsten Satz, Suche läuft, Bilanz aufgeklappt.
- **Prüfungen je Zustand:**
  - H1 Grundstück frei: Südkante, Seitenlängen des gewählten Objekts,
    Griffe (auch zum Drehen und für die Heckenbreite), Pille, Schild nicht
    unter Leiste, Spalte, Bilanz, Kopfzeile oder den Bedienelementen der
    Karte, nicht aus dem Bild.
  - H2 Nichts abgeschnitten: Typ-Auswahl, Begründungen, Knöpfe – über die
    Breite des Texts (`Range.getBoundingClientRect()` gegen die
    Innenbreite), nicht `scrollWidth` (der unsichtbare Rand aus L8 zählt
    dort mit: +3 px), Statuszeile; am SE quer darf die Spalte mit den
    längsten Texten rollen (L2), Antworten und Knöpfe müssen zu sehen sein.
  - H3 Kopfzeile: Rückgängig, Wiederholen, „Plan“ dort; ihre Lage in allen
    Zuständen gleich (± 0 px) – auch mit abweichender amtlicher Fläche,
    Sommerbild-Vermerk und einem langen Namen, auch aufgeklappt; quer
    beginnt die Leiste unter der Kopfzeile.
  - H4 Tippflächen: von der Mitte jedes Knopfs, Felds und Typs aus mit
    `elementFromPoint` mindestens 44 px; 1–3 px über und unter ihm nie ein
    anderer Knopf – ausdrücklich auch in der Prüf-Karte („Stimmt“ über
    „Alle n übernehmen“), in der Typen-Reihe, in der Kopfzeile (3 px links
    neben ↶ nicht der Kopf) und bei „Sommerbild“ unter ↶/↷; dazu echte
    Fingertipps 3 px daneben.
  - H5 Größe: quer mindestens die Sollwerte, hoch nicht kleiner als vorher.
  - H6 Rechner gleich: Grundlinie (7.4) ± 1 px.
  - H7 Drehen hoch → quer → hoch in jedem Zustand: alles wieder an seinem
    Platz, gezeigter Vorschlag im Bild (auch ein Nachbarbaum weit im
    Westen), kein Seitenfehler; Drehen während eines Zugs am Griff.
  - H8 Bilanz aufgeklappt, **hoch und quer**: Tipp auf die Karte klappt zu
    und wählt nichts; ein Zustandswechsel klappt zu; quer ist die Leiste
    solange `inert` (kein Knopf darunter fokussierbar) und ganz verdeckt,
    und die letzte Zeile der Bilanz steht ganz in der Spalte (auch SE-q).
- **Laufzeit:** etwa 25 Minuten (die Messung brauchte für 405 Zustände 19
  Minuten); die Angabe für alle Browser-Tests in CLAUDE.md wächst
  entsprechend.
- Bildschirmfotos nach `tests/ausgabe/handy/`.

### 7.4 Rechner-Grundlinie

In H0 (vor dem Umbau) misst ein kleines Skript am Rechner (1280 × 800,
1366 × 768, 1280 × 720 und 600 × 700) in jedem Zustand die Rahmen von
Leiste, Bilanz, runden Knöpfen, Zoom-Knöpfen, Quellenangabe und Grundstück
und speichert sie (`tests/daten/handy-grundlinie.json`); `handy` H6
vergleicht danach. Damit ist „am Rechner wird nichts schlechter“ eine
Prüfung, kein Versprechen. Das schmale Mausfenster 560 × 800 bekommt
gewollt die Hochkant-Anordnung (L14); dort prüft `handy` mit Maus und
Tastatur: Strg + Z/Y, Esc, Entf, Enter im Namensfeld, der Hinweis unter der
Maus bei „Automatisch ergänzen“.

### 7.5 `npm test`

`tests/lage.test.mjs`: `lageJetzt` für alle Geräte aus Abschnitt 2 und die
Grenzen 599/600 px Breite und 480/481 px Höhe (mit einer nachgestellten
`matchMedia`), Breite der Spalte (`clamp`) für 568, 667, 750, 844, 932 px,
`sichereRaender` mit und ohne Werte.

---

## 8 Was am Gerät zu prüfen bleibt

Nur am iPhone der Nutzerin (am besten mit der Vorschau als Testseite, etwa
`public/handy-test.html`, F4):
die echte Sichtfläche in Safari quer (Ränder, Notch auf beiden Seiten),
die Breite der Typ-Auswahl in Safari, `position: sticky` in der Spalte,
die Tastatur beim Namensfeld (hoch und quer), ob ein Zwei-Finger-Zug auf
Leiste oder Bilanz die ganze Seite vergrößert (Q4) und ob Wischen vom
linken Rand die App verlässt (Q5). Je nach F5 auch in der Claude-App.

---

## 9 Was bewusst nicht in Lücke 4 kommt

- **Größere Griffe** (Ecken 18 px ohne Zusatzrand): An ihnen hängen die
  Regeln für Tipp und Zug (8 px Schwelle, erste Ecke, Doppeltipp) – ein
  eigener kleiner Schritt nach der Probe am Gerät.
- **Tastatur** (VisualViewport beim Namensfeld, B5), **Seitenzoom
  sperren** (Q4), **Zurück-Wischen** (Verlaufseintrag für den Editor, Q5):
  erst, wenn die Probe am Gerät zeigt, dass es stört (F5).
- **„Meine Gärten“ je Browser getrennt** (S3): nur ein Hinweis, wenn F5 =
  b.
- **Die Planansicht** (Schritt 3) – unverändert; Schritt 5 übernimmt die
  Regeln aus 4.2. Ob sich das Blatt am iPhone flüssig anfühlt (PA1), hat die
  Rückmeldung zur Testseite beantwortet („Zoomen klappt super“).
- **Rechenzeit des Zauberstabs** (W4) – kein Platzproblem, gehört zu
  Schritt 4.
- **Die Bilanz am SE hochkant mit „Sommerbild gerade nicht abrufbar“**
  (F3, eine Zeile höher, bekannt): Aufgeklappt deckt sie das Grundstück
  ohnehin zu; ein Tipp auf die Karte klappt sie zu (L12).
- **Aus den Varianten B und C** (Kacheln, „⋯“, Griff zum Einklappen) – im
  Entwurf verworfen; die Vorschau zeigt sie zum Vergleich.
- **Texte:** keine Änderung an Hinweisen, Begründungen oder Statuszeilen –
  die Empfehlung kommt ohne kürzere Fassungen aus (eine Kurzform der
  Statuszeile auch für Teil A hätte am SE quer das Rollen erspart; dafür
  ändert sich kein Text).

---

## 10 Vorschau (für den Einbau nützlich)

- `vorschau/handy-vorschau.html` – eine Datei, erzeugt mit
  `node entwurf-luecke4/vorschau/quelle/baue.mjs` aus
  `vorschau/quelle/vorlage.html` (enthält die echte `src/style.css` und die
  Schrift Geist). Fassungen über das Fenster „⚙ Vorschau“ oder die
  Adresse: `#v=heute|a|b|c|empf&z=ruhe|zeichnen|bearbeiten|bearbeiten-lang|bearbeiten-hecke|pruefen|pruefen-b|pruefen-west|zauberstab|bilanz&g=breit|schmal`,
  `?foto=1` blendet die Lasche aus. Der Garten 40 × 30 hat eine
  abweichende amtliche Fläche (1.203 m², wie der Testgarten); die
  Bedienelemente der Karte stehen in echter Größe da; beim gewählten
  Objekt stehen seine Seitenlängen.
- Zauberstab, Teil B, Hecken als Band und der Griff für ihre Breite stehen
  in jeder Fassung da, auch in „Heute“ – sie kommen ja vor Lücke 4. Die
  Größe des Grundstücks in „Heute“ ist die ohne die Doppelsätze aus 4.1.
- Werkstatt (nicht im Projekt), unter `werkstatt-l4/einarbeiten/skripte/`:
  `fotos.cjs` (Fotos und Maße, `masse.json`), `uebersicht.cjs`
  (`uebersicht.txt`), `pruefe.cjs` (alle Zustände mit längsten Texten:
  Tipp-Höhen, Nachbarn, Überlauf, Seitenlängen), `tippen.cjs` (echte
  Fingertipps, Bilanz quer, VoiceOver-Name), `kopf.cjs` (Kopfzeile mit
  amtlicher Fläche, Sommerbild-Vermerk, langem Namen), `drehen.cjs` (P3),
  `rechner.cjs` (Fenstergrößen), `bedienung.cjs` (Bedien-Test aller
  Fassungen), `bilder.py` (Übersichtsbilder), `messen.cjs` (Live-App mit
  Geist). Neu unter `werkstatt-l4-abschluss/skripte/`: dieselben Skripte mit
  dem Zustand `bearbeiten-hecke`, dazu `hecke-grenzen.cjs` (Griff an jeder
  Grenze, Ziehen), `doppelsatz.cjs` (längster Hinweis nach einer Suche) und
  `messen-s4.cjs` (die App mit Schritt 4).

---

## 11 Abhak-Liste: alle 41 Punkte des Inventars – und einer, der dazukam

(Links stehen die Kürzel des Inventars, auch „F1“ bis „F4“. In der rechten
Spalte meinen F1–F5 die Fragen aus `fragen.md`.)

| Punkt | worum es geht | gelöst durch / verschoben, weil |
|---|---|---|
| S1 | „Meine Gärten“ quer nur 90–160 px hoch | H0: nachmessen; Regel dort (mind. zwei Gärten ganz zu sehen) |
| S2 | kleine Aktionen in der Liste (32 px) | L8 (`.garten__aktion` 44 px); „Löschen“ neben „Als Datei sichern“ bleibt (gewollt) |
| S3 | Gärten je Browser getrennt | F5 (Hinweis in „Meine Gärten“ bei b; Rat: Safari) |
| S4 | Suche quer mit offener Tastatur ungeprüft | H0: nachmessen; Tastatur sonst am Gerät (8) |
| G1 | Grundstückswahl am SE und quer, Rückfrage-Fenster ungeprüft | H0: nachmessen; Rückfrage-Fenster bleibt (quer zweispaltig) |
| R1 | SE quer: Leiste verdeckt in Ruhe den Süden | L1, L2, L9 – 0 % (gemessen) |
| R2 | hochkant kostet „Plan ansehen“ eine Knopfreihe | L3, L4 – i13 und SE3 zwei Reihen |
| R3 | iPhone 13 quer: Grundstück sehr klein | L2, L9 – 344 × 258 statt 150 × 114 |
| R4 | längste Hinweise machen die Leiste höher | hoch `platzFuerLeiste` (wie heute), quer Spalte – passt (gemessen) |
| Z1 | Zeichnen quer ungeprüft, Leiste hoch | L2, L10 – frei (gemessen) |
| B1 | quer beim Bearbeiten Süden verdeckt | L2, L9 – 0 von 6 Griffen, Seitenlängen frei |
| B2 | Typ-Auswahl am SE abgeschnitten | L6 – ganz |
| B3 | langes Etikett ragt unter den runden Knopf | entfällt (unten keine runden Knöpfe mehr) |
| B4 | SE hochkant an der 55-%-Grenze | L3 – frei |
| B5 | Namensfeld und Tastatur | verschoben (9), am Gerät (8) |
| P1 | Begründung quer gekürzt | L7, L11 – ganz |
| P2 | Prüf-Karte quer verdeckt den Süden | L2, L11 – frei |
| P3 | Schild nach dem Drehen nicht frei | L2, `freieRechtecke` quer und hoch (3.2) – in der Vorschau nachgestellt, frei; Prüfung H7 |
| P4 | Prüf-Karte am iPhone 13 quer ungemessen | gemessen: passt mit allen längsten Texten |
| P5 | Teil B (Schritt 4) | L7; Kurzform der Statuszeile bleibt |
| W1 | drei Segmente in einer Zeile | hoch C9-Regel, quer einzeilig in der Spalte |
| W2 | Zauberstab: runde Knöpfe in der Südost-Ecke (SE) | L3 – frei |
| W3 | Zauberstab quer ungemessen | Spalte – gemessen, frei |
| W4 | Rechenzeit des Zauberstabs | verschoben (9): kein Platzproblem, Schritt 4 |
| W5 | „Kleiner“/„Größer“ dicht beieinander | L8 (8 px Abstand) |
| F1 | Bilanz quer: kaum Platz zum Aufklappen | L12 (in der Spalte) |
| F2 | SE quer: Bilanz in der Hochkant-Anordnung | L1 (quer nach Höhe) |
| F3 | 320 px: aufgeklappt eine Zeile höher | bleibt (9): bekannt, Tipp auf die Karte klappt zu |
| F4 | Schritt 5: Knopf „Sonne“ in der Luftbild-Zeile | Regel 4.2 |
| PA1 | Planansicht nur am Gerät zu prüfen | beantwortet (9): „Zoomen klappt super“ |
| PA2–PA5 | Schritt 5: Kopf, Karten, Tippen, Warten | Regeln 4.2 |
| Q1 | Testgrößen ≠ echtes Safari | Geräte-Tabelle (Safari-Sichtfläche, Ränder), F4, (8) |
| Q2 | Ursache „Süden verdeckt“ (55-%-Grenze) | quer entfällt (Spalte), hoch ohne runde Knöpfe |
| Q3 | Tippziele unter 44 pt | L8 – jedes ≥ 44 px, ohne Überlappung (gemessen) |
| Q4 | Seitenzoom von Safari im Editor | am Gerät (8), dann ggf. (9) |
| Q5 | Zurück-Wischen im Editor | am Gerät (8), dann ggf. (9) |
| Q6 | sichere Ränder quer | L2 (`max(8px, env())`), am Gerät (8) |
| Q7 | Grundsatz Querformat | F1 |
| neu | Griff der Heckenbreite am SE quer nicht zu erreichen (kommt mit den Hecken) | L2, L15 – frei (gemessen) |

---

## 12 Nach der Prüfung (25.12.): was sich geändert hat

Eingearbeitet (Prüfung „Bedienung“ und „Machbarkeit“, alle Funde
„mittel“, die kleinen „niedrig“):

- Kopfzeile fest 56 px, alles einzeilig, amtliche Fläche aufgeklappt in den
  Einzelheiten, „Sommerbild 2024“ statt der Fläche – ↶/↷ rücken nie, quer
  überlappt die Bilanz die Leiste nicht mehr (L3; vorher sprangen sie 9 px).
- Bilanz quer aufgeklappt: Tipp auf die Karte und Zustandswechsel klappen
  zu, Leiste `inert` (L12).
- SE quer: zwei Ruhe-Reihen, knappere Abstände, die ganze Spalte rollt
  statt eines Teils; mit den längsten Texten der Prüf-Karte rollt sie
  23 px (L2, L11).
- Tippflächen ohne Überlappung (Prüf-Karte 8 px Reihenabstand), Typen-Reihe
  ohne abgeschnittenen Rand, ↶/↷ 44 px auch am SE, Felder 44 px,
  „Sommerbild“ und „Später“ mit Rand (L8).
- Seitenlängen: quer rechts 52 px, hoch unten 28 px, sonst hereinrücken
  (L9); neue Sollwerte (SE-q 178 × 134, SE3-q 277 × 208, i13-qs 344 × 258).
- Bedienelemente der Karte: am Handy ohne Zoom-Knöpfe, Quellenangabe
  zugeklappt, quer neben der Spalte (L13).
- `freieRechtecke` mit `toolbar.contains(verlaufBox)` (3.2).
- Messaufbau mit Geist; „App heute“ und alle Sätze im Entwurf mit Geist
  nachgemessen (Abschnitt 0, 2; Entwurf Abschnitt 1).
- `.seg-group` hochkant nicht gestreckt (L5), H2 über die Textbreite,
  7.2 um die Stellen in `vorschlaege`, `zauberstab-bedienung`,
  `planansicht` ergänzt, ein Textknoten für `#ed-plan` (L4), „Plan“ grau,
  mit `aria-label`.
- L1 (Planansicht hat eine eigene Lage), L14 (schmale Fenster), Grundlinie
  um 600 × 700 und Prüfung 560 × 800, Test `handy` gestaffelt (25 min),
  Heckenbreite (L15), Abhak-Liste (11), P3 in der Vorschau nachgestellt.
- Fragen: F1 und F5 ohne Empfehlung (sie fragen nach Tatsachen), der Rat
  „Safari“ steht getrennt darunter.

Danach noch dazugekommen (Endkontrolle am Nachmittag des 25.12.):

- Hecken (Breite und Grün) und Schritt 4 sind eingebaut und werden
  vorausgesetzt (Kopf, 4.1, 6); L15 beschreibt jetzt, was da ist, statt es
  zu empfehlen. Prüfung 8 in 7.1 für den Griff der Heckenbreite.
- Doppelsätze nach einer Suche (211 Zeichen): gemessen, L2 und Sollwerte
  richtiggestellt; „heute“ ist mit Schritt 4 hochkant kleiner (Abschnitt 0).
- 3.1: die Medien-Abfrage für „Plan“ (nur bis 374 px ohne Text) und die
  Ecken von „Kleiner“/„Größer“; 7.2: Zeilen in `zauberstab-bedienung`;
  Laufzeit der Browser-Tests rund eine Stunde.
- Vorschau: Hecken als Band in echter Breite, Griff zum Ziehen, Zustand
  `bearbeiten-hecke`; der Pfeil zum Drehen steht wie in der App (44 px über
  dem Objekt, ist dort kein Platz, darunter); alle Fotos und Maße neu – die
  übrigen Werte sind gleich geblieben.
- Nachgemessen und berichtigt: der Platz für den Gartennamen in der
  Kopfzeile (L4, Abschnitt 5); neu gesagt: was beim Hereinrücken eines
  Vorschlags jenseits der Grenze mit dem Grundstück geschieht (Abschnitt 2).
- Die aufgeklappte Bilanz füllt quer die Spalte und steht etwas enger:
  Vorher war ihre letzte Zeile am iPhone 13 und am SE quer angeschnitten,
  und unter ihr schaute ein Streifen der Leiste hervor (L12, 3.1, H8).
- `fragen.md` kürzer und ohne Fachwörter.

Nicht oder anders umgesetzt:

- **Seitenlängen nach innen klappen** (Vorschlag „Machbarkeit“): stattdessen
  hereinrücken – innen lägen sie bei kleinen Objekten unter der Pille.
- **Fünfzeilige Begründung als Sollwert in der Spalte am SE quer**: kein
  heutiger Text braucht mehr als drei Zeilen; schon mit den längsten Texten
  rollt die Spalte dort 23 px. Statt einer Kurzform (Textänderung) rollt
  die ganze Spalte, die Antworten bleiben zu sehen.
- **↶/↷ oben statt mittig ausrichten**: nicht nötig, die Kopfzeile ist fest
  56 px hoch – gleiche Wirkung.
- **`lage.js` auch in der Planansicht**: erst mit Schritt 5 (L1).
- **„Heute“-Fehler P3 in der Vorschau**: Die Vorschau rückt Vorschläge
  einfacher herein als die App und zeigt den Fehler von T19 darum nicht;
  belegt ist er durch T19, die Lösung durch die nachgestellte Drehung.

---

## 13 Stand nach Fahrplan-Schritt 4 (H0)

Gemessen und nachgesehen am 25. und 26.12.2026 am veröffentlichten Stand
6c6a24e – mit den Hecken in echter Breite, den Hecken als Grün und Schritt 4
(Rasen und Wege, Zauberstab). An der App ist dafür nichts geändert. **Wo dieser
Abschnitt den Abschnitten 0–12 widerspricht, gilt er**; die Abschnitte selbst
stehen da wie zuvor.

### 13.1 Kurz gesagt

- **Der Plan trägt weiter.** Alle Festlegungen (L1–L15), die Sollwerte und die
  Reihenfolge H1–H6 bleiben. Alle Namen, Klassen und Kennungen gibt es noch,
  nur die Zeilen sind verschoben (13.4, 13.7).
- **„Heute“ ist hochkant nicht kleiner geworden.** Die 278 × 210 Bildpunkte am
  iPhone 13, vor denen Abschnitt 0 warnt, sind vor der Veröffentlichung
  behoben worden: Es sind weiter 304 × 230 (13.2, 13.3).
- **Quer ist es so schlecht wie beschrieben:** Am iPhone 13 quer liegen beim
  Bearbeiten am Südrand 9 von 10 Griffen (auch die Pille) und alle
  Seitenlängen unter der Leiste; am kleinsten Handy quer gehen 11 von 69
  Zuständen gar nicht, weil sich das Objekt (einmal der Knopf „Sommerbild“)
  nicht antippen lässt.
- **Neu für H3:** „Meine Gärten“ zeigt quer auf keinem Handy außer dem größten
  zwei Gärten ganz, die Suche quer mit Tastatur kaum einen Treffer, und bei
  der Grundstückswahl bleibt ein Streifen von 98 bis 153 Bildpunkten (13.6).
  Das Rückfrage-Fenster ist überall ganz zu bedienen und bleibt.
- **Am Plan sind drei Dinge zu ändern:** `passeKarteEin` braucht hochkant
  einen eigenen kleinen Zweig, wenn die runden Knöpfe umziehen (13.5,
  Punkt 1). In Safari quer müssen Pille, Griffe und Schild den Rand neben der
  Kamera-Aussparung kennen (13.5, Punkt 12). Und vier CSS-Regeln aus 3.1
  wirken in der App nicht wie gedacht (13.9) – eine davon ist gefährlich:
  Wörtlich übernommen, träfe **jeder** Tipp in „Meine Gärten“ den Knopf
  „Löschen“.
- **Die Sollwerte sind erreichbar:** Mit der nachgestellten neuen Anordnung
  kommen sie in der App selbst heraus, auf allen neun Handy-Größen. Quer ist
  das Grundstück 1,6- bis 2,4-mal so breit zu sehen wie heute, außer in den
  beiden erlaubten Fällen (13.10) ist nichts davon verdeckt, und jedes Objekt
  lässt sich antippen.

### 13.2 Vorher: so sieht es heute aus

Garten 40 × 30 m; Größe als Rahmen in Bildpunkten, wie in Abschnitt 0. Danach
steht je Gruppe der **schlimmste** Wert: wie viel Prozent des Grundstücks
verdeckt sind.

| Gerät | Grundstück 40 × 30 m | Ruhe | längster Hinweis | Zeichnen | Bearbeiten | Zauberstab | Prüf-Karte | Bilanz umgeschaltet | Leiste hoch · Knopfreihen bis |
|---|---|---|---|---|---|---|---|---|---|
| SE 320 × 568 | 221 × 167 | 1,7 | 3,9 | 3,4 | 0,2 | 0 | 2,3 | 100 | 170–279 · 3 |
| SE-q 568 × 320 | 74 × 56 | 73 | 73 | 45,9 | 81,1 | 45,9 | 5,4 | 78,4 | 130–203 · 2 |
| SE3 375 × 667 | 308 × 233 (ohne Vorschläge 315 × 238) | 0 | 0 | 0 | 0 | 0 | 0 | 92,1 | 153–262 · 3 |
| SE3-q 667 × 375 | 170 × 129 | 0 | 1 | 3,1 | 14 | 3,1 | 2 | 98,2 | 112–203 · 1 |
| i13 390 × 664 | 304 × 230 (ohne Vorschläge 321 × 243) | 0 | 0 | 0 | 0 | 0 | 0 | 93,3 | 153–262 · 3 |
| i13-q 750 × 342 | 151 × 114 | 0 | 0 | 11,2 | 28,4 | 11,2 | 0 | 100 | 112–203 · 1 |
| i13-qs 844 × 342 | 151 × 114 | 0 | 0 | 13,8 | 31,1 | 13,8 | 0 | 100 | 112–203 · 1 |
| i15max 430 × 932 | 370 × 280 | 0 | 0 | 0 | 0 | 0 | 0 | 34,7 | 153–246 · 2 |
| i15max-q 932 × 430 | 203 × 154 | 0 | 0 | 0 | 0 | 0 | 0 | 75,6 | 112–203 · 1 |
| PC-niedrig 1000 × 450 | 215 × 163 | 0 | 0 | 0 | 9,9 | 0 | 0 | 65,7 | 112–246 · 1 |
| PC-schmal 560 × 800 | 448 × 339 | 0 | 0 | 0 | 0 | 0 | 0 | 63,1 | 164–289 · 2 |
| PC 1280 × 800 | 569 × 430 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 164–246 · 1 |
| PC-1366 1366 × 768 | 563 × 426 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 164–246 · 1 |
| PC-720 1280 × 720 | 513 × 388 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 164–246 · 1 |
| PC-600 600 × 700 | 218 × 165 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 164–289 · 2 |

Was sonst unter Leiste, Knöpfen oder Bilanz liegt oder nicht zu lesen ist –
über alle Zustände und alle Gärten der Messung (auch 7 × 30, 80 × 45, 12 × 9
und 45 × 12 m):

| Gerät | Griffe | Griff der Heckenbreite | Pille | Seitenlängen des Objekts | Schild | abgeschnittene Texte | Zustände, die gar nicht gingen |
|---|---|---|---|---|---|---|---|
| SE | 0 von 178 | 0 von 8 | 0 von 23 | 0 von 52 | 0 von 17 | in 14 von 69 | keiner |
| SE-q | 57 von 92 | 8 von 8 | 10 von 13 | 9 von 20 | 5 von 17 | in 9 von 58 | 11 |
| SE3 | 0 von 178 | 0 von 8 | 0 von 23 | 1 von 52 | 0 von 17 | in 2 von 69 | keiner |
| SE3-q | 86 von 178 | 0 von 8 | 10 von 23 | 25 von 52 | 0 von 17 | keine | keiner |
| i13 | 0 von 178 | 0 von 8 | 0 von 23 | 1 von 52 | 0 von 17 | keine | keiner |
| i13-q | 87 von 178 | 0 von 8 | 10 von 23 | 32 von 52 | 0 von 17 | keine | keiner |
| i13-qs | 88 von 178 | 0 von 8 | 11 von 23 | 34 von 52 | 0 von 17 | keine | keiner |
| i15max | 0 von 178 | 0 von 8 | 0 von 23 | 1 von 52 | 0 von 17 | keine | keiner |
| i15max-q | 0 von 178 | 0 von 8 | 0 von 23 | 8 von 52 | 0 von 17 | keine | keiner |
| PC-niedrig | 74 von 178 | 0 von 8 | 8 von 23 | 24 von 52 | 0 von 15 | keine | keiner |
| PC-schmal | 0 von 178 | 0 von 8 | 0 von 23 | 0 von 52 | 0 von 15 | keine | keiner |
| PC | 0 von 178 | 0 von 8 | 0 von 23 | 0 von 52 | 0 von 15 | keine | keiner |
| PC-1366 | 0 von 178 | 0 von 8 | 0 von 23 | 0 von 52 | 0 von 15 | keine | keiner |
| PC-720 | 0 von 178 | 0 von 8 | 0 von 23 | 0 von 52 | 0 von 15 | keine | keiner |
| PC-600 | 1 von 178 | 0 von 8 | 1 von 23 | 1 von 52 | 0 von 15 | keine | keiner |

- **Bearbeiten quer:** Am schlimmsten ist die Zeile „Typ / Name“ zusammen mit
  dem zweizeiligen Hinweis – die Leiste wird dann 203 Bildpunkte hoch (SE3-q,
  i13-q, i13-qs).
- **Am SE quer nicht antippbar:** das Beet am Südrand (in allen sieben
  Gärten, in denen es gemessen ist), das Beet in der Südost-Ecke, der Zaun an
  der Südgrenze, der Nachbarbaum – und der Knopf „Sommerbild“ (seine Mitte
  liegt unter „Rückgängig“).
- **Bilanz aufgeklappt** (am Rechner zugeklappt – darum „umgeschaltet“):
  Außer am großen iPhone hochkant verdeckt sie an jedem Handy drei Viertel
  des Grundstücks oder mehr, am SE hochkant und am iPhone 13 quer alles.
- **Abgeschnitten am SE:** in der Auswahl „Typ“ fehlen „Gewächshaus“ 23 und
  „Nachbarbaum“ 24 Bildpunkte, dem Platzhalter „z. B. Kräuterbeet“ 20. Am SE
  quer enden lange Begründungen der Prüf-Karte mit „…“, am SE 2./3. hochkant
  nur die längste von Rasen und Wegen.
- **Seitenlängen:** Hochkant ragt an SE 2./3., iPhone 13 und dem großen iPhone
  die Seitenlänge eines Beets in der Südost-Ecke über den rechten Bildrand
  (dafür L9, „hereinrücken“).
- **Am Rechner** steht nur im kleinsten Fenster (600 × 700) zweimal etwas
  nicht ganz frei: dieselbe Seitenlänge am Bildrand (auch sie rückt mit L9
  herein, siehe 3.2) und die Pille einer 2 m kurzen Hecke an der Nordgrenze
  (9 Bildpunkte unter der Bilanz; bleibt). Die Grundlinie (13.8) stört beides
  nicht: Sie hält nur die Rahmen fest, keine Etiketten.
- **Tippflächen heute:** Typ-Knöpfe 36 Bildpunkte hoch, Knöpfe der Leiste 38,
  Umschalter 32, Typ und Name 40, Prüf-Karte 34–36, „Später“ 39,
  „Sommerbild“ 32, Ecken 18, Pille 27, „ⓘ“ 24. „Rückgängig“ und
  „Wiederholen“ 44.
- **„Rückgängig“ springt** mit der Leiste auf und ab: am SE um bis zu 109
  Bildpunkte, am SE quer um 73, am iPhone 13 um 109.
- Ein Nachbarbaum mit großer Krone jenseits der Westgrenze, der in der
  Prüf-Karte hereinrückt, schiebt hochkant 24 bis 51 % des Grundstücks aus
  dem Bild (quer 0 %). Der Plan nennt bis 14 % – dort ist der Baum kleiner
  (r 4,5 m statt 14 m). Die Regel aus Abschnitt 2 bleibt: Der gezeigte
  Vorschlag steht ganz frei.

### 13.3 Was im Plan überholt ist

| Stelle | steht dort | gilt jetzt |
|---|---|---|
| Kopf, 4.1, 6, 12 | Hecken und Schritt 4 sind „eingebaut, aber noch nicht veröffentlicht“ | Beide sind veröffentlicht (6c6a24e). Vor H1 fehlen nur noch die Antworten auf F1–F5. |
| 0, letzter Absatz | „Mit Schritt 4 wird „heute“ hochkant kleiner“: iPhone 13 278 × 210, SE 2./3. 282 × 212 | Nicht mehr – vor der Veröffentlichung behoben. „Heute“ ist hochkant so groß wie vor Schritt 4 (13.2). Der Vergleichswert „vorher“ ist die Messung aus H0. |
| 4.1 (längste Hinweise) | Der Satz zu Rasen und Wegen hängt immer hinter dem zu Bäumen und Hecken; der längste Hinweis hat 211 Zeichen. | `hinweiseZusammen` in `editor.js` zeigt beide nur, wenn sie zusammen nicht länger sind als der längste einzelne Satz zu Bäumen und Hecken (`HINWEIS_HOECHSTENS`), sonst nur den zweiten. Der längste der 74 möglichen Hinweise hat **116 Zeichen**: „99 Gebäude aus dem Kataster übernommen. Das Höhenmodell ist gerade nicht erreichbar – später „Automatisch ergänzen“.“ |
| L2, 2 (Ausnahmen), 5, 12 | Am SE quer rollt die Spalte in Ruhe mit dem längsten Doppelsatz 25 px; am SE hoch verdeckt er 11 % (heute 18 %). | Beides entfällt: Mit dem heute längsten Hinweis (116 Zeichen) rollt am SE quer nichts, und am SE hoch ist nichts verdeckt (heute 3,9 %) – in der Vorschau mit der heutigen `style.css` wie in der Probe (13.10). Es bleibt nur die Prüf-Karte am SE quer mit ihren längsten Texten: Sie rollt 11 statt 23 px. |
| 7.3 (Zustände) | „längster Doppelsatz“ | „längster Hinweis nach einer Suche“ (der aus `HINWEISE_NACH_SUCHE`, mit dem die Leiste am höchsten wird) |
| 10 | Die Größe in der Vorschau-Fassung „Heute“ ist „die ohne die Doppelsätze“. | Das ist jetzt genau die der App. Die Vorschau lässt sich mit der heutigen `style.css` neu bauen (`baue.mjs`, ausprobiert): Ihre Größen sind dann an allen zehn Geräten die Sollwerte aus Abschnitt 2, verdeckt ist nur hochkant mit aufgeklappter Bilanz etwas. |
| 3, 3.1–3.3, 7.1, 7.2 | Zeilennummern (feb7390, 96d022b, c7b97ef, eb85edf) | 13.4 und 13.7. |
| 3.1 (CSS) | vier Regeln: `.garten__aktion::after`, Zoom-Knöpfe, untere Antwortreihe, „Sommerbild“ | Sie wirken in der App nicht oder falsch – was stattdessen hinein muss, steht in 13.9. |
| 3.2, `platzFuerLeiste` | Der Zweig „links neben den Knöpfen“ in `passeKarteEin` „greift dann nur noch am Rechner“. | Nicht von selbst – er braucht hochkant einen eigenen Zweig (13.5, Punkt 1). |
| 3.2, `ordneNachLage` | „Beim ersten Mal am Handy die Quellenangabe zuklappen“ – beim Start der App | Erst, wenn der Editor aufgeht (13.5, Punkt 2). |
| 7.2, `rasen-bilanz` | „T7–T9 (Bilanz quer, Grenze 599/600 px)“ | Handy hoch und quer sind T6 und T7, die Fenstergrenzen T8–T11. |
| `entwurf.md`, Tabelle „Was das bringt“ und Abschnitt 1 („Mit den beiden nächsten Updates …“) | iPhone 13 hochkant „mit Schritt 4 nur noch 278 × 210“; „wird das Grundstück hochkant dadurch etwas kleiner“ | Stimmt nicht mehr (siehe oben): vor dem Zeigen berichtigen. Die Bilder, auf die `entwurf.md` achtmal verweist (`bilder/…`), sind nicht mitgekommen; sie liegen in der Arbeitskopie `ist-l4`. |

Unverändert richtig sind alle Festlegungen L1–L15, die Sollwerte in
Abschnitt 2 und die Reihenfolge H1–H6. Auch die übrigen längsten Texte sind
dieselben (Begründungen beider Teile, Statuszeilen, Zauberstab, „Vorschläge
prüfen (260)“).

### 13.4 Fundstellen heute

Alle Namen, Klassen und Kennungen aus dem Plan gibt es noch; keine Funktion
ist umbenannt oder weggefallen. Verschoben sind nur die Zeilen (feb7390 →
6c6a24e; die Aufgaben, die gerade nebenher laufen, verschieben sie noch
einmal – weiter nach dem Namen suchen). „neu“: gab es in feb7390 noch nicht.

**`src/editor.js`** (4.678 → 6.678 Zeilen)

| Name | Zeile | Bemerkung |
|---|---|---|
| `verlaufBox`, `verlaufFesthalten`, `verlaufNachrechnen` | 1152, 1158, 1179 → 1611, 1617, 1638 | Der Block reicht jetzt bis 1851. |
| `verlaufLoslassen`, `verlaufSperren` | 1280, 1320 → 1739, 1779 | |
| `freierBereich`, `liegtFrei` | 1596, 1614 → 2055, 2073 | sucht die runden Knöpfe in Z. 2058 in der Leiste; fehlen sie dort, geht es ohne Fehler weiter |
| `etikettAufObjekt` | 1651 → 2110 | |
| `freieMitte` | 1698 → 2157 | rechnet mit der ganzen Breite und der Oberkante der Leiste – quer eigener Zweig (3.2) |
| `platzFuerLeiste` | 1725 → 2187 | sucht die runden Knöpfe in Z. 2190; fehlen sie in der Leiste, kommt von selbst `mitKnoepfen === leiste` und `knoepfeLinks` = Breite der Karte heraus |
| `HINWEIS_HOECHSTENS`, `hinweiseZusammen`, `HINWEISE_NACH_SUCHE` | neu: 503, 504, 518 | siehe 13.3 |
| `seitenEtiketten`, `aktualisiereMasse` | 2086, 2113 → 2636, 2664 | gesetzt wird das Etikett in Z. 2659 (`massEtikett … daneben(nx, ny, ETIKETT_ABSTAND_PX)`) |
| `heckenEtikettenAusrichten`, `typNurMitPlatz` | neu, 2205 → 2752, 2861 | beide fragen `freierBereich` bzw. die Etiketten – nichts zu tun |
| `drehLage`, `breitenLage`, `breitenGriffAnlegen` | 2409, neu, neu → 3070, 3100, 3154 | weichen über `freierBereich` aus (L15) |
| `map.on("moveend")`, Beobachter der Größe | 2737 → 3510, 3540 | siehe 13.5, Punkt 6 |
| Platzhalter „z. B. Kräuterbeet“ | 2836 → 3610 | in `fuelleEigenschaften` (3598) |
| `planInRuhe`, `aktualisiere`, `chipBox.hidden = nurPruefung` | 2976, 3021 → 3747, 3758, 3821 | |
| `schildLage`, `freieRechtecke`, `zeigeImFreien` | 3272, 3323, 3353 → 4119, 4171, 4201 | `[toolbar, verlaufBox]` in Z. 4176 – hier muss die `contains`-Frage hinein |
| `pruefungZeigen`, `pruefungBeenden` | 3429, 3481 → 4290, 4398 | |
| `map.on("click")` | 3704 → 4693 | siehe 13.5, Punkt 5 |
| `karteGerueckt`, `optionen.passeWiederEin` | neu: 744, 4348–4351 | siehe 13.5, Punkt 3 |
| Sperre von „Alle n übernehmen“ (`ALLE_SPERRE_MS`) | neu: 310, 6352–6373 | siehe 13.5, Punkt 4 |
| Zahlen `ETIKETT_ABSTAND_PX` (6), `DREH_ABSTAND_PX` (44), `FREI_RAND_PX` (4), `BREITE_GRIFF_PX` (30), `BREITE_ABSTAND_PX` (34) | 169, 163, 302, neu, neu → 192, 186, 352, 216, 217 | Werte unverändert |

**`src/main.js`** (1.457 → 1.499): `GRIFF_RAND_PX`, `ETIKETT_RAND_UNTEN_PX`,
`ETIKETT_RAND_RECHTS_PX` 159, 165, 166 → 168, 174, 175; Zoom-Knöpfe und
Quellenangabe 228, 230 → 237, 239; `passeWiederEin` neu in 273;
`passeKarteEin` 1006 → 1045 (Inhalt unverändert); Drehen
(`map.on("resize")`) 1107 → 1146.

**`src/style.css`** (1.544 → 1.665): Bedienelemente der Karte 103 → 117;
`.results` 198 → 212; `.gaerten__liste` 281 → 295; `.garten__aktion` 343 →
357; `.toolbar__verlauf` 538 → 573; `.rundknopf` 545 → 580;
`.toolbar__chips` 583 → 618; `.feld--typ`, `.feld--name` 699, 704 → 734,
739; `.toolbar__actions`, `__hint`, `__warnung` 711, 718, 725 → 746, 753,
760; `.seg-group`, `.seg` 733, 741 → 768, 776 (bis 374 px: 806);
**`.toolbar__stufen` neu in 817–829**, `.ed-breite` neu in 938;
`.pruefkarte__spaeter`, `__begruendung`, `__knoepfe--neben`, `__status` 909,
962, 996, 999 → 1030, 1083, 1117, 1120; Prüf-Karte quer 1010 → 1131–1163;
Rückfrage-Fenster 1045 → 1166, quer 1116 → 1237; `.bilanz` 1139 → 1260, quer
1186 und 1467 → 1307 und 1588 (bis 1621); `.bilanz__kopf`, `__name`,
`__unterzeile`, `__luftbild`, `__luftbild-knopf` 1205, 1236, 1245, 1278,
1303 → 1326, 1357, 1366, 1399, 1424; `__details`, `__balken`, `__liste`,
`__zeile`, `__baeume`, `__vorschlaege` 1361, 1370, 1437, 1443, 1523, 1532 →
1482, 1491, 1558, 1564, 1644, 1653. Neu dazu: `touch-action: manipulation`
(72–77), blasse gesperrte Knöpfe `.btn:disabled` (492).

**Übrige:** `bilanzkarte.js` `klappe` 79 → 80, `meldeLeistenHoehe` 94 → 95,
amtliche Fläche 158 → 159, Rückgabe `{ zeige, verberge, fuelle }` 118 → 119
(`istOffen`, `klappeZu` kommen dazu). `luftbildzeile.js`: der Vermerk mit
„ · “ steht in Z. 246. `vorschlagkarte.js`: `initVorschlagKarte` 48 → 88,
`missMitLaengstenTexten` 112 → 181, `messeFassungen` neu in 62 (misst alle
Texte in einem Zug an unsichtbaren Kopien im selben Elternteil – die neuen
Regeln aus 3.1 gelten dort mit). `index.html`: `#bilanz-kopf` 86,
`#ed-toolbar` 161, `.toolbar__verlauf` 166 (weiter das erste Kind der
Leiste), `#ed-zauber-stufen` neu in 268, `.toolbar__actions` 251 → 257,
`#ed-plan` 295 → 312 (weiter das letzte Kind), danach `#ed-warnung` und
`#ed-hint`. `plandaten.js` 134–139 wie im Plan.

### 13.5 Was den Umbau heute anders macht

Nummeriert, je mit der Stufe, in der es drankommt.

1. **`passeKarteEin` braucht hochkant einen eigenen Zweig (H2).** Ziehen nur
   die runden Knöpfe um, rechnet die Funktion weiter mit beiden Lagen „über
   den Knöpfen“ (Rand unten 14) und „links neben ihnen“ (Rand rechts 52) –
   obwohl dort keine mehr stehen. Ausprobiert (Knöpfe nur im Browser umgehängt):
   Dann steht das Grundstück am SE und bei schmalen Gärten an jedem Handy nur
   14 Bildpunkte über der höchsten Leiste – zu wenig für die Seitenlängen
   darunter (6 Abstand, 18 hoch). Mit dem Zweig sind es 28, am SE 19 (dort
   greift die Grenze von 55 %), und die Größen sind die Sollwerte: iPhone 13
   330 × 250, SE 2./3. 315 × 238, SE 221 × 167.
   Nötig ist in `kameraMitLeiste` gleich am Anfang: Stehen keine Knöpfe über
   der Leiste (`platz.mitKnoepfen === platz.leiste`), gibt es nur EINE Kamera –
   `kameraFuer({ ...rand, bottom: unten(platz.leiste, ETIKETT_RAND_UNTEN_PX) })`.
2. **Die Quellenangabe erst beim Öffnen des Editors zuklappen (H2).** Seit
   Fahrplan-Schritt 3 steht darin der Link „Lizenzen“; auf dem Startbildschirm
   muss er zu sehen bleiben (`planansicht` B10 prüft das). Beim Schließen des
   Editors wieder aufklappen ist nicht nötig – ein Tipp auf das „ⓘ“ genügt.
3. **Zurückrücken beim Übergang zu Teil B (H1, H4).** Hat die Prüfung von
   Teil A die Karte verschoben (`karteGerueckt`), passt der Editor das
   Grundstück zu Beginn von Teil B neu ein (`optionen.passeWiederEin`). Das
   läuft durch dasselbe `passeKarteEin` und stimmt quer damit von selbst; in
   `handy` H7 mitprüfen (Nachbarbaum im Westen, dann weiter zu Teil B).
4. **„Alle n übernehmen“ wartet eine Sekunde (H3).** Gleich nach einer
   Antwort auf Teil A zählt ein Tipp an derselben Stelle (12 px) auf diesen
   Knopf erst nach 1 s (`ALLE_SPERRE_MS`). Die Regel gilt der Stelle, nicht
   einem Knopf – sie bleibt richtig, auch wenn die Reihen der Prüf-Karte
   anders liegen. Nur der Test dazu sucht die Stelle selbst (13.7,
   `rasenwege` T22).
5. **Der Tipp, der die Bilanz zuklappt (L12, H3), kommt ganz nach vorn:** in
   `map.on("click")` gleich nach `if (!aktiv)` und den beiden Sperren gegen
   den zweiten Tipp eines Doppeltipps – vor Prüfung, Zauberstab und Zeichnen.
   (Seit Schritt 4 prüft der Klick der Reihe nach: Startsperre, zweiter
   Klick, Griff, Prüfung/„Ändern“, Zauberstab, Zeichnen und Wählen.) Fürs
   Zuklappen bei jedem Wechsel des Zustands genügt eine Stelle:
   `aktualisiere()` – dort endet jeder Wechsel von `modus`, auch per Taste
   (letzten Wert merken und vergleichen).
6. **Hereingerückte Seitenlängen (L9, H3) folgen der Karte von selbst:** Ist
   ein Objekt gewählt, setzt `map.on("moveend")` Griffe und Maße nach jedem
   Verschieben neu. Nur der Rest-Rasen hat keine Griffe; seine Längen stehen
   ohnehin auf der Seite, nicht daneben. Mit `freierBereich()` prüfen, ob eine
   Länge frei steht: Dann zählt auch das „ⓘ“ mit, auf dem sie am iPhone 13
   quer sonst liegt (13.10).
7. **Das Schild „Vorschlag n“ (H1):** `schildLage` rückt es nur vom Bildrand
   herein, nicht von einer Spalte. Quer ist deshalb `freieRechtecke` die
   wichtige Stelle: Stimmt das Rechteck links der Spalte, rückt
   `zeigeImFreien` die Karte so, dass Vorschlag und Schild frei stehen.
8. **Der Kopf der Bilanz ändert sich jetzt auch während der Prüfung (H2):**
   Teil A schaltet auf das Sommerbild („Sommerbild 2024“ statt der Fläche),
   der Übergang zu Teil B wieder zurück. Die Prüfung „die Kopfzeile bewegt
   sich nicht“ (`handy` H3) auch über diesen Übergang führen. „Sommerbild
   2024“ (107 breit) passt am SE in Ruhe nur, weil der Plan-Knopf dort 33
   breit ist: 109 Platz – den Knopf also nicht breiter machen.
9. **Was von Schritt 4 zum Umbau passt und nichts braucht:** die blassen
   gesperrten Knöpfe (`.btn:disabled`), `touch-action: manipulation`, die
   Antworten, die nur einmal zählen (`data-einmal`), das Messen aller Texte
   in einem Zug (`messeFassungen` – quer entfällt es ganz, L9), der Aufbau
   von `index.html` (Warnung und Hinweis stehen hinter den Knöpfen; `order`
   aus L5 genügt).
10. **„Kleiner“ und „Größer“ (H3)** stehen heute mit 2 px Abstand wie ein Paar
    da (`.toolbar__stufen`, nur die äußeren Ecken rund). L8 mit 8 px Abstand
    passt; die Regel braucht, wie geplant, die Kennung `#ed-zauber-stufen`.
11. **Beim Drehen stimmt die Reihenfolge fast von selbst (H2):** 12-mal
    gedreht, kam der Wechsel der Lage (`matchMedia`) immer im selben
    Augenblick wie die neue Fenstergröße, das `resize` der Karte erst 48 bis
    123 ms danach – `ordneNachLage` ist dann schon gelaufen. Gemessen in
    Chromium; der eigene Aufruf vor dem Einpassen (3.3) bleibt trotzdem
    drin, weil Safari hier nicht geprüft ist.
12. **Die Ränder in Safari quer mitzählen (H1).** Für Pille, Dreh- und
    Breiten-Griff, Schild und freie Rechtecke endet das Bild heute 4
    Bildpunkte vor dem Rand der Karte (`FREI_RAND_PX` in `liegtFrei`,
    `etikettAufObjekt`, `schildLage`, `freieRechtecke`; `editor.js` Z. 2078,
    2116, 4123, 4173). In Safari quer reicht die Karte aber bis unter die
    Kamera-Aussparung (Rand 47 links) und den Home-Balken (21 unten). Bisher
    fiel das nicht auf, weil das Grundstück dort weit rechts steht; neben der
    Spalte beginnt es bei 63. In der Probe stand die Pille eines Nachbarbaums
    an der Westgrenze bei 4: Ein Viertel von ihr lag in diesem Rand.
    `freierBereich()` soll deshalb auch die Ränder liefern (je den größeren
    Wert aus 4 und `sichereRaender()`), und die vier Stellen rechnen damit.
    In `handy` am iPhone 13 quer mit Rändern mitprüfen.
13. **Kommen die Ränder beim Drehen später als die neue Größe, passt die Karte
    falsch ein (H2).** Das Mess-Skript setzt beides nacheinander; in der Probe
    war die Karte einmal schneller – das Grundstück wurde 364 statt 344 breit
    und hätte zur Spalte rechnerisch 23 statt 52 Bildpunkte Abstand. Ob Safari
    das auch so macht, ist nicht geprüft. Einfaches Gegenmittel: das
    Prüf-Element aus `sichereRaender()` mit einem `ResizeObserver` beobachten
    und dann noch einmal einpassen – nur, solange man die Karte nicht selbst
    verschoben hat.
14. **Etiketten an der Westgrenze (H3, kein Muss).** Quer steht das Grundstück
    nur noch 30 Bildpunkte neben dem linken Rand; „Nachbarbaum · Ø 7 m“ an der
    Westgrenze ragt dann links aus dem Bild – wie heute schon hochkant. L9
    rückt nur die Seitenlängen des gewählten Objekts herein, und ist der Baum
    gewählt, rückt seine Pille schon heute herein. Wer es mitmachen möchte:
    `etikettAufObjekt` kann genau das.

### 13.6 Nachgemessen: Liste, Suche, Grundstückswahl, Rückfrage (S1, S4, G1)

Bisher nur hochkant geprüft, jetzt gemessen – mit fünf erfundenen Gärten in
der Liste, fünf erfundenen Treffern und dem Beispielweg aus dem
Kataster-Nachbau (Flurstück A 69,5 m breit, B daneben). Größen in
Bildpunkten; bei der Suche steht vor dem Schrägstrich der Wert ohne, dahinter
der mit Safaris Leiste über den Tasten (44).

| | SE 320 × 568 | SE-q 568 × 320 | SE3-q 667 × 375 | i13-q 750 × 342 | i13-qs 844 × 342 | i15max-q 932 × 430 | SE3 375 × 667 | i13 390 × 664 | i15max 430 × 932 |
|---|---|---|---|---|---|---|---|---|---|
| „Meine Gärten“: Höhe der Liste | 290 | 90 | 145 | 112 | 112 | 200 | 290 | 290 | 290 |
| … Gärten wirklich ganz zu sehen (von 5) | 1 | 0 | 1 | 1 | 1 | 2 | 2 | 2 | 2 |
| … vom ersten und zweiten zu sehen | 147/147, 143/148 | 90/93, 0/94 | 93/93, 52/94 | 93/93, 19/94 | 93/93, 19/94 | 93/93, 94/94 | 130/130, 131/131 | 130/130, 131/131 | 130/130, 131/131 |
| Suche: Sichtfläche über der Tastatur | 315 / 271 | 120 / 76 | 175 / 131 | 133 / 89 | 133 / 89 | 221 / 177 | 407 / 363 | 411 / 367 | 586 / 542 |
| … Treffer ganz darüber (von 5) | 3 / 2 | 0 / 0 | 1 / 0 | 0 / 0 | 0 / 0 | 2 / 1 | 4 / 3 | 4 / 3 | 5 / 5 |
| … die ganze Seite rollt um | 0 | 80 | 25 | 58 | 58 | 0 | 0 | 0 | 0 |
| Grundstückswahl: freie Höhe der Karte | 279 | 98 | 153 | 120 | 117 | 208 | 414 | 411 | 679 |
| … vom gesuchten Flurstück verdeckt | 46 % | 46 % | 27 % | 34 % | 34 % | 14 % | 37 % | 35 % | 30 % |
| … Nachbar-Flurstück antippbar | ja | nein | nein | nein | nein | ja | ja | ja | ja |
| … nach „OK“ verdeckte Etiketten | 8 von 10 | 9 von 10 | 7 von 10 | 6 von 10 | 6 von 10 | 5 von 10 | 3 von 10 | 3 von 10 | 3 von 10 |
| Rückfrage-Fenster: Knöpfe ganz | 4 von 4 | 4 von 4 | 4 von 4 | 4 von 4 | 4 von 4 | 4 von 4 | 4 von 4 | 4 von 4 | 4 von 4 |

**Die Höhe der Tastatur ist eine Annahme** (Tasten am SE 253, SE 2./3. 260,
iPhone 13 253, großes iPhone 346; quer 200 bis 209) – sicher sagt sie nur das
Gerät (Abschnitt 8).

- **„Meine Gärten“ quer (S1):** Die Regel „mindestens zwei Gärten ganz“ hält
  nur das große iPhone. Am kleinsten Handy ist nicht einmal der erste ganz zu
  sehen, an den übrigen genau einer. Hochkant gilt sie überall außer am
  kleinsten Handy – dort fehlen dem zweiten 5 Bildpunkte.
- **Suche quer mit Tastatur (S4):** Die Treffer beginnen bei 86, einer ist 58
  hoch; bis zu den Tasten bleiben am SE 34, am iPhone 13 47, am SE 2./3. 89
  und am großen iPhone 135 Bildpunkte, mit Safaris Leiste je 44 weniger. Nur
  das große iPhone zeigt damit sicher einen ganzen Treffer. Ohne Tastatur
  ragt die Trefferliste unten aus dem Bild (sie darf fest 320 hoch werden,
  `style.css` 212): Die ganze Seite lässt sich dann um 25 bis 80 Bildpunkte
  wegrollen (außer am großen iPhone).
- **Grundstückswahl quer (G1):** Zwischen Suchfeld, Hinweis, „Meine Gärten“
  und Bedienfeld bleibt ein Streifen von 98 bis 153 Bildpunkten (großes
  iPhone 208). Vom gesuchten Flurstück sind 27 bis 46 % verdeckt oder
  außerhalb (großes iPhone 14 %), und das zweite daneben lässt sich erst
  antippen, nachdem man die Karte verschoben hat. Nach „OK“ liegen 5 bis 9
  der 10 Etiketten unter Bedienelementen oder außerhalb.
- **Kleiner Fund, hoch und quer:** Der Hinweis „Gefunden. Wähle als Nächstes
  dein Grundstück aus.“ bleibt stehen, auch wenn längst gewählt und „1
  Flurstück übernommen“ ist – quer liegt er dann über Fläche und Seitenlängen.
- **Rückfrage-Fenster (G1):** überall ganz zu sehen, alle vier Knöpfe zu
  treffen, nirgends muss man rollen. Es bleibt, wie es ist.

**Vorschlag für H3** – nur quer, mit Regeln im Browser ausprobiert (Bild
`uebersicht-7`), an der App ist nichts geändert:

| | SE-q | SE3-q | i13-q | i13-qs | i15max-q |
|---|---|---|---|---|---|
| Gärten ganz: heute → Vorschlag | 0 → 2 | 1 → 2 | 1 → 2 | 1 → 2 | 2 → 3 |
| Treffer ganz über der Tastatur: heute | 0/0 | 1/0 | 0/0 | 0/0 | 2/1 |
| … Treffer einzeilig unter dem Feld | 1/0 | 3/1 | 2/0 | 2/0 | 4/3 |
| … Treffer einzeilig **neben** dem Feld | 3/1 | 4/3 | 3/2 | 3/2 | 5/4 |
| Grundstückswahl, freie Höhe: heute → Vorschlag | 98 → 182 | 153 → 237 | 120 → 204 | 117 → 191 | 208 → 292 |

- *Meine Gärten:* Suchleiste 8 vom oberen Rand; der Satz „Gib deine Adresse
  ein …“ fällt quer weg; „Garten aus Datei laden“ steht rechts in der Zeile
  der Überschrift; die Liste darf bis 8 über den unteren Rand reichen
  (190 bis 300 statt 90 bis 200 hoch).
- *Suche:* Feld 44 hoch, jeder Treffer einzeilig (Straße, dahinter grau der
  Rest mit „…“). Nur wenn die Treffer **neben** dem Feld stehen (Feld links,
  Treffer rechts daneben), bleibt auf jedem Handy auch mit Safaris Leiste
  mindestens einer ganz zu sehen. Die Seite lässt sich nicht mehr wegrollen
  (heute 25 bis 80).
- *Grundstückswahl:* Der Hinweis unter dem Suchfeld fällt quer weg (das
  Bedienfeld sagt dasselbe), „Meine Gärten“ steht rechts im Suchfeld, das
  Bedienfeld 8 vom unteren Rand. Das Flurstück daneben lässt sich dann
  überall gleich antippen.
- *Hochkant* genügt es, der Liste am SE 5 Bildpunkte mehr zu geben und den
  Hinweis „Gefunden. …“ wegzunehmen, sobald gewählt ist.

Fotos: in der Werkstatt unter `werkstatt6/messen/fotos/` (sieben Übersichten,
`uebersicht-1` bis `uebersicht-7`, und die Einzelbilder).

### 13.7 Tests: Zeilen heute, und was im Plan noch nicht genannt ist

Vermerke, aus denen Prüfungen werden (7.1; Nummern wie dort):

| # | heute in |
|---|---|
| 1 | `zeichnen` Z. 1520 (T14), davor die „AUSNAHME, vorläufig“ |
| 2 | `zeichnen` Z. 4442 (T65) |
| 3, 3b | `zeichnen` Z. 4582 (T68), 4605 („HINWEIS (Bauplan 6.4)“) |
| 4, 5, 6 | `vorschlaege` Z. 980, 982 (T8), 1554 (T19) |
| 7 | `zauberstab-bedienung` Z. 919 |
| 8 | weiter kein Vermerk im Test; EB41 steht in `zeichnen` Z. 5018 |

Die Absätze darüber im Kopf der Tests: `zeichnen` Z. 142, 182–185, dazu
4483 und 4495; `vorschlaege` Z. 54.

Stellen, an denen die runden Knöpfe als Teil der Leiste gesucht werden
(`.toolbar__verlauf`): `zeichnen` Z. 534, 2082, 2238, 2463, 2473, 2579, 2698,
2734, 3053, 3134, 3152, 3355, 3618, 4518 und 5199; `vorschlaege` Z. 246, 896,
1346; `zauberstab-bedienung` Z. 896, 900, 988, 991. SH1 und SH4: `vorschlaege`
Z. 1351, 1365. B2 („hinter „Schließen““): `planansicht` Z. 2580, 2591.

Dazu Teile, die Abschnitt 7.2 nicht nennt und die der Umbau berührt:

- **`zeichnen` T90–T92** (Z. 5219–5227, neu mit Schritt 4): GR1 prüft, dass
  das Grundstück nicht kleiner ist als die Maße in `GROESSE_VORHER`
  (Z. 5146) – größer darf es sein; nach dem Umbau die Tabelle auf die neuen
  Werte heben, sonst fiele ein Rückschritt nicht auf. GR2 (Z. 5199) sucht
  `.toolbar__verlauf` in der Leiste und bricht am Handy ab, sobald die
  Knöpfe umgezogen sind. T92 zählt die Layouts beim Drehen (höchstens 100).
- **`zeichnen` T54** (J13, J13b, J13c, Z. 3936–3954): die Luftbild-Zeile
  quer NEBEN dem Kopf der Bilanz – mit L12 steht sie darunter.
- **`planansicht` B10** (Z. 3425 ff.): Am iPhone SE erwartet die Prüfung im
  Editor die Quellenangabe aufgeklappt und einzeilig (`editor.zeilen === 1`).
  Mit L13 ist sie dort zugeklappt. Dann prüfen: Das „ⓘ“ ist zu treffen und
  klappt sie auf, der Link „Lizenzen“ steht darin.
- **`rasenwege` T22** (UE1, Z. 1205 ff.): erwartet am iPhone 13 unter „Stimmt“
  des letzten Vorschlags von Teil A gleich „Alle 7 übernehmen“ (Tipp an
  derselben Stelle). Rücken die Reihen der Prüf-Karte (8 statt 6 px, L8),
  die Stelle neu suchen – die Regel (1 s, 12 px) bleibt.
- **`zauberstab-bedienung` T18** (Z. 962): Fenster 520 × 700 – bekommt nach
  L14 die Hochkant-Anordnung mit der Kopfzeile.
- **`rasen-bilanz`** nennt 7.2 schon, aber mit alten Nummern (T7–T9). Es sind
  **T6/T7** (Handy hoch und quer, Z. 880) und **T8–T11**
  (599 × 800, 600 × 800, 1280 × 560, 600 × 481, Z. 948): Die letzten drei
  müssen genau so bleiben, wie sie sind.

`handy` in `tests/browser.cjs` Z. 44 (`TESTS`) eintragen, `lage.test.mjs` in
`package.json` an die Kette des Skripts `test` anhängen.

### 13.8 Messwerkzeug, Messwerte, Grundlinie

- **`werkzeuge/handy-messen.cjs`** misst die laufende App (Dev-Server) in 15
  Fenstergrößen: der Editor in jedem Zustand aus 7.3 und davor die Liste, die
  Suche mit Tastatur, die Grundstückswahl und das Rückfrage-Fenster –
  dieselben Fragen wie Abschnitt 2 (verdeckt, abgeschnitten, Griffe, Pille,
  Seitenlängen, Schild, Tippflächen, Lage der Knöpfe). Ohne Netz, nur
  erfundene Gärten; vor jedem Messen prüft es, dass Geist geladen ist. Der
  Aufruf und alle Wünsche stehen im Kopf der Datei. Es sucht alles über die
  Kennungen (`#ed-zurueck`, `#ed-plan`, `#bilanz` …) – die bleiben beim Umbau,
  darum misst es danach dieselben Dinge.
- **Vorher:** `entwurf-luecke4/messung-vorher.json` und die Tabelle daraus,
  `messung-vorher.txt`. Nach dem Umbau, bei laufender App:

  ```bash
  node werkzeuge/handy-messen.cjs http://127.0.0.1:5173/ nachher.json \
    --vorher entwurf-luecke4/messung-vorher.json --browser 2
  ```

  Die Tabelle zeigt dann „vorher → jetzt“. Alle Geräte brauchen mit zwei
  Browsern rund 40 Minuten (gemessen auf einem stark
  ausgelasteten Rechner); einzelne gehen schneller, mit
  `--geraete`, `--gaerten` und `--zustaende`.
- **Rechner-Grundlinie** (7.4): `tests/daten/handy-grundlinie.json` –
  vier Fenster (1280 × 800, 1366 × 768, 1280 × 720, 600 × 700) mit je 77
  Zuständen, 67 im Editor und 10 davor; nur die Rahmen von Leiste, Bilanz,
  runden Knöpfen, „Plan ansehen“, Zoom-Knöpfen, Quellenangabe und Grundstück
  bzw. von Suchfeld, Hinweis, Liste, Treffern, Bedienfeld und
  Rückfrage-Fenster. Zweimal hintereinander gemessen: 2.084 Rahmen, größter
  Unterschied 0 Bildpunkte. Verglichen wird so (jede Abweichung über 1
  Bildpunkt steht dann da, auch was fehlt oder neu dazukommt, und das Skript
  endet mit einem Fehler – mit veränderten Zahlen ausprobiert):

  ```bash
  node werkzeuge/handy-messen.cjs http://127.0.0.1:5173/ jetzt.json \
    --grundlinie --vergleiche tests/daten/handy-grundlinie.json --browser 2
  ```

  Das dauert mit zwei Browsern rund 16 Minuten. `handy.test.cjs` (7.3, H6)
  kann `messeGarten` und `vergleicheGrundlinie` aus dem Skript laden, statt
  sie nachzubauen – für wenige Zustände geht das in Sekunden.
- Gemessen sind die **Kanten** des Grundstücks. Der Plan und die Vorschau
  nennen den Rahmen darum; weil das Messnetz des Katasters dort gut ein
  halbes Grad schräg zur Nordrichtung steht, ist er 2 bis 5 Bildpunkte
  größer. Beim Vergleich mit den Sollwerten aus Abschnitt 2 daher den Wert
  `rahmen.grundstueck` nehmen (steht in der JSON-Datei daneben).

### 13.9 Vier Regeln aus 3.1, die in der App nicht wirken

Der Block aus 3.1 ist wörtlich in die laufende App eingesetzt worden (Knöpfe
umgezogen, die alten Quer-Regeln von Prüf-Karte und Bilanz gelöscht); dann ist
jede einzelne Angabe geprüft worden, an SE, SE-q, i13 und i13-qs in sieben
Zuständen. Alle kommen an – bis auf diese vier Stellen:

| Regel in 3.1 | was in der App geschieht | stattdessen |
|---|---|---|
| `.garten__aktion::after { … position: absolute; inset: -4px -3px; }` | Dem Knopf fehlt `position: relative` – in 3.1 steht es nur für `.chip, .btn, .seg, .bilanz__luftbild-knopf`. Der unsichtbare Rand legt sich dann über die ganze Karte „Meine Gärten“: **Jeder Tipp, auch der auf den Namen eines Gartens, trifft „Löschen“** (Karte abgetastet an SE, i13 und i13-qs: 100 % der Fläche). | `.garten__aktion` in die Zeile mit `position: relative` aufnehmen; dann trifft „Löschen“ nur noch sich selbst (3 bis 5 % der Karte, heute 2 bis 4 %). In `handy` H4 mitprüfen: Ein Tipp auf den Namen öffnet den Garten. |
| `.maplibregl-ctrl-zoom-in, .maplibregl-ctrl-zoom-out { display: none; }` | „+“ und „−“ bleiben stehen: `.maplibregl-ctrl-group button` von MapLibre wiegt schwerer. Quer verdecken sie dann einen Griff und Seitenlängen des Beets in der Südost-Ecke. Blendet man nur die beiden Knöpfe aus, bleibt von ihrer leeren Gruppe ein grauer Punkt stehen (ihr Schatten). | die ganze Gruppe: `.maplibregl-ctrl-group { display: none; }` – es gibt in der App nur diese eine |
| `.pruefkarte__knoepfe--neben .btn::after { bottom: -6px; }` | Gegen `#ed-toolbar .btn::after` kommt sie nicht an (dort steht eine Kennung). „Alle n übernehmen“ und „Überspringen“ sind 42 statt 44 hoch zu treffen. | `#ed-toolbar .pruefkarte__knoepfe--neben .btn::after` |
| `.bilanz__luftbild-knopf::after { … inset: -2px -3px -12px; }` | Die Stücke des Balkens darunter haben selbst eine unsichtbar vergrößerte Fläche (`.bilanz__teil::before`) und liegen darüber: „Sommerbild“ ist hochkant 40, quer 36 hoch zu treffen. | dem Knopf dazu `z-index: 1` geben – dann sind es 44 |

Noch nicht zu prüfen waren die Regeln für Trenner, amtliche Zeile und den Text
im Plan-Knopf: Diese Elemente gibt es erst mit H2.

### 13.10 Probe: Kommen die Sollwerte in der App heraus?

Ja. Die neue Anordnung ist in der laufenden App nachgestellt worden, nur im
Browser der Messung – nichts davon steht im Projekt: der Umzug der Knöpfe, die
Regeln aus 3.1 (mit den Änderungen aus 13.9), das Einpassen und die freien
Bereiche aus 3.2 und 3.3 (mit dem Zweig aus 13.5, Punkt 1). Gemessen hat
wieder `handy-messen.cjs`; es kommt also auch mit dem neuen Stand zurecht.
(Die Probe, `umbau-probe.cjs`, und ihre Fotos, `fotos-umbau/`, liegen in der
Werkstatt `werkstatt6/messen/`.)

Neun Handy-Größen, je 51 Zustände in sechs Gärten, zusammen 459: Jeder ließ
sich herstellen, kein Seitenfehler. (Hochkant lief die Probe noch mit den
Regeln, wie sie in 3.1 stehen; SE und iPhone 13 sind mit den Änderungen aus
13.9 in drei Zuständen gegengeprüft – gleich groß, nichts verdeckt.)

Die Spalten zeigen heute → Probe, bei „verdeckt“ über alle Gärten der Probe
(40 × 30, 7 × 30 und 45 × 12 m; in 13.2 zählen dafür nur die mit 40 × 30 m).
Nicht mitgezählt sind die beiden Fälle, die Abschnitt 2 erlaubt; sie stehen
unter der Tabelle. Die Sollwerte für i13-q und das große iPhone stammen aus
der Vorschau.

| Gerät | Soll | Größe 40 × 30 m: heute → Probe | höchstens verdeckt, % | Griffe verdeckt | Seitenlängen verdeckt | nicht anzutippen |
|---|---|---|---|---|---|---|
| SE | 223 × 168 | 221 × 167 → **222 × 168** | 3,9 → 0 | 0 von 128 → 0 von 128 | 0 von 32 → 0 von 32 | 0 → 0 |
| SE3 | 315 × 236 | 308 × 233 → **315 × 238** | 0 → 0 | 0 von 128 → 0 von 128 | 1 von 32 → 1 von 32 | 0 → 0 |
| i13 | 330 × 248 | 304 × 230 → **330 × 250** | 0 → 0 | 0 von 128 → 0 von 128 | 1 von 32 → 1 von 32 | 0 → 0 |
| i15max | 370 × 278 | 370 × 280 → **370 × 280** | 0 → 0 | 0 von 128 → 0 von 128 | 1 von 32 → 1 von 32 | 0 → 0 |
| SE-q | 178 × 134 | 74 × 56 → **178 × 135** | 81,1 → 0 | 47 von 82 → 0 von 128 | 6 von 16 → 0 von 32 | 7 → 0 |
| SE3-q | 277 × 208 | 170 × 129 → **277 × 210** | 16,7 → 0 | 53 von 128 → 0 von 128 | 13 von 32 → 0 von 32 | 0 → 0 |
| i13-q | 360 × 270 | 151 × 114 → **360 × 272** | 32,2 → 0 | 51 von 128 → 0 von 128 | 16 von 32 → 0 von 32 | 0 → 0 |
| i13-qs | 344 × 258 | 151 × 114 → **344 × 260** | 37,4 → 0 | 52 von 128 → 0 von 128 | 18 von 32 → 1 von 32 | 0 → 0 |
| i15max-q | 482 × 362 | 203 × 154 → **482 × 365** | 2,9 → 0 | 0 von 128 → 0 von 128 | 4 von 32 → 0 von 32 | 0 → 0 |

Die beiden erlaubten Fälle:

- **Bilanz aufgeklappt:** Quer liegt sie nie mehr über dem Grundstück (heute
  76 bis 100 % davon). Hochkant verdeckt sie weiter einen Teil – SE 100,
  SE 2./3. und iPhone 13 je 68, großes iPhone 17 % (heute 100, 92, 93 und 35)
  –, ein Tipp auf die Karte klappt sie zu (L12).
- **Nachbarbaum mit großer Krone jenseits der Westgrenze** (r 14 m), in der
  Prüf-Karte gezeigt: Er steht ganz frei. Dafür rückt das Grundstück quer zu
  22 bis 49 % unter die Spalte (heute 0 %, weil es dort so klein ist) und
  hochkant zu 24 bis 51 % aus dem Bild (heute genauso viel).

Was die Probe sonst zeigt:

- „Rückgängig“, „Wiederholen“ und „Plan“ stehen je Gerät in allen 51 Zuständen
  an genau derselben Stelle.
- Jeder Knopf in Leiste, Prüf-Karte und Bilanz ist mindestens 44 hoch zu
  treffen (quer in allen Zuständen geprüft, hochkant mit den Änderungen aus
  13.9 nur an SE und iPhone 13).
- Rollen muss man nur am SE quer mit den längsten Texten der Prüf-Karte (11
  Bildpunkte).
- Eine einzige Seitenlänge steht nicht frei, die des Beets in der
  Südost-Ecke: hochkant am SE 2./3., iPhone 13 und großen iPhone ragt sie über
  den rechten Rand, am iPhone 13 quer mit Rändern liegt sie auf dem „ⓘ“. Dafür
  ist L9 da (hereinrücken).
- Dazu die drei Funde aus 13.5, Punkte 12 bis 14: Pille im Rand der Kamera,
  Ränder beim Drehen, Etikett an der Westgrenze.

Nicht nachgestellt, dafür sagt die Probe also nichts: der Platzhalter „Name“
(L6), „Sommerbild 2024“ statt der Fläche (L3 – in der Vorschau passt es, 107
von 109 Bildpunkten am SE), das Hereinrücken der Seitenlängen (L9), die Zeile
mit der amtlichen Fläche, das Zuklappen der Bilanz samt `inert` (L12) und dass
der Umzug der Knöpfe wartet, solange ein Griff gezogen wird. Und alles ist in
Chromium gemessen; Safari zeigt nur das Gerät.

### 13.11 Was offen blieb

- **Die Antworten auf F1–F5** (`fragen.md`) – vor H1. Die Vorschläge für
  Liste, Suche und Grundstückswahl quer (13.6) gehören mit dazu gezeigt: Sie
  ändern den Startbildschirm, wenn das Handy quer liegt.
- **Nur am iPhone zu klären:** wie hoch Tastatur und Safaris Leiste wirklich
  sind (13.6 rechnet mit Annahmen), ob die Ränder beim Drehen zusammen mit der
  neuen Größe kommen (13.5, Punkt 13) und ob dort nichts unter die
  Kamera-Aussparung gerät (13.5, Punkt 12).
- **`entwurf.md` berichtigen**, bevor die Nutzerin ihn sieht (13.3, letzte
  Zeile).
- **`CLAUDE.md`** nennt das Mess-Skript und die Rechner-Grundlinie noch nicht.
  Hier bewusst nicht geändert: Die Projektbeschreibung wird gerade in einer
  anderen Aufgabe gekürzt. Nachzutragen sind `werkzeuge/handy-messen.cjs`,
  `tests/daten/handy-grundlinie.json` und der Ordner `entwurf-luecke4/`.
- **Die App-Tests** sind für H0 nicht gelaufen: An der App ist nichts
  geändert.

### 13.12 Nachtrag 26.12.: Gesucht wird erst mit „Suchen“ (live seit 6572be5)

Der Adressdienst verbietet Vorschläge beim Tippen. Seit 6572be5 sucht Grünriss
darum erst nach Enter oder einem Tipp auf den grünen Knopf „Suchen“ im Feld
(`#search-knopf`; Einzelheiten in `docs/karte-und-grundstueck.md`). Für den
Umbau heißt das – dieser Abschnitt gilt vor 13.6:

- **Mit dem Finger bedient geht die Tastatur beim Suchen zu.** Treffer und
  Tastatur sind nicht mehr zugleich zu sehen; die Zeilen „Treffer ganz über der
  Tastatur“ in 13.2 und 13.6 sind überholt.
- **Die Treffer bleiben auch quer unter dem Feld.** Der Vorschlag „einzeilig
  neben dem Feld“ entfällt, das Suchfeld bleibt, wie es ist. Schon erledigt: Die
  Liste ist nie höher als der Platz bis zum unteren Rand, die Seite lässt sich
  nicht mehr wegrollen, und die Treffer liegen über dem Bedienfeld. Zu prüfen
  bleibt nur, dass quer auf jedem Handy mindestens zwei Treffer ganz zu sehen
  sind.
- **Unverändert gilt aus 13.6:** „Meine Gärten“ quer (mindestens zwei Gärten
  ganz), die Grundstückswahl quer, hochkant 5 Bildpunkte mehr für die Liste am
  kleinsten Handy, und der Hinweis „Gefunden. …“ verschwindet, sobald gewählt
  ist.
- **Der Hinweis unter dem Feld steht jetzt auf weißem Grund** und ist nur so
  breit wie sein Text; Liste und Knopf „Meine Gärten“ stehen dadurch 6
  Bildpunkte tiefer.
- **Messwerkzeug und Rechner-Grundlinie sind angepasst:** `handy-messen.cjs`
  drückt nach dem Tippen Enter; die Grundlinie ist auf 6572be5 neu gemessen.
  Gegen die alte wichen 80 Rahmen ab, alle vor dem Editor (Hinweis, Liste und
  Knopf „Meine Gärten“) – im Editor keiner.
