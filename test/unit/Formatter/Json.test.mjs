import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import TeqFw_Log_Formatter_Json from '../../../src/Formatter/Json.mjs';

describe('TeqFw_Log_Formatter_Json', () => {
    it('emits one parseable JSON object with the record fields', () => {
        const formatter = new TeqFw_Log_Formatter_Json();
        /** @type {TeqFw_Log_Record} */
        const record = {
            time: '2026-01-02T03:04:05.006Z',
            level: 'info',
            source: 'App_A',
            message: 'line one\nline two',
            data: {requestId: 'req-1', nested: {enabled: true}},
        };
        const output = formatter.format(record);
        const parsed = JSON.parse(output);

        assert.equal(output.split(/\r\n|\r|\n|\u2028|\u2029/).length, 1);
        assert.deepEqual(parsed, record);
    });

    it('preserves repeated non-cyclic references and escapes Unicode line separators', () => {
        const formatter = new TeqFw_Log_Formatter_Json();
        const shared = {value: 'same'};
        const output = formatter.format({
            level: 'info',
            message: 'before\u2028after\u2029',
            data: {left: shared, right: shared, separator: '\u2028'},
        });
        const parsed = JSON.parse(output);

        assert.equal(output.includes('\u2028'), false);
        assert.equal(output.includes('\u2029'), false);
        assert.deepEqual(parsed.data, {left: {value: 'same'}, right: {value: 'same'}, separator: '\u2028'});
    });

    it('retains exception details, serializes BigInt and marks cycles without mutating the record', () => {
        const formatter = new TeqFw_Log_Formatter_Json();
        const rootCause = new Error('root');
        const error = new Error('broken', {cause: rootCause});
        /** @type {Error & {code?: string}} */ (error).code = 'E_TEST';
        const nested = /** @type {any} */ ({});
        nested.self = nested;
        const data = {count: 12n, err: error, nested};
        /** @type {TeqFw_Log_Record} */
        const record = {level: 'error', message: 'failed\nnow', data};
        const parsed = JSON.parse(formatter.format(record));

        assert.equal(parsed.message, 'failed\nnow');
        assert.equal(parsed.data.count, '12');
        assert.equal(parsed.data.nested.self, '[Circular]');
        assert.equal(parsed.data.err.name, 'Error');
        assert.equal(parsed.data.err.message, 'broken');
        assert.equal(parsed.data.err.stack, error.stack);
        assert.equal(parsed.data.err.code, 'E_TEST');
        assert.equal(parsed.data.err.cause.message, 'root');
        assert.equal(error.cause, rootCause);
        assert.equal(data.nested, nested);
        assert.equal(data.count, 12n);
    });
});
