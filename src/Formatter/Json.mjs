// @ts-check

/**
 * @namespace TeqFw_Log_Formatter_Json
 * @description One-object-per-line JSON record formatter.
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

export default class Formatter {
    /** Creates the JSON formatter. */
    constructor() {
        /**
         * @param {TeqFw_Log_Record} record
         * @returns {string}
         */
        this.format = function (record) {
            /** @type {Record<string, unknown>} */
            const result = {
                time: record.time,
                level: record.level,
                source: record.source,
                message: record.message,
            };
            if (record.data !== undefined) result.data = record.data;
            return stringify(result);
        };
        Object.freeze(this);
    }
}
