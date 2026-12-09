import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import TeqFw_Log_Formatter_Text from '../../../src/Formatter/Text.mjs';

describe('TeqFw_Log_Formatter_Text', () => {
    it('emits one physical line with the timestamp, message, and nested structured data', () => {
        const formatter = new TeqFw_Log_Formatter_Text();
        const output = formatter.format({
            level: 'info',
            message: 'line one\nline two',
            source: 'App_A',
            time: '2026-01-02T03:04:05.006Z',
            data: {nested: {value: 3}, list: [1, 2]},
        });

        assert.equal(output.split(/\r\n|\r|\n|\u2028|\u2029/).length, 1);
        assert.match(output, /\[info\] App_A: line one\\nline two/);
        assert.match(output, /\{"nested":\{"value":3\},"list":\[1,2\]\}/);
    });

    it('preserves repeated non-cyclic references and escapes Unicode line separators', () => {
        const formatter = new TeqFw_Log_Formatter_Text();
        const shared = {value: 'same'};
        const output = formatter.format({
            level: 'info',
            message: 'before\u2028after\u2029',
            data: {left: shared, right: shared, separator: '\u2028'},
        });

        assert.equal(output.includes('\u2028'), false);
        assert.equal(output.includes('\u2029'), false);
        assert.match(output, /"left":\{"value":"same"\},"right":\{"value":"same"\}/);
    });

    it('serializes BigInt, cyclic references, and useful error fields without mutating data', () => {
        const formatter = new TeqFw_Log_Formatter_Text();
        const cause = new Error('root cause');
        /** @type {Error & {code?: string}} */
        const error = new Error('request failed', {cause});
        error.code = 'E_TEST';
        const data = {count: 9n, err: error, nested: /** @type {any} */ ({})};
        data.nested.self = data.nested;
        const originalCause = error.cause;
        const output = formatter.format({level: 'error', message: 'failed\nnow', data});

        assert.equal(output.split(/\r\n|\r|\n|\u2028|\u2029/).length, 1);
        assert.match(output, /"count":"9"/);
        assert.match(output, /"self":"\[Circular\]"/);
        assert.match(output, /"name":"Error"/);
        assert.match(output, /"message":"request failed"/);
        assert.match(output, /"stack":"Error: request failed/);
        assert.match(output, /"code":"E_TEST"/);
        assert.match(output, /"cause":\{"name":"Error","message":"root cause"/);
        assert.equal(error.cause, originalCause);
        assert.equal(data.nested.self, data.nested);
        assert.equal(data.count, 9n);
    });
});
