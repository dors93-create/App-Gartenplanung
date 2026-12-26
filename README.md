# Grünriss 🌱

Plane deinen Garten in NRW – auf dem aktuellen Luftbild.

Adresse eingeben, Grundstück antippen, Garten einzeichnen. Vieles findet Grünriss
selbst: Gebäude im Kataster, Bäume und Hecken im Höhenmodell des Landes, Rasen und
Wege im Luftbild. „Plan ansehen“ zeigt den Garten dann wie auf einem Blatt Papier.

Ausprobieren: https://dors93-create.github.io/App-Gartenplanung/

## Voraussetzungen

- [Node.js](https://nodejs.org/) (Version 18 oder neuer)

## Loslegen

```bash
npm install   # einmalig: lädt die benötigten Bibliotheken
npm run dev   # startet die App
```

Vite zeigt im Terminal eine Adresse an, meist **http://localhost:5173** –
diese im Browser öffnen. Beim Speichern von Änderungen lädt die Seite
automatisch neu. Zum Beenden im Terminal `Strg + C` drücken.

## Bedienung

1. **Adresse suchen:** oben eingeben und einen Vorschlag antippen. Die Karte fliegt
   dorthin.
2. **Grundstück auswählen:** unten auf den Knopf tippen, dann auf dein Grundstück –
   besteht es aus mehreren Flurstücken, auf jedes. „OK, übernehmen“ blendet alles
   andere aus.
3. **Garten erfassen:** öffnet den Editor. „Automatisch erfassen“ holt dort die
   Gebäude und schlägt Bäume, Hecken, Rasen und Wege vor; in den Plan kommt, was
   du bestätigst. Alles andere zeichnest du selbst ein.
4. **Plan ansehen:** zeigt deinen Garten als Zeichnung, mit Legende und Maßstab.

Gespeichert wird von selbst, im Browser auf diesem Gerät. Beim nächsten Start
steht dein Garten unter „Meine Gärten“ – dort lässt er sich auch als Datei sichern.

## Tests

```bash
npm test               # die Bausteine, ohne Browser
npm run test:browser   # die App im Browser (braucht Playwright mit Chromium)
```

## Mehr Infos

Projektüberblick, Regeln und Konventionen stehen in [`CLAUDE.md`](./CLAUDE.md), die
Einzelheiten zu jedem Bereich und zu den Tests im Ordner [`docs/`](./docs).

## Bonus-Seiten

Neben dem Planungstool liegen im Ordner `public/` einzelne, eigenständige
HTML-Seiten. Sie werden mit veröffentlicht und lassen sich direkt teilen:

| Seite | Link |
|---|---|
| Kegelpegel Olympiade – Punktestand | [`/kegelpegel.html`](https://dors93-create.github.io/App-Gartenplanung/kegelpegel.html) |
| Weißwein-Kompass | [`/weisswein.html`](https://dors93-create.github.io/App-Gartenplanung/weisswein.html) |
| Insel-Aufbauspiel | [`/inselspiel.html`](https://dors93-create.github.io/App-Gartenplanung/inselspiel.html) |
| Obergeschoss in 3D | [`/grundriss-3d.html`](https://dors93-create.github.io/App-Gartenplanung/grundriss-3d.html) |
| Planungsmappe für den Abstellraum | [`/abstellraum-planung.html`](https://dors93-create.github.io/App-Gartenplanung/abstellraum-planung.html) |

Zur Olympiade-Seite gehört die Anleitung [`KEGELPEGEL.md`](./KEGELPEGEL.md):
Bedienung der Verwaltung und die einmalige Einrichtung der Live-Verbindung.
