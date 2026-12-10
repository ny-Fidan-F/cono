/* Reine Berechnung für einen Sample-Schritt. Änderungen werden erst nach
 * erfolgreicher gemeinsamer Zustandsaktualisierung übernommen. */
(() => {
    function calculateSample(item, currentAmount, viewerCount) {
        const amount = Number(currentAmount);
        const baseRate = Number(item?.baseRate);
        const divisor = Number(item?.viewerDivisor);
        if (!Number.isFinite(amount) || amount < 0 || !Number.isFinite(baseRate)
            || baseRate < 1 || !Number.isFinite(divisor) || divisor <= 0 || divisor > 1
            || !Number.isSafeInteger(viewerCount) || viewerCount < 0) {
            throw new RangeError("Ungültige Einstellungen oder Zuschauerzahl");
        }
        return amount + baseRate * (1 + viewerCount / divisor);
    }

    function sampleIntervalMinutes(item) {
        const duration = Number(item?.durationMin);
        const count = Number(item?.sampleCount);
        if (!Number.isFinite(duration) || duration <= 0 || !Number.isSafeInteger(count) || count <= 0) {
            throw new RangeError("Itemdauer und Sample-Anzahl müssen gültig sein");
        }
        return duration / count;
    }

    // Berechnet einen neuen Zustand ohne den übergebenen Zustand zu verändern.
    function advance(state, viewerCount, now = Date.now()) {
        if (!state?.run || !Array.isArray(state.items)) throw new TypeError("Ungültiger Zustand");
        if (state.run.status !== "running") return null;
        if (!Number.isSafeInteger(viewerCount) || viewerCount < 0) return null;
        const run = structuredClone(state.run);
        if (!Number.isInteger(run.currentIndex) || run.currentIndex < 0
            || !Number.isInteger(run.samplesDone) || run.samplesDone < 0
            || !Number.isFinite(run.itemStartedAt) || !Number.isFinite(now)) {
            throw new RangeError("Ungültiger Laufzeit-Zustand");
        }
        run.amounts = { ...run.amounts };
        let changed = false;
        while (run.currentIndex < state.items.length) {
            const item = state.items[run.currentIndex];
            if (!item || typeof item.id !== "string" || !item.id) throw new TypeError("Item ohne ID");
            const sampleMinutes = sampleIntervalMinutes(item);
            const durationMs = Number(item.durationMin) * 60000;
            const paused = Number(run.pausedTotalMs || 0);
            if (!Number.isFinite(paused) || paused < 0) throw new RangeError("Ungültige Pausendauer");
            const elapsedMs = Math.max(0, now - run.itemStartedAt - paused);
            const due = Math.min(item.sampleCount, Math.floor(Math.min(elapsedMs, durationMs) / (sampleMinutes * 60000) + 1e-9));
            while (run.samplesDone < due) {
                run.amounts[item.id] = calculateSample(item, run.amounts[item.id] ?? item.startAmount ?? 0, viewerCount);
                run.samplesDone++;
                run.lastViewerCount = viewerCount;
                changed = true;
            }
            if (elapsedMs < durationMs || run.samplesDone < item.sampleCount) break;
            run.currentIndex++;
            run.itemStartedAt += durationMs + paused;
            run.pausedTotalMs = 0;
            run.samplesDone = 0;
            changed = true;
        }
        if (run.currentIndex >= state.items.length) {
            run.status = "finished";
            changed = true;
        }
        return changed ? { ...state, run } : null;
    }

    window.AccumulationCore = Object.freeze({ calculateSample, sampleIntervalMinutes, advance });
})();
