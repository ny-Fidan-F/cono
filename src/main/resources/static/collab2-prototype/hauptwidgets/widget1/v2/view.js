(() => {
    const widget = document.querySelector("#widget1");
    if (!widget) return;

    const find = (selector) => widget.querySelector(selector);

    function render(state) {
        find("[data-current-item]").textContent = "Item A";
        find("[data-total]").textContent = String(Math.round(state.accumulatedValue));

        const sampleRing = find("[data-sample-ring]");
        sampleRing.style.setProperty("--progress", `${state.sampleProgress}%`);
        sampleRing.style.setProperty("--sample-angle", `${state.sampleProgress * 3.6}deg`);
        sampleRing.style.setProperty("--sample-visible", state.sampleProgress > 0 ? "1" : "0");
        sampleRing.setAttribute("aria-valuenow", state.sampleElapsedMinutes.toFixed(1));
        sampleRing.setAttribute("aria-valuemax", String(state.sampleIntervalMinutes));
        sampleRing.setAttribute("aria-valuetext", `${state.sampleElapsedMinutes.toFixed(1)} von ${state.sampleIntervalMinutes} Minuten`);
        find("[data-item-image-fill]").style.setProperty("--duration-progress", `${state.durationProgress}%`);
        const sand = find("[data-sand]");
        sand.style.setProperty("--duration-progress", `${state.durationProgress}%`);
        sand.hidden = state.finished;
    }

    window.startAccumulationSimulation({ widget, render, startFromZero: true, smoothAnimation: true });
})();
