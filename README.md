# Registerwerk

**Windows-Testversion 0.5.0-test.2** · Kein reguläres Release.

Das GitHub-Actions-Artefakt **Registerwerk-Windows-Ordner** vollständig entpacken und **Registerwerk Test.exe** starten. Der Test verwendet ein eigenes Windows-Profil unter `%APPDATA%\Registerwerk Test` und holt keine automatischen Updates. Die vorhandene Installation bleibt erhalten. Für einen Test mit eigenen Daten eine Projektkopie öffnen.

Modbus-Prüfwerkzeug für **Windows x64**: Datenpunkte lesen, Werte beobachten, Geräte suchen und gezielte Schreibbefehle ausführen. Unterstützt **Modbus RTU**, **Modbus TCP** und transparente **Ethernet-RTU-Brücken**, beispielsweise Waveshare RS485 TO ETH.

## Installieren und aktualisieren

1. Unter [Releases](https://github.com/KS-303/Registerwerk/releases) das Setup der gewünschten veröffentlichten Version herunterladen: `Registerwerk-Setup-<Version>-x64.exe`.
2. Setup ausführen.
3. Registerwerk über Startmenü oder Desktopverknüpfung starten.

Die installierte App kann beim Start im Hintergrund nach Updates suchen. **Download und Installation benötigen jeweils deine Zustimmung**; es gibt keinen ungefragten Neustart. Vor der Installation Verbindungen trennen und bearbeitete TX-Vorlagen exportieren oder bewusst über „Vorlage verwerfen“ schließen. Der Update-Dialog nennt den konkreten Sperrgrund; eine geschlossene, unbearbeitete TX-Vorschau blockiert kein Update. Unter Einstellungen ist die automatische Updateprüfung abschaltbar.

Versionen bis einschließlich 0.2.3 benötigen einmal ein aktuelles Setup, weil sie noch die frühere Signatursperre enthalten. Projektdateien vor einem Update als JSON sichern. Das Setup ist unsigniert; Windows kann warnen. Weitere Hinweise: [Sicherheit](SECURITY.md).

## In wenigen Schritten zum Messwert

1. **Verbindung** öffnen und RTU, Modbus TCP oder Ethernet-RTU wählen.
2. Über **Projekt → Projekt laden** eine Registerwerk-JSON öffnen oder **Datenpunkt hinzufügen** wählen.
   In der Windows-App gibt es unter **Geräte und Daten → Projekte und Vorlagen** mitgelieferte Geräteprofile.
3. Geräteadresse, Registeradresse, Funktion und Datenformat anhand der Geräteunterlage prüfen.
4. Verbindung herstellen und mit **Einmal abfragen** beginnen.
5. Bei passenden Werten **Messlauf starten** wählen. **Messlauf stoppen** beendet die Abfragen.
6. Die Konfiguration über **Projekt → Projekt exportieren** sichern.

**F1 / Hilfe** öffnet die ausführliche Offline-Anleitung. Seitenwechsel unterbrechen eine laufende Messung nicht. Die Statusleiste zeigt Verbindung und Aktivität.

## Verbindung wählen

| Verbindungsart | Angaben |
|---|---|
| RTU über USB-RS485 | COM-Port, Baudrate, Parität und Stoppbits wie am Gerät. Slave-ID **1–247**. |
| Modbus TCP | IP-Adresse/Hostname und TCP-Port, meist **502**. Unit-ID **0–255** gemäß Gerätehandbuch. |
| Ethernet-RTU-Brücke | IP-Adresse und TCP-Serverport des Gateways. Slave-ID **1–247**; serielle Parameter müssen zu Gateway und Endgerät passen. |

Für Waveshare **TCP Server** und den lokalen Listen-Port verwenden. Transparente RTU-Weiterleitung einschalten; zusätzliche Heartbeat-/Registrierungsdaten und RFC2217 dürfen den Datenstrom nicht verändern. **„Brücke aufgebaut“ bestätigt nur die TCP-Verbindung**, noch keine Kommunikation mit einem RTU-Endgerät.

RTU benötigt einen Adapter mit automatischer Senderichtungsumschaltung. Ein belegter COM-Port kann nicht gleichzeitig von einem anderen Programm genutzt werden. Für Parameteränderungen zuerst trennen. Timeout und Fehler-Wartezeit stehen unter **Erweiterte Verbindungseinstellungen**.

## Datenpunkte und Adressierung

| Feld | Bedeutung |
|---|---|
| Ein | Punkt bei Einzelabfrage und Messlauf berücksichtigen. |
| Bezeichnung | Frei wählbarer Name. |
| Gerät | Empfänger: Slave-ID bzw. Unit-ID, nicht die Registeradresse. |
| Bereich | FC 01: Coils, FC 02: diskrete Eingänge, FC 03: Holding Register, FC 04: Input Register. |
| Adresse | Register- oder Bitadresse aus der Herstellerunterlage. |
| Format | BOOL, HEX16, UINT16, INT16, UINT32, INT32 oder FLOAT32. |
| Bit | Bei BOOL aus einem Register: Bit **0–15**. Für Coils nicht nötig. |
| Faktor / Offset | `Anzeigewert = Rohwert × Faktor + Offset`. |
| Stellen | Angezeigte Nachkommastellen. |
| Wert / Rohwert / Status | Ausgewerteter Wert, empfangene Daten und Ergebnis der Abfrage. |

**Registerdetails anzeigen** blendet weitere Konfigurationsspalten ein. 32-Bit-Werte benötigen zwei Register; die Bytefolgen **ABCD, BADC, CDAB, DCBA** sind wählbar.

Unter **Messparameter und Adressierung** sind Adressbasis und Registeroffset einstellbar:

`Protokolladresse = Eingabeadresse − Basis + Registeroffset`

Basis ist 0 bei 0-basierter und 1 bei 1-basierter Eingabe. Die Prüfadresse des Bus-Scans ist immer 0-basiert. Herstellerangaben wie „4xxxx“ nicht ungeprüft als Protokolladresse verwenden.

**Alle Geräteadressen gleich** übernimmt die Geräteadresse der ersten Zeile für alle Punkte, auch später hinzugefügte. Für mehrere Geräte ausschalten. Beim Wechsel der Verbindungsart werden unzulässige IDs nicht automatisch geändert.

**Suche und Mehrfachbearbeitung** lässt sich aufklappen: Punkte filtern, rechts markieren und eine gemeinsame Aktion anwenden. Filter verändern nur die Anzeige. Zum Bearbeiten mehrerer Punkte zuerst trennen. Zeilen lassen sich duplizieren oder einzeln löschen; **Datenpunktliste leeren** entfernt nach Bestätigung alle Punkte.

## Lesen, Scan und Diagnose

- **Einmal abfragen:** Alle aktivierten Punkte einmal lesen.
- **Messlauf:** Wiederholt lesen; Pausen zwischen Punkten und Durchläufen sind einstellbar.
- **Einzelne Datenpunktfehler überspringen:** Gesunde Geräte weiter lesen, ausgefallene mit zunehmenden Pausen erneut prüfen. Ohne diese Option stoppt der Lauf beim ersten Fehler.
- **Bus Scan:** Einen gewählten Geräteadressbereich mit einstellbaren Lesefunktionen und Prüfadresse durchsuchen. Antworten und Geräteausnahmen zeigen erreichbare Teilnehmer; Ergebnisse können als Datenpunkte übernommen werden. Kein IP-Netzwerkscan.
- **Registerbereich lesen:** 1–125 zusammenhängende Register mit FC 03/04. Scheitert die Sammelanfrage, wird jede Adresse einzeln geprüft. Die Liste zeigt auch Adressen ohne Wert oder Antwort, unterscheidet 0 von fehlenden Werten und lässt sich nach der aktuellen Anfrage stoppen.
- **Statistik / Trend:** Erfolge, Timeouts, Geräteausnahmen und Antwortzeiten. Bis zu acht ausgewählte Punkte; analoge Kurven und digitale Signalzeilen getrennt. Bis zu 600 Messungen je Punkt im Arbeitsspeicher, keine Langzeitaufzeichnung.
- **Adressen prüfen:** Überlappungen anhand von Gerät, Funktion, Adressbasis, Offset und Registerbreite erkennen. Es werden keine Telegramme gesendet.
- **Telegramm-Monitor:** Gesendete/empfangene Daten und Fehler ansehen. Schreibtelegramme und Quittungen bleiben bei vielen Leseeinträgen sichtbar. USB-RTU und Ethernet-RTU zeigen die CRC, direktes Modbus TCP den MBAP-Kopf ohne CRC. **Leeren** entfernt das sichtbare Protokoll.

Ein einzelner **Timeout trennt TCP/Ethernet-RTU nicht**. TCP verwirft verspätete Antworten anhand der Transaktions-ID. Ethernet-RTU verwirft Echo, Störbytes und CRC-Fehler und wartet nach einem Timeout vor der nächsten Anfrage auf Ruhe. Der größte Wert aus 250 ms, Timeout und Fehler-Wartezeit gilt; neue Empfangsdaten verlängern die Ruhephase. Nach höchstens dreifacher Wartezeit ohne Ruhe wird ohne Senden abgebrochen.

RTU besitzt keine Transaktions-ID: Sehr späte Antworten gleicher Geräteadresse/Funktion/Länge lassen sich auch danach nicht sicher unterscheiden. Timeout passend zum Gerät einstellen. **Bus freigeben** ist nur bei serieller RTU verfügbar. Ein echter Socket-/Netzwerkfehler beendet die Verbindung; bewusst neu verbinden.

## Schreiben

**Einstellungen → Nur-Lesen** ist standardmäßig aktiv und erlaubt ausschließlich FC 01–04. Unter **Geräte und Daten → Schreibbefehle** kannst du auch offline und im Nur-Lesen-Modus Befehle vorbereiten und die Vorschau prüfen. Zum Senden verbindest du das Gerät, schaltest Nur-Lesen bewusst aus und bestätigst die Vorgabe. Eine gesperrte Vorschau erteilt keine spätere Freigabe.

- **Schreibbefehle aus Gerätevorlage** zeigt die hinterlegten Ziele je Geräteadresse. Die Liste entsteht aus den Zuordnungen der geladenen Datenpunkte. Mehrere Rückmeldungen zum selben Ziel ergeben einen Eintrag. Geänderte Register oder Skalierungen können die Zuordnung aufheben. Das Häkchen am Datenpunkt steuert die Leseabfrage.
- **Manueller Schreibbefehl** öffnet die freie Eingabe. Ein unbekanntes Schreibrecht immer anhand der Gerätedokumentation prüfen.
- **Befehlssequenzen** verwaltet eigene Folgen. **In Folge kopieren** fügt einen inaktiven, frei bearbeitbaren Entwurf hinzu und löscht die Freigabe. Die Kopie enthält Rohwerte bzw. den FLOAT32-Wert mit der gewählten Bytefolge. Sie folgt späteren Änderungen der Vorlage nicht. Vor Aktivierung die separaten Zielgeräte, Adressbasis und alle Werte prüfen.

Unterstützt werden **FC 05/06** für ein Coil/Register und **FC 15/16** für mehrere Coils/Register. Die Vorschau zeigt Adresse und Werte vor dem Senden. Coils verwenden 0/1; Register unterstützen UINT/INT16/32 und FLOAT32. Mehrere Werte mit Semikolon oder Leerzeichen trennen; bei FLOAT32 ist ein Dezimalkomma möglich. Faktor und Offset der Lesetabelle gelten nicht für Schreibwerte.

**Schreibbefehle werden genau einmal gesendet, niemals automatisch wiederholt.** Nach einem Timeout kann der Befehl trotzdem ausgeführt worden sein. Vor einem neuen Versuch den Anlagenzustand prüfen. Nach positiver Quittung wird zurückgelesen; nicht jedes Kommando-Register unterstützt das. TCP-Unit-ID 0 kann an einem Gateway Broadcast bedeuten – Geräteunterlage beachten.

## Projekte und lokale Sitzungen

**Projekt → Laden / Entladen / Exportieren** verwaltet die JSON-Konfiguration mit Datenpunkten, Verbindungseinstellungen und optionalen Gerätehinweisen. Unterstützt werden bis zu **500 Datenpunkte** und Projektversionen 1–4. Vor dem Laden oder Entladen die Verbindung trennen.

Unter **Geräte und Daten → Projekte und Vorlagen** sind 26 Profile und die eigenen Projekte getrennt aufgeführt. Die Auswahl lädt erst nach **Öffnen**. Eigene JSON-Dateien kommen bei dieser Testversion in `%APPDATA%\Registerwerk Test\Projekte`. Das Laden verbindet kein Gerät und sendet nichts.

| Profil | Was zu prüfen ist |
| --- | --- |
| BMS-SP3 mit TOP3 | Neutraler Start mit 9600 Baud und 8N2. Für die GLT alle acht Wörter gemeinsam verwenden. |
| RDQ411MB | Die FC04-Rückmeldung und der FC06-Befehl haben verschiedene Adressen. Temperaturvorgaben in °C eingeben. |
| VAV-Compact und NMV-D3 | Modbus-Variante und Sollwertquelle prüfen. Der Sollwert ist keine Stellungsrückmeldung. |
| NovoCon S | In beiden Profilen die Einheit (32788), Wortfolge (32794), Variante und Grenzen prüfen. Dann die Bytefolge wählen und einen FLOAT32-Wert für FC16 ab 33280 eingeben. |
| Vaisala DMP7 und DMT340 | Prozessdruck und Normaldruck unterscheiden. Modbus-Option, Wortfolge, Adresse und verfügbare Messgrößen abgleichen. |
| Atlas Copco | Fünf neutrale Statusbeispiele für Optimizer, Kompressor, Trockner, Stickstoffgenerator und Vakuum. Die 51 Lesepunkte sind vorausgewählt. Vor der ersten Abfrage die Zuordnung mit dem lokalen Gateway-Export abgleichen. |

Alle Profile beginnen mit Adresse 1. Die Kommunikationsparameter sind Startwerte. Die Geräteeinstellungen und den passenden Stand der Herstellerunterlagen vor der Verbindung prüfen.

### Zugriff und Praxisprüfung

Die Markierung unter der Bezeichnung öffnet die Details. **Lesen** zeigt einen Beobachtungspunkt, **Offen** eine ungeklärte Zuordnung. **Schreibbar**, **Separater Befehl** und **FC16-Gruppe** öffnen die passende Eingabehilfe. **Konfiguration** und **Service** sind Hinweise. **FC16 · prüfen** verlangt vor der Übernahme den manuellen Abgleich am Gerät. Der Filter unter **Suche und Mehrfachbearbeitung** grenzt die Auswahl ein.

1. Gerät, Register und Sollwertquelle prüfen. Der Dialog zeigt die Rohwerte vor der Übernahme.
2. Für eine Schreibprüfung bewusst **Nur-Lesen** ausschalten und das Gerät verbinden. **Zum Schreibdialog** übernimmt den Entwurf. Erst die Bestätigung sendet ihn einmal.
3. Rücklesen und tatsächliche Anlagenwirkung getrennt bewerten. Eine Leseantwort belegt die Kommunikation. Die Wirkung wird durch den Bediener als **Vor Ort bestätigt** oder **Abweichung** dokumentiert.
4. Eine manuelle Bewertung wird mit dem Projekt gespeichert. Importierte Bewertungen sind Angaben aus dieser Datei. Automatische Nachweise gelten für die laufende Sitzung. **Prüfstand** exportiert nach Vorschau nur Summen ohne Einzelwerte, Personen, Adressen oder Zeitstempel.

### Lokale Daten

Die Windows-App schützt bis zu fünf lokale Sitzungen und die gespeicherten Verbindungsparameter mit einem benutzergebundenen Schlüssel. Die Sicherung ersetzt keinen tragbaren Export. **Vertraulicher Modus** unter Einstellungen verhindert neue Sitzungssicherungen und entfernt die gemerkten Verbindungsparameter aus den aktiven Einstellungen und ihrer Sicherung. Bestehende Sitzungen bei Bedarf separat löschen. Entladen oder Deinstallieren entfernt diese Daten nicht automatisch.

**JSON, CSV und IOOPT sind lesbare Dateien.** Speicherort, Dateiname und Inhalte vor der Weitergabe prüfen. Eine Projekt-JSON kann Verbindungsdaten, Freitext, Beurteilungen und Schreibwerte enthalten. Der CSV-Export enthält Ergebnisse. Details stehen in [SECURITY.md](SECURITY.md).

## Mehrere Schreibbefehle

Unter **Geräte und Daten → Schreibbefehle → Befehlssequenzen** kannst du bis zu 100 Befehle vorbereiten und für weitere Geräte wiederverwenden.

1. Bezeichnung, FC 05/06/15/16, Registeradresse, Datentyp und Sollwert(e) eintragen. Reihenfolge mit ↑ / ↓ festlegen.
2. Gemeinsame Ziel-Geräteadresse bewusst eingeben. Sie gilt nur für die Schreibfolge.
3. **Eingaben prüfen**, Schreibfolge manuell freigeben, **Schreibfolge starten** und die vollständige Vorschau bestätigen. Die Vorschau zeigt auch die tatsächlichen Protokolladressen und Rohwerte.
4. Jeder Befehl wird einmal gesendet und unabhängig zurückgelesen. Fehler oder Timeouts stoppen die Folge. **Stoppen** beendet noch den aktuellen Befehl samt Rücklesen. Bereits ausgeführte Befehle werden nicht zurückgesetzt.
5. Für mehrere Geräte die Checkbox aktivieren und entweder Von/Bis oder eine Semikolonliste wie `1;3;20;64` wählen (maximal 100 eindeutige Geräte). Jeder Befehl wird für jedes Gerät in der Vorschau gezeigten Reihenfolge ausgeführt. Der erste Fehler stoppt den gesamten Durchlauf. Bei unklarer Ausführung zuerst den Anlagenzustand prüfen. Ergebnisse zeigen Soll und unabhängig gelesene Istwerte je Befehl und Gerät und sind als CSV exportierbar. Andere Lesedatenpunkte werden während des Schreibens nicht automatisch abgefragt.

**Rücklesen** nur bei dokumentierten reinen Schreibregistern ausschalten. Ohne Rücklesen bleibt die Ausführung ungeprüft; bei RTU FC05/06 stoppt die Folge wegen möglichem Adapter-Echo. **Verbindung ändern** für Register markieren, die beispielsweise Slave-Adresse oder Baudrate ändern. Ein solcher Befehl darf nur am Ende stehen und beendet die Folge ohne automatischen Verbindungswechsel.

Die Liste wird mit dem Projekt und der lokalen Sitzung gespeichert. Zieladresse, Freigabe und Ausführungsergebnisse werden nicht wiederhergestellt. Dateien mit Schreibbefehlen verwenden Projektformat 4 und benötigen Registerwerk ab 0.3.2. Alte Projekte bleiben lesbar.

Die Schreibvorlagen stehen auf der eigenen Seite **Schreibbefehle** unter „Geräte und Daten“. Sie sind keine zyklischen Lesedatenpunkte. Projektladen, Verbinden und Messlauf lösen niemals ihre Schreibbefehle aus. Für laufende Messungen zusätzlich normale Lesedatenpunkte anlegen.

## TX Open und IOOPT

1. **Grundlage wählen.** Unter **Export → TXI2.OPEN - Vorlage exportieren** das Projekt übernehmen, eine Gerätevorlage direkt wählen oder manuell beginnen. Eine bestehende IOOPT mit einem Gerät lässt sich ebenfalls öffnen. Das Registerwerk-Projekt bleibt beim Bearbeiten der TX-Kopie erhalten.
2. **Umfang festlegen.** Zielmodul und bereits belegte Punkte angeben. Der Editor rechnet mit 40 Punkten für TXI2-S.OPEN und 160 für TXI2.OPEN. **Nur Messung** wählt Kernpunkte oder die aktivierten Lesepunkte. **Mit Steuerung** erscheint nur bei vorbereiteten Vorgaben. Optionale Punkte einzeln ergänzen.
3. **Prüfen und exportieren.** Die Strukturprüfung prüft unter anderem Belegung, Adressen, Signaltypen, Gruppenfolge und Wertebereiche. Fehler am Punkt korrigieren. Eine abweichende Zuordnung nur nach Abgleich bewusst zulassen. Abschließend im TX Open Tool importieren und die Funktion vor Ort prüfen.

Bei **SP3** umfasst die kompakte Steuerung drei Rückmeldungen und acht zusammengehörige AO-Wörter von 1096 bis 1103. Das erste Wort erhält `/GN`, die übrigen `/G`. Die Vorgaben entsprechen Ein, Sommer, Lüfterautomatik und 20 °C mit GLT-Freigabe. Beide Reservewörter bleiben null. Diese Vorgaben vor dem Einsatz überprüfen. Wirksamen Sollwert, Betrieb und Jahreszeit über 1239, 1227 und 1229 kontrollieren. Nach Kommunikationsausfall die Freigaben 1102 und 1103 erneut prüfen.

- Der Bustyp aktualisiert beide Kommunikationsfelder. Getrennte Stoppbits bleiben möglich. RS485T und IPv4 werden in den Kommunikationsfeldern abgebildet. Geräteadresse und TCP-Ziel im TX Open Tool ergänzen.
- **Skalierung im Zielsystem einrichten.** Faktor und Offset werden nicht automatisch übertragen. Beim SP3 entspricht der Rohwert 200 einem Sollwert von 20,0 °C. Registerwerk zählt Registerbits ab 0, TX ab 1.
- AI/AO bieten physikalische Einheiten, BI/BO Zustandstexte. Beide erlauben eigene Eingaben. Unter **Exportoptionen und technische Zusätze** kann eine eigene IOOPT als lokale Referenz für Einheiten und Namen dienen. Die Auswahl gilt bis zum Schließen der App. Ohne passende Referenz wird eine neue unbekannte Einheit nach Hinweis als `---` exportiert.
- Der neutrale Export erstellt die Struktur neu. Er lässt Zieladressen, alte Kopfdaten und herstellerspezifische Zusatzfelder weg. Sichtbare Namen und Beschreibungen vor der Weitergabe prüfen. Für eine interne Kopie lässt sich der Schutz nach Bestätigung ausschalten.

## Darstellung und Hilfe

Hell, Dunkel oder Windows-Einstellung, Akzentfarben, Tabellendichte, Namensbreite und Rohwertanzeige sind einstellbar. Seitenleiste und Bedienbereiche lassen sich verkleinern bzw. einklappen. Fenster- und Darstellungseinstellungen bleiben erhalten. **Darstellung zurücksetzen** verändert keine Projekte oder Verbindungseinstellungen.

Bei Problemen mit Messwerten zuerst Geräteadresse, Funktionscode, Registeradresse, Adressbasis, Datentyp und Bytefolge prüfen. Bei Timeouts zusätzlich Verbindung, Versorgung und serielle Parameter kontrollieren. **F1** enthält weitere Erklärungen und Fehlerhilfen.

## Quellcode und Build

Der Quellcode der Oberfläche liegt in `source/`; der Desktop-Hauptprozess in `desktop/`. `npm ci` installiert die Abhängigkeiten (Node.js 24). `npm start` erzeugt die Renderer-Dateien und startet die App. `npm test` führt die Node-Tests aus, `npm run smoke` prüft die Electron-Oberfläche und `npm run build:win` erzeugt den Windows-Installer. Mit `npm run verify:package` lässt sich danach die gepackte App auf Versionsnummer, Electron-Fuses, ASAR-Integrität und mitgelieferte Vorlagen prüfen. Die erzeugten Dateien unter `renderer/` werden bei Bedarf neu erstellt; `desktop-ui.js` und `desktop.css` sind eigenständige Quelldateien.

Für neue Geräteprofile nur neutrale JSON-Dateien aus öffentlichen Gerätedaten verwenden. Die Freigabeliste in `package.json` und die Katalogtests gemeinsam pflegen. Neue JSON-Dateien werden von Git standardmäßig ignoriert. Keine Anlagenexporte, Messreihen oder private Projektdateien als Testdaten einchecken. Generierte Renderer-Dateien und Installer bleiben lokal.

## Wichtige Grenzen

Keine Telemetrie und keine automatischen Geräteverbindungen. Modbus ist unverschlüsselt und ohne Authentifizierung. Nur-Lesen ist ein Softwareschutz, keine hardwareseitige Schreibsperre. Simulationstests ersetzen keine Prüfung mit dem eigenen Gerät. Weitere Hinweise stehen in [SECURITY.md](SECURITY.md), Änderungen in [CHANGELOG.md](CHANGELOG.md).

Copyright © 2026 Kevin Schmidt. Der öffentliche Quellcode steht derzeit unter keiner Open-Source-Lizenz (`UNLICENSED`).
