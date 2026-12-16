import { Server } from 'http';
import { AddressInfo } from 'net';
import express from 'express';
import request from 'supertest';
import { Container } from 'typedi';
import { config } from '@config/index';
import IrmaService from '@services/IrmaService';
import appLoader from '@loaders/index';
import { CSRF_HEADER } from '@loaders/session';
import { ADMIN_HEADER, hookSettings } from '@api/demo7';
import { IPoll, pollStore } from '@services/polls';

type Agent = ReturnType<typeof request.agent>;

/**
 * Tests for the demo 7 (live voting) routes. IrmaService is stubbed: every
 * started session gets a token of its own and `results` says how it ended.
 */
describe('demo 7 routes', () => {
    const sessionPtr = { u: 'https://irma.example/session/abc', irmaqr: 'issuing' };
    const results = new Map<string, unknown>();
    let tokens = 0;
    const startSession = () => Promise.resolve({ token: `token-${++tokens}`, sessionPtr });

    const requestIssuanceSession = jest.fn(startSession);
    const requestSignatureSession = jest.fn(startSession);
    const requestSessionResult = jest.fn((token: string) => Promise.resolve(results.get(token)));

    // The tests talk to a listening server by its address. Given the app itself,
    // supertest starts and closes a server around every request, which breaks off
    // a second request that is sent at the same time.
    let server: Server;
    let app: string;

    beforeAll(async () => {
        Container.set(IrmaService, { requestIssuanceSession, requestSignatureSession, requestSessionResult });
        const application = express();
        await appLoader({ app: application, config });
        server = await new Promise<Server>(resolve => {
            const listening = application.listen(0, '127.0.0.1', () => resolve(listening));
        });
        app = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });

    beforeEach(() => {
        jest.clearAllMocks();
        tokens = 0;
        results.clear();
        pollStore.clear();
        config.publicUrl = undefined;
    });

    afterAll(async () => {
        await new Promise(resolve => server.close(resolve));
        Container.reset();
    });

    // Sends a POST the way the frontend does: with the CSRF token of this browser.
    const post = async (agent: Agent, path: string, body: object = {}, headers: { [name: string]: string } = {}) => {
        const { body: csrf } = await agent.get('/demos/demo7/csrf-token');
        return agent.post(path).set(CSRF_HEADER, csrf.csrfToken).set(headers).send(body);
    };

    const newPoll = (): IPoll =>
        pollStore.create({ question: 'Koffie of thee?', options: ['Koffie', 'Thee'], language: 'nl' })!;

    const signedVote = (votingNumber: string, proofStatus = 'VALID') => ({
        type: 'signing',
        status: 'DONE',
        proofStatus,
        disclosed: [
            [
                { id: 'irma-demo.stemmen.stempas.votingnumber', rawvalue: votingNumber, status: 'PRESENT' },
                { id: 'irma-demo.stemmen.stempas.election', rawvalue: 'Koffie of thee?', status: 'PRESENT' }
            ]
        ],
        signature: { message: 'Stemming: Koffie of thee?\nMijn stem: Thee' }
    });

    // Starts a vote session for `option` and finishes it with the given voting card.
    const vote = async (agent: Agent, poll: IPoll, option: number, votingNumber: string) => {
        const start = await post(agent, `/demos/demo7/polls/${poll.id}/vote`, { option });
        results.set(decodeURIComponent(start.body.sessionId), signedVote(votingNumber));
        return post(agent, `/demos/demo7/polls/${poll.id}/vote/result?sid=${start.body.sessionId}`);
    };

    describe('creating a poll', () => {
        it('creates an open poll and gives its creator a token', async () => {
            const response = await post(request.agent(app), '/demos/demo7/polls', {
                question: 'Koffie of thee?',
                options: ['Koffie', 'Thee'],
                language: 'nl'
            });

            expect(response.status).toBe(201);
            expect(response.body.poll).toMatchObject({
                question: 'Koffie of thee?',
                status: 'open',
                votes: 0,
                cards: 0
            });
            expect(response.body.poll.id).toMatch(/^[A-Z2-9]{6}$/);
            expect(pollStore.get(response.body.poll.id)?.adminToken).toBe(response.body.adminToken);
        });

        it('rejects a poll that is not valid', async () => {
            const response = await post(request.agent(app), '/demos/demo7/polls', {
                question: 'Koffie of thee?',
                options: ['Koffie']
            });

            expect(response.status).toBe(400);
        });

        it('rejects a request without the CSRF token of this browser', async () => {
            const response = await request
                .agent(app)
                .post('/demos/demo7/polls')
                .send({ question: 'Koffie of thee?', options: ['Koffie', 'Thee'] });

            expect(response.status).toBe(403);
        });
    });

    describe('reading a poll', () => {
        it('returns the poll without the token of its creator', async () => {
            const poll = newPoll();
            const response = await request(app).get(`/demos/demo7/polls/${poll.id.toLowerCase()}`);

            expect(response.status).toBe(200);
            expect(response.headers['cache-control']).toBe('no-store');
            expect(response.body.admin).toBe(false);
            expect(response.body.poll.id).toBe(poll.id);
            expect(JSON.stringify(response.body)).not.toContain(poll.adminToken);
        });

        it('tells the creator that they manage the poll', async () => {
            const poll = newPoll();
            const response = await request(app).get(`/demos/demo7/polls/${poll.id}`).set(ADMIN_HEADER, poll.adminToken);

            expect(response.body.admin).toBe(true);
        });

        it('does not know a poll that was never created', async () => {
            expect((await request(app).get('/demos/demo7/polls/ABCDEF')).status).toBe(404);
            expect((await request(app).get('/demos/demo7/polls/ABCDEF/ballots')).status).toBe(404);
        });

        it('is not held back by the limit of the other demos: the screen reads the poll every second', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            for (let i = 0; i < 130; i++) {
                expect((await agent.get(`/demos/demo7/polls/${poll.id}`)).status).toBe(200);
            }
        });
    });

    describe('opening and closing', () => {
        it('lets only the creator close and reopen the poll', async () => {
            const poll = newPoll();
            const path = `/demos/demo7/polls/${poll.id}/status`;
            const agent = request.agent(app);

            expect((await post(agent, path, { status: 'closed' })).status).toBe(403);
            expect((await post(agent, path, { status: 'closed' }, { [ADMIN_HEADER]: 'guess' })).status).toBe(403);
            expect(poll.status).toBe('open');

            const closed = await post(agent, path, { status: 'closed' }, { [ADMIN_HEADER]: poll.adminToken });
            expect(closed.status).toBe(200);
            expect(closed.body.poll.status).toBe('closed');

            const reopened = await post(agent, path, { status: 'open' }, { [ADMIN_HEADER]: poll.adminToken });
            expect(reopened.body.poll.status).toBe('open');

            const invalid = await post(agent, path, { status: 'paused' }, { [ADMIN_HEADER]: poll.adminToken });
            expect(invalid.status).toBe(400);
        });
    });

    describe('revealing the result', () => {
        it('keeps the votes per option to itself until the creator reveals the result', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            await vote(agent, poll, 1, 'number-a');
            await vote(agent, poll, 1, 'number-b');
            const path = `/demos/demo7/polls/${poll.id}`;

            // Not even the creator gets the result: their screen is on show in the room.
            const hidden = await request(app).get(path).set(ADMIN_HEADER, poll.adminToken);
            expect(hidden.body.poll).toMatchObject({ revealed: false, votes: 2 });
            expect(hidden.body.poll.options).toEqual([{ label: 'Koffie' }, { label: 'Thee' }]);

            const revealed = await post(
                agent,
                `${path}/reveal`,
                { revealed: true },
                { [ADMIN_HEADER]: poll.adminToken }
            );
            expect(revealed.status).toBe(200);
            expect(revealed.body.admin).toBe(true);
            expect(revealed.body.poll.revealed).toBe(true);

            const shown = await request(app).get(path);
            expect(shown.body.poll.options).toEqual([
                { label: 'Koffie', votes: 0 },
                { label: 'Thee', votes: 2 }
            ]);
        });

        it('lets only the creator reveal the result and hide it again', async () => {
            const poll = newPoll();
            const path = `/demos/demo7/polls/${poll.id}/reveal`;
            const agent = request.agent(app);

            expect((await post(agent, path, { revealed: true })).status).toBe(403);
            expect((await post(agent, path, { revealed: true }, { [ADMIN_HEADER]: 'guess' })).status).toBe(403);
            expect(poll.revealed).toBe(false);

            await post(agent, path, { revealed: true }, { [ADMIN_HEADER]: poll.adminToken });
            expect(poll.revealed).toBe(true);

            const hidden = await post(agent, path, { revealed: false }, { [ADMIN_HEADER]: poll.adminToken });
            expect(hidden.body.poll.revealed).toBe(false);

            const invalid = await post(agent, path, { revealed: 'yes' }, { [ADMIN_HEADER]: poll.adminToken });
            expect(invalid.status).toBe(400);
            expect((await post(agent, '/demos/demo7/polls/ABCDEF/reveal', { revealed: true })).status).toBe(404);
        });

        it('reveals the result of a poll that is still open: votes keep coming in', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            pollStore.setRevealed(poll, true);

            await vote(agent, poll, 0, 'number-a');

            const state = await request(app).get(`/demos/demo7/polls/${poll.id}`);
            expect(state.body.poll).toMatchObject({ status: 'open', revealed: true, votes: 1 });
            expect(state.body.poll.options[0]).toEqual({ label: 'Koffie', votes: 1 });
        });
    });

    describe('the voting card', () => {
        it('issues a voting card without setting its voting number', async () => {
            const poll = newPoll();
            const response = await post(request.agent(app), `/demos/demo7/polls/${poll.id}/card`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual({ sessionPtr, sessionId: 'token-1' });
            expect(String(response.headers['set-cookie'])).toContain(`${config.requestorname}.result.`);

            expect(requestIssuanceSession).toHaveBeenCalledTimes(1);
            const [credentials, options] = requestIssuanceSession.mock.calls[0] as unknown as [
                { credential: string; attributes: { [attribute: string]: string } }[],
                { callbackUrl?: string }
            ];
            // Without a public address the IRMA server is not asked to report back.
            expect(options).toEqual({ callbackUrl: undefined });
            expect(credentials).toHaveLength(1);
            expect(credentials[0].credential).toBe('irma-demo.stemmen.stempas');
            // The voting number is a random blind attribute: the issuer does not choose it.
            expect(Object.keys(credentials[0].attributes).sort()).toEqual(['election', 'end', 'start', 'voteURL']);
            expect(credentials[0].attributes.election).toBe(`Koffie of thee? (${poll.id})`);
            expect(credentials[0].attributes.voteURL).toMatch(
                new RegExp(`^http://127\\.0\\.0\\.1:\\d+/stemmen/${poll.id}$`)
            );
            expect(credentials[0].attributes.start).toMatch(/^\d{2}-\d{2}-\d{4}$/);
        });

        it('does not issue a card for a closed poll', async () => {
            const poll = newPoll();
            pollStore.setStatus(poll, 'closed');

            const response = await post(request.agent(app), `/demos/demo7/polls/${poll.id}/card`);

            expect(response.status).toBe(409);
            expect(requestIssuanceSession).not.toHaveBeenCalled();
        });

        it('counts a card once, when its session is done', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            const start = await post(agent, `/demos/demo7/polls/${poll.id}/card`);
            const resultPath = `/demos/demo7/polls/${poll.id}/card/result?sid=${start.body.sessionId}`;

            results.set('token-1', { type: 'issuing', status: 'CANCELLED' });
            expect((await post(agent, resultPath)).body).toEqual({ status: 'CANCELLED' });
            expect(poll.cards).toBe(0);

            results.set('token-1', { type: 'issuing', status: 'DONE' });
            const [first, second] = await Promise.all([post(agent, resultPath), post(agent, resultPath)]);
            expect(first.body).toEqual({ status: 'DONE' });
            expect(second.body).toEqual({ status: 'DONE' });
            expect(poll.cards).toBe(1);
        });

        it('gives the result only to the browser that started the session', async () => {
            const poll = newPoll();
            const start = await post(request.agent(app), `/demos/demo7/polls/${poll.id}/card`);
            results.set('token-1', { type: 'issuing', status: 'DONE' });

            const response = await post(
                request.agent(app),
                `/demos/demo7/polls/${poll.id}/card/result?sid=${start.body.sessionId}`
            );

            expect(response.status).toBe(403);
            expect(poll.cards).toBe(0);
            expect(requestSessionResult).not.toHaveBeenCalled();
        });
    });

    describe('voting', () => {
        it('asks for a signature on the choice with the voting card of this poll', async () => {
            const poll = newPoll();
            const response = await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({ sessionPtr, sessionId: 'token-1' });
            expect(requestSignatureSession).toHaveBeenCalledWith(
                [
                    [
                        [
                            { type: 'irma-demo.stemmen.stempas.votingnumber' },
                            { type: 'irma-demo.stemmen.stempas.election', value: `Koffie of thee? (${poll.id})` }
                        ]
                    ]
                ],
                'Stemming: Koffie of thee?\nMijn stem: Thee',
                { callbackUrl: undefined }
            );
        });

        it('writes the signed vote in the language of the poll', async () => {
            const poll = pollStore.create({ question: 'Coffee or tea?', options: ['Coffee', 'Tea'], language: 'en' })!;
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 0 });

            expect(requestSignatureSession).toHaveBeenCalledWith(
                expect.anything(),
                'Poll: Coffee or tea?\nMy vote: Coffee',
                expect.anything()
            );
        });

        it.each([[2], [-1], [0.5], ['1'], [undefined]])('rejects option %p', async option => {
            const poll = newPoll();
            const response = await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option });

            expect(response.status).toBe(400);
            expect(requestSignatureSession).not.toHaveBeenCalled();
        });

        it('does not start a vote for a closed poll', async () => {
            const poll = newPoll();
            pollStore.setStatus(poll, 'closed');

            const response = await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });

            expect(response.status).toBe(409);
        });

        it('counts the vote and tells the voter their voting number', async () => {
            const poll = newPoll();
            const response = await vote(request.agent(app), poll, 1, 'number-a');

            expect(response.status).toBe(200);
            expect(response.body).toEqual({ status: 'DONE', outcome: 'counted', code: 'number-a', option: 1 });

            // Everybody sees that there is a vote, not what it is for.
            const state = await request(app).get(`/demos/demo7/polls/${poll.id}`);
            expect(state.body.poll.votes).toBe(1);
            expect(state.body.poll.options).toEqual([{ label: 'Koffie' }, { label: 'Thee' }]);
        });

        it('counts a voting card once: the first vote stands', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            await vote(agent, poll, 1, 'number-a');

            const second = await vote(agent, poll, 0, 'number-a');

            expect(second.body).toEqual({ status: 'DONE', outcome: 'alreadyVoted', code: 'number-a', option: 1 });
            expect(poll.ballots.size).toBe(1);
        });

        it('gives the same answer when the result of a session is asked again', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            const start = await post(agent, `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a'));
            const resultPath = `/demos/demo7/polls/${poll.id}/vote/result?sid=${start.body.sessionId}`;

            const [first, second] = await Promise.all([post(agent, resultPath), post(agent, resultPath)]);
            const third = await post(agent, resultPath);

            for (const response of [first, second, third]) {
                expect(response.body).toEqual({ status: 'DONE', outcome: 'counted', code: 'number-a', option: 1 });
            }
            expect(requestSessionResult).toHaveBeenCalledTimes(1);
            // The session stays on the IRMA server: the browser may still be following it.
            expect(requestSessionResult).toHaveBeenCalledWith('token-1', true);
            expect(poll.ballots.size).toBe(1);
        });

        it('does not count a vote that is signed after the poll closed', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            const start = await post(agent, `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a'));
            pollStore.setStatus(poll, 'closed');

            const response = await post(agent, `/demos/demo7/polls/${poll.id}/vote/result?sid=${start.body.sessionId}`);

            expect(response.body).toEqual({ status: 'DONE', outcome: 'closed', code: 'number-a' });
            expect(poll.ballots.size).toBe(0);
        });

        it('does not count a vote without a valid proof', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            const start = await post(agent, `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a', 'INVALID'));

            const response = await post(agent, `/demos/demo7/polls/${poll.id}/vote/result?sid=${start.body.sessionId}`);

            expect(response.body).toEqual({ status: 'DONE', outcome: 'invalid' });
            expect(poll.ballots.size).toBe(0);
        });

        it('does not count a session that was not finished', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            const start = await post(agent, `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', { type: 'signing', status: 'CANCELLED' });

            const response = await post(agent, `/demos/demo7/polls/${poll.id}/vote/result?sid=${start.body.sessionId}`);

            expect(response.body).toEqual({ status: 'CANCELLED' });
            expect(poll.ballots.size).toBe(0);
        });

        it('does not take the result of a voting card session as a vote', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            const card = await post(agent, `/demos/demo7/polls/${poll.id}/card`);
            results.set('token-1', signedVote('number-a'));

            const response = await post(agent, `/demos/demo7/polls/${poll.id}/vote/result?sid=${card.body.sessionId}`);

            expect(response.status).toBe(404);
            expect(poll.ballots.size).toBe(0);
        });

        it('does not take a vote for another poll', async () => {
            const poll = newPoll();
            const other = newPoll();
            const agent = request.agent(app);
            const start = await post(agent, `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a'));

            const response = await post(
                agent,
                `/demos/demo7/polls/${other.id}/vote/result?sid=${start.body.sessionId}`
            );

            expect(response.status).toBe(404);
            expect(other.ballots.size).toBe(0);
        });

        it('publishes the ballot box by voting number once the result is revealed', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            await vote(agent, poll, 1, 'zebra');
            await vote(agent, poll, 0, 'alfa');

            const hidden = await request(app).get(`/demos/demo7/polls/${poll.id}/ballots`);
            expect(hidden.status).toBe(409);
            expect(hidden.body).toEqual({ error: 'hidden' });

            pollStore.setRevealed(poll, true);
            const response = await request(app).get(`/demos/demo7/polls/${poll.id}/ballots`);

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                ballots: [
                    { code: 'alfa', option: 0 },
                    { code: 'zebra', option: 1 }
                ]
            });
        });
    });

    describe('reports of the IRMA server', () => {
        // The key in the callback URL that was given to the IRMA server for the last started session.
        const callbackPath = (start: jest.Mock): string => {
            const options = start.mock.calls[start.mock.calls.length - 1].at(-1) as { callbackUrl: string };
            expect(options.callbackUrl).toMatch(/^https:\/\/demo\.example\/hooks\/demo7\/[A-Za-z0-9_-]{43}$/);
            return options.callbackUrl.replace('https://demo.example', '');
        };

        const readDelaysMs = hookSettings.readDelaysMs;

        // Waits until the check passes: a report is processed after it was answered.
        const eventually = async (check: () => void) => {
            for (let attempt = 0; ; attempt += 1) {
                try {
                    return check();
                } catch (e) {
                    if (attempt === 200) {
                        throw e;
                    }
                    await new Promise(resolve => setTimeout(resolve, 5));
                }
            }
        };
        const settle = () => new Promise(resolve => setTimeout(resolve, 100));

        beforeEach(() => {
            config.publicUrl = 'https://demo.example';
            hookSettings.readDelaysMs = [0, 20, 20];
        });

        afterAll(() => {
            hookSettings.readDelaysMs = readDelaysMs;
        });

        it('counts a vote when the IRMA server reports it, without the browser of the voter', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a'));

            // The IRMA server sends neither cookies nor a CSRF token.
            const report = await request(app)
                .post(callbackPath(requestSignatureSession))
                .type('text')
                .send('a.signed.jwt');

            expect(report.status).toBe(204);
            await eventually(() => expect(poll.ballots.get('number-a')).toBe(1));
        });

        it('reads the result again when the IRMA server does not serve it yet', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            // The IRMA server sends its report just before the session is done on its side.
            results.set('token-1', { type: 'signing', status: 'CONNECTED' });
            requestSessionResult.mockImplementationOnce(token => {
                const stale = results.get(token);
                results.set(token, signedVote('number-a'));
                return Promise.resolve(stale);
            });

            const report = await request(app).post(callbackPath(requestSignatureSession));

            expect(report.status).toBe(204);
            await eventually(() => expect(poll.ballots.get('number-a')).toBe(1));
            expect(requestSessionResult).toHaveBeenCalledTimes(2);
        });

        it('stops asking when the IRMA server never serves a result', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', { type: 'signing', status: 'CONNECTED' });

            await request(app).post(callbackPath(requestSignatureSession));
            await settle();

            expect(requestSessionResult).toHaveBeenCalledTimes(3);
            expect(poll.ballots.size).toBe(0);
        });

        it('keeps asking when the IRMA server cannot be reached for a moment', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a'));
            requestSessionResult.mockImplementationOnce(() => Promise.reject(new Error('unreachable')));

            await request(app).post(callbackPath(requestSignatureSession));

            await eventually(() => expect(poll.ballots.get('number-a')).toBe(1));
        });

        it('gives the browser the same answer afterwards and counts the vote once', async () => {
            const poll = newPoll();
            const agent = request.agent(app);
            const start = await post(agent, `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a'));
            const hook = callbackPath(requestSignatureSession);

            const [report, response] = await Promise.all([
                request(app).post(hook),
                post(agent, `/demos/demo7/polls/${poll.id}/vote/result?sid=${start.body.sessionId}`)
            ]);
            const again = await request(app).post(hook);
            await settle();

            expect(report.status).toBe(204);
            expect(again.status).toBe(204);
            expect(response.body).toEqual({ status: 'DONE', outcome: 'counted', code: 'number-a', option: 1 });
            expect(requestSessionResult).toHaveBeenCalledTimes(1);
            expect(poll.ballots.size).toBe(1);
        });

        it('counts a voting card when the IRMA server reports it', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/card`);
            results.set('token-1', { type: 'issuing', status: 'DONE' });

            const report = await request(app).post(callbackPath(requestIssuanceSession));

            expect(report.status).toBe(204);
            await eventually(() => expect(poll.cards).toBe(1));
        });

        it('puts the public address on the voting card', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/card`);

            const [credentials] = requestIssuanceSession.mock.calls[0] as unknown as [
                { attributes: { [attribute: string]: string } }[]
            ];
            expect(credentials[0].attributes.voteURL).toBe(`https://demo.example/stemmen/${poll.id}`);
        });

        it('counts nothing for a session that was cancelled', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', { type: 'signing', status: 'CANCELLED' });

            const report = await request(app).post(callbackPath(requestSignatureSession));
            await settle();

            expect(report.status).toBe(204);
            // A cancelled session will not get a result: it is asked for once.
            expect(requestSessionResult).toHaveBeenCalledTimes(1);
            expect(poll.ballots.size).toBe(0);
        });

        it('does not know a key it did not hand out', async () => {
            const poll = newPoll();
            await post(request.agent(app), `/demos/demo7/polls/${poll.id}/vote`, { option: 1 });
            results.set('token-1', signedVote('number-a'));

            // Not the key, and not the token of the session either.
            expect((await request(app).post('/hooks/demo7/guess')).status).toBe(404);
            expect((await request(app).post('/hooks/demo7/token-1')).status).toBe(404);
            expect(poll.ballots.size).toBe(0);
            expect(requestSessionResult).not.toHaveBeenCalled();
        });
    });
});
