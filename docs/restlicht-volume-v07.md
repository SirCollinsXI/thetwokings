# Restlicht V0.7 – Lautstärke im globalen Player

Die Startseite und wiederhergestellte Player-Links wählen den siebenminütigen, mehrsprachigen **Restlicht (Club Mix)**. Die Titelliste ist eingeklappt. Der Regler ist sofort erreichbar und steht bei einem neuen Start auf **33 %**.

## Aufnahme und Signalweg

- Die Startdatei ist [restlicht-club-mix.mp3](../music/audio/restlicht-club-mix.mp3), dieselbe Originaldatei wie bei manueller Wahl des Club Mix. Sie steht im [Katalog der neun Aufnahmen](../music/audio-manifest.json) und als Quelle im [historischen Vergleich](../music/background-manifest.json). Beide leisen Kopien bleiben ungenutzt im Bestand. Der ältere „One Light – Extended Mix“ bleibt im Archiv.
- 0 % schaltet das Signal stumm, die Zeit läuft weiter. 33 % setzt den linearen Wiedergabefaktor auf 0,33. 100 % gibt den Originalpegel innerhalb der Webseite frei. Die Lautstärke am Gerät und die wahrgenommene Lautheit hängen auch von System, Ausgabegerät und Aufnahme ab.
- Die Oberfläche steuert entweder die native Lautstärke oder einen einzigen Web-Audio-GainNode. Die native Stummschaltung spiegelt sich am Regler. Der Player erzeugt keine neue Audiodatei.
- Der Wert gehört zum Audioelement und seinem Controller. Titel, automatische Weiterschaltung, Sprache, Einklappen und interne Navigation im Overlay erhalten ihn. Kein zusätzlicher Browserspeicher. Ein vollständiges Neuladen erzeugt einen neuen Player. Der direkte Aufruf von /music/ bleibt manuell bei bisherigem Originalpegel. Beim Wechsel in das Overlay übernimmt dieses den laufenden Player samt Pegel.

## Safari und Startfreigabe

Der Player prüft [WebKits :volume-locked](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) sowie das Schreiben und Zurücklesen einer Lautstärke unter 1. Bei gesperrtem Regler verbindet er dasselbe Audioelement über eine MediaElementAudioSource mit einem GainNode und der Audioausgabe. Die Dateien bleiben auf derselben Origin. Im aufgeklappten Player ersetzt dann eine eigene Zeitleiste die nativen Steuerelemente, damit Play den Regler nicht umgehen kann.

Es gibt höchstens einen automatischen Startversuch. Wenn der Browser die Wiedergabe blockiert oder der Audiokontext noch gesperrt ist, bleibt der Titel am Anfang. „Musik starten“ weist auf Play hin. Nur eine Wiedergabeaktion kann den Start erneut anfordern. [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices#autoplay_policy) und das Audioelement bekommen diese Aktion gleichzeitig. Bleibt die Freigabe zwei Sekunden lang aus, stoppt der Versuch. Ohne nutzbare Lautstärkeregelung bleibt der Player stumm und zeigt nach Play eine Meldung.

Die bestehende Tab-Einstellung für Pause und Schließen bleibt erhalten. Bei gesperrtem Sitzungsspeicher schützt nach dem Schließen zusätzlich der URL-Parameter `music=off`. [Unterbrechungen unter iOS](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state#resuming_interrupted_play_states_in_ios_safari) durch Sperrbildschirm, App-Wechsel oder Telefonat können erneutes Play erfordern. Fortlaufende Wiedergabe gilt für Navigation innerhalb des geöffneten Overlays.

## Reproduzierbare Prüfung

Im vollständigen Checkout mit Playwright Core und Chrome gegen die Vorschau ausführen.

```sh
BASE_URL="https://<preview-host>/" CHROME="$(command -v google-chrome)" node scripts/test-music-overlay.cjs
```

Der Test prüft die Original-URL, erlaubten und blockierten Start, 0/33/100 %, Titelwahl, automatisches Weiterschalten, DE/EN/ZH, 320 und 390 px, Pause, Schließen und die Übernahme des laufenden Standalone-Players. Die Navigationsprüfung kontrolliert dasselbe Element, unveränderte Quelle, fortschreitende Zeit und ausbleibende Pause- und Ladeereignisse. [Der Zusatztest](../scripts/test-music-volume.cjs) simuliert eine wirkungslose Lautstärkeeinstellung und eine gemeldete Sperre. Audiodekodierung, Web-Audio-Knoten und Kontextunterbrechung laufen im Browser.

## Abnahme auf einem echten iPhone – noch offen

1. Gerät, iOS-Version und Audioausgabe notieren. Gerätelautstärke zunächst niedrig einstellen. Vorschau in einem neuen privaten Safari-Tab öffnen. Club Mix, 33 % und eingeklappte Liste prüfen. Bei blockiertem Autoplay einmal Play antippen.
2. Im selben Titel auf 0 %, 33 % und 100 % stellen. Bei 0 % muss Stille herrschen, bei 100 % muss derselbe Titel ohne Sprung seinen Originalpegel erreichen. Mit der manuellen Wahl im Musikbereich bei gleicher Gerätelautstärke vergleichen.
3. Auf 60 % stellen. Sprache wechseln, Comic und Lernlabor aufrufen, zurückgehen, dann Instrumental und einen Archivtitel wählen. Pegel bleibt 60 %, die Seitenwechsel unterbrechen den Titel nicht.
4. Pause drücken und Regler bewegen, navigieren und neu laden. Keine selbständige Wiedergabe. Danach Play, Display sperren und wieder entsperren. Verhalten und gegebenenfalls nötigen Tipp festhalten. Schließen und erneut die Startseite im selben Tab öffnen. Der Player bleibt geschlossen.
