import { randomBytes } from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { Container } from 'typedi';
import { config } from '@config/index';
import Logger from '@loaders/logger';
import IrmaService from '@services/IrmaService';
import { bindResultToken, isResultTokenBound } from '@services/resultBinding';
import { IPoll, IPollSession, parsePollInput, pollStore, toBallots, toPublicPoll, VoteOutcome } from '@services/polls';

// Demo 7: live voting with an anonymous voting card.
//
// A presenter creates a poll and puts it on the screen. Everybody in the room
// 1. gets a voting card in their Yivi app. Its voting number is a random blind
//    attribute: the app and the IRMA server make it up together, and the server
//    (the issuer) signs the card without ever seeing the number;
// 2. signs their choice with that card, disclosing only the voting number.
//
// While the votes come in, only their number is public. The presenter reveals
// the result. From then on the ballot box, which links voting numbers to
// choices, is public as well, so every voter can check that their vote is in
// it. Nobody can tell whose voting number it is.
//
// The card only exists as a demo credential, so it is requested from the demo
// scheme on every environment.
//
// A vote counts as soon as it is signed. The browser reports the finished
// session, but a voter may never return to it from the Yivi app. So when the
// public address of this site is configured (PUBLIC_URL), the IRMA server is
// asked to report every finished session as well (see the hook below).
//
// Polls and sessions are kept in memory (see services/polls.ts), so this demo
// needs a single instance of the server.

export const VOTING_CARD = 'irma-demo.stemmen.stempas';
export const VOTING_NUMBER = `${VOTING_CARD}.votingnumber`;
export const ELECTION = `${VOTING_CARD}.election`;

/** Header in which the presenter sends the token that came with the poll they created. */
export const ADMIN_HEADER = 'x-poll-admin';

// The page of a poll in the frontend (see client/src/components/Demo7/paths.ts).
const VOTE_PAGE = '/stemmen';

const TEXTS = {
    nl: { poll: 'Stemming', vote: 'Mijn stem' },
    en: { poll: 'Poll', vote: 'My vote' }
};

/** The election a voting card is for. The id keeps two polls with the same question apart. */
export const electionName = (poll: IPoll): string => `${poll.question} (${poll.id})`;

/** The text a voter signs with their voting card. */
export const voteMessage = (poll: IPoll, option: number): string => {
    const texts = TEXTS[poll.language];
    return `${texts.poll}: ${poll.question}\n${texts.vote}: ${poll.options[option]}`;
};

const today = (): string =>
    new Intl.DateTimeFormat('nl-NL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Europe/Amsterdam'
    }).format(new Date());

// The whole audience may share one address (the Wi-Fi of the venue), so these
// routes have limits of their own that leave room for a full room of phones.
// Reading the state of a poll is cheap; every phone does it every few seconds
// and the screen of the presenter every second. The other requests each start
// or finish a Yivi session: four per voter, most of them in the same minute.
const limiter = (windowMs: number, limit: number) =>
    rateLimit({ windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false });
const reads = limiter(60 * 1000, 30000);
const writes = limiter(60 * 1000, 6000);
const creations = limiter(10 * 60 * 1000, 20);
// All reports of the IRMA server come from its own address.
const hooks = limiter(60 * 1000, 3000);

export const HOOK_PATH = '/hooks/demo7';

// The IRMA server reports a session at the moment it ends, which is just before
// it serves the result of that session itself. So after a report the result is
// read a moment later, and again when it is not there yet. (Changed by the tests.)
export const hookSettings = { readDelaysMs: [300, 1000, 3000, 8000] };

// A session with one of these statuses will not change any more.
const FINISHED = ['DONE', 'CANCELLED', 'TIMEOUT'];

// A callback URL for a new session: the key in it is known to the IRMA server only.
const newCallback = (): { callbackKey?: string; callbackUrl?: string } => {
    if (!config.publicUrl) {
        return {};
    }
    const callbackKey = randomBytes(32).toString('base64url');
    return { callbackKey, callbackUrl: `${config.publicUrl}${HOOK_PATH}/${callbackKey}` };
};

const findPoll = (req: Request, res: Response): IPoll | undefined => {
    const poll = pollStore.get(req.params.id);
    if (!poll) {
        res.status(404).json({ error: 'notFound' });
    }
    return poll;
};

// The Yivi session a result request is about. Only the browser that started the
// session may finish it: it holds the cookie the token is bound to.
const findSession = (req: Request, res: Response, poll: IPoll, kind: IPollSession['kind']) => {
    const token = req.query.sid;
    if (typeof token !== 'string' || token === '' || !isResultTokenBound(req, token)) {
        Logger.error('Rejected demo 7 result request: supplied sid is not bound to this browser');
        res.status(403).send('Forbidden');
        return undefined;
    }
    const session = pollStore.getSession(token);
    if (!session || session.kind !== kind || session.pollId !== poll.id) {
        res.status(404).json({ error: 'notFound' });
        return undefined;
    }
    return { token, session };
};

interface ISessionOutcome {
    /** Status of the Yivi session. Anything but DONE means there is no result (yet). */
    status: string;
    outcome?: VoteOutcome | 'invalid';
    code?: string;
    option?: number;
}

// Processes the result of a session once. A second request for the same session
// (also one that arrives while the first is still busy) gets the same answer,
// so a vote is never counted or refused twice, whoever reports the session
// first: the browser or the IRMA server. The browser keeps the cookie that
// binds the token until it expires: when the answer gets lost on a bad
// connection, it can ask again.
const processOnce = (session: IPollSession, work: () => Promise<ISessionOutcome>): Promise<ISessionOutcome> => {
    if (!session.outcome) {
        const forget = () => {
            session.outcome = undefined;
        };
        session.outcome = work().then(
            outcome => {
                // An unfinished session can be asked for again.
                if (outcome.status !== 'DONE') {
                    forget();
                }
                return outcome;
            },
            error => {
                forget();
                throw error;
            }
        );
    }
    return session.outcome as Promise<ISessionOutcome>;
};

const findAttribute = (disclosed: unknown, id: string): string | undefined => {
    if (!Array.isArray(disclosed)) {
        return undefined;
    }
    for (const attribute of disclosed.flat()) {
        if (attribute?.id === id && typeof attribute.rawvalue === 'string' && attribute.rawvalue !== '') {
            return attribute.rawvalue;
        }
    }
    return undefined;
};

// Reads the result of a session from the IRMA server and, when the session is
// done, counts the voting card or the vote. The session stays on the IRMA
// server: the browser of the voter may still be following it there.
const finishSession = (poll: IPoll, token: string, session: IPollSession): Promise<ISessionOutcome> =>
    processOnce(session, async (): Promise<ISessionOutcome> => {
        const result = await Container.get(IrmaService).requestSessionResult(token, true);
        if (result?.status !== 'DONE') {
            return { status: String(result?.status) };
        }
        if (session.kind === 'card') {
            pollStore.countCard(poll);
            return { status: 'DONE' };
        }
        // The IRMA server only reports a valid proof when the signature was made
        // with a voting card of this election (see the request of the vote).
        const votingNumber = findAttribute(result.disclosed, VOTING_NUMBER);
        if (result.proofStatus !== 'VALID' || !votingNumber || session.option === undefined) {
            Logger.error(`Rejected demo 7 vote for poll ${poll.id}: proof status ${result.proofStatus}`);
            return { status: 'DONE', outcome: 'invalid' };
        }
        const outcome = pollStore.castVote(poll, votingNumber, session.option);
        // The option that counts for this voting number: for a card that was used
        // before, that is the earlier vote.
        return { status: 'DONE', outcome, code: votingNumber, option: poll.ballots.get(votingNumber) };
    });

// Reads the result of a session that the IRMA server reported as ended, until
// the IRMA server serves a final result.
const finishReportedSession = async (poll: IPoll, token: string, session: IPollSession): Promise<void> => {
    for (const delay of hookSettings.readDelaysMs) {
        await new Promise(resolve => setTimeout(resolve, delay));
        try {
            const { status } = await finishSession(poll, token, session);
            if (FINISHED.includes(status)) {
                return;
            }
        } catch (e) {
            Logger.error('🔥 error: %o', e);
        }
    }
    Logger.error(`No result for a reported demo 7 session of poll ${poll.id}`);
};

export default (router: Router) => {
    // The IRMA server reports here that a session has ended. The report itself
    // is not used: it only makes this server read the result, from the IRMA
    // server, of the session that belongs to the key in the URL. The IRMA
    // server gets its answer at once: it sends the report while the Yivi app
    // is waiting for it.
    router.post(`${HOOK_PATH}/:key`, hooks, (req: Request, res: Response) => {
        const found = pollStore.getSessionByCallbackKey(req.params.key);
        const poll = found && pollStore.get(found.session.pollId);
        if (!found || !poll) {
            return res.status(404).end();
        }
        void finishReportedSession(poll, found.token, found.session);
        return res.status(204).end();
    });

    router.use('/demos/demo7', (req: Request, res: Response, next: NextFunction) =>
        req.method === 'GET' ? reads(req, res, next) : writes(req, res, next)
    );

    // The token the frontend must send in the x-csrf-token header with every
    // POST. It belongs to the CSRF cookie of this browser.
    router.get('/demos/demo7/csrf-token', (req: Request, res: Response) => {
        res.set('Cache-Control', 'no-store');
        return res.status(200).json({ csrfToken: res.locals._csrf });
    });

    router.post('/demos/demo7/polls', creations, (req: Request, res: Response) => {
        const input = parsePollInput(req.body);
        if (!input) {
            return res.status(400).json({ error: 'invalid' });
        }
        const poll = pollStore.create(input);
        if (!poll) {
            Logger.error('Rejected demo 7 poll: there is no room for another poll');
            return res.status(503).json({ error: 'full' });
        }
        Logger.info(`Created demo 7 poll ${poll.id}`);
        return res.status(201).json({ poll: toPublicPoll(poll), adminToken: poll.adminToken });
    });

    router.get('/demos/demo7/polls/:id', (req: Request, res: Response) => {
        const poll = findPoll(req, res);
        if (!poll) {
            return;
        }
        res.set('Cache-Control', 'no-store');
        return res.status(200).json({
            poll: toPublicPoll(poll),
            admin: pollStore.isAdmin(poll, req.get(ADMIN_HEADER))
        });
    });

    router.get('/demos/demo7/polls/:id/ballots', (req: Request, res: Response) => {
        const poll = findPoll(req, res);
        if (!poll) {
            return;
        }
        res.set('Cache-Control', 'no-store');
        // The ballot box holds the result.
        if (!poll.revealed) {
            return res.status(409).json({ error: 'hidden' });
        }
        return res.status(200).json({ ballots: toBallots(poll) });
    });

    router.post('/demos/demo7/polls/:id/status', (req: Request, res: Response) => {
        const poll = findPoll(req, res);
        if (!poll) {
            return;
        }
        if (!pollStore.isAdmin(poll, req.get(ADMIN_HEADER))) {
            return res.status(403).json({ error: 'forbidden' });
        }
        const status: unknown = req.body?.status;
        if (status !== 'open' && status !== 'closed') {
            return res.status(400).json({ error: 'invalid' });
        }
        pollStore.setStatus(poll, status);
        Logger.info(`Demo 7 poll ${poll.id} is now ${status}`);
        return res.status(200).json({ poll: toPublicPoll(poll), admin: true });
    });

    // Reveals the result (the votes per option and the ballot box) or hides it again.
    router.post('/demos/demo7/polls/:id/reveal', (req: Request, res: Response) => {
        const poll = findPoll(req, res);
        if (!poll) {
            return;
        }
        if (!pollStore.isAdmin(poll, req.get(ADMIN_HEADER))) {
            return res.status(403).json({ error: 'forbidden' });
        }
        const revealed: unknown = req.body?.revealed;
        if (typeof revealed !== 'boolean') {
            return res.status(400).json({ error: 'invalid' });
        }
        pollStore.setRevealed(poll, revealed);
        Logger.info(`The result of demo 7 poll ${poll.id} is now ${revealed ? 'revealed' : 'hidden'}`);
        return res.status(200).json({ poll: toPublicPoll(poll), admin: true });
    });

    // Step 1: the voting card. The request leaves out the voting number: it is a
    // random blind attribute and may not be set by the issuer.
    router.post('/demos/demo7/polls/:id/card', async (req: Request, res: Response, next: NextFunction) => {
        const poll = findPoll(req, res);
        if (!poll) {
            return;
        }
        if (poll.status !== 'open') {
            return res.status(409).json({ error: 'closed' });
        }
        try {
            const date = today();
            const site = config.publicUrl ?? `${req.protocol}://${req.get('host')}`;
            const { callbackKey, callbackUrl } = newCallback();
            const { token, sessionPtr } = await Container.get(IrmaService).requestIssuanceSession(
                [
                    {
                        credential: VOTING_CARD,
                        attributes: {
                            election: electionName(poll),
                            voteURL: `${site}${VOTE_PAGE}/${poll.id}`,
                            start: date,
                            end: date
                        }
                    }
                ],
                { callbackUrl }
            );
            if (!pollStore.addSession(token, { pollId: poll.id, kind: 'card', callbackKey })) {
                return res.status(503).json({ error: 'full' });
            }
            bindResultToken(res, token);
            return res.status(200).json({ sessionPtr, sessionId: encodeURIComponent(token) });
        } catch (e) {
            Logger.error('🔥 error: %o', e);
            return next(e);
        }
    });

    router.post('/demos/demo7/polls/:id/card/result', async (req: Request, res: Response, next: NextFunction) => {
        const poll = findPoll(req, res);
        const found = poll && findSession(req, res, poll, 'card');
        if (!poll || !found) {
            return;
        }
        const { token, session } = found;
        try {
            return res.status(200).json(await finishSession(poll, token, session));
        } catch (e) {
            Logger.error('🔥 error: %o', e);
            return next(e);
        }
    });

    // Step 2: the vote. The voter signs their choice with the voting card of this
    // poll and discloses the voting number, nothing else.
    router.post('/demos/demo7/polls/:id/vote', async (req: Request, res: Response, next: NextFunction) => {
        const poll = findPoll(req, res);
        if (!poll) {
            return;
        }
        const option: unknown = req.body?.option;
        if (typeof option !== 'number' || !Number.isInteger(option) || option < 0 || option >= poll.options.length) {
            return res.status(400).json({ error: 'invalid' });
        }
        if (poll.status !== 'open') {
            return res.status(409).json({ error: 'closed' });
        }
        try {
            const { callbackKey, callbackUrl } = newCallback();
            const { token, sessionPtr } = await Container.get(IrmaService).requestSignatureSession(
                [[[{ type: VOTING_NUMBER }, { type: ELECTION, value: electionName(poll) }]]],
                voteMessage(poll, option),
                { callbackUrl }
            );
            if (!pollStore.addSession(token, { pollId: poll.id, kind: 'vote', option, callbackKey })) {
                return res.status(503).json({ error: 'full' });
            }
            bindResultToken(res, token);
            return res.status(200).json({ sessionPtr, sessionId: encodeURIComponent(token) });
        } catch (e) {
            Logger.error('🔥 error: %o', e);
            return next(e);
        }
    });

    router.post('/demos/demo7/polls/:id/vote/result', async (req: Request, res: Response, next: NextFunction) => {
        const poll = findPoll(req, res);
        const found = poll && findSession(req, res, poll, 'vote');
        if (!poll || !found) {
            return;
        }
        const { token, session } = found;
        try {
            return res.status(200).json(await finishSession(poll, token, session));
        } catch (e) {
            Logger.error('🔥 error: %o', e);
            return next(e);
        }
    });
};
