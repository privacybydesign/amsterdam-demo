// The CAWA test credentials (irma-demo.amsterdam.cawaTest / cawaPlusTest) hold
// the test result and the date up to and including which the result is valid.

export enum CawaCheck {
    /** Positive result that is still valid. */
    POSITIVE = 'positive',
    /** The result is not positive. */
    NEGATIVE = 'negative',
    /** Positive result, but no longer valid. */
    EXPIRED = 'expired'
}

export interface ICawaTestResult {
    result?: string | null;
    date?: string | null;
}

const POSITIVE_RESULT = /^\s*(positief|positive|ja|yes|voldaan|passed)\b/i;

const MONTHS: { [name: string]: number } = {
    jan: 0,
    feb: 1,
    mrt: 2,
    maa: 2,
    mar: 2,
    apr: 3,
    mei: 4,
    may: 4,
    jun: 5,
    jul: 6,
    aug: 7,
    sep: 8,
    okt: 9,
    oct: 9,
    nov: 10,
    dec: 11
};

const toDate = (year: number, month: number, day: number): Date | null => {
    const date = new Date(year, month, day);
    // Reject dates that roll over, such as 31 February.
    return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
};

/**
 * Reads a date in one of the notations people use when filling in the demo
 * credential: 2029-01-20, 20-01-2029, 20/01/2029, 20.01.2029, "20 januari 2029"
 * or "January 20, 2029". Returns null when the value is not recognised.
 */
export const parseDate = (value: string): Date | null => {
    const text = value.trim().toLowerCase();

    const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
        return toDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }

    const numeric = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (numeric) {
        return toDate(Number(numeric[3]), Number(numeric[2]) - 1, Number(numeric[1]));
    }

    const dayFirst = text.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})$/);
    if (dayFirst && dayFirst[2] in MONTHS) {
        return toDate(Number(dayFirst[3]), MONTHS[dayFirst[2]], Number(dayFirst[1]));
    }

    const monthFirst = text.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/);
    if (monthFirst && monthFirst[1] in MONTHS) {
        return toDate(Number(monthFirst[3]), MONTHS[monthFirst[1]], Number(monthFirst[2]));
    }

    return null;
};

export const checkCawaTest = ({ result, date }: ICawaTestResult, today: Date = new Date()): CawaCheck => {
    if (!result || !POSITIVE_RESULT.test(result)) {
        return CawaCheck.NEGATIVE;
    }

    // A date that cannot be read is shown to the user as disclosed, but is not
    // treated as expired: the demo credential is free text.
    const validUntil = date ? parseDate(date) : null;
    if (validUntil) {
        // "Geldig tot en met": the result is valid up to and including that day.
        const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        if (validUntil < startOfToday) {
            return CawaCheck.EXPIRED;
        }
    }

    return CawaCheck.POSITIVE;
};
