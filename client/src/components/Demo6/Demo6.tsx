import React, { startTransition, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getConfig } from '@services/createIrmaSession';
import { useContent } from '@services/ContentProvider';
import { checkCawaTest } from './cawaTest';
import Demo6Layout from './Demo6Layout';
import { checkIncomeThreshold, IncomeCheck } from './incomeThreshold';
import { demo6Paths, pageFromPath } from './paths';
import { STEP_TITLE_ID } from './StepTitle';
import ConfirmationStep from './steps/ConfirmationStep';
import IncomeCheckStep from './steps/IncomeCheckStep';
import LoginStep from './steps/LoginStep';
import ManualDoneStep from './steps/ManualDoneStep';
import ManualStep from './steps/ManualStep';
import OfferStep from './steps/OfferStep';
import PortfolioStep from './steps/PortfolioStep';
import StartStep from './steps/StartStep';
import WhatIsYiviStep from './steps/WhatIsYiviStep';
import { IAccount, IRegistration, Notice, SessionKind, Step, TestKind, TestOutcomes } from './types';
import YiviDisclosureDialog, { DisclosedAttributes, DisclosureFailure } from './YiviDisclosureDialog';

// Server routes that start the Yivi session for each kind of disclosure.
const SESSION_PATHS: { [kind in SessionKind]: string } = {
    registration: 'demos/demo6/registration',
    login: 'demos/demo6/login',
    income: 'demos/demo6/income',
    cawa: 'demos/demo6/cawa',
    cawaPlus: 'demos/demo6/cawa-plus'
};

// Demo 6: Registratie Ateliers en Broedplaatsen.
//
// An artist registers with name, contact details and proof that their income is
// below the norm (the income itself is not disclosed), or logs in to an existing
// account with their e-mail address. With an account they can respond to an atelier
// by proving a positive CAWA test. The page is built with the Amsterdam Design
// System; the other demos use the older asc-ui components.
//
// The registration is one page that moves through steps. Logging in, the portfolio,
// the offer and the explanation of Yivi are pages with a path of their own (see
// paths.ts). Nothing is stored: reloading the page logs the user out.
const Demo6: React.FC = () => {
    const content = useContent();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const page = pageFromPath(pathname);

    const [step, setStep] = useState<Step>('start');
    const [sessionKind, setSessionKind] = useState<SessionKind>('registration');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [notice, setNotice] = useState<Notice>(null);
    const [account, setAccount] = useState<IAccount | null>(null);
    const [registration, setRegistration] = useState<IRegistration | null>(null);
    const [incomeTest, setIncomeTest] = useState<IRegistration | null>(null);
    const [tests, setTests] = useState<TestOutcomes>({});
    const [useDemoCredentials, setUseDemoCredentials] = useState(false);
    const [environment, setEnvironment] = useState<string>();

    useEffect(() => {
        let active = true;
        Promise.resolve(getConfig())
            .then(config => {
                if (active) {
                    setEnvironment(config?.environment);
                }
            })
            .catch(() => undefined);

        return () => {
            active = false;
        };
    }, []);

    // Move to the top of the new step or page, for sighted and for screen reader users.
    const view = page === 'registration' ? step : page;
    const isFirstView = useRef(true);
    useEffect(() => {
        if (isFirstView.current) {
            isFirstView.current = false;
            return;
        }

        window.scrollTo(0, 0);
        document.getElementById(STEP_TITLE_ID)?.focus();
    }, [view]);

    // A notice belongs to the page it was shown on.
    useEffect(() => {
        setNotice(null);
    }, [pathname]);

    // An account that registered in this session has proven its income there.
    const income = registration?.incomeCheck === IncomeCheck.BELOW_NORM ? registration : incomeTest;
    const incomeProven = income?.incomeCheck === IncomeCheck.BELOW_NORM;

    const goTo = (nextStep: Step) => {
        setNotice(null);
        setStep(nextStep);
    };

    const startSession = (kind: SessionKind) => {
        setNotice(null);
        setSessionKind(kind);
        setDialogOpen(true);
    };

    const handleResult = (attributes: DisclosedAttributes) => {
        setDialogOpen(false);

        if (sessionKind === 'registration') {
            const incomeCheck = checkIncomeThreshold(attributes.incomeThreshold);
            setRegistration({ attributes, incomeCheck });
            goTo(incomeCheck === IncomeCheck.BELOW_NORM ? 'confirmation' : 'incomeCheck');
            return;
        }

        if (sessionKind === 'login') {
            if (!attributes.email) {
                setNotice('error');
                return;
            }
            // Being logged in moves the user on to the portfolio (see below).
            setAccount({ email: attributes.email });
            return;
        }

        if (sessionKind === 'income') {
            setIncomeTest({ attributes, incomeCheck: checkIncomeThreshold(attributes.incomeThreshold) });
            return;
        }

        const { result, date } = attributes;
        setTests(outcomes => ({
            ...outcomes,
            [sessionKind]: { result, date, check: checkCawaTest({ result, date }) }
        }));
    };

    const handleFailure = (failure: DisclosureFailure) => {
        setDialogOpen(false);
        setNotice(failure);
    };

    // The payment is skipped: the registration becomes an account straight away,
    // with the registered e-mail address as its user name.
    const completePayment = () => {
        setAccount({ email: registration?.attributes.email ?? '' });
        navigate(demo6Paths.offer);
    };

    const forgetEverything = () => {
        setAccount(null);
        setRegistration(null);
        setIncomeTest(null);
        setTests({});
        setStep('start');
    };

    const logOut = () => {
        forgetEverything();
        // The portfolio and the offer send a logged out user to the login page themselves.
        if (page !== 'portfolio' && page !== 'offer') {
            navigate(demo6Paths.login);
        }
    };

    const restart = () => {
        navigate(demo6Paths.registration);
        // Not before the registration shows: the offer would send a logged out user to the login page.
        startTransition(forgetEverything);
    };

    if (page === null) {
        return <Navigate replace to={demo6Paths.registration} />;
    }
    if ((page === 'portfolio' || page === 'offer') && !account) {
        return <Navigate replace to={demo6Paths.login} />;
    }
    if (page === 'login' && account) {
        return <Navigate replace to={demo6Paths.portfolio} />;
    }

    const { dialog } = content.demo6;
    const shareSteps: { [kind in SessionKind]: string } = {
        registration: dialog.shareRegistration,
        login: dialog.shareLogin,
        income: dialog.shareIncome,
        cawa: dialog.shareTest,
        cawaPlus: dialog.shareTest
    };

    return (
        <Demo6Layout account={account} onLogOut={logOut}>
            {page === 'registration' && step === 'start' && (
                <StartStep
                    notice={notice}
                    onStartManual={() => goTo('manual')}
                    onStartYivi={() => startSession('registration')}
                    onUseDemoCredentialsChange={setUseDemoCredentials}
                    showCredentialSource={environment !== undefined && environment !== 'production'}
                    useDemoCredentials={useDemoCredentials}
                />
            )}
            {page === 'registration' && step === 'confirmation' && registration && (
                <ConfirmationStep onPay={completePayment} registration={registration} />
            )}
            {page === 'registration' && step === 'incomeCheck' && registration && (
                <IncomeCheckStep onRetry={() => goTo('start')} registration={registration} />
            )}
            {page === 'registration' && step === 'manual' && (
                <ManualStep onBack={() => goTo('start')} onSubmit={() => goTo('manualDone')} />
            )}
            {page === 'registration' && step === 'manualDone' && <ManualDoneStep onTryYivi={() => goTo('start')} />}
            {page === 'login' && <LoginStep notice={notice} onLoginYivi={() => startSession('login')} />}
            {page === 'portfolio' && (
                <PortfolioStep
                    income={income}
                    notice={notice}
                    onTestIncome={() => startSession('income')}
                    tests={tests}
                />
            )}
            {page === 'offer' && (
                <OfferStep
                    incomeProven={incomeProven}
                    notice={notice}
                    onRespond={(kind: TestKind) => startSession(kind)}
                    onRestart={restart}
                    paymentSkipped={registration?.incomeCheck === IncomeCheck.BELOW_NORM}
                    tests={tests}
                />
            )}
            {page === 'whatIsYivi' && <WhatIsYiviStep />}

            <YiviDisclosureDialog
                onClose={() => setDialogOpen(false)}
                onFailure={handleFailure}
                onResult={handleResult}
                open={dialogOpen}
                sessionPath={SESSION_PATHS[sessionKind]}
                shareStep={shareSteps[sessionKind]}
                useDemoCredentials={useDemoCredentials}
            />
        </Demo6Layout>
    );
};

export default Demo6;
