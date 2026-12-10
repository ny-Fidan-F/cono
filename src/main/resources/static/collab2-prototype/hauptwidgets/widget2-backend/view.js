(() => {
    const widget = document.querySelector("#widget2");
    const list = widget.querySelector("[data-items]");
    const fallbackIcon = new URL("../shared/assets/chicken-icon.png", document.baseURI).href;
    let data = null;

    function fitWidget() {
        const height = widget.offsetHeight;
        widget.style.transform = `scale(${Math.min(1, innerWidth / 330, innerHeight / height)})`;
    }

    function elapsedMinutes(run) {
        if (!run || run.itemStartedAt == null || !["running", "paused"].includes(run.status)) return 0;
        const end = run.status === "paused" ? run.pausedAt : Date.now();
        return end == null ? 0 : Math.max(0, (end - run.itemStartedAt - (run.pausedTotalMs || 0)) / 60000);
    }

    function renderItems() {
        const items = Array.isArray(data?.items) ? data.items : [];
        const run = data?.run || {};
        list.replaceChildren();

        items.forEach((item, index) => {
            const row = document.createElement("li");
            row.className = "item-row";
            const isCurrent = index === run.currentIndex && run.status !== "finished";
            const isNext = index === run.currentIndex + 1 && run.status !== "finished";
            const statusClass = isCurrent ? "active" : isNext ? "next" : "waiting";
            const statusText = run.status === "finished" || index < run.currentIndex
                ? "ABGESCHLOSSEN" : isCurrent ? "AKTUELL" : isNext ? "ALS NÄCHSTES" : "WARTET";

            const marker = document.createElement("span");
            marker.className = `item-marker item-marker--${statusClass}`;
            const img = document.createElement("img");
            img.alt = "";
            img.src = item.icon || fallbackIcon;
            img.addEventListener("error", () => { if (img.src !== fallbackIcon) img.src = fallbackIcon; });
            marker.append(img);

            const description = document.createElement("div");
            description.className = "item-description";
            const name = document.createElement("span");
            name.className = "item-name";
            name.textContent = item.name || "–";
            const duration = document.createElement("span");
            duration.className = "item-duration";
            duration.dataset.durationIndex = String(index);
            description.append(name, duration);

            const value = document.createElement("strong");
            value.className = "item-value";
            value.textContent = String(Math.round(Number(run.amounts?.[item.id] ?? item.startAmount ?? 0) || 0));
            const status = document.createElement("span");
            status.className = `item-status item-status--${statusClass}`;
            const dot = document.createElement("span");
            dot.className = "status-dot";
            dot.setAttribute("aria-hidden", "true");
            status.append(dot, document.createTextNode(statusText));
            row.append(marker, description, value, status);
            list.append(row);
        });

        widget.style.height = `${Math.max(120, 66 + items.length * 47)}px`;
        renderDurations();
        fitWidget();
    }

    function renderDurations() {
        if (!data) return;
        const run = data.run || {};
        list.querySelectorAll("[data-duration-index]").forEach((element) => {
            const index = Number(element.dataset.durationIndex);
            const duration = Number(data.items[index]?.durationMin) || 0;
            const isActive = index === run.currentIndex && ["running", "paused"].includes(run.status);
            element.textContent = isActive
                ? `${Math.min(elapsedMinutes(run), duration).toFixed(1)} / ${duration} min`
                : `${duration} min`;
        });
    }

    const storage = new AccumulationStorage(() => {
        data = storage.data;
        renderItems();
    });
    new Backend(undefined, storage);
    addEventListener("resize", fitWidget);
    setInterval(renderDurations, 1000);
    fitWidget();
})();
