#!/bin/bash
# Prüft die Kopie pruefung/prototyp.html gegen das Artefakt „Gartenplan Prototyp“
# (Slug e8ceac82-…, Version 1796945432-2eb6, 1418 Zeilen, mit read_artifact in drei
# Teilen gelesen). Verglichen werden Zeilen, deren Wortlaut aus dem Artefakt
# abgeschrieben ist – mit Zeilennummer, wo sie aus der Teilung bekannt ist.
D="$1"
ok=0; fehl=0
pruefe_zeile() { # $1 = Zeilennummer, $2 = erwarteter Wortlaut
  if [ "$(sed -n "${1}p" "$D")" == "$2" ]; then ok=$((ok+1)); else fehl=$((fehl+1)); echo "ABWEICHUNG Zeile $1"; fi
}
pruefe_da() { # $1 = erwarteter Wortlaut (genau eine ganze Zeile)
  n=$(grep -cFx -- "$1" "$D"); if [ "$n" -ge 1 ]; then ok=$((ok+1)); else fehl=$((fehl+1)); echo "FEHLT: $1"; fi
}
echo "Zeilen: $(wc -l < "$D") (+ letzte ohne Zeilenumbruch: $(tail -c1 "$D" | xxd -p))"
pruefe_zeile 2 '<title>Gartenplan Prototyp</title>'
pruefe_zeile 400 '  const rechts = pkte.map((p, i) => { const [dx, dy] = richtung(i); return [p[0] - dy * h, p[1] + dx * h]; });'
pruefe_zeile 401 '  // Kappe: Halbkreis um den Endpunkt aus drei Buckeln, im Uhrzeigersinn'
pruefe_zeile 819 '  const { stift: s, a, zz } = z, [cx, cy] = a.p(o.center), r = a.m(o.radius), g = el("g");'
pruefe_zeile 820 '  if (o.form === "dach") {'
pruefe_zeile 821 '    // Dachbaum: flach erzogene, quadratische Krone mit Blattrand; Mitte hell'
pruefe_zeile 1418 '</body></html>'
pruefe_da '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@400..700&family=Geist:wght@100..900&display=block">'
pruefe_da '<script src="https://cdn.jsdelivr.net/npm/roughjs@4.6.6/bundled/rough.js"></script>'
pruefe_da '    { id: "platten", typ: "terrasse", art: "flaeche", name: "Platten", belag: "Platten 80 × 40 cm",'
pruefe_da '      etikett: { lage: "frei", text: "Schattenstauden\n(Hosta, Farn, Rodgersia,\nHakonechloa)",'
pruefe_da '      <feDisplacementMap in="gekoernt" in2="welle" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>'
pruefe_da '        values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.26  1.6 0 0 0 -0.78"/>'
pruefe_da '  bluete: { Echinacea: "#c7609a", Gaura: "#e7a9c9", Euphorbia: "#c4cf47", Kerzenknöterich: "#c23f5e" },'
pruefe_da 'const ANSICHT = macheAnsicht([268, 722], 55); // 55 Bildpunkte je Meter'
pruefe_da 'const handyAnsicht = window.matchMedia("(max-width: 700px)"); // wie im CSS'
pruefe_da "  skizze: { familie: 'Caveat, \"Bradley Hand\", \"Segoe Print\", cursive', gross: 19.5, klein: 15.5, zeile: 1.0, gewicht: 500, farbe: FARBE.tinte, leise: FARBE.tinte },"
pruefe_da '  { text: "Licht", o: { typ: "licht", coords: [0, 0] }, massstab: 46 },'
pruefe_da '  schreibe(schrift, "Maße aus der Skizze abgelesen (Annahme: Norden oben)", mx - 2, my + h + (skz ? 46 : 38),'
pruefe_da ']).catch(() => {}).then(() => zeichneBlatt(location.hash === "#sauber" ? "sauber" : "skizze"));'
pruefe_da '  const reihe = GARTEN.objekte.filter((o) => SYMBOLE[o.typ]).sort((p, q) => rang(p) - rang(q) || groesse(q) - groesse(p));'
pruefe_da '    if (s.skizze) text.setAttribute("transform", `rotate(${zwischen(zz, -1.6, 1.2).toFixed(2)} ${f1(et.x)} ${f1(et.oben)})`);'
pruefe_da '  gras: { name: "Gras", rang: 6.5, zeichne: symbolGras },'
echo "gleich: $ok, abweichend/fehlend: $fehl"
echo "md5: $(md5sum "$D" | cut -c1-32)"
for k in ../zeichnen ../bedienung ../einbau ../bauplan; do echo "md5 $k: $(md5sum /tmp/claude-0/s/097523609901/scratchpad/ist3/entwurf-schritt3/${k#../}/prototyp.html | cut -c1-32)"; done
echo "Fremde Server im Prototyp:"; grep -no 'https://[a-z.]*' "$D" | sort -u
