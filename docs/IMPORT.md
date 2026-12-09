# Fragenpakete erstellen und importieren

Die App enthält unter Karten → Fragenpaket erstellen oder importieren einen kopierbaren Masterprompt und eine Vorschau. PDF bleibt im eigenen ChatGPT-Konto; keine Memento-KI-API. Prüfe fachliche Richtigkeit vor dem Import.

## Masterprompt

Erstelle aus meiner beigefügten PDF ein wissenschaftlich korrektes Memento-Fragenpaket als herunterladbare UTF-8-Datei mit Endung .json. Arbeite ausschließlich mit dem Dokument. Erfinde keine Fakten oder Seitenangaben. Wenn die PDF nicht vollständig lesbar ist, nenne die fehlenden Seiten vor der Erstellung. Gliedere in sinnvolle Kategorien und Unterkategorien. Nutze eine Mischung aus Wissens-, Verständnis- und Anwendungsfragen, ohne künstliche oder mehrdeutige Distraktoren. Formuliere auf Deutsch, sofern ich keine andere Sprache wünsche. Vermeide redundante Fragen. Für jede Karte eine kurze Erklärung und Quelle (Dateiname, tatsächliche PDF-Seite oder "–" falls unbekannt). Bei einer Überarbeitung behalte vorhandene packId und unveränderte Karten-IDs bei. Bei neuen Paketen verwende eine neue eindeutige packId, nie kvt3-konfrontationsverfahren oder shared-*. Erstelle reines valides JSON (keine Markdown-Codezäune), maximal 3000 Karten und 5 MiB. Bei langen PDFs teile in mehrere eigenständige Pakete auf. Erstelle keine erfundenen Bilder. Bildaufgaben nur mit tatsächlich vorhandenem Bild als data:image/png;base64,..., data:image/jpeg;base64,... oder data:image/webp;base64,... unter 350000 Zeichen und alt-Text; sonst Textfrage. Keine externen Bildlinks. Folgendes Schema ist verbindlich, Beispiele sind Platzhalter und durch Dokumentinhalte zu ersetzen:
{
 "schemaVersion":3,"packId":"eindeutige-paket-id","title":"Titel",
 "categories":[{"id":"kap1","title":"Kapitel","subcategories":[{"id":"thema1","title":"Thema"}]}],
 "questions":[
 {"id":"q1","categoryId":"kap1","subcategoryId":"thema1","type":"single-choice","prompt":"Frage","choices":["Option A","Option B","Option C"],"correctIndex":0,"explanation":"Begründung","source":{"document":"Dateiname.pdf","page":1}},
 {"id":"q2","categoryId":"kap1","subcategoryId":"thema1","type":"multiple-choice","prompt":"Welche Aussagen treffen zu?","choices":["A","B","C"],"correctIndices":[0,2],"explanation":"Begründung","source":{"document":"Dateiname.pdf","page":1}},
 {"id":"q3","categoryId":"kap1","subcategoryId":"thema1","type":"free-text","prompt":"Gesuchter Begriff?","answers":["Begriff","Synonym"],"explanation":"Begründung","source":{"document":"Dateiname.pdf","page":1}},
 {"id":"q4","categoryId":"kap1","subcategoryId":"thema1","type":"short-text","prompt":"Erläutere ...","modelAnswer":"Musterlösung","criteria":[{"label":"Fachlich korrektes Kriterium","keywords":["Stichwort"]}],"explanation":"Begründung","source":{"document":"Dateiname.pdf","page":1}},
 {"id":"q5","categoryId":"kap1","subcategoryId":"thema1","type":"short-text","studyStyle":"flip","prompt":"Vorderseite","modelAnswer":"Rückseite","criteria":[{"label":"Antwort im Wesentlichen gewusst","keywords":[]}],"explanation":"","source":{"document":"Dateiname.pdf","page":1}}
 ]
}
Alle IDs eindeutig innerhalb ihrer Ebene; categoryId und subcategoryId müssen existieren. Antwortindizes sind nullbasiert. Single Choice genau eine richtige Option; Multiple Choice mindestens zwei unterschiedliche richtige Indizes. Freitext nur für eindeutig akzeptierbare Begriffe; offene Erklärungen als short-text mit 1–10 klaren Bewertungskriterien. Klassische Karteikarten mit studyStyle flip nur mit genau einem Kriterium. Prüfe das komplette JSON auf syntaktische Gültigkeit und Schemafehler, bevor du die Datei bereitstellst. Gib mir die JSON-Datei, nicht nur einen Ausschnitt. Die App besitzt keinen direkten Zugriff auf diese PDF.

## Weitere Formate
Anki: Karten als Klartext (TXT) exportieren, optional HTML, Medienreferenzen und Zusatzspalten deaktivieren. Anki-Archive .apkg/.colpkg sind noch nicht direkt importierbar. Quizlet: eigene Lernsets exportieren mit Tab zwischen Begriff/Definition, neuer Zeile zwischen Karten. CSV/TSV: UTF-8, übliche Anführungszeichen und Kopfzeile. Einfache JSON-Arrays mit front/back, question/answer oder term/definition. Klassische Karten werden als short-text mit studyStyle flip gespeichert, im Lernmodus aufgedeckt und selbst bewertet; in Prüfungen schriftlich beantwortet. Verknüpfte Medien, Vorlagen, Anki-Wiederholungsdaten werden nicht übernommen. Vorschau und Warnhinweise prüfen. 5 MiB/3000 Karten pro Paket, bestehende Kontingente gelten.

Für neue Textimporte sind Karten-IDs inhaltsbasiert und bleiben bei Umordnung gleich; der Paket-ID-Fingerprint ist ebenfalls unabhängig von der Reihenfolge. Inhaltliche Änderungen erzeugen dagegen neue IDs. Bei Memento-JSON bleiben explizite IDs erhalten.
