# Gezeitenbruch · Paket zum Leuchtturm

## 27.12.2026 · Ausfahrt in Thann und Touchbedienung

Die Reisefahrt mit `VFR?lang=de&enter=scenic` startet in der Einstellung „Verfolgung“ seitlich an Petes Werkstatt. Die Kamera schwenkt in der ersten Linkskurve hinter Werner. Wer Cockpit oder Helm gespeichert hat, sieht diese Ansicht gleich beim Start. Das Augensymbol wechselt zwischen vier Ansichten. Über Pause → Kamera lassen sich Cockpit und Helm direkt auswählen. Die Blickrichtung folgt der nächsten Kurve. Der Spiegel reagiert auf kurzes Tippen und auf Halten.

Mit dem linken Daumen ins Bild greifen und seitlich ziehen. Rechts nach oben ziehen gibt Gas, nach unten bremst. Bei linkshändiger Belegung sind die Seiten vertauscht. Die Achsen erscheinen erst bei Berührung. Für feste Regler im Streckenmenü die entsprechende Option auswählen. Am Berg springt oder repariert die Aktionstaste. Beim Skifahren steuert die senkrechte Geste Hocke und Bremse.

### Godot und Fahrwerk

Mit `VFR?lang=de&enter=scenic&godot=1` oder dem Schalter „Godot 3D“ im Kameramenü wird die optionale 3D-Fahrbahn geladen. Der Download umfasst rund 10 MB. Ohne Auswahl bleibt die mobile Darstellung aktiv. Die Entscheidung gilt im aktuellen Tab. Die 3D-Szene übernimmt nach dem Schwenk die Straßenoberfläche, Böschungen und Brüstungen. Tunnel, Rückblick, Testgerade, Figuren, Verkehr und Instrumente bleiben im Pixelrenderer. Bei fehlendem WebGL 2, Fehler beim Laden oder Kontextverlust läuft die Pixelfahrt weiter.

Die 120-Hz-Simulation der Reisefahrt berechnet den Federweg beider Räder, Lastwechsel und den zeitversetzten Kontakt mit dem Kopfsteinpflaster. Godot übernimmt den Straßenverlauf und federt die Kamera mit einer eigenen gedämpften Aufhängung. Der Ranglistenserver verwendet weiter die bisherige Simulation für Zeitfahrten. Die Parameter sind fürs Spiel abgestimmt, keine Messwerte einer realen VFR.

Für den Export in `godot/gezeitenbruch-vfr` mit Godot 4.8 und den offiziellen Web-Vorlagen `sh build.sh` ausführen. Die komprimierte WebAssembly-Datei ist für den statischen Host bestimmt. Der Browser entpackt sie lokal. Die Lizenztexte liegen unter `motor3d/LICENSE.txt`.

### Prüfungen

* `node post-test.cjs chromium` und `node post-test.cjs webkit` messen in der Pixelansicht bei 93, 120 und 180 km/h, wann sechs rechte Reflektoren ein festes Bildfeld passieren. Die fünf Abstände ergeben 250 m. Für den Vergleich mit dem Tacho gilt 900 geteilt durch die verstrichene Spielzeit in Sekunden. Auf der Testgeraden gibt es eine weitere Messung bei 120 km/h.
* In der Reisefahrt zählt eine Kurve nur bei passender Schräglage über den Kurvenverlauf. Die Tests fahren die Strecke mit Lenkung und zum Vergleich die ersten drei Kurven ohne Lenkung.
* Für die Abfahrt mit 16 Toren zwei Läufe mit durchgehender Hocke vergleichen. Geradeaus werden acht Tore verpasst, entsprechend 16 Strafsekunden. Bei 16 Treffern bleibt die Fahrzeit unverändert. Nach dem Neustart müssen alle Tormarkierungen und die Serie zurückgesetzt sein.
* Bei Pete, am Ziel der Abfahrt und in Fermo die Figuren prüfen. Der Alpenbote überreicht ein Paket. Vor dem Wohnmobil trägt Elke es bereits. Die Live-Prüfung vergleicht auch die drei WebP-Dateien.
* `node test.cjs` prüft auch Federn, Lastwechsel, Neustart und V2/V3-Zwischenzeiten.
* `node godot-test.cjs chromium` und `node godot-test.cjs webkit` benötigen WebGL 2. Sie starten die mitgelieferte Engine ohne Kontakt zu Produktionsdiensten und prüfen auch den Ausfall der 3D-Ansicht.
* Die regulären Browserläufe prüfen Touch, Kurvenblick, Schweißszene, Übergabe am Brenner und 16 Skitore. Im Spiel verwendet der Brenner den früheren Film mit der Paketübergabe als zusätzlicher Nahaufnahme. Die Galerie zeigt die Originalfassung.
* Auf echten iPhones und iPads in Safari noch prüfen, ob schnelles Tippen in beiden Ausrichtungen ohne Zoom bleibt. Erst im Stand lenken, dann Gas geben, den Gasdaumen abheben und weiterlenken. Bei gleicher Kamerawahl die Bildrate mit und ohne Godot vergleichen. Am Ende auf eine einzelne Übergabe der Halterung und die Übergabe des Pakets für Fermo achten.

## 27.12.2026 · Die neue Reisefahrt und die Laufbänder

Die sechs oberen Bänder in Franken bewegen die Figur bei geschlossenem Wehr auch ohne Eingabe nach rechts. Gegen die Laufrichtung kann sie zurücklaufen. Kaffee verlangsamt Pfeile und Transport gemeinsam. Vier neue Landungen füllen im Storymodus die Kanne wieder auf. Die Schlauersbacher Kunstmühle bleibt an der Floßpassage sichtbar. Beim Öffnen des Wehrs halten die Bänder an.

Nach der Reparatur bleibt die VFR bei Pete im Leerlauf. Vor dem Schlüsseldreh lässt sich der Motor mit „Gas geben“ ausprobieren. Erst die Zündung für die Fahrt schaltet das Kapitel frei. „Gas geben“ antippen oder halten, am PC W, ↑ oder Leertaste drücken. Loslassen lässt den Motor abtouren. Kurze Gasstöße, kalter und warmer Leerlauf sowie der Begrenzer sind an der Drehzahl sichtbar. „Losfahren“ startet die Reisefahrt.

| Abschnitt | Im Spiel prüfen |
| --- | --- |
| Thann | Ausfahrt, Ortsverkehr und Kopfsteinpflaster |
| Altmühltal | Traktor, langsamere Autos und schmale Brücke |
| Fränkische Schweiz | Drei Wechselkurven, Felsen und Motorradgruppe |
| Landstraße | Gerade für den sechsten Gang |
| Autobahn | Ausscheren und Überholen |
| Alpenvorland | Steigung und nachlassende Haftung bei Regen |
| Tunnel | Gegenverkehr, Wechsel zwischen Licht und Schatten, Reflexionen |
| Brenner | Drei enge Kurven mit Bremshinweisen |

Das Augensymbol, C oder X am Gamepad wechseln zwischen Verfolgung, naher Verfolgung, Cockpit mit zwei Rundinstrumenten und Helm. Der Schwenk beim Verlassen der Werkstatt gehört zur Verfolgung. Für den Rückblick die Spiegeltaste, B oder die B-Taste am Gamepad halten. Kurzes Antippen des Spiegels schaltet den Rückblick dauerhaft ein oder aus. Nach einem sauberen Überholvorgang erscheint kurz der Rückspiegel.

### Gespeicherte Zeiten und Geister

Die Reise verwendet ihren eigenen ungewerteten Kurs. Die Passfahrt schreibt weiter in die aktuelle V3-Wertung. Das V2-Archiv und die ältere V1-Wertung bleiben erreichbar. Die Referenzfahrt mit durchgehendem Gas erfordert auf V3 genau 11.856 Schritte, im V2-Archiv 17.061. Der Test vergleicht auch die sechs Zwischenzeiten je Version. Die Angaben zum Stand vom 26.12. weiter unten beschreiben die frühere Version.

### Klangquellen

Die zusätzlichen Klänge wurden in ElevenCreative mit ElevenLabs Sound Effects erzeugt. Die Tabelle nennt die ausgewählten Varianten. Sie bilden den V4 künstlerisch nach. Die vorhandenen vier drehzahlsynchronen Schleifen bleiben als Grundklang und als Rückfall bei fehlender Zusatzdatei erhalten.

| Datei | Klang | ElevenLabs-ID |
| --- | --- | --- |
| `Franken.html` | Kaltstart bis zur ersten Zündung | `aXlJj5iPtwrW6yNDaXtz` |
| `vfr-last.mp3` | Leerlauf | `inD2P4xh9yzHcGth66HX` |
| `vfr-last.mp3` | Teillast | `JuPDSoIe7zfL1tC4aPbw` |
| `vfr-last.mp3` | Volllast | `aysxwO0XzqH8HbMgQEXr` |
| `vfr-last.mp3` | Gefiltertes Zahnradgeräusch | `GQyT4XE36LKlzihdKXKp` |
| `vfr-last.mp3` | Schubbetrieb | `oIUeEF4l0QxWOCskpjcd` |
| `vfr-last.mp3` | Fahrtwind | `wsvEdyoKb5OecGEGVuaN` |
| `vfr-last.mp3` | Vorbeifahrt mit Dopplereffekt | `WL3JXTEqG66kDjSTMYyz` |
| `vfr-last.mp3` | Schleifen bei großer Schräglage | `QMEaF88zvUceVFXhh844` |
| `brenner-cool.mp3` | Geschnittene und versetzte Metallgeräusche beim Abkühlen im Brenner-Film | `anTUk0JD96AWZXHTVUWt` |

Das Spiel lädt die 181 kB große Zusatzdatei nur bei aktiviertem Motorgeräusch. Die Schleifen sind gefiltert, in der Lautstärke angeglichen und an den Schnittpunkten überblendet. Die Vorbeifahrt startet abhängig von Abstand, Relativgeschwindigkeit und Fahrspur. Verzögerte Kopien des Motor- und Verkehrssignals folgen der Tunnelposition.

### Automatische Prüfungen

* `node vfr-stages-test.cjs` fährt alle acht Abschnitte, prüft die Begegnungen und vergleicht die Zwischenzeiten des gewerteten Kurses.
* `node camera-test.cjs chromium` prüft die Perspektiven, beide Zeiger, Überholspiegel, Eingaben und Ausrichtung.
* `node vfr-sound-test.cjs webkit` rendert echte MP3-Daten mit Web Audio. Geprüft werden auch Pause, Schaltvorgang, genau eine Vorbeifahrt pro Fahrzeug und Ausfall der Zusatzdatei.
* `franken.cjs`, `cinema.cjs` und `reise-test.cjs` prüfen Transport und Pfeile, Zündung mit und ohne Film, Loslassen, Pause und den Übergang nach Italien.

Für den Gerätetest in Safari nach dem Kaltstart kurz Gas geben und den Finger außerhalb der Taste lösen. Dann während der Fahrt in die Helmansicht wechseln, beim Überholen zurückblicken und nach einem App-Wechsel den Ton prüfen.

## Hafen · Fähren, Touch und Neustart · 27.12.2026

* Bei Flut kam „↑ Brief holen“ bis zu vier Pixel vor der Sammelzone. Beim sofortigen senkrechten Sprung aus der Fährmitte verfehlte Fiete beide Briefe in allen 48 Ausgangsversuchen. Jetzt erscheint der Hinweis mit einem Pixel Reserve innerhalb der Sammelzone. Die Simulation, die Wertung und die gespeicherten Geister bleiben unverändert.
* `node test.cjs` prüft auf beiden Fähren die Startpositionen Heck, Mitte und Bug in je 24 Wellenphasen. Die Figur folgt dem Richtungshinweis zur Mitte sofort oder nach 200 ms. Auf das Sprungsignal reagiert sie nach 0, 300 oder 600 ms. In allen 864 Fällen muss Fiete den Brief auf dem Weg einsammeln, ohne Sturz auf der Fähre bleiben oder landen und vom Bug zum vorgesehenen Kai gelangen. Bei günstiger Welle bekommt er den Brief bereits ohne Sprung.
* Wird die Berührung vor dem ersten Physikschritt abgebrochen, bleibt die Uhr stehen. Ein beendeter kurzer Tipp zählt auch bei anschließendem Verlust des Zeigerkontakts. Die Tests kombinieren mehrere Finger und Tastatur. Mit neuem Profil bleiben Pause und Direktlink im Storymodus, bis das erste Paket zugestellt ist.
* `browser.cjs` prüft pro Browser zehn Neustarts je Hafenroute bei 390 × 844 mit abgebrochenem Kontakt, kurzem Tipp und einem beim Neustart gehaltenen Finger. Die Ausgabe „Restart PASS“ misst Median, 95. Perzentil und Maximum der synchronen Neustartfunktion mit der Browseruhr. Eingabeverzögerung und Bildausgabe am Gerät sind separat zu messen.

## Pete’s Motorrad Werkstatt und VFR-Zeitfahren

* In der Story gibt es in zwölf Abschnitten freiwillige Aufgaben. Am höchsten Punkt vom Aufzug springen, ein Boot in Fahrtrichtung verlassen, zwei Pfähle in Folge oder zwei hohe Balken treffen. Nach zwei Stürzen im selben Abschnitt zeigt ein Pfeil den nächsten trockenen Tritt oder der Funkknopf leuchtet. Die Hilfe endet am Kontrollpunkt. Der Speedrun bleibt ohne diese Einblendungen.
* Hinter der vierten Mühle führt die Fantasieroute nach Thann. Die [Peterskirche](https://www.fraenkisches-seenland.de/sehenswertes/peterskirche-5958/) und die [Altmühlbrücke an der AN 55](https://www.altmuehlfranken-online.de/altmuehlbruecke-thann-wird-erneuert) geben dem Ort seine Silhouette. Die Fassade ist frei gestaltet.
* Der Schnitt zeigt die hintere Bank des V4 aufrecht. Kurbelwelle, zwei Zwischenräder, zwei Nockenwellen. Die [RC36-Teileliste](https://www.bike-parts-honda.ie/honda-motorcycle/750-MOTO/VFR/1997/VFR750FV/Engine/CAMSHAFT/13MT4L41/E__0300/1/10286) führt komplette Baugruppen. Der Tausch eines einzelnen Rades und die Markierung sind fürs Spiel vereinfacht. Das Ersatzrad ist aus dem Film „Zwei Räder“ bei 9,2 Sekunden freigestellt. Der Ausbau verändert keine Zeit.
* Die erste Zündung schaltet im Hauptmenü unter Bestenlisten die VFR-Weltrangliste frei. Die Wahl der Darstellungsvariante, die Memory Card und die Nordsee-Rangliste bleiben unabhängig. Die eigene VFR-Aufzeichnung liegt in `gb.vfr.run.v1`, das optionale Profil in `gb.vfr.profile.v1`. Das Spiel erstellt aus alten Zeiten keinen künstlichen Geist.
* Bis zu 21.600 Schritte bei 120 Hz. Veröffentlichung nur nach Einwilligung. Der Server simuliert jede Fahrt aus den Eingaben für Lenkung und Pedale. Angezeigt werden die ersten 20 Plätze, der eigene Platz und der nächstschnellere Gegner. Die fünf besten und der nächste schnellere Geist lassen sich herausfordern. Gleiche Zeiten teilen einen Platz. Für jede Browserkennung bleibt genau die beste freigegebene Fahrt 90 Tage sichtbar. Über „VFR-Eintrag löschen“ lässt sich der Eintrag vorab entfernen.
* `vfr-ranking-test.cjs` prüft die isolierte Datenbank einschließlich ungültiger Läufe, Gleichstand, Sichtbarkeit und Löschung. `vfr-browser.cjs` prüft Veröffentlichung, Duell und Abbruch ohne öffentliche Schreibzugriffe. `mill-flow.cjs` prüft Aufgaben, Hilfen und die unveränderte Referenz. Auf dem iPhone den Wechsel zwischen Hoch- und Querformat, zwei gleitende Daumen, den Ton nach Tabwechsel und die Werkstatt bis zum ersten Gasstoß prüfen.

## Werners Postrunde und die VFR

* Das Hauptmenü und der direkte Franken-Einstieg fragen pro Tab nach der Darstellung. Die Wahl bleibt in `sessionStorage` unter `gb.pipe.v1`. Es ist eine Selbstauskunft. Bei Abbruch gelten Seifenblasen. Beide Fassungen haben dieselben Ziele, Fahrzeiten und Auszeichnungen. Auch das Brenner-Video in Galerie und Story folgt der Wahl.
* Zwei Briefkästen je Mühle ergeben acht Zustellungen. Am Kasten vorbeilaufen reicht. Die Posttasche zeigt die verbleibenden Briefe an. Der Luftzug trägt je nach Wahl Seifenblasen oder Rauch zu den Häusern. Die Briefkastenklappe löst bei Bedarf die Reaktion aus, etwa wenn Werner gerade Kaffee trinkt. Die Trophäe wird bei Ankunft an der Werkstatt freigeschaltet. Die Memory Card kennt die optionalen Werte `book.mail` (0–255) und `mailAward` (0 oder 1). Eine einmal erworbene Trophäe bleibt beim Speichern durch eine ältere Version erhalten.
* Ein Daumen lenkt, der andere steuert Gas, Rollen und Bremsen. Auf beiden Seiten kann der Finger zwischen den Feldern gleiten. Die Anordnung folgt der Seitenwahl unter Pause. Die Kulissen nutzen die Projektion der Straße. Im Tunnel werden die Landschaften beider Seiten verdeckt und vor der Ausfahrt überblendet.
* Der Mischer verwendet in beiden Spielen `gb.mix.v1`. Die Musik tritt auf der VFR zurück. Beim Öffnen des Mischers stehen Fahrt, Spielzeit und Motor. Sechs Schleifen, Lastwechsel, Schaltung, Zahnradpfeifen und Tunnelreflexionen folgen dem Fahrzustand. Die Anzeige reicht im Spiel bis 11.500 U/min. Die hohen Drehzahlen verwenden zwei synthetische ElevenCreative-Effekte (`COXhkw10yEJsRsMpA3xp`, `VBJC7StIrvkmGLcct1fV`). Es wurden keine fremden Videoaufnahmen gesampelt.
* `mail.cjs`, `rides.cjs` und `mixer.cjs` laufen über `browser.cjs` mit Chromium und WebKit. Am iPhone ergänzend mit zwei Daumen im Hoch- und Querformat fahren, im Tunnel vom Gas gehen und beim Drehen die Lautstärke prüfen. Probelauf mit stummgeschalteter Musik und separat deaktivierten Effekten wiederholen.

## Filmreise und Galerie

* Der erste Story-Start über das Hauptmenü spielt das Nordsee-Intro ab. Nach der Zustellung startet „Weiter nach Franken“ die gemeinsame Einstellung von der Übergabe des Zahnrads bis zur Mühle. Die Kapitel 2 und 3 stecken in einer 24 Sekunden langen Datei. Beim Schnitt nach zwölf Sekunden gibt es weder Seitenwechsel noch Decoderwechsel.
* Den Funkspruch gibt es beim ersten Übergang zur Pflugsmühle. Die Werkstatt öffnet nach dem Film das spielbare Einsetzen des Zahnrads. Der Schlüssel startet Kapitel 6. Erst nach allen sechs Kurven folgt am Brenner die Übergabe. Die Zeitnahme der Fahrt beginnt mit Gas und endet vor dem Film. Überspringen der Fahrt zählt nicht als Ankunft.
* Unter „Filme“ oder über `?menu=films` stehen die freigeschalteten Kapitel einzeln bereit. Die Schaltfläche „Zahnrad → Wasserrad“ zeigt beide Übergaben einschließlich der Drehung. HD ist optional. Der Film startet inline mit Untertiteln in DE, EN oder ZH. Tippen ins Bild pausiert. Die Taste „Überspringen“, Escape, Leertaste oder Enter setzt die Reise fort. Bei blockiertem Autoplay ist „Abspielen“ verfügbar.
* Kein Filmabruf beim Aufbau des Menüs oder beim Start eines Zeitfahrens. Während der Wiedergabe pausiert die Simulation. Nach Ende oder Abbruch wird die Quelle vom einzigen Videoplayer entfernt. Nach einem Ladefehler oder 5,2 Sekunden Wartezeit zeigt das Spiel den Auftrag mit einem eingebetteten Standbild. Ein Fehler gilt nicht als gesichtet.
* `gb.films.v1` enthält zwei Bitmasken. Freigaben leiten sich auch aus alten Spielständen ab. Ansehen oder bewusstes Überspringen merkt sich das Spiel zusätzlich, damit Wiederholungen direkt starten. Nur die freiwillige Online-Sicherung überträgt diese beiden Zahlen. Alte Clients behalten vorhandene Filmschritte bei Schreibvorgängen. Die Rennaufzeichnungen und Ranglisten sind separat.
* Alle Dateien sind H.264/AAC mit vorangestellten MP4-Metadaten. Die beiden neuen Realfilmszenen stammen von Seedance 2 Fast über ElevenCreative (Quelle jeweils 1280 × 720). Der 4-Sekunden-Übergang wurde bei 1920 × 1080 und 24 fps gerendert. Die optionale HD-Datei zeigt diesen Schnitt in nativer Auflösung und skaliert das Realfilmmaterial hoch. Kapitel 4–7 verwenden eigens animierte Spielgrafik mit einer separaten Geräuschspur. Der Dialog ist untertitelt.
* `node cinema.cjs chromium` und `node cinema.cjs webkit` prüfen beide Dokumente mit simulierter Medienzeit und prüfen die MP4-Struktur. Zusätzlich am Gerät mit echter Wiedergabe prüfen. Bei ausgeschaltetem Ton starten, beim Schnitt drehen, kurz in den Hintergrund wechseln, Wiedergabe fortsetzen, mit einem zweiten Gerät die Card öffnen und die Galerie vergleichen.

## Kampagne · Hauptmenü und Memory Card

Der Link von der TTK-Entwicklungsseite öffnet das Hauptmenü. Die Parameter `route`, `ghost`, `training` und `play` behalten ihren Direkteinstieg. Im Hafen führt Fietes Logbuch über Auftrag zum Hauptmenü. Nach der Zustellung klappt „Weiter nach Franken“ in Story, Ebbe, Flut und Wechsel. Es lädt direkt die spielbare Szene oder den gespeicherten Abschnitt. In Franken erreicht man das Hauptmenü über die Kapitelübersicht. „Spiel beenden“ führt zu `/entwicklung/`.

* Die Nordsee startet mit Wechsel. Erst nach der Zustellung sind die drei Zeitfahren, die Weltrangliste und Franken im Menü verfügbar. Bestehende Profile behalten den Zugang. Werners Mühlenrunde öffnet die Werkstatt und den lokalen Speedrun. Die erste Zündung öffnet die VFR-Fahrt.
* Acht Trophäen würdigen die Zustellung, die drei Briefe, eine trockene Überfahrt, die Mühlenrunde, drei Postkarten, die Zündung, sechs saubere Kurven und Werners vollständige Postrunde. Zwei, vier und sieben Trophäen ergeben Bronze, Silber und Gold. Bestehende Rekorde werden übernommen, sobald die vorhandenen Daten eine Leistung belegen.
* Die Speicherpunkte im Hafen gelten nur für die Story. Die private Memory Card sichert nach einmaliger Aktivierung automatisch Fortschritt, Sammelobjekte, Spielstatistik und lokale Franken-Bestzeiten. Anonyme Karten laufen 90 Tage nach der letzten Sicherung ab. Der private Schlüssel verbleibt im Browser. Die optionale JSON-Datei enthält diesen Zugang und muss vertraulich bleiben. „Memory Card laden“ stellt die Verbindung auf einem anderen Gerät her. Die öffentliche Rangliste, Alias und Geister sind getrennt. Es werden keine Eingabespuren in die Karte übernommen.
* Der Speicherstatus unterscheidet lokal, ausstehend und vom Dienst bestätigt. Veraltete Schreibvorgänge ändern den Online-Stand nicht. „Online-Kopie löschen“ erhält den lokalen Fortschritt. Die Funktion verwendet die vorhandene D1-Bindung `PUBLIC_TRACES_DB` mit eigener Tabelle und trennt Vorschauen und Produktion. Kein Import in die öffentliche Rangliste.
* `node campaign.cjs chromium` und `node campaign.cjs webkit` prüfen das Menü, Hoch- und Querformat, Sprachwahl, Freischaltungen, direkte Übergänge, Wiederaufnahme und die private Liste. `node save-test.cjs` prüft mit Node 22.14+ die Speicherfunktion, getrennte Karten, Konflikte, Größenlimit, Löschung und Ablauf in einer temporären Datenbank. Beide HTML-Dateien sind einzeln spielbar. Die eingebettete Memory-Card-Logik muss auf beiden Seiten übereinstimmen.

## Vom Leuchtturm bis zum Brenner · 26.12.2026

Nach der Story-Zustellung führt „Franken →“ zu `Franken.html`. Fietes Logbuch enthält den Link ebenfalls nach dem Freischalten. Die drei kurzen Reiseproben bleiben separat. Alte Profile behalten auch den Wechsel-Geist und beide Ranglistenklassen. Neue Profile erhalten über einen Geist-Link vor der ersten Zustellung keinen Zugang zum Training.

* Werners Mühlenrunde umfasst 36 zusammenhängende Abschnitte mit 13.824 virtuellen Pixeln, drei optionalen Postkarten und vier Sektoren. Die Landschaft verdichtet reale Orte zu einer Fantasieroute. Der letzte Abschnitt führt von Alberndorf nach Thann. Die beiden Spielfigurgrößen werden mit 144 bzw. 192 Pixeln gezeichnet.
* Laufen mit ←/→ oder A/D, Springen mit Leertaste, W oder ↑. Ein Kaffee (C) je Mühle verlangsamt die Mechanik für vier Sekunden. Im Querformat liegt links oben ◀ und darunter ▶. Unter Pause lassen sich die Tastenseiten tauschen. P pausiert, R wiederholt in der Story den Abschnitt und im Speedrun die ganze Strecke.
* Fiete nimmt das Zahnrad am Leuchtturm persönlich entgegen und bringt es nach Franken. Ab der Pflugsmühle funkt Werner mit E oder der Funktaste zum Wehr. Senken legt in sechs Abschnitten Pfähle frei. Füllen hebt drei Kisten und bringt zwei Flöße in Fahrt. Auf einer Kiste kann Werner beim Anstauen mit nach oben fahren.
* Die Story speichert den Weg unter `WernerMuehlen02.*`. Die erste Zustellung schaltet den lokalen Speedrun frei. Die vier Sektoren enden am Briefkasten. Der neue Wehrkurs hat eigene Bestzeiten (`pbGate`, `recordGate`). Die frühere Bestzeit bleibt separat sichtbar. Die Hafen-Simulation, die Online-Rangliste und das Replay-Format bleiben unverändert.
* In der Werkstatt die Halteplatte lösen, das alte Lochrad ausbauen, die Markierung des Ersatzrads zum Pfeil drehen, einsetzen und den Zündschlüssel drehen. Nach der ersten Zündung sind Fahrt und Werkstatt separat wiederholbar. Werner bringt die geschweißte Halterung für den defekten Lift zum Alpenpostboten. Am Brenner gönnt er sich Kaffee und Pfeife.
* Auf der Ausfahrt Gas mit ↑ oder Leertaste, Bremse mit ↓ oder S, Lenken mit ←/→. Beim Pfeil auf die angezeigte Geschwindigkeit achten. Wer eine Kurve verpasst, kommt mit Gas und richtigem Lenkeinschlag wieder in Fahrt. Die Zeit läuft ab dem ersten Gasgeben. Sechs Zwischenzeiten und die Zielzeit werden für vollständige Fahrten lokal unter `vfr01` gewertet. Über Pause lässt sich der Pass ohne Wertung erreichen.
* Web Audio überblendet synthetische ElevenLabs-Motoreffekte je nach Drehzahl und Last und ergänzt Zahnradpfeifen und Tunnelecho. Die Samples sind eingebettet. Für den Klang ist keine Netzwerkverbindung erforderlich.
* Als technische Referenz dienen Hondas [RC36-Daten](https://global.honda/jp/news/1990/2900220v.html) und [VFR-Geschichte](https://www.honda.co.jp/factbook/motor/VFR1200F/201003/P01.pdf). Die gezeichneten Höfe orientieren sich an der [Steinbacher Mühle](https://steinbacher-muehle.de/), der [Gotzenmühle](https://www.flz.de/beerenweinfest-in-gotzenmuehle-ist-zurueck-so-ungewohnt-lief-die-neuauflage-2026/cnt-id-ps-aa3ead97-a41d-4f5e-9fbc-f972eef47bad), der [Pflugsmühle](https://www.komoot.com/de-de/highlight/339340) und [Alberndorf](https://www.gemeinsam-sachsen.de/wp-content/uploads/2020/02/SachsenMagazin_02_2020.pdf). Die Spielseite lädt keine externen Bilder.

`node franken.cjs chromium` und `node franken.cjs webkit` spielen dieselbe Referenz in beiden Modi durch. Erwartet werden 15.141 Physikschritte, sieben Funkkommandos, null Stürze, drei Karten, vier Zwischenzeiten und ein gespeicherter Rekord. Die VFR-Referenzfahrten vergleichen Dauer-Vollgas, Ausrollen und spätes Bremsen. Der Test prüft auch Stillstand, fehlendes Einlenken und Abkürzen über Pause. Anschließend prüft `wehr.cjs` die Wiedereinstiege, alle elf Hindernisse mit beiden Wasserständen und den Kaffee. Die Browser-Suite ruft diese Tests nach dem Hafen auf. Die Live-Prüfung vergleicht beide ausgelieferten HTML-Seiten.

## Die letzte Post · Story und Speedrun · 26.12.2026

Ein neues Profil beginnt mit dem Auftrag. Der erste Zieleinlauf mit Paket schaltet **Speedrun** für den Hafen frei. Die Geschichte beginnt mit Wechsel. Erst nach der Zustellung sind im Speedrun Ebbe, Flut und Wechsel wählbar. Gesammelte Briefe sind optional. Ohne Haken gibt es keine Uhr, Zwischenzeiten, Zeitklicks, Rennstatistik oder Ranglistenübertragung. Das Leuchtfeuer und die Reaktion des Wärters gehören zur Geschichte.

* Der Haken im Ziel oder in Fietes Logbuch gilt ab dem nächsten Start. Bestehende Rennprofile behalten den Speedrun. Die Hafenrouten und die Auswahl bleiben lokal in `gb.harbor.1.routes` und `gb.harbor.1.speedrun`. Beim ersten Besuch mit einem direkten Duell- oder Trainingslink öffnet sich die gewünschte Herausforderung. Allein der Aufruf schaltet keinen Fortschritt frei.
* Das Logbuch wechselt die Sprache zwischen Deutsch, Englisch und vereinfachtem Chinesisch. `?lang=de`, `?lang=en` und `?lang=zh` gelten beim Öffnen, manuelle Auswahl in `gb.language.v1`. Ranglistennamen, Eingabespuren und die Simulation bleiben sprachunabhängig.
* „Intro ansehen“ wiederholt den 12-Sekunden-Film `Die-letzte-Post.mp4` (960 × 540, H.264, AAC, rund 1,2 MB). Der deutsche, englische oder chinesische Text folgt der Filmzeit. Die Überspringen-Taste gibt die Videodatei wieder frei. Die Lautstärke richtet sich nach Master und Effekten, soweit das Gerät sie zulässt. Bildquelle ist ein eigens erstellter Seedance 2 Fast Clip über ElevenCreative, 1280 × 720, mit nachbearbeitetem Leuchtturm. Ton aus Hafeneffekten, Wind und Papier. Die Spielszene startet auch ohne Film.
* „Drei Biome ausprobieren“ öffnet `Reisepost.html`. Drei unabhängige, stumme Probestrecken mit Sicherungsfahne zeigen Mühlrad, Seilbahn mit Aufwind und ein federndes Blatt. Sie teilen nur die Sprache mit dem Hafen. Zeiten, Wettkampf und dauerhafte Kampagnenfortschritte sind hier noch nicht vorgesehen.
* Die Gischt beginnt jetzt an der belasteten Kistenkante oder am Fährkörper. Bug und Heck zeigen eigene Fahrwellen. Wind treibt Schal, Rauch, Wimpel, Wolken, Briefe und Schaum. Für den Schal zählt zusätzlich Fietes Laufrichtung. Der Angler gehört zur Kulisse. Rotation, Seile und Spritzer beeinflussen keine Kollision.
* „Hafenrunde“ bleibt bei 120 BPM. Das Wasser bei maximaler Flut geht von 0,46 auf 0,33 zurück. Für drei Briefmotive gibt es ein einziges 300-ms-Papiergeräusch mit drei Abspielgeschwindigkeiten. Quelle ist ElevenLabs Sound Effects v3, Generation `W8uys4tDMSHvQuM96CmM`. Der Fährspritzer ist leiser und tiefer als an einer Kiste.
* Die Trainingsansicht zeigt die zur aktuellen Steuerung passende Bestzeit. Unter „Sprunghöhe mit Taste steuern“ lassen sich variable Höhe, gedämpfte Luftsteuerung und ein begrenzter Fährimpuls üben. Diese Option bleibt auf das Training beschränkt.

### Prüfen vor Veröffentlichung

1. Im frischen Profil zustellen. Bis zum Ziel bleiben Uhr und Zwischenzeiten unsichtbar. „Speedrun“ anhaken, neu beginnen und später im Logbuch wieder ausschalten. Beim Wechsel der Sprache muss die Runde erhalten bleiben.
2. Film starten, abbrechen und neu öffnen. Vor dem Start und beim Speedrun darf kein MP4 übertragen werden. Bei fehlender Verbindung den Auftrag weiterhin spielen. Am Gerät Ton, Seitentasten, Kopfhörer und Rückkehr nach einer Unterbrechung prüfen.
3. Die bisherigen Tests spielen die Wettbewerbsstrecken mit freigeschaltetem Profil. `checkStory` prüft das leere Profil und `checkPost` alle 45 Kombinationen aus Sprache, Größe und Biom sowie drei vollständige Zustellungen per Tastatur.
4. Die letzten Schritte der Geräteabnahme bleiben echte Touch-Eingaben, Lautstärke, Haptik und Bildzeiten auf iOS und Android. Headless WebKit ersetzt diesen Test nicht.

## Runde spielen

Bei **Ebbe**, **Flut** und **Wechsel** startet der Kurier am linken Kai. Über das Paket laufen, nach rechts springen und die rote Postbox am Leuchtturm erreichen. Drei verwehte Briefe sind optional.

| Route | Weg |
|---|---|
| Ebbe | Über die Pfähle zu den roten Fähnchen springen. |
| Flut | Die schwimmenden Kisten als Tritt nutzen. Auf der Fähre die Lauftaste loslassen. Wenn das gelbe Licht am Bug zum grünen Pfeil wird, zum rechten Bootsrand gehen und abspringen. |
| Wechsel | Auf den mit Grün markierten Stegen mit dem Pegel auf und ab fahren. |

Jede Routenwahl startet eine neue Runde. Bei Ebbe und Flut schwankt der Pegel leicht. Strömung bewegt die vertäuten Kisten, eine Landung drückt sie ins Wasser. Das Boot legt nach dem Einsteigen ab und wartet am Ziel.

Die Richtung halten und mit dem zweiten Finger springen. Der erste Daumen kann dabei zwischen den Pfeiltasten hin und her gleiten. Am PC funktionieren Pfeiltasten oder A und D sowie die Leertaste. Esc pausiert, R startet neu. Nach einem Sturz geht es auf dem letzten erreichten Kai weiter. Die Zielkarte bietet eine Wiederholung oder den anderen Weg an.

## Fietes Logbuch · 26.12.2026

**Auftrag.** Auf Fietes roten Hut im Kopfbereich tippen. Eine Böe hat ihm die Briefe für den Leuchtturmwärter entrissen. Die drei Motive Herz, Sonne und Anker stehen für Frau, Kind und Heimathafen. Der erste Lauf zeigt die Böe, jeder Fund fliegt zur Tasche. Ein vollständiger Lauf lässt den Wärter am Zielfenster winken. Das Paket mit dem Ersatzteil bleibt der Hauptauftrag. Routen, Sammelbereiche und die vorigen Wertungen bleiben identisch.

**Hafen.** Wind, Laternen, Spiegelungen, Schornsteine, Bootsbewegung, Seile, Schatten, Fietes Kleidung und die Neigung der Kisten sind Darstellung. Die Plattformoberflächen und der Takt von 120 Hz bleiben unverändert. Bei reduzierter Bewegung entfallen unter anderem Böe, Kameravorlauf, Vibration und Kistenneigung.

**Leuchtfeuer.** Die Abenddämmerung setzt auf den letzten Metern ein. Beim Einwurf stoppt die Uhr. Der Lichtkegel öffnet sich erst nach dem Paketflug, begleitet von einem kurzen Schaltgeräusch und dem Anlaufen der Mechanik aus den vorhandenen Effektspuren. Die Zielkarte nutzt ein kleines Hintergrundbild im Arbeitsspeicher. Nur der Strahl und sein Wasserschein drehen für acht Sekunden mit maximal 20 Aktualisierungen pro Sekunde. Anschließend entfällt die Zeichenarbeit. Mit Bewegungsreduktion bleibt das Licht statisch.

**Steuerung.** Sprungseite, Abstand zum Rand, Größe der Touchflächen und Kameravorlauf sind einstellbar. Vibration ist freiwillig und wird nur mit Geräteunterstützung angeboten. Ton und Steuerung werden erst nach Änderungen getrennt in `gb.mix.v1` und `gb.controls.v1` gespeichert. Diese Schlüssel enthalten keine Laufdaten.

**Training.** Zuerst eine Route wählen, dann Fietes Logbuch öffnen. Vier Abschnitte und die ganze Strecke lassen sich mit fester oder variabler Sprunghöhe wiederholen. Die Startlage am Kai entsteht durch Abspielen der ursprünglichen Eingaben bis zur Messlinie. Basis ist der schnellste wiederholbare eigene Lauf ohne lange Bildpause, ersatzweise eine vorgeprüfte Übungsspur. Bei Wechsel ist die Ersatzspur der DLH-Lauf. Neben deinem Geist kannst du DLH oder die aktuell zum Rennen geladene Spur wählen. Der Link mit `?route=cycle&ghost=dlh&training=3` startet direkt im Ostbecken. Die Ziffern 1 bis 4 wählen die vier Abschnitte. Die Abschnittsdauer ist die Differenz der abgerundeten Hundertstel an beiden Linien, wie in der Analyse. Die Zeit rechts am Abschnitt gehört zum Vergleichsgeist.

Die Standardeinstellung nutzt den unveränderten Schritt des Speedruns. Die optionale Steuerung kürzt einen Sprung bei frühem Loslassen, dämpft Richtungsänderungen in der Luft und nimmt beim Absprung einen Teil des Fährschwungs mit. Nur im Training sind diese Eingriffe aktiv. Beide Trainingsarten haben getrennte Sitzungsbestzeiten und verlassen das Gerät nicht. Ein Referenzwechsel verwirft die Trainingsbestzeiten dieser Route. Über **Speedrun** geht es direkt zum gewerteten Start zurück.

**Prüfung.** In `test.cjs` alle 15 Startvarianten pro Physikvariante nachspielen. Die alte Simulation muss bytegleich in `verify.mjs` enthalten sein. In Chromium und WebKit zusätzlich Logbuch, Handwechsel, Speicherung beim Neuladen, variable Höhe, Pause sowie den Abschnitt 679–1007 der DLH-Aufzeichnung mit 2,74 Sekunden und ohne Ranglisteneintrag prüfen. Am Gerät Langdruck, Bildschirmdrehung, Sound nach Sperren, Haptik und die echte Bildrate mit `?route=cycle&perf=1` prüfen.

## Statischer Startbildschirm · 26.12.2026

Im wartenden Zustand wird die unveränderte Szene nicht pro Browserbild neu gezeichnet. Routenwahl, Neustart und Größenänderungen zeichnen weiterhin explizit; mit der ersten Bewegung beginnt die normale Darstellung. Audio, Physik und Zeitmessung bleiben unverändert. Der Browser-Regressionstest prüft 600 synthetische Bilder ohne `fillRect` oder `drawImage`, identische Canvas-Pixel, Routenwechsel, ersten Tastendruck und Neustart. Das ist eine Zählung von Zeichenaufrufen, keine Messung des Akkuverbrauchs oder der Geräte-FPS.

## Wasserlandung · 26.12.2026

Der Kurier taucht mit seinem Restschwung unter. Der rote Hut löst sich und schwimmt kurz auf dem Wasser. Das Paket taucht wieder auf, wenn der Kurier es bereits trägt. Die Eintauchgeschwindigkeit relativ zur bewegten Wasserlinie bestimmt die Gischt, die beiden Wellen und die Lautstärke und Tonhöhe des vorhandenen ElevenLabs-Spritzers. Aus dem Wasser steigen Luftblasen auf. Beim Wiedereinstieg fallen Tropfen vom Mantel.

Die Darstellung merkt sich nur den letzten Aufprall für bis zu 1,1 Sekunden Spielzeit. Kisten wippen mit der Welle, ihre Kollisionsflächen bleiben unverändert. Die Bewegung reduziert sich bei aktivierter Bewegungsreduktion auf ein ruhendes Hutsymbol mit dem mitgeführten Paket an der Wasserlinie. Die Uhr läuft während der Rettung wie bisher 74 Schritte bei 120 Hz weiter. Pausieren hält auch die Effekte an. Ein Neustart verwirft sie sofort.

**Prüfung.** Bei Wechsel ohne Sprung nach rechts laufen. Den ersten Sturz im Hochformat und bei Flut neben der Kiste wiederholen. Auf die unterschiedlichen Spritzer achten. Nach dem Wiedererscheinen am Kai direkt springen und die Routen wechseln. Beim Sturz nach Kai 3 müssen Briefe und Paket erhalten bleiben. Die Tests in `browser.cjs` prüfen unter anderem die roten Pixel über der Wasserlinie, die Dauer, das Pausieren und die Soundausgabe. `test.cjs` prüft zusätzlich die Wellenwirkung ohne Änderung der Plattformen. Simulation und Replayformat bleiben unverändert.

## DLH in der Wechsel-Weltrangliste · 26.12.2026

Über den Pokal startet der Geist von DLH in den Wertungen „Speedrun“ und „3/3 Briefe“. Die violette Zeile und der Stern kennzeichnen den offiziellen AI-Lauf. Die Spieler behalten ihre Plätze und die fünf schnellsten Spieler-Geister. Die Angabe „Mensch“ bei SirCollins bezieht sich auf den frei wählbaren Spielnamen. Sie ist kein Identitätsnachweis.

Die Weltrangliste liefert den AI-Eintrag getrennt von den Spielerprofilen im Feld `ai`. Der Geist ist über `ghost=dlh-cycle-1` abrufbar. Die Rangliste prüft die Eingaben mit derselben Simulation wie bei anderen Läufen. Das Spiel bietet DLH auch als nächsten Gegner an, wenn kein näherer, strikt schnellerer Spieler vorliegt. Die angezeigte Differenz entspricht den beiden angezeigten Zeiten. Die AI belegt keinen Spielerplatz und kann weder per Formular eingetragen noch durch die Löschung eines Spielerprofils entfernt werden.

Der Direktlink `?route=cycle&ghost=dlh` spielt dieselben Eingaben lokal ab. Der Lauf beginnt erst mit der ersten Bewegung. Ein Neustart behält das Duell bei. Im Pausenmenü ist „Solo weiter“ möglich. Beim Routenwechsel endet das Duell.

**Prüfung.** 16 Sprünge bei durchgehend gedrückter rechter Richtung. Die vier Messpunkte liegen bei Schritt 679, 1.007, 1.676 und 2.273. Ziel in 18,94 s mit 3/3 ohne Sturz. `node test.cjs` prüft die Serverantworten und Eingaben. `browser.cjs` prüft den Direktstart ohne Abfrage der Weltliste. `world-browser.cjs` prüft den DLH-Geist, die Revanche und die Abstände über eine lokale D1-Datenbank.

## Persönliche Trainingsziele · 26.12.2026

Nach einer trockenen Ankunft nennt die Zielkarte einen Abschnitt, den dort angestrebten Zeitgewinn und die daraus folgende Gesamtzeit. „Analyse“ erklärt die Empfehlung für den aktuellen Lauf. Im Duell mit einem ausgewählten Gegner bleibt dessen Zeit auf der Karte. Nach einem Sturz zählt zunächst die sichere Zustellung.

* Das Spiel nutzt bis zu fünf frühere trockene Läufe derselben Route ohne längere Bildpause. Wer alle Briefe gesammelt hat, erhält nur Vergleiche mit 3/3. Die Zeitjagd bleibt offen.
* Bei zwei oder mehr schnelleren Zeiten im selben Abschnitt gilt die zweitschnellste als wiederholbares Tempo. Bei einer einzigen schnelleren Zeit dient die halbe Differenz als Orientierung. Ein einzelner Schritt Unterschied zwischen persönlichen Abschnitten kann allein durch die Position an der Messlinie entstehen und bleibt deshalb außen vor. Der größte vorgeschlagene Gewinn bestimmt den Trainingsabschnitt.
* Fehlt ein schnellerer eigener Abschnitt, dient ein geprüfter 3/3-Lauf als Vergleich. Das Spiel strebt etwa die Hälfte des Rückstands in einem einzigen Abschnitt an. Die schnellste belegte Gesamtzeit begrenzt das Ziel. Bei Flut kann eine eigene schnellere Bestzeit diese Grenze verschieben. Im Grenzbereich geht es um Wiederholung oder die fehlenden Briefe.
* Das Trainingsziel setzt gleichbleibende Zeiten in den übrigen Abschnitten voraus. Die Gezeiten und die Fähren können den nächsten Abschnitt beeinflussen. Die Berechnung erfolgt erst im Ziel mit den vorhandenen lokalen Daten. Es gibt keine zusätzlichen Netzwerkanfragen, Speicherformate oder Einträge in der Weltliste.

**Prüfung mit `node test.cjs`**. Eingaben für Ebbe und Wechsel erreichen 2.273 Schritte (18,94 s), bei Flut 2.753 (22,94 s). Alle drei Aufzeichnungen erreichen 3/3 ohne Sturz. Drei zusätzliche Wechsel-Aufzeichnungen enden jeweils bei 19,45 s. Mit Verlust allein im Kaisprint oder Ostbecken ergibt sich für den jeweiligen Abschnitt ein Gewinn von 0,25 s. Verteilt sich der Verlust, ergibt sich im Test ein Ziel von 19,36 s mit Fokus auf den Leuchtturm. Der Replay-Test fährt auch die drei Zielzeiten tatsächlich nach. Alle Beispiele sind lokale Testläufe.

## Zeitfahren · Version 1 · 26.12.2026

**Plan.** Drei vollständige Passagen an den Rettungskais und den letzten Anstieg unabhängig von der Briefsuche messen. Nur ein lokaler Geist pro Rennen. Keine Datenbankabfrage während der Fahrt.

**Umsetzung.** Die Zielfahnen bei x = 502, 732 und 1200 liegen einen Pixel hinter der jeweiligen Rettungsposition. Die erste Überquerung nach rechts zählt. Ein Sturz kostet Zeit und setzt die Messung nicht zurück. Die Postbox beendet Abschnitt vier. Beim ersten Tastendruck beginnt jede Route aus ihrem festen Startzustand. Die Zeit basiert auf 120 Physikschritten je Sekunde. Die Anzeige kürzt die kumulierte Zeit auf Hundertstel und berechnet die Abschnitte als Differenz. Der Rang basiert auf den exakten Schritten.

* Das Ziel zeigt Zeit, Briefe, Stürze und ein nächstes Ziel. „Analyse“ enthält die Abschnittszeiten und den Vergleich zur vorigen vollständigen Bestfahrt. Ohne Referenz entfallen die beiden Vergleichsspalten.
* Das Diagrammsymbol öffnet „Meine Läufe“. Zeitjagd und 3/3 sind getrennt. Der Graph zeigt bis zu 20 Läufe, die Rekordlinie und die Auswahl. Die Idealzeit ist die Summe der vier besten Einzelabschnitte. Sie ist bei wechselnder Tide nicht zwingend in einem Lauf erreichbar. Der lokale Verlauf enthält die letzten 30 Läufe und zusätzlich gegebenenfalls die schnellsten persönlichen und teilbaren Zeiten beider Wertungen je Route. „Lokale Daten verwalten“ löscht die lokalen Bestzeiten und startet neu. Gesperrter Speicher lässt das Spiel in der Sitzung weiterlaufen.
* Über den Pokal öffnet man die Weltliste der aktuellen Route. Für die Top 5 und den nächstschnelleren Gegner ist die Aufzeichnung abrufbar. Die Übersicht enthält die ersten 20 sowie den eigenen Platz. Bei gleicher Schrittzahl wird der Rang geteilt. „Nochmal“ wiederholt das Duell. Die persönliche Bestzeit bleibt die Referenz für die Analyse.
* Nur „Lauf teilen“, Wahl eines vorgegebenen Namens, Zustimmung und anschließendes Veröffentlichen senden einen Lauf. Ein Profil entspricht dem im Browser gespeicherten Löschschlüssel. Gleiche Namen sind möglich. Läufe mit allen drei Briefe können beide Listen verbessern. Lokale Läufe über 120 s oder mit verworfener Simulationszeit bei langer Bildpause können im Spiel nicht eingereicht werden. Bei kurzen Bildaussetzern werden bis zu 250 ms zuzüglich angebrochenem Physikschritt nachgeholt, maximal zehn Schritte pro Bild. Die Browserprüfung auf Bildaussetzer ist keine serverseitige Zeitmessung. Pausen zählen nicht mit.
* Der Server akzeptiert Eingaben ab dem ersten Spielschritt und ermittelt Laufzeit, Briefe und Ziel aus der gemeinsamen Simulation. Er überprüft, ob der Lauf spielbar ist. Eine automatische Steuerung lässt sich dadurch nicht sicher ausschließen. Richtungs- und Sprungdaten liegen komprimiert vor. Die Geister werden erst nach Auswahl geladen und außerhalb der laufenden Runde in eine Positionsspur umgerechnet.
* Cloudflare Pages verwendet `/api/gezeitenbruch`, die bestehende Bindung `PUBLIC_TRACES_DB` sowie eine eigene Tabelle `gb_times_v1`. Vorschau und Produktion sind logisch getrennt. Bei Ausfall bleibt das Spiel lokal nutzbar. Die Weltliste hält Einträge 90 Tage sichtbar. Im Welt-Tab ist eine Löschung aller eigenen öffentlichen Einträge möglich. Ein lokaler Reset löscht den Löschschlüssel nicht.

**Prüfung.** `node test.cjs` mit Node 22.14+ enthält auch den SQL-Test `ranking-test.cjs` mit echtem SQLite im Speicher, 24 Profilen, Gleichständen, Zugriff auf Platz 8 aus Platz 9, Ablauf, Rücknahme und getrennten Umgebungen. Eine Prüfung vergleicht den Inline-Simulationscode mit `verify.mjs`. Bei Änderungen beide Fassungen gemeinsam aktualisieren. Bei geänderten Wettbewerbsregeln Versionsnummer und Speicherbereiche wechseln.

**Verbesserung.** Die verkürzte Zielkarte passt auch bei 568 × 320. In einer Stichprobe mit Musik unter Chromium in Handy-Emulation liefen Wechsel mit 59,67, Flut mit 59,82 und Ebbe mit 59,68 FPS. Zehn von 4.188 Bildintervallen lagen über 33,33 ms, keines über 80 ms. Im zusätzlichen Geistertest bewirkten Hänger von 100 bis 129 ms zuerst eine rein lokale Wertung. Der neue Test prüft deshalb einen vollständig nachgeholten Rückstand von 135 ms über eine Pause hinweg und das Zurückfallen auf lokale Wertung bei 345 ms. Die Geräteabnahme bleibt offen. Ein Revert des zusammengefassten Commits setzt Spiel und API-Routing zurück. Die neue Tabelle bleibt dabei erhalten, damit Löschwünsche und Ablauf bei einem Rollback separat bearbeitet werden können.


## Ton einstellen

Der Lautsprecher öffnet den Tonmischer. **Stumm** schaltet alles gemeinsam ab und **Ton an** stellt die Kanäle mit ihren gewählten Pegeln wieder her. Beim Öffnen während der Fahrt pausiert das Spiel, während die Hörprobe läuft. Änderungen bleiben auf diesem Gerät gespeichert. Ohne Browserspeicher gelten sie bis zum Neuladen.

| Einstellung | Startwert | Wirkung |
|---|---|---|
| Gesamt | 55 % | Gemeinsame Lautstärke |
| Effekte · SFX | An, 100 % | Wasser, Schritte, Landungen, Fähre, Spritzer und Stoppuhr |
| Musik | An, 30 % | Das Instrumental „Hafenrunde“ läuft als 32-Sekunden-Schleife bei 120 BPM. |
| Klick bei Zwischenzeit | An | Pro Kai-Linie ein kurzer mechanischer Klick. Kann bei aktiven Effekten einzeln abgeschaltet werden. |

Musik und Effekte haben getrennte Schalter und Regler. Beim Klick, bei Landungen und Spritzern sinkt die Musiklautstärke kurz ab. Die Musik wird mit der ersten Spielaktion oder Hörprobe dekodiert, sofern eingeschaltet. Ein Neustart erhält die Position im Loop. Sie ist zusammen mit den Effekten in der HTML-Datei eingebettet. Für das Spiel sind weder ein Konto noch externe Audioabrufe nötig.

Die Stoppuhr stammt aus ElevenLabs Sound Effects v3 über ElevenCreative (Generation `g6eSzmiLXiv4q2umV4zT`, 0,25 s im Spiel). „Hafenrunde“ ist eine für dieses Spiel erstellte Instrumentalaufnahme aus Sound. Je 125 ms zusätzliches Material vor und nach der Schleife schützen den Übergang bei der MP3-Kodierung. Die Spielversion überspringt dieses Material und berücksichtigt gegebenenfalls die Verzögerung des Decoders.

## Zweite Runde

* Drei Rauten auf der Fortschrittsleiste zeigen, wo die Briefe liegen. Ein kurzer Funkenring quittiert den Fund. Bei Flut kann man auf der zweiten Fähre senkrecht zur Marke hochspringen, während das Boot weiterfährt.
* Am Kai verstecken sich eine Krabbe und ein Seehund. Je nach Wasserstand tauschen sie die Plätze. Beide reagieren auf den Kurier und versperren keinen Sprung.
* Beim Einwurf hält die Zeit sofort an. Das Paket fliegt zur Postbox und der Leuchtturm leuchtet auf. Mit reduzierter Bewegung erscheint die Zielkarte sofort. Ein Neustart ist auch während der Animation möglich.
* Die Zielkarte zeigt die Bestzeit für diesen Weg. Wer bei Ebbe und bei Flut zustellt, trägt den Goldschal. Zweimal dieselbe Route zählt nur einmal. Die drei Briefe bleiben eine freiwillige Herausforderung.

## Mit dem eigenen Schatten um die Wette

Nach der Zustellung startet **Mein Geist** ein Rennen gegen die eigene Bestzeit. **Nochmal** übernimmt den bisherigen Modus.

1. Erst mit der ersten Bewegung startet der Schatten. Bei Flut beginnen Welle und Kisten in derselben Lage und mit derselben Geschwindigkeit wie beim Bestlauf. Die Fähre reagiert weiterhin nur auf den Spieler.
2. Der helle Kurier zeigt den Bestlauf. Bei Überlappung oder reduzierter Bewegung verschwindet er. Ein weißer Pfeil an der Fortschrittsleiste zeigt seine Position auch außerhalb des Bilds.
3. Die drei Fähnchen vergleichen die Zeiten beim ersten Erreichen des jeweiligen Kais. Ein Sturz löscht keine Zwischenzeit. Das Ziel zeigt den Vorsprung oder Rückstand zur bisherigen Bestzeit.
4. **↻** wiederholt das Rennen. **Pause → Solo weiter** blendet den Schatten ohne Neustart aus. Ein Routenwechsel beendet das Rennen.
5. Je Lauf belegt die Positionsspur 14.400 Bytes im Arbeitsspeicher. Sie startet mit 30 Messpunkten pro Spielsekunde. Nach zwei Minuten halbiert sich die Abtastrate, bei Bedarf wiederholt. Die Positionsspur des gewählten Gegners wird beim Start bereitgestellt.

## Wechsel, Ton und Darstellung · 24.12.2026

**Wechsel** startet die dritte Route. Der Link mit `?route=cycle&perf=1` öffnet sie direkt mit der Bildratenanzeige. Der Pfeil links oben zeigt die Richtung des Pegels, der Balken den Wasserstand. Das Wasser steigt acht Sekunden und fällt acht Sekunden. Elf markierte Holzstege gleiten an Pfählen mit. Die Figur bleibt auf dem Steg stehen, auch wenn das Wasser die Richtung wechselt. Die ersten beiden Briefe bewegen sich mit ihrem Steg. Der Schatten startet bei derselben Tide wie die Bestzeit. Der Goldschal bleibt an Zustellungen bei Ebbe und bei Flut gebunden.

**Hafenton** beginnt mit der ersten Spielaktion. Der Lautsprecher öffnet die Lautstärke mit einer Hörprobe. Die Spielzeit steht dabei still. **Fertig** setzt einen laufenden Versuch fort. Eine vorher gewählte Pause bleibt erhalten. Der Regler startet bei 55 Prozent und merkt sich Änderungen lokal. Bei Fokusverlust verstummt der Hafen. Auch ohne Web Audio kann man das Paket zustellen.

Die fünf ursprünglichen MP3s stecken in der HTML-Datei (48.892 Bytes vor Base64). ElevenLabs Sound Effects v3 lieferte die Ausgangsaufnahmen über ElevenCreative. Die Spielversion verwendet gekürzte und angeglichene Monoaufnahmen mit 24 kHz. Die Schleifen für Wasser und Motor haben kurze Überblendungen. Der Decoder berücksichtigt die Verzögerung von 1.105 Samples, wenn der Browser diese im Audiopuffer belässt.

| Aufnahme | Dauer im Spiel | Auslöser | Ursprüngliche Generation |
|---|---:|---|---|
| Wasser | 6,86 s | Der Pegel steuert die Lautstärke. | `L8ISexDPeLagSwKULbGN` |
| Fährmotor | 2,88 s | Fahrgeschwindigkeit und Entfernung. Am Anleger verstummt der Motor. | `fLbuvo9aKyvlROz1REsL` |
| Schritt | 0,235 s | Zurückgelegte Strecke auf festem Untergrund, mit wechselnder Tonhöhe. | `cJBsAVKjeggpWNGDNqMX` |
| Holz | 0,402 s | Landung nach relativer Aufprallgeschwindigkeit. | `sAFT4ltVWkCiGcPsokgC` |
| Spritzer | 0,58 s | Kräftige Landung auf Kiste oder Fähre sowie Wassersturz. | `SUsBRX0pdlVSeBdPKJHR` |

### Prüfergebnisse

* Die unveränderten Routen behalten ihre 26 Simulationsläufe und 48 geführten Fährabsprünge. Der neue Test in `test.cjs` startet 64-mal im Abstand von je 0,25 Sekunden und prüft zusätzlich Schattenrennen, Wende, Pause und Wiederaufsetzen. Ein separater lokaler Durchlauf prüfte alle 1.920 möglichen Startschritte eines Zyklus mit Eingaben alle 1, 2 und 4 Physikschritte. In allen 5.760 Fällen waren drei Briefe und das Ziel ohne Wassersturz erreichbar.
* Chromium und WebKit haben die drei Wege und die Schattenrennen in beiden Orientierungen durchlaufen. `browser.cjs` prüft auch den Direktlink, beide Tonschleifen, Schritte, Landung, Wassersturz, Regler, Stummschalten, Fokusverlust und Neustart. Im zusätzlichen lokalen Fährtest stieg die Motorverstärkung von 0 bis 0,3125 und sank wieder auf 0. Ohne Audio-API blieb das Ziel erreichbar.
* Die Darstellung verwendet wiederverwendbare Kacheln für Dächer, Kais und Lagerhäuser. Beim Vergleich von 2.048 Bildern der beiden bisherigen Routen in Chromium sank die Zahl der Aufrufe von `fillRect` und `drawImage` zusammen von 5.449.180 auf 1.364.918. Alle verglichenen Zeichenflächen waren pixelgleich. Der Cache belegte für elf Kacheln rechnerisch 640.400 Bytes an RGBA-Pixeln.

Eine weitere Messung mit laufendem Ton und regulären Browserbildern ergab folgende Werte. Chromium 158 lief ohne Fenster auf einem Rechner mit emulierter Handyansicht. Die Eingaben waren automatisiert. Pro Route wurde ein vollständiger Lauf gemessen.

| Route | CSS-Pixel | Intervalle | Ø FPS | 95. Perzentil | Maximum | Über 33,33 ms |
|---|---|---:|---:|---:|---:|---:|
| Wechsel | 390 × 844 | 1.271 | 59,63 | 16,8 ms | 66,6 ms | 2 |
| Flut | 844 × 390 | 1.643 | 59,93 | 16,8 ms | 50,0 ms | 1 |
| Ebbe | 390 × 844 | 1.282 | 59,91 | 16,7 ms | 50,1 ms | 1 |

Auf einem iPhone und einem Android-Gerät stehen die Messungen und der Hörtest noch aus. Besonders beim ersten Sprung, beim Anlegen und nach einem App-Wechsel auf kurze Aussetzer achten.

## Messstand der bisherigen Routen

| Prüfung | Ergebnis |
|---|---|
| Spielkern mit Node.js 24.24.0, `node test.cjs` | Bestanden. Je zehn Startphasen bei Ebbe und Flut. Beide Wege ohne Sturz beendet, alle Plattformen erreicht, beide Fährfahrten bei Flut durchlaufen. |
| Automatisch gesteuerte Runde bei Startphase null | Ebbe 21,37 s, Flut 27,37 s. Optimierte Eingaben, keine Aussage über die Spielzeit beim ersten Versuch auf einem Handy. |
| Sprungfenster, Sprungpuffer, Kistenlast, Strömung und Wiederaufsetzen | In der Simulation bestanden. Der Test vergleicht eine belastete und eine unbelastete Kiste und prüft das Zurücksetzen der Fähre. |
| Gleichzeitiges Laufen und Springen, Abbruch, Fokusverlust, Pause und Neustart | In Node mit nachgebildeten Eingaben und vereinfachter Browseroberfläche bestanden, einschließlich Daumenwechsel zwischen den Richtungstasten bei gehaltenem Sprung. |
| Alle Briefe, Ziel und zweite Route | Zwei weitere simulierte Fahrten haben jeweils alle Briefe erreicht. Die Zielsequenz wurde in Node getrennt mit vorgegebenen Zielsituationen geprüft. Zeitstopp, schneller Neustart, reduzierte Bewegung, Beibehaltung der besseren Zeit und Freischaltung nach beiden Routen bestanden. |
| Schattenrennen | Vier zusätzliche vollständige Fahrten, insgesamt 26. Bei gleichen Eingaben stimmen die Positionen aller Messpunkte, die drei Zwischenzeiten und die Zielzeit je Route trotz unterschiedlicher Wartezeit am Start überein. Fünf simulierte Minuten mit zweimaligem Verdichten der Spur, Sturz, Pause und Solo-Wechsel bestanden. |
| Chromium und WebKit | Für den konkreten Commit gilt der jeweilige PR-Prüflauf „Gezeitenbruch · mobiles Hafenlevel“. Die Datei allein belegt keinen erfolgreichen Browserlauf. |
| iPhone mit Safari, Android mit Chrome | Beide Geräteprüfungen stehen aus. |

## Browserprüfung wiederholen

Mit installiertem `playwright-core@1.56.1` und passenden Browsern im Modulpfad des Tests nacheinander `node browser.cjs chromium` und `node browser.cjs webkit` ausführen. Der Workflow installiert das Paket separat im temporären Verzeichnis.

Die Prüfung lädt die lokale HTML-Datei und unterbindet HTTP-Aufrufe. Sie prüft Zeichenfläche und Tastenpositionen bei 390 × 844 und 844 × 390 CSS-Pixeln sowie die Zieltasten bei 320 × 568 und 568 × 320. Beide Hauptformate durchlaufen Ebbe und Flut in jeweils anderer Reihenfolge und dann die Wechselroute. Auf der ersten Route wird zusätzlich gegen den Schatten gefahren. Ein einzelner Sprung erfolgt über Playwright-Touch. Bei den vollständigen Durchläufen erzeugt der Test gleichzeitige Pointer-Ereignisse und taktet die Browserbilder mit einer simulierten Uhr. Er verändert weder Position noch Spielstand. Geprüft werden der Richtungswechsel mit gehaltenem Sprung, die Briefeleiste, der Zeitstopp, die Zielanimation, der Goldschal, der Neustart, das Zurücksetzen beim Neuladen und Fehler im Seitenskript. Diese Prüfung misst weder Bildrate noch Eingabeverzögerung auf echter Hardware.

Beim historischen Prototyp-Branch prüft Chromium in GitHub Actions zusätzlich die öffentliche Pages-Adresse. Nur wenn die empfangene HTML-Datei bytegenau mit der getesteten Fassung übereinstimmt, wird sie im Browser ausgeführt. Weiterleitungen und zusätzliche Ressourcen werden blockiert. Der Test fährt bei Flut bis zum Leuchtturm und startet das Schattenrennen.

## Abnahme auf echten Handys

Je Gerät Modell, Betriebssystem und Browserversion festhalten. Alle drei Wege in Hoch- und Querformat ohne Erklärung spielen lassen. Pro Runde Zeit bis zur Zustellung, Stürze und unklare Stellen notieren.

1. Erkennt die Person das Paket, den ersten Landepunkt und die Richtung ohne Hilfe?
2. Lassen sich Laufrichtung und Sprung mit zwei Fingern gleichzeitig steuern? Bleiben die Landeflächen frei, auch bei eingeblendeter Browserleiste?
3. Behält die Figur ihre Position auf Kiste und Fähre? Bleiben die Bilder bei Fahrt und Absprung flüssig?
4. Lässt sich mit einem Daumen die Richtung wechseln, während der andere auf Sprung bleibt? Versteht man das Signal am Bug und den Sprung zum Brief?
5. Nach einem Sturz, einem App-Wechsel und einem Neustart dürfen keine Tasten hängen bleiben.
6. Beobachten, ob die Person freiwillig erneut startet, gegen den Schatten antritt oder den anderen Weg ausprobiert. Im Rennen prüfen, ob der helle Kurier hilft und die Zwischenzeiten verständlich sind.

Weitere Level und eine Store-Fassung bleiben bis zu diesen Tests offen.


## Optionale Bildraten-Diagnose

Die URL mit `?perf=1` öffnen. Während einer laufenden Runde zeigt die Ecke oben rechts die mittlere Animation-Frame-Rate, den längsten Frame-Abstand und die Anzahl der Abstände über 33,33 ms im jeweils letzten mindestens einsekündigen Messfenster. Ohne Parameter bleibt die Anzeige verborgen und die Stichprobenlogik deaktiviert. Pausen, Neustarts und Hintergrundzeit werden nicht in das nächste Fenster übernommen; der letzte Wert bleibt bei Pause/Ziel sichtbar, bis ein neuer Lauf startet. Werte sind Browser-Frame-Abstände (inklusive Scheduling), keine GPU-Zeit oder Eingabelatenz. Es werden keine Daten übertragen oder dauerhaft gespeichert. Die Node- und Browser-Prüfungen verwenden synthetische Zeitwerte zur Funktionsprüfung; sie belegen keine echte FPS auf einem Handy. Für Geräteabnahme je Route und Orientierung die Anzeige während der Fahrt protokollieren.

## Landefeedback auf Wasserplattformen

Ein stärkerer Aufprall auf Kiste oder Fähre erzeugt kurze, nach relativer Landegeschwindigkeit skalierte Pixelspritzer (bis zu sieben kleine Rechtecke, 0,42 s). Nur der jüngste Treffer wird gespeichert; keine Partikelliste, keine Zufallswerte und kein Eingriff in die Kollisions- oder Schattenlogik. Bei reduzierter Bewegung wird der Effekt nicht gezeichnet. Node-Regressionen prüfen harte Landungen auf beiden schwimmenden Plattformarten, weiche Landung, festen Kai und Neustart. Reale Geräte-FPS bleiben separat zu messen.

## Gemeinsame Sprungflanke (Touch und Tastatur)

Ein zusätzlicher Finger oder eine weitere Sprungtaste löst bei bereits gehaltenem Sprung keinen neuen Sprung aus. Erst das Loslassen aller aktiven Sprungeingaben aktiviert die nächste Sprungflanke. Node prüft zwei Touch-Pointer, wiederholte Pointer-Ereignisse, gemischte Tastatur-/Touch-Eingabe und erneutes Drücken; Chromium und WebKit prüfen die Mehrfingerfolge mit synthetischen Pointer-Ereignissen. Die bestehende Touch-/Hardware-Abnahme bleibt separat erforderlich.

## Rettungsanker und Kai-Feedback · 25.12.2026

Die Fortschrittsleiste zeigt nach Erreichen eines Rettungskai einen kleinen türkisfarbenen Anker an der tatsächlichen Wiedereinstiegsposition. Beim erstmaligen Erreichen erscheint kurz „Kai 1/3 gesichert“ (bzw. 2/3 oder 3/3), bei einem Wassersturz „Rettung: Start“ oder der erreichte Kai. Der Hinweis verändert weder Kollisionsphysik noch Bestzeiten. Neustart und Routenwechsel löschen die Anzeige. Node prüft alle drei Routen, alle drei Checkpoints, Sturz, Wiedereinstieg, Ablauf des Hinweises und Reset; Chromium/WebKit prüfen den Anker nach vollständigen Durchläufen. Echte Geräteabnahme bleibt offen.

## Lokal integrierte Weltliste

Der optionale Test `world-browser.cjs` braucht `playwright-core`, einen passenden Browser und `miniflare` im Modulpfad. Getestet mit Miniflare 4.20260730.0. Aus dem Repository `node prototypes/gezeitenbruch-mobile/world-browser.cjs chromium` und entsprechend mit `webkit` starten. Ein eigener lokaler Worker mit temporärem D1 prüft die komplette Kette mit acht Testgegnern, einem freiwillig geteilten Browserlauf, beiden Listen, Geistern für Platz 8 und 1, Neustart und Löschen. Keine Einsendung an TTK. Die Cloudflare-Branch-Vorschau ohne D1-Bindung antwortet erwartungsgemäß mit 503. Die Produktionsliste muss zusätzlich auf dem echten Host geprüft werden.

## 26.12.2026 · Werners Passfahrt und die Post nach Fermo

**Ziel.** Vom Werkstattschlüssel bis zur Zustellung soll ein kompletter Durchlauf auf einem Touchscreen möglich sein. Die Rennzeit ergibt sich aus 120 Simulationsschritten pro Sekunde. Das Grafikziel liegt bei 60 Bildern pro Sekunde auf geeigneten Geräten.

**Umsetzung.** Die Passfahrt berechnet Motor, Schaltung, Bremskraft, Haftung, Schräglage, Nässe und Verkehr in einer gemeinsamen Simulation für Spiel und Rangliste. Die alte Wertung ist über das Archiv weiter erreichbar. Neue Fahrten und ihre Geister laufen getrennt unter v=2. Die Eingaben werden nur nach ausdrücklicher Freigabe online geteilt. Die optionale Memory Card übernimmt Kapitel und Trophäen, persönliche Geister bleiben lokal. Gold gibt es bis einschließlich 11.400 Schritten (1:35,00). Eine saubere Referenzfahrt benötigt 9.868 Schritte, durchgehendes Gas ohne Lenken 17.061.

Nach der VFR folgt ein überspringbarer Brenner-Film mit deutschem Funkdialog. Der Alpenbote überquert den Pass, repariert die Gondel und fährt durch 16 Skitore. Elke und Horst übernehmen das Paket. Fünf Campingmotive und die Quellen zur [Route nach Fermo](italia-quellen.md) sind getrennt dokumentiert. Die vier Kapitel teilen Pausenmenü, Sprache, Spielstand und die Regelung der Bildrate. Bei weniger als 52 Bildern pro Sekunde sinkt die Detailstufe. Erst nach fünf stabilen Messfenstern ab 58 Bildern pro Sekunde steigt sie wieder.

**Prüfung und Korrekturen.** Für kurze Browserstillstände und hohe Bildraten messen die Tests Physik und Bildausgabe getrennt. Der erste komplette Durchlauf zeigte mehrfache Seitenwechsel beim Ausklang der Zündung in Chromium. Die Werkstatt stoppt jetzt die Simulation beim Wechsel. Beide Browser durchliefen danach die gesamte Reise. Der WebKit-Test gab Anlass, Instrumententexte seltener zu aktualisieren und statische Elemente der Wohnmobilfahrt zwischenzuspeichern.

| Test | Abdeckung |
| --- | --- |
| `node test.cjs` | Hafen, Replay, getrennte VFR-Wertungen, Trophäen, Speichergrenzen, D1 über lokale SQLite-Datenbanken |
| `node browser.cjs chromium` und `node browser.cjs webkit` | Bisherige Kampagne, neue VFR, Alpen, Italien und die folgenden Einzeltests |
| `node vfr-pass-browser.cjs chromium` | Beide Analogachsen, Loslassen, Fokusverlust, Gang 6, 225 km/h auf der Testgeraden, Leerlauf, persönlicher Geist |
| `node alpen-test.cjs webkit` | Kurzer und vollständiger Film, Reparatur, Gondel, Abfahrt, getrenntes Training |
| `node italia-test.cjs webkit` | 12 Ortsabschnitte, 5 Marken, identische Zeit bei simulierten 30, 60, 120 und 144 Hz |
| `node reise-test.cjs chromium` | Alle fünf Pausenmenüs, Werkstatt bis Fermo, Freischaltungen, Anzeige der Trophäen und Grafikstufen |
| `node live.cjs` | Nur lesender Abgleich der ausgelieferten Spielseiten, Module und Tondateien |

**Gerätetest.** In Safari die Passfahrt mit zwei Daumen steuern, in der Kurve bremsen, drehen, pausieren und weiterfahren. Im Pausenmenü steht der letzte Bildtakt. Auf Regentropfen und Tunnel, Ton nach App-Wechsel, Funkdialog, Skitore und Zielfahrt achten. Die Browserläufe mit nachgebildetem Bildschirm und simulierten Controllern ersetzen keine Messung auf dem iPhone oder mit einem echten Gamepad.

### Fahrzeit und Zielmenü

Die Reisefahrt nach dem regulären Werkstattkapitel legt zwischen den Wegmarken mehr Strecke zurück. Die separate Passfahrt behält ihre eigene Zeitnahme und Wertung. Im Wipptal steht die Kurzstrecke mit Bremshinweisen bereit. Bei durchgehendem Gas ohne Lenkung ergaben sich auf der Reise 3:06,16 und im Wipptal 1:00,70. Die gesteuerte Referenzfahrt durch die acht Abschnitte erreichte nach 3:57,03 ohne Kontakt und mit sechs sauberen Kurven den Brenner. Eine geführte Passfahrt mit etwa 85 km/h benötigte 1:59,47. Die Referenz mit ca. 133 km/h benötigte 1:22,23. Die Zeiten sind Beispiele und hängen von Fahrstil, Nässe und Verkehr ab.

Am Ziel führen die Kapitel weiter, bieten einen neuen Versuch, Speedrun, Levelwahl und Hauptmenü. Die VFR startet direkt mit einem persönlichen Geist oder, falls noch kein passender Lauf gespeichert ist, mit einem lokalen Trainingsgeist. Revanche behält den aktuellen Gegner. Die Weltrangliste bietet den nächstschnelleren veröffentlichten Gegner zur eigenen gewerteten Zeit an. Wer keine Zeit teilt, kann die verfügbaren Geister der Top 5 nutzen.

Der Fahrvergleich richtet Geschwindigkeit, Gas, Bremse, Gang und Schräglage nach der zurückgelegten Strecke aus. Die theoretische Bestzeit setzt sich aus sieben persönlichen Sektorzeiten zusammen und bleibt lokal. Die Tests prüfen unter anderem das Ergebnis im Hoch- und Querformat, den Start einer Revanche, den Vergleich an fünf Streckenpositionen, die Bremshinweise im Training und die Trennung von Reise und Bestenliste.
