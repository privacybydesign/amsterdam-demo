import React from 'react';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { history, wrappedRender } from '@test/utils';
import createIrmaSession, { getConfig } from '@services/createIrmaSession';
import Demo6 from './Demo6';
import { demo6Paths } from './paths';

// The Yivi session itself is mocked; the disclosed attributes go through the real
// reduceIRMAResult, so the specs use the format the IRMA server returns.
jest.mock('@services/createIrmaSession', () => ({
    __esModule: true,
    default: jest.fn(),
    getConfig: jest.fn(),
    isMobile: jest.fn(() => false)
}));

// jest.setup.js fixes useLocation to '/'. The pages of this demo depend on the path,
// so these specs use the real router.
jest.mock('react-router-dom', () => jest.requireActual('react-router-dom'));

const mockedCreateIrmaSession = createIrmaSession as unknown as jest.Mock;
const mockedGetConfig = getConfig as unknown as jest.Mock;

type Disclosed = Array<Array<{ id: string; rawvalue: string }>>;
type SessionOutcome = { disclosed: Disclosed } | 'Cancelled' | 'TimedOut' | 'Error' | 'pending';

// Makes the next Yivi session end in the given way. 'pending' keeps the QR code
// showing until the session is aborted.
const mockSession = (outcome: SessionOutcome) => {
    const abort = jest.fn();

    mockedCreateIrmaSession.mockImplementation(
        (_path: string, _elementId: string, _query: unknown, callbacks: { [state: string]: () => void }) => ({
            abort,
            start: () =>
                new Promise((resolve, reject) => {
                    abort.mockImplementation(() => {
                        reject('Aborted');
                        return Promise.resolve(false);
                    });

                    if (typeof outcome !== 'string') {
                        resolve(outcome);
                    } else if (outcome === 'Cancelled') {
                        // IrmaAbortOnCancel aborts a cancelled session.
                        callbacks.Cancelled();
                        reject('Aborted');
                    } else if (outcome !== 'pending') {
                        callbacks[outcome]();
                    }
                })
        })
    );

    return { abort };
};

const registration = (incomeThreshold: string | null): { disclosed: Disclosed } => ({
    disclosed: [
        [{ id: 'irma-demo.gemeente.personalData.fullname', rawvalue: 'Vincent Wesseling' }],
        [{ id: 'irma-demo.sidn-pbdf.email.email', rawvalue: 'vincent@example.com' }],
        [{ id: 'irma-demo.sidn-pbdf.mobilenumber.mobilenumber', rawvalue: '0612345678' }],
        [
            ...(incomeThreshold === null
                ? []
                : [{ id: 'irma-demo.amsterdam.incomeStatement.incomeThreshold', rawvalue: incomeThreshold }]),
            { id: 'irma-demo.amsterdam.incomeStatement.year', rawvalue: '2025' }
        ]
    ]
});

const emailAddress = (address: string | null): { disclosed: Disclosed } => ({
    disclosed: [address === null ? [] : [{ id: 'irma-demo.sidn-pbdf.email.email', rawvalue: address }]]
});

const incomeStatement = (incomeThreshold: string): { disclosed: Disclosed } => ({
    disclosed: [
        [
            { id: 'irma-demo.amsterdam.incomeStatement.incomeThreshold', rawvalue: incomeThreshold },
            { id: 'irma-demo.amsterdam.incomeStatement.year', rawvalue: '2025' }
        ]
    ]
});

const testResult = (
    credential: 'cawaTest' | 'cawaPlusTest',
    result: string,
    date: string
): { disclosed: Disclosed } => ({
    disclosed: [
        [
            { id: `irma-demo.amsterdam.${credential}.result`, rawvalue: result },
            { id: `irma-demo.amsterdam.${credential}.date`, rawvalue: date }
        ]
    ]
});

const renderDemo = async (path: string = demo6Paths.registration) => {
    history.push(path);
    await act(async () => {
        wrappedRender(<Demo6 />);
    });
};

// Registers with an income below the norm and skips the payment: the user then
// has an account with a tested income and is looking at the offer.
const registerAndPay = async () => {
    mockSession(registration('yes'));
    await renderDemo();
    await click('startYiviButton');
    await screen.findByTestId('registrationReceivedAlert');
    await click('payButton');
    await screen.findByRole('heading', { level: 1, name: 'Reageren op een atelier' });
    mockedCreateIrmaSession.mockClear();
};

// Logs in from the login page that is showing: the user is then looking at the portfolio.
const logInHere = async (address = 'vincent@example.com') => {
    mockSession(emailAddress(address));
    await click('loginYiviButton');
    await screen.findByRole('heading', { level: 1, name: 'Mijn portfolio' });
    mockedCreateIrmaSession.mockClear();
};

// Opens the demo at the login page and logs in to an existing account.
const logIn = async (address?: string) => {
    await renderDemo(demo6Paths.login);
    await logInHere(address);
};

const click = async (testId: string) => {
    await act(async () => {
        fireEvent.click(screen.getByTestId(testId));
    });
};

const dialog = () => screen.getByTestId('yiviDialog') as HTMLDialogElement;

beforeAll(() => {
    // Today is 16 December 2026, so that the dates in these specs do not depend on the
    // day they run. Only the date is fixed: the timers that the specs wait with are real.
    jest.useFakeTimers({
        now: new Date(2026, 11, 16, 12),
        doNotFake: [
            'hrtime',
            'nextTick',
            'performance',
            'queueMicrotask',
            'requestAnimationFrame',
            'cancelAnimationFrame',
            'requestIdleCallback',
            'cancelIdleCallback',
            'setImmediate',
            'clearImmediate',
            'setInterval',
            'clearInterval',
            'setTimeout',
            'clearTimeout'
        ]
    });

    // jsdom does not implement the modal behaviour of <dialog>.
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
        this.open = true;
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
        if (this.open) {
            this.open = false;
            this.dispatchEvent(new Event('close'));
        }
    };
});

afterAll(() => {
    jest.useRealTimers();
});

beforeEach(() => {
    mockedCreateIrmaSession.mockReset();
    mockedGetConfig.mockReset();
    mockedGetConfig.mockResolvedValue({ environment: 'production' });
});

describe('Demo6', () => {
    describe('start', () => {
        it('explains the registration and what is needed for the demo', async () => {
            await renderDemo();

            expect(
                screen.getByRole('heading', { level: 1, name: 'Registratie Ateliers en Broedplaatsen' })
            ).toBeInTheDocument();
            expect(
                screen.getByText('U deelt niet uw inkomen, alleen dat het lager is dan € 51.537.')
            ).toBeInTheDocument();

            const demoAlert = screen.getByTestId('demoAlert');
            expect(within(demoAlert).getByRole('link', { name: 'Demo Geregistreerd inkomen' })).toHaveAttribute(
                'href',
                'https://portal.yivi.app/attribute-index/credentials/demo/amsterdam/incomeStatement'
            );
            expect(within(demoAlert).getByRole('link', { name: 'Demo CAWA-toets' })).toHaveAttribute(
                'href',
                'https://portal.yivi.app/attribute-index/credentials/demo/amsterdam/cawaTest'
            );
            expect(within(demoAlert).getByRole('link', { name: 'Demo CAWA-plustoets' })).toHaveAttribute(
                'href',
                'https://portal.yivi.app/attribute-index/credentials/demo/amsterdam/cawaPlusTest'
            );
        });

        it('does not offer a choice of credentials in production', async () => {
            await renderDemo();

            expect(screen.queryByTestId('credentialSource')).toBeNull();
        });

        it('requests demo credentials when chosen outside production', async () => {
            mockedGetConfig.mockResolvedValue({ environment: 'acceptance' });
            mockSession('pending');
            await renderDemo();

            fireEvent.change(screen.getByTestId('credentialSource'), { target: { value: 'demo' } });
            await click('startYiviButton');

            expect(mockedCreateIrmaSession.mock.calls[0][2]).toEqual({ demo: true });
        });
    });

    describe('registering with Yivi', () => {
        it('starts a registration session and shows the QR code dialog', async () => {
            mockSession('pending');
            await renderDemo();

            expect(dialog().open).toBe(false);
            await click('startYiviButton');

            expect(dialog().open).toBe(true);
            expect(within(dialog()).getByRole('heading', { name: 'Maak uzelf bekend' })).toBeInTheDocument();
            expect(mockedCreateIrmaSession).toHaveBeenCalledTimes(1);
            expect(mockedCreateIrmaSession.mock.calls[0].slice(0, 3)).toEqual([
                'demos/demo6/registration',
                'demo6-yivi',
                { demo: false }
            ]);
            // yivi-web renders the QR code in this element.
            expect(dialog().querySelector('#demo6-yivi')).not.toBeNull();
        });

        it('confirms the registration when the income is below the norm', async () => {
            mockSession(registration('yes'));
            await renderDemo();
            await click('startYiviButton');

            const alert = await screen.findByTestId('registrationReceivedAlert');
            expect(alert).toHaveTextContent(
                'Uw inkomen voldoet aan de voorwaarden. Daarmee is uw inkomenstoets gedaan; die is een jaar geldig.'
            );
            expect(dialog().open).toBe(false);

            const title = screen.getByRole('heading', { level: 1, name: 'Bevestiging' });
            expect(title).toHaveFocus();

            const shared = screen.getByTestId('sharedDetails');
            expect(shared).toHaveTextContent('Vincent Wesseling');
            expect(shared).toHaveTextContent('vincent@example.com');
            expect(shared).toHaveTextContent('0612345678');
            expect(shared).toHaveTextContent('Lager dan € 51.537 (inkomen over 2025)');
        });

        it('explains the rules when the income is above the norm', async () => {
            mockSession(registration('no'));
            await renderDemo();
            await click('startYiviButton');

            expect(await screen.findByTestId('incomeTooHighAlert')).toHaveTextContent(
                'Verzamelinkomen hoger dan de norm'
            );
            expect(screen.getByTestId('sharedIncomeThreshold')).toHaveTextContent(
                'U heeft met Yivi gedeeld dat uw inkomen niet lager is dan € 51.537.'
            );
            expect(screen.queryByTestId('registrationReceivedAlert')).toBeNull();

            await click('retryButton');
            expect(screen.getByTestId('startYiviButton')).toBeInTheDocument();
        });

        it('does not accept a value other than yes or no as proof', async () => {
            mockSession(registration('Lager dan € 51.537'));
            await renderDemo();
            await click('startYiviButton');

            expect(await screen.findByTestId('incomeNotProvenAlert')).toBeInTheDocument();
            expect(screen.getByTestId('sharedIncomeThreshold')).toHaveTextContent(
                'U heeft met Yivi gedeeld: ‘Lager dan € 51.537’.'
            );
        });

        it('does not accept an income statement without a threshold', async () => {
            mockSession(registration(null));
            await renderDemo();
            await click('startYiviButton');

            expect(await screen.findByTestId('incomeNotProvenAlert')).toBeInTheDocument();
            expect(screen.getByTestId('sharedIncomeThreshold')).toHaveTextContent(
                'U heeft geen inkomensgrens gedeeld.'
            );
        });

        it.each(['Cancelled', 'TimedOut'] as const)(
            'tells that nothing was shared when the session is %s',
            async outcome => {
                mockSession(outcome);
                await renderDemo();
                await click('startYiviButton');

                expect(await screen.findByTestId('cancelledAlert')).toHaveTextContent('Niets doorgegeven');
                expect(dialog().open).toBe(false);
                expect(screen.getByTestId('startYiviButton')).toBeInTheDocument();
            }
        );

        it('tells that the registration failed when the session ends in an error', async () => {
            mockSession('Error');
            await renderDemo();
            await click('startYiviButton');

            expect(await screen.findByTestId('errorAlert')).toHaveTextContent('Registratie niet gelukt');
            expect(dialog().open).toBe(false);
        });

        it('aborts the session without a message when the dialog is closed', async () => {
            const { abort } = mockSession('pending');
            await renderDemo();
            await click('startYiviButton');

            await act(async () => {
                fireEvent.click(within(dialog()).getByRole('button', { name: 'Annuleren' }));
            });

            await waitFor(() => expect(abort).toHaveBeenCalled());
            expect(dialog().open).toBe(false);
            expect(screen.queryByTestId('cancelledAlert')).toBeNull();
            expect(screen.queryByTestId('errorAlert')).toBeNull();
        });
    });

    describe('entering the details yourself', () => {
        it('requires a choice, warns about an income above the norm and confirms the registration', async () => {
            await renderDemo();
            await click('startManualButton');

            expect(screen.getByRole('heading', { level: 1, name: 'Inkomenstoets' })).toBeInTheDocument();

            await click('submitManualButton');
            expect(screen.getByTestId('incomeRequiredError')).toBeInTheDocument();
            expect(screen.getByTestId('incomeLower')).toHaveFocus();

            await click('incomeHigher');
            expect(screen.queryByTestId('incomeRequiredError')).toBeNull();
            expect(screen.getByTestId('incomeTooHighAlert')).toBeInTheDocument();

            await click('incomeLower');
            expect(screen.queryByTestId('incomeTooHighAlert')).toBeNull();

            await click('submitManualButton');
            expect(screen.getByTestId('manualReceivedAlert')).toHaveTextContent('binnen 5 werkdagen');
            expect(mockedCreateIrmaSession).not.toHaveBeenCalled();

            await click('tryYiviButton');
            expect(screen.getByTestId('startYiviButton')).toBeInTheDocument();
        });
    });

    describe('responding to an atelier', () => {
        it('continues to the offer after the registration, logged in with the registered e-mail address', async () => {
            mockSession(registration('yes'));
            await renderDemo();
            await click('startYiviButton');
            await screen.findByTestId('registrationReceivedAlert');

            await click('payButton');

            expect(history.location.pathname).toBe(demo6Paths.offer);
            expect(screen.getByRole('heading', { level: 1, name: 'Reageren op een atelier' })).toHaveFocus();
            expect(screen.getByTestId('offerDemoAlert')).toHaveTextContent('U heeft niets betaald');
            expect(screen.getByTestId('accountLink')).toHaveTextContent('vincent@example.com');
            // Registering was the income test of the account.
            expect(screen.getByTestId('testStatus')).toHaveTextContent(
                'Inkomenstoets Aangetoond, geldig tot en met 16 december 2027'
            );
        });

        it('accepts a positive CAWA plus test for the atelier that requires it', async () => {
            await registerAndPay();
            expect(screen.getByTestId('testStatus')).toHaveTextContent('CAWA-plustoets Nog niet aangetoond');

            mockSession(testResult('cawaPlusTest', 'Positief', '31 maart 2029'));
            await click('respondButton-cawaPlus');

            expect(mockedCreateIrmaSession.mock.calls[0][0]).toBe('demos/demo6/cawa-plus');
            const alert = await screen.findByTestId('responseReceivedAlert-cawaPlus');
            expect(alert).toHaveTextContent(
                'U heeft aangetoond dat u positief bent getoetst voor de CAWA-plustoets. Deze toets is geldig tot en met 31 maart 2029.'
            );
            expect(screen.getByTestId('testStatus')).toHaveTextContent(
                'CAWA-plustoets Aangetoond, geldig tot en met 31 maart 2029'
            );
            // There is nothing left to respond to for this atelier.
            expect(screen.queryByTestId('respondButton-cawaPlus')).not.toBeInTheDocument();
            expect(screen.getByTestId('respondButton-cawa')).toBeInTheDocument();
            // The CAWA test itself has not been shown.
            expect(screen.getByTestId('testStatus')).toHaveTextContent('CAWA-toets Nog niet aangetoond');
            expect(screen.queryByTestId('responseReceivedAlert-cawa')).toBeNull();
        });

        it('requests the CAWA test for the atelier that requires it', async () => {
            await registerAndPay();

            mockSession(testResult('cawaTest', 'Positief', '20 januari 2029'));
            await click('respondButton-cawa');

            expect(mockedCreateIrmaSession.mock.calls[0][0]).toBe('demos/demo6/cawa');
            expect(await screen.findByTestId('responseReceivedAlert-cawa')).toBeInTheDocument();
        });

        it('does not accept a negative test result', async () => {
            await registerAndPay();

            mockSession(testResult('cawaTest', 'Negatief', '20 januari 2029'));
            await click('respondButton-cawa');

            expect(await screen.findByTestId('responseNotPossibleAlert-cawa')).toHaveTextContent(
                'Uw uitslag voor de CAWA-toets is ‘Negatief’.'
            );
            expect(screen.getByTestId('testStatus')).toHaveTextContent('CAWA-toets Nog niet aangetoond');
        });

        it('does not accept a test that is no longer valid', async () => {
            await registerAndPay();

            mockSession(testResult('cawaTest', 'Positief', '20 januari 2020'));
            await click('respondButton-cawa');

            expect(await screen.findByTestId('testExpiredAlert-cawa')).toHaveTextContent(
                'Uw CAWA-toets was geldig tot en met 20 januari 2020.'
            );
        });

        it('tells that responding failed when the session ends in an error', async () => {
            await registerAndPay();

            mockSession('Error');
            await click('respondButton-cawa');

            expect(await screen.findByTestId('errorAlert')).toHaveTextContent('Reageren niet gelukt');
        });

        it('does not let an account without a tested income respond', async () => {
            await logIn();
            await click('offerLink');

            expect(history.location.pathname).toBe(demo6Paths.offer);
            const alert = screen.getByTestId('incomeRequiredAlert');
            expect(alert).toHaveTextContent('Zonder geldige inkomenstoets kunt u niet reageren op ateliers.');
            expect(
                within(alert).getByRole('link', { name: 'Laat uw inkomen toetsen in uw portfolio' })
            ).toHaveAttribute('href', demo6Paths.portfolio);
            expect(screen.getByTestId('testStatus')).toHaveTextContent('Inkomenstoets Nog niet aangetoond');
            expect(screen.queryByTestId('respondButton-cawa')).toBeNull();
            expect(screen.queryByTestId('respondButton-cawaPlus')).toBeNull();
            // Nothing was paid or skipped on this route.
            expect(screen.queryByTestId('offerDemoAlert')).toBeNull();
        });

        it('starts over from the offer: logged out and back at the registration', async () => {
            await registerAndPay();

            mockSession(testResult('cawaTest', 'Positief', '20 januari 2029'));
            await click('respondButton-cawa');
            await screen.findByTestId('responseReceivedAlert-cawa');

            await click('restartButton');

            expect(history.location.pathname).toBe(demo6Paths.registration);
            expect(screen.getByTestId('startYiviButton')).toBeInTheDocument();
            expect(screen.queryByTestId('accountLink')).toBeNull();

            // Nothing of the previous account is left.
            await act(async () => {
                history.push(demo6Paths.offer);
            });
            expect(history.location.pathname).toBe(demo6Paths.login);
            await logInHere();
            expect(screen.getByTestId('incomeTodoAlert')).toBeInTheDocument();
            expect(screen.getByTestId('testStatus')).toHaveTextContent('CAWA-toets Nog niet aangetoond');
        });
    });

    describe('logging in', () => {
        it('is reached from the registration', async () => {
            await renderDemo();

            expect(screen.getByTestId('loginLink')).toHaveAttribute('href', demo6Paths.login);
            await click('loginLink');

            expect(
                screen.getByRole('heading', { level: 1, name: 'Welkom bij Ateliers en Broedplaatsen' })
            ).toHaveFocus();
            expect(screen.getByRole('link', { name: 'Registratie Ateliers en Broedplaatsen' })).toHaveAttribute(
                'href',
                demo6Paths.registration
            );
        });

        it('asks for the e-mail address only and opens the portfolio', async () => {
            mockSession(emailAddress('vincent@example.com'));
            await renderDemo(demo6Paths.login);

            await click('loginYiviButton');

            expect(mockedCreateIrmaSession.mock.calls[0][0]).toBe('demos/demo6/login');
            expect(dialog()).toHaveTextContent('wilt doorgeven om in te loggen bij Ateliers en Broedplaatsen');
            expect(await screen.findByRole('heading', { level: 1, name: 'Mijn portfolio' })).toHaveFocus();
            expect(history.location.pathname).toBe(demo6Paths.portfolio);
            expect(dialog().open).toBe(false);
            expect(screen.getByTestId('accountLink')).toHaveTextContent('vincent@example.com');
            expect(screen.getByTestId('accountLink')).toHaveAttribute('href', demo6Paths.portfolio);
        });

        it('does not log in without an e-mail address', async () => {
            mockSession(emailAddress(null));
            await renderDemo(demo6Paths.login);

            await click('loginYiviButton');

            expect(await screen.findByTestId('errorAlert')).toHaveTextContent('Inloggen niet gelukt');
            expect(history.location.pathname).toBe(demo6Paths.login);
            expect(screen.queryByTestId('accountLink')).toBeNull();
        });

        it.each(['Cancelled', 'TimedOut'] as const)(
            'tells that nothing was shared when the session is %s',
            async outcome => {
                mockSession(outcome);
                await renderDemo(demo6Paths.login);

                await click('loginYiviButton');

                expect(await screen.findByTestId('cancelledAlert')).toBeInTheDocument();
                expect(history.location.pathname).toBe(demo6Paths.login);
            }
        );

        it('tells that logging in failed when the session ends in an error', async () => {
            mockSession('Error');
            await renderDemo(demo6Paths.login);

            await click('loginYiviButton');

            expect(await screen.findByTestId('errorAlert')).toHaveTextContent('Inloggen niet gelukt');
        });

        it('explains that logging in with an e-mail address is not part of the demo', async () => {
            await renderDemo(demo6Paths.login);
            expect(screen.queryByTestId('loginEmailAlert')).toBeNull();

            await click('loginEmailButton');

            expect(screen.getByTestId('loginEmailAlert')).toHaveTextContent('Niet in deze demo');
            expect(mockedCreateIrmaSession).not.toHaveBeenCalled();
        });

        it.each([demo6Paths.portfolio, demo6Paths.offer])('is required for %s', async path => {
            await renderDemo(path);

            expect(history.location.pathname).toBe(demo6Paths.login);
            expect(screen.getByTestId('loginYiviButton')).toBeInTheDocument();
        });

        it('is skipped when the user is already logged in', async () => {
            await logIn();

            await act(async () => {
                history.push(demo6Paths.login);
            });

            expect(history.location.pathname).toBe(demo6Paths.portfolio);
        });

        it('logs out to the login page', async () => {
            await logIn();

            await click('logOutButton');

            expect(history.location.pathname).toBe(demo6Paths.login);
            expect(
                screen.getByRole('heading', { level: 1, name: 'Welkom bij Ateliers en Broedplaatsen' })
            ).toHaveFocus();
            expect(screen.queryByTestId('accountLink')).toBeNull();
        });

        it('logs out from a page that does not need an account', async () => {
            await logIn();
            await act(async () => {
                history.push(demo6Paths.whatIsYivi);
            });

            await click('logOutButton');

            expect(history.location.pathname).toBe(demo6Paths.login);
        });
    });

    describe('what an account has proven', () => {
        it('does not ask for the income again when an account that registered with Yivi logs in', async () => {
            await registerAndPay();
            await click('logOutButton');
            expect(history.location.pathname).toBe(demo6Paths.login);

            mockSession(emailAddress('vincent@example.com'));
            await click('loginYiviButton');

            // Logging in takes the e-mail address only.
            expect(mockedCreateIrmaSession).toHaveBeenCalledTimes(1);
            expect(mockedCreateIrmaSession.mock.calls[0][0]).toBe('demos/demo6/login');
            expect(await screen.findByTestId('incomeProvenAlert')).toHaveTextContent(
                'De inkomenstoets is geldig tot en met 16 december 2027; daarna toont u uw inkomen opnieuw aan.'
            );
            expect(screen.getByTestId('testStatus')).toHaveTextContent(
                'Inkomenstoets Aangetoond, geldig tot en met 16 december 2027'
            );
            expect(screen.queryByTestId('incomeTestButton')).toBeNull();

            await click('offerLink');
            expect(screen.queryByTestId('incomeRequiredAlert')).toBeNull();
            expect(screen.getByTestId('respondButton-cawa')).toBeInTheDocument();
            // The payment was skipped in the registration, not now.
            expect(screen.queryByTestId('offerDemoAlert')).toBeNull();
        });

        it('keeps an income test from the portfolio and a positive CAWA test with the account', async () => {
            await logIn();
            mockSession(incomeStatement('yes'));
            await click('incomeTestButton');
            await screen.findByTestId('incomeProvenAlert');
            await click('offerLink');
            mockSession(testResult('cawaTest', 'Positief', '20 januari 2029'));
            await click('respondButton-cawa');
            await screen.findByTestId('responseReceivedAlert-cawa');

            await click('logOutButton');
            await logInHere();

            expect(screen.getByTestId('incomeProvenAlert')).toBeInTheDocument();
            expect(screen.getByTestId('testStatus')).toHaveTextContent(
                'CAWA-toets Aangetoond, geldig tot en met 20 januari 2029'
            );
        });

        it('does not keep a test that did not pass', async () => {
            await logIn();
            mockSession(incomeStatement('no'));
            await click('incomeTestButton');
            await screen.findByTestId('incomeTooHighAlert');

            await click('logOutButton');
            await logInHere();

            expect(screen.queryByTestId('incomeTooHighAlert')).toBeNull();
            expect(screen.getByTestId('incomeTodoAlert')).toBeInTheDocument();
        });

        it('belongs to that account only', async () => {
            await registerAndPay();
            await click('logOutButton');

            await logInHere('iemand.anders@example.com');

            expect(screen.getByTestId('accountLink')).toHaveTextContent('iemand.anders@example.com');
            expect(screen.getByTestId('incomeTodoAlert')).toBeInTheDocument();
            expect(screen.getByTestId('testStatus')).toHaveTextContent('Inkomenstoets Nog niet aangetoond');
        });

        it('is not confused by an e-mail address that is no address', async () => {
            // A demo credential can hold any text.
            await logIn('constructor');

            expect(screen.getByTestId('incomeTodoAlert')).toBeInTheDocument();
            await click('offerLink');
            expect(screen.getByTestId('testStatus')).toHaveTextContent('CAWA-toets Nog niet aangetoond');
        });
    });

    describe('portfolio', () => {
        it('shows what the portfolio consists of and that there is no valid income test', async () => {
            await logIn();

            const todo = screen.getByTestId('incomeTodoAlert');
            expect(todo).toHaveTextContent(
                'U heeft geen geldige inkomenstoets. Een inkomenstoets is een jaar geldig; daarna toont u uw inkomen opnieuw aan.'
            );
            expect(todo).toHaveTextContent('Dit is een demo: uw inkomenstoets wordt niet bewaard.');
            expect(screen.getByTestId('testStatus')).toHaveTextContent('Inkomenstoets Nog niet aangetoond');
            for (const section of [
                'Uitgelicht kunstwerk',
                'Artistieke ambities',
                'Producties en presentaties',
                'Kunstgerelateerd cv',
                'Erkenningen',
                'Extra bijlage'
            ]) {
                expect(screen.getByRole('heading', { level: 2, name: section })).toBeInTheDocument();
            }
            expect(screen.getByText('Voeg toe (5 van 5)')).toBeInTheDocument();
            // The portfolio cannot be filled in the demo, so nothing in it is a control.
            expect(screen.queryByRole('button', { name: /Voeg toe/ })).toBeNull();
        });

        it('tests the income with the threshold only', async () => {
            await logIn();
            mockSession(incomeStatement('yes'));

            await click('incomeTestButton');

            expect(mockedCreateIrmaSession.mock.calls[0][0]).toBe('demos/demo6/income');
            expect(dialog()).toHaveTextContent('wilt doorgeven dat uw inkomen onder de inkomensgrens ligt');
            const alert = await screen.findByTestId('incomeProvenAlert');
            expect(alert).toHaveTextContent(
                'Uw inkomen is lager dan € 51.537. De inkomenstoets is geldig tot en met 16 december 2027'
            );
            expect(screen.getByTestId('testStatus')).toHaveTextContent(
                'Inkomenstoets Aangetoond, geldig tot en met 16 december 2027'
            );
            expect(screen.queryByTestId('incomeTodoAlert')).toBeNull();
            expect(screen.queryByTestId('incomeTestButton')).toBeNull();

            // With a tested income the user can respond to the ateliers.
            await act(async () => {
                fireEvent.click(within(alert).getByRole('link', { name: 'Bekijk het aanbod' }));
            });
            expect(history.location.pathname).toBe(demo6Paths.offer);
            expect(screen.queryByTestId('incomeRequiredAlert')).toBeNull();
            expect(screen.getByTestId('respondButton-cawa')).toBeInTheDocument();
        });

        it('explains the rules when the income is above the norm and offers to test again', async () => {
            await logIn();
            mockSession(incomeStatement('no'));

            await click('incomeTestButton');

            expect(await screen.findByTestId('incomeTooHighAlert')).toBeInTheDocument();
            expect(screen.getByTestId('testStatus')).toHaveTextContent('Inkomenstoets Nog niet aangetoond');
            expect(screen.getByTestId('incomeTestButton')).toHaveTextContent('Toets inkomen opnieuw');
        });

        it('does not accept a value other than yes or no as proof', async () => {
            await logIn();
            mockSession(incomeStatement('lager dan 51537'));

            await click('incomeTestButton');

            expect(await screen.findByTestId('incomeNotProvenAlert')).toHaveTextContent('‘lager dan 51537’');
            expect(screen.getByTestId('testStatus')).toHaveTextContent('Inkomenstoets Nog niet aangetoond');
        });

        it('tells that the income test failed when the session ends in an error', async () => {
            await logIn();
            mockSession('Error');

            await click('incomeTestButton');

            expect(await screen.findByTestId('errorAlert')).toHaveTextContent('Inkomenstoets niet gelukt');
            expect(screen.getByTestId('incomeTodoAlert')).toBeInTheDocument();
        });

        it('knows the income of an account that registered in this session', async () => {
            await registerAndPay();

            await click('accountLink');

            expect(history.location.pathname).toBe(demo6Paths.portfolio);
            expect(screen.getByTestId('incomeProvenAlert')).toBeInTheDocument();
            expect(screen.queryByTestId('incomeTestButton')).toBeNull();
        });
    });

    describe('what is Yivi', () => {
        it('is linked from the registration', async () => {
            await renderDemo();

            expect(screen.getByRole('link', { name: 'Wat is Yivi?' })).toHaveAttribute('href', demo6Paths.whatIsYivi);
            await act(async () => {
                fireEvent.click(screen.getByRole('link', { name: 'Wat is Yivi?' }));
            });

            expect(
                screen.getByRole('heading', { level: 1, name: 'Yivi: alleen de gegevens delen die nodig zijn' })
            ).toHaveFocus();
        });

        it('explains Yivi and links back to the registration', async () => {
            await renderDemo(demo6Paths.whatIsYivi);

            expect(screen.getByRole('heading', { level: 2, name: 'Wat is Yivi?' })).toBeInTheDocument();
            expect(
                screen.getByRole('heading', { level: 2, name: 'Verschillen tussen Yivi en DigiD' })
            ).toBeInTheDocument();
            expect(screen.getByText('Uw gegevens zijn alleen opgeslagen op uw telefoon.')).toBeInTheDocument();
            expect(
                screen.getByAltText(
                    'Iemand scant met de Yivi-app op een telefoon een QR-code op het scherm van een laptop.'
                )
            ).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Bekijk de animatie over Yivi op Vimeo' })).toHaveAttribute(
                'href',
                'https://vimeo.com/810896583/8f7e5cafe4'
            );
            expect(screen.getByRole('link', { name: 'naar de website van Yivi' })).toHaveAttribute(
                'href',
                'https://yivi.app/'
            );
            expect(screen.getByRole('link', { name: 'Terug' })).toHaveAttribute('href', demo6Paths.registration);
        });
    });

    it('shows the registration for a page that does not exist', async () => {
        await renderDemo(`${demo6Paths.registration}/bestaat-niet`);

        expect(history.location.pathname).toBe(demo6Paths.registration);
        expect(screen.getByTestId('startYiviButton')).toBeInTheDocument();
    });
});
