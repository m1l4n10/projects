# mᵫsic

Ein lokales Musikstudio mit Next.js, TypeScript und einem dauerhaft sichtbaren Player.

## Start

Voraussetzung ist Node.js 20.9 oder neuer.

~~~powershell
npm install
npm run dev
~~~

Öffne [http://localhost:3000](http://localhost:3000).

Für den Produktionsbetrieb stehen `npm run build` und `npm start` bereit. Die App benötigt einen laufenden Node.js-Server mit Schreibzugriff auf `.data/`.

## Musik hinzufügen

Lege deine MP3-Dateien in `public/music/` ab. Das empfohlene Format lautet `Songname - Interpret & Gast - 2020.mp3`. Mehrere Namen lassen sich mit `&`, Komma, Semikolon, `feat.` oder `ft.` trennen. Der Player scannt den Ordner beim Öffnen, regelmäßig im Hintergrund und über „Aktualisieren“ in der Bibliothek.

Titel, Interpreten und Jahr stammen aus dem Dateinamen. Album, Genres, Dauer und eingebettete Cover werden aus den Audiodaten gelesen. Nicht lesbare Dateien werden in der Bibliothek gemeldet. Die App liefert Audio mit Byte-Range-Unterstützung für das Spulen aus.

## Playlists und Speicher

Über „Playlist erstellen“ lassen sich Titel suchen, hinzufügen, entfernen und mit den Pfeilen sortieren. Playlist-Cover können als JPG, PNG oder WebP ausgewählt werden. Bilder werden auf maximal 640 Pixel Kantenlänge optimiert. Ohne eigenes Cover entsteht eine Zusammenstellung aus den Titelcovern.

- Metadaten und extrahierte Cover liegen im Projekt unter `.data/`. Änderungen an Dateigröße oder Änderungszeit lösen eine erneute Analyse aus.
- Playlists, Reihenfolgen und Einstellungen liegen in IndexedDB des jeweiligen Browsers und Origins. Optimierte Playlist-Cover werden dort als separate Blobs gespeichert.
- Das Löschen von Browser-Website-Daten entfernt auch die dort gespeicherten Playlists. Andere Browser oder Ports verwenden einen eigenen Speicher.

Shuffle berücksichtigt Überschneidungen bei mehreren Interpreten und minimiert direkte Wiederholungen. Repeat wechselt zwischen Aus, Playlist und Titel. Empfehlungen berücksichtigen Interpreten, Genres, Alben und Jahre der lokalen Sammlung.

## Aktuelle Wiedergabe

Beim Start eines Titels öffnet sich rechts die Songinfo. Das Menü lässt sich über den Player schließen oder erneut öffnen. Die Coverfarben werden im Browser ermittelt und zwischengespeichert.

Über das Warteschlangensymbol im Player lässt sich die Queue anzeigen. Titel können in der Bibliothek oder Playlist zur Queue hinzugefügt, dort verschoben, entfernt und direkt abgespielt werden. Die Queue gilt für die laufende Sitzung. Änderungen daran verändern gespeicherte Playlists nicht.

Beim ersten Start nach der Umbenennung werden vorhandene Playlists, Cover und Einstellungen aus dem bisherigen Browserspeicher übernommen.

## Prüfung

~~~powershell
npm test
npm run typecheck
npm run build
~~~

Die Tests verwenden temporäre, synthetische Audiodaten und einen simulierten IndexedDB-Speicher. Im Repository sind keine Musikaufnahmen enthalten.
