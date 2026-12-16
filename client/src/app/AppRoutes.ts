import React from 'react';
import Homepage from '@components/Homepage/Homepage';
import Demo1 from '@components/Demo1/Demo1';
import Demo2 from '@components/Demo2/Demo2';
import Demo3 from '@components/Demo3/Demo3';
import Demo4 from '@components/Demo4/Demo4';
import Demo5 from '@components/Demo5/Demo5';
import Cookies from '@components/Cookies/Cookies';
import IESupport from '@components/IESupport/IESupport';
import A11Y from '@components/A11Y/A11Y';
import VotePage from '@pages/Vote';
import NotFound from '@components/NotFound/NotFound';
import { DEMO6_PATH } from '@components/Demo6/paths';
import { DEMO7_PATH } from '@components/Demo7/paths';

// Demo 6 is built with the Amsterdam Design System. It is loaded on demand, so the
// other pages do not download (or get styled by) the design system.
const Demo6 = React.lazy(() => import(/* webpackChunkName: "demo6" */ '@components/Demo6/Demo6'));
// Demo 7 uses the design system as well.
const Demo7 = React.lazy(() => import(/* webpackChunkName: "demo7" */ '@components/Demo7/Demo7'));

interface IRoute {
    path: string;
    exact?: boolean;
    component: React.ComponentType;
    /** Rendered on its own, without the asc-ui theme, background and global styles of the other pages. */
    standalone?: boolean;
    /** The component also handles the pages below its path. */
    nested?: boolean;
}
interface IAppRoutes {
    [key: string]: IRoute;
}

const AppRoutes: IAppRoutes = {
    HOMEPAGE: { path: '/', component: Homepage, exact: true },
    DEMO1: { path: '/leeftijd-aantonen', component: Demo1 },
    DEMO2: { path: '/ideeen-voor-uw-buurt', component: Demo2 },
    DEMO3: { path: '/inloggen', component: Demo3 },
    DEMO4: { path: '/geveltuin-aanvragen', component: Demo4 },
    DEMO5: { path: '/overlast-melden', component: Demo5 },
    DEMO6: { path: DEMO6_PATH, component: Demo6, standalone: true, nested: true },
    DEMO7: { path: DEMO7_PATH, component: Demo7, standalone: true, nested: true },
    COOKIES: { path: '/cookies', component: Cookies },
    IE_SUPPORT: { path: '/ie-support', component: IESupport },
    A11Y: { path: '/toegankelijkheidsverklaring', component: A11Y },
    VOTE: { path: '/openstad-stemmen-met-irma', component: VotePage },
    NO_MATCH: { path: '*', component: NotFound }
};

export default AppRoutes;
