/**
 * Code 128 encoder (no dependency). Returns the bar/space module widths for a
 * value, including start code, checksum and stop pattern.
 *
 *  - digits only (4+): code set C, two digits per symbol (compact, like retail codes)
 *  - anything else:    code set B (printable ASCII 32-126)
 */

// Symbol widths for values 0..106 (bar, space, bar, space, bar, space[, bar]).
// Each symbol is 11 modules wide; the stop pattern (106) is 13.
const PATTERNS: string[] = [
    '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
    '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
    '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
    '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
    '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
    '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
    '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
    '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
    '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
    '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
    '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

const START_B = 104;
const START_C = 105;
const CODE_B = 100;
const STOP = 106;

export function isCode128Encodable(value: string): boolean {
    if (!value) {
        return false;
    }
    for (let i = 0; i < value.length; i++) {
        const c = value.charCodeAt(i);
        if (c < 32 || c > 126) {
            return false;
        }
    }
    return true;
}

/** Symbol values (start .. data .. checksum .. stop) for `value`. */
export function code128Symbols(value: string): number[] {
    if (!isCode128Encodable(value)) {
        return [];
    }

    const symbols: number[] = [];
    if (/^\d{4,}$/.test(value)) {
        // Set C for every digit pair; an odd trailing digit switches to set B.
        symbols.push(START_C);
        const pairs = value.length - (value.length % 2);
        for (let i = 0; i < pairs; i += 2) {
            symbols.push(parseInt(value.substr(i, 2), 10));
        }
        if (pairs < value.length) {
            symbols.push(CODE_B);
            symbols.push(value.charCodeAt(value.length - 1) - 32);
        }
    } else {
        symbols.push(START_B);
        for (let i = 0; i < value.length; i++) {
            symbols.push(value.charCodeAt(i) - 32);
        }
    }

    let checksum = symbols[0];
    for (let i = 1; i < symbols.length; i++) {
        checksum += symbols[i] * i;
    }
    symbols.push(checksum % 103);
    symbols.push(STOP);
    return symbols;
}

/** Module widths, alternating bar/space and starting with a bar. */
export function code128Modules(value: string): number[] {
    const widths: number[] = [];
    for (const s of code128Symbols(value)) {
        const p = PATTERNS[s];
        for (let i = 0; i < p.length; i++) {
            widths.push(+p.charAt(i));
        }
    }
    return widths;
}
