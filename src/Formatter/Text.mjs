// @ts-check

/**
 * @namespace TeqFw_Log_Formatter_Text
 * @description Compact, single-line human-readable record formatter.
 */

/**
 * Serializes structured data for one physical output line.
 * BigInt becomes a string, cyclic references become `[Circular]`, repeated
 * non-cyclic references retain their serialized value, and Error fields are
 * copied into a JSON-compatible object.
 *
 * @param {unknown} value
 * @returns {string}
 */
function stringify(value) {
    /** @param {unknown} item @param {Array<object>} ancestors @returns {unknown} */
    const normalize = function (item, ancestors) {
        if (typeof item === 'bigint') return String(item);
        if ((item === null) || (typeof item !== 'object')) return item;
        if (ancestors.includes(item)) return '[Circular]';
        if (item instanceof Date) return item.toJSON();

        ancestors.push(item);
        let result;
        if (item instanceof Error) {
            /** @type {Record<string, unknown>} */
            const normalized = {name: item.name, message: item.message};
            if (item.stack !== undefined) normalized.stack = item.stack;
            if ('code' in item) normalized.code = /** @type {Error & {code?: unknown}} */ (item).code;
            if ('cause' in item) normalized.cause = item.cause;
            for (const key of Object.keys(item)) {
                if (!['name', 'message', 'stack', 'code', 'cause'].includes(key)) {
                    normalized[key] = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (item))[key];
                }
            }
            result = normalize(normalized, ancestors);
        } else if (Array.isArray(item)) {
            result = item.map((value) => normalize(value, ancestors));
        } else {
            /** @type {Record<string, unknown>} */
            const normalized = Object.create(null);
            for (const key of Object.keys(item)) {
                normalized[key] = normalize(/** @type {Record<string, unknown>} */ (item)[key], ancestors);
            }
            result = normalized;
        }
        ancestors.pop();
        return result;
    };
    return (JSON.stringify(normalize(value, [])) ?? 'null').replace(/[\u2028\u2029]/g, (char) =>
        char === '\u2028' ? '\\u2028' : '\\u2029'
    );
}

/**
 * @param {TeqFw_Log_TimeValue} value
 * @returns {string}
 */
function formatTime(value) {
    const date = value instanceof Date ? value : new Date(value ?? NaN);
    if (Number.isNaN(date.getTime())) return 'invalid-time';

    /** @param {number} number @param {number} [width] @returns {string} */
    const pad = (number, width = 2) => String(number).padStart(width, '0');
    const offsetMinutes = -date.getTimezoneOffset();
    const offsetSign = offsetMinutes >= 0 ? '+' : '-';
    const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
    const offsetRemainder = Math.abs(offsetMinutes) % 60;
    return `${pad(date.getFullYear(), 4)}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
        + `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`
        + `(${offsetSign}${pad(offsetHours)}:${pad(offsetRemainder)})`;
}

/** Escapes line separators in fields that are rendered outside JSON. @param {string} value @returns {string} */
function escapeLineBreaks(value) {
    return value.replace(/[\r\n\u2028\u2029]/g, (char) => {
        if (char === '\r') return '\\r';
        if (char === '\n') return '\\n';
        if (char === '\u2028') return '\\u2028';
        return '\\u2029';
    });
}

export default class Formatter {
    /** Creates the default text formatter. */
    constructor() {
        /**
         * @param {TeqFw_Log_Record} record
         * @returns {string}
         */
        this.format = function (record) {
            let result = `${formatTime(record.time)} [${record.level}] ${escapeLineBreaks(record.source ?? 'unknown')}: `
                + escapeLineBreaks(record.message);
            if (record.data !== undefined) result += ` ${stringify(record.data)}`;
            return result;
        };
        Object.freeze(this);
    }
}
