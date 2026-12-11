let backend;
let storage;

// Gültige Werte laut Projektinfo (gleiche Grenzen wie im Plugin-Kern).
const RULES = {
    durationMin: (v) => Number.isFinite(v) && v > 0,
    sampleCount: (v) => Number.isInteger(v) && v > 0,
    startAmount: (v) => Number.isFinite(v) && v >= 0,
    baseRate: (v) => Number.isFinite(v) && v >= 1,
    viewerDivisor: (v) => Number.isFinite(v) && v > 0 && v <= 1
};

function storageChanged() {
    if (migrateItems()) {
        backend.pushStorage();
        return;
    }

    const items = storage.data.items;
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

        row.append($("<td>").append(numberInput(item, "durationMin")));
        row.append($("<td>").append(numberInput(item, "sampleCount")));
        row.append($("<td>").append(numberInput(item, "startAmount")));
        row.append($("<td>").append(numberInput(item, "baseRate")));
        row.append($("<td>").append(numberInput(item, "viewerDivisor")));

        row.append($("<td>").addClass("value").text(displayAmount(amountOf(item))));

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

// Input für ein Zahlenfeld. Ungültige Werte werden rot markiert und nicht gespeichert.
function numberInput(item, field) {
    const input = $("<input>").val(item[field]);
    input.on("change", () => {
        const value = Number(input.val());
        if (input.val().trim() === "" || !RULES[field](value)) {
            input.addClass("invalid");
            input.attr("title", "Ungültiger Wert");
            return;
        }
        input.removeClass("invalid");
        input.removeAttr("title");
        item[field] = value;
        backend.pushStorage();
    });
    return input;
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

function displayAmount(amount) {
    return String(Math.round(Number(amount) || 0));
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

function nextItem(run) {
    run.currentIndex++;
    run.itemStartedAt = Date.now();
    run.pausedAt = null;
    run.pausedTotalMs = 0;
    run.samplesDone = 0;
    if (run.currentIndex >= storage.data.items.length) {
        run.status = "finished";
    }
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
        nextItem(run);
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
    $("#start").text(run.status === "paused" ? "Fortsetzen" : run.status === "finished" ? "Neu starten" : "Start");

    if (!item || run.status === "stopped") {
        $("#currentName").text(item ? item.name : "–");
        $("#currentAmount").text(item ? displayAmount(amountOf(item)) : "0");
        $("#timeText").text("");
        $("#timeBar").css("width", "0%");
        return;
    }

    const durationMs = item.durationMin * 60000;
    const passed = Math.min(elapsedMs(), durationMs);
    $("#currentName").text(item.name);
    $("#currentAmount").text(displayAmount(amountOf(item)));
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
    const now = Date.now();
    if (run.status === "finished") {
        if (!confirm("Neuer Durchlauf? Die gesammelten Mengen werden zurückgesetzt.")) return;
    }
    if (run.status === "stopped" || run.status === "finished") {
        run.status = "running";
        run.currentIndex = 0;
        run.itemStartedAt = now;
        run.pausedAt = null;
        run.pausedTotalMs = 0;
        run.samplesDone = 0;
        run.amounts = {};
    } else if (run.status === "paused") {
        run.pausedTotalMs += now - run.pausedAt;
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

function skip() {
    const run = storage.data.run;
    if (run.status !== "running" && run.status !== "paused") return;
    nextItem(run);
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
    $("#skip").click(skip);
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
