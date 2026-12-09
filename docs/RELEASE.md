# Memento – Beta-Freigabe
## Registrierung
Der PostgreSQL-Hook public.memento_before_signup(event jsonb) ist installiert, aber nicht automatisch aktiv. Bestehende Logins bleiben unberührt. In Supabase SQL Editor einen befristeten Code erzeugen (nicht in Git speichern):
```sql
with new_code as (select gen_random_uuid()::text as code),
inserted as (
 insert into memento_release_private.invites(code_hash,remaining,expires_at)
 select encode(sha256(convert_to(code,'UTF8')),'hex'),20,now()+interval '14 days' from new_code returning remaining
)
select code, remaining from new_code cross join inserted;
```
Danach Authentication → Hooks → Before User Created → Postgres-Funktion public.memento_before_signup aktivieren. Mit frischem Testkonto gültigen und ungültigen Code prüfen. Code hat begrenzte Verwendungen, wird nicht im Repository gespeichert. Hook kann bei abgebrochener Registrierung bereits einen Platz verbrauchen; neue Codes lassen sich erzeugen. Das Eingabefeld ist vorhanden, aber ohne aktivierten Hook gibt es KEINE echte Einladungsbeschränkung. Standard-SMTP ist für einen öffentlichen Beta-Test nicht ausreichend; eigenen SMTP-Anbieter konfigurieren und Bestätigungsmails testen.
## Daten/Datenschutz
Verantwortlicher, Kontakt, Rechtsgrundlage, Speicherdauer, Auftragsverarbeitung, Rechte und öffentlich erreichbare Datenschutzerklärung vor Freigabe vervollständigen. Prüfen, ob Lehrmaterialien geteilt werden dürfen. Nur eigene oder freigegebene Materialien verwenden. Konto-Löschfunktion ist vorhanden. Keine persönlichen Gesundheitsdaten oder vertraulichen Fälle als Karten hochladen.
## Lasttests und Monitoring
Dashboard Usage und Datenbankgröße vor/nach Pilotwoche prüfen. Staging-Projekt für echte Paralleltests verwenden, niemals 500 simulierte Accounts auf Production erzeugen. Lokal: node --test tests/*.test.mjs und node scripts/traffic-model.mjs. Modell ist kein HTTP-Lasttest. 10/50/100/500 Nutzer mit 50 Antworten pro Tag, 20 Tagen, einem Start, 2.68 MB Paketen (kalt), 56.75 KB Altprofil und 0.1 KB Delta-Antwort. Erster Paketdownload bleibt pro Nutzer. Tatsächlicher Traffic, Kompression, Cache-Eviction, Chats und Bilder variieren. Supabase Free-Plan und Spend-Limits separat kontrollieren.
## Rollback
Frontend-Commit zurückrollen; additive DB-Funktionen und Versionen bleiben rückwärtskompatibel mit alten Clients. Keine Datenmigration löschen. Hook separat deaktivieren, falls neue Registrierungen scheitern.

## Passwortschutz und Datenschutz
Supabase Leaked Password Protection ist Pro+; keine Tarifänderung erfolgt. Memento prüft neue Passwörter in der Weboberfläche gegen Pwned Passwords. Dies kann direkte Auth-API-Registrierungen nicht verhindern. Vor öffentlicher Freigabe Auth → Password Security serverseitig Mindestlänge (12) und bei Pro Leaked Password Protection aktivieren. Vorläufige privacy.html enthält tatsächliche Funktionen und Dienstleister, ist aber keine fertige rechtliche Freigabe. Betreibername, Anschrift, Datenschutzkontakt, konkrete Fristen, DPA/Transfergarantien und Rechtsgrundlagen vervollständigen. Live-Registrierung mit eigener SMTP-Konfiguration testen.
