'use strict';

// node scripts/jarvis-review.cjs jarvis-zeitstrahl-v1
const { createHash } = require('node:crypto');
const usage = 'Aufruf: node scripts/jarvis-review.cjs <Prototyp-ID> (z. B. ttk8-v0.2)';

const fixed = [
  ['Editor & Bedienung', 'Öffne eine Vorlage, ändere sie und starte. Bleibt klar, welches Programm läuft?'],
  ['Visualisierung & Signalfluss', 'Verfolge 5 + 3. Ist die 8 in Takt 6 im Register und erst in Takt 9 am Ausgang sichtbar?'],
  ['Lernstufen', 'Finde aus dem Einstieg eine geführte Aufgabe und danach ein freies Experiment.'],
  ['Spieltransfer', 'Ändere ADD 0 im Rätsel zu ADD 7. Erkläre, warum der Dino Feld 12 erreicht.'],
  ['JARVIS-Hilfe & Sprachen', 'Provoziere ADD 16. Hilft der Hinweis in allen drei Sprachen beim Korrigieren?']
];

// Keep v1 names and membership stable. Use a new version for a different pool.
const pool = [
  ['Einstieg', 'Öffne die Seite ohne Vorwissen. Welche Aktion würdest du zuerst wählen?'],
  ['Orientierung', 'Finde den aktuellen Schritt, das nächste Ziel und den Rückweg.'],
  ['Ladezeit', 'Vergleiche bei leerem Cache die Zeit bis zur ersten bedienbaren Aktion mit der bisherigen Version.'],
  ['Fehlbedienung', 'Betätige dieselbe Aktion zweimal schnell. Bleibt der Zustand eindeutig?'],
  ['Wiedereinstieg', 'Gehe zurück und öffne die Ansicht erneut. Was bleibt erhalten, was geht verloren?'],
  ['Kleine Displays', 'Prüfe bei 320 und 390 px, ob alle Ziele erreichbar und Texte vollständig lesbar sind.'],
  ['Bewegung', 'Reduziere Animationen im System. Bleibt jeder Zustandswechsel erkennbar?'],
  ['Kontrast', 'Prüfe beide Farbschemata. Sind Auswahl und Fokus auch ohne Farbe eindeutig?'],
  ['Lesbarkeit', 'Vergrößere die Ansicht auf 200 %. Prüfe Umbrüche, Überlagerungen und abgeschnittene Texte.'],
  ['Direktlinks', 'Öffne einen kopierten Link in einem neuen Tab. Prüfe Ziel, Sprache und Rückweg.'],
  ['Feedback', 'Wähle ein Ziel. Woran erkennst du die Reaktion und den aktuellen Fokus?'],
  ['Lernkontrolle', 'Sage vor dem nächsten Takt die Wirkung voraus. Prüfe sie danach in der Anzeige.'],
  ['Fachliche Genauigkeit', 'Gleiche eine technische Erklärung mit dem Befehlssatz und einem Testlauf ab.'],
  ['Schwaches Netz', 'Drossele die Verbindung. Welche Erklärung ist vor dem vollständigen Laden nutzbar?'],
  ['Wartbarkeit', 'Ändere testweise eine Beschriftung. An wie vielen Stellen muss sie gepflegt werden?'],
  ['Spielmotivation', 'Welches konkrete Spielziel reizt nach dem ersten Erfolg zum Weitermachen?']
];

function validId(id) {
  return typeof id === 'string' && id.length <= 64 && /^[a-zA-Z0-9][a-zA-Z0-9_-]*(?:\.[a-zA-Z0-9_-]+)*$/.test(id);
}

function draw(id) {
  if (!validId(id)) throw new TypeError(usage);
  // A deterministic permutation, independent of array order and locale.
  return pool.map(item => ({
    item,
    rank: createHash('sha256').update('jarvis-v1\0' + id + '\0' + item[0]).digest()
  })).sort((a, b) => a.rank.compare(b.rank)).slice(0, 5).map(entry => [...entry.item]);
}

function form(id) {
  const extra = draw(id);
  const rows = (items, prefix) => items.map(([name, task], i) =>
    `| **${prefix}${i + 1} · ${name}** | ${task} | … | … | … |`
  ).join('\n');
  return `## JARVIS · Prüfung für \`${id}\`

Vorschau … · Stand … · Prüfdatum … · Abnahmekriterium …

F1–F5 bleiben fest. W1–W5 stammen aus ${pool.length} Kategorien. Für den Nachtest dieselbe ID und Auswahl behalten. Pro Befund eine Änderung oder eine begründete Entscheidung festhalten.

| Perspektive | Prüfauftrag | Befund | Optimierung | Nachtest mit Beleg |
|---|---|---|---|---|
${rows(fixed, 'F')}
${rows(extra, 'W')}

### Pflichtprüfungen vor dem Release

- [ ] Funktion – Soll und Ist am Abnahmekriterium vergleichen.
- [ ] DE/EN/ZH – Texte, Sprachwechsel und Links prüfen.
- [ ] Mobil und Tastatur – Aufgaben abschließen. Geräte und Simulation getrennt angeben.
- [ ] Datenschutz – Datenflüsse und lokale Speicherung auf Änderungen prüfen.
- [ ] Regression – Kerntests, bestehende Wege und betroffene GitHub-Prüfungen belegen.
- [ ] Alle zehn Perspektiven bewertet, nötige Korrekturen nachgetestet und offene Blocker geklärt.

Freigabeentscheidung mit Gründen … · Prüfnachweise …

### PDCA nach Veröffentlichung

1. **Plan** – Erwartete Wirkung und messbares Ziel …
2. **Do** – Live-Version, Datum und tatsächlich erprobter Weg …
3. **Check** – Soll, Ist und Beleg aus der Live-Prüfung …
4. **Act** – Bewährtes als Test sichern. Offene Verbesserung ins Backlog übernehmen und Folge-Issue oder Pull Request mit Abnahmekriterium verlinken …
`;
}

if (require.main === module) {
  if (process.argv.length !== 3 || !validId(process.argv[2])) {
    console.error(usage);
    process.exitCode = 2;
  } else {
    process.stdout.write(form(process.argv[2]));
  }
}

module.exports = { draw, form };
