# Hinweise zur sicheren Nutzung

- Modbus TCP und Ethernet-RTU sind nicht verschlüsselt oder authentifiziert. Nur in freigegebenen Netzen und an Geräten verwenden, für die du berechtigt bist.
- **Nur-Lesen** ist standardmäßig aktiv und erlaubt nur FC 01–04. Netzwerkbefehle werden zusätzlich im Hauptprozess geprüft. Web Serial bleibt eine Renderer-Berechtigung; dies ist kein hardwareseitiger Schreibschutz.
- Schreibbefehle werden nicht automatisch wiederholt. Nach einem Timeout kann ein Befehl trotzdem ausgeführt worden sein. Vor einem neuen Versuch den Anlagenzustand prüfen.
- RTU-Antworten besitzen keine Transaktions-ID. CRC, passende Geräte-/Funktions-/Längenprüfung und Ruhephasen verringern Fehlzuordnungen, schließen sehr späte gleichartige Antworten aber nicht vollständig aus.
- Die gepackte Windows-App deaktiviert zusätzliche Node-Start- und Debug-Optionen und prüft ihr ASAR-Archiv. Das reduziert Angriffswege, schützt aber nicht vor dem Austausch der gesamten unsignierten Anwendung.
- Windows-App und Installer sind **unsigniert**. Windows kann warnen. Updates nur aus den [offiziellen Releases](https://github.com/KS-303/Registerwerk/releases) beziehen.
- Die Update-Prüfsumme erkennt Abweichungen von den Release-Metadaten, bestätigt aber keine unabhängig geprüfte Herausgeberidentität. Download und Installation erfordern getrennte Zustimmung.
- Projekt-JSON und IOOPT können Geräteinformationen, IP-Adressen oder Projektnamen enthalten. Vor dem Weitergeben prüfen. Lokale Sitzungen bleiben bei Deinstallation erhalten.

Keine Telemetrie und keine automatische Geräteverbindung. Für Bedienung und Fehlerdiagnose siehe [README.md](README.md) und die integrierte Hilfe.

## Schutz lokaler Arbeitsstände

Die Windows-Version verwendet die asynchrone [Electron-Schnittstelle safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage) für einen zufälligen Anwendungsschlüssel. Sitzung und Verbindungseinstellungen werden mit AES-256-GCM in getrennten Kontexten geschützt. Der Schlüssel verlässt den Hauptprozess nicht im Klartext. Andere Programme im gleichen Benutzerkonto können weiterhin auf Daten zugreifen.

Beim Lesen migriert die App vorhandene Sitzungen und gültige Verbindungseinstellungen aus älteren Versionen. Bei gesperrtem Speicher gibt es keine neue unverschlüsselte Sitzungssicherung. Das ursprüngliche Windows-Profil und die Schlüsseldatei erhalten. Alte defekte Dateien, Sicherungskopien und gelöschte Speicherbereiche können noch Klartext enthalten. Für die Verwaltung eigener Projekte und Backups ist der jeweilige Betreiber verantwortlich.

Im vertraulichen Modus vor Arbeitsbeginn prüfen, dass die Speicherung deaktiviert ist. Nach Arbeitsende das Projekt entladen, bevor die Sicherung wieder aktiviert wird. Die Einstellung entfernt keine bereits exportierten Dateien. Die Browserfassung ohne Desktop-Brücke hat keinen Windows-Speicherschutz.

## Weitergabe und Fehlermeldungen

- Für eine Rückmeldung zur Inbetriebnahme vorzugsweise nur die Vorschau des Prüfstands mit den Summen verwenden. Keine Adresslisten, Kundennamen, Telegramme oder Installationspfade in öffentliche Tickets kopieren.
- JSON-Projekte, CSV-Protokolle und IOOPT-Dateien enthalten lesbare Daten. Auch bei neutraler IOOPT-Struktur bleiben Funktionsname, Beschreibungen, Registerbelegung und Vorgaben potenziell vertraulich.
- Keine realen Gateway-Exporte, Zugangsdaten, Sitzungen oder privaten Namensbibliotheken versionieren. Nur synthetische Testfälle verwenden. Vor Änderungen an den mitgelieferten Profilen Dateiliste und Inhalte separat prüfen.
