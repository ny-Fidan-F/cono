# High-Fi-Prototypen

## Hauptwidgets für Sprint 2

- Widget 1: `../../hauptwidgets/widget1/v1/`, aktuelles Item mit Kreisfortschritt, Basis Prototyp 2
- Widget 2: `../../hauptwidgets/widget2/`, kompakte Item-Übersicht, Basis Prototyp 1

Die beiden ausgewählten Widgets liegen separat in `../../hauptwidgets/`. Die übrigen vier Widget-Varianten bleiben als Referenz und sind über `weitere-varianten/index.html` verlinkt.

## Struktur und gemeinsame Dateien

- `index.html` – Übersicht mit Links zu den Widget-Seiten
- `weitere-varianten/index.html` – Links auf die nicht ausgewählten Varianten
- `prototype-1-v2/widget1-aktuelles-item.html` – nicht ausgewählte Alternative
- `prototype-1-v2/styles.css` – Gestaltung nach dem Figma-Prototyp
- `../../hauptwidgets/widget2/` – ausgewähltes Widget 2
- `shared/accumulation.js` – gemeinsame Berechnung für Zuschauerwerte, Zeit, Samples und Akkumulation
- `shared/widget2-state.js` – gemeinsame Übertragung der aktuellen Werte an Widget 2
- `shared/eve-tactical.css` – aktuell aktive, zurückhaltende EVE-inspirierte Gestaltung
- `shared/eve-ui.css` – vorherige, stärker leuchtende Variante; bleibt als Alternative erhalten
- `prototype-1-v2/widget1-view.js` – Anzeige der nicht ausgewählten Widget-1-Alternative
- `prototype-2-v2/widget2-item-uebersicht.html` – nicht ausgewählte Alternative
- `prototype-2-v2/styles.css` – Gestaltung von Prototype 2 V2
- `../../hauptwidgets/widget1/v1/` – ausgewähltes Widget 1
- `prototype-2-v2/widget1-view.js` – Anzeige des ausgewählten Widgets 1
- `prototype-3-v2/widget1-sample-protokoll.html` – nicht ausgewählte Alternative mit Sample-Protokoll
- `prototype-3-v2/widget2-item-warteschlange.html` – nicht ausgewählte Alternative als Warteschlange
- `prototype-3-v2/styles.css` – Gestaltung für die beiden Widgets von Prototype 3
- `prototype-3-v2/widget1-view.js` – zeigt neue Sample-Werte als Tabellenzeilen

Die Hauptwidgets haben eigene Dateien für Anzeige und Styling unter `../../hauptwidgets/widget1/` und `../../hauptwidgets/widget2/`. Die gemeinsamen Berechnungs- und Zustandsdateien liegen dort unter `../../hauptwidgets/shared/`. Die Dateien hier gehören zu den Referenz-Prototypen.

Die Hauptwidgets sind im Spring-Boot-Projekt unter `/collab2-prototype/hauptwidgets/` erreichbar. Alle drei Prototypen samt Low-Fi und High-Fi liegen gesammelt unter `/collab2-prototype/prototypen/`.
