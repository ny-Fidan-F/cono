// Ausführen mit: node src/test/js/accumulation-backend.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const shared = path.resolve(__dirname, '../../main/resources/static/collab2-prototype/hauptwidgets/shared');
const messages = [];
let clock = 1_000_000;
class FakeDate extends Date { static now() { return clock; } }
class Backend {
    constructor(callback) {
        this.callback = callback;
        this.handlers = {};
        this.stompClient = { connected: true, subscribe: (topic, fn) => { this.rawStore = fn; } };
    }
    subscribe(topic, fn) { this.handlers[topic] = fn; }
    sendStr(topic, value) { messages.push({ topic, value }); }
    sendObject(topic, value) { messages.push({ topic, value }); }
    connect() { this.callback(this); }
    store(uuid, value) { this.rawStore({ body: JSON.stringify({ uuid, data: value === null ? null : JSON.stringify(value) }) }); }
}
const context = { window: {}, Backend, Date: FakeDate, console, structuredClone, setInterval: () => 1 };
context.window.subscribeToViewership = (backend, fn) => { backend.viewership = fn; };
vm.createContext(context);
for (const file of ['accumulation-core.js', 'accumulation-backend.js']) vm.runInContext(fs.readFileSync(path.join(shared, file), 'utf8'), context);
const { AccumulationBackend, AccumulationProtocol } = context.window;
const item = { id: 'one', name: 'Test', durationMin: 1, sampleCount: 2, startAmount: 0, baseRate: 1, viewerDivisor: 0.5 };
const master = new AccumulationBackend({ master: true });
const display = new AccumulationBackend();
master.backend.connect(); display.backend.connect();
for (const instance of [master, display]) {
    instance.backend.store(AccumulationProtocol.CONFIG_UUID, { items: [item] });
    instance.backend.store(AccumulationProtocol.RUN_UUID, null);
}
const command = (type, commandId) => master.backend.handlers['/topic/object']({ plugin: 'accumulation', type, commandId });
command('start', 'start-1');
assert.equal(master.run.status, 'running');
const duplicateStartMessages = messages.length;
command('start', 'start-1');
assert.equal(messages.length, duplicateStartMessages, 'Dubletter Befehl wird nicht erneut ausgeführt');
clock += 30000;
master.tick();
assert.equal(master.run.samplesDone, 0, 'Kein Sample ohne empfangenen Zuschauerwert');
master.backend.viewership(10);
master.tick();
assert.equal(master.run.amounts.one, 21);
assert.equal(master.run.samplesDone, 1);
master.tick();
assert.equal(master.run.amounts.one, 21, 'Gleiches Sample wird nicht doppelt berechnet');
const before = messages.length;
display.tick();
display.receiveCommand({ plugin: 'accumulation', type: 'reset', commandId: 'other' });
assert.equal(messages.length, before, 'Anzeige-Instanz schreibt keine Zustände');
command('pause', 'pause-1');
assert.equal(master.run.status, 'paused');
clock += 10000;
master.tick();
assert.equal(master.run.amounts.one, 21, 'Während der Pause wird nichts addiert');
command('resume', 'resume-1');
assert.equal(master.run.pausedTotalMs, 10000);
clock += 30000;
master.tick();
assert.equal(master.run.amounts.one, 42);
assert.equal(master.run.status, 'finished');
command('start', 'start-2');
assert.equal(messages.at(-1).value.ok, true, 'Start nach finished beginnt einen neuen Durchlauf');
assert.equal(master.run.status, 'running');
assert.equal(master.run.currentIndex, 0);
assert.equal(Object.keys(master.run.amounts).length, 0, 'Neustart setzt Mengen zurück');
command('reset', 'reset-1');
assert.equal(master.run.status, 'stopped');
const configWrites = messages.filter(message => message.topic === '/app/store' && message.value.uuid === AccumulationProtocol.CONFIG_UUID);
assert.equal(configWrites.length, 0, 'Der Widget-Kern verändert die Dashboard-Konfiguration nicht');
const runWrites = messages.filter(message => message.topic === '/app/store' && message.value.uuid === AccumulationProtocol.RUN_UUID);
assert.ok(runWrites.length > 0, 'Der Widget-Kern speichert seinen Laufzustand');
assert.ok(messages.some(message => message.value?.type === 'ack' && message.value.commandId === 'pause-1' && message.value.ok));
console.log('Accumulation backend: alle Prüfungen bestanden');
