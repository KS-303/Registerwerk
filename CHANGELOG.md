# Änderungen

## Unveröffentlicht

- Windows-Testversion 0.5.0-test.2 zeigt Gerätebefehle je Ziel, manuelle Eingabe und Befehlssequenzen auf einer Seite. Offline und im Nur-Lesen-Modus ist die Vorschau verfügbar. Das Senden bleibt gesperrt.
- Beide NovoCon-S-Profile unterstützen die Vorbereitung eines FLOAT32-Werts mit manueller Wahl der Bytefolge. Vorbereitete Befehle lassen sich als inaktive Kopien in eine Schreibfolge übernehmen.

- Windows-Testversion 0.5.0-test.1 mit separatem Profil und deaktiviertem Updatekanal.

- Alle bisherigen Profile zeigen den Zugriffsstatus. Für BMS-SP3, RDQ411MB und passende VAV-Varianten gibt es eine geführte Schreibvorbereitung mit Rohwertvorschau und separater Bestätigung.
- Vaisala DMP7, DMT340 und fünf neutrale Atlas-Copco-Beispiele mit 51 vorausgewählten Lesepunkten ergänzt. Der Hauptbereich und der TX-Editor verwenden denselben Profilbestand.
- TX-Editor mit direkter Vorlagenauswahl, Messung und Steuerung, Modulbelegung, gruppiertem FC16, lokalen Referenzen, eigenen Einheiten und Strukturprüfung. Bus- und Gerätekommunikation wechseln gemeinsam. RS232 entfällt für Modbus.
- Praxisprüfung pro Punkt und freiwilliger Prüfstand mit Zählern. Keine automatische Übermittlung.
- Sitzungssicherung und Verbindungsparameter im Windows-Profil geschützt. Vertraulicher Modus, Hinweise bei Klartextexporten, neutrale IOOPT-Kopfdaten und CSV-Schutz vor Formelauswertung ergänzt.
- Windows-Paket auf freigegebene Anwendungsdateien und Geräteprofile begrenzt. Abhängigkeiten aktualisiert, Tests und Hilfetexte erweitert.

## 0.4.4 – Verständliche Update-Freigabe

- Update-Dialog nennt den tatsächlichen Sperrgrund statt pauschal eine Geräteverbindung zu melden.
- Unbearbeitete TX-Vorschau blockiert nach dem Schließen kein Update. Bearbeitete TX-Vorlagen können exportiert oder bewusst verworfen werden.

## 0.4.3 – Einheitliche Arbeitsbereiche

- Gemeinsames Kartenraster mit 18 px Abstand in allen Arbeitsbereichen und im TX-Vorlagendialog; ausgeblendete Elemente erzeugen keine Leerabstände.
- Einstellungen übersichtlich gruppiert, Karten auf gleichen Außenkanten ausgerichtet.

## 0.4.2 – Kompakte Vorlagenauswahl

- Gerätevorlagen in einem gruppierten Dropdown mit separater Ladeaktion und Tooltips.
- Einheitliche Abstände zwischen Projektkarten, zweispaltige Anordnung bei breitem Fenster und einspaltig bei schmalem Fenster.

## 0.4.1 – Sichtbarer Vorlagenkatalog

- Gerätevorlagen direkt unter „Projekte und Vorlagen“ mit Suche, Anzahl, eigenen Profilen und Aktualisierung.
- Doppelten Dateidialog entfernt; verständliche Rückmeldung beim Laden und bei gesperrtem Projektwechsel.

## 0.4.0 – Gerätevorlagen

- 19 mitgelieferte Lesevorlagen mit Herstellersuche. Neutrale Kommunikation: Slave-ID 1, 9600 Baud, 8N1; tatsächliche Geräteparameter prüfen.
- Eigener Projektordner im Benutzerprofil, dessen Dateien bei Updates erhalten bleiben.
- Projektvalidierung, Dateigrößenbegrenzung und keine projektspezifischen Verbindungsdaten in den mitgelieferten Vorlagen.

## 0.3.5 – Registerbereich und Schreibziele

- Registerbereich zeigt alle gewählten Adressen, auch ohne Antwort; bei fehlerhafter Sammelabfrage erfolgt eine Einzelprüfung.
- Schreibfolgen unterstützen einen Geräteadressbereich und eine Liste einzelner Geräteadressen; Ergebnisse enthalten die rückgelesenen Istwerte.

## 0.3.2–0.3.4 – Schreibbefehle

- Eigene Seite für Einzelbefehle und gespeicherte Schreibfolgen mit bis zu 100 Befehlen und 100 Zielgeräten.
- Nur nach Freigabe und Bestätigung; bei Fehler Stopp, keine automatischen Schreibwiederholungen, unabhängiges Rücklesen.
- Projektformat 4 speichert Schreibvorlagen, jedoch keine Freigaben, Zielbereiche oder Ausführungsergebnisse.
- Ergebnisübersicht, CSV-Export, Feldvalidierung und Tooltips.

## 0.3.1 – Telegramm-Monitor

- Tatsächlich übergebene Schreibtelegramme und empfangene Quittungen erscheinen vollständig im Monitor; CRC bei RTU, MBAP bei TCP.

## 0.3.0 – Kommunikation und Sicherheit

- Einzelne Timeouts lassen TCP-Verbindungen und Ethernet-RTU-Brücken offen; verspätete TCP-Antworten werden anhand der Transaktions-ID erkannt.
- Ethernet-RTU synchronisiert nach Störbytes, CRC-Fehlern und Echo neu. Ruhephasen begrenzen Fehlzuordnungen verspäteter Antworten.
- TCP erlaubt Unit-ID 0–255, RTU und Ethernet-RTU 1–247. Nur-Lesen erlaubt ausschließlich FC 01–04.
- Electron-Startfunktionen eingeschränkt und ASAR-Integrität aktiviert. Netzwerktransport durch automatisierte Tests abgesichert.

## 0.2.x – Windows-Oberfläche und Updates

- Kompakte Navigation, Hell/Dunkel/System, Akzentfarben, getrennte analoge und digitale Trends sowie lokale Sitzungen.
- Suche, Mehrfachaktionen, einheitliche Eingabefelder und erweiterte Hilfe.
- Portable-Ausgabe eingestellt; NSIS-Installer und kontrollierte Updates bleiben. Ab 0.2.4 keine Signaturpflicht; Prüfsumme und getrennte Bestätigungen bleiben.
- Automatische Release-Entwürfe nach erfolgreichem Windows-Build.

## 0.1.x – Grundfunktionen

- Modbus RTU, Modbus TCP und Ethernet-RTU-Brücken, Projektimport und Export, Bus-Scan, Registerabfragen und Schreibbefehle.
- TXI2.OPEN-Import und Export mit Feldauswahl, Konversionswerten, Zusätzen und Anonymisierung.
- Kommunikationsstatistik, Trendansicht, Adressprüfung und Telegramm-Monitor.
- Versionsanzeige, Updateprüfung und bewusste Installationsbestätigung.

Die vollständige Versionshistorie ist unter [GitHub Releases](https://github.com/KS-303/Registerwerk/releases) verfügbar. Aktuelle Bedienung und Grenzen stehen in [README.md](README.md) und [SECURITY.md](SECURITY.md).
