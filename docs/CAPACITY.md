# Memento – Kapazitätsfreigabe
Ziel: 350 monatlich aktive Nutzer, 100 gleichzeitig lernende Personen im normalen Betrieb, 350 als Stresstest. Keine zugesicherte Kapazität ohne gemessenen Lasttest.
## Staging
Separates Supabase-Projekt mit denselben Migrationen und Testpaketen einrichten. Für Testkonten dedizierte kontrollierte Anmeldung verwenden; Einladungen und Auth-Ratenlimits respektieren, keine echten Studierendendaten kopieren. Profile müssen mit loadtest- beginnen. Tokens ausschließlich in einer privaten lokalen JSON-Datei [ {"access_token":"..."} ] ablegen. Keine Service-Role-Schlüssel, Tokens, Testdaten oder Backups in Git. Zugangstokens bei Ablauf erneuern.
```sh
export STAGING_URL=https://YOUR_STAGING_REF.supabase.co
export CONFIRM_STAGING_REF=YOUR_STAGING_REF
export STAGING_PUBLISHABLE_KEY=YOUR_STAGING_KEY
export STAGING_ACCOUNTS_FILE=/private/path/staging-tokens.json
node scripts/staging-load.mjs
STAGING_WRITE=yes node scripts/staging-load.mjs
```
Node 20+. 25/50/100/200/350 Clients, standardmäßig 120s je Stufe, ca. 15s pro Vorgang. Erst Read-Test, dann Write-Test mit separaten Testprofilen; STAGING_COLD_PACKS=yes lädt zusätzlich vorhandene Testpakete beim Start. LEVELS, DURATION_SECONDS, PACE_SECONDS konfigurierbar; bricht bei Fehlern ab. Ausgabe JSON pro Stufe: p50/p95/p99, Requests/s, Fehler, Statuscodes, Bytes. Keine tatsächliche HTTP-Lastmessung erfolgt, solange kein Staging-Projekt und Tokens vorliegen. Zusätzlich gleichzeitigen Prüfungsabschluss, kalte Starts, lange Lernprofile, große Pakete, Chat und Freigabe prüfen. Zielwerte als Freigabekriterien: <1% Fehler (keine unerwarteten 429/5xx), p95 Antwort-Save <750ms, Bootstrap <1500ms bei warmem Cache; keine verlorenen Antworten oder CAS-Fehler bei einem Gerät; 350er Stress darf nicht Daten beschädigen.
## Monitoring
Betreiber → Fachliche Prüfung → Betrieb & Auslastung. Aggregierte Live-Werte. Sign-ins 30d sind keine offiziellen MAU, gewertete Lernende sind Untergrenze aller Nutzer, Verbindungen keine gleichzeitigen User. Provider-Dashboard Usage/Database Reports ergänzen. 3 GB eigenes kontrolliertes Monatsbudget bleibt, Warnschwelle 80%. 500 MB Free-DB-Richtwert, spätestens bei 70–80% Speicher prüfen. Kein absolutes Bandbreitenlimit. Für identische Pakete wird nur der gemeinsame Inhalt gespeichert; individuelle Inhalte, offene Angebots-Snapshots, Indizes, MVCC, Auditdaten und Lernprofile benötigen weiter Speicher. Cold-Cache-Downloads bleiben je Gerät nötig.
## Backups
Vor Pilot und Migrationen verschlüsselten privaten vollständigen DB-Dump mit Supabase CLI und sicheren DB-Zugangsdaten nach aktueller offizieller Backup-Dokumentation erstellen. Auth-Daten, private Schemas, Referenzen, pack_blobs, Reviews und Progress gehören zusammen; keine öffentliche Ablage. Separates Restore-Projekt verwenden und Wiederherstellung von Login, Paketinhalt und Lernstand testen. Free-Plan nicht als garantierte automatische tägliche Sicherung behandeln. Dokumentierte Schritte ersetzen kein durchgeführtes Backup; keine Zugangsdaten/Backup-Dumps im Repo. https://supabase.com/docs/guides/platform/backups
## SMTP
Eigener SMTP-Provider in Supabase Auth konfigurieren (verifizierte Absenderdomain, SPF/DKIM/DMARC, sichere Zugangsdaten nur im Dashboard). Versandlimit und Bestätigungslink für 350 Einladungen prüfen, Registrierungen gestaffelt durchführen. Keine Tarifänderung oder SMTP-Anbieterwahl ohne Betreiber.
## Release
GitHub Pages bleibt, cache-first App-Shell mit SW-Version. Keine User-Daten im statischen Cache. Vor Freigabe Browser-/iPhone-Test einschließlich Update aus v25, Registrierung und Offline-/Online-Wechsel. Keine verzögerten Lernantworten: sofortige atomare Sicherung bleibt. Erst nach separatem Test eine robuste dauerhafte Batch-Warteschlange entwickeln.
