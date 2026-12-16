import { shares } from './Results';

describe('shares', () => {
    it('gives every option its percentage of the votes', () => {
        expect(shares([3, 1])).toEqual([75, 25]);
        expect(shares([5, 0])).toEqual([100, 0]);
    });

    it('adds up to 100 when the percentages are not whole', () => {
        expect(shares([2, 1])).toEqual([67, 33]);
        // Rounding each of these on its own gives 50, 38 and 13: 101 in total.
        expect(shares([4, 3, 1])).toEqual([50, 38, 12]);
        expect(shares([1, 1, 1])).toEqual([34, 33, 33]);
        expect(shares([1, 1, 1, 1, 1, 1])).toEqual([17, 17, 17, 17, 16, 16]);
    });

    it('is zero for every option while nobody has voted', () => {
        expect(shares([0, 0, 0])).toEqual([0, 0, 0]);
    });
});
