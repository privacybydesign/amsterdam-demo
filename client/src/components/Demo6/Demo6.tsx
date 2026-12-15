import React, { useEffect, useRef, useState } from 'react';
import { getConfig } from '@services/createIrmaSession';
import { useContent } from '@services/ContentProvider';
import { checkCawaTest } from './cawaTest';
import Demo6Layout from './Demo6Layout';
import { checkIncomeThreshold, IncomeCheck } from './incomeThreshold';
import { STEP_TITLE_ID } from './StepTitle';
import ConfirmationStep from './steps/ConfirmationStep';
import IncomeCheckStep from './steps/IncomeCheckStep';
import ManualDoneStep from './steps/ManualDoneStep';
import ManualStep from './steps/ManualStep';
import OfferStep from './steps/OfferStep';
import StartStep from './steps/StartStep';
import { IRegistration, Notice, OfferEntry, SessionKind, Step, TestKind, TestOutcomes } from './types';
import YiviDisclosureDialog, { DisclosedAttributes, DisclosureFailure } from './YiviDisclosureDialog';

// Server routes that start the Yivi session for each kind of disclosure.
const SESSION_PATHS: { [kind in SessionKind]: string } = {
    registration: 'demos/demo6/registration',
    cawa: 'demos/demo6/cawa',
    cawaPlus: 'demos/demo6/cawa-plus'
};

// Demo 6: Registratie Ateliers en Broedplaatsen.
//
// An artist registers with name, contact details and proof that their income is
// below the norm (the income itself is not disclosed), and can then respond to an
// atelier by proving a positive CAWA test. The page is built with the Amsterdam
// Design System; the other demos use the older asc-ui components.
const Demo6: React.FC = () => {
    const content = useContent();
    const [step, setStep] = useState<Step>('start');
    const [sessionKind, setSessionKind] = useState<SessionKind>('registration');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [notice, setNotice] = useState<Notice>(null);
    const [registration, setRegistration] = useState<IRegistration | null>(null);
    const [tests, setTests] = useState<TestOutcomes>({});
    const [offerEntry, setOfferEntry] = useState<OfferEntry>('payment');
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

    // Move to the top of the new step, for sighted and for screen reader users.
    const isFirstStep = useRef(true);
    useEffect(() => {
        if (isFirstStep.current) {
            isFirstStep.current = false;
            return;
        }

        window.scrollTo(0, 0);
        document.getElementById(STEP_TITLE_ID)?.focus();
    }, [step]);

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

    const goToOffer = (entry: OfferEntry) => {
        setOfferEntry(entry);
        goTo('offer');
    };

    const restart = () => {
        setRegistration(null);
        setTests({});
        goTo('start');
    };

    return (
        <Demo6Layout>
            {step === 'start' && (
                <StartStep
                    notice={notice}
                    onLogin={() => goToOffer('login')}
                    onStartManual={() => goTo('manual')}
                    onStartYivi={() => startSession('registration')}
                    onUseDemoCredentialsChange={setUseDemoCredentials}
                    showCredentialSource={environment !== undefined && environment !== 'production'}
                    useDemoCredentials={useDemoCredentials}
                />
            )}
            {step === 'confirmation' && registration && (
                <ConfirmationStep onPay={() => goToOffer('payment')} registration={registration} />
            )}
            {step === 'incomeCheck' && registration && (
                <IncomeCheckStep onRetry={() => goTo('start')} registration={registration} />
            )}
            {step === 'manual' && <ManualStep onBack={() => goTo('start')} onSubmit={() => goTo('manualDone')} />}
            {step === 'manualDone' && <ManualDoneStep onTryYivi={() => goTo('start')} />}
            {step === 'offer' && (
                <OfferStep
                    entry={offerEntry}
                    notice={notice}
                    onRespond={(kind: TestKind) => startSession(kind)}
                    onRestart={restart}
                    tests={tests}
                />
            )}

            <YiviDisclosureDialog
                onClose={() => setDialogOpen(false)}
                onFailure={handleFailure}
                onResult={handleResult}
                open={dialogOpen}
                sessionPath={SESSION_PATHS[sessionKind]}
                shareStep={
                    sessionKind === 'registration'
                        ? content.demo6.dialog.shareRegistration
                        : content.demo6.dialog.shareTest
                }
                useDemoCredentials={useDemoCredentials}
            />
        </Demo6Layout>
    );
};

export default Demo6;
