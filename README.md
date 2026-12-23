# Futterbuch

Ernährungstagebuch für die Wettkampfvorbereitung im Bodybuilding, als Ergänzung zum [Hantelbuch](https://github.com/Dimasta-86/hantelbuch).

**App öffnen:** https://dimasta-86.github.io/futterbuch/

## Was die App kann

- Essen eintragen: Barcode scannen, von Hand mit Gramm oder per Foto
- Kalorien und Nährstoffe für den Tag und die Woche, mit eigenem Ziel für Trainings- und Ruhetage
- Rezepte und Meal-Prep-Portionen
- Gewicht mit 7-Tage-Schnitt, auch aus Apple Health über einen Kurzbefehl
- Form-Check mit Fotos und Bauchumfang
- Kraftwerte aus dem Hantelbuch neben dem Gewicht

## Installieren

- **iPhone:** in Safari öffnen, auf Teilen tippen, dann „Zum Home-Bildschirm“
- **Android:** in Chrome öffnen, auf ⋮ tippen, dann „App installieren“

Trag deine Daten erst in der installierten App ein. Auf dem iPhone speichert sie getrennt von Safari.

## Deine Daten

Alles bleibt auf deinem Gerät, es gibt kein Konto und keinen Server. Nach außen geht nur:

- beim Barcode die Nummer an [Open Food Facts](https://world.openfoodfacts.org/)
- bei der Foto-Analyse das Essensfoto an Anthropic, und nur wenn du einen eigenen Claude-API-Schlüssel hinterlegt hast

Mach unter „Plan“ ab und zu eine Sicherung. Alle Werte sind Schätzungen und ersetzen keine ärztliche Beratung.

## Für Änderungen am Code

Es gibt keinen Build-Schritt: `index.html` ist die Oberfläche, `app.js` die Logik, `sw.js` der Offline-Speicher. Erhöhe bei jeder neuen Version die Nummer in `sw.js`, sonst laden Handys die Änderung nicht.

## Fremde Bestandteile

- Barcode-Erkennung: [ZXing](https://github.com/zxing-js/library), Apache-Lizenz 2.0 (`lib/LICENSE-zxing.txt`)
- Schriften: Saira Condensed und Figtree, SIL Open Font License (`fonts/`)
- Produktdaten: Open Food Facts, Open Database License
