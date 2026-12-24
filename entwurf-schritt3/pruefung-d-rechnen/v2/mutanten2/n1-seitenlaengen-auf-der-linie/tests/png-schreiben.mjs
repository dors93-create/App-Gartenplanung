// =========================================================================
// Hilfe für die Tests: kleine PNG-Bilder selbst schreiben (nur Node)
// -------------------------------------------------------------------------
// Damit lassen sich Bilder bauen, deren Farben genau bekannt sind – mit
// Palette und Transparenz wie beim Kartendienst, als RGB oder RGBA, mit
// allen fünf PNG-Filtern und auf Wunsch mit Zusatz-Abschnitten (etwa gAMA,
// um die Farbverwaltung des Browsers zu prüfen).
// =========================================================================
import zlib from "node:zlib";

// CRC-32 der PNG-Norm.
const TABELLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = TABELLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function abschnitt(name, inhalt) {
  const kopf = Buffer.alloc(8);
  kopf.writeUInt32BE(inhalt.length, 0);
  kopf.write(name, 4, "latin1");
  const pruef = Buffer.alloc(4);
  pruef.writeUInt32BE(crc32(Buffer.concat([Buffer.from(name, "latin1"), inhalt])), 0);
  return Buffer.concat([kopf, inhalt, pruef]);
}

// Paeth-Vorhersage (wie in der Norm).
function paeth(a, b, c) {
  const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

// bild: { breite, hoehe, farbtyp (0, 2, 3, 4, 6), tiefe (1, 2, 4, 8),
//         punkte: Zahlen je Bildpunkt (Palette/Grau: 1 Wert; RGB: 3; RGBA: 4),
//         palette: [[r, g, b], …], alpha: [a, …] (tRNS der Palette),
//         filter: (y) => 0..4 (Filter je Zeile), extra: [[name, Buffer], …] }
export function schreibePng(bild) {
  const { breite, hoehe, farbtyp, tiefe = 8, punkte, palette, alpha, filter = (y) => y % 5, extra = [] } = bild;
  const kanaele = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[farbtyp];
  const bits = kanaele * tiefe;
  const zeilenBytes = Math.ceil((breite * bits) / 8);
  const abstand = Math.max(1, bits >> 3);
  // Zeilen packen (bei < 8 Bit mehrere Punkte je Byte, links zuerst)
  const roh = Buffer.alloc(hoehe * zeilenBytes);
  for (let y = 0; y < hoehe; y++) {
    for (let x = 0; x < breite; x++) {
      for (let c = 0; c < kanaele; c++) {
        const v = punkte[(y * breite + x) * kanaele + c];
        if (tiefe === 8) roh[y * zeilenBytes + x * kanaele + c] = v;
        else {
          const bit = x * tiefe;
          roh[y * zeilenBytes + (bit >> 3)] |= v << (8 - tiefe - (bit & 7));
        }
      }
    }
  }
  // Filtern
  const gefiltert = Buffer.alloc(hoehe * (zeilenBytes + 1));
  for (let y = 0; y < hoehe; y++) {
    const f = filter(y);
    gefiltert[y * (zeilenBytes + 1)] = f;
    for (let i = 0; i < zeilenBytes; i++) {
      const x = roh[y * zeilenBytes + i];
      const a = i >= abstand ? roh[y * zeilenBytes + i - abstand] : 0;
      const b = y > 0 ? roh[(y - 1) * zeilenBytes + i] : 0;
      const c = y > 0 && i >= abstand ? roh[(y - 1) * zeilenBytes + i - abstand] : 0;
      const vorhersage = [0, a, b, (a + b) >> 1, paeth(a, b, c)][f];
      gefiltert[y * (zeilenBytes + 1) + 1 + i] = (x - vorhersage) & 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(breite, 0);
  ihdr.writeUInt32BE(hoehe, 4);
  ihdr[8] = tiefe; ihdr[9] = farbtyp; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const teile = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), abschnitt("IHDR", ihdr)];
  for (const [name, inhalt] of extra) teile.push(abschnitt(name, inhalt));
  if (palette) teile.push(abschnitt("PLTE", Buffer.from(palette.flat())));
  if (alpha) teile.push(abschnitt("tRNS", Buffer.from(alpha)));
  // In zwei IDAT-Abschnitte teilen (wie es der Dienst manchmal tut)
  const gepackt = zlib.deflateSync(gefiltert);
  const mitte = Math.floor(gepackt.length / 2);
  teile.push(abschnitt("IDAT", gepackt.subarray(0, mitte)), abschnitt("IDAT", gepackt.subarray(mitte)));
  teile.push(abschnitt("IEND", Buffer.alloc(0)));
  return Buffer.concat(teile);
}

// Erwartetes RGBA eines Palettenbilds (so muss jeder Leser es sehen).
export function rgbaAusPalette(punkte, palette, alpha) {
  const rgba = new Uint8ClampedArray(punkte.length * 4);
  punkte.forEach((i, k) => {
    rgba[4 * k] = palette[i][0];
    rgba[4 * k + 1] = palette[i][1];
    rgba[4 * k + 2] = palette[i][2];
    rgba[4 * k + 3] = alpha && i < alpha.length ? alpha[i] : 255;
  });
  return rgba;
}
