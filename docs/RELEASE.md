# Memento – Beta-Freigabe
## Registrierung – geschlossene Beta
Die Datenbank erzwingt Einladungen durch einen BEFORE INSERT-Trigger auf auth.users. Bestehende Konten sind nicht betroffen. Keine Aktivierung des Auth-Hooks nötig; falls der frühere Hook aktiv war, prüft er nur noch vorab, der Trigger verbraucht atomar. Neue Einmalcodes ausschließlich im SQL Editor erzeugen; keine Codes in Git, öffentliche Logs oder Konfigurationsdateien:
```sql
with new_code as (select gen_random_uuid()::text as code),
inserted as (
 insert into memento_release_private.invites(code_hash,remaining,expires_at)
 select encode(sha256(convert_to(code,'UTF8')),'hex'),1,now()+interval '14 days' from new_code returning remaining
)
select code, remaining from new_code cross join inserted;
```
Pro Person einen Code ausgeben. Die Datenbank speichert nur den Hash. Ein Code ist nach erfolgreichem Anlegen des Kontos verbraucht (auch vor E-Mail-Bestätigung). Teste echte Registrierung/E-Mail; bei Ablehnung kann Supabase eine generische Datenbankfehlermeldung liefern. Standard-SMTP ist weiterhin ein eigener Engpass. Für Missbrauch über Auth-Endpoints CAPTCHA und Auth-Ratenlimits im Dashboard konfigurieren.
## Daten/Datenschutz
Verantwortlicher, Kontakt, Rechtsgrundlage, Speicherdauer, Auftragsverarbeitung, Rechte und öffentlich erreichbare Datenschutzerklärung vor Freigabe vervollständigen. Prüfen, ob Lehrmaterialien geteilt werden dürfen. Nur eigene oder freigegebene Materialien verwenden. Konto-Löschfunktion ist vorhanden. Keine persönlichen Gesundheitsdaten oder vertraulichen Fälle als Karten hochladen.
## Lasttests und Monitoring
Dashboard Usage und Datenbankgröße vor/nach Pilotwoche prüfen. Staging-Projekt für echte Paralleltests verwenden, niemals 500 simulierte Accounts auf Production erzeugen. Lokal: node --test tests/*.test.mjs und node scripts/traffic-model.mjs. Modell ist kein HTTP-Lasttest. 10/50/100/500 Nutzer mit 50 Antworten pro Tag, 20 Tagen, einem Start, 2.68 MB Paketen (kalt), 56.75 KB Altprofil und 0.1 KB Delta-Antwort. Erster Paketdownload bleibt pro Nutzer. Tatsächlicher Traffic, Kompression, Cache-Eviction, Chats und Bilder variieren. Supabase Free-Plan und Spend-Limits separat kontrollieren.
## Rollback
Frontend-Commit zurückrollen; additive DB-Funktionen und Versionen bleiben rückwärtskompatibel mit alten Clients. Keine Datenmigration löschen. Hook separat deaktivieren, falls neue Registrierungen scheitern.

## Passwortschutz und Datenschutz
Supabase Leaked Password Protection ist Pro+; keine Tarifänderung erfolgt. Memento prüft neue Passwörter in der Weboberfläche gegen Pwned Passwords. Dies kann direkte Auth-API-Registrierungen nicht verhindern. Vor öffentlicher Freigabe Auth → Password Security serverseitig Mindestlänge (12) und bei Pro Leaked Password Protection aktivieren. Vorläufige privacy.html enthält tatsächliche Funktionen und Dienstleister, ist aber keine fertige rechtliche Freigabe. Betreibername, Anschrift, Datenschutzkontakt, konkrete Fristen, DPA/Transfergarantien und Rechtsgrundlagen vervollständigen. Live-Registrierung mit eigener SMTP-Konfiguration testen.

## Sicherheitslimits
Die Liga zählt akzeptierte Antwort-Events statt clientseitiger Statistik. Limits und Downloadbudgets siehe README. Bei Ausschöpfung bleiben gespeicherte Daten erhalten. Supabase Usage kontrollieren; das selbst berechnete Budget ist kein Provider-Hardcap. Externe Bot-/DDoS-Abwehr vor dem gesamten Data/Auth-API-Gateway wäre zusätzliche Infrastruktur. Vor Ausweitung der Beta echte Lasttests in Staging. Bestehende App-Installationen aktualisieren.

## Betreiber- und Lehrpersonenrolle
Einmalige Betreiberaktivierung: Im SQL Editor nur wenn review_owner leer ist einen starken zufälligen Aktivierungscode erzeugen, dessen SHA-256-Hash und Ablauf in memento_release_private.review_activation speichern. Code vertraulich an den Betreiber geben; nach Login im Prüfbereich einlösen. Niemals Code oder persönliche Nutzer-UUID in Git speichern. Betreiber prüft Hochschulidentität (z. B. institutionelle E-Mail/öffentliche Hochschulseite) vor Rollenfreigabe. Keine automatische Prüfung von Lehrbefähigung. Vor Freigabe End-to-End-Test mit unterschiedlichen Konten: Anträge, unberechtigte Rollenvergabe, fremder Prüfauftrag, vollständige Freigabe, geändertes Paket und Rollenentzug. Datenschutzhinweise ergänzt, Betreiberangaben weiterhin offen.

Direktlink für eingeladene Lehrpersonen: https://topsoliino.github.io/mind-dungeon/beta/?view=faculty . Auch hier gilt die bestehende Einladungs- und E-Mail-Bestätigungspflicht. Keine öffentliche Freischaltung ohne Betreiberentscheidung.

## Kapazitätsfreigabe für 350 Nutzer
Vor Erweiterung der Beta: docs/CAPACITY.md durchgehen, Staging-Lasttest ausführen, Provider-Usage abgleichen, SMTP konfigurieren, Wiederherstellung aus verschlüsseltem Backup testen. Kein Lasttest gegen das Produktivprojekt. Eine erfolgreiche Migration ist keine Kapazitätszusage.

Web Push: docs/PUSH.md beachten. Vor Staging/Restore Cron deaktivieren und getrennte Dispatch-Credentials/URL konfigurieren; keine produktiven Push-Abos kopieren. Echten iPhone-Test mit installierter App und geschlossenem Browser durchführen.

## E-Mail-Bestätigung (Hosted Supabase)
Im Dashboard Authentication → URL Configuration die Site URL auf `https://topsoliino.github.io/mind-dungeon/beta/` setzen und die exakten Redirect URLs `https://topsoliino.github.io/mind-dungeon/beta/` und `https://topsoliino.github.io/mind-dungeon/beta/?view=login` zulassen. Keine Wildcards oder localhost für die produktive Beta. Standard-Bestätigungsvorlage muss `{{ .ConfirmationURL }}` verwenden (keinen hartcodierten localhost). Registrierung und erneute Bestätigung verwenden die feste Produktionsadresse mit view=login. Signup-Callback-Tokens werden auf dieser Login-Route nicht als neue Sitzung gespeichert; URL-Fragment wird entfernt. Bestehende Sitzungen bleiben erhalten. Bei bereits bestätigten Konten normal anmelden; andernfalls Bestätigung erneut senden, keinen neuen Einladungscode verbrauchen. Dashboard-Konfiguration ist keine SQL-Migration und muss vom Betreiber gesetzt und mit echter E-Mail getestet werden.
