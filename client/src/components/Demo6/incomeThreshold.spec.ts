import { checkIncomeThreshold, IncomeCheck } from './incomeThreshold';

describe('checkIncomeThreshold', () => {
    it.each(['yes', 'Yes', 'YES', 'ja', 'Ja', ' yes '])(
        'accepts "%s" as proof that the income is below the norm',
        value => {
            expect(checkIncomeThreshold(value)).toBe(IncomeCheck.BELOW_NORM);
        }
    );

    it.each(['no', 'No', 'nee', 'Nee', ' no '])('treats "%s" as an income above the norm', value => {
        expect(checkIncomeThreshold(value)).toBe(IncomeCheck.ABOVE_NORM);
    });

    it.each([
        // The free-text value the attribute held before it became yes/no.
        'Lager dan € 51.537',
        'yes please',
        'true',
        '1',
        ' ',
        ''
    ])('does not accept "%s" as proof', value => {
        expect(checkIncomeThreshold(value)).toBe(IncomeCheck.NOT_PROVEN);
    });

    it('does not accept a missing attribute as proof', () => {
        expect(checkIncomeThreshold(undefined)).toBe(IncomeCheck.NOT_PROVEN);
        expect(checkIncomeThreshold(null)).toBe(IncomeCheck.NOT_PROVEN);
    });
});
