(() => {
    const connection = document.querySelector("#connection");
    const viewers = document.querySelector("#viewers");

    new Backend((backend) => {
        connection.textContent = "Mit dem Backend verbunden. Warte auf Twitch-Daten...";
        window.subscribeToViewership(backend, (count) => {
            viewers.textContent = String(count);
            connection.textContent = "Zuschauerwert vom Backend empfangen.";
        });
    });
})();
