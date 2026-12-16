import React from 'react';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { history, wrappedRender } from '@test/utils';
import { resetCsrfToken } from './api';
import createPollSession from './createPollSession';
import Demo7 from './Demo7';
import { DEMO7_PATH, pollPath, screenPath } from './paths';
import { PENDING_SESSION_TTL_MS, readPollMemory, updatePollMemory } from './storage';
import { IBallot, IPoll, ISessionOutcome } from './types';

// The Yivi session itself is mocked: the specs say how the server answers when
// the session is over.
jest.mock('./createPollSession', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@services/createIrmaSession', () => ({
    __esModule: true,
    default: jest.fn(),
    isMobile: jest.fn(() => false)
}));

// jest.setup.js fixes useLocation to '/'. The pages of this demo depend on the path,
// so these specs use the real router.
jest.mock('react-router-dom', () => jest.requireActual('react-router-dom'));

const mockedCreatePollSession = createPollSession as unknown as jest.Mock;

const POLL_ID = 'ABC234';
const API = '/demos/demo7';

const poll = (change: Partial<IPoll> = {}): IPoll => ({
    id: POLL_ID,
    question: 'Zou u met Yivi willen stemmen?',
    options: [
        { label: 'Ja', votes: 0 },
        { label: 'Nee', votes: 0 }
    ],
    language: 'nl',
    status: 'open',
    revealed: false,
    cards: 0,
    votes: 0,
    ...change
});

const withVotes = (yes: number, no: number, change: Partial<IPoll> = {}): IPoll =>
    poll({
        options: [
            { label: 'Ja', votes: yes },
            { label: 'Nee', votes: no }
        ],
        votes: yes + no,
        cards: yes + no,
        ...change
    });

let api: MockAdapter;
// What the server knows; the specs change it to let something happen elsewhere.
let server: { poll: IPoll | null; ballots: IBallot[]; adminToken: string };

// What the server tells: the votes per option only once the result is revealed.
const published = (known: IPoll): IPoll =>
    known.revealed ? known : { ...known, options: known.options.map(({ label }) => ({ label })) };

const REVEALED = { revealed: true };

type SessionEnd = ISessionOutcome | 'Cancelled' | 'Error' | 'pending';

// Makes the next Yivi session end in the given way. 'pending' keeps the QR code
// showing until the session is aborted.
const mockSession = (end: SessionEnd, sessionId = 'session-1') => {
    const abort = jest.fn();

    mockedCreatePollSession.mockImplementation(
        async ({
            callBackMapping,
            onStarted
        }: {
            callBackMapping: { [state: string]: () => void };
            onStarted: (id: string) => void;
        }) => ({
            abort,
            start: () =>
                new Promise((resolve, reject) => {
                    abort.mockImplementation(() => {
                        reject('Aborted');
                        return Promise.resolve(false);
                    });
                    onStarted(sessionId);

                    if (typeof end !== 'string') {
                        resolve(end);
                    } else if (end === 'Cancelled') {
                        // IrmaAbortOnCancel aborts a cancelled session.
                        callBackMapping.Cancelled();
                        reject('Aborted');
                    } else if (end === 'Error') {
                        callBackMapping.Error();
                    }
                })
        })
    );

    return { abort };
};

const renderDemo = async (path: string) => {
    history.push(path);
    await act(async () => {
        wrappedRender(<Demo7 />);
    });
};

const click = async (testId: string) => {
    await act(async () => {
        fireEvent.click(screen.getByTestId(testId));
    });
};

const type = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });

const resultTexts = () => screen.getAllByTestId('result').map(result => result.textContent);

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
    window.localStorage.clear();
    resetCsrfToken();
    mockedCreatePollSession.mockReset();

    server = { poll: poll(), ballots: [], adminToken: 'admin-token' };
    api = new MockAdapter(axios);
    api.onGet(`${API}/csrf-token`).reply(200, { csrfToken: 'csrf-token' });
    api.onGet(`${API}/polls/${POLL_ID}`).reply(config =>
        server.poll
            ? [200, { poll: published(server.poll), admin: config.headers?.['X-Poll-Admin'] === server.adminToken }]
            : [404, { error: 'notFound' }]
    );
    api.onGet(`${API}/polls/${POLL_ID}/ballots`).reply(() =>
        server.poll?.revealed ? [200, { ballots: server.ballots }] : [409, { error: 'hidden' }]
    );
});

afterEach(() => {
    api.restore();
});

describe('Demo 7: the start page', () => {
    it('starts a poll and opens its screen', async () => {
        api.onPost(`${API}/polls`).reply(201, { poll: poll(), adminToken: 'admin-token' });
        await renderDemo(DEMO7_PATH);

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Live stemmen met een anonieme stempas');
        // The form holds an example, so that a poll is one click away.
        expect(screen.getByTestId('questionInput')).toHaveValue('Zou u bij een verkiezing met Yivi willen stemmen?');
        expect(screen.getAllByTestId('optionInput')).toHaveLength(3);

        type(screen.getByTestId('questionInput'), '  Zou u met Yivi willen stemmen?  ');
        type(screen.getAllByTestId('optionInput')[2], '   ');
        await click('startPollButton');

        await waitFor(() => expect(history.location.pathname).toBe(screenPath(POLL_ID)));
        const request = api.history.post[0];
        expect(JSON.parse(request.data)).toEqual({
            question: 'Zou u met Yivi willen stemmen?',
            // An answer that was left empty is not sent.
            options: ['Ja', 'Nee'],
            language: 'nl'
        });
        expect(request.headers?.['X-CSRF-Token']).toBe('csrf-token');
        // This browser may open and close the poll.
        expect(readPollMemory(POLL_ID).adminToken).toBe('admin-token');
    });

    it('asks for a question and at least two different answers', async () => {
        await renderDemo(DEMO7_PATH);

        type(screen.getByTestId('questionInput'), ' ');
        await click('startPollButton');
        expect(screen.getByText('Vul een vraag in.')).toBeInTheDocument();
        expect(screen.getByTestId('questionInput')).toHaveFocus();

        type(screen.getByTestId('questionInput'), 'Een vraag?');
        const [first, second, third] = screen.getAllByTestId('optionInput');
        type(first, 'Ja');
        type(second, 'Ja');
        type(third, '');
        await click('startPollButton');
        expect(screen.queryByText('Vul een vraag in.')).not.toBeInTheDocument();
        expect(screen.getByText('Vul minstens twee verschillende antwoorden in.')).toBeInTheDocument();

        expect(api.history.post).toHaveLength(0);
        expect(history.location.pathname).toBe(DEMO7_PATH);
    });

    it('takes two to six answers', async () => {
        await renderDemo(DEMO7_PATH);

        await click('addOptionButton');
        await click('addOptionButton');
        await click('addOptionButton');
        expect(screen.getAllByTestId('optionInput')).toHaveLength(6);
        expect(screen.queryByTestId('addOptionButton')).not.toBeInTheDocument();

        for (let count = 6; count > 2; count -= 1) {
            await act(async () => {
                fireEvent.click(screen.getAllByTestId('removeOptionButton')[0]);
            });
        }
        expect(screen.getAllByTestId('optionInput').map(input => (input as HTMLInputElement).value)).toEqual(['', '']);
        expect(screen.queryByTestId('removeOptionButton')).not.toBeInTheDocument();
    });

    it('says so when the poll could not be started', async () => {
        api.onPost(`${API}/polls`).reply(503, { error: 'full' });
        await renderDemo(DEMO7_PATH);

        await click('startPollButton');

        expect(await screen.findByTestId('createFailedAlert')).toBeInTheDocument();
        expect(screen.getByTestId('startPollButton')).toBeEnabled();
        expect(history.location.pathname).toBe(DEMO7_PATH);
    });

    it('is shown for an unknown page below the path of the demo', async () => {
        await renderDemo(`${DEMO7_PATH}/ABC234/onbekend`);

        expect(history.location.pathname).toBe(DEMO7_PATH);
        expect(screen.getByTestId('startPollButton')).toBeInTheDocument();
    });
});

describe('Demo 7: the screen of the presenter', () => {
    it('shows how to join and counts the votes, without the result', async () => {
        server.poll = withVotes(3, 1, { cards: 6 });
        await renderDemo(screenPath(POLL_ID));

        expect(await screen.findByTestId('question')).toHaveTextContent('Zou u met Yivi willen stemmen?');
        // The QR code and the address lead to the page on which the audience votes.
        expect(await screen.findByAltText('QR-code met het adres van deze stemming')).toBeInTheDocument();
        expect(screen.getByTestId('joinAddress')).toHaveTextContent(`localhost${pollPath(POLL_ID)}`);
        // The code is not one of Yivi: the scanner of the Yivi app does not read it.
        expect(screen.getByTestId('joinCamera')).toHaveTextContent('Scan met de camera van uw telefoon');
        expect(screen.getByTestId('joinNote')).toHaveTextContent('Gewone QR-code, geen Yivi-QR-code');

        expect(screen.getByRole('heading', { level: 2, name: 'Stemmen uitgebracht' })).toBeInTheDocument();
        expect(screen.getByTestId('voteCount')).toHaveTextContent('4');
        expect(screen.getByTestId('cardCount')).toHaveTextContent('6');
        expect(screen.queryByTestId('results')).not.toBeInTheDocument();
        // The ballot box would give the result away.
        expect(screen.queryByText('Bekijk de stembus')).not.toBeInTheDocument();
        expect(api.history.get.some(request => request.url?.endsWith('/ballots'))).toBe(false);
    });

    it('lets the browser that started the poll reveal the result, and hide it again', async () => {
        updatePollMemory(POLL_ID, { adminToken: 'admin-token' });
        server.poll = withVotes(3, 1, { cards: 6 });
        server.ballots = [{ code: 'aaa111', option: 0 }];
        api.onPost(`${API}/polls/${POLL_ID}/reveal`).reply(config => {
            if (config.headers?.['X-Poll-Admin'] !== server.adminToken || !server.poll) {
                return [403, { error: 'forbidden' }];
            }
            server.poll = { ...server.poll, revealed: JSON.parse(config.data).revealed };
            return [200, { poll: published(server.poll), admin: true }];
        });
        await renderDemo(screenPath(POLL_ID));

        expect(await screen.findByTestId('revealButton')).toHaveTextContent('Onthul de uitslag');
        await click('revealButton');

        await waitFor(() => expect(resultTexts()).toEqual(['Ja3 stemmen75%', 'Nee1 stem25%']));
        expect(screen.getByRole('heading', { level: 2, name: 'Tussenstand' })).toBeInTheDocument();
        expect(screen.queryByTestId('counter')).not.toBeInTheDocument();
        expect(screen.getByTestId('voteCount')).toHaveTextContent('4');
        expect(screen.getByTestId('cardCount')).toHaveTextContent('6');
        // The ballot box is public from now on.
        expect(await screen.findByTestId('ballot')).toHaveTextContent('aaa111Ja');

        expect(screen.getByTestId('revealButton')).toHaveTextContent('Verberg de uitslag');
        await click('revealButton');

        expect(await screen.findByTestId('counter')).toBeInTheDocument();
        expect(screen.queryByTestId('results')).not.toBeInTheDocument();
        expect(screen.queryByTestId('ballot')).not.toBeInTheDocument();
    });

    it('shows the final result of a poll that is closed and revealed', async () => {
        server.poll = withVotes(1, 3, { status: 'closed', ...REVEALED });
        await renderDemo(screenPath(POLL_ID));

        expect(await screen.findByRole('heading', { level: 2, name: 'Uitslag' })).toBeInTheDocument();
        expect(resultTexts()).toEqual(['Ja1 stem25%', 'Nee3 stemmen75%']);
        expect(screen.getByTestId('closedAlert')).toBeInTheDocument();
    });

    it('lets the browser that started the poll close and reopen it', async () => {
        updatePollMemory(POLL_ID, { adminToken: 'admin-token' });
        api.onPost(`${API}/polls/${POLL_ID}/status`).reply(config => {
            if (config.headers?.['X-Poll-Admin'] !== server.adminToken || !server.poll) {
                return [403, { error: 'forbidden' }];
            }
            server.poll = { ...server.poll, status: JSON.parse(config.data).status };
            return [200, { poll: server.poll, admin: true }];
        });
        await renderDemo(screenPath(POLL_ID));

        expect(await screen.findByTestId('statusButton')).toHaveTextContent('Sluit stemming');
        await click('statusButton');

        expect(await screen.findByTestId('closedAlert')).toBeInTheDocument();
        // Nobody can join a closed poll.
        expect(screen.queryByTestId('join')).not.toBeInTheDocument();
        // Closing a poll does not reveal its result.
        expect(screen.getByTestId('counter')).toBeInTheDocument();
        expect(screen.queryByTestId('results')).not.toBeInTheDocument();
        expect(screen.getByTestId('statusButton')).toHaveTextContent('Heropen stemming');

        await click('statusButton');
        expect(await screen.findByTestId('join')).toBeInTheDocument();
    });

    it('says so when the poll could not be closed', async () => {
        updatePollMemory(POLL_ID, { adminToken: 'admin-token' });
        api.onPost(`${API}/polls/${POLL_ID}/status`).reply(500);
        await renderDemo(screenPath(POLL_ID));

        await screen.findByTestId('statusButton');
        await click('statusButton');

        expect(await screen.findByTestId('statusFailedAlert')).toBeInTheDocument();
        expect(screen.getByTestId('join')).toBeInTheDocument();
    });

    it('says so when the result could not be revealed', async () => {
        updatePollMemory(POLL_ID, { adminToken: 'admin-token' });
        api.onPost(`${API}/polls/${POLL_ID}/reveal`).reply(500);
        await renderDemo(screenPath(POLL_ID));

        await screen.findByTestId('revealButton');
        await click('revealButton');

        expect(await screen.findByTestId('statusFailedAlert')).toBeInTheDocument();
        expect(screen.getByTestId('counter')).toBeInTheDocument();
    });

    it('does not let anyone else close the poll or reveal its result', async () => {
        await renderDemo(screenPath(POLL_ID));

        await screen.findByTestId('question');
        expect(screen.queryByTestId('statusButton')).not.toBeInTheDocument();
        expect(screen.queryByTestId('revealButton')).not.toBeInTheDocument();
    });

    it('publishes the ballot box with the result', async () => {
        server.poll = withVotes(1, 1, REVEALED);
        server.ballots = [
            { code: 'aaa111', option: 1 },
            { code: 'bbb222', option: 0 }
        ];
        await renderDemo(screenPath(POLL_ID));

        const ballots = await screen.findAllByTestId('ballot');
        expect(ballots.map(ballot => ballot.textContent)).toEqual(['aaa111Nee', 'bbb222Ja']);
    });

    it('says so when the poll does not exist', async () => {
        server.poll = null;
        await renderDemo(screenPath(POLL_ID));

        expect(await screen.findByTestId('pollNotFound')).toBeInTheDocument();
    });

    it('says so when the poll cannot be reached', async () => {
        api.onGet(`${API}/polls/${POLL_ID}`).networkError();
        await renderDemo(screenPath(POLL_ID));

        expect(await screen.findByTestId('pollUnreachable')).toBeInTheDocument();
    });
});

describe('Demo 7: voting', () => {
    const counted = (option: number): ISessionOutcome => ({
        status: 'DONE',
        outcome: 'counted',
        code: 'mijnStemcode123',
        option
    });

    // Opens the page of somebody who already has a voting card.
    const renderWithCard = async () => {
        updatePollMemory(POLL_ID, { hasCard: true });
        await renderDemo(pollPath(POLL_ID));
        await screen.findByTestId('voteStep');
    };

    it('gets a voting card first', async () => {
        mockSession({ status: 'DONE' });
        await renderDemo(pollPath(POLL_ID));

        expect(await screen.findByTestId('question')).toHaveTextContent('Zou u met Yivi willen stemmen?');
        expect(screen.getByTestId('cardStep')).toBeInTheDocument();
        expect(screen.queryByTestId('voteStep')).not.toBeInTheDocument();
        // Nothing about the result before this browser has voted.
        expect(screen.queryByTestId('results')).not.toBeInTheDocument();
        expect(screen.queryByTestId('hiddenResult')).not.toBeInTheDocument();

        await click('getCardButton');

        const step = await screen.findByTestId('voteStep');
        expect(mockedCreatePollSession).toHaveBeenCalledWith(
            expect.objectContaining({ pollId: POLL_ID, kind: 'card' })
        );
        // The new step receives focus, so that it is announced.
        expect(step).toHaveFocus();
        expect(screen.queryByTestId('cardStep')).not.toBeInTheDocument();
        expect(readPollMemory(POLL_ID)).toEqual({ hasCard: true });
    });

    it('explains the steps in the dialog while the session runs', async () => {
        const { abort } = mockSession('pending');
        await renderDemo(pollPath(POLL_ID));
        await screen.findByTestId('cardStep');

        await click('getCardButton');

        const dialog = screen.getByTestId('yiviDialog') as HTMLDialogElement;
        await waitFor(() => expect(dialog.open).toBe(true));
        expect(within(dialog).getByRole('heading', { name: 'Stempas ophalen' })).toBeInTheDocument();
        expect(within(dialog).getByText('Scan de QR-code hieronder met uw Yivi-app.')).toBeInTheDocument();
        // The session is remembered: a phone may reload the page while its user is in the Yivi app.
        await waitFor(() => expect(readPollMemory(POLL_ID).pending?.sessionId).toBe('session-1'));

        // Closing the dialog ends the session; that is not reported as a failure.
        await act(async () => {
            fireEvent.click(within(dialog).getByRole('button', { name: 'Annuleren' }));
        });
        await waitFor(() => expect(abort).toHaveBeenCalled());
        expect(dialog.open).toBe(false);
        expect(readPollMemory(POLL_ID).pending).toBeUndefined();
        expect(screen.queryByTestId('cancelledAlert')).not.toBeInTheDocument();
        expect(screen.queryByTestId('errorAlert')).not.toBeInTheDocument();
    });

    it('signs the chosen answer and shows that the vote was counted', async () => {
        await renderWithCard();
        mockSession(counted(1));
        server.poll = withVotes(2, 1);

        fireEvent.click(screen.getAllByTestId('choice')[1]);
        await click('voteButton');

        expect(await screen.findByTestId('countedAlert')).toHaveTextContent('U stemde: Nee.');
        expect(mockedCreatePollSession).toHaveBeenCalledWith(
            expect.objectContaining({ pollId: POLL_ID, kind: 'vote', option: 1 })
        );
        // The voting number with which the voter finds the vote in the ballot box.
        expect(screen.getByTestId('ownCode')).toHaveTextContent('mijnStemcode123');
        expect(screen.queryByTestId('voteStep')).not.toBeInTheDocument();
        // The result is not revealed yet: the voter sees how many votes there are.
        await waitFor(() =>
            expect(screen.getByTestId('hiddenResult')).toHaveTextContent('Er zijn tot nu toe 3 stemmen uitgebracht.')
        );
        expect(screen.queryByTestId('results')).not.toBeInTheDocument();
        expect(screen.queryByText('Bekijk de stembus')).not.toBeInTheDocument();
        expect(readPollMemory(POLL_ID)).toEqual({
            hasCard: true,
            vote: { code: 'mijnStemcode123', option: 1, repeated: false }
        });
    });

    it('shows the result to a voter once it is revealed, with a mark at the own vote', async () => {
        updatePollMemory(POLL_ID, { hasCard: true, vote: { code: 'mijnStemcode123', option: 1, repeated: false } });
        server.poll = withVotes(2, 1, REVEALED);
        await renderDemo(pollPath(POLL_ID));

        await waitFor(() => expect(resultTexts()).toEqual(['Ja2 stemmen67%', 'Nee (uw stem)1 stem33%']));
        expect(screen.getByRole('heading', { level: 2, name: 'Tussenstand' })).toBeInTheDocument();
        expect(screen.queryByTestId('hiddenResult')).not.toBeInTheDocument();
    });

    it('marks the own vote in the ballot box', async () => {
        await renderWithCard();
        mockSession(counted(0));
        server.poll = withVotes(2, 0, REVEALED);
        server.ballots = [
            { code: 'andereStemcode', option: 0 },
            { code: 'mijnStemcode123', option: 0 }
        ];

        fireEvent.click(screen.getAllByTestId('choice')[0]);
        await click('voteButton');

        const ballots = await screen.findAllByTestId('ballot');
        expect(ballots.map(ballot => ballot.textContent)).toEqual(['andereStemcodeJa', 'mijnStemcode123 (uw stem)Ja']);
    });

    it('asks for a choice before it starts a session', async () => {
        await renderWithCard();
        mockSession(counted(0));

        await click('voteButton');

        expect(screen.getByText('Kies een antwoord.')).toBeInTheDocument();
        expect(mockedCreatePollSession).not.toHaveBeenCalled();

        fireEvent.click(screen.getAllByTestId('choice')[0]);
        expect(screen.queryByText('Kies een antwoord.')).not.toBeInTheDocument();
    });

    it('keeps the first vote when a voting card is used again', async () => {
        await renderWithCard();
        // The server answers with the vote that is in the ballot box, not with the new choice.
        mockSession({ status: 'DONE', outcome: 'alreadyVoted', code: 'mijnStemcode123', option: 0 });
        server.poll = withVotes(1, 0, REVEALED);

        fireEvent.click(screen.getAllByTestId('choice')[1]);
        await click('voteButton');

        const alert = await screen.findByTestId('alreadyVotedAlert');
        expect(alert).toHaveTextContent('Met deze stempas is al gestemd');
        expect(alert).toHaveTextContent('Uw eerdere stem blijft staan: Ja.');
        expect(screen.queryByTestId('countedAlert')).not.toBeInTheDocument();
        await waitFor(() => expect(resultTexts()).toEqual(['Ja (uw stem)1 stem100%', 'Nee0 stemmen0%']));
    });

    it('says so when the poll was closed before the vote came in', async () => {
        await renderWithCard();
        mockSession({ status: 'DONE', outcome: 'closed' });
        server.poll = withVotes(1, 0, { status: 'closed' });

        fireEvent.click(screen.getAllByTestId('choice')[0]);
        await click('voteButton');

        expect(await screen.findByTestId('closedAlert')).toBeInTheDocument();
        expect(screen.queryByTestId('doneStep')).not.toBeInTheDocument();
        await waitFor(() => expect(screen.queryByTestId('voteStep')).not.toBeInTheDocument());
        expect(readPollMemory(POLL_ID).vote).toBeUndefined();
    });

    it('says so when the signature was not valid', async () => {
        await renderWithCard();
        mockSession({ status: 'DONE', outcome: 'invalid' });

        fireEvent.click(screen.getAllByTestId('choice')[0]);
        await click('voteButton');

        expect(await screen.findByTestId('invalidAlert')).toBeInTheDocument();
        // The voter can try again.
        expect(screen.getByTestId('voteStep')).toBeInTheDocument();
    });

    it('says so when the voter cancels in the Yivi app', async () => {
        await renderWithCard();
        mockSession('Cancelled');

        fireEvent.click(screen.getAllByTestId('choice')[0]);
        await click('voteButton');

        const alert = await screen.findByTestId('cancelledAlert');
        // Somebody without a voting card cannot sign: point them to the first step.
        expect(alert).toHaveTextContent('Heeft u nog geen stempas voor deze stemming?');
        expect(screen.getByTestId('voteStep')).toBeInTheDocument();
        expect(readPollMemory(POLL_ID).pending).toBeUndefined();
    });

    it('says so when the session fails', async () => {
        mockSession('Error');
        await renderDemo(pollPath(POLL_ID));
        await screen.findByTestId('cardStep');

        await click('getCardButton');

        expect(await screen.findByTestId('errorAlert')).toBeInTheDocument();
        expect(screen.getByTestId('cardStep')).toBeInTheDocument();
    });

    it('says so when the session cannot be started', async () => {
        mockedCreatePollSession.mockRejectedValue(new Error('no CSRF token'));
        await renderDemo(pollPath(POLL_ID));
        await screen.findByTestId('cardStep');

        await click('getCardButton');

        expect(await screen.findByTestId('errorAlert')).toBeInTheDocument();
    });

    it('lets somebody who already has a voting card skip the first step, and go back', async () => {
        await renderDemo(pollPath(POLL_ID));
        await screen.findByTestId('cardStep');

        await click('haveCardButton');
        expect(screen.getByTestId('voteStep')).toBeInTheDocument();

        await click('noCardButton');
        expect(screen.getByTestId('cardStep')).toBeInTheDocument();
        expect(mockedCreatePollSession).not.toHaveBeenCalled();
    });

    it('shows the result of a closed poll instead of the steps', async () => {
        server.poll = withVotes(1, 3, { status: 'closed', ...REVEALED });
        await renderDemo(pollPath(POLL_ID));

        expect(await screen.findByTestId('closedAlert')).toBeInTheDocument();
        expect(screen.queryByTestId('cardStep')).not.toBeInTheDocument();
        expect(screen.queryByTestId('voteStep')).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 2, name: 'Uitslag' })).toBeInTheDocument();
        expect(resultTexts()).toEqual(['Ja1 stem25%', 'Nee3 stemmen75%']);
    });

    it('keeps the result of a closed poll hidden until it is revealed', async () => {
        server.poll = withVotes(1, 0, { status: 'closed' });
        await renderDemo(pollPath(POLL_ID));

        expect(await screen.findByTestId('closedAlert')).toHaveTextContent('U kunt niet meer stemmen.');
        expect(screen.getByTestId('hiddenResult')).toHaveTextContent('Er is tot nu toe 1 stem uitgebracht.');
        expect(screen.queryByTestId('results')).not.toBeInTheDocument();
    });

    it('remembers a vote when the page is opened again', async () => {
        updatePollMemory(POLL_ID, { hasCard: true, vote: { code: 'mijnStemcode123', option: 0, repeated: false } });
        server.poll = withVotes(1, 0);
        await renderDemo(pollPath(POLL_ID));

        expect(await screen.findByTestId('countedAlert')).toHaveTextContent('U stemde: Ja.');
        expect(screen.getByTestId('ownCode')).toHaveTextContent('mijnStemcode123');
        expect(screen.queryByTestId('voteStep')).not.toBeInTheDocument();
    });

    it('picks up a session that was running when the page was reloaded', async () => {
        // The phone reloaded the page while its user signed the vote in the Yivi app.
        updatePollMemory(POLL_ID, {
            hasCard: true,
            pending: { kind: 'vote', sessionId: 'session-9', startedAt: Date.now() }
        });
        api.onPost(`${API}/polls/${POLL_ID}/vote/result?sid=session-9`).reply(200, counted(1));
        server.poll = withVotes(0, 1);
        await renderDemo(pollPath(POLL_ID));

        expect(await screen.findByTestId('countedAlert')).toHaveTextContent('U stemde: Nee.');
        expect(readPollMemory(POLL_ID)).toEqual({
            hasCard: true,
            vote: { code: 'mijnStemcode123', option: 1, repeated: false }
        });
        expect(mockedCreatePollSession).not.toHaveBeenCalled();
    });

    it('forgets a session of which the server no longer knows', async () => {
        updatePollMemory(POLL_ID, { pending: { kind: 'card', sessionId: 'session-9', startedAt: Date.now() } });
        api.onPost(`${API}/polls/${POLL_ID}/card/result?sid=session-9`).reply(404, { error: 'notFound' });
        await renderDemo(pollPath(POLL_ID));

        await screen.findByTestId('cardStep');
        await waitFor(() => expect(readPollMemory(POLL_ID).pending).toBeUndefined());
    });

    it('forgets a session that is too old to have a result', async () => {
        updatePollMemory(POLL_ID, {
            pending: { kind: 'card', sessionId: 'session-9', startedAt: Date.now() - PENDING_SESSION_TTL_MS - 1000 }
        });
        await renderDemo(pollPath(POLL_ID));

        await screen.findByTestId('cardStep');
        await waitFor(() => expect(readPollMemory(POLL_ID).pending).toBeUndefined());
        expect(api.history.post).toHaveLength(0);
    });

    it('says so when the poll does not exist', async () => {
        server.poll = null;
        await renderDemo(pollPath(POLL_ID));

        expect(await screen.findByTestId('pollNotFound')).toBeInTheDocument();
    });
});
