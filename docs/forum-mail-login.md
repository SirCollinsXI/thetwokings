# Admin Center · Passwortlose Anmeldung per E-Mail

Diese Variante verwendet den bestehenden privaten Benachrichtigungsdienst und die Forumdatenbank. Sie ist vom Cloudflare-Access-Verfahren unabhängig. Ein Zugriff aufs Postfach genügt hier zur Anmeldung. Die Sicherheit des Postfachs ist deshalb besonders wichtig. Für das Postfach selbst empfiehlt sich ein zweiter Faktor.

## Was die Anmeldung bewirkt

Ein Aufruf der Admin-Seite löst keine Nachricht aus. Erst ein ausdrücklicher Klick nach Eingabe der hinterlegten Adresse stellt eine Anforderung. Der Benachrichtigungsdienst liest die Warteschlange planmäßig aus und kann ausschließlich die bereits für ihn bestätigte Adresse anschreiben. Er übernimmt keinen Empfänger aus dem Browser. Eine unbekannte, aber formal gültige Adresse oder eine gedrosselte Anfrage ergibt dieselbe allgemeine Antwort wie eine angenommene Anforderung.

Der achtstellige Code gilt für den anfragenden Browser bis zehn Minuten nach Anforderung. Die erfolgreiche Anmeldung verbraucht ihn und erzeugt eine eigene Sitzung für maximal eine Stunde. Fünf falsche Versuche nach dem Versand sperren den Code. Eine angenommene Ersatzanforderung im selben Browser schließt dessen vorherige Anforderung. Bei unsicherem Versandstatus wird die Sendung nicht wiederholt. Pro freigegebenem Postfach gelten mindestens 90 Sekunden Abstand, höchstens drei Anforderungen in 15 Minuten und acht in 24 Stunden. Wer schon einen Code erhalten hat, sollte ihn zunächst im selben Browser eingeben.

Im Pilotbetrieb bleiben bereits registrierte Geräte nutzbar. Neue Gerätekopplungen sind dort gesperrt. Eine gültige Mail-Sitzung hat Vorrang. Wer sich im Pilotbetrieb abmeldet, beendet auch die Gerätefreigabe dieses Browsers. Für die Abnahme ist deshalb ein separates privates Browserfenster sinnvoll.

## Einrichtung

1. Im privaten Benachrichtigungsdienst den Empfänger und seinen bestehenden Prüfwert kontrollieren. `FORUM_TO` muss in der hinterlegten Kleinschreibung genau zur bestätigten Adresse passen. `RECIPIENT_DIGEST` ist der bestehende SHA-256-Prüfwert mit dem Präfix `ttk-notice-v1/`. Keine Adressen, Prüfwerte, Codes, Sitzungen oder Cookies in öffentliche Dateien übernehmen.
2. In der Forumdatenbank `workers/forum-moderation/login.sql` anwenden. Die Migration ist wiederholbar und beginnt in der bisherigen Betriebsart `device`. Die unabhängige Cloudflare-Access-Konfiguration muss für dieses Verfahren ausgeschaltet sein. Solange keine Mail-Tabellen vorhanden sind und keine Pflichtkonfiguration gesetzt ist, bleibt der bisherige Gerätezugang erhalten.
3. Den privaten Dienst außerhalb des Webverzeichnisses mit `node scripts/build-forum-mail-worker.mjs /privat/worker.mjs /privat/mit-code.mjs` für die zusätzliche Aufgabe vorbereiten. Das Hilfsprogramm prüft die bekannte Ausgangsversion und bricht bei einer Änderung ab. Es überschreibt keine vorhandene Datei. Die Ausgabe und die unveränderten Bindungen prüfen. Den aktualisierten Dienst erst nach Freigabe mit einem zusätzlichen Minutentakt `* * * * *` bereitstellen. Die vorhandenen Auslöser für reguläre Forumsbenachrichtigungen beibehalten. Jeder Auslöser arbeitet unabhängig. Kein öffentlicher HTTP-Einstieg. Keine Protokollierung von Eingaben, Mailinhalten oder Schlüsseln.
4. Für den Pilotbetrieb in D1 `UPDATE forum_login SET mode='pilot' WHERE id=1 AND mode='device'` ausführen. Der erste reguläre Durchlauf hinterlegt den bestätigten Empfängerprüfwert. Er sendet ohne ausdrückliche Anforderung keine E-Mail. Mit `SELECT mode,recipient IS NOT NULL AS ready FROM forum_login WHERE id=1` lässt sich der Zustand prüfen, ohne den Wert selbst anzuzeigen.
5. In einem separaten Browserfenster genau eine Nachricht anfordern, den Code im selben Browser eingeben und kontrollieren, dass die Mail-Sitzung mit Ablaufzeit erscheint. Die Sitzung abmelden und den erneuten Zugriff prüfen. Keinen echten Beitrag als Schreibtest verwenden.
6. Erst nach dieser Abnahme `UPDATE forum_login SET mode='mail' WHERE id=1 AND mode='pilot' AND recipient IS NOT NULL` setzen und prüfen, dass ein reiner Geräteschlüssel keinen Zugriff mehr erhält. Optional erzwingt die Pages-Variable `FORUM_MAIL_LOGIN=required` den ausschließlichen Mail-Betrieb auch bei fehlender Tabelle. Diese Variable erst nach der Umstellung setzen.

Bei einem kontrollierten Rückweg zur Geräteanmeldung zuerst die verbliebenen Gerätefreigaben prüfen. Alte, noch gültige Einträge können wieder greifen. Ausstehende Anforderungen und aktive Mail-Sitzungen vor einer Umstellung auf `device` über die private D1-Konsole widerrufen. Eine gesetzte Pflichtvariable ist beim Rückweg zu berücksichtigen. Keine Konfigurationszeile als vermeintliche Abschaltung entfernen. Eine unvollständige oder ungültige Zeile sperrt den Zugang.

## Speicherung und Tests

Die Datenbank enthält einen festen Empfängerprüfwert, kurzlebige Prüfdaten zu Anforderungen sowie Prüfsummen der zufälligen Sitzungs- und Browserwerte. Der Code steht ausschließlich in der zugestellten Nachricht und kurzfristig im Arbeitsspeicher. Abgelaufene oder aufgebrauchte Prüfwerte werden unbrauchbar. Der aktive Dienst entfernt abgelaufene Sitzungen und räumt Anforderungsdaten nach 24 Stunden für die Versandbegrenzung auf. Bei Stilllegung die Restdaten selbst prüfen. Die Nachricht im eigenen Postfach unterliegt dessen Aufbewahrung.

```sh
node --test scripts/test-forum-mail-login.mjs
node scripts/test-forum-mail.cjs
```

Die Tests verwenden erfundene Adressen, einen lokal nachgebildeten Versand und eine Datenbank im Arbeitsspeicher. Für die Oberfläche werden Chromium und `playwright-core` benötigt. Die tatsächliche Zustellung und die Produktionskonfiguration müssen separat geprüft werden.
