(() => {
    const widget = document.querySelector("#widget1");
    const find = (selector) => widget.querySelector(selector);
    const fallbackIcon = new URL("../shared/assets/chicken-head-placeholder.png", document.baseURI).href;
    const icon = find("[data-item-image-fill] img");
    let data = null;
    let latestViewerCount = null;
    let currentIcon = null;

    function fitWidget() {
        const scale = Math.min(1, innerWidth / 250, innerHeight / 300);
        widget.style.transform = `scale(${scale})`;
    }

    function render() {
        const run = data?.run;
        const item = data?.items?.[run?.currentIndex];
        const duration = Number(item?.durationMin) || 0;
        const interval = Number(item?.sampleCount) > 0
            ? duration / Number(item.sampleCount)
            : Number(item?.sampleEveryMin) || 0;
        const active = run?.status === "running" || run?.status === "paused";
        const end = run?.status === "paused" ? run.pausedAt : Date.now();
        const elapsed = active && run.itemStartedAt != null && end != null
            ? Math.max(0, (end - run.itemStartedAt - (run.pausedTotalMs || 0)) / 60000)
            : 0;
        const durationProgress = duration > 0 ? Math.min(100, elapsed / duration * 100) : 0;
        const sampleElapsed = interval > 0 ? Math.max(0, elapsed - (run?.samplesDone || 0) * interval) : 0;
        const sampleProgress = interval > 0 ? Math.min(100, sampleElapsed / interval * 100) : 0;
        const amount = item ? (run.amounts?.[item.id] ?? item.startAmount ?? 0) : 0;

        find("[data-current-item]").textContent = item?.name || "–";
        find("[data-total]").textContent = String(Math.round(Number(amount) || 0));
        const nextIcon = item?.icon || "";
        if (nextIcon !== currentIcon) {
            currentIcon = nextIcon;
            icon.src = nextIcon || fallbackIcon;
        }

        const ring = find("[data-sample-ring]");
        ring.style.setProperty("--progress", `${sampleProgress}%`);
        ring.style.setProperty("--sample-angle", `${sampleProgress * 3.6}deg`);
        ring.style.setProperty("--sample-visible", sampleProgress > 0 ? "1" : "0");
        ring.setAttribute("aria-valuemax", String(interval));
        ring.setAttribute("aria-valuenow", String(Math.min(sampleElapsed, interval)));
        ring.setAttribute("aria-valuetext", `${sampleElapsed.toFixed(1)} von ${interval.toFixed(1)} Minuten`);
        find("[data-item-image-fill]").style.setProperty("--duration-progress", `${durationProgress}%`);
        const sand = find("[data-sand]");
        sand.style.setProperty("--duration-progress", `${durationProgress}%`);
        sand.hidden = run?.status !== "running" || durationProgress >= 100;
        requestAnimationFrame(render);
    }

    icon.addEventListener("error", () => {
        if (icon.src !== fallbackIcon) icon.src = fallbackIcon;
    });
    const storage = new AccumulationStorage(() => { data = storage.data; });
    new Backend((backend) => {
        window.subscribeToViewership(backend, (count) => { latestViewerCount = count; });
    }, storage);

    fitWidget();
    addEventListener("resize", fitWidget);
    requestAnimationFrame(render);
})();
