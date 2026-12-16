import { DEMO7_PATH, locationFromPath, pollPath, screenPath } from './paths';

describe('locationFromPath', () => {
    it.each([[DEMO7_PATH], [`${DEMO7_PATH}/`], ['/']])('maps %s to the start page', pathname => {
        expect(locationFromPath(pathname)).toEqual({ page: 'start' });
    });

    it('maps the address of a poll to the page on which the audience votes', () => {
        expect(locationFromPath(pollPath('ABC234'))).toEqual({ page: 'vote', pollId: 'ABC234' });
        expect(locationFromPath(`${pollPath('ABC234')}/`)).toEqual({ page: 'vote', pollId: 'ABC234' });
    });

    it('maps the screen address of a poll to the screen of the presenter', () => {
        expect(locationFromPath(screenPath('ABC234'))).toEqual({ page: 'screen', pollId: 'ABC234' });
    });

    it('accepts an id that was typed in lower case', () => {
        expect(locationFromPath(`${DEMO7_PATH}/abc234`)).toEqual({ page: 'vote', pollId: 'ABC234' });
        expect(locationFromPath(`${DEMO7_PATH}/abc234/scherm`)).toEqual({ page: 'screen', pollId: 'ABC234' });
    });

    it.each([
        [`${DEMO7_PATH}/ABC23`],
        [`${DEMO7_PATH}/ABC2345`],
        [`${DEMO7_PATH}/ABC-34`],
        [`${DEMO7_PATH}/ABC234/uitslag`],
        [`${DEMO7_PATH}/ABC234/scherm/meer`]
    ])('does not know %s', pathname => {
        expect(locationFromPath(pathname)).toBeNull();
    });
});
