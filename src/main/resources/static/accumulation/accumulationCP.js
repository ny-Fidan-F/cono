let backend;
let storage;

function storageChanged() {
    if (migrateItems()) {
        backend.pushStorage();
        return;
    }

    const items = storage.data.items;
    $("#status").text("Status: " + storage.data.run.status);
    $("#simEnabled").prop("checked", storage.data.simulation.enabled);
    $("#simViewers").val(storage.data.simulation.viewerCount);
    $("#items").empty();

    items.forEach((item, index) => {
        const row = $("<tr>");
        if (index === storage.data.run.currentIndex && storage.data.run.status !== "stopped") {
            row.addClass("active");
        }
        const nameInput = $("<input>").addClass("name").val(item.name);
        nameInput.on("change", () => {
            item.name = nameInput.val();
            backend.pushStorage();
        });
        row.append($("<td>").append(nameInput));

        const durationInput = $("<input>").val(item.durationMin);
        durationInput.on("change", () => {
            item.durationMin = Number(durationInput.val());
            backend.pushStorage();
        });
        row.append($("<td>").append(durationInput));

        const sampleInput = $("<input>").val(item.sampleCount);
        sampleInput.on("change", () => {
            item.sampleCount = Number(sampleInput.val());
            backend.pushStorage();
        });
        row.append($("<td>").append(sampleInput));

        const startAmountInput = $("<input>").val(item.startAmount);
        startAmountInput.on("change", () => {
            item.startAmount = Number(startAmountInput.val());
            backend.pushStorage();
        });
        row.append($("<td>").append(startAmountInput));

        const baseRateInput = $("<input>").val(item.baseRate);
        baseRateInput.on("change", () => {
            item.baseRate = Number(baseRateInput.val());
            backend.pushStorage();
        });
        row.append($("<td>").append(baseRateInput));

        const viewerDivisorInput = $("<input>").val(item.viewerDivisor);
        viewerDivisorInput.on("change", () => {
            item.viewerDivisor = Number(viewerDivisorInput.val());
            backend.pushStorage();
        });
        row.append($("<td>").append(viewerDivisorInput));

        row.append($("<td>").addClass("value").text(amountOf(item).toFixed(2)));

        const del = $("<button>").addClass("delete").text("✕");
        del.on("click", () => {
            if (!confirm("Item \"" + item.name + "\" wirklich löschen?")) return;
            storage.data.items = storage.data.items.filter((i) => i.id !== item.id);
            backend.pushStorage();
        });
        row.append($("<td>").append(del));

        $("#items").append(row);
    });

    showLive();
}

// Alte Items mit sampleEveryMin auf sampleCount umstellen.
// Gibt true zurück, wenn etwas geändert wurde.
function migrateItems() {
    let changed = false;
    storage.data.items.forEach((item) => {
        if (item.sampleCount === undefined) {
            const every = Number(item.sampleEveryMin);
            const count = every > 0 ? Math.round(item.durationMin / every) : 1;
            item.sampleCount = Math.max(1, count);
            changed = true;
        }
        if (item.sampleEveryMin !== undefined) {
            delete item.sampleEveryMin;
            changed = true;
        }
    });
    return changed;
}

function amountOf(item) {
    const amount = storage.data.run.amounts[item.id];
    if (amount === undefined) {
        return item.startAmount;
    }
    return amount;
}

function elapsedMs() {
    const run = storage.data.run;
    if (run.itemStartedAt === null) return 0;
    let end = Date.now();
    if (run.status === "paused") end = run.pausedAt;
    return end - run.itemStartedAt - run.pausedTotalMs;
}

function tick() {
    const run = storage.data.run;
    if (run.status !== "running") {
        showLive();
        return;
    }

    const item = storage.data.items[run.currentIndex];
    if (!item) {
        run.status = "finished";
        backend.pushStorage();
        return;
    }

    let changed = false;

    if (run.amounts[item.id] === undefined) {
        run.amounts[item.id] = item.startAmount;
        changed = true;
    }

    const durationMs = item.durationMin * 60000;
    const sampleMs = durationMs / item.sampleCount;
    const passedMs = Math.min(elapsedMs(), durationMs);
    const samplesDue = Math.min(item.sampleCount, Math.floor(passedMs / sampleMs + 1e-9));

    while (run.samplesDone < samplesDue) {
        const viewers = currentViewers();
        run.amounts[item.id] = run.amounts[item.id] + item.baseRate * (1 + viewers / item.viewerDivisor);
        run.samplesDone++;
        changed = true;
    }

    if (elapsedMs() >= durationMs) {
        run.currentIndex++;
        run.itemStartedAt = Date.now();
        run.pausedTotalMs = 0;
        run.samplesDone = 0;
        if (run.currentIndex >= storage.data.items.length) {
            run.status = "finished";
        }
        changed = true;
    }

    if (changed) {
        backend.pushStorage();
    } else {
        showLive();
    }
}

function minutesText(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const min = Math.floor(totalSeconds / 60);
    const sec = String(totalSeconds % 60).padStart(2, "0");
    return min + ":" + sec;
}

function showLive() {
    const run = storage.data.run;
    const item = storage.data.items[run.currentIndex];

    $("#status").text("Status: " + run.status);
    $("#viewerNow").text(currentViewers());

    if (!item || run.status === "stopped") {
        $("#currentName").text(item ? item.name : "–");
        $("#currentAmount").text(item ? amountOf(item).toFixed(2) : "0");
        $("#timeText").text("");
        $("#timeBar").css("width", "0%");
        return;
    }

    const durationMs = item.durationMin * 60000;
    const passed = Math.min(elapsedMs(), durationMs);
    $("#currentName").text(item.name);
    $("#currentAmount").text(amountOf(item).toFixed(2));
    $("#timeText").text(minutesText(passed) + " / " + item.durationMin + " min");
    $("#timeBar").css("width", (passed / durationMs * 100) + "%");
}

function addItem() {
    storage.data.items.push({
        id: "item-" + Date.now(),
        name: "Neues Item",
        icon: "",
        durationMin: 60,
        sampleCount: 12,
        startAmount: 0,
        baseRate: 1,
        viewerDivisor: 0.5
    });
    backend.pushStorage();
}

function start() {
    const run = storage.data.run;
    if (run.status === "stopped") {
        run.status = "running";
        run.itemStartedAt = Date.now();
        run.pausedTotalMs = 0;
    } else if (run.status === "paused") {
        run.pausedTotalMs += Date.now() - run.pausedAt;
        run.pausedAt = null;
        run.status = "running";
    }
    backend.pushStorage();
}

function pause() {
    const run = storage.data.run;
    if (run.status === "running") {
        run.status = "paused";
        run.pausedAt = Date.now();
    }
    backend.pushStorage();
}

function reset() {
    if (!confirm("Alles zurücksetzen?")) return;
    storage.data.run = {
        status: "stopped",
        currentIndex: 0,
        itemStartedAt: null,
        pausedAt: null,
        pausedTotalMs: 0,
        samplesDone: 0,
        amounts: {},
        lastViewerCount: 0
    };
    backend.pushStorage();
}

function currentViewers() {
    if (storage.data.simulation.enabled) {
        return storage.data.simulation.viewerCount;
    }
    return storage.data.run.lastViewerCount;
}

$(() => {
    storage = new AccumulationStorage(storageChanged);
    backend = new Backend(undefined, storage);
    $("#addItem").click(addItem);
    $("#start").click(start);
    $("#pause").click(pause);
    $("#reset").click(reset);
    $("#simEnabled").on("change", () => {
        storage.data.simulation.enabled = $("#simEnabled").prop("checked");
        backend.pushStorage();
    });

    $("#simViewers").on("change", () => {
        storage.data.simulation.viewerCount = Number($("#simViewers").val());
        backend.pushStorage();
    });

    setInterval(tick, 1000);
});
