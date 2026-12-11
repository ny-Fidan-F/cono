/* Gemeinsames Protokoll für Dashboard und Widgets. Nur ein Widget darf master sein. */
(() => {
    const CONFIG_UUID = "5827605d-95b2-4c26-9404-5039e2fd1173";
    const RUN_UUID = "8ceebac2-c38c-4a53-80ea-10598c04db23";
    const emptyRun = () => ({
        status: "stopped",
        currentIndex: 0,
        itemStartedAt: null,
        pausedAt: null,
        pausedTotalMs: 0,
        samplesDone: 0,
        amounts: {},
        lastViewerCount: null
    });

    class AccumulationBackend {
        constructor({ master = false, onChange = () => {}, onError = console.error } = {}) {
            this.master = master;
            this.onChange = onChange;
            this.onError = onError;
            this.config = { items: [] };
            this.run = emptyRun();
            this.loaded = new Set();
            this.viewers = null;
            this.seenCommands = new Set();
            this.backend = new Backend((backend) => {
                this.loaded.clear();
                this.viewers = null;
                // Backend selbst belegt bereits /topic/store; zusätzlicher direkter Listener.
                backend.stompClient.subscribe('/topic/store', frame => this.receiveStorage(JSON.parse(frame.body)));
                backend.subscribe('/topic/object', message => this.receiveCommand(message));
                window.subscribeToViewership(backend, count => { this.viewers = count; });
                backend.sendStr('/app/loadFromStorage', CONFIG_UUID);
                backend.sendStr('/app/loadFromStorage', RUN_UUID);
            });
            if (master) this.timer = setInterval(() => this.tick(), 1000);
        }

        receiveStorage(event) {
            if (event.uuid !== CONFIG_UUID && event.uuid !== RUN_UUID) return;
            try {
                const value = event.data == null ? null : JSON.parse(event.data);
                if (event.uuid === CONFIG_UUID) this.config = value && Array.isArray(value.items) ? value : { items: [] };
                else this.run = value && value.run ? value.run : emptyRun();
                this.loaded.add(event.uuid);
                this.onChange({ items: this.config.items, run: this.run });
            } catch (error) { this.onError(error); }
        }

        saveRun() {
            this.backend.sendObject('/app/store', { uuid: RUN_UUID, data: JSON.stringify({ run: this.run }) });
            this.onChange({ items: this.config.items, run: this.run });
        }

        tick() {
            if (!this.backend.stompClient?.connected || this.loaded.size !== 2 || this.run.status !== 'running' || this.viewers === null) return;
            try {
                const next = window.AccumulationCore.advance({ items: this.config.items, run: this.run }, this.viewers);
                if (next) { this.run = next.run; this.saveRun(); }
            } catch (error) { this.onError(error); }
        }

        receiveCommand(message) {
            if (!this.master || message?.plugin !== 'accumulation' || typeof message.commandId !== 'string'
                || !message.commandId || !['start', 'pause', 'resume', 'reset', 'skip'].includes(message.type)) return;
            if (this.loaded.size !== 2 || this.seenCommands.has(message.commandId) || this.run.lastCommandId === message.commandId) return;
            const now = Date.now();
            let error = null;
            switch (message.type) {
                case 'start':
                    if (!['stopped', 'finished'].includes(this.run.status) || this.config.items.length === 0) error = 'Start nur mit Items im gestoppten oder abgeschlossenen Zustand möglich';
                    else {
                        if (this.run.status === 'finished') this.run = emptyRun();
                        this.run.status = 'running';
                        this.run.itemStartedAt = now;
                    }
                    break;
                case 'pause':
                    if (this.run.status !== 'running') error = 'Der Lauf ist nicht aktiv';
                    else { this.run.status = 'paused'; this.run.pausedAt = now; }
                    break;
                case 'resume':
                    if (this.run.status !== 'paused') error = 'Der Lauf ist nicht pausiert';
                    else { this.run.pausedTotalMs += now - this.run.pausedAt; this.run.pausedAt = null; this.run.status = 'running'; }
                    break;
                case 'reset': this.run = emptyRun(); break;
                case 'skip':
                    if (!['running', 'paused'].includes(this.run.status)) error = 'Kein laufendes Item';
                    else {
                        this.run.currentIndex++;
                        this.run.samplesDone = 0;
                        this.run.pausedTotalMs = 0;
                        this.run.itemStartedAt = now;
                        if (this.run.status === 'paused') this.run.pausedAt = now;
                        if (this.run.currentIndex >= this.config.items.length) this.run.status = 'finished';
                    }
                    break;
            }
            this.seenCommands.add(message.commandId);
            if (this.seenCommands.size > 1000) this.seenCommands.delete(this.seenCommands.values().next().value);
            if (!error) { this.run.lastCommandId = message.commandId; this.saveRun(); }
            this.backend.sendObject('/app/object', { plugin: 'accumulation', type: 'ack', commandId: message.commandId, ok: !error, error });
        }
    }
    window.AccumulationBackend = AccumulationBackend;
    window.AccumulationProtocol = Object.freeze({ CONFIG_UUID, RUN_UUID });
})();
