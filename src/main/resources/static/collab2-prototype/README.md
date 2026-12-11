# Collab 2 – Widgets und Prototypen

## Hauptwidgets

Der Ordner `hauptwidgets/` enthält die zwei ausgewählten Widgets für Sprint 2 und ihre benötigten Stylesheets, Skripte und Bilder. Widget 1 ist nach Versionen unterteilt:

- `hauptwidgets/widget1/v1/`: Widget 1 aus Prototyp 2, aktuelles Item mit Kreisfortschritt
- `hauptwidgets/widget2/`: Widget 2 aus Prototyp 1, kompakte Item-Übersicht
- `hauptwidgets/shared/`: gemeinsame Berechnung, Zustandsübertragung und Ressourcen
- `hauptwidgets/widget1-backend/index.html`: Widget 1 mit Daten aus dem Backend-Speicher und Empfang des Zuschauer-Topics
- `hauptwidgets/widget2-backend/index.html`: Widget 2 mit der Itemliste aus demselben Backend-Speicher

Die Backend-Versionen verwenden zwei separate Speicherbereiche (UUIDs stehen in `hauptwidgets/shared/accumulation-backend.js`):

- Config: `{ "items": [...] }`; wird vom Dashboard gepflegt.
- Run: `{ "run": { ... } }`; wird ausschliesslich vom aktiven Widget-Kern gepflegt.

Widget 1 wird nur mit `widget1-backend/index.html?master=1` zum rechnenden Kern. Andere Widget-Instanzen zeigen nur an. Es darf derzeit **nur genau eine** Instanz mit `master=1` geöffnet werden; eine automatische und sichere Übernahme gibt es noch nicht. Ohne Kern werden keine Steuerbefehle ausgeführt. Der Kern benötigt einen empfangenen Zuschauerwert und rechnet anschliessend mit dem letzten bekannten Wert.

Das Dashboard sendet Befehle an `/app/object`, zum Beispiel `{ "plugin": "accumulation", "type": "start", "commandId": "eindeutige-id" }`. Unterstützt sind `start`, `pause`, `resume`, `reset` und `skip`. Der Kern antwortet auf `/topic/object` mit `{ "plugin": "accumulation", "type": "ack", "commandId": "...", "ok": true, "error": null }`. Das Dashboard muss beim Empfang sowohl `type: "ack"` als auch die `commandId` prüfen: Der Relay verteilt auch den ursprünglichen Befehl zurück. Ein fehlendes Ack bedeutet, dass die Ausführung nicht bestätigt ist; der Relay speichert keine Befehle. Start nach `finished` beginnt einen neuen Durchlauf und setzt die gesammelten Mengen zurück. Bei Skip wird ein unvollständiges Sample aktuell nicht berechnet; diese Regel muss noch fachlich bestätigt werden. Änderungen an der Item-Reihenfolge oder Laufzeit während eines laufenden Items müssen gemeinsam abgestimmt werden.

Das vorhandene Dashboard verwendet weiterhin den alten gemeinsamen Speicher und rechnet selbst. Es ist mit dieser neuen Schnittstelle noch nicht verbunden. Erst nach Margaritas Anpassung und einem gemeinsamen Test funktioniert der vollständige Ablauf. Werte gehen beim Backend-Neustart verloren.

## Prototypen

Alle drei Prototypen mit ihren Low-Fi- und High-Fi-Varianten liegen gesammelt in `prototypen/`. Sie bleiben als Referenz erhalten.

Einstieg: `index.html`. Die Hauptwidgets: `hauptwidgets/index.html`. Die Prototypen-Übersicht: `prototypen/index.html`.
