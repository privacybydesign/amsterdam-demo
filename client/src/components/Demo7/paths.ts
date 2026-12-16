// Demo 7 has a few pages of its own below this path; Demo7.tsx decides which one to show.
export const DEMO7_PATH = '/stemmen';

/** The page on which the audience votes. Its address is what the QR code on the screen holds. */
export const pollPath = (pollId: string): string => `${DEMO7_PATH}/${pollId}`;

/** The page for the screen of the presenter. */
export const screenPath = (pollId: string): string => `${pollPath(pollId)}/scherm`;

export type Demo7Location = { page: 'start' } | { page: 'vote'; pollId: string } | { page: 'screen'; pollId: string };

// The server writes ids in capitals. People who type the address may not.
const POLL_ID = /^[A-Za-z0-9]{6}$/;

/** The page a location belongs to, or null for an unknown page below the demo's path. */
export const locationFromPath = (pathname: string): Demo7Location | null => {
    const [pollId, page, ...rest] = pathname.slice(DEMO7_PATH.length).split('/').filter(Boolean);

    if (pollId === undefined) {
        return { page: 'start' };
    }
    if (!POLL_ID.test(pollId) || rest.length > 0) {
        return null;
    }
    if (page === undefined) {
        return { page: 'vote', pollId: pollId.toUpperCase() };
    }
    return page === 'scherm' ? { page: 'screen', pollId: pollId.toUpperCase() } : null;
};
