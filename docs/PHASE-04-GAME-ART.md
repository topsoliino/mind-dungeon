# Phase 04.1–04.2c · Spielgrafiken

Nutzerfreigabe zur direkten Integration. Urquelle: vorhandener nativer HD-Master aktiv im Spiel (Board/Draft/Fokus, gemeinsame Grafik); Wasserpartikelursprung an neue Wasserfläche angepasst. Alte Grafik bleibt erhalten.

Gehölz, Steinvorkommen, Lehmgrube: komplette Renderer-Anbindung und alle sechs binären Assets im Repository; Dateiinhalte anhand der Git-Blob-SHAs gegen die lokalen Master verifiziert. Beim Start werden die versionierten Dateien je Entität gemeinsam auf ihre Abmessungen geprüft; bei fehlender Datei bleibt der vorherige Renderer aktiv. Kein Zustand mit fehlender Fundgrafik oder Windmaske. Keine Änderungen an Spielregeln, Ressourcen, Strängen oder Spielständen.

Dateien unter assets/memento/agrar/redesign/: gehoelz-v1.webp, gehoelz-v1-fund.webp, gehoelz-v1-wind.png (1254×1254 bzw. 1270×1270), steinvorkommen-v1.webp, steinvorkommen-v1-fund.webp (1536×1024), lehmgrube-v1.webp (1536×1024). Gehölz-Fundbild lokal retuschiert: 21.518 abweichende Pixel im Bereich x=795..965, y=892..1146; Alpha identisch. Neue Windmaske mit sanftem vertikalem Verlauf; Animation und Fund-Hotspots im echten Browser noch visuell zu prüfen. Lehm-Partikelursprung angepasst. Der gemeinsame Renderer wird im Fokus, Board und Draft genutzt; Funde ausschließlich im Fokus. Keine künstliche Aufskalierung. Tests ergänzt, vollständige Browserprüfung und Deployment noch offen.

Asset-Transfer abgeschlossen: alle sechs Dateien gemeinsam auf main veröffentlicht. Browser-Ladeprüfung und Deployment-Verifikation bleiben separat offen.
