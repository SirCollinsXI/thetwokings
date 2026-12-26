# Gezeitenbruch · Post für Fermo

Elke und Horst aus Neuendettelsau übernehmen an der Piste das Paket. Es geht nach Fermo, seit dem 15. Juni 2006 Partnerstadt von [Ansbach](https://www.ansbach.de/B%C3%BCrger/Rathaus-Service/St%C3%A4dtepartnerschaften/Fermo/). Das [Bayerische Innenministerium](https://www.stmi.bayern.de/assets/stmi/kub/01_partnerschaften_der_kommunen_in_alphabetischer_reihenfolge_10.04.2025.pdf#page=31) führt bei Neuendettelsau die französische Gemeinde Treignac.

## Strecke und Zeichenmotive

Die Fahrt verdichtet die Strecke und kurze Ausflüge zu den Campingplätzen. Entfernungen, Sichtachsen und die drei Spielspuren sind für die Spielmechanik gestaltet. Als Orientierung dienen die [A22 vom Brenner nach Modena](https://www.autobrennero.it/de/die-gesellschaft/autobahnachse/infrastruktur/autobahninfrastruktur/), die A1 nach Bologna und die [A14 über Rimini und Ancona in Richtung Fermo](https://www.autostrade.it/static/procurement/tender_283044/117564589/tender_34801%20-%20Criteri_OEPV_AQ%20Pavimentazioni%20-%20Allegato1.pdf#page=8).

| Etappe | Vorbild für die Pixelkulisse |
| --- | --- |
| Bozen | [Camping Moosbauer](https://www.moosbauer.com/de/t/kontakt), dahinter die [gezackten Bergspitzen des Rosengartens](https://www.moosbauer.com/de/t/in-suedtirol) |
| Verona | [Verona City Camping am Castel San Pietro](https://www.campingcastelsanpietro.com/de/), Stellplätze an der alten Stadtmauer |
| Bologna | [Bologna Easy Camping Village](https://www.bolognawelcome.com/en/accommodation-facilities/camping/centro-turistico-citta-di-bologna-2), grüne Anlage mit Pool, im Stadtbild die [zwei Türme](https://www.bolognawelcome.com/de/orte/turme-historische-gebaude/die-zwei-t%C3%BCrme-asinelli-und-garisenda) |
| Cesenatico | [Cesenatico Camping Village](https://www.campingcesenatico.com/), Pinien am Meer |
| Lido di Fermo | [Camping 4 Cerchi](https://www.camping4cerchi.com/), hohe Pappeln und der Sandstrand an der Uferpromenade |
| Fermo | [Piazza del Popolo](https://www.visitfermo.it/it/itinerari/in-ogni-mattone-una-storia), backsteinerne Arkaden in der Altstadt |

Alle Motive sind selbst gezeichnet. Die externen Seiten dienen ausschließlich zur Recherche. Das Spiel lädt keine Karten, Fotos oder Daten der Campingplätze.

## Steuerung und Prüfung

Halte Gas mit →, D oder dem rechten Trigger. Mit ←, A oder dem linken Trigger bremst du. Wechsle mit ↑ und ↓, W und S, dem linken Stick oder dem Steuerkreuz die Spur. Am Handy kannst du die Richtungstasten antippen oder auf der Spielfläche wischen.

Eine Briefmarke pro Platz gibt vier Sekunden Schub. Baustellen kosten Zeit. Die Physik läuft in festen Schritten von 1/120 Sekunde. Bewegung, Kollisionen und Bestzeit bleiben unabhängig vom Zeichentakt. Im Speedrun entfällt der Vorspann.

Die Tests laufen mit Playwright Core und lokal installiertem Browser über `node italia-test.cjs chromium` oder `node italia-test.cjs webkit`. Sie prüfen Eingaben, Pause, Neustart, Übersetzungen, Speicherkarte und komplette Durchfahrten bei simulierten Bildtakten. Eine echte Handy-Messung erfolgt separat.
