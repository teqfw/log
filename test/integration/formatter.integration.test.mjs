import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {afterEach, describe, it} from 'node:test';

import TeqFw_Di_Container from '@teqfw/di';
import TeqFw_Di_Node_Registry_Namespace from '@teqfw/di/node/registry/namespace';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_ROOT = path.resolve(__dirname, '../..');
const originalConsole = globalThis.console;

/** @type {{method: string, args: any[]}[]} */
const calls = [];

afterEach(() => {
    globalThis.console = originalConsole;
    calls.length = 0;
});

/** @param {string[]} [preprocessors] */
async function createContainer(preprocessors = []) {
    const namespaces = await new TeqFw_Di_Node_Registry_Namespace({fs, path, appRoot: APP_ROOT}).build();
    const mappings = namespaces.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext}));
    mappings.push({
        prefix: 'TeqFw_Log_Test_',
        target: path.join(APP_ROOT, 'test/fixtures'),
        defaultExt: '.mjs',
    });
    return new TeqFw_Di_Container({namespaces: mappings, preprocessors});
}

/** Installs a console fake that captures the actual output call. */
function installConsole() {
    /** @type {Record<string, (...args: any[]) => void>} */
    const mock = {
        debug: (...args) => calls.push({method: 'debug', args}),
        info: (...args) => calls.push({method: 'info', args}),
        warn: (...args) => calls.push({method: 'warn', args}),
        error: (...args) => calls.push({method: 'error', args}),
    };
    globalThis.console = /** @type {any} */ (mock);
}

describe('Integration: Console Writer formatter selection through DI', () => {
    it('uses the default text formatter through its declared dependency', async () => {
        const container = await createContainer();
        const writer = await container.get('TeqFw_Log_Console_Writer$');
        installConsole();
        writer.write({level: 'info', source: 'App_A', message: 'loaded', data: {id: 1}});

        assert.equal(calls.length, 1);
        assert.equal(calls[0].args.length, 1);
        assert.match(calls[0].args[0], /\[info\] App_A: loaded/);
        assert.match(calls[0].args[0], /\{"id":1\}/);
    });

    it('selects the supplied JSON formatter through a configured Container preprocessor', async () => {
        const container = await createContainer(['TeqFw_Log_Test_Formatter_Preprocessor__json$']);
        const writer = await container.get('TeqFw_Log_Console_Writer$');
        installConsole();
        writer.write({
            level: 'error',
            source: 'App_A',
            message: 'failed\nnow',
            time: '2026-01-02T03:04:05.006Z',
            data: {count: 2n},
        });

        assert.equal(calls.length, 1);
        assert.equal(calls[0].args.length, 1);
        assert.deepEqual(JSON.parse(calls[0].args[0]), {
            time: '2026-01-02T03:04:05.006Z',
            level: 'error',
            source: 'App_A',
            message: 'failed\nnow',
            data: {count: '2'},
        });
    });

    it('selects a compatible host formatter through a configured Container preprocessor', async () => {
        const container = await createContainer(['TeqFw_Log_Test_Formatter_Preprocessor__custom$']);
        const writer = await container.get('TeqFw_Log_Console_Writer$');
        installConsole();
        writer.write({level: 'warn', source: 'App_A', message: 'custom output'});

        assert.deepEqual(calls, [{method: 'warn', args: ['custom:warn:custom output']}]);
    });
});
