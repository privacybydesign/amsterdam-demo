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
        attribute('irma-demo.amsterdam.incomeStatement.incomeThreshold', 'Lager dan € 51.537'),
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

    await page.getByTestId('respondButton-cawaPlus').click();
    await expect(page.getByRole('heading', { name: 'Reactie ontvangen' })).toBeVisible();
    await expect(page.getByTestId('testStatus')).toContainText('Aangetoond, geldig tot en met 31 maart 2029');

    expect(errors, errors.join('\n')).toHaveLength(0);
});
