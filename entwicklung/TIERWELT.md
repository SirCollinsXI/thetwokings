# Wilde Blutlinien · Vom ersten Kalb zur Dino-Arena

Stand 17. Dezember 2026 · [Zur Entwicklungsübersicht](https://feature-entwicklung.wuesten-bogen-app.pages.dev/entwicklung/?lang=de#blutlinien)

Morgens schaust du deiner Kuh beim Laufen zu. Mittags reitest du auf dem Pony an derselben Weide vorbei. Vom Rücken eines Flugsauriers erkennst du abends noch den Zaun, den du selbst gesetzt hast. Genau daran wollen wir die gemeinsame 3D-Welt einmal messen.

## Fünf getrennte Versuche zum Ausprobieren

| Vorschau | Was du ausprobieren kannst | Wo der Versuch endet |
| --- | --- | --- |
| [Reit- und Fluglabor v0.2](https://feature-entwicklung.wuesten-bogen-app.pages.dev/entwicklung/reitlabor/) | Pflege dein Tier und vergleiche neun Profile vom Pony bis zum Pegasus. Reicht die Ausdauer für die zweite Insel? | Früher 2D-Versuch mit optionalem lokalem Spielstand. Die einzelnen Schritte werden schematisch gezeigt. |
| [Holstein · Zuchtlabor v0.1](https://feature-entwicklung.wuesten-bogen-app.pages.dev/entwicklung/zuchtlabor/) | Wähle Eltern, ziehe Nachkommen auf und exportiere das Herdbuch. | Frühes deutsches Modell mit fiktiven Tieren, nur für die Sitzung. |
| [Holstein · Hof am Deich](https://ddaf9560.wuesten-bogen-app.pages.dev/wilde-blutlinien/hof/) | Laufe über die Weide, öffne den Stammbaum an der Kuh und vergleiche vier Bullen. Für drei Anpaarungen gibt es sieben Taler. Schafft die dritte Tochter in allen vier Kategorien mindestens 84 Punkte? | Einzelspielerrunde mit fiktiven Werten, acht Einzelmerkmalen und zwei Saisons. Neuladen startet die Runde neu. [Hof und Teststand in PR #95](https://github.com/SirCollinsXI/thetwokings/pull/95) |
| [Holstein · Die erste Zuchtprobe](https://ddaf9560.wuesten-bogen-app.pages.dev/wilde-blutlinien/) | Vergleiche Mutter, Bulle und Tochter direkt auf Karten. Wo weicht das Ergebnis von deiner Erwartung ab? | Früher Entwurf aus demselben Zuchtprojekt. Es gibt keinen gemeinsamen Herdenstand mit dem begehbaren Hof. |
| [Dino-Ritt · Küstentest](https://f04505a9.wuesten-bogen-app.pages.dev/prototypes/dino-ritt/) | Pflege und sattle Triceratops, Raptor oder T. rex. Reite zur Fahne und zurück zum Stall. Vergleiche Vertrauen und Ausdauer. | Separater 2D-Versuch mit eigenem manuellem Speicher. [Reitprobe in PR #98](https://github.com/SirCollinsXI/thetwokings/pull/98) |

Die folgenden Abschnitte beschreiben den Ausbau. Ein gemeinsamer Spielstand, 3D-Reiten in dieser Welt, Pferdeinseln, Flug und Duelle mit selbst gezüchteten Dinos sind noch offen.

## Zuerst der Holstein-Hof

Die erste Entscheidung soll schon an der laufenden Kuh verständlich sein. Du siehst eine Auffälligkeit am Fundament. Ein Bulle verspricht eine deutliche Verbesserung. Im Stammbaum findest du aber einen nahen gemeinsamen Vorfahren. Ist eine andere Linie die bessere Wahl?

Das Herdbuch soll Abstammung, Anpaarung, Trächtigkeit, Kalbung, Aufzucht und Laktationen zusammenhalten. Milchmenge, Fett, Eiweiß, Gesundheit und Fruchtbarkeit ergänzen die Geschichte des Tiers. Drei Ansichten beantworten jeweils eine andere Frage.

| Ansicht | Was sie zeigen soll |
| --- | --- |
| Sichtbare Merkmale | Wie verlaufen Rücken und Beine? Wie ist das Euter aufgehängt? Sind die vier Striche richtig platziert und nach unten gerichtet? Seiten-, Vorder- und Rückansicht sowie der Gang müssen zur Beschreibung passen. |
| Geschätzte Zuchtwerte | Welche Anlagen könnte ein Elternteil weitergeben und wie sicher ist die Prognose? Die Tochter kann anders ausfallen. |
| Einstufung | Wie fällt die tatsächliche Beurteilung einer ausgewachsenen Kuh in Milchtyp, Körper, Fundament und Euter aus? Die Ergebnisse bleiben je Laktation erhalten. Kälber und Bullen bekommen keine Euternote einer erwachsenen Kuh. |

Die Zuchtprobe verwendet ein vereinfachtes Spielmodell. Vor einer Erweiterung auf 21 Einzelmerkmale müssen Bezeichnungen, Richtungen, Optima und die Darstellung am Tier fachlich geprüft werden. Der genetische Trend über Generationen und die jeweils beobachtete Leistung sollen getrennt abrufbar sein.

Im Jungzüchter-Cup geht es um Pflege, Scheren, Vorführen, Beschreiben und Rangieren. Im Typwettbewerb wird das Tier beurteilt. Wer ein Kalb hervorragend vorführt, kann also auch dann gewinnen, wenn ein anderes Tier die Kuhschau für sich entscheidet. Später könnten regionale, nationale und internationale Wettbewerbe folgen.

## Vier Inseln und der erste Ausritt

Auf zwei mittelgroßen, windigen Ponyinseln lernst du, Vertrauen aufzubauen. Die große Königsinsel vereint alle Pferderassen des Spiels. Auf der privaten Insel entstehen Stall, Koppel, Reitplatz, Futterlager und ein Anleger für Tiertransporte.

Füttern, Tränken, Striegeln und Hufpflege gehören zum Alltag. Vom Halfter über den Sattel bis zu den Packtaschen passt du die Ausrüstung der Aufgabe an. Für die Zucht werden Herkunft, Rassenanteile, Farbe, Körperbau und Temperament interessant. Pferderassen lassen sich kreuzen. Training und Pflege bleiben beim einzelnen Tier. Dressur, Springen, Geländerennen und Zuchtschauen verlangen unterschiedliche Fähigkeiten.

## Vom Gehege zur Kampfarena

1. **Anlocken.** Mit einer orangen Dino-Frucht führst du das Tier ins Gehege und schließt selbst das Tor. Die alte Idee mit den Pferdeäpfeln bleibt als Spielwitz erhalten. Der Regen wäscht die Tarnung wieder ab.
2. **Züchten.** Die ersten Triceratops sollen bereits in der Wildnis unterschiedliche Farben und Größen haben. Innerhalb derselben Art kannst du eine wendigere oder tragkräftigere Linie aufbauen. Enge Verwandtschaft und extreme Ausprägungen sollen Grenzen setzen.
3. **Aufsitzen.** Gewinne Vertrauen, lege den passenden Dinosattel an, reite eine Böschung hinauf, wende und steige wieder ab. Genau dein Tier bleibt an diesem Ort. Gewicht, Antritt, Bremsweg, Wendekreis und Bodenkontakt machen den Unterschied spürbar.
4. **Antreten.** Der „Supreme Champion“ einer Zuchtschau kann in der Arena verlieren. Kündigt der Gegner einen Rammstoß an, musst du zwischen Ausweichen, Schutz und Konter entscheiden. Ausdauer, Erholung und die jeweilige Art beeinflussen die nächste Runde. Ein größeres Tier soll dank Gewichtsklassen keinen automatischen Sieg bekommen. Die Kondition erholt sich nach dem Duell. Dauerhafte Verletzungen sind ausgeschlossen.

Später könnten Raptor, T. rex und Ankylosaurus mit eigenen Techniken dazukommen. Teamduelle mit drei Tieren pro Seite, Arenaleiter und private Partien sind weitere Vorschläge. Ranglisten für Arena, Zuchtschauen und Reitturniere bleiben getrennt. Der frühere Rex-Bosskampf in „Das Wehr“ hat einen anderen Ablauf.

## Flug, Bauen und gemeinsamer Besitz

Flugsattel, Ausdauerreserve und sichere Landeflächen gehören zur Flugidee. Der erste Flug führt vom Hof über die Küste und wieder zurück. Später könnten Luftpost, Rennen und Wolkeninseln folgen. Einhorn, Pegasus und ein geflügeltes Einhorn gehören in einen eigenen Fantasiezweig.

Für den ersten gemeinsamen 3D-Versuch sind Hafen, Boot, zwei unterscheidbare Triceratops, ein Hang mit Kurve und eine kleine Küstenarena vorgesehen. Eine verschiebbare Kiste und eine zerstörbare Testwand zeigen, wie sich Gewicht und Kollisionen auswirken. Beobachte beim Ritt, ob die Füße am Boden bleiben, und beim Rückflug, ob die gebauten Wege wiederzuerkennen sind. Leistung und Nachladen auf echten Geräten bleiben zu prüfen.

Der eigene Hof soll allein funktionieren. Später kommen Besuche, verteilte Stallarbeit, gemeinsam verwaltete Grundstücke und Handel hinzu. Beim privaten Tausch bestätigen beide Seiten. Herkunft und Titel bleiben beim Tier. Geht die Verbindung verloren, darf ein Tier weder verschwinden noch zweimal existieren.

## Woher die Ideen stammen

Diese Auswahl führt die auffindbaren Entwürfe und Gesprächsnotizen zusammen. Sie ist kein vollständiges Chatarchiv. Personen, private Bilder und echte Hofdaten bleiben außen vor.

| Zeitpunkt | Grundlage und Beitrag |
| --- | --- |
| 22. November 2026 | Frühe Dino-Insel-Idee mit der orangen Frucht, dem Gehege und dem selbst geschlossenen Tor. |
| 27. November bis 3. Dezember | Die Ideensammlung zu „Das Wehr“ beschreibt Tierarche, Schafweide, Kuhweideninsel, Milch, Käse und Tiertransport. Der damalige Arenaablauf behandelt den Rex als Boss. |
| 6. Dezember | Die Planung der Pferdeinseln und die Spezifikation „Wilde Blutlinien“ v0.1 bündeln Haltung, Zucht, Holstein-Beurteilung, Schauen und Arena. Der damalige Arbeitsauftrag und die Prüfliste trennen Versuche von Ausbauwünschen. |
| 7. Dezember | Die Ergänzung v0.2 und der Grafikentwurf beschreiben neun Reittierprofile, Sättel, Flug, Küstenarena und sichtbare Vererbung. Der damalige Testbericht dokumentiert vier Chromium-Szenarien in einem separaten 2D-Reitlabor mit simuliertem Speicher. Das war kein Test der gemeinsamen 3D-Welt. |
| 12. Dezember | Die weitere Planung verbindet Abstammung, Zucht, Reiten und taktische Kämpfe. Reit- und Fluglabor bleiben getrennte Versuche. |
| 16. und 17. Dezember | Der Projektplan priorisiert den Holstein-Hof für das gemeinsame Hauptspiel. PR #95 und PR #98 dokumentieren die hier verlinkten Einzelproben. |

### Fachartikel und Spielideen aus der Referenzliste vom 6. Dezember

Die Links geben die damalige Recherche wieder. Vor einer fachlichen Freigabe müssen die zugrunde gelegten Regeln erneut geprüft werden. Es besteht keine offizielle Zusammenarbeit mit den genannten Anbietern.

- Für Tierbeurteilung und Vererbung wurden [BRS · Exterieur](https://www.rind-schwein.de/brs-rind/exterieur-zucht.html) und [BRS · Zuchtwertschätzung](https://www.rind-schwein.de/brs-rind/zuchtwertschaetzung-2.html) gesammelt.
- Zum Aufbau eines Herdbuchs liefern [vit · NETRINDmobil](https://www.vit.de/vit-fuers-tier/vit-fuers-rind/milchleistungspruefung/unsere-produkte/netrindmobil), [LKV Niedersachsen](https://lkv-ni.de/herdenmanagement/netrindmobil-2/) und [vit · Genomisches Herdenmanagement](https://www.vit.de/vit-fuers-tier/vit-fuers-rind/genomisches-herdenmanagement) Anregungen.
- Die Notizen zum Jungzüchter-Cup verweisen auf [VOST · Ostfriesland-Cup](https://vost.de/ostfriesland-cup-2026), [Landestierbeurteilung](https://vost.de/landestierbeurteilung-2026) und [Infothek](https://vost.de/infothek).
- Zur Pferdewelt gehören [Ponys auf Shetland](https://www.shetland.org/visit/do/wildlife/ponies), [Pferde auf Sable Island](https://parks.canada.ca/pn-np/ns/sable/nature/animaux-animals/chevaux-horses) und die Spielbeispiele [Pferdezucht](https://equestrianthegame.com/news/2022/6/22/breeding-is-here) und [Vererbung](https://sites.google.com/kavalrigames.com/etghelpcenter/breeding-genetics/genetics). Die Landschaften und Spielregeln im Entwurf sind eigene Interpretationen.
