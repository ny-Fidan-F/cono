(() => {
    const form = document.querySelector("#test-form");
    const input = document.querySelector("#viewer-count");
    const button = document.querySelector("#send");
    const connection = document.querySelector("#connection");
    const result = document.querySelector("#result");
    const received = document.querySelector("#received");
    let backend;
    let pendingCount = null;
    let timeout;

    new Backend((connectedBackend) => {
        backend = connectedBackend;
        button.disabled = false;
        connection.textContent = "Mit dem Backend verbunden.";
        window.subscribeToViewership(backend, (count) => {
            received.textContent = String(count);
            if (pendingCount !== null && count === pendingCount) {
                clearTimeout(timeout);
                result.textContent = "Ein passender Wert wurde über das Zuschauer-Topic empfangen.";
                pendingCount = null;
            }
        });
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!form.reportValidity() || !backend?.stompClient?.connected) {
            result.textContent = "Keine aktive Backend-Verbindung oder ungültige Zahl.";
            return;
        }
        const count = Number(input.value);
        if (!Number.isInteger(count) || count < 0 || count > 2147483647) return;
        clearTimeout(timeout);
        pendingCount = count;
        result.textContent = "Testwert gesendet. Warte auf die Rückmeldung …";
        backend.sendObject("/app/test/viewership", { viewerCount: count });
        timeout = setTimeout(() => {
            pendingCount = null;
            result.textContent = "Kein passender Wert empfangen. Prüfe, ob das Profil viewership-test aktiv ist.";
        }, 5000);
    });
})();
