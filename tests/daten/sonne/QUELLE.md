# Prüfdaten „Sonne“ – woher sie kommen

Vergleichswerte für `tests/sonne.test.mjs`: Sonnenstände und Auf- und
Untergänge, gerechnet mit einem fremden Astronomie-Paket. So prüft der Test
die eigenen Formeln in `src/sonne.js` gegen eine unabhängige Rechnung.

- **Paket:** [astronomy-engine](https://www.npmjs.com/package/astronomy-engine)
  2.1.19 von Don Cross, MIT-Lizenz (npm, geprüft über
  `sha512-8yWKNf7UeNbH458h3sAJ6ZgAjE5jTXp/mNNRFoC20j2SHwZIjAQeEsBB2Q3uCFRaTCCJRv33K2XhkhZQMXoX6w==`).
  Es wurde einmal außerhalb des Projekts benutzt und gehört **nicht** zum
  Projekt (weder in `package.json` noch in der App).
- **Erzeugt** am 25.12.2026. Es sind reine Rechenwerte für gedachte Punkte –
  keine Messungen, keine Adressen, keine Daten eines Dienstes.

## vergleich.json

Winkel in Tausendstel Grad; `azimut` ab geografisch Nord im Uhrzeigersinn.

- `jahr`: 51,5° Nord, 7,5° Ost (mitten in NRW), das Jahr 2027, jeder dritte
  Tag, alle 10 Minuten, solange die Sonne über 2° steht (122 Tage, 8.526
  Stände). Je Tag die Minute des ersten Stands (`abMinute`, Weltzeit) und die
  Werte der Reihe nach; `hoehe` mit Lichtbrechung.
- `verstreut`: 400 zufällige Zeiten (2025–2044, feste Saat) an zufälligen
  Punkten zwischen 50,3° und 52,6° Nord, 5,8° und 9,5° Ost, Sonne über 2° –
  Höhe mit und ohne Lichtbrechung.

So gerechnet (Beobachter 60 m über dem Meer):

```js
const ort = new Astronomy.Observer(breite, laenge, 60);
const { ra, dec } = Astronomy.Equator(Astronomy.Body.Sun, zeit, ort, true, true);
Astronomy.Horizon(zeit, ort, ra, dec, "normal"); // mit Lichtbrechung
Astronomy.Horizon(zeit, ort, ra, dec, null);     // ohne
```

## auf-untergang.json

Derselbe Ort, jeder dritte Tag 2027: der Zeitpunkt, zu dem die **Mitte** der
Sonne ohne Lichtbrechung 0,833° unter dem Horizont steht (dieselbe
Festlegung wie in `src/sonne.js`), in Sekunden seit Mitternacht (Weltzeit),
dazu der Azimut:

```js
Astronomy.SearchAltitude(Astronomy.Body.Sun, ort, +1, mitternacht, 1, -0.833); // Aufgang
Astronomy.SearchAltitude(Astronomy.Body.Sun, ort, -1, mitternacht, 1, -0.833); // Untergang
```

## Prüfsummen (SHA-256)

    cdd5e86adef069320926d3a74442e177d0f20a09d829e1e21f2d24e9fec16a6a  auf-untergang.json
    c7e3dd4e0c05229a1603b3652d5ee544509d7359051583a1a72aa33e9d82cfef  vergleich.json
