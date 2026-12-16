import { test, expect, BrowserContext, Page, devices } from '@playwright/test';

// Demo 7 (live voting) in a real browser, with a presenter and two voters who
// each have a browser of their own. The backend and the IRMA server are mocked:
// a session "completes" after a few status polls, as if the user accepted the
// voting card or signed the vote in the Yivi app. Like the real backend, the
// mocked one keeps the result to itself until the presenter reveals it.

const DEMO_PATH = '/stemmen';
const POLL_ID = 'ABC234';
const IRMA_SERVER = 'http://localhost:4000/irma/session';

interface IBackend {
    poll: null | {
        question: string;
        options: string[];
        status: 'open' | 'closed';
        revealed: boolean;
        cards: number;
    };
    /** Voting number → option. */
    ballots: Map<string, number>;
    /** Session id → what it is for. */
    sessions: Map<string, { kind: 'card' | 'vote'; option?: number; polls: number; code: string; done?: object }>;
}

const newBackend = (): IBackend => ({ poll: null, ballots: new Map(), sessions: new Map() });

// Lets a browser talk to the mocked backend. `votingNumber` is the number on the
// voting card of the user of this browser.
const connect = async (context: BrowserContext, backend: IBackend, votingNumber = '') => {
    const publicPoll = () => {
        const poll = backend.poll;
        if (!poll) {
            return null;
        }
        const chosen = [...backend.ballots.values()];
        return {
            id: POLL_ID,
            question: poll.question,
            options: poll.options.map((label, index) =>
                poll.revealed ? { label, votes: chosen.filter(option => option === index).length } : { label }
            ),
            language: 'nl',
            status: poll.status,
            revealed: poll.revealed,
            cards: poll.cards,
            votes: backend.ballots.size
        };
    };

    await context.route('**/config', route => route.fulfill({ json: { environment: 'production' } }));

    await context.route('**/demos/demo7/**', route => {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.pathname.replace('/demos/demo7', '');
        const post = request.method() === 'POST';
        const body = post ? JSON.parse(request.postData() || '{}') : {};
        const admin = request.headers()['x-poll-admin'] === 'admin-token';

        if (path === '/csrf-token') {
            return route.fulfill({ json: { csrfToken: 'csrf-token' } });
        }
        if (post && request.headers()['x-csrf-token'] !== 'csrf-token') {
            return route.fulfill({ status: 403, body: 'Forbidden' });
        }
        if (post && path === '/polls') {
            backend.poll = {
                question: body.question,
                options: body.options,
                status: 'open',
                revealed: false,
                cards: 0
            };
            return route.fulfill({ status: 201, json: { poll: publicPoll(), adminToken: 'admin-token' } });
        }
        if (!backend.poll || !path.startsWith(`/polls/${POLL_ID}`)) {
            return route.fulfill({ status: 404, json: { error: 'notFound' } });
        }

        const poll = backend.poll;
        const action = path.slice(`/polls/${POLL_ID}`.length);

        if (!post && action === '') {
            return route.fulfill({ json: { poll: publicPoll(), admin } });
        }
        if (!post && action === '/ballots') {
            if (!poll.revealed) {
                return route.fulfill({ status: 409, json: { error: 'hidden' } });
            }
            const ballots = [...backend.ballots].map(([code, option]) => ({ code, option }));
            return route.fulfill({ json: { ballots: ballots.sort((a, b) => a.code.localeCompare(b.code)) } });
        }
        if (post && action === '/status') {
            if (!admin) {
                return route.fulfill({ status: 403, json: { error: 'forbidden' } });
            }
            poll.status = body.status;
            return route.fulfill({ json: { poll: publicPoll(), admin: true } });
        }
        if (post && action === '/reveal') {
            if (!admin) {
                return route.fulfill({ status: 403, json: { error: 'forbidden' } });
            }
            poll.revealed = body.revealed;
            return route.fulfill({ json: { poll: publicPoll(), admin: true } });
        }
        if (post && (action === '/card' || action === '/vote')) {
            if (poll.status !== 'open') {
                return route.fulfill({ status: 409, json: { error: 'closed' } });
            }
            const kind = action === '/card' ? 'card' : 'vote';
            const sessionId = `${kind}-${backend.sessions.size + 1}`;
            backend.sessions.set(sessionId, { kind, option: body.option, polls: 0, code: votingNumber });
            return route.fulfill({
                json: {
                    sessionPtr: { u: `${IRMA_SERVER}/${sessionId}`, irmaqr: kind === 'card' ? 'issuing' : 'signing' },
                    sessionId
                }
            });
        }
        if (post && (action === '/card/result' || action === '/vote/result')) {
            const session = backend.sessions.get(url.searchParams.get('sid') ?? '');
            if (!session) {
                return route.fulfill({ status: 404, json: { error: 'notFound' } });
            }
            // A session is counted once, however often its result is asked.
            if (!session.done) {
                if (session.kind === 'card') {
                    poll.cards += 1;
                    session.done = { status: 'DONE' };
                } else if (poll.status !== 'open') {
                    session.done = { status: 'DONE', outcome: 'closed' };
                } else {
                    const earlier = backend.ballots.get(session.code);
                    if (earlier === undefined) {
                        backend.ballots.set(session.code, session.option ?? 0);
                    }
                    session.done = {
                        status: 'DONE',
                        outcome: earlier === undefined ? 'counted' : 'alreadyVoted',
                        code: session.code,
                        option: earlier ?? session.option
                    };
                }
            }
            return route.fulfill({ json: session.done });
        }
        return route.fulfill({ status: 404, json: { error: 'notFound' } });
    });

    // No server-sent events, so yivi-client polls the status: the QR code is
    // shown during the first polls, then the session is done.
    await context.route(`${IRMA_SERVER}/**`, route => {
        const [sessionId, endpoint] = route
            .request()
            .url()
            .slice(IRMA_SERVER.length + 1)
            .split('/');
        const session = backend.sessions.get(sessionId);
        if (!session || endpoint !== 'status') {
            return route.fulfill({ status: 404, body: '' });
        }
        session.polls += 1;
        return route.fulfill({ json: session.polls > 2 ? 'DONE' : 'INITIALIZED' });
    });
};

// The design system draws its own radio button and hides the input, so a choice
// is made the way a user makes it: by its label.
const choose = async (page: Page, answer: string) => {
    await page
        .locator('label')
        .filter({ hasText: new RegExp(`^${answer}$`) })
        .click();
    await expect(page.getByRole('radio', { name: answer })).toBeChecked();
};

test('demo 7 is linked from the homepage and uses the Amsterdam Design System', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/config', route => route.fulfill({ json: { environment: 'production' } }));

    await page.goto('/');
    await page.getByRole('link', { name: /Demo 7: Live stemmen/ }).click();

    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}$`));
    const title = page.getByRole('heading', { level: 1, name: 'Live stemmen met een anonieme stempas' });
    await expect(title).toBeVisible();
    await expect(title).toHaveCSS('font-family', /Amsterdam Sans/);
    await expect(page.locator('header.ams-page-header')).toBeVisible();

    expect(errors, errors.join('\n')).toHaveLength(0);
});

test('a presenter starts a poll, the audience votes, the screen counts and the result is revealed', async ({
    page,
    browser
}) => {
    const errors: string[] = [];
    const backend = newBackend();
    await connect(page.context(), backend);
    page.on('pageerror', err => errors.push(`presenter: ${err.message}`));

    // The presenter starts a poll and gets its screen.
    await page.goto(DEMO_PATH);
    await page.getByLabel('Vraag').fill('Zou u met Yivi willen stemmen?');
    await page.getByLabel('Antwoord 3').fill('');
    await page.getByRole('button', { name: 'Start stemming' }).click();

    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}/${POLL_ID}/scherm$`));
    await expect(page.getByRole('heading', { level: 1, name: 'Zou u met Yivi willen stemmen?' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'QR-code met het adres van deze stemming' })).toBeVisible();
    await expect(page.getByTestId('joinAddress')).toHaveText(`localhost:4000${DEMO_PATH}/${POLL_ID}`);
    // The QR code holds a web address: it is for the camera, not for the Yivi app.
    await expect(page.getByTestId('joinCamera')).toHaveText('Scan met de camera van uw telefoon');
    await expect(page.getByTestId('joinNote')).toHaveText('Gewone QR-code, geen Yivi-QR-code');
    await expect(page.getByTestId('cardCount')).toHaveText('0');
    await expect(page.getByTestId('voteCount')).toHaveText('0');
    // The screen has room for both: the counter is next to the QR code.
    const qrBox = await page.getByTestId('join').boundingBox();
    const counterBox = await page.getByTestId('counter').boundingBox();
    expect(counterBox!.x).toBeGreaterThan(qrBox!.x + qrBox!.width);

    // Somebody in the audience opens the address of the QR code on a phone.
    const phone = await browser.newContext({ ...devices['Pixel 7'], baseURL: 'http://localhost:4000' });
    await connect(phone, backend, 'k3JxVotingNumberOfTheFirstVoter');
    const voter = await phone.newPage();
    voter.on('pageerror', err => errors.push(`voter: ${err.message}`));
    await voter.goto(`${DEMO_PATH}/${POLL_ID}`);

    await expect(voter.getByRole('heading', { level: 1, name: 'Zou u met Yivi willen stemmen?' })).toBeVisible();
    await expect(voter.getByRole('heading', { name: 'Stap 1 van 2: haal uw stempas op' })).toBeVisible();
    // Nothing is wider than the phone.
    expect(await voter.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // Step 1: the voting card. On a phone the dialog has a button that opens the Yivi app.
    await voter.getByRole('button', { name: 'Haal stempas op met Yivi' }).click();
    const cardDialog = voter.getByRole('dialog', { name: 'Stempas ophalen' });
    await expect(cardDialog).toBeVisible();
    await expect(cardDialog.getByText('Open uw Yivi-app met de knop hieronder.')).toBeVisible();
    await expect(voter.getByRole('heading', { name: 'Stap 2 van 2: breng uw stem uit' })).toBeVisible();
    await expect(cardDialog).toBeHidden();
    await expect(page.getByTestId('cardCount')).toHaveText('1');

    // Step 2: the vote. The screen counts it right away, but does not say what it was for.
    await choose(voter, 'Nee');
    await voter.getByRole('button', { name: 'Stem met Yivi' }).click();
    await expect(voter.getByRole('dialog', { name: 'Stem ondertekenen' })).toBeVisible();
    await expect(voter.getByRole('heading', { name: 'Uw stem is geteld' })).toBeVisible();
    await expect(voter.getByTestId('countedAlert')).toContainText('U stemde: Nee.');
    await expect(voter.getByTestId('ownCode')).toHaveText('k3JxVotingNumberOfTheFirstVoter');
    await expect(voter.getByTestId('hiddenResult')).toContainText('Er is tot nu toe 1 stem uitgebracht.');
    await expect(voter.getByTestId('result')).toHaveCount(0);
    expect(await voter.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await expect(page.getByTestId('voteCount')).toHaveText('1');
    await expect(page.getByTestId('result')).toHaveCount(0);

    // The vote is still there after a reload: the page remembers it.
    await voter.reload();
    await expect(voter.getByTestId('ownCode')).toHaveText('k3JxVotingNumberOfTheFirstVoter');

    // A second voter, on a laptop, scans the QR code in the dialog with a phone.
    const laptop = await browser.newContext({ baseURL: 'http://localhost:4000' });
    await connect(laptop, backend, 'A7pQVotingNumberOfTheSecondVoter');
    const second = await laptop.newPage();
    second.on('pageerror', err => errors.push(`second voter: ${err.message}`));
    await second.goto(`${DEMO_PATH}/${POLL_ID.toLowerCase()}`);
    await second.getByRole('button', { name: 'Haal stempas op met Yivi' }).click();
    await expect(
        second.getByRole('dialog', { name: 'Stempas ophalen' }).locator('.yivi-web-qr-code svg')
    ).toBeVisible();
    await choose(second, 'Ja');
    await second.getByRole('button', { name: 'Stem met Yivi' }).click();
    await expect(second.getByRole('heading', { name: 'Uw stem is geteld' })).toBeVisible();

    await expect(page.getByTestId('cardCount')).toHaveText('2');
    await expect(page.getByTestId('voteCount')).toHaveText('2');
    // Nothing gives the result away yet: no bars, and no ballot box.
    await expect(page.getByTestId('result')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Bekijk de stembus' })).toHaveCount(0);
    await expect(second.getByRole('button', { name: 'Bekijk de stembus' })).toHaveCount(0);

    // The presenter reveals the result: it appears on the screen and on the phones.
    await page.getByRole('button', { name: 'Onthul de uitslag' }).click();
    await expect(page.getByTestId('result')).toHaveText(['Ja1 stem50%', 'Nee1 stem50%']);
    await expect(page.getByTestId('counter')).toHaveCount(0);
    await expect(voter.getByTestId('result')).toHaveText(['Ja1 stem50%', /Nee \(uw stem\)1 stem50%/], {
        timeout: 10000
    });
    await expect(page.getByRole('button', { name: 'Verberg de uitslag' })).toBeVisible();
    // A longer bar for more votes: both bars are equally long now.
    const bars = page.locator('.demo7-result-bar');
    await expect
        .poll(async () => {
            const [yes, no] = await Promise.all([bars.nth(0).boundingBox(), bars.nth(1).boundingBox()]);
            return Math.abs(yes!.width - no!.width) < 1 && yes!.width > 50;
        })
        .toBe(true);

    // The ballot box is public: both votes are in it, by voting number.
    await page.getByRole('button', { name: 'Bekijk de stembus' }).click();
    await expect(page.getByTestId('ballot')).toHaveText([
        /A7pQVotingNumberOfTheSecondVoter\s*Ja/,
        /k3JxVotingNumberOfTheFirstVoter\s*Nee/
    ]);
    await second.getByRole('button', { name: 'Bekijk de stembus' }).click({ timeout: 10000 });
    await expect(second.getByTestId('ballot').first()).toContainText('(uw stem)');

    // The presenter closes the poll: the screen and the phones show the final result.
    await page.getByRole('button', { name: 'Sluit stemming' }).click();
    await expect(page.getByRole('heading', { name: 'De stemming is gesloten' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'QR-code met het adres van deze stemming' })).toHaveCount(0);
    await expect(voter.getByRole('heading', { level: 2, name: 'Uitslag' })).toBeVisible({ timeout: 10000 });

    // Who comes too late sees the result and cannot vote.
    const latecomer = await browser.newContext({ baseURL: 'http://localhost:4000' });
    await connect(latecomer, backend);
    const late = await latecomer.newPage();
    await late.goto(`${DEMO_PATH}/${POLL_ID}`);
    await expect(late.getByRole('heading', { name: 'De stemming is gesloten' })).toBeVisible();
    await expect(late.getByTestId('result')).toHaveText(['Ja1 stem50%', 'Nee1 stem50%']);
    await expect(late.getByRole('button', { name: 'Haal stempas op met Yivi' })).toHaveCount(0);
    await expect(late.getByRole('button', { name: 'Stem met Yivi' })).toHaveCount(0);

    await phone.close();
    await laptop.close();
    await latecomer.close();
    expect(errors, errors.join('\n')).toHaveLength(0);
});

test('a voting card counts once', async ({ page, browser }) => {
    const backend = newBackend();
    backend.poll = {
        question: 'Zou u met Yivi willen stemmen?',
        options: ['Ja', 'Nee'],
        status: 'open',
        revealed: false,
        cards: 1
    };
    // This voting card was used before, in another browser.
    backend.ballots.set('k3JxVotingNumberOfTheFirstVoter', 0);
    await connect(page.context(), backend, 'k3JxVotingNumberOfTheFirstVoter');

    await page.goto(`${DEMO_PATH}/${POLL_ID}`);
    await page.getByRole('button', { name: 'Ga door naar stemmen' }).click();
    await choose(page, 'Nee');
    await page.getByRole('button', { name: 'Stem met Yivi' }).click();

    await expect(page.getByRole('heading', { name: 'Met deze stempas is al gestemd' })).toBeVisible();
    await expect(page.getByTestId('alreadyVotedAlert')).toContainText('Uw eerdere stem blijft staan: Ja.');
    await expect(page.getByTestId('hiddenResult')).toContainText('Er is tot nu toe 1 stem uitgebracht.');

    // Only the browser that started the poll can close it or reveal its result.
    const screen = await browser.newContext({ baseURL: 'http://localhost:4000' });
    await connect(screen, backend);
    const other = await screen.newPage();
    await other.goto(`${DEMO_PATH}/${POLL_ID}/scherm`);
    await expect(other.getByTestId('voteCount')).toHaveText('1');
    await expect(other.getByRole('button', { name: 'Sluit stemming' })).toHaveCount(0);
    await expect(other.getByRole('button', { name: 'Onthul de uitslag' })).toHaveCount(0);
    await expect(other.getByTestId('result')).toHaveCount(0);
    await screen.close();
});

test('a poll that does not exist', async ({ page }) => {
    await connect(page.context(), newBackend());

    await page.goto(`${DEMO_PATH}/${POLL_ID}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Deze stemming bestaat niet (meer)' })).toBeVisible();

    await page.getByRole('link', { name: 'Start een stemming' }).click();
    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}$`));
});
