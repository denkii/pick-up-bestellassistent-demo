# Lokaler Zeitplan für die Bestellsimulation

Die Web-App auf GitHub Pages läuft im Browser. Ein zeitgesteuerter Browserlauf benötigt eine geöffnete Seite. Der zusätzliche Node.js-Worker kann unabhängig vom Browser laufen, solange der Rechner und der Prozess laufen. Beide erzeugen ausschliesslich Simulationen. Es werden keine Bestellungen versendet.

## Probelauf

Node.js 18 oder neuer wird benötigt. Im entpackten Ordner `demo-app` ausführen

```powershell
node worker.cjs --init-demo
node worker.cjs --test
node worker.cjs
```

`--init-demo` legt einmalig fiktive Daten unter `automation-local/input` an. `--test` erzeugt einen Probelauf unabhängig von der Uhrzeit. Der letzte Befehl prüft jede Minute den Zeitplan. Mit Strg+C beenden. Ergebnisse stehen unter `automation-local/output`. Jeder geplante Termin wird einmal protokolliert. Ein gestoppter Lauf wird für denselben Termin nicht automatisch wiederholt. Mit `--test` kann eine erneute Prüfung simuliert werden.

## Eingaben und Regeln

- `sales.csv` enthält die TCPOS-Verkaufszeilen im Format der Testdatei. Die Datei muss durch einen abgestimmten Export laufend aktualisiert werden.
- `inventory.json` enthält je Lieferdatum und Artikelnummer geprüften, bei Lieferung nutzbaren Bestand, offene Ware, Gebinde, Lieferant, `reviewed` und `checkedAt` als ISO-Zeitpunkt. Ohne aktuelle, geprüfte Angaben stoppt der Lauf.
- `policy.json` enthält Beispielgrenzen für Einzelmenge, Gesamtmenge, Alter der Bestandsprüfung und Alter der Verkäufe sowie die Uhrzeit in Schweizer Zeit. Die Beispieltermine sind Montag für Dienstag und Donnerstag für Freitag.

Die Beispieldaten dürfen nicht für echte Bestellungen verwendet werden. Die Zuordnung der Artikel zu Lieferanten ist beispielhaft. Die Simulation prüft zudem Modellgrundlage, bekannte Lieferanten und Mengenlimits. Die CSV-Ausgabe ist ausdrücklich mit `SIMULATION` gekennzeichnet.

## Voraussetzungen für einen produktiven Anschluss

Für migrolino sind die tatsächlich verfügbare, freigegebene Bestellschnittstelle, das Format, Kunden- und Artikelnummern, Bestellfristen, Rückmeldungen und die Behandlung von Teilannahmen mit dem Anbieter abzuklären. Die öffentliche Beschreibung nennt MDE und Onlineshop. Eine direkte Bestell-API ist dort nicht dokumentiert.

Zusätzlich braucht es laufende TCPOS-Daten, verlässliche Bestände und offene Lieferungen, Regeln für Haltbarkeit und Aktionen sowie abgestimmte Mengen- und Kostenlimits. Die Integration muss vor dem produktiven Einsatz mit Testbestellungen und bestätigten Rückmeldungen geprüft werden. Für den unbeaufsichtigten Betrieb sind Betrieb, Zuständigkeiten, Überwachung und ein Verfahren für Ausnahmen festzulegen. Die Demo enthält keinen produktiven Versandadapter.
