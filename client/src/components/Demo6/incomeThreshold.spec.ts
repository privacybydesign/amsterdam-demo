import { checkIncomeThreshold, IncomeCheck, INCOME_NORM, parseAmount } from './incomeThreshold';

describe('parseAmount', () => {
    it.each([
        ['Lager dan € 51.537', 51537],
        ['Lower than € 51,537', 51537],
        ['€ 51.537,00', 51537],
        ['€51,537.00', 51537],
        ['51537', 51537],
        ['51 537 euro', 51537],
        ["51'537", 51537],
        ['Lager dan € 51.537.', 51537],
        ['€ 1.234.567,89', 1234567.89],
        ['€ 12,5', 12.5]
    ])('reads the amount from "%s"', (value, expected) => {
        expect(parseAmount(value)).toBe(expected);
    });

    it('returns null when there is no amount', () => {
        expect(parseAmount('Lager dan de norm')).toBeNull();
    });
});

describe('checkIncomeThreshold', () => {
    it('uses the norm for ateliers (price level 2026)', () => {
        expect(INCOME_NORM).toBe(51537);
    });

    it.each([
        'Lager dan € 51.537',
        'lager dan €51.537,00',
        'Lower than € 51,537',
        'Below 51537',
        '< € 51.537',
        'Niet hoger dan € 51.537',
        'Maximaal € 51.537',
        // Proving a stricter threshold also proves the norm.
        'Lager dan € 40.000'
    ])('accepts "%s" as proof that the income is below the norm', value => {
        expect(checkIncomeThreshold(value)).toBe(IncomeCheck.BELOW_NORM);
    });

    it.each(['Hoger dan € 51.537', 'Higher than € 51,537', '> 51537', 'Niet lager dan € 51.537', 'Meer dan € 60.000'])(
        'treats "%s" as an income above the norm',
        value => {
            expect(checkIncomeThreshold(value)).toBe(IncomeCheck.ABOVE_NORM);
        }
    );

    it.each([
        // Below a higher amount: the income may still be above the norm.
        'Lager dan € 60.000',
        // Above a lower amount: the income may still be below the norm.
        'Hoger dan € 40.000',
        // No direction, no amount or contradicting directions.
        '€ 51.537',
        'Lager dan de norm',
        'Ja',
        'Lager of hoger dan € 51.537',
        ''
    ])('does not accept "%s" as proof', value => {
        expect(checkIncomeThreshold(value)).toBe(IncomeCheck.NOT_PROVEN);
    });

    it('does not accept a missing attribute as proof', () => {
        expect(checkIncomeThreshold(undefined)).toBe(IncomeCheck.NOT_PROVEN);
        expect(checkIncomeThreshold(null)).toBe(IncomeCheck.NOT_PROVEN);
    });

    it('checks against the given norm', () => {
        expect(checkIncomeThreshold('Lager dan € 51.537', 40000)).toBe(IncomeCheck.NOT_PROVEN);
    });
});
