# Memento UI – Styleguide v1
Duolingo-inspirierte Interaktionssprache, eigenständige Identität. Keine kopierten Marken, Figuren, Illustrationen oder Sounds. Mobile-first, freundlich, klar, kein Spielbrett-/Pergamentlook.

## Tokens
- Hintergrund #FFFFFF, Oberfläche #F5F7F6, Text #21352C, sekundär #56675E, Rahmen #DCE4DF.
- Primär #237A51, gedrückter Rand #19583A; Erfolg #237A51, Warnung #946500, Fehler #B83D49, neutral #66756D. Ampelflächen in Pastelltönen, immer Textlabel zusätzlich zur Farbe.
- Systemschrift (iOS SF), Titel 28–32 px, Abschnitt 20–24, Body 17, Meta 13–14. Keine dekorativen Displayfonts.
- 4/8/12/16/24/32 px Abstand; Kartenradius 20 px, Buttons 16 px. Primärbuttons mindestens 52 px hoch, 44 px Touchziele, 3–4 px unterer Rand für taktiles Feedback; active translateY(2px).
- Keine horizontalen Scrollflächen bei 320–430 CSS-px; max. 640 px Inhaltsbreite, Safe Areas mit env(), Tastatur und Scroll berücksichtigen. Keine Zoom-Sperre.
- Kurze Animationen 120–220 ms, keine Layoutsprünge; prefers-reduced-motion respektieren. WCAG AA Kontrast, sichtbare Fokusmarkierung, semantische Controls, aria-live für Feedback.

## Navigation und Lernflow
Unten dauerhaft Lernen / Karten / Statistik, Konto über Kopfbereich. Abenteuer und Liga erst zeigen, wenn nutzbar. Lernsession fokussiert: Fortschrittsanzeige, Frage, Antwort, Prüfen, Lösung/Erklärung, Ampelbewertung, nächste Karte. Markieren und Bearbeiten von der Karte erreichbar. Kein automatischer Wechsel vor Feedback. Fehlermeldungen klar und retry-fähig. Keine künstlichen Fortschrittswerte oder Platzhalter als echte Funktionen.
Maskottchen später eigene Silhouetten und freundliche Reaktionen; Fehler sind Lerngelegenheiten, nie Beschämung. Bosskämpfe nur optional.

## Prüfung und Kurztext
Prüfung: neutraler Timer, Fortschritt, Vor/Zurück, Abgabe mit Bestätigung. Keine Richtig/Falsch-Signale bis zur Abgabe. Ergebnis mit Punktzahl, Themenaufschlüsselung, individuellen Lösungen und Kennzeichnung manueller Bewertung. Kurztexte: Musterlösung, Kriterien-Checkboxen, Suchhinweise klar als unverbindlich kennzeichnen; keine automatische semantische Bewertung ohne echten KI-Dienst. Statistiken: echte Daten, fehlende historische Tagesdaten nicht als Null interpretieren. Pawlow bleibt App-Icon.

## Profil
Runde Profilbilder, 36 px im Konto-Button und 96 px in der Vorschau. Sechs freundliche Avatare in einem 3×2 Raster mit Rahmen, Häkchen und aria-pressed. Foto vor Speicherung anzeigen; Name und Bild gemeinsam speichern. Keine öffentliche Profilanzeige ohne gesonderte Entscheidung.

## Freunde
Vierter Tab mit Freundesliste, Anfragen, freigegebenen Paketen und Chat. Chatblasen links/rechts, gut lesbar, keine Spielmechanik. Paketaustausch zeigt Absender, Titel, Anzahl und explizite Freigabe/Annahme. Nur echte Aktionen anzeigen; Fragenduell als kurzer Zukunftshinweis ohne aktiven Button.

## Motivation
Lernen: kompakter Tagesziel-Fortschritt mit eindeutiger Kartenanzahl, Lernserie und XP. Fünfter Tab Liga: opt-in, echte Ranglistenwerte und eigener Platz, Gleichstände teilen Platz. Pawlow mit freundlicher, ermutigender Reaktion nach Antwort; Fehler nie beschämend. Kleine lokale SVG-Illustrationen, keine Änderung des App-Icons. Ruhige kurze Animation, reduced-motion respektieren. Navigation mit fünf gleich breiten Touchzielen.

## Navigation und kompakter Fragebildschirm
Fünf gleich breite Tabs mit konsistenten 24px SVG-Linienicons (Freunde: zwei Personen; Liga: Pokal), sichtbare Labels. Lernmodus ohne globalen Header: 44px Schließen/Merken/Bearbeiten-Icons, kompakter Fortschritt, 19–25px Frage, 15px Antworttext, mindestens 44px Touchziel. Single Choice: reine Antwortbuttons ohne Auswahlkreise oder Kästchen, direktes Feedback; Multiple Choice: quadratische Checkboxen und fixe Bestätigung. Keine separaten Fragetyp-Hinweise oder Sonderfarben. Prüfungs-Single-Choice zeigt Auswahl per Rahmen und Hintergrund, ohne vorzeitiges Feedback. Nach Feedback bleibt Ampel am unteren Rand erreichbar; grün bei falscher Antwort deaktiviert. Lange Inhalte niemals abschneiden. Prüfung: Auswahl bleibt revidierbar, keine unmittelbare Bewertung, kompakte einklappbare Fragenübersicht. Updates unterbrechen keine aktive Session.

## Abenteuer
Einstieg über Lernen, fünf Haupttabs bleiben. Themenpfad als vertikale Route mit verbundenen Knoten, Status zusätzlich in Text und Icon, gesperrte Abschnitte nicht klickbar. Bossillustrationen in ruhigen Pastellfarben; kompakte LP-Anzeige mit Zahlen, nicht nur Farbe, im bestehenden Fragebildschirm. Gleiche Single-/Multiple-Choice-Interaktion und Lernampel; keine Unterbrechung für Animationen. Fortschritt nach jeder gespeicherten Antwort, freiwilliges Pausieren. Niederlagen ermutigend und ohne Verlust von Lernfortschritt. Kein Zeitdruck.

## Sieben Welten
Serpentinenpfad mit gepunkteten geschwungenen Linien, zentralen tastbaren Knoten, knappen Themenlabels und größerem Boss am Ende. Sieben eindeutig unterscheidbare Pastellpaletten und passende lokale Vektordeko (Labor, Antike, Felder, Motivation, Meer, Schemata, Entwicklung). CSS-Lichtverläufe, weiche Schatten und dezenter Puls am nächsten Knoten; keine teuren WebGL-Effekte. Weltwahl bleibt sichtbar, aber gesperrte Abschnitte sind nicht startbar. Kein Einfluss auf die Lerninteraktion; kleine getönte Kampfanzeige, reduzierte Bewegung respektieren.

Aktuelle offene Welt: kompakter Paketwechsel unter dem Weltbanner, aufklappbare Auswahl und klare Warnung; erst nach expliziter Bestätigung neu starten. Abgeschlossene Welten bleiben stabil.

Konto: kompakte Datennutzungserklärung, lokaler Cache löschbar, irreversible Kontolöschung eingeklappt und erst nach Passwortbestätigung und expliziter Warnung. Keine irreführenden Aussagen zur vollständigen Offline-Verfügbarkeit oder Ende-zu-Ende-Verschlüsselung.

## Onboarding
Fünf kurze, überspringbare Tutorialseiten mit Pawlow, klaren Fortschrittsanzeigen und unverbindlicher Beispielkarte. Registrierung getrennt von Login; Name, E-Mail, Passwortbestätigung, optionaler Avatar/Foto vor Absenden. Passwortanzeige umschaltbar, Datenschutz vor Registrierung erreichbar. Bestehende Konten nicht zu Neuregistrierung zwingen.

Geschlossene Beta: Einladungscode Pflichtfeld, keine Einladungscodes im Frontend. Liga zeigt serverseitig gewertete Karten, nicht den persönlichen Wochenzähler. Bei ausgeschöpftem Zeit-/Tagesbudget keine Lernantwort verwerfen; Unterschied transparent anzeigen.

## Lebendige Welten
Je Welt fünf separate Vektor-Requisiten, über Anfang, Mitte und Ende verteilt; abhängig von der Pfadposition auf freien Randflächen, hinter Labels/Buttons und ohne Pointer-Events. Zwei ausgewählte Motive bewegen sich leicht, restliche bleiben ruhig. Pawlow zeigt nächste Station, erledigte gepunktete Segmente erhalten stärkeren Kontrast, einmalige kurze Laufanimation nach neuem Checkpoint. Mini-Pfad im kompakten Fragebildschirm, keine animierten Sperrbildschirme; CSS/SVG statt WebGL, prefers-reduced-motion beachten.

## Lernbibliothek
Persönliche Module und Veranstaltungen mit Ordnericons und eindeutigen Paketzuordnungen. Kompakter Lernbereich-Selektor in Lernen/Karten/Prüfung/Statistik; explizite Auswahl darf inaktive Pakete enthalten. Importassistent mit klarer Formaterkennung, Vorschau, Warnungen und Zielordner, kein Upload ohne Bestätigung. Klassische Karten ohne Tippzwang aufdecken und selbst bewerten, Prüfungslösungen erst nach Abgabe. Keine fremden HTML-Templates ausführen.

## Ladebildschirm und Lehrpersonen
Pawlow hüpft und zwinkert, ruhige grüne Lichtfläche, Text „Schön, dass du da bist!“. Header/Nav beim Laden ausblenden; keine erzwungene Mindestdauer. Reduzierte Bewegung respektieren, Ladefehler mit echter Wiederholung. Fachliche Prüfung: sachliche, kompakte Arbeitsoberfläche statt Gamification, eine Karte mit vollständiger Lösung/Quelle pro Ansicht, direkte Buttons für korrekt/Korrektur, Fortschrittsanzeige, Entwurf und Gesamtfreigabe getrennt. Nur serverseitige Freigaben anzeigen; Version und persönliche Bearbeitung klar unterscheiden.

Ordner: native Details mit sichtbaren Hinzufügen-Aktionen und stabilen Öffnungszuständen beim Speichern. Keine Namenseingabe über window.prompt; inline Formulare mit Abbrechen, Fehlermeldung und 44px-Touchzielen. Veranstaltung zeigt direkt Paket hinzufügen und Import in diesen Ordner. Bestehende Ordnerzuordnung erst nach bestätigter Aktion ändern.

Betreiberbereich: kompakte Auslastungswerte mit Zeitstempel; kontrolliertes App-Budget nicht als offizieller Providerverbrauch ausgeben. Keine automatischen Monitoring-Downloads bei jedem Lernvorgang. Updates nicht mitten in der Lerneinheit erzwingen.

Prüfungsmarkierungen: gelbe Kästchen und gelbes Bookmark-Icon, keine Änderung der Lernampel oder Bewertung. Beantwortete markierte Fragen zusätzlich mit Haken; aktuelle Frage separat umrandet. Barrierefreie Statuslabels und Legende. Vor freiwilliger Abgabe klare Bestätigung mit offenen/markierten Fragen, Zeitlimit bleibt verbindlich. Markierungen unmittelbar als persönliche Lesezeichen speichern, ohne Antwortentwürfe zu verlieren.

Kartenbibliothek: klare Kopfzeile mit Plus und Paket/Zahnrad, kein Lernbutton in Ordnerzeilen. Module und Veranstaltungen initial geschlossen, stabile Farbpalette je Modul und hellere Veranstaltungen. 44px Icon-Ziele für Stift/Papierkorb, textlich zugängliche Namen, Löschwarnung. Direkter Veranstaltung-hinzufügen-Button in geöffnetem Modul. Getrennte Import- und Einstellungsansichten; Details erst aufklappen. Verifizierte Bibliothek in fünf Ebenen, keine ungeprüften Paketbadge aus Clientdaten.

Ordner-Reduktion: normaler Modus nur Navigation, Bearbeitungsmodus über einen Stift in der Kopfzeile (aktiv: grüner Haken). Papierkorb nur im Bearbeitungsmodus; Namen direkt antippen, Pfeile bleiben zur Navigation. Modul hinzufügen als Plus-Zeile unten. Alle drei Kopfbuttons mit explizitem Vorder-/Hintergrund statt geerbtem icon-only-Reset; 44px Touchziele.

Freunde: kompakte Kontaktzeilen, Tabs statt vertikaler Verwaltungsblöcke; Paketaustausch nur im Kontext eines Kontakts, Freundschaftsanfragen nur bei Bedarf. Anzeige: lokales Theme (System/Hell/Dunkel) und ±2pt Schriftgröße; dunkle grün-neutrale Oberflächen, hellere Status-/Textfarben, farbige Modulhierarchie mit dunkleren Abstufungen, Bilder unverändert. 44px Touchziele bleiben bestehen.

Mitteilungen: zusammenklappbarer Kontobereich, klare freiwillige Kategorien, Uhrzeit und Testfunktion. Nie Berechtigungsdialog beim App-Start. Nur installierte App; Hinweise bei OS-Sperre. Keine privaten Frage-/Chattexte im Sperrbildschirm, keine künstliche Dringlichkeit. Tagesfrage als kleiner eigener Einstieg im Lernen. Laufende Prüfungen nicht durch Push-Navigation unterbrechen.

Kartenpakete: Import-SVG (Pfeil in Ablage) statt Plus und einfaches Zahnrad für Paketeinstellungen. Leere virtuelle Sammelordner ausblenden; „Ohne Ordner“ erst bei mindestens einem losen Paket anzeigen.

Rangliste: eigener Freunde-Reiter neben Chats und Freundesliste, keine separate Hauptnavigation. Freundschaftsanfragen bei Bedarf als kompakte zusätzliche Zeile. Rangliste zeigt direkt die Platzierungen ohne separaten Wochenstand-Block; Teilnahme/Foto-Freigabe/Austritt ausschließlich im Konto. Bei Tabwechsel Foto-Lazy-Loading beenden.

Kontobereich: drei gleichwertige Tabs, Profilansicht ohne Editierfelder, Bearbeiten ausschließlich Profilformular, Einstellungen als kompakte Icon-Zeilen mit aufklappbarem Inhalt. Gruppen bei neuem Einstieg geschlossen, nach Speichern weiter geöffnet. Warnfarben nur für irreversible Aktionen, nicht für gewöhnliche Gruppentitel. Abmelden unter Einstellungen.

Studienkatalog: Status als Icon und Text (registriert = gelber Haken, eingeladen bleibt registriert, angemeldet = grüne Sanduhr, verifiziert = grüner Schild mit Haken). Review zeigt je Karte Frage, Lösung und Quelle, drei klare Aktionen Löschen/Bearbeiten/Geprüft; jede Entscheidung wird gespeichert. Keine automatische Verifikation, Pflicht-Einordnung erst nach vollständiger Prüfung. Rollenverwaltung ausschließlich Admin.

Status nur bei registrierten/angemeldeten/verifizierten Paketen zusätzlich in persönlichen Ordnerzeilen anzeigen; private Pakete nicht mit überflüssigen Badges füllen. Metadaten ohne erneutes Rendern des Ordners nachladen.

Startseite auf drei große, vollständig antippbare Moduskarten reduzieren. Lernen als grüner primärer Einstieg, Abenteuer in ruhigem Violett, Prüfung in Blau; keine verschachtelten Buttons oder Verwaltungsblöcke. Kurze Begrüßung und je ein kurzer Kontext, sonst keine Statistik auf dem Dashboard. Lernfilter und alternative Lernmodi erst im Lernen-Untermenü. Eigene Dark-Mode-Farben mit explizitem Kontrast; Schriftgrößeneinstellung respektieren.

Kompakter Review-Fortschritt direkt in berechtigten Paketzeilen: gelb für studentische, grün für dozierende Prüfung, numerischer Stand und zugänglicher Fortschrittsbalken. Keine Balken bei bereits abgeschlossenen Paketen; 100 % als Freigabe ausstehend kennzeichnen.

Beta-Einladungen als eingeklappte Admin-Gruppe im Rollenreiter. Einmalig angezeigte Codes kopierbar, getrennt von Statusübersicht, Widerruf mit Bestätigung. Keine Codes in Logs, URL oder lokalem Speicher.

Admin-Konten: kein Fünf-Slot-Zähler, stattdessen tatsächliche Anzahl privater Pakete und Hinweis auf fehlendes Privatkontingent. Für alle anderen Rollen unverändert.

Bosskämpfe: kompakte Phasenleiste, sichtbarer LP-Schaden, Phasensieg, animierte Aura und finaler Erinnerungsduell-Hinweis. Keine künstliche Zeitstrafe; reduzierte Bewegung respektieren. Antwortoptionen nur bei neuer Darbietung mischen, nie bei Auswahl oder Redraw.

Begleiter: kleine Vektormaskottchen im bestehenden Stil, keine Vollbildunterbrechung. Pawlow hüpft oder lässt den Kopf hängen, Ping Pong flattert oder seufzt, Dr. Loewi nickt oder denkt nach. Bei Falschantwort klar korrigieren, Schwierigkeit anerkennen und Lernfähigkeit realistisch bestärken (DBT-inspiriertes Cheerleading, kein therapeutischer Anspruch). Nur gelegentliche Ermutigung vor einer neuen Frage; keine Signale vor Prüfungsabgabe. Hochformat bevorzugen, bei fehlendem Plattform-Lock nur Drehhinweis, Zustand erhalten.

V48 ersetzt die kleinen Maskottchen im Quiz durch gelegentliche vollflächige Spotlight-Szenen nach bewerteter Antwort. Große Figur, charakterbezogene Bewegung, sanfte Farbkulisse, Partikel bei Pawlow/Ping Pong, ruhiges Nicken bei Dr. Loewi. Falsche Antwort mit mitfühlender statt strafender Animation. Sofort überspringbar, keine erzwungene Wartezeit, separate Musterlösung mit Ampelbewertung. Reduced Motion, Dark Mode, Safe Areas und kurze Viewports beachten. Keine Animationen in Prüfungen.

V49 adventure: layered background movement, restrained theme particles, landmark architecture between nodes, low-contrast fog outside unlocked areas, restored light after completion, boss aura near final station. Optional encounters do not gate learning or change points. Keep labels and touch targets readable; no forced cutscene waits. Profile artefacts in collapsed collection; world reveal only when selecting next unlocked world. Reuse local SVG art and cap visual objects independent of pack size.

Adventure atlas (v51)
Keep the current step, its action and Pawlow above the bottom navigation on first paint after scroll positioning. The sticky world title opens world selection, pack controls and the complete list of stage titles. Long titles on the map can use two lines. Reserve the opposite side for illustration or a companion. Keep new decorative layers out of the hit area. Test locally with CHROMIUM_PATH pointing to a Chromium executable and python3 tests/atlas_browser.py (Playwright). This uses synthetic unlocks and seven copies of the bundled pack. Test real progression and deployment separately.
