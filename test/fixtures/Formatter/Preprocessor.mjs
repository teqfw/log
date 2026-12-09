// @ts-check

/**
 * @namespace TeqFw_Log_Test_Formatter_Preprocessor
 * @description Integration-test DI substitution policy.
 */

/**
 * Returns a host-composition preprocessor that selects the supplied formatter
 * for the Console Writer's default text formatter dependency.
 *
 * @param {string} address
 * @returns {Function}
 */
function replaceTextFormatter(address) {
    /** @param {any} id @returns {any} */
    return function (id) {
        if (id.address !== 'TeqFw_Log_Formatter_Text') return id;
        return {...id, address};
    };
}

/** @returns {Function} */
export function json() {
    return replaceTextFormatter('TeqFw_Log_Formatter_Json');
}

/** @returns {Function} */
export function custom() {
    return replaceTextFormatter('TeqFw_Log_Test_Formatter_Custom');
}
