// =========================================================================
// Prüfung Schritt 3 – Welche npm-Pakete stecken im Bündel, unter welcher
// Lizenz? Baut (nur in pruefung/bau) die heutige App (ist3) und die Näherung
// aus werkzeuge/naeherung-anlegen.sh mit einem kleinen Vite-Zusatz, der für
// jedes Teil-Paket (chunk) die Module mitschreibt. Aus dem Pfad
// „node_modules/<paket>/…“ ergibt sich das Paket, aus seiner package.json die
// Lizenz und aus LICENSE die Copyright-Zeile.
// Aufruf: node werkzeuge/lizenzen.mjs → messungen/lizenzen.txt
// =========================================================================
import { readFileSync, writeFileSync, existsSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const IST3 = path.join(HIER, "../..");
const { build } = await import(path.join(IST3, "node_modules/vite/dist/node/index.js"));

function paketVon(id) {
  const echt = id.startsWith("\0") ? id.slice(1) : id;
  const m = echt.match(/^(.*node_modules\/)((?:@[^/]+\/)?[^/]+)\//);
  return m ? { name: m[2], ordner: m[1] + m[2] } : null;
}
function lizenzVon(ordner) {
  const pj = JSON.parse(readFileSync(path.join(ordner, "package.json"), "utf8"));
  const datei = readdirSync(ordner).find((d) => /^licen[cs]e/i.test(d));
  let copyright = "";
  if (datei) {
    const text = readFileSync(path.join(ordner, datei), "utf8");
    copyright = (text.split("\n").find((z) => /copyright/i.test(z)) || "").trim().slice(0, 90);
  }
  return { version: pj.version, lizenz: pj.license || JSON.stringify(pj.licenses || "?"), copyright, datei: datei || "(keine LICENSE-Datei)" };
}

async function pakete(name, root) {
  const funde = new Map(); // paket -> { chunks:Set }
  await build({
    configFile: false, root, base: "/", logLevel: "silent",
    cacheDir: path.join(HIER, "bau", "cache-liz-" + name),
    build: { outDir: path.join(HIER, "bau", "dist-liz-" + name), emptyOutDir: true, reportCompressedSize: false },
    plugins: [{
      name: "module-sammeln",
      generateBundle(_, bundle) {
        for (const teil of Object.values(bundle)) {
          if (teil.type !== "chunk") continue;
          for (const id of Object.keys(teil.modules)) {
            const p = paketVon(id);
            if (!p) continue;
            const eintrag = funde.get(p.name) || { ordner: p.ordner, chunks: new Set() };
            eintrag.chunks.add(teil.isEntry ? "Start" : "nachgeladen");
            funde.set(p.name, eintrag);
          }
        }
      },
    }],
  });
  // Schriften (CSS-Pakete) erscheinen nicht als JS-Modul – eigens nachsehen
  return funde;
}

const zeilen = [`Pakete im gebauten Bündel und ihre Lizenzen – ${new Date().toISOString()}`, ""];
for (const [name, root] of [["A-heute", IST3], ["D-naeherung", path.join(HIER, "bau/naeherung2")]]) {
  const funde = await pakete(name, root);
  zeilen.push(`${name}:`);
  for (const [paket, { ordner, chunks }] of [...funde].sort()) {
    const l = lizenzVon(ordner);
    zeilen.push(`  ${paket.padEnd(28)} ${l.version.padEnd(8)} ${String(l.lizenz).padEnd(12)} ${[...chunks].join("+").padEnd(12)} ${l.copyright}`);
  }
  zeilen.push("");
}
zeilen.push("Im Bauplan (E1) für public/lizenzen.txt genannt: rough.js MIT, Caveat OFL 1.1, Geist OFL 1.1, MapLibre GL JS BSD-3, proj4 MIT, polygon-clipping MIT, three.js MIT.");
const text = zeilen.join("\n") + "\n";
writeFileSync(path.join(HIER, "messungen/lizenzen.txt"), text);
process.stdout.write(text);
