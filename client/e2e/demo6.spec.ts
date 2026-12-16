import { test, expect, Page } from '@playwright/test';

// Demo 6 (Registratie Ateliers en Broedplaatsen) in a real browser. The backend
// and the IRMA server are mocked: the session "completes" after a few status
// polls, as if the user approved the disclosure in the Yivi app.

const DEMO_PATH = '/registratie-ateliers-en-broedplaatsen';
const IRMA_SESSION = 'http://localhost:4000/irma/session/e2e-session';

type Disclosed = Array<Array<{ id: string; rawvalue: string }>>;

const attribute = (id: string, rawvalue: string) => ({ id, rawvalue, status: 'PRESENT' });

const registration: Disclosed = [
    [attribute('pbdf.gemeente.personalData.fullname', 'Vincent Wesseling')],
    [attribute('pbdf.sidn-pbdf.email.email', 'vincent@example.com')],
    [attribute('pbdf.sidn-pbdf.mobilenumber.mobilenumber', '0612345678')],
    [
        attribute('irma-demo.amsterdam.incomeStatement.incomeThreshold', 'yes'),
        attribute('irma-demo.amsterdam.incomeStatement.year', '2025')
    ]
];

const emailAddress: Disclosed = [[attribute('pbdf.sidn-pbdf.email.email', 'vincent@example.com')]];

const incomeStatement: Disclosed = [
    [
        attribute('irma-demo.amsterdam.incomeStatement.incomeThreshold', 'yes'),
        attribute('irma-demo.amsterdam.incomeStatement.year', '2025')
    ]
];

const cawaPlusTest: Disclosed = [
    [
        attribute('irma-demo.amsterdam.cawaPlusTest.result', 'Positief'),
        attribute('irma-demo.amsterdam.cawaPlusTest.date', '31 maart 2029')
    ]
];

// Mocks one Yivi session: `startPath` starts it and its result is `disclosed`.
const mockYiviSession = async (page: Page, startPath: string, disclosed: Disclosed) => {
    let polls = 0;

    await page.route(`**/${startPath}*`, route => {
        polls = 0;
        return route.fulfill({ json: { sessionPtr: { u: IRMA_SESSION, irmaqr: 'disclosing' }, sessionId: 'e2e' } });
    });
    // No server-sent events, so yivi-client polls the status: the QR code is
    // shown during the first polls, then the session is done.
    await page.route(`${IRMA_SESSION}/**`, route => {
        if (!route.request().url().endsWith('/status')) {
            return route.fulfill({ status: 404, body: '' });
        }
        polls += 1;
        return route.fulfill({ json: polls > 2 ? 'DONE' : 'INITIALIZED' });
    });
    await page.route('**/demos/result*', route =>
        route.fulfill({ json: { status: 'DONE', proofStatus: 'VALID', type: 'disclosing', disclosed } })
    );
};

test.beforeEach(async ({ page }) => {
    await page.route('**/config', route => route.fulfill({ json: { environment: 'production' } }));
});

test('demo 6 loads with the Amsterdam Design System and without JS errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto(DEMO_PATH);
    await page.waitForLoadState('networkidle');

    const title = page.getByRole('heading', { level: 1, name: 'Registratie Ateliers en Broedplaatsen' });
    await expect(title).toBeVisible();
    // The design system styles are applied (and not the asc-ui styles of the other demos).
    await expect(title).toHaveClass(/ams-heading/);
    await expect(title).toHaveCSS('font-family', /Amsterdam Sans/);
    await expect(page.locator('header.ams-page-header')).toBeVisible();

    expect(errors, errors.join('\n')).toHaveLength(0);
});

test('demo 6 is linked from the homepage', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Demo 6: Registratie Ateliers en Broedplaatsen/ }).click();

    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}$`));
    await expect(page.getByRole('heading', { level: 1, name: 'Registratie Ateliers en Broedplaatsen' })).toBeVisible();
});

test('registering with Yivi and responding to an atelier', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await mockYiviSession(page, 'demos/demo6/registration', registration);
    await page.goto(DEMO_PATH);

    // The QR code is shown in a modal dialog.
    await page.getByRole('button', { name: 'Vul gegevens in via Yivi' }).click();
    const dialog = page.getByRole('dialog', { name: 'Maak uzelf bekend' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.yivi-web-qr-code svg')).toBeVisible();

    // The registration is confirmed once the details have been shared.
    await expect(page.getByRole('heading', { level: 1, name: 'Bevestiging' })).toBeVisible();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Registratie ontvangen' })).toBeVisible();
    const shared = page.getByTestId('sharedDetails');
    await expect(shared).toContainText('Vincent Wesseling');
    await expect(shared).toContainText('Lager dan € 51.537 (inkomen over 2025)');

    // After the (skipped) payment the user responds to an atelier with the CAWA plus test.
    await page.unrouteAll({ behavior: 'wait' });
    await mockYiviSession(page, 'demos/demo6/cawa-plus', cawaPlusTest);
    await page.getByRole('button', { name: 'Betaal inschrijfkosten' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Reageren op een atelier' })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}/aanbod$`));
    // The registration is an account now: the header shows who is logged in.
    await expect(page.getByTestId('accountLink')).toHaveText('vincent@example.com');

    await page.getByTestId('respondButton-cawaPlus').click();
    await expect(page.getByRole('heading', { name: 'Reactie ontvangen' })).toBeVisible();
    await expect(page.getByTestId('testStatus')).toContainText('Aangetoond, geldig tot en met 31 maart 2029');

    // Registering was the income test, and it stays with the account: logging in
    // again takes the e-mail address only.
    await page.unrouteAll({ behavior: 'wait' });
    await mockYiviSession(page, 'demos/demo6/login', emailAddress);
    await page.getByTestId('logOutButton').click();
    await page.getByRole('button', { name: 'Log in met Yivi' }).click();
    await expect(page.getByRole('heading', { name: 'Uw inkomen is getoetst' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Toets inkomen met Yivi' })).toHaveCount(0);
    await expect(page.getByTestId('testStatus')).toContainText(
        /Inkomenstoets\s*Aangetoond, geldig tot en met \d{1,2}\s\S+\s\d{4}/
    );

    expect(errors, errors.join('\n')).toHaveLength(0);
});

test('logging in with Yivi, having the income tested and logging out', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await mockYiviSession(page, 'demos/demo6/login', emailAddress);
    // Loaded directly: the scripts and styles must be found from a page below the path of the demo.
    await page.goto(`${DEMO_PATH}/inloggen`);

    const title = page.getByRole('heading', { level: 1, name: 'Welkom bij Ateliers en Broedplaatsen' });
    await expect(title).toBeVisible();
    await expect(title).toHaveCSS('font-family', /Amsterdam Sans/);

    await page.getByRole('button', { name: 'Log in met Yivi' }).click();
    const dialog = page.getByRole('dialog', { name: 'Maak uzelf bekend' });
    await expect(dialog.locator('.yivi-web-qr-code svg')).toBeVisible();

    await expect(page.getByRole('heading', { level: 1, name: 'Mijn portfolio' })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}/portfolio$`));
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('accountLink')).toHaveText('vincent@example.com');
    await expect(page.getByTestId('testStatus')).toContainText('Inkomenstoets');
    await expect(page.getByTestId('testStatus')).toContainText('Nog niet aangetoond');

    // The income is tested from the portfolio, with the threshold only.
    await page.unrouteAll({ behavior: 'wait' });
    await mockYiviSession(page, 'demos/demo6/income', incomeStatement);
    await page.getByRole('button', { name: 'Toets inkomen met Yivi' }).click();
    await expect(page.getByRole('heading', { name: 'Uw inkomen is getoetst' })).toBeVisible();

    // With a tested income the ateliers can be responded to.
    await page.getByRole('link', { name: 'Bekijk het aanbod' }).click();
    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}/aanbod$`));
    await expect(page.getByTestId('respondButton-cawa')).toBeVisible();

    await page.getByTestId('logOutButton').click();
    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}/inloggen$`));
    await expect(page.getByTestId('accountLink')).toHaveCount(0);

    expect(errors, errors.join('\n')).toHaveLength(0);
});

test('the portfolio and the offer of demo 6 need a login', async ({ page }) => {
    for (const path of ['portfolio', 'aanbod']) {
        await page.goto(`${DEMO_PATH}/${path}`);

        await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}/inloggen$`));
        await expect(page.getByRole('button', { name: 'Log in met Yivi' })).toBeVisible();
    }
});

test('demo 6 explains what Yivi is', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto(DEMO_PATH);
    await page.getByRole('link', { name: 'Wat is Yivi?' }).click();

    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}/wat-is-yivi$`));
    await expect(
        page.getByRole('heading', { level: 1, name: 'Yivi: alleen de gegevens delen die nodig zijn' })
    ).toBeVisible();

    // The page also loads on its own, including its photo.
    await page.reload();
    const photo = page.getByRole('img', { name: /scant met de Yivi-app/ });
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Verschillen tussen Yivi en DigiD' })).toBeVisible();

    await page.getByRole('link', { name: 'Terug' }).click();
    await expect(page).toHaveURL(new RegExp(`${DEMO_PATH}$`));

    expect(errors, errors.join('\n')).toHaveLength(0);
});
