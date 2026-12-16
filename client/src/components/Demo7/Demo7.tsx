import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Demo7Layout from './Demo7Layout';
import { DEMO7_PATH, locationFromPath } from './paths';
import ScreenPage from './pages/ScreenPage';
import StartPage from './pages/StartPage';
import VotePage from './pages/VotePage';

// Demo 7: live voting with an anonymous voting card.
//
// A presenter starts a poll and shows it on a screen. The audience scans the QR
// code on it, gets a voting card in the Yivi app and signs a choice with it.
// The voting number on the card is a random blind attribute: it is made up
// during issuance and the issuer never sees it, so a vote cannot be traced back
// to the person who cast it. See server/src/api/demo7.ts for the server side.
const Demo7: React.FC = () => {
    const { pathname } = useLocation();
    const location = locationFromPath(pathname);

    if (location === null) {
        return <Navigate replace to={DEMO7_PATH} />;
    }

    return (
        <Demo7Layout footer={location.page !== 'screen'}>
            {location.page === 'start' && <StartPage />}
            {/* The key gives every poll a page of its own: nothing is carried over to another poll. */}
            {location.page === 'screen' && <ScreenPage key={location.pollId} pollId={location.pollId} />}
            {location.page === 'vote' && <VotePage key={location.pollId} pollId={location.pollId} />}
        </Demo7Layout>
    );
};

export default Demo7;
