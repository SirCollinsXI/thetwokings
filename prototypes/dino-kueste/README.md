# Wilde Blutlinien · Das letzte Ei · 0.12.1

[An der Smaragdküste losreiten](https://thetwokings.de/prototypes/dino-kueste/?lang=de) · [Zuchtbuch öffnen](https://thetwokings.de/prototypes/dino-kueste/?lang=de&buch=herde)

## 0.12.1 · Paarwahl, Profi-Tore und Neigung

**Meine Insel → Zucht** zeigt ♀ und ♂ am Namen. Du kannst mit jedem zuchtreifen Tier beginnen. Im zweiten Feld stehen nur passende erwachsene Tiere des anderen Geschlechts. Direkte Vorfahren und Nachkommen, Voll- und Halbgeschwister sind gesperrt. Der Filter unter **Herde** hilft bei der Suche. Eine Gruppe mit einem Männchen und fünf Weibchen ist eine mögliche Spielentscheidung. Eine feste Quote gibt es nicht. Mira und Bernstein starten als Weibchen, Saphir als Männchen. Danach hat jedes Ei im Spiel ungefähr gleiche Chancen. Der Zufallswert dafür ist von den bisherigen Erbanlagen unabhängig.

Das v1-Geburtenprotokoll bleibt erhalten. Bei älteren Herden werden bisherige Elternpaare nach Möglichkeit gegengeschlechtlich zugeordnet. Historische Geburten bleiben auch bei widersprüchlichen Paarungen erhalten. Ein bereits vorgemerktes Ei aus der älteren Version kann noch genau einmal gerettet werden. Die Auswahl eines neuen Paares oder „Wildfund“ ersetzt diese Vormerkung. Neue Geburten legen die Zuordnung in `herd.sexes` mit ab.

**Profi** zeigt bis zu 16 m vor dem nächsten Tor einen Hinweis. Mit Lenkhilfe markiert eine Raute am Stick die empfohlene Spur. Tippe auf die Raute. Sie wird mintgrün, wenn die aktuelle Linie ins Tor führt. Beim Dschungel und am Vulkan leuchtet die passende Aktion auf. Die Pfosten bleiben bei der Auswertung auf derselben Breite. Grün bedeutet Treffer. Gelb bedeutet, dass die Spur stimmt, aber Sprunghöhe oder Tempo nicht reichen. Rot zeigt eine verpasste Spur oder einen Sturz. Die Auswertung nennt den Grund. Bei Gelb und Rot gibt es keinen Treffer.

**Handy neigen** kalibriert die aktuelle Haltung. Am oberen Stickrand zeigt ein Handysymbol die wirksame Seitenneigung. Der weiße Punkt rechts folgt dem Vor- und Zurücklehnen. Beides dient der Gewichtsverlagerung. Der Stick bleibt zum Lenken frei. Beim Absteigen, Pausieren und bei fehlendem Sensorsignal verschwindet die Skala.

## 0.12 · Zuchtinsel, Steuerung und Audio 2.0

- **Meine Insel**. Ziehe die Trennleiste, um zwischen großer 3D-Ansicht und mehr Platz für die Herde zu wechseln. Drehen und Zoomen funktionieren auf der Szene. Wähle Familie oder Einzeltier, suche eine Nummer oder einen Namen und markiere Favoriten. Die Liste lässt sich unter anderem nach Alter, Generation, Ausdauer und Balance filtern oder sortieren.
- **Zucht**. Vergleiche zwei zuchtreife Tiere und die Prognose für den Nachwuchs. Die Empfehlung bezieht sich auf ein Ziel und die bekannten Vorfahren. Erst die bestätigte Wahl bestimmt die Paarung. Eine erfolgreiche Rettung bringt ein Jungtier. Ansehen, ein Fehlversuch oder Neuladen erzeugen kein weiteres Tier.
- **Erfolge**. Im Profil des Reittiers stehen die persönlichen Bestzeiten pro Strecke, Lenkhilfe und Prüfung. In der 3D-Ansicht tragen Tiere mit Zeit eine Rosette. Profi-Zeiten brauchen vier von fünf Treffern. Kontrollpunkt-Neustarts zählen nicht. Alte Geisterzeiten ohne eindeutiges Reittier bleiben als Streckenrekorde erhalten.
- **Handy**. Mit Lenkhilfe gibt die horizontale Stickposition die Spur vor. Zum Wechseln kurz auf die gewünschte Seite ziehen, zum Zentrieren die Mitte antippen. Im freien Modus lenkst du direkt. Der Reiter balanciert mit, die Neigung lässt sich bewusst einschalten. Freie Fläche ziehen dreht die Kamera, die Zieltaste zentriert sie. Antippen beruhigt das Jungtier. Rechts liegen Aufstehen, Sprung und Sprint. Die Aufstehansicht lässt manuelle Blickwinkel in Ruhe. Die Fracht sitzt mit zwei Riemen seitlich am Sattel.
- **Controller und PC**. Standardbelegung mit linkem und rechtem Stick, A für Sprung, X für Aufstehen, B für Sprint und R3 zum Zentrieren. Am Rechner lenken A/D, W/S ändern das Tempo. Links ziehen verlagert das Gewicht. Rechts ziehen dreht die Kamera. R zentriert.
- **Musik**. In den Toneinstellungen stehen Auto, Streckenmusik, Herz der Herde und Restlicht zur Wahl. Auto spielt im Profi-Modus das TTK-Instrumental Restlicht. Mondlicht verwendet eigene Streckenfassungen. Der Wechsel zwischen 84, 96, 108, 120, 132, 144 und 150 BPM liegt auf dem Schlag. Die App lädt fertig bearbeitete Musikschleifen bei Bedarf von dieser Website. Beim Start ohne Audio, bei verzögertem Download oder unterbrochener Verbindung bleibt das Spiel bedienbar.
- **Stimmen**. Die Hörprobe zeigt, wer die Rufmelodie und wer die Klangfarbe weitergegeben hat. Die Tonhöhe kombiniert beide. Jungtiere und ausgewachsene Tiere nutzen eigene Aufnahmen. Das Geburtenprotokoll und der Startwert bestimmen die Stimme dauerhaft. Keine Mikrofonfreigabe und kein externer Dienst im Spiel.

### Was vererbt wird

Eltern, Grundwerte, Farbprofil und Stimme gehören zur Geburt. Wachstum, Vertrauen, Pflege und Spielerfahrung sind eine eigene Ebene. Eine gemessene Zeit gehört zum gerittenen Tier und zur gewählten Prüfung. Sie verändert weder dessen Grundwerte noch die seiner Kinder. Die hier verwendeten Spielzuchtwerte sind ein vereinfachtes Rechenmodell. Ein umfassendes Trainingstagebuch und artübergreifende Zuchtwertschätzungen sind nicht Bestandteil dieser Fassung.

### Speicherung und Tests

Die Herde bleibt im bisherigen lokalen Profil. Favoriten und persönliche Rekorde bekommen pro Herde eigene Schlüssel. Das Beispiel mit Kivi ist getrennt. Beim Wechsel von einer Vorschau-Domain zu TTK oder auf ein anderes Gerät werden Browserdaten nicht automatisch übertragen.

Das Quellenpaket entsteht mit `python3 pack.py`. `controls12_test.gd` prüft Spurwahl, Drehung, Blickwinkel und Fracht. `audio12_test.cjs` prüft die Stimmen über 500 Startwerte und den Taktwechsel. `islandplus_test.cjs` deckt die Bedienelemente der Zuchtinsel in drei Sprachen ab. Die echte Bedienung auf einem iPhone bleibt ein eigener Praxistest.

Am Vulkan liegt ein verlassenes Nest. Nimm das Ei bei Meter 12 mit und bring es auf Miras Rücken ins Dorf beim Leuchtturm. Die Strecke ist 200 Meter lang. Am Ziel schlüpft dein nächstes Reittier.

## Zuchtbuch · Version 0.11

[Meine Herde öffnen](https://thetwokings.de/prototypes/dino-kueste/?lang=de&buch=herde) · [Kivis Familie ansehen](https://thetwokings.de/prototypes/dino-kueste/?lang=de&buch=kivi)

Unter **Meine Insel → Zuchtbuch** wählst du ein Tier. Tippe auf Eltern, Großeltern oder Nachkommen, um weitere Generationen zu erreichen. Die Zurück-Taste im Buch führt zum vorherigen Tier. Die Namen und Porträts folgen der Auswahl auf der 3D-Insel. Das eigenständige Beispiel zeigt Kivi, Seya, Liko, Saphir und Bernstein, selbst wenn du erst mit Mira beginnst. **Meine Herde** bringt dich zurück. Die Beispieldaten ändern weder deine Tiere noch dein vorgemerktes Paar. Bei fehlendem WebGL bleibt das Buch mit kleinen Porträts lesbar.

### Wie die Werte entstehen

- **Spielwert** ist die tatsächliche Ausdauer bzw. Balance dieses Tiers. **Zuchtwert** ist im Spiel der additive Beitrag eines Elterntiers zum Grundwert seines Nachwuchses gegenüber einem Vergleichstier mit 50 Punkten. Er beträgt (Spielwert − 50) / 2. Die beiden Beiträge plus 50 ergeben den Mittelwert der Eltern. Kivis 83 Ausdauer entsprechen +16,5. Es handelt sich um Spielregeln ohne statistische Zuchtwertschätzung oder erfundene Sicherheit.
- Unter **Zucht** aktualisieren die beiden Auswahllisten die Vorschau. Die Berechnung berücksichtigt den Zufallsanteil von −7,2 bis knapp +10,8, den Seltenheitsbonus von 0, 3 oder 6, offene Profi-Belohnungen sowie Rundung und Begrenzung auf 35 bis 100. Die Bereiche umfassen alle möglichen Seltenheiten. Erst **Paar wählen** speichert die Auswahl. Das nächste Ei wird dabei nicht vorab verraten. Die vorhandenen Paarungssperren bleiben aktiv. Bei einer zulässigen Paarung mit gemeinsamen bekannten Vorfahren erscheinen deren Namen.
- Aus der Geburtenfolge rekonstruiert das Spiel Farbquellen, Muster und die geerbte Variante. Die Erblinie zeigt die letzten fünf Glieder der Variantenweitergabe. Die vollständige Abstammung ist über die Eltern erreichbar. Für Wildfunde bleiben unbekannte Eltern leer. Alte Einträge, der seit 0.10 festgelegte Zufallsgenerator und das lokale Speicherformat bleiben erhalten.
- `node studbook_test.cjs` prüft die Modellwerte, Verwandtschaft, Grenzfälle und das unveränderte offene Ei. `node book_test.cjs` prüft Touch, Rotation, drei Sprachen, das Beispiel, die Paarung und den erneuten Aufruf mit simulierten Spielereignissen. `browser.cjs` öffnet zusätzlich die 3D-Insel im WebGL-Spiel.

Bei einem inzwischen geänderten Spielstand in einem anderen Tab fordert das Spiel vor dem Speichern zum Neuladen auf. Alte Wildfunde bekommen ihren festen Startwert bereits vor dem Start der 3D-Ansicht.

## Meine Insel · Version 0.10

Tippe oben links auf **Meine Insel**. Wische über die 3D-Ansicht, nutze die Pfeile oder wähle einen Namen in der Liste oben rechts. Die Insel ist eine Ansicht mit fester Kamera. Vorn steht dein ausgewählter Dino. Dahinter stehen bei einem gezüchteten Tier die Eltern. Über **Losreiten** kannst du sofort mit ihm starten. Den Link zum alten Dino-Ritt 2D findest du in den Einstellungen.

- **Dino** zeigt Werte, Generation, Farbe und Wachstum. Jedes gerettete Ei zieht als eigenes Tier mit einer festen Nummer ein. Ein Jungtier beginnt bei 25 % und wird nach drei weiteren erfolgreichen Rettungen erwachsen. Du kannst es bereits vorher in Reitgröße spielen.
- **Herde** lässt die freigeschalteten Tiere mitlaufen. Fürs Handy begleiten dich bis zu sechs Dinos gleichzeitig, größere Gruppen wechseln sich zwischen den Ritten ab. Mira läuft mit, wenn du ein anderes Tier reitest und die Herde aktiviert hast. Über **Immer mitnehmen** kannst du einen freien Platz fest vergeben. Für einen Ritt zu zweit schalte danach **Ganze Herde** aus. Ohne festes Tier reitest du dann allein. Die Begleiter bewegen sich auf eigenen Spuren und lösen keine Hindernisse aus.
- **Zucht** wählt zwei erwachsene Eltern für genau die nächste erfolgreiche Rettung. Geschwister, Halbgeschwister und direkte Vorfahren sind ausgeschlossen. Die beiden Eltern tragen zu Farbe, Ausdauer und Balance bei. Die Werte variieren leicht. Höhere Ausdauer senkt den Verbrauch beim Sprint. Bessere Balance erhöht die Rutschgrenze und beschleunigt ab 75 Punkten die Erholung. Über die Elternnamen kannst du mehrere Generationen zurückgehen. Eine verlorene Runde verbraucht die Wahl nicht.
- **Profi** schaltet auf jeder der drei Küstenstrecken eine eigene Prüfung mit fünf Stationen hinzu. Ein Treffer füllt zehn Ausdauerpunkte auf, ein Fehler kostet zwölf. Rette das Ei mit vier Treffern für ein mindestens seltenes nächstes Ei oder mit fünf Treffern für ein legendäres. Die Belohnung bleibt bis zur nächsten Rettung erhalten und lässt sich mit der Elternwahl kombinieren. Die Profi-Bestzeit erfordert mindestens vier Treffer und einen vollständigen Lauf. Normale Strecken und Profi-Prüfungen haben getrennte Bestzeiten.

| Strecke | Prüfung | Tipp |
| --- | --- | --- |
| Strand | Küstenslalom | Lenke mit kurzen Impulsen in die angezeigte Richtung und lass den Stick zum Ausrichten los. |
| Dschungel | Wurzelsprung | Spring auf das Signal. Beim Überqueren sind mindestens 20 cm Sprunghöhe nötig. Federe die Landung ab. |
| Vulkan | Glutpass | Richte dich frühzeitig am Tor aus. Halte bei Bedarf auf den letzten zehn Metern Sprint. Die Wertung verlangt mindestens 6,1 m/s an der Torlinie. |

### Speicher und Tests

Die lokale Speicherung nutzt weiterhin `ttk.coast.lastEgg.v1`. Das Feld `herd` ergänzt einen Startwert, Geburtenfolge, Auswahl und offene Belohnung. Alte Profile werden aus der gespeicherten Zahl geretteter Eier rekonstruiert. Die ersten zwei sind Saphir und Bernstein. Frühere weitere Rettungen bekommen feste eigene Merkmale und bleiben Wildfunde, weil die alte Fassung keine individuelle Abstammung erfasst hat. Für die Zucht werden nur neu ausgewählte Eltern eingetragen. Keine Synchronisation zwischen Geräten, Browsern oder Vorschau und Hauptdomain.

`herd_test.cjs` prüft alte Profile, viele Generationen, eigene Werte, Auswahl und Wiederherstellung. `island_test.cjs` prüft das Zusammenspiel von Browseroberfläche und Spielstand mit simulierten Ergebnissen. Die Godot-Tests `coat`, `caravan`, `sanctuary` und `gauntlet` prüfen Fellzeichnung, Bewegung, Kamerabild und alle drei Prüfungen mit und ohne Eingaben. `browser.cjs` startet zusätzlich das echte WebGL-Spiel.

## Ton und Touchsteuerung · Version 0.9.1

Der Ton startet beim ersten Losreiten. Über den Lautsprecher oben kannst du ihn jederzeit aus- und wieder einschalten. Das Spiel merkt sich diese Wahl und fünf Lautstärken auf deinem Gerät unter `ttk.coast.sound.v1`. Vor dem Start und in der Pause findest du unter dem Reglersymbol die Einstellungen für Gesamtlautstärke, Dino-Laute, Musik, Effekte und Umgebung.

Mit **Ton testen** hörst du eine kurze Probe, ohne dass Mira losläuft. Bei Stummschaltung heißt die Taste **Einschalten und testen**. Wenn dein Handy lautlos ist, kannst du auf unterstützten Geräten **Als Medien abspielen** ausprobieren. Dieser Modus kann andere Musik pausieren und ist anfangs ausgeschaltet.

Der Stick liegt weiter vom Displayrand entfernt. Zum vollen Lenkeinschlag reicht eine Bewegung innerhalb des Kreises. Ein kurzer Fokusverlust bei sichtbarer Touchseite unterbricht den Ritt nicht mehr. Die Pausentaste, Escape am Rechner und der Wechsel in den Hintergrund pausieren weiterhin. `data-pause-reason` am Seitenelement `body` benennt den letzten Auslöser nur im aktuellen Tab.

## Unzertrennlich · Version 0.9

Wenn es ab Meter 18 klopft, tippe zweimal kurz ins Bild. Bei etwa 95 m führt die Kamera zum Baby. Klatsch mit ihm ab, solange es winkt. Am Leuchtturm wartet nach den Niesern noch eine kleine Überraschung. Beim Wiedersehen erinnert sich dasselbe Jungtier daran.

| Weg | Freiwillige Aufgabe | So gelingt sie |
| --- | --- | --- |
| Strand | Die Fracht bergen | Bei 97 m rechts an die goldene Markierung fahren und die Kiste ins Dorf bringen. |
| Dschungel | Ein Jungtier zurückführen | Bei 68 m links neben das Jungtier fahren und bis zur Herde bei 115 m begleiten. |
| Vulkan | Dem Sturm entkommen | Vor Ablauf von 37 Sekunden bei 154 m am Kap ankommen. Früh auf der Geraden sprinten, vor dem Stamm wieder langsamer werden. |

Jeder Weg ist 200 m lang. Alle nutzen dieselbe Küste, mit eigener Fahrlinie, Vegetation und Hindernissen. Auf jedem Weg ist das Ei das Hauptziel. Die Zusatzaufgaben sind freiwillig. Im Einstellungsmenü kannst du die Tageszeit und die Anzeige des eigenen besten Laufs auswählen. Nach dem Ziel kannst du sofort mit dem Nachwuchs oder deinem bisherigen Reittier weiterreiten.

### Die 40 Änderungen

1. Strand, Dschungel und Vulkan führen über drei unterschiedliche Linien derselben Insel.
2. Lass beim ersten Buckel um 44 m genau beim Landen los. Links öffnet sich die goldene Spur am Stamm vorbei. Dort gibt es bis 82 m mehr Tempo.
3. Umstürzende Bäume, Herden, wechselnde Tide und Ereigniszeitpunkte verändern den Ritt.
4. Eine Serie von sanften Landungen belohnt dich mit Schwung. Die Anzeige „Perfekt“ ist enger getaktet als die normale Rettung.
5. Bei knapper Rettung bremsen Zeit und Musik kurz ab. Die Einstellung für reduzierte Bewegung lässt die Zeitlupe aus.
6. Ein durchscheinendes Tier zeigt die Bewegung des besten abgeschlossenen Ritts auf derselben Strecke im selben Hilfemodus. Abstand hält die eigene Figur frei. Zurückgesetzte Ritte zählen nicht als Rekord.
7. Das Küstenalbum behält automatisch ein besonderes Bild pro Ritt. Es fasst bis zu vier Fotos und bietet einen JPEG-Download. Du kannst Aufnahmen in den Einstellungen abschalten.
8. Nach einer Zusatzaufgabe, einer guten Serie oder einem beruhigten, behutsam über die Brücke getragenen Baby endet die Ankunft mit einem Freudenhüpfer. Sonst kuschelt es sich ein.
9. „Neuer Ritt“ startet direkt aus dem Ergebnis. „Mit Saphir reiten“ bzw. „Mit Bernstein reiten“ wechselt dabei das Tier.
10. Jede Strecke hat eine kleine Nebenaufgabe. Das Ei lässt sich auch nach einem verpassten Bonus retten.
11. Morgendunst, Mittag, Abendrot und Mondlicht mit bewegtem Himmel.
12. Lichtstreifen unter dem Blätterdach folgen Wind und Schatten.
13. Weiche Kontaktschatten unter Mira, ihren Füßen, dem Sattel und dem Nachwuchs.
14. Kleine Wasserperlen laufen über die Hörner.
15. Nasse, trockene und lehmige Haut unterscheiden sich in Farbe, Glanz und Oberfläche.
16. Berührte Gräser richten sich allmählich wieder auf.
17. Vögel steigen vor dem herannahenden Reittier auf.
18. Nachts leuchtet das Plankton bei Wasserkontakt.
19. Entfernte Herden grasen und ziehen weiter. Bei reduzierter Bewegung bleiben Schwärme und Wanderherden ausgeblendet.
20. Eine seitlich versetzte Kamera hält die beiden Nasen im Blick.
21. Auf der Brücke lässt sich der Rückstoß der Planken durch rechtzeitiges Loslassen nutzen.
22. Die vier Beine reagieren unabhängig auf Druck, Boden und Entlastung.
23. Mira geht vor dem Absprung in die Knie. Im freien Ritt verlängert Halten die Vorbereitung.
24. Der Schwanz liefert ein Gegenmoment und trifft Hindernisse beim Ausschwenken.
25. Wasser bildet bei der Durchfahrt eine stilisierte Bugwelle.
26. Fahrspuren im Lehm bleiben pro Strecke erhalten und verwittern. Sie beeinflussen Seitengrip und Einsinken.
27. Hände und Füße können den Fall abfangen. Der Körper rollt abhängig von Auftreffwinkel und Untergrund ab.
28. Masse und Aufprall bestimmen, ob Holz splittert, der Stamm rollt oder ein Hindernis stehen bleibt.
29. Die Nasen geben bei Berührung nach.
30. Erfolgreiche Ritte und sanfte Landungen beruhigen die Ausgleichsbewegungen des Reiters.
31. Das Ei antwortet auf zwei Tipps. Als Reittier spielt der Nachwuchs den gespeicherten Abstand mit dem Vorderfuß nach.
32. In der Nahaufnahme reagiert die Pfote auf Antippen oder B. Das Jungtier bietet sie beim Wiedersehen von selbst an.
33. Nach einem harten Aufprall nimmt Mira kurz Tempo heraus und schaut zum Korb. Aktives Beschleunigen hat Vorrang.
34. Erfolge auf der Brücke beeinflussen den Mut beim Blick in die Tiefe.
35. Ruhig über die Planken reiten, damit das Kleine weiterschläft. Dann weckt es ein Schmetterling auf der Nase.
36. Vier unterschiedliche Rufaufnahmen für Mira ergänzen die synthetischen Atem- und Reaktionsklänge.
37. Vier weitere Aufnahmen, wechselnde Tonhöhe, Pausen und die beiden Temperamente prägen die Babylaute.
38. Die Musik mischt einen eigens erzeugten Klangteppich mit einem im Browser gespielten Arrangement bei 108 BPM. Strecke, Tempo, Landungen, Gefahr, Schlaf und Finale bestimmen die Instrumente.
39. Vier Holzaufnahmen, Lederknarren und schnellere Atemzüge machen Last, Spannung und Ausdauer hörbar.
40. Beim ersten Treffen mit dem eigenen Schatten folgt auf das „Miep“ Miras Stampfer. Beim nächsten Treffen jagt das Kleine den Schatten selbst. Die projizierte Silhouette funktioniert auch auf der mobilen Grafikstufe.

### Ton, Speicher und Grenzen

Die 13 von ElevenLabs und ElevenCreative erzeugten, für die Wiedergabe bearbeiteten Tondateien liegen unter [audio](audio/manifest.json). Sie laden erst nach dem Einschalten des Tons von TTK. Die Synthese springt bei fehlenden Dateien ein. Zum Spielen ist kein externes Konto nötig. Das Spiel überträgt keine Aufnahmen, verwendet weder Mikrofon noch Gerätekamera und stellt keine Anfragen an den Audiodienst.

Spielstand, Spuren, Bestzeiten und Erinnerungsfotos bleiben im Browser auf diesem Gerät. Die Bilder liegen im separaten Schlüssel `ttk.coast.photos.v1`. Bei Speichermangel kann das Album kleiner sein. Die Geisterfahrt ist eine vereinfachte, alle 0,2 s abgetastete Darstellung. Die Sprung-, Wasser-, Körper- und Bodenmodelle sind stilisiert. Tageszeit und Strecke lassen sich vor einem neuen Ritt wechseln. Das 2D-Spiel bleibt separat.

## Erster Ritt

Im Einstieg hält Mira die gewählte Spur, federt gewöhnliche Bodenwellen ab und hilft über den Baumstamm. Lass sie in Ruhe anlaufen. Halte vor der ersten Welle bei Meter 44 „Aufstehen“ gedrückt und lass bei Grün los. Das erhält Schwung und stärkt das Vertrauen. Für den zweiten Ritt lohnt sich der trockene Rand rechts neben dem Schlamm bei Meter 85. Wähle im Menü den freien Ritt, wenn du alle Kurven selbst nehmen möchtest.

| Handlung | Handy und Tablet | Desktop |
| --- | --- | --- |
| Lenken, beschleunigen, abbremsen | Linken Kreis ziehen | A/D und W/S |
| Gewicht verlagern | Über das Bild ziehen oder vor dem Ritt „Handy neigen“ wählen | Mit linker Maustaste ziehen |
| Abfedern | „Aufstehen“ halten, beim Landen loslassen | Leertaste |
| Springen, beim Sturz festhalten | Mit Anlauf „Springen“ antippen, im Flug „Fangen“ halten | J oder F |
| Sprint | Sprint halten oder Kreis ganz nach vorn ziehen | Umschalttaste |
| Absteigen, aufsitzen | Taste über dem Steuerkreis | E |
| Mira nach dem Absteigen streicheln oder das Baby im Korb beruhigen | Kurz auf die Landschaft tippen | B oder kurzer Klick |
| Kamera | Kamerasymbol | C oder mit rechter Maustaste ziehen |
| Pause | Pausensymbol | Escape |

Die Neigung und der Ton sind freiwillig. Vor einer neuen Kalibrierung das Gerät kurz in der bequemen Spielposition halten. Im Browser bleiben Freischaltungen, Auswahl, Vertrauen, die Bindung zu jedem Jungtier, Brückenerinnerung und Einstellungen lokal gespeichert. Das Profil heißt `ttk.coast.lastEgg.v1`. Ohne verfügbaren Browserspeicher gilt der Fortschritt nur bis zum Neuladen. Keine Übernahme oder Änderung von 2D-Spielständen.

## Rückblick · Das Ei lebt bereits

Die fünf Klopfzeichen kommen bei 18, 52, 101, 149 und 161 Metern. Mira schaut zum Korb und nimmt etwas Tempo heraus. Ab Meter 69 öffnet sich die Schale ein Stück. Bei 164 Metern schaut der Nachwuchs vollständig heraus. Das Baby holt Luft und niest bei Meter 180. Mira erschrickt, das Junge klettert und der Korb schaukelt. Wer nach dem Auftauchen kurz ins Bild tippt, beruhigt es und gewinnt einmalig vier Vertrauenspunkte. Die Hilfe verzeiht das erste Erschrecken. Im freien Ritt kann ein Sprint hier zum Abwurf führen. Dann lohnt sich das Festhalten.

## Rückblick · Zwei Herzen · Version 0.8

**Kamera ausprobieren.** Wenn das Baby aus dem Korb schaut, zum Beispiel bei Meter 95, kurz auf das Kamerasymbol tippen oder C drücken. Der Ritt läuft für einige Sekunden langsamer. Das Baby winkt, schnuppert an der Linse und hinterlässt einen feuchten Abdruck. Nochmal tippen beendet die Nahaufnahme vorzeitig. Bei der Ankunft kannst du mit „Vorspulen“ oder der Leertaste das Tempo verdreifachen.

### Küste und Gestaltung

1. Miras Kopf, Nacken, Gliedmaßen und Schultern gehen weicher ineinander über.
2. Schuppen, Falten und Glanz variieren je nach Hautpartie.
3. Feuchte Augenränder und kleine Lichtreflexe geben dem Blick Tiefe.
4. Muskeln bewegen sich mit Last, Streckung und Atmung.
5. Warmes Gegenlicht, farbiges Umgebungslicht und eine wärmere Ankunftsstimmung ergänzen die Beleuchtung. Mobil bleibt das zweite Licht für das Finale reserviert.
6. Farne, Blüten, Palmwedel und Gräser reagieren auf Böen.
7. Drei Wasserfälle, Schaum und wandernde Lichtmuster beleben das Wasser.
8. Nasser Schlamm trocknet an und hinterlässt Krusten. Bei Bewegung spritzen Partikel ab.
9. Glühende Lavakanäle, Funken und flimmernde Geometrie markieren den Vulkan.
10. Die Kamera folgt verzögert, rückt an den Korb heran und zeigt im Dorf die Übergabe aus wechselnden Winkeln. Bei reduzierter Bewegung bleibt die Perspektive ruhiger.

### Kräfte und Boden

11. Trägheit, Beladung und Haftung bestimmen den Bremsweg.
12. In tiefen, tatsächlich hinterlassenen Lehmspuren sammelt sich Regenwasser, das wieder abläuft.
13. Beim Bremsen taucht die Brust ein. Beim Antritt verlagert sich die Last auf die Hinterbeine.
14. Vier Füße tasten vor dem Aufsetzen das Gelände ab und weichen Kieseln aus.
15. Seitliche Last versetzt den Sattel. Bei Entlastung gleitet er zurück.
16. Vier Riemen tragen den Korb und können einzeln nachgeben.
17. Dieselbe Böe drückt gegen Tier und Reiter und bewegt Blätter, Regen und Stoff.
18. Acht Oberflächen beeinflussen Einsinken, Gleiten, Abrollen und Aufstehen.
19. Ein junger Stamm gibt nach. Äste biegen sich und können unter wiederholter Belastung brechen.
20. Die Bewegungen des Babys ändern die Kräfte am Korb. Ein Schmetterling zieht es vor dem Kap zur Seite.

### Mira

21. Brustkorb, Bauch und Nüstern reagieren auf Anstrengung.
22. Die Augen eilen der Kopfbewegung voraus.
23. Bei Gefahr spannt Mira den Hals an, weicht aus und schaut zur Ursache.
24. Nach einem Sprint atmet sie schwerer und senkt den Kopf.
25. Das Klopfen und das Niesen lenken ihren Blick zum Korb.
26. Sie reagiert beim Streicheln mit einem Stupser, dessen Stärke vom Vertrauen abhängt.
27. Beim Abwurf schätzt Mira die Flugbahn ab und versucht, den Sattel unter den Reiter zu bringen. Zum Greifen weiterhin „Fangen“ halten.
28. Schnuppern, Reiben und Fliegenverscheuchen wechseln mit Ruhephasen.
29. Bei einem Sturz richtet sich Mira schützend zwischen Gefahr und Ei aus, soweit Tempo und Wendekreis es erlauben.
30. Ein kurzer Freudenhüpfer belohnt gelungene Rettungen.

### Das Baby

31. Nach dem Niesen wippt der Korb bei jedem Schluckauf mit.
32. Wer die Kokosnuss mitgenommen hat, sieht nach dem Regen den ersten Beißversuch und den unfreiwilligen Sitzplatz.
33. Das Baby ahmt Miras Kopfschütteln mit Verzögerung nach.
34. Bei Donner duckt es sich unter die Schale. Beruhigen und gewachsenes Vertrauen helfen.
35. Bei einer sanften Fahrt kann es auf der Brücke einschlafen.
36. In engen Kurven klammert es sich an den Rand.
37. Saphir lehnt sich neugieriger heraus. Bernstein greift früher zu und braucht bei Donner eher Trost.
38. Beide merken sich über das lokale Profil getrennt, wie behutsam sie ankamen. Der Wert beeinflusst ihr Erschrecken bei späteren Ritten. Es gibt keine Übertragung auf andere Geräte.
39. Auf den großen Anlauf zum ersten Brüllen folgt ein kleines Quieken.
40. Mira kniet sich hin und der Reiter löst die Riemen. Er trägt das offene Ei ins Nest. Dasselbe Baby klettert heraus, purzelt, läuft zu Mira und berührt ihre Nase. Erst nach den beiden Niesern wird das neue Reittier freigeschaltet.

### Prüfung der Übergabe

Der Szenentest verfolgt das aktive Jungtier in jedem Physikschritt, misst Ortswechsel und Nasenabstand und prüft auf fehlende oder doppelte Figuren. Die Kamera löst beim Blickkontakt eine vorübergehende Zeitlupe aus. Der Browsertest prüft diese Nahaufnahme, die Übergabe vor der Freischaltung, den Ritt mit dem Nachwuchs und das erneute Laden. Die Bewegungen und Kräfte sind vereinfachte, prozedurale Spielmodelle. Die Zielwerte von 30 Bildern pro Sekunde auf dem Handy und 60 auf dem Desktop müssen auf echten Geräten gemessen werden.

## Rückblick · 30 Änderungen aus Version 0.7

### Grafik und Umgebung

1. Muskelpartien von Mira spannen sich je nach Schritt und Last an.
2. Schuppen, Poren und Glanz geben der Haut Struktur.
3. Schlamm haftet an Tier und Reiter. Durch die Furt rechts zwischen Meter 58 und 74 lässt sich Dreck wieder abwaschen. Danach schüttelt sich Mira.
4. Bewegte Schatten kennzeichnen den Bodenkontakt. Auf Mobilgeräten werden vereinfachte Schatten projiziert.
5. Die Furt reagiert mit Wellen, Schaum, Bugwelle und aufgewirbeltem Sediment.
6. Gräser legen sich, Blätter fliegen auf und Äste können abbrechen.
7. Vulkanasche, Nebel und Sonnenstrahlen ändern die Sicht an der Küste.
8. Körnung und Farbunterschiede machen die Bodenarten erkennbar.
9. Zwischen Meter 62 und 130 zieht eine Regenfront über den Weg.
10. Die optionale Automatik passt die Grafik innerhalb der gewählten Qualitätsgrenze an die Bildrate an.

### Reitphysik und Last

11. Gedämpfte Gelenke koppeln Kopf, Hals, Brust, Becken und Schwanz mit der Körperbewegung.
12. Miras Schwanz wirkt als Gegengewicht und reagiert auf Stöße.
13. Jedes Bein belastet seine eigene Kontaktfläche. Sand, Lehm, Kies, Fels, Furt, Holz und ein optionaler Eisstreifen verändern den Halt.
14. Einseitige Last im Korb verlagert den Schwerpunkt. Sogar die Kokosnuss zählt.
15. Die 52 Planken der Brücke reagieren einzeln. Träger und Seile verteilen die Last bei Schäden neu.
16. Das Vor- und Zurücklehnen im Sprung beeinflusst den Landewinkel.
17. Beide Zügel können durchhängen und sich unter Zug wieder spannen.
18. Verliert ein Fuß den Halt, können die anderen drei Mira auffangen.
19. Der Ritt durch Gebüsch, gegen Äste, Stamm, Zaun oder Fels hat je nach Hindernis andere Folgen.
20. Vier Schalensektoren speichern Treffer. Wiederholte Schläge an derselben Stelle sind gefährlicher. In den Einstellungen stehen Schilf, Wolle und Daunen zur Wahl.

### Animation und Reaktion

21. Beim Sturz wirken aktive Gelenke und Griffkraft. Der Reiter kann sich zum Sattel zurückziehen.
22. Reiter und Ei behalten beim Abwurf ihren Schwung. Mira bremst und sucht den Reiter.
23. Elf Bewegungszustände umfassen unter anderem Stolpern, Ausfallschritt und Rückwärtsgang. Dafür bei geradem Lenker nach dem Anhalten etwa eine Sekunde weiterbremsen. Seitlich verlagertes Gewicht beim Bremsen löst einen Seitenschritt aus.
24. Die Beine greifen dem nächsten Bodenkontakt vor. Der aufgesetzte Fuß bleibt bis zum Abrollen verankert.
25. Arme, Hände und Finger reagieren auf Zügel, Halt, Helm und Korb.
26. Blick, Pupillen und Kopfhaltung zeigen Miras Reaktion.
27. Schal, Gurte und Helm bewegen sich verzögert mit.
28. Nach Abwürfen unterscheiden sich Abrollen, Aufrappeln, Rutschen im Schlamm und Waten im Wasser.
29. Nach dem Absteigen reagiert Mira auf Streicheln und fasst Vertrauen.
30. Auf der mittleren Spur bei Meter 31 trifft die Kokosnuss den Helm, springt in den Korb und fährt als 1,68 kg Zusatzlast mit.

## Grundlagen der ersten 3D-Fassung

1. **Frei lenken.** Einlenken, Wenden und Zurückreiten sind innerhalb des Küstenabschnitts möglich. Bei gedrückter Bremse lässt sich das Tier auf der Stelle drehen.
2. **Springen.** Anlauf, Bodenhaftung, Körperstreckung und Last bestimmen den Absprung. Die Höhe der Landefläche entscheidet über den Bodenkontakt.
3. **Aktive Federung.** Rechtzeitiges Loslassen vor oder nach dem Aufsetzen schützt das Ei. Dauerhaftes Stehen bringt keine gewertete Landung.
4. **Kurven.** Tempo und Lenkwinkel treiben den Körper nach außen. Gewichtsverlagerung nach innen entlastet die äußeren Füße.
5. **Sturz und Rettung.** Wer abrutscht, kann sich am Sattel halten oder Ei und Sitz im Flug retten. Ein vereinfachtes Gelenkmodell berechnet Fall und Bodenkontakt. Bei Fehlversuchen geht es zurück zum letzten Wegpunkt.
6. **Schwerpunkt.** Der Korb schwingt nach. Seine Beladung verändert das Aufspringen, die Last auf den Füßen und die Kippbewegung.
7. **Vier Fußkontakte.** Die Füße erfassen Untergrund und Haftung einzeln. Eine Seite kann bereits im Matsch stehen, während die andere weiter greift.
8. **Beine und Muskeln.** Gelenke folgen der Schrittlänge und dem Gelände. Bei Last ändern sich Beugung und Muskelquerschnitt.
9. **Spuren.** Die Hufe drücken die Schlammfläche ein. Die folgenden Schritte tasten diese Vertiefungen ab. Ein neuer Ritt setzt den Boden zurück.
10. **Hindernisse.** Fünf Kollisionsstellen umfassen Bäume, Fels, Zaun und Stamm. Die Brücke biegt sich, bei Überlast bricht eine Planke. Zwei Dorfbewohner reparieren die Stelle.
11. **Miras Haut.** Schuppen, Falten, Narbe und unterschiedlich gefärbte Zeichnungen entstehen direkt am 3D-Modell.
12. **Meer und Furt.** Wellen, Tiefenfarben, Lichtreflexe und Spritzer markieren den Übergang ins Wasser. In der Furt sinken Haftung und Tempo.
13. **Pflanzen.** Gras und Blattwerk weichen dem Tier aus und bewegen sich im Wind.
14. **Tageslicht.** Der Ritt führt durch Morgenlicht, wandernde Wolkenschatten und Lichtstrahlen. Über der nassen Strecke zieht Regen auf.
15. **Effekte und Leistung.** Staub, Atem, Schweiß, Tropfen und Blätter teilen sich einen festen Vorrat an Partikeln. Mobil, Standard und Ultra regeln Auflösung, Schatten, Gras und Wasserdetails.
16. **Blick.** Mira richtet Kopf und Augen auf Nest, Vulkan, Stamm oder Reiter aus.
17. **Stimmung.** Augenlider, Kopfhaltung und Bewegungen verraten unter anderem Neugier, Müdigkeit, Angst und Freude.
18. **Eigenwillen.** Ohne Anlauf verweigert Mira den Sprung. Vor der Brücke zögert sie bei zu hohem Tempo. Nach einem langen Sprint braucht sie Erholung.
19. **Vertrauen.** Wer weich landet und sich fängt, baut Vertrauen auf. Ab 80 Prozent kann das Tier im Flug mit dem Kopf helfen.
20. **Lernen.** Ein Bruch macht die nächste Überquerung vorsichtiger. Eine ruhige Passage baut die gespeicherte Angst wieder ab.

## Schale und Nachwuchs

Drei sichtbare Rissstufen zeigen Schaden durch harte Landungen und Kollisionen. Bei einem Bruch lässt sich der letzte erreichte Abschnitt mit einem intakten Ei wiederholen. Die Wegpunkte liegen bei 16, 72, 112 und 154 Metern. Bis Version 0.9.1 schlüpften abwechselnd Saphir und Bernstein. Seit 0.10 wächst mit jeder erfolgreichen Rettung die eigene Herde.

## Technik und Grenzen

Godot 4.7.2 führt im Browser `roam.gd` und `expedition.gd` in 60 festen Schritten pro Sekunde aus. `trike.gd` verwendet prozedurale Geometrie, `stunt.gd` löst die Gelenke in Teilschritten. Gelenke, Brückenlasten, Oberflächenwellen und Schalenschäden sind vereinfachte Spielmodelle. Die Haut und die Körperbewegungen werden prozedural erzeugt. Es gibt keinen freien Fußweg nach dem Absteigen. Lichtschächte, Wasserreflexe und Regen sind für WebGL stilisiert. Der Vulkan ist Teil der Inszenierung. Die 37 Sekunden am Vulkan gelten nur für das freiwillige Zusatzziel. Die Brückenreparatur ist ein lokaler Ablauf in dieser Szene.

Die separate C++17-Referenz in `core/roam.hpp` deckt Bodenhaftung, Absprung und Landestoß ab. Das ältere Paar `ride.gd` und `core/ride.hpp` bleibt als Vergleich für die vorherige Spurführung erhalten. Das Webpaket enthält nur die neue Szene. Es verwendet die geteilte Godot-Laufzeit unter `/das-wehr/` und den vorhandenen Neigungssensor des 2D-Spiels. Der letzte 2D-Stand ist in [PR 121](https://github.com/SirCollinsXI/thetwokings/pull/121) gesichert.

### Tests aus dem Spielordner

```sh
python3 core/check.py
python3 core/roam_check.py
for suite in motion world effects chick stunt trike excursion; do
  godot --headless --path . --script "${suite}_test.gd"
done
godot --headless --path . --script sight_test.gd
godot --headless --path . --script scene_test.gd
python3 pack.py
godot --headless --main-pack coast.zip --quit-after 10
```

`audio_test.cjs` prüft alle 13 Tondateien, den Ausfall der Downloads, die einzelnen Tonspuren und die Wiederaufnahme nach Unterbrechung. `controls_test.cjs` prüft den Stick in fünf Handyformaten mit simulierten Touch- und Fokusereignissen, die Hörprobe und das lokale Speichern der Tonwahl. Der Browserlauf nutzt Playwright mit Chromium und Software-WebGL. `browser.cjs` öffnet die Seite unter `BASE_URL` oder einem lokalen HTTP-Server auf Port 8080 im Repository-Stamm. Die Tests simulieren Touch und Neigung. Auf einem echten iPhone oder Tablet bleiben Bildschirmdrehung, Sensorverzögerung, Bildrate und Erwärmung getrennt zu prüfen.
