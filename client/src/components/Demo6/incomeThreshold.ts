// The income statement credential holds a yes/no attribute that says whether the
// registered income is below the income threshold for ateliers. Only that attribute
// is disclosed, never the income itself.

export enum IncomeCheck {
    /** The income is below the threshold. */
    BELOW_NORM = 'belowNorm',
    /** The income is not below the threshold. */
    ABOVE_NORM = 'aboveNorm',
    /** The attribute is missing or holds something other than yes or no. */
    NOT_PROVEN = 'notProven'
}

const YES = ['yes', 'ja'];
const NO = ['no', 'nee'];

export const checkIncomeThreshold = (value: string | undefined | null): IncomeCheck => {
    const answer = value?.trim().toLowerCase() ?? '';

    if (YES.includes(answer)) {
        return IncomeCheck.BELOW_NORM;
    }

    return NO.includes(answer) ? IncomeCheck.ABOVE_NORM : IncomeCheck.NOT_PROVEN;
};

/**
 * A passed income test is valid for a year, after that the income has to be proven
 * again. Returns the day up to and including which a test of the given day is valid.
 */
export const incomeTestValidUntil = (testedOn: Date): Date =>
    new Date(testedOn.getFullYear() + 1, testedOn.getMonth(), testedOn.getDate());
