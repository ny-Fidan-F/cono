class AccumulationStorage {
    constructor(onDataChanged) {
        this.onDataChanged = onDataChanged;
        this.data = {
            items: [
                {
                    id: "item-1",
                    name: "ISK",
                    icon: "",
                    durationMin: 0.5,
                    sampleEveryMin: 0.1,
                    startAmount: 10,
                    baseRate: 1,
                    viewerDivisor: 50
                },
                {
                    id: "item-2",
                    name: "PLEX",
                    icon: "",
                    durationMin: 0.5,
                    sampleEveryMin: 0.1,
                    startAmount: 0,
                    baseRate: 2,
                    viewerDivisor: 50
                }
            ],
            run: {
                status: "stopped",
                currentIndex: 0,
                itemStartedAt: null,
                pausedAt: null,
                pausedTotalMs: 0,
                samplesDone: 0,
                amounts: {},
                lastViewerCount: 0
            },
            simulation: {
                enabled: true,
                viewerCount: 100
            }
        };
    }
}

class Backend {
    constructor(url, storage) {
        this.storage = storage;
        setTimeout(() => storage.onDataChanged(), 0);
    }

    pushStorage() {
        this.storage.onDataChanged();
    }
}
