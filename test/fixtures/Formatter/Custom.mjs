// @ts-check

/**
 * @namespace TeqFw_Log_Test_Formatter_Custom
 * @description Compatible test formatter selected by host composition.
 */
export default class Formatter {
    /** Creates the integration-test formatter. */
    constructor() {
        /** @param {TeqFw_Log_Record} record @returns {string} */
        this.format = function (record) {
            return `custom:${record.level}:${record.message}`;
        };
        Object.freeze(this);
    }
}
