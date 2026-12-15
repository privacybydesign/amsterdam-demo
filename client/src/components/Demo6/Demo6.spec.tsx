import React from 'react';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { wrappedRender } from '@test/utils';
import createIrmaSession, { getConfig } from '@services/createIrmaSession';
import Demo6 from './Demo6';

// The Yivi session itself is mocked; the disclosed attributes go through the real
// reduceIRMAResult, so the specs use the format the IRMA server returns.
jest.mock('@services/createIrmaSession', () => ({
    __esModule: true,
    default: jest.fn(),
    getConfig: jest.fn(),
    isMobile: jest.fn(() => false)
}));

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

const renderDemo = async () => {
    await act(async () => {
        wrappedRender(<Demo6 />);
    });
};

const click = async (testId: string) => {
    await act(async () => {
        fireEvent.click(screen.getByTestId(testId));
    });
};

const dialog = () => screen.getByTestId('yiviDialog') as HTMLDialogElement;

beforeAll(() => {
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
            expect(alert).toHaveTextContent('Uw inkomen voldoet aan de voorwaarden.');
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
        it('continues to the offer after the registration', async () => {
            mockSession(registration('yes'));
            await renderDemo();
            await click('startYiviButton');
            await screen.findByTestId('registrationReceivedAlert');

            await click('payButton');

            expect(screen.getByRole('heading', { level: 1, name: 'Reageren op een atelier' })).toHaveFocus();
            expect(screen.getByTestId('offerDemoAlert')).toHaveTextContent('U heeft niets betaald');
        });

        it('accepts a positive CAWA plus test for the atelier that requires it', async () => {
            await renderDemo();
            await click('loginButton');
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
            await renderDemo();
            await click('loginButton');

            mockSession(testResult('cawaTest', 'Positief', '20 januari 2029'));
            await click('respondButton-cawa');

            expect(mockedCreateIrmaSession.mock.calls[0][0]).toBe('demos/demo6/cawa');
            expect(await screen.findByTestId('responseReceivedAlert-cawa')).toBeInTheDocument();
        });

        it('does not accept a negative test result', async () => {
            await renderDemo();
            await click('loginButton');

            mockSession(testResult('cawaTest', 'Negatief', '20 januari 2029'));
            await click('respondButton-cawa');

            expect(await screen.findByTestId('responseNotPossibleAlert-cawa')).toHaveTextContent(
                'Uw uitslag voor de CAWA-toets is ‘Negatief’.'
            );
            expect(screen.getByTestId('testStatus')).toHaveTextContent('CAWA-toets Nog niet aangetoond');
        });

        it('does not accept a test that is no longer valid', async () => {
            await renderDemo();
            await click('loginButton');

            mockSession(testResult('cawaTest', 'Positief', '20 januari 2020'));
            await click('respondButton-cawa');

            expect(await screen.findByTestId('testExpiredAlert-cawa')).toHaveTextContent(
                'Uw CAWA-toets was geldig tot en met 20 januari 2020.'
            );
        });

        it('tells that responding failed when the session ends in an error', async () => {
            await renderDemo();
            await click('loginButton');

            mockSession('Error');
            await click('respondButton-cawa');

            expect(await screen.findByTestId('errorAlert')).toHaveTextContent('Reageren niet gelukt');
        });

        it('starts over from the offer', async () => {
            await renderDemo();
            await click('loginButton');

            mockSession(testResult('cawaTest', 'Positief', '20 januari 2029'));
            await click('respondButton-cawa');
            await screen.findByTestId('responseReceivedAlert-cawa');

            await click('restartButton');
            await click('loginButton');
            expect(screen.queryByTestId('responseReceivedAlert-cawa')).toBeNull();
        });
    });
});
