// Demo 6 has a few pages of its own below this path; Demo6.tsx decides which one to show.
export const DEMO6_PATH = '/registratie-ateliers-en-broedplaatsen';

export const demo6Paths = {
    registration: DEMO6_PATH,
    login: `${DEMO6_PATH}/inloggen`,
    portfolio: `${DEMO6_PATH}/portfolio`,
    offer: `${DEMO6_PATH}/aanbod`,
    whatIsYivi: `${DEMO6_PATH}/wat-is-yivi`
} as const;

export type Demo6Page = keyof typeof demo6Paths;

/** The page a location belongs to, or null for an unknown page below the demo's path. */
export const pageFromPath = (pathname: string): Demo6Page | null => {
    const path = pathname.replace(/\/+$/, '');
    const page = (Object.keys(demo6Paths) as Demo6Page[]).find(key => demo6Paths[key] === path);

    if (page) {
        return page;
    }

    return path.startsWith(`${DEMO6_PATH}/`) ? null : 'registration';
};
