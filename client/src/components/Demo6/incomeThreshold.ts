// The income statement credential holds an income threshold attribute such as
// "Lager dan € 51.537". Because only that attribute is disclosed (and never the
// income itself) the verifier has to interpret the statement: is it about an
// amount that proves the income is below the norm for ateliers?

/** Maximum income (verzamelinkomen) to be eligible for an atelier, price level 2026. */
export const INCOME_NORM = 51537;

export enum IncomeCheck {
    /** The disclosed threshold proves that the income is not higher than the norm. */
    BELOW_NORM = 'belowNorm',
    /** The disclosed threshold proves that the income is higher than the norm. */
    ABOVE_NORM = 'aboveNorm',
    /** The disclosed threshold says nothing conclusive about the norm. */
    NOT_PROVEN = 'notProven'
}

const BELOW = /\b(lager|minder|onder|maximaal|hoogstens|lower|less|below|under|at most|up to)\b|</i;
const ABOVE = /\b(hoger|meer|boven|minimaal|minstens|higher|more|above|over|at least)\b|>/i;
const NEGATION = /\b(niet|not)\b/i;

/**
 * Reads the first amount from a text. Understands Dutch ("51.537,00") and English
 * ("51,537.00") notation: a separator followed by one or two digits at the end is
 * a decimal separator, every other separator (a space included) groups thousands.
 */
export const parseAmount = (value: string): number | null => {
    const match = value.match(/\d{1,3}(?:\s\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d[\d.,']*/);
    if (!match) {
        return null;
    }

    const token = match[0].replace(/[.,']+$/, '');
    const decimals = token.match(/[.,](\d{1,2})$/);
    const integerPart = decimals ? token.slice(0, -decimals[0].length) : token;
    const amount = Number(`${integerPart.replace(/\D/g, '')}.${decimals ? decimals[1] : '0'}`);

    return Number.isFinite(amount) ? amount : null;
};

export const checkIncomeThreshold = (value: string | undefined | null, norm = INCOME_NORM): IncomeCheck => {
    if (!value) {
        return IncomeCheck.NOT_PROVEN;
    }

    const amount = parseAmount(value);
    const negated = NEGATION.test(value);
    // "Niet hoger dan" means the same as "lager dan" for this purpose, and the other way around.
    const below = negated ? ABOVE.test(value) : BELOW.test(value);
    const above = negated ? BELOW.test(value) : ABOVE.test(value);

    if (amount === null || below === above) {
        return IncomeCheck.NOT_PROVEN;
    }

    if (below) {
        // An income below an amount that is itself above the norm proves nothing.
        return amount <= norm ? IncomeCheck.BELOW_NORM : IncomeCheck.NOT_PROVEN;
    }

    // An income above an amount that is itself below the norm proves nothing either.
    return amount >= norm ? IncomeCheck.ABOVE_NORM : IncomeCheck.NOT_PROVEN;
};
