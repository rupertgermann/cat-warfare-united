# Cat Warfare United

Eine kurze Echtzeitkampagne für den Desktop. Zehn Sperren führen durch die Katzenschild-Gasse, den Fischhafen und den Königshof. An drei Abzweigungen entscheidest du, welchen Kampf du zuerst angehst. Bevor es weitergeht, musst du beide Wege freikämpfen.

## Spielen

Öffne **Cat Warfare United.html** in Chrome. Die Datei enthält das Spiel mit Bildern, Musik und Schrift. Sie funktioniert offline. Für einen frischen Checkout stehen die Build-Befehle unten.

Wähle auf der Karte eine offene Sperre und einen Gefährten. Der Igel trifft über Schilde hinweg, der Hund fängt Treffer ab. Auf der Fuchsbrücke trittst du zum Duell an. Wenn du gewinnst, läuft der Fuchs zu dir über. In der Werkstatt kaufst du mit Schrott zusätzliche Herzen, stärkere Schläge oder schnelleren Wutaufbau. Jede Verbesserung gilt bis zum Ende der Kampagne.

| Eingabe | Aktion |
| --- | --- |
| WASD oder Pfeiltasten | In der Gasse bewegen |
| J oder linke Maustaste | Leicht zuschlagen, für eine Serie halten |
| K oder rechte Maustaste | Schwer zuschlagen. Halten und bei „LOS!“ loslassen, um den Schild zu knacken |
| L oder Umschalt | Blocken. Direkt vor dem Treffer drücken, um zu parieren |
| Leertaste | Rollen. Bei roter Warnung ausweichen |
| I | Rundumschlag für eine Wutmarke |
| U | Gemeinsamer Angriff für drei Wutmarken, außer im Duell |
| Esc | Pausieren und fortsetzen |

Ein Fisch auf dem Pflaster heilt dich. Die Anführerin zielt selbst auf den nächsten Gegner. Schlage geworfene Dosen zurück und rolle durch den Stampfer des Rattenkönigs.

**Spielstand** – Benutze im selben Browserprofil immer dieselbe Datei am selben Ort. Der Browser speichert Siege, K. o., die Zeit abgeschlossener Kämpfe, Käufe und Gefährtenwahl lokal. Ein unterbrochener Kampf beginnt von vorn. Ein neuer Durchlauf ersetzt nach Bestätigung den bisherigen. Wenn der Browser lokalen Speicher sperrt, gilt der Spielstand nur für diese Sitzung. Ein geänderter Stand in einem zweiten Tab löst eine Aufforderung zum Neuladen aus.

## Entwicklung

Mit Node 24 oder neuer und installiertem Google Chrome für den Browsertest im Projektordner ausführen.

```sh
npm ci
npm run check
npm run build
npm run test:browser
```

Auf macOS baut und öffnet `npm start` die Datei. Die HTML-Datei ist ein lokales Build-Ergebnis. Editiere die Quellen in `src/`. Die Tests prüfen alle acht möglichen Reihenfolgen auf der Karte, die Kampfregeln und die Kampagne in Chrome. Der Browserlauf spielt mit Tastatureingaben und kontrolliertem Zeittakt, ohne Spielwerte oder gespeicherte Siege einzusetzen. Screenshots landen unter `artifacts/`.

- `src/campaign.ts` enthält Wege, Gegnergruppen, Werkstatt und Spielstandsprüfung.
- `src/fight.ts` simuliert den Kampf in 60 Schritten pro Sekunde.
- `src/render.ts` zeichnet Kulissen, Figuren und Treffer auf das Canvas.
- `src/main.ts`, `src/map.ts`, `src/ui.css` und `src/media.ts` steuern Szenen, Karte, Eingaben, Speichern und Audio.

## Herkunft

Dies ist eine eigenständige Browserkampagne mit eigenem Speicherformat. Die drei älteren Projekte bleiben separat spielbar. Ihre Spielstände sind unabhängig.

| Lokales Original | Übernommen |
| --- | --- |
| `catWarfare-streetfight` · `8c9550d` | Die spielbare Unity-Fassung aus `brainstorming/unity-probe/projekt` liefert die seitlichen Bildfolgen, Häuser, Pflaster, Titel- und Schlussbild, Anzeigen und Effekte. Die zehn Gegnergruppen und die Schirmsteuerung stammen aus `Level.cs`. |
| `catWarfare` · `4b783fc` | Viertel mit abzweigenden Wegen, Gefährtenwahl, Schrott, Porträts, Papier, Straßenansichten und Audioclips. Die Karte verbindet hier Echtzeitkämpfe. |
| `catWarfare-3d` · `2ee1304` | Vier Remiqora-Musikstücke und Kampfsounds aus `game/audio`. Missionsbelohnungen, dauerhafte Verbesserungen und die Gassenkrone orientieren sich an Gutter Kings. |

Die fertigen Medien in `art/` genügen für den Build. Nur für einen erneuten Import aus den drei lokalen Geschwisterordnern dient `tools/pack-art.sh`. Er benötigt cwebp, ffmpeg und die bei catWarfare installierte Skranji-Schrift. Die Schriftlizenz steht in `FONT-LICENSE.txt` und im Offline-Build.
