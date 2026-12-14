# Memento – verbindliche Projektregeln
Lies zuerst README.md und docs/STYLEGUIDE.md. Memento ist eine Lernapp, kein Spiel mit Lernunterbrechungen.
Erhalte Nutzerkonten, vorhandene Pakete, Bilder, Karten-IDs, Lernfortschritt und alte Spielstände. Neue Felder nur additiv; keine destruktiven Migrationen. Keine alten Spielmodule in die App importieren. Supabase-Adapter wiederverwenden; keine Secrets.
Mobile-first, echte zugängliche Controls, iOS Safe Areas, reduzierte Bewegung. Kernlernen zuerst; erst nach funktionierender Phase 1 Gamification. Dokumentiere Annahmen, prüfe Tests und Deployment getrennt. GitHub-Head vor Änderungen prüfen, keine Force-Pushes. Historischer Stand: archive/pre-learning-app-2026-12-08.

## Boss-Encounter-Qualität
Vor jeder Änderung an Bosskämpfen oder ihrer Inszenierung zusätzlich `docs/BOSS_DESIGN_STANDARD.md` lesen und die Kriterien K01–K19 anwenden. Bossmechanik, Wiedererkennung, Lernwert, Mobile-UX und QA-Evidenz sind verbindliche Abnahme-Gates; nicht getestete Kriterien bleiben gelb. Keine Freigabe als fertig, solange ein Gate nicht grün ist. Die dort vorgeschlagenen Boss-Pitches sind keine bereits beschlossenen Implementierungen.
