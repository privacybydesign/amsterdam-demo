import { CawaCheck, checkCawaTest, parseDate } from './cawaTest';

const today = new Date(2026, 11, 15);

describe('parseDate', () => {
    it.each([
        ['2029-01-20', [2029, 0, 20]],
        ['20-01-2029', [2029, 0, 20]],
        ['20/1/2029', [2029, 0, 20]],
        ['20.01.2029', [2029, 0, 20]],
        ['20 januari 2029', [2029, 0, 20]],
        ['31 maart 2029', [2029, 2, 31]],
        ['20 juli 2029', [2029, 6, 20]],
        ['20 okt. 2029', [2029, 9, 20]],
        ['January 20, 2029', [2029, 0, 20]],
        [' 20 March 2029 ', [2029, 2, 20]]
    ])('reads "%s"', (value, [year, month, day]) => {
        expect(parseDate(value)).toEqual(new Date(year, month, day));
    });

    it.each(['volgend jaar', '31-02-2029', '20 foo 2029', ''])('does not read "%s"', value => {
        expect(parseDate(value)).toBeNull();
    });
});

describe('checkCawaTest', () => {
    it.each(['Positief', 'positief', 'Positive', ' Positief (definitief)'])('accepts the result "%s"', result => {
        expect(checkCawaTest({ result, date: '20 januari 2029' }, today)).toBe(CawaCheck.POSITIVE);
    });

    it.each(['Negatief', 'Negative', 'Niet positief', 'In behandeling', '', undefined, null])(
        'does not accept the result "%s"',
        result => {
            expect(checkCawaTest({ result, date: '20 januari 2029' }, today)).toBe(CawaCheck.NEGATIVE);
        }
    );

    it('treats a positive result as expired after the last day it is valid', () => {
        expect(checkCawaTest({ result: 'Positief', date: '14-12-2026' }, today)).toBe(CawaCheck.EXPIRED);
    });

    it('still accepts a positive result on the last day it is valid', () => {
        expect(checkCawaTest({ result: 'Positief', date: '15-12-2026' }, today)).toBe(CawaCheck.POSITIVE);
    });

    it('accepts a positive result when the date is missing or cannot be read', () => {
        expect(checkCawaTest({ result: 'Positief' }, today)).toBe(CawaCheck.POSITIVE);
        expect(checkCawaTest({ result: 'Positief', date: 'onbekend' }, today)).toBe(CawaCheck.POSITIVE);
    });
});
