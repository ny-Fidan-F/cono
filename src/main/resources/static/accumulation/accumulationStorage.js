const CONFIG_UUID = "5827605d-95b2-4c26-9404-5039e2fd1173";
const RUN_UUID = "8ceebac2-c38c-4a53-80ea-10598c04db23";

class AccumulationStorage extends Storage {
    constructor(onDataChanged) {
        super(CONFIG_UUID,
                {
                    items: [
                        {
                            id: "item-1",
                            name: "Neues Item",
                            icon: "",
                            durationMin: 60,
                            sampleCount: 12,
                            startAmount: 0,
                            baseRate: 1,
                            viewerDivisor: 0.5
                        }
                    ]
                },
                onDataChanged);
    }
}

function emptyRun() {
    return {
        status: "stopped",
        currentIndex: 0,
        itemStartedAt: null,
        pausedAt: null,
        pausedTotalMs: 0,
        samplesDone: 0,
        amounts: {},
        lastViewerCount: null
    };
}
