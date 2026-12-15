import React, { Suspense } from 'react';
import styled, { createGlobalStyle } from 'styled-components';
import { Outlet, Route, Routes } from 'react-router-dom';
import { GlobalStyle, ThemeProvider, themeColor } from '@amsterdam/asc-ui';
import theme from '@services/theme';
import usePageViews from '@hooks/usePageViews';
import ScrollToTop from '@components/ScrollToTop/ScrollToTop';
import { ContentProvider } from '@services/ContentProvider';
import AppRoutes from './AppRoutes';
import { UsabillaProvider } from '@services/usabilla';

interface IProps {}

const AmsterdamSansFont = createGlobalStyle`
    @font-face {
        font-family: "Amsterdam Sans";
        src: url("./assets/fonts/AmsterdamSans/AmsterdamSans-Regular.woff2") format("woff2"),
        url("./assets/fonts/AmsterdamSans/AmsterdamSans-Regular.woff") format("woff");
        font-weight: 400;
    }

    @font-face {
        font-family: "Amsterdam Sans";
        src: url("./assets/fonts/AmsterdamSansBold/AmsterdamSans-Bold.woff2") format("woff2"),
        url("./assets/fonts/AmsterdamSansBold/AmsterdamSans-Bold.woff") format("woff");
        font-weight: 700;
    }

    @font-face {
        font-family: "Amsterdam Sans";
        src: url("./assets/fonts/AmsterdamSansExtraBold/AmsterdamSans-ExtraBold.woff2") format("woff2"),
        url("./assets/fonts/AmsterdamSansExtraBold/AmsterdamSans-ExtraBold.woff") format("woff");
        font-weight: 800;
    }
`;

// The asc-ui theme, background and global styles shared by all pages except the
// standalone ones (see AppRoutes).
const LegacyLayout: React.FC = () => (
    <ThemeProvider overrides={theme}>
        <Bg>
            <AmsterdamSansFont />
            <GlobalStyle />
            <Outlet />
        </Bg>
    </ThemeProvider>
);

const App: React.FC<IProps> = () => {
    usePageViews();

    const routes = (standalone: boolean) =>
        Object.keys(AppRoutes)
            .filter(key => Boolean(AppRoutes[key].standalone) === standalone)
            .map(key => {
                const { path, component, nested } = AppRoutes[key];
                return <Route key={key} path={nested ? `${path}/*` : path} element={React.createElement(component)} />;
            });

    return (
        <ContentProvider>
            <UsabillaProvider />
            <ScrollToTop />
            <Suspense fallback={null}>
                <Routes>
                    {routes(true)}
                    <Route element={<LegacyLayout />}>{routes(false)}</Route>
                </Routes>
            </Suspense>
        </ContentProvider>
    );
};

const Bg = styled.div`
    background-color: ${themeColor('tint', 'level3')};

    *:focus {
        outline: auto !important;
        outline-color: ${themeColor('support', 'focus')} !important;
        outline-style: solid !important;
        outline-width: 2px !important;
        outline-offset: 4px !important;
    }
`;

export default App;
