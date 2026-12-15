import express from 'express';
import request from 'supertest';
import { Container } from 'typedi';
import { config } from '@config/index';
import IrmaService from '@services/IrmaService';
import appLoader from '@loaders/index';

/**
 * Tests for the demo 6 (Registratie Ateliers en Broedplaatsen) routes: each
 * route starts a disclosure session for exactly the attributes that step needs.
 */
describe('demo 6 routes', () => {
    const fakeToken = 'fake-irma-token';
    const fakeSessionPtr = { u: 'https://irma.example/session/abc', irmaqr: 'disclosing' };
    const requestDisclosureSession = jest.fn().mockResolvedValue({ token: fakeToken, sessionPtr: fakeSessionPtr });

    let app: express.Application;

    beforeAll(async () => {
        Container.set(IrmaService, { requestDisclosureSession });

        app = express();
        await appLoader({ app, config });
    });

    beforeEach(() => {
        requestDisclosureSession.mockClear();
    });

    afterAll(() => {
        Container.reset();
    });

    it('starts the registration session with the income threshold instead of the income', async () => {
        const response = await request(app).get('/demos/demo6/registration').query({ demo: 'true' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ sessionPtr: fakeSessionPtr, sessionId: fakeToken });
        expect(requestDisclosureSession).toHaveBeenCalledWith([
            [['irma-demo.gemeente.personalData.fullname']],
            [['irma-demo.sidn-pbdf.email.email']],
            [['irma-demo.sidn-pbdf.mobilenumber.mobilenumber']],
            [
                [
                    { type: 'irma-demo.amsterdam.incomeStatement.incomeThreshold', notNull: true },
                    'irma-demo.amsterdam.incomeStatement.year'
                ]
            ]
        ]);
    });

    it('requests real name and contact details, but the demo income statement, without the demo flag', async () => {
        await request(app).get('/demos/demo6/registration');

        expect(requestDisclosureSession).toHaveBeenCalledWith([
            [['pbdf.gemeente.personalData.fullname']],
            [['pbdf.sidn-pbdf.email.email']],
            [['pbdf.sidn-pbdf.mobilenumber.mobilenumber']],
            [
                [
                    { type: 'irma-demo.amsterdam.incomeStatement.incomeThreshold', notNull: true },
                    'irma-demo.amsterdam.incomeStatement.year'
                ]
            ]
        ]);
    });

    it('starts the login session with the e-mail address only', async () => {
        const response = await request(app).get('/demos/demo6/login').query({ demo: 'true' });

        expect(response.status).toBe(200);
        expect(requestDisclosureSession).toHaveBeenCalledWith([[['irma-demo.sidn-pbdf.email.email']]]);

        await request(app).get('/demos/demo6/login');
        expect(requestDisclosureSession).toHaveBeenLastCalledWith([[['pbdf.sidn-pbdf.email.email']]]);
    });

    it('starts the income test with the income threshold instead of the income', async () => {
        const response = await request(app).get('/demos/demo6/income');

        expect(response.status).toBe(200);
        expect(requestDisclosureSession).toHaveBeenCalledWith([
            [
                [
                    { type: 'irma-demo.amsterdam.incomeStatement.incomeThreshold', notNull: true },
                    'irma-demo.amsterdam.incomeStatement.year'
                ]
            ]
        ]);
    });

    it('starts a session for the CAWA test', async () => {
        const response = await request(app).get('/demos/demo6/cawa');

        expect(response.status).toBe(200);
        expect(requestDisclosureSession).toHaveBeenCalledWith([
            [['irma-demo.amsterdam.cawaTest.result', 'irma-demo.amsterdam.cawaTest.date']]
        ]);
    });

    it('starts a session for the CAWA plus test', async () => {
        const response = await request(app).get('/demos/demo6/cawa-plus');

        expect(response.status).toBe(200);
        expect(requestDisclosureSession).toHaveBeenCalledWith([
            [['irma-demo.amsterdam.cawaPlusTest.result', 'irma-demo.amsterdam.cawaPlusTest.date']]
        ]);
    });
});
