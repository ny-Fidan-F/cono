(() => {
    const widget = document.querySelector("#widget1");
    if (!widget) return;

    const find = (selector) => widget.querySelector(selector);
    const setText = (selector, value) => {
        const element = find(selector);
        if (element) element.textContent = value;
    };

    function render(state) {
        setText("[data-current-item]", "Item A");
        setText("[data-current-order]", "1");
        setText("[data-run-state]", state.finished ? "Item-Dauer erreicht" : "Akkumulation läuft");
        setText("[data-viewers]", String(state.viewerCount));
        setText("[data-total]", String(Math.round(state.accumulatedValue)));
        setText("[data-sample-percent]", `${Math.round(state.sampleProgress)}%`);
        setText("[data-elapsed]", state.elapsedMinutes.toFixed(1));
        setText("[data-duration]", String(state.durationMinutes));
        setText("[data-sample-elapsed]", state.sampleElapsedMinutes.toFixed(1));
        setText("[data-sample-interval]", String(state.sampleIntervalMinutes));
        setText("[data-next-sample]", state.finished
            ? "Fertig"
            : `Nächstes Sample in ${state.nextSampleSeconds} sek`);

        const sampleRing = find("[data-sample-ring]");
        sampleRing?.style.setProperty("--progress", `${state.sampleProgress}%`);
        sampleRing?.setAttribute("aria-valuenow", state.sampleElapsedMinutes.toFixed(1));
        sampleRing?.setAttribute("aria-valuemax", String(state.sampleIntervalMinutes));
        sampleRing?.setAttribute("aria-valuetext", `${state.sampleElapsedMinutes.toFixed(1)} von ${state.sampleIntervalMinutes} Minuten`);

        const durationTrack = find("[data-duration-track]");
        durationTrack?.setAttribute("aria-valuenow", state.elapsedMinutes.toFixed(1));
        durationTrack?.setAttribute("aria-valuemax", String(state.durationMinutes));
        durationTrack?.setAttribute("aria-valuetext", `${state.elapsedMinutes.toFixed(1)} von ${state.durationMinutes} Minuten`);
        const durationFill = find("[data-duration-fill]");
        if (durationFill) durationFill.style.width = `${state.durationProgress}%`;
    }

    window.startAccumulationSimulation({ widget, render });
})();
