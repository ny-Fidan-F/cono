# Collab 2 – Widgets und Prototypen

## Hauptwidgets

Der Ordner `hauptwidgets/` enthält die zwei ausgewählten Widgets für Sprint 2 und ihre benötigten Stylesheets, Skripte und Bilder. Widget 1 ist nach Versionen unterteilt:

- `hauptwidgets/widget1/v1/`: Widget 1 aus Prototyp 2, aktuelles Item mit Kreisfortschritt
- `hauptwidgets/widget2/`: Widget 2 aus Prototyp 1, kompakte Item-Übersicht
- `hauptwidgets/shared/`: gemeinsame Berechnung, Zustandsübertragung und Ressourcen
- `hauptwidgets/widget1-backend/index.html`: Widget 1 mit Daten aus dem Backend-Speicher und Empfang des Zuschauer-Topics
- `hauptwidgets/widget2-backend/index.html`: Widget 2 mit der Itemliste aus demselben Backend-Speicher

Die Backend-Versionen verwenden die UUID aus `accumulation/accumulationStorage.js`. Derzeit führt das Dashboard die Akkumulation noch aus; der empfangene Zuschauerwert von Widget 1 steuert diese Berechnung noch nicht. Die Trennung vom Dashboard und die gemeinsame Recheninstanz sind weitere Umsetzungsschritte.

## Prototypen

Alle drei Prototypen mit ihren Low-Fi- und High-Fi-Varianten liegen gesammelt in `prototypen/`. Sie bleiben als Referenz erhalten.

Einstieg: `index.html`. Die Hauptwidgets: `hauptwidgets/index.html`. Die Prototypen-Übersicht: `prototypen/index.html`.
