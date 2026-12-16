import { LIMITS, parsePollInput, POLL_ID_FORMAT, PollStore, toBallots, toPublicPoll } from '@services/polls';

const input = { question: 'Koffie of thee?', options: ['Koffie', 'Thee'], language: 'nl' as const };

describe('parsePollInput', () => {
    it('accepts a question with two to six options and trims the texts', () => {
        expect(
            parsePollInput({ question: '  Koffie  of thee? ', options: [' Koffie', 'Thee '], language: 'en' })
        ).toEqual({ question: 'Koffie of thee?', options: ['Koffie', 'Thee'], language: 'en' });
        expect(parsePollInput({ ...input, options: ['1', '2', '3', '4', '5', '6'] })?.options).toHaveLength(6);
    });

    it('falls back to Dutch for an unknown language', () => {
        expect(parsePollInput({ ...input, language: 'de' })?.language).toBe('nl');
        expect(parsePollInput({ question: input.question, options: input.options })?.language).toBe('nl');
    });

    it.each([
        ['no body', undefined],
        ['a question that is not text', { ...input, question: 12 }],
        ['an empty question', { ...input, question: '   ' }],
        ['a question that is too long', { ...input, question: 'x'.repeat(LIMITS.QUESTION_LENGTH + 1) }],
        ['options that are not a list', { ...input, options: 'Koffie' }],
        ['a single option', { ...input, options: ['Koffie'] }],
        ['too many options', { ...input, options: ['1', '2', '3', '4', '5', '6', '7'] }],
        ['an empty option', { ...input, options: ['Koffie', ' '] }],
        ['an option that is too long', { ...input, options: ['Koffie', 'x'.repeat(LIMITS.OPTION_LENGTH + 1)] }],
        ['the same option twice', { ...input, options: ['Koffie', ' Koffie '] }],
        // A line break would add a line to the message the voter signs.
        ['a line break in the question', { ...input, question: 'Koffie?\nMijn stem: Thee' }],
        ['a line break in an option', { ...input, options: ['Koffie', 'Thee\nMijn stem: Koffie'] }]
    ])('rejects %s', (_name, body) => {
        expect(parsePollInput(body)).toBeUndefined();
    });
});

describe('PollStore', () => {
    it('creates an open poll with a readable id and a token for its creator', () => {
        const store = new PollStore();
        const poll = store.create(input)!;

        expect(poll.id).toMatch(POLL_ID_FORMAT);
        expect(poll.status).toBe('open');
        expect(poll.adminToken.length).toBeGreaterThanOrEqual(43);
        expect(store.isAdmin(poll, poll.adminToken)).toBe(true);
        expect(store.isAdmin(poll, `${poll.adminToken}x`)).toBe(false);
        expect(store.isAdmin(poll, undefined)).toBe(false);
        expect(toPublicPoll(poll)).toEqual({
            id: poll.id,
            question: 'Koffie of thee?',
            options: [{ label: 'Koffie' }, { label: 'Thee' }],
            language: 'nl',
            status: 'open',
            revealed: false,
            cards: 0,
            votes: 0
        });
        // The token of the creator is not part of what everybody gets to see.
        expect(JSON.stringify(toPublicPoll(poll))).not.toContain(poll.adminToken);
    });

    it('finds a poll by its id in any letter case', () => {
        const store = new PollStore();
        const poll = store.create(input)!;

        expect(store.get(poll.id.toLowerCase())).toBe(poll);
        expect(store.get('NOPOLL')).toBeUndefined();
        expect(store.get(undefined)).toBeUndefined();
        expect(store.get(['constructor'])).toBeUndefined();
    });

    it('counts one vote per voting number: the first one', () => {
        const store = new PollStore();
        const poll = store.create(input)!;

        expect(store.castVote(poll, 'number-a', 1)).toBe('counted');
        expect(store.castVote(poll, 'number-b', 1)).toBe('counted');
        expect(store.castVote(poll, 'number-a', 0)).toBe('alreadyVoted');

        store.setRevealed(poll, true);
        expect(toPublicPoll(poll).options).toEqual([
            { label: 'Koffie', votes: 0 },
            { label: 'Thee', votes: 2 }
        ]);
        expect(toPublicPoll(poll).votes).toBe(2);
    });

    it('tells how many votes there are, but not for which option, until the result is revealed', () => {
        const store = new PollStore();
        const poll = store.create(input)!;
        store.castVote(poll, 'number-a', 1);
        store.castVote(poll, 'number-b', 0);
        store.castVote(poll, 'number-c', 1);

        expect(toPublicPoll(poll)).toMatchObject({
            revealed: false,
            votes: 3,
            options: [{ label: 'Koffie' }, { label: 'Thee' }]
        });
        expect(JSON.stringify(toPublicPoll(poll))).not.toContain('"votes":2');

        store.setRevealed(poll, true);
        expect(toPublicPoll(poll)).toMatchObject({
            revealed: true,
            votes: 3,
            options: [
                { label: 'Koffie', votes: 1 },
                { label: 'Thee', votes: 2 }
            ]
        });

        // The presenter can hide the result again.
        store.setRevealed(poll, false);
        expect(toPublicPoll(poll).options).toEqual([{ label: 'Koffie' }, { label: 'Thee' }]);
    });

    it('does not count votes for a closed poll', () => {
        const store = new PollStore();
        const poll = store.create(input)!;
        store.castVote(poll, 'number-a', 0);
        store.setStatus(poll, 'closed');

        expect(store.castVote(poll, 'number-b', 1)).toBe('closed');
        // A card that voted before the poll closed is still told so.
        expect(store.castVote(poll, 'number-a', 1)).toBe('alreadyVoted');
        expect(toPublicPoll(poll).votes).toBe(1);

        store.setStatus(poll, 'open');
        expect(store.castVote(poll, 'number-b', 1)).toBe('counted');
    });

    it('lists the ballot box by voting number, not in the order the votes came in', () => {
        const store = new PollStore();
        const poll = store.create(input)!;
        store.castVote(poll, 'zebra', 0);
        store.castVote(poll, 'Alfa', 1);
        store.castVote(poll, 'mango', 1);

        expect(toBallots(poll)).toEqual([
            { code: 'Alfa', option: 1 },
            { code: 'mango', option: 1 },
            { code: 'zebra', option: 0 }
        ]);
    });

    it('forgets a poll that nobody touched for a week', () => {
        const store = new PollStore();
        const poll = store.create(input, 0)!;
        store.countCard(poll, 1000);

        expect(store.get(poll.id, 1000 + LIMITS.POLL_TTL_MS - 1)).toBe(poll);
        expect(store.get(poll.id, 1000 + LIMITS.POLL_TTL_MS)).toBeUndefined();
    });

    it('makes room for a new poll by dropping an unused one, never one that is in use', () => {
        const store = new PollStore();
        const used = store.create(input, 0)!;
        store.countCard(used, 0);
        const unused = store.create(input, 1)!;
        for (let i = 2; i < LIMITS.MAX_POLLS; i++) {
            store.create(input, i);
        }

        const next = store.create(input, LIMITS.MAX_POLLS)!;
        expect(next).toBeDefined();
        expect(store.get(unused.id, LIMITS.MAX_POLLS)).toBeUndefined();
        expect(store.get(used.id, LIMITS.MAX_POLLS)).toBe(used);
    });

    it('refuses a new poll when every poll is in use', () => {
        const store = new PollStore();
        for (let i = 0; i < LIMITS.MAX_POLLS; i++) {
            store.countCard(store.create(input, i)!, i);
        }

        expect(store.create(input, LIMITS.MAX_POLLS)).toBeUndefined();
    });

    it('remembers a started Yivi session until it expires', () => {
        const store = new PollStore();
        const poll = store.create(input)!;

        expect(store.addSession('token', { pollId: poll.id, kind: 'vote', option: 1 }, 0)).toBe(true);
        expect(store.getSession('token', LIMITS.SESSION_TTL_MS - 1)).toMatchObject({ pollId: poll.id, option: 1 });
        expect(store.getSession('token', LIMITS.SESSION_TTL_MS)).toBeUndefined();
        expect(store.getSession('other')).toBeUndefined();
    });
});
