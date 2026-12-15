import { DEMO6_PATH, demo6Paths, pageFromPath } from './paths';

describe('pageFromPath', () => {
    it.each([
        [DEMO6_PATH, 'registration'],
        [`${DEMO6_PATH}/`, 'registration'],
        [demo6Paths.login, 'login'],
        [demo6Paths.portfolio, 'portfolio'],
        [demo6Paths.offer, 'offer'],
        [`${demo6Paths.whatIsYivi}/`, 'whatIsYivi']
    ])('maps %s to the %s page', (pathname, page) => {
        expect(pageFromPath(pathname)).toBe(page);
    });

    it('does not know other pages below the path of the demo', () => {
        expect(pageFromPath(`${DEMO6_PATH}/bestaat-niet`)).toBeNull();
    });

    it('shows the registration when the demo is rendered somewhere else', () => {
        expect(pageFromPath('/')).toBe('registration');
    });
});
