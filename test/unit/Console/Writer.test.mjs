import assert from 'node:assert/strict';
import {afterEach, beforeEach, describe, it} from 'node:test';

import TeqFw_Log_Console_Writer from '../../../src/Console/Writer.mjs';

describe('TeqFw_Log_Console_Writer', () => {
    const originalConsole = globalThis.console;
    /** @type {{method: string, args: any[]}[]} */
    const calls = [];

    beforeEach(() => {
        calls.length = 0;
        /** @type {Record<string, (...args: any[]) => void>} */
        const mock = {
            debug: (...args) => calls.push({method: 'debug', args}),
            info: (...args) => calls.push({method: 'info', args}),
            warn: (...args) => calls.push({method: 'warn', args}),
            error: (...args) => calls.push({method: 'error', args}),
            log: (...args) => calls.push({method: 'log', args}),
        };
        globalThis.console = /** @type {any} */ (mock);
    });

    afterEach(() => {
        globalThis.console = originalConsole;
    });

    it('maps levels to deterministic console methods and passes one formatted string', () => {
        const writer = new TeqFw_Log_Console_Writer({formatter: {format: (record) => record.message}});
        writer.write({level: 'trace', message: 't', source: 'App_A'});
        writer.write({level: 'debug', message: 'd', source: 'App_A'});
        writer.write({level: 'info', message: 'i', source: 'App_A'});
        writer.write({level: 'warn', message: 'w', source: 'App_A'});
        writer.write({level: 'error', message: 'e', source: 'App_A'});
        writer.write({level: 'fatal', message: 'f', source: 'App_A'});

        assert.deepEqual(calls.map((item) => item.method), ['debug', 'debug', 'info', 'warn', 'error', 'error']);
        assert.deepEqual(calls.map((item) => item.args), [['t'], ['d'], ['i'], ['w'], ['e'], ['f']]);
    });

    it('uses the injected formatter and leaves record handling to that formatter', () => {
        /** @type {TeqFw_Log_Record} */
        const record = {level: 'info', message: 'one\ntwo', source: 'App_A', data: {requestId: 'req-1'}};
        let received;
        const writer = new TeqFw_Log_Console_Writer({
            formatter: {format: (value) => {
                received = value;
                return 'custom representation';
            }},
        });
        writer.write(record);

        assert.equal(received, record);
        assert.deepEqual(calls[0], {method: 'info', args: ['custom representation']});
    });

    it('supports a missing console object in browser-like runtimes', () => {
        globalThis.console = /** @type {any} */ (undefined);
        const writer = new TeqFw_Log_Console_Writer({formatter: {format: () => 'record'}});
        assert.doesNotThrow(() => writer.write({level: 'info', message: 'x'}));
    });
});
