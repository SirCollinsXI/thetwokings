# Bildherkunft und Lizenznachweise · 7. Dezember 2026

## Ergebnis und Prüfstand

Die Herkunft vieler Bilder ist dokumentiert. Eine pauschale Aussage, dass alle
grafischen Bestandteile der Website rechtlich vollständig geklärt seien, ist
damit weiterhin nicht belegt. Fehlende Nachweise sind kein Nachweis einer
Rechtsverletzung.

Geprüfter Ausgangsstand nach Übernahme von PR #48:
[`fb754ff81383030e585f9f59e308bfddd82f613c`](https://github.com/SirCollinsXI/thetwokings/commit/fb754ff81383030e585f9f59e308bfddd82f613c).
Dieser Bericht gehört zu einem separaten Nachweis-Patch. Er erteilt keine neue
Lizenz und ersetzt keine Prüfung von Rechten an Figuren, Marken oder Vorlagen.

Das maschinenlesbare [Bildregister](image-provenance.json) enthält für jede
erfasste Datei ihren Pfad, ihre Größe, eine SHA-256-Prüfsumme, ihre Zuordnung und
die tatsächlich gefundenen Belege. Ein Projekt-Dateilink dokumentiert den
Ablageort; er ist für sich genommen kein Entstehungs- oder Rechtebeleg.

## Zwei Korrekturen am vorherigen Befund

1. **Die Herkunft der beiden Piratenjagd-PNGs ist bereits dokumentiert.**
   [RELEASE-2026-10-27.md](../RELEASE-2026-10-27.md) beschreibt die Erstellung
   von Piratendeck und vier Dino-Laufposen mit dem integrierten Bildwerkzeug,
   die Stilreferenz des als eigenes Projekt bezeichneten Sam-&-Piet-Comics
   sowie eine Alpha-Korrektur. [piratenjagd.js](../piratenjagd.js) verwendet
   genau `game-assets/pirate-deck.png` und `game-assets/dino-run.png`.
   [piratenjagd.html](../piratenjagd.html) nennt die KI-Erstellung ebenfalls.
   Die Entstehungsangabe ist damit vorhanden; die Rechte an der verwendeten
   Comic-Vorlage und an erkennbaren Drittmotiven sind damit nicht unabhängig
   geprüft. Die Phaser-MIT-Lizenz ist keine Bildlizenz dieser Dateien.
2. **Der Minecraft-Hinweis ist inzwischen übernommen.**
   [PR #48](https://github.com/SirCollinsXI/thetwokings/pull/48) wurde am
   7. Dezember 2026 mit dem oben genannten Commit in `main` integriert.
   Der geprüfte PR-Head war `75021597b4bcc37f445763289694c0dfa0ae22ce`.
   Reader und Comic-Katalog enthalten Entstehungsgeschichte und
   Nichtzugehörigkeitshinweis in DE/EN/ZH, ergänzt um den öffentlichen
   Verantwortlichen-/Kontaktweg und die offiziellen Minecraft-Regeln.
   Die Entstehungsgeschichte ist eine veröffentlichte Angabe des
   Projektinhabers; ihre Übernahme ist keine unabhängige Originalitätsprüfung.
   Der [Abnahmebericht](monster-saga-hinweis-abnahme.md) dokumentiert außerdem
   die vollständige visuelle Sichtung der 32 Bildseiten und des Covers.

## Inventar: Dateien und aktive Lernkarten unterscheiden

| Bereich | Separate Bilddateien | Aussage zum Nachweis |
| --- | ---: | --- |
| Aktive Mulberry-Karten | 596 | Individuelle Originalquelle, Urheber, Lizenz und gespeicherte Originalhashes vorhanden |
| Aktive KI-gestützte Wilson-Projektzeichnungen | 261 | Individuelle Projektangaben zu Entstehung und Ersteller vorhanden |
| Ursprüngliche Wilson-Projektillustrationen | 22 | Projektzuordnung im Code; weitergehende Entstehung nicht individuell dokumentiert |
| Weitere Wilson-Dateien | 119 | Ältere/inaktive Varianten oder weitere Dateien; nicht als aktive Karten gezählt |
| Artwork-Galerie | 44 | 22 KI-Motive; Voice-to-AI-Ideen von Sam, Feinschliff durch seinen Vater, keine fremden Bildvorlagen (Eigenangabe vom 07.12.2026) |
| Monster-Saga | 33 | 32 Seiten und Cover; Minecraft-Bezüge gesondert zu prüfen |
| Comic-Werkstatt | 80 | Einschließlich Cover und Mobilfassungen; allgemeine Projektangaben ersetzen keine Einzelzuordnung |
| Weitere Comicseiten | 16 | Dateibestand erfasst; individuelle Herkunft noch zu ergänzen |
| Zwei ursprüngliche Piratenjagd-PNGs | 2 | KI-Entstehung im Releasebericht dokumentiert |
| Weitere separate Bilder | 26 | Einzelbelege in diesem Schritt noch nicht vollständig bewertet |
| **Gesamt** | **1.199** | **Dateiinventar, keine Gesamtfreigabe** |

Die 22 Galerieobjekte ergeben 44 Dateien, keine 44 unabhängig erzeugten Motive.
Auch Cover, Mobilfassungen und ältere Varianten sind im Dateiinventar enthalten.
Eine Datei kann vorhanden sein, ohne aktuell von der Oberfläche geladen zu
werden. Das Register ist kein vollständiger Laufzeit-Verwendungsgraph.

Nicht enthalten sind im HTML/JavaScript eingebettete Bilder, Canvas- und
prozedurale Grafiken, fern geladene Bilder, Schriftdateien, Audio/Video sowie
Modelle und Texturen innerhalb binärer Spielpakete. Für die Dino-Insel nennt
[credits.html](../das-wehr/credits.html) TheTwoKings als Ersteller von Welt,
Figuren und Geräuschen. Eine Zerlegung der Spielpakete und eine vollständige
Modell-/Texturprüfung wurden nicht durchgeführt.

## Wilson: bestätigter aktiver Bestand

[wilson-vocabulary.js](../wilson-vocabulary.js) und
[wilson-image-candidates.js](../wilson-image-candidates.js) ergeben
**879 aktive Karten = 596 Mulberry + 261 KI-Projektzeichnungen + 22 Originale**.
Der weiterhin separate [PR #34](https://github.com/SirCollinsXI/thetwokings/pull/34)
ist darin nicht enthalten. Redaktionell freigegebene Motive und rechtlich
beurteilte Bilder sind unterschiedliche Kategorien.

### Mulberry

Für alle 596 aktiven Dateien sind Steve Lee, `CC-BY-SA-4.0`, die individuelle
Quelle auf Revision `fa94a93ca1b5357c0b6e0d9f8a81c426a1dfefdf`, SHA-256 und
Git-Blob-Hash hinterlegt. Die lokalen Dateien wurden erneut gegen diese
gespeicherten Hashes geprüft. **Die 596 Originaldateien wurden in dieser Runde
nicht erneut extern abgerufen.** Der frühere externe Vergleich ist in
[WILSON-IMAGE-STATUS.md](../WILSON-IMAGE-STATUS.md) dokumentiert.

Der originale [Lizenzhinweis](../wilson/mulberry/LICENSE.txt) ist vorhanden.
Eingabetrainer, Wortdetails und Galerie enthalten nach Codeprüfung Urheber,
Originalquelle, Lizenzlink und Änderungshinweis. Eine neue visuelle
Browserabnahme der Attribution wurde in diesem Nachweisschritt nicht vorgenommen.

### Projektzeichnungen

Bei allen 261 aktiven Kandidaten sind Projekt-Ersteller, lokaler Pfad und
`provenance` vorhanden. **145 haben kein eigenes `source`-Feld**; die übrigen
116 besitzen bereits einen Projektlink. Das neue Register ergänzt einen
einheitlichen, revisionsfesten Dateilink und bewahrt die vorhandenen Angaben.
Es verändert dafür weder das Trainer-Manifest noch die Offline-Datei.

Die 22 ursprünglichen Illustrationen erhalten keine nachträglich erfundene
KI-Entstehung. Ihr `imageCredit` ist im bisherigen Datenmodell `null`; der
Eingabetrainer bezeichnet sie als Projektillustrationen. Für diese Dateien
bleibt die genauere Entstehung offen. Eine allgemeine Weiterverwendungslizenz
für eigene Bilder wird durch diesen Patch nicht vergeben.

## Artwork-Galerie: Herkunft vom Projektinhaber bestätigt

[comic-artworks-data.js](../comic-artworks-data.js) enthält Titel, Beschreibungen,
Bildpfade und Größen, aber keine individuellen Herkunfts-/Lizenzfelder.
[PR #57](https://github.com/SirCollinsXI/thetwokings/pull/57) dokumentiert die
Integration der Galerie, nicht die Entstehung der Motive. Je Motiv sind im
Register die Großansicht und das Vorschaubild eindeutig verbunden.

**Ergänzung vom 7. Dezember 2026, 21:25 Uhr UTC (Eigenangabe des Projektinhabers):**
Alle nachstehenden 22 Galerie-Motive wurden mit KI erzeugt. Sam hat die Ideen
in einem Sprachchat erzählt (Voice-to-AI); sein Vater hat die Ergebnisse
anschließend redaktionell und gestalterisch verfeinert. Nach ausdrücklicher
Bestätigung wurden **keine fremden Bilder als Vorlagen** verwendet. Ein
konkreter KI-Anbieter beziehungsweise Modellname wurde für jedes Motiv nicht
belegt und wird deshalb nicht erfunden. Diese Herkunftsangabe gilt für die
22 Motivpaare (44 Dateien einschließlich Vorschaubildern), nicht für alle
sonstigen Website-Assets. Sie begründet **keine unabhängige Prüfung der
Bildoriginalität** und keine Garantie, dass generierte Motive keinen geschützten
Figuren, Marken oder Designs ähneln. Private Sprachchats müssen nicht
veröffentlicht werden. Die maschinenlesbaren Einträge werden erst nach einem
abgeglichenen Audit auf den jeweiligen aktualisierten Status umgestellt.

| Galerie-ID | Deutscher Titel |
| --- | --- |
| klaus-funktionsartwork | Klaus und seine Upgrades |
| klaus-drei-stufen | Vom Meeresschildkrötenpanzer zum Piratenpanzer |
| klaus-drei-panzer | Klaus von vorn und hinten |
| klaus-abenteuerzustaende | Drei Gesichter für ein Abenteuer |
| klaus-technikmodell | Ein Blick unter den Panzer |
| klaus-arduino-konzept | Klaus als Arduino-Figur |
| klaus-roboterstudie | Der kleine Inselroboter |
| piet-spaeher | Piet, der Späher |
| piet-im-abendlicht | Piet im Abendlicht |
| piet-fliegerbrille | Piet mit Fliegerbrille |
| piet-figurenblatt | So schaut Piet |
| sam-figurenblatt | Sam von allen Seiten |
| sam-piet-in-bewegung | Sam und Piet in Bewegung |
| sam-piet-piraten | Zwei Piraten vor der Kamera |
| sam-piet-an-deck | An Deck mit Sam und Piet |
| sam-piet-groessenstudie-stiefel | Wie groß ist Piet? |
| sam-piet-groessenstudie-barfuss | Ein kleinerer Piet |
| sam-piet-kleidung | Stiefel oder barfuß? |
| sam-piet-schiffscrew | Was macht eine Piratencrew? |
| sam-piet-ausguck | Zwei Fernrohre, ein Horizont |
| sam-piet-auf-entdeckung | Von der Karte in die Takelage |
| sam-piet-nahaufnahme | Bandanaknoten, Stiefel und Federn |

## Monster-Saga: Herkunftshinweis, Sichtprüfung und offene Punkte

Die [öffentliche Entstehungsbeschreibung](../monster-saga.html) erklärt das
Familienprojekt aus Sams gesprochenen KI-Gesprächen und dem Feinschliff durch
seinen Vater. Nach dieser Angabe war ein gezielt auf Minecraft ausgerichteter
Fancomic nicht beabsichtigt; erkennbare Ähnlichkeiten werden ausdrücklich
benannt. Das Register hält diese Erklärung als Projektinhaberangabe fest und
weist keine allgemeine Bildlizenz oder unabhängig bestätigte Urheberschaft zu.

**Alle 32 Seiten und das separate Cover wurden inzwischen visuell gesichtet.**
Der [Abnahmebericht](monster-saga-hinweis-abnahme.md) ordnet die konkreten
Figuren- und Namensbezüge den Seiten zu. Auf den 32 Bildseiten wurde kein
sichtbarer Minecraft-Nichtzugehörigkeitshinweis erkannt. Wiederkehrende
blockförmige Helden, der namentliche Titan-Steve und besonders die Seiten
20–27 zeigen deutliche Steve-Anlehnungen. Eine spätere Figurenüberarbeitung
müsste diesen Zusammenhang berücksichtigen. Das Cover enthält eine eigene
Copyrightangabe.

Die Sichtung ist keine vollständige OCR-/Metadatenuntersuchung oder
Originalitätsprüfung. Dass dabei keine weitere eindeutig zuordenbare
Franchise-Figur oder fremdes Markenlogo erkannt wurde, beweist nicht deren
Abwesenheit und ist keine Aussage über Rechtefreiheit.

Die [offiziellen Minecraft-Regeln](https://www.minecraft.net/en-us/usage-guidelines)
verlangen bei einschlägiger Nutzung einen sichtbaren Nichtzugehörigkeitshinweis
sowie Verantwortlichen und Kontakt. Für Publikationen gelten außerdem Vorgaben
zu Cover, Branding und ausreichendem Eigenanteil. Auch kostenlose Veröffentlichung
fällt unter die dortigen Regeln zur kommerziellen Nutzung. Der Hinweis allein
bestätigt daher nicht die Einhaltung aller Bedingungen.

Der mit PR #48 integrierte Hinweis steht oberhalb des Readers und auf der
Monster-Saga-Karte im Katalog. Er benennt TheTwoKings · Philipp Popp, verlinkt
die bereits öffentliche Kontaktadresse sowie das [Impressum](../impressum.html)
und ergänzt die offiziellen Minecraft-Regeln. DE/EN/ZH-Reader und Katalog
wurden auf dem geprüften PR-Head im Browser kontrolliert; der Kontaktlink war
erreichbar. Die [Reader-CI auf diesem Head](https://github.com/SirCollinsXI/thetwokings/actions/runs/47914181953/job/146959439737)
war erfolgreich. Nach erfolgreicher Cloudflare-Veröffentlichung von `fb754ff…`
wurden am 7. Dezember auch Hinweis und Kontakt auf dem
[Live-Reader](https://thetwokings.de/monster-saga?lang=de#entstehung) und im
[Live-Katalog](https://thetwokings.de/comics?lang=de) geprüft.
Der Text-/Kontaktpatch verändert keine Bilddateien. Covergestaltung,
Eigenanteil, konkrete Figuren und weitere Drittrechte bleiben offene Prüfpunkte.

### Rückseite 32: vom Projektinhaber als fiktiv bestätigtes ISBN-/Barcodefeld

`comic/monster-saga/32.webp` zeigt **ISBN 978-3-00-123456-7** und eine
entsprechende Barcodebeschriftung. Die gedruckte Prüfziffer 7 ist mathematisch
ungültig; für die zwölf vorangehenden Ziffern ergibt sich 8. **Der Projektinhaber hat am 7. Dezember 2026 ausdrücklich bestätigt, dass
die ISBN erfunden wurde und eine eigene Gestaltungsidee ist.** Es gibt damit
keinen Zuteilungsnachweis; die Nummer darf nicht durch Reparatur der Prüfziffer
als echte ISBN ausgegeben werden.

**Bildkorrektur offen:** Das fiktive ISBN-/Barcodefeld wird in einer separaten,
visuell kontrollierten Rückseitenvariante entfernt; übrige Motive und
Bildkomposition bleiben erhalten. Die Originaldatei bleibt für die
Nachvollziehbarkeit unverändert, bis die Ersatzvariante ausdrücklich
freigegeben wird. Auch das Bildlabel
„HERZ DER ABENTEUER ENTERTAINMENT“ ist nicht als tatsächlicher Verlagsnachweis
bestätigt. Dieser Nachweis-Patch dokumentiert die offene Stelle und verändert
weder die Nummer noch das Bild.

## Lizenzgrundlagen: Bedeutung und Grenzen

- [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de) erlaubt
  auch kommerzielle Nutzung unter Bedingungen. Dazu gehören die mitgelieferten
  Urheber-/Rechteangaben, Quelle und Lizenzlink sowie Änderungshinweise.
  Veröffentlichte Bearbeitungen unterliegen ShareAlike. Zusätzliche rechtliche
  oder technische Einschränkungen sind nicht erlaubt. Die Bildlizenz ist keine
  Garantie sämtlicher sonstiger Rechte. Maßgeblich ist der
  [Lizenztext](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en).
- Die [OpenAI-Europa-Bedingungen](https://openai.com/policies/eu-terms-of-use/)
  vom 16. Januar 2026 ordnen dem Nutzer im Verhältnis zu OpenAI die etwaigen
  Rechte am Output zu, soweit rechtlich möglich. Eingaben müssen mit den
  nötigen Rechten versehen sein; ähnliche Outputs sind möglich. Daraus folgt
  keine automatische Freigabe fremder Figuren, Logos oder hochgeladener Vorlagen.

Diese Primärquellen wurden am 7. Dezember 2026 gelesen. Ihre Einordnung macht
eine konkrete Bilddatei weder automatisch frei noch automatisch unzulässig.

## Register erzeugen und prüfen

```sh
node scripts/audit-image-provenance.cjs --write
node scripts/audit-image-provenance.cjs --check
node scripts/test-wilson-vocabulary.cjs
```

Der Audit-Lauf arbeitet lokal und benötigt keine neuen Pakete. Er prüft das
Inventar und die Dateiprüfsummen sowie die Beziehungen zu den ausgewerteten
Projektmanifesten. Neue, geänderte oder entfernte **getrackte** Bilder machen
den gespeicherten Bericht veraltet. Ein erfolgreicher Lauf ist ein technischer
Nachweis; er bedeutet nicht, dass die offenen Herkunftsfragen rechtlich geklärt
sind. Ungetrackte Dateien werden nicht als Teil des Repositorybestands erfasst.

Der feste Ausgangscommit muss lokal vorhanden sein, damit die revisionsfesten
Dateilinks gegen dessen Bildbytes geprüft werden können. Bei einem späteren
flachen Checkout (etwa `git clone --depth=1` oder dem Standard von
`actions/checkout`) meldet das Skript einen fehlenden Ausgangscommit ausdrücklich.
Er lässt sich gezielt nachladen; das Audit selbst führt keinen Netzwerkabruf aus:

```sh
git fetch --no-tags --depth=1 origin fb754ff81383030e585f9f59e308bfddd82f613c
node scripts/audit-image-provenance.cjs --check
```

Bei einer späteren Ergänzung zuerst Quelle/Entstehung belegen, dann den
zugehörigen Datensatz pflegen und das Register neu erzeugen. Einen offenen
Status nicht allein aufgrund eines erfolgreichen Prüfskripts auf „geklärt“
setzen.

## In dieser Runde ausgeführte technische Prüfungen

- Register erzeugt und anschließend exakt regeneriert: 1.199 Bilder,
  879 aktive Wilson-Karten; erfolgreich.
- Nach Übernahme von PR #48 auf den neuen Ausgangsstand aktualisiert und
  erneut erzeugt/geprüft; der neue Abnahmebericht gehört zu den gehashten
  Quellen. Die 22 Galerie-Motivpaare behalten ihren offenen Herkunftsstatus.
- Drei vorübergehende Gegenproben: geänderte Bildbytes, ein neu getracktes Bild
  und ein aus dem Index entferntes Bild wurden jeweils erkannt und abgewiesen.
  Anschließend Originalbytes und Index wiederhergestellt; positiver Audit-Lauf
  erneut erfolgreich.
- Bestehender Wortschatztest erfolgreich: 879 aktive Karten und Erhalt aller
  222 historischen IDs/Bildhashes.
- Bestehende Website-Prüfung für Skripte, JSON und lokale Verknüpfungen
  erfolgreich.

Diese Ergebnisse betreffen technische Integrität und dokumentierte Angaben.
Sie sind keine visuelle Vollprüfung der Website oder rechtliche Gesamtabnahme.
