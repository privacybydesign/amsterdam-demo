import { randomBytes, randomInt, timingSafeEqual } from 'crypto';

/**
 * The polls of demo 7 (live voting with an anonymous voting card).
 *
 * Everything is kept in the memory of this process: a poll is gone after a
 * restart and is only known to the instance that created it. The demo
 * therefore needs to run as a single instance.
 */

export type PollLanguage = 'nl' | 'en';
export type PollStatus = 'open' | 'closed';

export interface IPoll {
    id: string;
    /** Whoever holds this token may open and close the poll and reveal its result. */
    adminToken: string;
    question: string;
    options: string[];
    /** Language of the texts the server writes: the voting card and the signed vote. */
    language: PollLanguage;
    status: PollStatus;
    /**
     * Whether the presenter has revealed the result. Until then only the number
     * of votes is public: not the votes per option, and not the ballot box.
     */
    revealed: boolean;
    /** Number of voting cards handed out. */
    cards: number;
    /** The ballot box: anonymous voting number -> index of the chosen option. */
    ballots: Map<string, number>;
    lastActivity: number;
}

export interface IPublicPoll {
    id: string;
    question: string;
    /** The votes of an option are left out until the result is revealed. */
    options: { label: string; votes?: number }[];
    language: PollLanguage;
    status: PollStatus;
    revealed: boolean;
    cards: number;
    votes: number;
}

export interface IBallot {
    code: string;
    option: number;
}

export type VoteOutcome = 'counted' | 'alreadyVoted' | 'closed';

export const LIMITS = {
    QUESTION_LENGTH: 120,
    OPTION_LENGTH: 60,
    MIN_OPTIONS: 2,
    MAX_OPTIONS: 6,
    MAX_POLLS: 500,
    MAX_BALLOTS: 5000,
    MAX_SESSIONS: 20000,
    // A poll nobody touches for a week is forgotten.
    POLL_TTL_MS: 7 * 24 * 60 * 60 * 1000,
    // The maximum lifetime of an IRMA session, with some room to fetch its result.
    SESSION_TTL_MS: 20 * 60 * 1000
};

// No 0/O and 1/I: the code may be read from a screen and typed over.
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ID_LENGTH = 6;
export const POLL_ID_FORMAT = new RegExp(`^[${ID_ALPHABET}]{${ID_LENGTH}}$`);

// Control characters (line breaks in particular) would let a text add or alter
// lines of the message a voter signs.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;

const cleanText = (value: unknown, maxLength: number): string | undefined => {
    if (typeof value !== 'string') {
        return undefined;
    }
    const text = value.trim().replace(/ {2,}/g, ' ');
    if (text.length === 0 || text.length > maxLength || CONTROL_CHARACTERS.test(text)) {
        return undefined;
    }
    return text;
};

export interface IPollInput {
    question: string;
    options: string[];
    language: PollLanguage;
}

/** The poll described by a request body, or undefined when it is not a valid one. */
export const parsePollInput = (body: unknown): IPollInput | undefined => {
    if (typeof body !== 'object' || body === null) {
        return undefined;
    }
    const { question, options, language } = body as { [key: string]: unknown };

    const cleanQuestion = cleanText(question, LIMITS.QUESTION_LENGTH);
    if (!cleanQuestion || !Array.isArray(options)) {
        return undefined;
    }
    if (options.length < LIMITS.MIN_OPTIONS || options.length > LIMITS.MAX_OPTIONS) {
        return undefined;
    }

    const cleanOptions: string[] = [];
    for (const option of options) {
        const cleanOption = cleanText(option, LIMITS.OPTION_LENGTH);
        // Two options with the same text cannot be told apart in the signed vote.
        if (!cleanOption || cleanOptions.includes(cleanOption)) {
            return undefined;
        }
        cleanOptions.push(cleanOption);
    }

    return { question: cleanQuestion, options: cleanOptions, language: language === 'en' ? 'en' : 'nl' };
};

const newId = (): string =>
    Array.from({ length: ID_LENGTH }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join('');

/** A Yivi session that was started for a poll and whose result has not been processed yet. */
export interface IPollSession {
    pollId: string;
    kind: 'card' | 'vote';
    /** The option a vote session signs. */
    option?: number;
    /** Secret part of the URL on which the IRMA server reports that the session ended. */
    callbackKey?: string;
    /** Set once the result has been processed, so that asking again gives the same answer. */
    outcome?: unknown;
    expires: number;
}

export class PollStore {
    private polls = new Map<string, IPoll>();
    private sessions = new Map<string, IPollSession>();
    /** Callback key -> token of the session. */
    private callbackKeys = new Map<string, string>();

    private purge(now: number) {
        for (const [id, poll] of this.polls) {
            if (poll.lastActivity + LIMITS.POLL_TTL_MS <= now) {
                this.polls.delete(id);
            }
        }
        for (const [token, session] of this.sessions) {
            if (session.expires <= now) {
                this.deleteSession(token, session);
            }
        }
    }

    private deleteSession(token: string, session: IPollSession) {
        this.sessions.delete(token);
        if (session.callbackKey) {
            this.callbackKeys.delete(session.callbackKey);
        }
    }

    // When the store is full, an unused poll makes room: one for which no voting
    // card was handed out, the one that was touched longest ago first. Polls
    // that are in use are never dropped for a new one.
    private makeRoom(): boolean {
        if (this.polls.size < LIMITS.MAX_POLLS) {
            return true;
        }
        let stalest: IPoll | undefined;
        for (const poll of this.polls.values()) {
            if (poll.cards === 0 && poll.ballots.size === 0 && (!stalest || poll.lastActivity < stalest.lastActivity)) {
                stalest = poll;
            }
        }
        if (!stalest) {
            return false;
        }
        this.polls.delete(stalest.id);
        return true;
    }

    /** Creates a poll, or returns undefined when there is no room for another one. */
    create(input: IPollInput, now = Date.now()): IPoll | undefined {
        this.purge(now);
        if (!this.makeRoom()) {
            return undefined;
        }

        let id = newId();
        while (this.polls.has(id)) {
            id = newId();
        }

        const poll: IPoll = {
            id,
            adminToken: randomBytes(32).toString('base64url'),
            question: input.question,
            options: [...input.options],
            language: input.language,
            status: 'open',
            revealed: false,
            cards: 0,
            ballots: new Map(),
            lastActivity: now
        };
        this.polls.set(id, poll);
        return poll;
    }

    get(id: unknown, now = Date.now()): IPoll | undefined {
        if (typeof id !== 'string') {
            return undefined;
        }
        const poll = this.polls.get(id.toUpperCase());
        if (!poll) {
            return undefined;
        }
        if (poll.lastActivity + LIMITS.POLL_TTL_MS <= now) {
            this.polls.delete(poll.id);
            return undefined;
        }
        return poll;
    }

    isAdmin(poll: IPoll, token: unknown): boolean {
        if (typeof token !== 'string') {
            return false;
        }
        const actual = Buffer.from(token);
        const expected = Buffer.from(poll.adminToken);
        return actual.length === expected.length && timingSafeEqual(actual, expected);
    }

    setStatus(poll: IPoll, status: PollStatus, now = Date.now()) {
        poll.status = status;
        poll.lastActivity = now;
    }

    setRevealed(poll: IPoll, revealed: boolean, now = Date.now()) {
        poll.revealed = revealed;
        poll.lastActivity = now;
    }

    countCard(poll: IPoll, now = Date.now()) {
        poll.cards += 1;
        poll.lastActivity = now;
    }

    /** Puts a vote in the ballot box. A voting number votes once; its first vote counts. */
    castVote(poll: IPoll, votingNumber: string, option: number, now = Date.now()): VoteOutcome {
        if (poll.ballots.has(votingNumber)) {
            return 'alreadyVoted';
        }
        if (poll.status !== 'open' || poll.ballots.size >= LIMITS.MAX_BALLOTS) {
            return 'closed';
        }
        poll.ballots.set(votingNumber, option);
        poll.lastActivity = now;
        return 'counted';
    }

    /** Remembers a started Yivi session. Returns false when too many are waiting for their result. */
    addSession(token: string, session: Omit<IPollSession, 'expires'>, now = Date.now()): boolean {
        if (this.sessions.size >= LIMITS.MAX_SESSIONS) {
            this.purge(now);
            if (this.sessions.size >= LIMITS.MAX_SESSIONS) {
                return false;
            }
        }
        this.sessions.set(token, { ...session, expires: now + LIMITS.SESSION_TTL_MS });
        if (session.callbackKey) {
            this.callbackKeys.set(session.callbackKey, token);
        }
        return true;
    }

    getSession(token: string, now = Date.now()): IPollSession | undefined {
        const session = this.sessions.get(token);
        if (session && session.expires <= now) {
            this.deleteSession(token, session);
            return undefined;
        }
        return session;
    }

    /** The session the IRMA server reports on, by the key in its callback URL. */
    getSessionByCallbackKey(key: unknown, now = Date.now()): { token: string; session: IPollSession } | undefined {
        const token = typeof key === 'string' ? this.callbackKeys.get(key) : undefined;
        const session = token === undefined ? undefined : this.getSession(token, now);
        return token !== undefined && session ? { token, session } : undefined;
    }

    clear() {
        this.polls.clear();
        this.sessions.clear();
        this.callbackKeys.clear();
    }
}

// What everybody may know about a poll. The number of votes is always in it;
// the votes per option only once the result is revealed.
export const toPublicPoll = (poll: IPoll): IPublicPoll => {
    const votes = poll.options.map(() => 0);
    for (const option of poll.ballots.values()) {
        votes[option] += 1;
    }
    return {
        id: poll.id,
        question: poll.question,
        options: poll.options.map((label, index) => (poll.revealed ? { label, votes: votes[index] } : { label })),
        language: poll.language,
        status: poll.status,
        revealed: poll.revealed,
        cards: poll.cards,
        votes: poll.ballots.size
    };
};

// The ballot box is published, once the result is revealed, so that every voter
// can check that their vote is in it. Sorted by voting number: the order in which the votes came in would
// tell an onlooker which vote belongs to the person who just voted.
export const toBallots = (poll: IPoll): IBallot[] =>
    Array.from(poll.ballots, ([code, option]) => ({ code, option })).sort((a, b) =>
        a.code < b.code ? -1 : a.code > b.code ? 1 : 0
    );

export const pollStore = new PollStore();
