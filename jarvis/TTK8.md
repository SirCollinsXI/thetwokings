# TTK-8 · Ein virtueller Prozessor für JARVIS

## Erster Versuch

Wie kommt eine Rechnung auf den Bildschirm? Lade das Programm, gib einzelne Takte und beobachte den Akkumulator ACC und das Ausgaberegister OUT. Der Akkumulator ist der interne Rechenspeicher.

```asm
LDI 5
ADD 3
OUT
HLT
```

| Takt nach dem Ausführen | Adresse | Befehl | Maschinenbyte | ACC | OUT |
| --- | --- | --- | --- | ---: | ---: |
| 3 | 0 | LDI 5 | 0001 0101 | 5 | 0 |
| 6 | 1 | ADD 3 | 0010 0011 | 8 | 0 |
| 9 | 2 | OUT | 0100 0000 | 8 | 8 |
| 12 | 3 | HLT | 1111 0000 | 8 | 8 |

**Die Zahl 8 ist schon im sechsten Takt fertig.** Erst drei Takte später kopiert OUT die 8 in das Ausgaberegister. Ein Spiel kann diese Zahl zum Beispiel als Position auf dem Bildschirm lesen. Ändere die 3 in eine 4 und sage vor dem Start voraus, wann sich die Anzeige ändern wird.

## Der Entwurf

TTK-8 ist ein eigener, vereinfachter Prozessorentwurf in JavaScript. Wir simulieren Register, Befehle, Takte und die logischen Verknüpfungen der acht Addierstufen. Elektrische Signallaufzeiten, Transistoren und ein physischer Chip liegen außerhalb dieses Modells.

Jeder Befehl belegt ein Byte im Programmspeicher. Die oberen vier Bits bestimmen die Operation, die unteren vier enthalten den Wert oder die Sprungadresse. Bei Befehlen ohne Operand bleiben sie 0000. Der Programmspeicher enthält 16 Byte an den Adressen 0 bis 15. Freie Plätze werden mit NOP gefüllt. Der Befehlszähler PC springt nach Adresse 15 auf 0 zurück. Zum Anhalten braucht ein Programm HLT. Der Prozessor hat noch keinen separaten Datenspeicher.

| Assembler | Maschinenbyte in Hex | Wirkung |
| --- | --- | --- |
| NOP | 00 | Drei Takte verstreichen lassen |
| LDI n | 1n | Zahl n in ACC laden |
| ADD n | 2n | n zu ACC addieren |
| SUB n | 3n | n von ACC abziehen |
| OUT | 40 | ACC ins Ausgaberegister kopieren |
| JMP n | 5n | PC auf Adresse n setzen |
| JNZ n | 6n | Bei gelöschtem Zero-Flag zu n springen |
| IN | 70 | Im dritten Takt den aktuellen Eingangswert in ACC laden |
| HLT | F0 | Nach dem dritten Takt anhalten |

Im Assembler steht n als **Dezimalzahl von 0 bis 15**. Das Hexbyte für `ADD 15` ist also `2F`. Der Assembler akzeptiert pro Zeile einen Befehl in Groß- oder Kleinbuchstaben, Leerzeilen und Kommentare ab `#` oder Semikolon. Beim Zählen der Sprungadressen entfallen Kommentar- und Leerzeilen. Sprünge beziehen sich auf die Adresse im Speicher, beginnend bei 0.

### Drei Takte pro Befehl

1. **Holen.** PC zeigt auf das nächste Byte. Der Prozessor merkt die Adresse in `addr`, übernimmt das Byte in das Befehlsregister IR und zählt PC weiter.
2. **Entschlüsseln.** Der Prozessor trennt IR in Operationscode und Operand.
3. **Ausführen.** Er ändert die betroffenen Register oder hält an. Erst hier kann ein Sprung den bereits weitergezählten PC überschreiben.

Der Wert von `phase` gibt an, was der **nächste** Takt tut. 0 bedeutet Holen, 1 Entschlüsseln und 2 Ausführen. Nach HLT bleibt die Maschine stehen, auch wenn weitere Takte eintreffen.

### Die acht Volladdierer

Bit 0 hat den Wert 1, Bit 7 den Wert 128. Die Rechnung beginnt bei Bit 0. Jede Stufe verwendet ein Bit aus A, ein Bit aus B und den Übertrag der vorigen Stufe. Die acht Stufen bilden eine logische Kette innerhalb des Ausführungstakts.

```text
Zwischenwert = A XOR B
Summe        = Zwischenwert XOR Eingang
Übertrag     = (A AND B) OR (Zwischenwert AND Eingang)
```

Für ADD beginnt der erste Eingang bei 0. Für SUB werden die acht Bits von B umgekehrt und der erste Eingang auf 1 gesetzt. So berechnet die gleiche Schaltung A + (255 − B) + 1. ACC behält die acht unteren Ergebnisbits.

- **Carry** enthält den letzten Übertrag. Bei ADD bedeutet 1, dass die Summe größer als 255 war. Bei SUB bedeutet 1, dass A mindestens so groß wie B war und die Rechnung ohne Ausleihe auskam. LDI und IN löschen Carry.
- **Zero** ist 1, wenn ACC gleich 0 ist. Nach dem Zurücksetzen gilt ACC = 0, Zero = 1 und Carry = 0.
- OUT, JMP, JNZ, NOP und HLT erhalten beide Flags.

**Experiment mit der Zahlengrenze.** Führe `LDI 0`, `SUB 1`, `OUT`, `ADD 1`, `OUT`, `HLT` jeweils in eigenen Zeilen aus. Die erste Ausgabe ist 255 bei Carry = 0. Die zweite ist 0 bei Carry = 1 und Zero = 1. Damit sind die beiden Bedeutungen von Carry direkt vergleichbar.

### Zweiter Versuch mit einem Sprung

```asm
LDI 3
OUT
SUB 1
JNZ 1
HLT
```

Die Ausgaben lauten 3, 2 und 1. Beim letzten SUB fällt ACC auf 0. JNZ setzt die Ausführung dann bei HLT fort. Der letzte Ausgabewert bleibt 1, weil das Programm die Null nie ausgibt. Nach 33 Takten steht die Maschine.

## Schnittstelle und Prüfung

`core.js` stellt als klassisches Skript `TTK8` bereit. Es hat weder Uhr noch Zugriff auf die Seitenoberfläche. Auch bei einer Endlosschleife entscheidet der Aufrufer über die Anzahl der Takte.

```js
const bytes = TTK8.assemble('LDI 5\nADD 3\nOUT\nHLT');
const s = TTK8.create(bytes);
for (let t = 0; t < 12; t++) TTK8.tick(s);
console.log(s.out, s.cycles, s.halted); // 8 12 true
```

- `create(bytes)` validiert 1 bis 16 Maschinenbytes aus Array oder Uint8Array und liefert einen neuen unabhängigen Zustand mit schreibgeschützter Programmkopie.
- `tick(s, inputByte = 0)` verändert und liefert denselben Zustand. Der Eingang ist ein Byte von 0 bis 255. Die Flags und Bits sind Zahlen von 0 bis 1. `halted` ist ein Wahrheitswert.
- `add(a, b, subtract = false)` liefert `{value, carry, bits}`. Jeder Eintrag von `bits` enthält `{a, b, cin, sum, cout}`, bei SUB bereits das invertierte B-Bit. Die Reihenfolge beginnt mit Bit 0.
- `assemble(source)` erzeugt ein Array von Maschinenbytes. `disassemble(byte)` liest einen einzelnen Befehl zurück.
- Fehler haben `code` und `line`. Die Zeile beziehungsweise Byteposition beginnt bei 1. Mögliche Codes sind EMPTY, FULL, OPCODE, OPERAND, EXTRA, RANGE sowie BYTE und PHASE für ungültige Rohdaten.

Im Ordner mit den Quelldateien genügt `node --test core.test.cjs`. Die Tests prüfen unter anderem alle 256 Befehlscodierungen, alle 131.072 Kombinationen zweier Datenbytes für Addition und Subtraktion, die Überträge jeder Stufe, alle legalen Befehle mit jedem möglichen ACC-Wert, die Taktfolge, Sprünge und Eingabefehler.
