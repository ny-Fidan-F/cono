let backend;
let storage;
let runState = emptyRun();
const simulation = { enabled: true, viewerCount: 100 };

// "local": Das Dashboard führt Befehle selbst aus und rechnet.
// "plugin": Befehle gehen über /app/object an den Plugin-Kern, das Dashboard rechnet nicht.
// Erst umstellen, wenn Fidans Plugin-Kern aktiv ist und das Befehlsformat abgestimmt ist.
const COMMAND_MODE = "local";
const COMMAND_TIMEOUT_MS = 5000;
const pendingCommands = new Map();


function hasMaxOneDecimal(v) {
    return Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;
}

const RULES = {
    durationMin: (v) => Number.isFinite(v) && v > 0 && hasMaxOneDecimal(v),
    sampleCount: (v) => Number.isInteger(v) && v > 0,
    startAmount: (v) => Number.isFinite(v) && v >= 0 && hasMaxOneDecimal(v),
    baseRate: (v) => Number.isFinite(v) && v >= 1 && hasMaxOneDecimal(v),
    viewerDivisor: (v) => Number.isFinite(v) && v > 0 && v <= 1 && hasMaxOneDecimal(v)
};

function storageChanged() {
    if (migrateItems()) {
        backend.pushStorage();
        return;
    }

    const items = storage.data.items;
    $("#simEnabled").prop("checked", simulation.enabled);
    $("#simViewers").val(simulation.viewerCount);
    $("#items").empty();
 
    items.forEach((item, index) => {
        const row = $("<tr>");
        if (index === runState.currentIndex && runState.status !== "stopped") {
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

// Alte Items mit sampleEveryMin auf sampleCount umstellen. Gibt true zurück, wenn etwas geändert wurde.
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
    const amount = runState.amounts[item.id];
    if (amount === undefined) {
        return item.startAmount;
    }
    return amount;
}

function elapsedMs() {
    const run = runState;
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

// Berechnung im Dashboard. Läuft nur im Modus "local".
function tick() {
    const run = runState;
    if (COMMAND_MODE !== "local" || run.status !== "running") {
        showLive();
        return;
    }

    const item = storage.data.items[run.currentIndex];
    if (!item) {
        run.status = "finished";
        saveRun();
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
        saveRun();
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
    const run = runState;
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


function sendCommand(type) {
    const command = {
        plugin: "accumulation",
        type: type,
        commandId: "cmd-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8)
    };

    if (COMMAND_MODE === "local") {
        runCommandLocally(command);
        return;
    }

    pendingCommands.set(command.commandId, setTimeout(() => {
        pendingCommands.delete(command.commandId);
        $("#commandInfo").text("Plugin-Kern nicht erreichbar: \"" + type + "\" wurde nicht bestätigt.");
    }, COMMAND_TIMEOUT_MS));
    $("#commandInfo").text("\"" + type + "\" gesendet, warte auf Bestätigung …");
    backend.sendObject("/app/object", command);
}

// Antwort des Plugin-Kerns. Das Format ist noch nicht mit Fidan abgestimmt.
function commandResultReceived(message) {
    if (!message || message.plugin !== "accumulation" || !pendingCommands.has(message.commandId)) return;
    clearTimeout(pendingCommands.get(message.commandId));
    pendingCommands.delete(message.commandId);
    $("#commandInfo").text(message.ok === false ? "Befehl abgelehnt." : "");
}

function runCommandLocally(command) {
    const run = runState;
    const now = Date.now();

    if (command.type === "start") {
        run.status = "running";
        run.currentIndex = 0;
        run.itemStartedAt = now;
        run.pausedAt = null;
        run.pausedTotalMs = 0;
        run.samplesDone = 0;
        run.amounts = {};
    } else if (command.type === "pause" && run.status === "running") {
        run.status = "paused";
        run.pausedAt = now;
    } else if (command.type === "resume" && run.status === "paused") {
        run.pausedTotalMs += now - run.pausedAt;
        run.pausedAt = null;
        run.status = "running";
    } else if (command.type === "skip" && (run.status === "running" || run.status === "paused")) {
        nextItem(run);
    } else if (command.type === "reset") {
        runState = {
            status: "stopped",
            currentIndex: 0,
            itemStartedAt: null,
            pausedAt: null,
            pausedTotalMs: 0,
            samplesDone: 0,
            amounts: {},
            lastViewerCount: run.lastViewerCount || 0
        };
    } else {
        return;
    }
    saveRun();
}

function start() {
    const status = runState.status;
    if (status === "paused") {
        sendCommand("resume");
    } else if (status === "finished") {
        if (!confirm("Neuer Durchlauf? Die gesammelten Mengen werden zurückgesetzt.")) return;
        sendCommand("start");
    } else if (status === "stopped") {
        sendCommand("start");
    }
}

function pause() {
    sendCommand("pause");
}

function skip() {
    sendCommand("skip");
}

function reset() {
    if (!confirm("Alles zurücksetzen?")) return;
    sendCommand("reset");
}

function runReceived(event) {
    if (event.uuid !== RUN_UUID) return;
    if (event.data === null) {
        if (COMMAND_MODE === "local") saveRun();
        return;
    }
    const value = JSON.parse(event.data);
    runState = value && value.run ? value.run : emptyRun();
    storageChanged();
}

function saveRun() {
    backend.sendObject("/app/store", { uuid: RUN_UUID, data: JSON.stringify({ run: runState }) });
}

function currentViewers() {
    if (simulation.enabled) {
        return simulation.viewerCount;
    }
    return runState.lastViewerCount;
}

$(() => {
    storage = new AccumulationStorage(storageChanged);
    backend = new Backend((connected) => {
        connected.subscribe("/topic/object", commandResultReceived);
        connected.stompClient.subscribe("/topic/store", (frame) => runReceived(JSON.parse(frame.body)));
        connected.sendStr("/app/loadFromStorage", RUN_UUID);
    }, storage);
    $("#addItem").click(addItem);
    $("#start").click(start);
    $("#pause").click(pause);
    $("#skip").click(skip);
    $("#reset").click(reset);
    $("#simEnabled").on("change", () => {
        simulation.enabled = $("#simEnabled").prop("checked");
        showLive();
    });

    $("#simViewers").on("change", () => {
        simulation.viewerCount = Number($("#simViewers").val());
        showLive();
    });

    setInterval(tick, 1000);
});
