// @ts-check

/**
 * @namespace TeqFw_Log_Console_Writer
 * @description Reference console writer for browser and Node.js environments.
 */

export default class Writer {
    /**
     * @param {object} deps
     * @param {TeqFw_Log_Formatter} deps.formatter
     */
    constructor({formatter}) {
        /**
         * @param {TeqFw_Log_Record} record
         * @returns {void}
         */
        this.write = function (record) {
            const consoleApi = globalThis.console;
            if (!consoleApi) return;

            /** @type {(message?: any, ...optionalParams: any[]) => void} */
            let method = consoleApi.info?.bind(consoleApi) ?? consoleApi.log?.bind(consoleApi) ?? (() => {});
            if ((record.level === 'trace') || (record.level === 'debug')) {
                method = consoleApi.debug?.bind(consoleApi) ?? method;
            } else if (record.level === 'warn') {
                method = consoleApi.warn?.bind(consoleApi) ?? method;
            } else if ((record.level === 'error') || (record.level === 'fatal')) {
                method = consoleApi.error?.bind(consoleApi) ?? method;
            }

            method(formatter.format(record));
        };
        Object.freeze(this);
    }
}

export const __deps__ = Object.freeze({
    default: Object.freeze({
        formatter: 'TeqFw_Log_Formatter_Text$',
    }),
});
