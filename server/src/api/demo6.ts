import { Router, Request, Response, NextFunction } from 'express';
import Logger from '@loaders/logger';
import { IAttributeRequest, IDemoCredentials } from '@typedefs/index';
import { processDemoRequest } from './index';

// Demo 6: Registratie Ateliers en Broedplaatsen.
//
// The income statement and the CAWA test results only exist as demo credentials
// (irma-demo.amsterdam), so both the DEMO and the PRODUCTION sets request those
// from the demo scheme. Name and contact details follow the other demos: demo
// credentials in the DEMO set, real ones in the PRODUCTION set.

// Data minimisation: the municipality only needs to know that the income is below
// the norm, so the request asks for the income threshold (and the year it applies
// to) and never for `irma-demo.amsterdam.incomeStatement.income` itself.
//
// The threshold is an optional attribute. `notNull` keeps an income statement without
// it (issued before the attribute existed, or with the field left empty) from being
// offered: the Yivi app then asks the user to load the credential again instead of
// failing on the empty attribute.
const incomeThreshold: (string | IAttributeRequest)[] = [
    { type: 'irma-demo.amsterdam.incomeStatement.incomeThreshold', notNull: true },
    'irma-demo.amsterdam.incomeStatement.year'
];

export const registrationCredentials: IDemoCredentials = {
    DEMO: [
        [['irma-demo.gemeente.personalData.fullname']],
        [['irma-demo.sidn-pbdf.email.email']],
        [['irma-demo.sidn-pbdf.mobilenumber.mobilenumber']],
        [incomeThreshold]
    ],
    PRODUCTION: [
        [['pbdf.gemeente.personalData.fullname']],
        [['pbdf.sidn-pbdf.email.email']],
        [['pbdf.sidn-pbdf.mobilenumber.mobilenumber']],
        [incomeThreshold]
    ]
};

// Logging in only takes the e-mail address: it is the user name of the account.
export const loginCredentials: IDemoCredentials = {
    DEMO: [[['irma-demo.sidn-pbdf.email.email']]],
    PRODUCTION: [[['pbdf.sidn-pbdf.email.email']]]
};

// The income test of an existing account: the same threshold as at registration.
export const incomeCredentials: IDemoCredentials = {
    DEMO: [[incomeThreshold]],
    PRODUCTION: [[incomeThreshold]]
};

const cawaTest = [['irma-demo.amsterdam.cawaTest.result', 'irma-demo.amsterdam.cawaTest.date']];
const cawaPlusTest = [['irma-demo.amsterdam.cawaPlusTest.result', 'irma-demo.amsterdam.cawaPlusTest.date']];

export const cawaCredentials: IDemoCredentials = {
    DEMO: [cawaTest],
    PRODUCTION: [cawaTest]
};

export const cawaPlusCredentials: IDemoCredentials = {
    DEMO: [cawaPlusTest],
    PRODUCTION: [cawaPlusTest]
};

// Define routes for demo
export default (router: Router) => {
    router.get('/demos/demo6/registration', async (req: Request, res: Response, next: NextFunction) => {
        Logger.info(`Incoming request for demo 6 (registration)`);
        return processDemoRequest(registrationCredentials, req, res, next);
    });

    router.get('/demos/demo6/login', async (req: Request, res: Response, next: NextFunction) => {
        Logger.info(`Incoming request for demo 6 (login)`);
        return processDemoRequest(loginCredentials, req, res, next);
    });

    router.get('/demos/demo6/income', async (req: Request, res: Response, next: NextFunction) => {
        Logger.info(`Incoming request for demo 6 (income test)`);
        return processDemoRequest(incomeCredentials, req, res, next);
    });

    router.get('/demos/demo6/cawa', async (req: Request, res: Response, next: NextFunction) => {
        Logger.info(`Incoming request for demo 6 (CAWA test)`);
        return processDemoRequest(cawaCredentials, req, res, next);
    });

    router.get('/demos/demo6/cawa-plus', async (req: Request, res: Response, next: NextFunction) => {
        Logger.info(`Incoming request for demo 6 (CAWA plus test)`);
        return processDemoRequest(cawaPlusCredentials, req, res, next);
    });
};
