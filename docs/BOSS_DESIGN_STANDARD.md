# Memento – Boss Encounter Quality Standard
Stand: 2026-12-14 | Verbindliches Design- und Abnahme-Gate für neue und überarbeitete Bosse.
Geltung: Abenteuermodus, alle sieben Weltbosse; ergänzt den STYLEGUIDE und die Projektregeln. Kein Auftrag zur unmittelbaren Änderung der Spiellogik. Ziele und Schwellen unten sind vorgeschlagene Memento-interne Abnahmewerte, keine Messwerte der Referenzspiele.

## 1. Bestandsaufnahme (main, 40b633a77cbafbce7d59270f8a1e7329c3f24381)
- `src/learning/adventure.mjs`: BOSS_PHASES, battleRules, bossPlan, bossDamage und advancePhasedBoss definieren eine gemeinsame V2-Logik: drei Phasen, jeweils Fragen/LP, korrekt = 1 Boss-LP, falsch = 1 bzw. im Finale 2 Spieler-LP; Fehler werden erneut eingereiht, historische Fehler im Finale ergänzt. Der Boss-Typ ändert die Mechanik nicht.
- `src/adventure-ui.mjs`: battleHUD verwendet gemeinsame Phasenleiste, Illustration, zwei LP-Balken, Trefferanzeige und Phasenhinweise. Die gleiche Komposition und die gleichen Phasennamen gelten für alle Bosse.
- `src/study.mjs` integriert den Kampf in den üblichen Lernflow. `src/learning/worlds.mjs` und `src/learning/world-atmosphere.mjs` liefern bereits Weltidentität; `tests/adventure.test.mjs` prüft u.a. Phasen, kleine Pools und Legacy-Kompatibilität.
- Stärken: gespeicherter Fortschritt, Fehlerwiederholung, kein Zeitdruck, konsistente Lerninteraktion. Schwäche: Bosswechsel ändert primär die Hülle, die Begegnung bleibt eine LP-Variante des Quiz. Die dritte Phase ist hauptsächlich ein Schadensmultiplikator.
- Dies ist eine Codeanalyse, kein visueller Browser-Playtest. Bestehende Animationen, tatsächliche Framerate, subjektive Wirkung und Audio sind nicht als getestet zu behandeln.

## 2. Referenzanalyse (Recherche 2026-12-14)
### Slay the Spire 2 – Mechanik ist Persönlichkeit
- Gegnerabsichten und erkennbare Aktionsmuster schaffen eine Vorschau auf die Konsequenz einer Entscheidung. Spieler können sich vorbereiten, statt erst hinterher eine Strafe zu entdecken.
- Queen / Torch Head Amalgam: der Begleiter ist ein eigenständiges Ziel und sein Tod verändert das Verhalten der Queen. Die Begegnung hat damit eine taktische Identität und ein besonderes Zwischenziel.
- Der inzwischen entfernte Doormaker ist eine wichtige Gegenreferenz: Mega Crit begründet den Austausch gegen Aeonglass u.a. mit zu hoher Komplexität trotz interessanter Einzelentscheidungen. Mehr Sonderregeln sind nicht automatisch besser.
- Transfer: pro Boss eine leicht erklärbare Leitmechanik mit klarer Vorschau, mindestens einer echten Gegenmaßnahme und nachvollziehbarem Ergebnis. Kein komplexes Deckbuilding nachbauen; kein reines Zufallsereignis, auf das man nicht reagieren kann.

### Inscryption – Inszenierung, Requisiten und mechanische Metaphern
- Prospector: nach dem Phasenwechsel werden ausgespielte Kreaturen zu Gold. Seine Rolle als Goldsucher wird zur Spielregel und zu einem visuellen Moment, auf den Spieler ihre Strategie einstellen können.
- Angler: Haken und Köder schaffen konkrete Hindernisse; das Fischermotiv ist nicht nur Hintergrundgrafik.
- Trapper/Trader: die umgedrehte Maske markiert einen Identitätswechsel und die zweite Phase wechselt zu Handel mit Fellen. Der visuelle Reveal und die neue Interaktion erzählen dasselbe.
- Leshy: Masken früherer Gegner und ein Finale mit dem Mond verbinden bekannte Elemente mit einer neuen, überraschenden Größenordnung.
- Transfer: Silhouette, Requisite, Animation, Sound (optional) und Regel müssen dieselbe Bossfantasie transportieren. Eine zweite Phase verändert eine Entscheidung oder ein Ziel und inszeniert das sichtbar. Kein Kopieren von Assets, Masken, Mechaniken oder Strafhärte 1:1.

### Allgemeines Boss-Design
Itay Keren (GDC 2018, Boss Up) behandelt Bosskämpfe als gezielt gestaltete, erinnerungswürdige Spielmomente; das GDC-Framework zu Outriders/Tomb Raider bietet weiteren Designkontext. Die konkreten Prüfkriterien und Zeit-/UX-Budgets in diesem Dokument sind eigene Ableitungen für Memento, keine Zitate aus den Vorträgen.

Quellen (öffentlich; STS2 ist Early Access, Details können sich ändern; einzelne Wiki-Vollseiten waren nicht abrufbar, daher auf sichtbare Suchauszüge und gegengeprüfte Übersichten begrenzt):
- STS2 [Mechanics](https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2%3AMechanics), [Enemies and AI](https://teemo.dev/game-design/slay-the-spire-2/systems/enemies-and-ai/), [Queen](https://slaythespire.wiki.gg/wiki/Slay_the_Spire_2%3AQueen).
- Mega Crit: [Steam-Ankündigungen Juni 2026, Doormaker/Aeonglass](https://store.steampowered.com/news/posts/?enddate=1781830684&feed=steam_community_announcements).
- Inscryption: [Prospector](https://inscryption.org/characters/prospector/), [Angler](https://inscryption.fandom.com/wiki/The_Angler), [Trapper/Trader](https://inscryption.org/characters/trapper-trader/), [Leshy](https://inscryption.org/characters/leshy/), [Act I Übersicht](https://inscryption.org/walkthrough/act-1/).
- [GDC 2018: Boss Up – Boss Battle Design Fundamentals and Retrospective](https://www.gdcvault.com/play/1024921/Boss-Up-), [GDC: A Complete Boss Design Framework](https://schedule.gdconf.com/session/a-complete-boss-design-framework-lessons-learned-from-outriders-to-tomb-raider/920749).
- [Boss Fight Atlas: Design concepts](https://polyakovin.github.io/gamedev-boss-fights/en/lenses/).

## 3. Verbindliche Qualitätskriterien und Ampel
Bewerte jeden Boss einzeln und alle sieben im Vergleich. G = durch Nachweis erfüllt, Y = teilweise oder noch nicht geprüft, R = fehlt/Verstoß. Kein Grün allein aufgrund Code-Existenz oder eines Mockups. Alle K01–K15 müssen vor Freigabe grün sein; bei fehlendem Nachweis gelb, bei beobachtetem Verstoß rot. Keine Mittelwertbildung. Die Beispiele in Abschnitt 5 sind Konzeptvorschläge, nicht bereits implementierte Features.

| ID | Kriterium | Grün: überprüfbares Abnahme-Gate | Rot: typisches Gegenbeispiel |
|---|---|---|---|
| K01 | Mechanische Identität | Jeder Boss hat eine exklusive, in einem Satz erklärbare Leitregel. Mindestens eine erreichbare Situation verlangt eine andere Entscheidung als bei den übrigen Bossen; anhand Zustands-/Entscheidungs-Traces nachweisen. | Nur Farbe, Name, LP oder Multiplikator geändert. |
| K02 | Wiedererkennung | Eigenständige Silhouette, prägnantes Requisit, Bewegungsmotiv und kohärente Weltkulisse. Blindtest ohne Namen/Farbhinweis: mindestens 4/5 Testpersonen ordnen nach je einem Encounter mindestens 6/7 Bosse ihrem Motiv zu. | Austauschbare Köpfe in identischen Panels. |
| K03 | Aufbau und Entrance | Pfad kündigt Boss an; einmaliger fokussierter Auftritt mit Namen, eigener Pose und kurzer charakteristischer Zeile; sofort überspringbar, kein erzwungener Delay bei Wiederholung. | Normale Frage lädt mit anderer Überschrift. |
| K04 | Arena/Komposition | Vollwertige Boss-Szene mit lesbarer Silhouette und Vorder-/Hintergrund, charakteristischer Requisite, sichtbaren Folgen der Regel. Bei kurzen Fragen Figur klar dominant in der Einführung; während Antworten priorisiert die Komposition den Lerninhalt. | Kleines Porträt im Standard-HUD ist die einzige Inszenierung. |
| K05 | Dramaturgie und Phasen | Mindestens zwei qualitativ verschiedene Spielzustände mit sichtbarem Übergang; Phasenanzahl folgt der Mechanik, kein Dreiphasen-Zwang. Finale verlangt beherrschtes Prinzip in neuer Kombination. | Nur LP-Reset, höherer Schaden oder neue Überschrift. |
| K06 | Telegraphing | Nächste relevante Aktion samt Auswirkung vor der Entscheidung sichtbar (Icon plus Text, ggf. Zahl). Fünf Erstspieler: mindestens vier können die Konsequenz erklären. | Überraschende Strafe, nur farbcodiert oder rückwirkend erklärt. |
| K07 | Agency und Fairness | Mindestens eine sinnvolle taktische Entscheidung pro Kampf mit zwei tatsächlich unterschiedlichen, zugänglichen Optionen, deren Folgen klar sind; Gegenmaßnahme und Erholung erreichbar. Keine Pflicht-Timer, keine erzwungene falsche Antwort, kein Ratespiel über UI. | Antwort richtig/falsch ist die einzige Interaktion; zufällige unvermeidbare Verluste. |
| K08 | Lernwert | Aktiver Kartenpool, unveränderte fachliche Bewertung; jedes Kartenformat nutzbar. Fehlerversuche mit Erklärung, gezielter Wiederholung und sinnvoller Verteilung; Bossbonus darf falsche Antwort nicht als richtig werten. | Mini-Spiel ersetzt Abruflernen, erfundene Fachinhalte oder belohnt absichtliche Fehler. |
| K09 | Impact und Reaktion | Richtige/falsche Antwort löst wahrnehmbare, charakterbezogene Pose/Requisit-/Umgebungsreaktion und konsistente Statusänderung aus; dezentes optionales Audio/Haptik, kein Zwang. UI reagiert unmittelbar, Trefferanimation Richtwert 120–350 ms; Feedback nicht blockiert. | Nur Schadenszahl oder dauerndes Screen-Shake/Partikelgewitter. |
| K10 | Rhythmus und Umfang | Auftritt → verständliche Herausforderung → Eskalation/Reveal → Finale → Auflösung. Pro Boss maximal eine neue Kernregel plus höchstens zwei unterstützende Statusmechaniken. Richtwert 6–12 bewertete Antworten im fehlerfreien normalen Pool, kleine Pools adaptieren; keine künstliche Streckung; Fehlerwiederholung begrenzt. | Fünf zusätzliche Menüs, lange Cutscenes oder monotone 20 Treffer. |
| K11 | Sieg, Niederlage, Replay | Individuelle Auflösung (Bosspose, Arena-Transformation, bestehendes Weltartefakt, sichtbarer Pfadfortschritt); Niederlage ermutigend, erklärt nächsten Lernschritt, Retry an Etappe, kein Lern-/XP-Verlust und kein Belohnungsduplikat. | Generisches Ergebnis ohne Weltbezug; Reset des Lernfortschritts. |
| K12 | Mobile, Accessibility | 320/375/390/430 CSS-px, Hochformat, kurze Viewports, lange Fragen, Bilder, Tastatur, Dark Mode, ±2pt, 44px Touchziele, WCAG-AA-Kontrast, Screenreader-Status, reduced-motion; alle Antwort- und Feedbackcontrols erreichbar, kein horizontaler Overflow. | Unlesbare Karten unter der Arena, Bewegungspflicht, verdeckte Controls. |
| K13 | Performance | Auf realem iOS Safari und Android Chrome bzw. repräsentativem Gerät messen: Ziel bei 60Hz p95 Framezeit ≤ 20 ms während üblicher Übergänge; keine wiederkehrenden >50ms Main-thread-Tasks während Interaktion; lokales Input-Feedback ≤100ms p95, Netzwerkspeichern getrennt messen. Keine Scroll-Jank, keine dauerhaft laufenden Offscreen-Effekte; CSS transform/opacity bevorzugen. | Browser-Emulation als Nachweis für echte Mobilperformance; blockierender Shader oder Layout-Thrashing. |
| K14 | Zustand und Robustheit | Unit-/Integrationstests für Sieg, Verlust, jede Regel, Phase, winzige Pools (1/2/3), verschiedene Kartentypen, Pause/Reload an Übergängen, doppelte Eingabe, Save-Fehler, Legacy-V2, Paketwechsel; atomare Speicherung und deterministischer Resume. Keine doppelten XP/Liga/Artefakte. | Visueller Effekt und persistierter Zustand widersprechen sich. |
| K15 | Tatsächliche Erlebnisqualität | Vergleich mit altem Boss und mindestens zwei anderen neuen Bossen in moderiertem Playtest (mind. 5 Personen, Reihenfolge variieren): Median ≥4/5 für Eigenständigkeit, Verständlichkeit, Fairness, Inszenierung und Spaß; ≥4/5 können den Boss ohne Namen über seine Regel beschreiben. Rohwerte und Kommentare dokumentieren; Pilot, keine statistische Generalisierung. | Autor erklärt seine eigene Implementierung ohne Fremdtest für fertig. |

## 4. Encounter-Flow und gemeinsame UX
1. Omen auf Pfad: ein wiederkehrendes Requisit/Zeichen kündigt die Leitregel an.
2. Entrance: Arena, Bossname, Pose und kurzer Dialog; erste Regel im Kontext, nicht in langem Tutorial. Überspringen jederzeit.
3. Intent: vor der Frage steht das nächste relevante Verhalten mit Auswirkung und verfügbarer Gegenmaßnahme.
4. Entscheidung/Antwort: bestehende Karte beantworten, ggf. freiwillige taktische Auswahl; kein zusätzlicher Bestätigungszwang bei Single Choice.
5. Resolution: Antwort unverändert bewerten, persistent committen, sichtbare Boss-/Pawlow-Reaktion, optional kurzes Spotlight; Musterlösung und Lernampel bleiben unmittelbar erreichbar. Vorschau ist nicht gespeicherter Erfolg.
6. Phase break: neue Situation deutlich inszenieren und Regel klar ankündigen. Kein automatischer Sprung über die Erklärung.
7. Resolution des Encounters: individuelles Abschlussbild, vorhandenes Artefakt und sinnvoller Lernrückblick; bei Retry wieder an derselben Etappe, bei Pause gespeicherten Zustand wiederherstellen.
Das zentrale HUD darf gemeinsam bleiben, nicht die gesamte Arena, Mechanik oder Dramaturgie. Unterbrechungen bleiben freiwillig; Effekte niemals Voraussetzung zum Antworten.

## 5. Sieben Boss-Pitches (explorativ, noch zu prototypisieren)
| Boss / Fantasie | Signature-Mechanik / Agency | Inszenierung / Phase Break |
|---|---|---|
| Behavioristen – Labor der Konsequenzen | Nach richtigen Antworten entsteht eine Verstärkungsladung. Spieler wählen, wann sie diese für Schutz oder Fortschritt ausgeben. Die jeweilige nächste Laborkontingenz wird angekündigt; keine Belohnung absichtlicher Fehler. | Versuchskammer, Spulen, Hebel; drei Gelehrte mit unterschiedlichen Posen; Maschine schaltet sichtbar um. |
| Galen – Vier Gefäße | Vier historisch inspirierte Gefäße als Spielressourcen, z.B. eine richtige Antwort lädt ein gewähltes Gefäß; freie Wahl zwischen Schutz und Ausgleich. Kein Rückschluss auf medizinische Wirksamkeit. | Amphoren, antike Werkstatt; Flüssigkeitsstände verändern die Szene, Gefäße öffnen im Finale. |
| Lewin – Kraftfeld | Zwei angekündigte Kraftvektoren beeinflussen Positionen; nach richtigen Antworten ein Feld umleiten oder einen Widerstand überwinden. Ziel ist eine erreichbare Position, nicht nur LP. | Magnetische Feldlinien und Wegmarken, Boss bewegt das Feld; Richtungswechsel im Phase Break. |
| Herzberg – Motivation und Hygiene | Hygiene stabilisiert die Arena, Motivatoren erzeugen Fortschritt; eine begrenzte Ressource bewusst zwischen beiden Funktionen einsetzen. Spielmetapher, keine Gleichsetzung mit empirischen Effektgrößen. | Werkstatt mit zwei getrennten Anzeigen; zunächst Störungen beseitigen, dann Werkstatt zum Leuchten bringen. |
| Hippocampus – Gedächtnisarchiv | Vorher gesehene Fehlerkarten als angekündigte Erinnerung wählen: Unterstützung nutzen oder ohne Unterstützung Bonusfortschritt versuchen; fachliche Wertung unverändert. Kein irrelevanter visueller Gedächtnistest als Pflicht. | Seepferdchen, Erinnerungsblasen, Archiv; Fragmente setzen sich im Finale zusammen. |
| Roediger – Schemata | Angekündigter stilisierter Schutzmodus; nach erfolgreichem Abruf zwischen zwei Bewältigungsressourcen wählen, die unterschiedliche Konsequenzen abfedern. Keine Diagnosen oder Zuschreibungen. | Wandelbare Masken-/Schildmetaphern in eigenständigem Memento-Stil; Moduswechsel sichtbar. |
| Piaget – Konstruktion und Anpassung | Richtige Antworten liefern Bausteine für ein Schema; Spieler entscheiden zwischen Ausbau und Umstrukturierung bei angekündigtem Formwechsel. | Bewegliche geometrische Konstruktion; die Arena entfaltet sich vom einfachen zum kombinierten System. |
Alle Konzepte müssen mit beliebigen zugewiesenen Fragenpaketen funktionieren; keine vorausgesetzte thematische Übereinstimmung. Fachbegriffe sind Inspiration, kein Ersatz für wissenschaftlich korrekte Karten. Vor Implementierung fachliche Prüfung der Metaphern.

## 6. Technische Leitplanken (Vorschlag, kein bereits umgesetzter Code)
- Boss-Definition pro stabiler theme-ID mit name, signature, intents, transitions, arena, reactions und version. Gemeinsamer deterministischer Resolver und Lern-Renderer; kein duplizierter Lernflow. Versionierter additiver Kampfzustand; aktive V2-Versuche bleiben resumierbar.
- Spielregeln als pure Funktionen testen, UI-Effekte aus bestätigtem Zustandswechsel ableiten. Kein Fortschritt in Animationscallbacks. Kleine Pools und Kartenänderungen explizit behandeln.
- Assets lokal, lizenzklar und offline-shell-kompatibel; keine Fremdassets, keine großen Downloads pro Antwort, kein ungebremstes Partikelsystem; CSS/SVG zuerst, neue Rendering-Technik nur nach Messung.
- Unveränderte Karten-IDs, Pakete, Nutzerkonten, vorhandene Weltfortschritte; keine neuen Pflichtfelder/Migrationen ohne Begründung; normale Lernampel, XP, Rangliste und Prüfung nicht verändern. Keine zusätzliche Monetarisierung.

## 7. Definition of Done / Arbeitsablauf
1. Vor Coding: One-pager je Boss (Fantasie, Regel in 1 Satz, Intent, mindestens zwei Entscheidungen im Trace, Phasen, Arena-Skizze, Assetliste, Niederlage/Replay, Lernziel, kleine Pools, Testplan).
2. Erst Graybox mit echter Regel und Tests, dann animierter vertikaler Slice (Behavioristen als vorgeschlagener Pilot), Browservergleich Alt/Neu, dann weitere Bosse. Kein Reskin der Pilotmechanik.
3. Browsermatrix: 320/375/390/430 CSS-px, kurze Viewports, Desktop max-width, Hell/Dunkel, reduced-motion, Schrift +2pt, lange SC/MC/Freitext/Bild/Kurztext-Fragen; Touch, Keyboard, Back/Reload, Speichern und Offline-/Fehlerzustände. Lokal und deployed getrennt prüfen; Screenshots von Entrance, Antwort, Treffer, Phase, Sieg und Verlust; kurze Screenrecordings für Bewegung.
4. Führe für jeden Boss ein QA-Protokoll (Datum, Commit, Browser/Gerät, Testfall, Soll/Ist, Evidenzlink, K01–K15 Ampel, offene Mängel). Kein grüner Status bei nicht durchgeführtem Playtest oder fehlendem Performanceprofil. Bei Rot/Gelb nächster Fix bzw. explizit ausstehender Nachweis, kein Release als fertig.
5. Release erst nach allen Gates; Regressionstests der bestehenden Lern- und Prüfungsfunktionen; Deployment separat verifizieren.
   
### Baseline-Ampel (Codebefund, keine visuelle Abnahme)
K01 rot, K02 gelb, K03 gelb, K04 rot (gemeinsames kompaktes HUD), K05 rot (identische Phasen, Finale im Wesentlichen Recall/Schaden), K06 gelb, K07 rot (keine bossspezifische taktische Wahl), K08 gelb (Recall vorhanden; Regression/Nachweis offen), K09 gelb (LP-Feedback vorhanden), K10 gelb, K11 gelb, K12 gelb, K13 gelb, K14 gelb (Tests existieren, nicht ausgeführt), K15 gelb. Diese Baseline ist bewusst keine abgeschlossene Abnahme.
