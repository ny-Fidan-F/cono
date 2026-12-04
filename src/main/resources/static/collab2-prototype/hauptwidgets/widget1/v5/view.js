(() => {
    const widget = document.querySelector("#widget1");
    if (!widget) return;

    const find = (selector) => widget.querySelector(selector);
    const image = find("[data-item-image-fill] img");
    const canvas = find("[data-pixel-canvas]");
    const context = canvas.getContext("2d");
    const small = document.createElement("canvas");
    const smallContext = small.getContext("2d");
    let progress = 0;
    let lastBlockSize = 0;

    // Pixel Reveal von Animacious: verkleinern und ohne Glättung vergrössern.
    // https://animacious.com/image-pixel-reveal
    function renderPixels() {
        if (!image.complete || !image.naturalWidth || !context || !smallContext) return;
        const blockSize = Math.max(1, Math.round(Math.pow(48, 1 - progress / 100)));
        if (blockSize === lastBlockSize) return;
        lastBlockSize = blockSize;

        if (blockSize === 1) {
            canvas.hidden = true;
            image.style.visibility = "visible";
            return;
        }

        canvas.width = 164;
        canvas.height = 164;
        small.width = Math.ceil(canvas.width / blockSize);
        small.height = Math.ceil(canvas.height / blockSize);
        smallContext.drawImage(image, 0, 0, small.width, small.height);
        context.imageSmoothingEnabled = false;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(small, 0, 0, small.width, small.height, 0, 0, canvas.width, canvas.height);
        canvas.hidden = false;
        image.style.visibility = "hidden";
    }

    image.addEventListener("load", renderPixels);

    function render(state) {
        find("[data-current-item]").textContent = "Item A";
        find("[data-total]").textContent = String(Math.round(state.accumulatedValue));

        const sampleRing = find("[data-sample-ring]");
        sampleRing.style.setProperty("--progress", `${state.sampleProgress}%`);
        sampleRing.setAttribute("aria-valuenow", state.sampleElapsedMinutes.toFixed(1));
        sampleRing.setAttribute("aria-valuemax", String(state.sampleIntervalMinutes));
        sampleRing.setAttribute("aria-valuetext", `${state.sampleElapsedMinutes.toFixed(1)} von ${state.sampleIntervalMinutes} Minuten`);
        progress = state.durationProgress;
        renderPixels();
    }

    window.startAccumulationSimulation({ widget, render, startFromZero: true, smoothAnimation: true });
})();
