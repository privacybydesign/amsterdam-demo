/**
 * The IRMA backend is constructed with a `debugging` flag that, when on, writes
 * verbose request/response payloads to stdout. That logging must be off in
 * production (see issue #27) and gated on NODE_ENV. These tests assert the flag
 * passed to the IrmaBackend constructor follows NODE_ENV.
 */

// Capture the options the service passes to the IrmaBackend constructor.
const irmaBackendCalls: Array<{ config: unknown; options: { debugging: boolean } }> = [];

jest.mock('@privacybydesign/irma-backend', () =>
    jest.fn().mockImplementation((config: unknown, options: { debugging: boolean }) => {
        irmaBackendCalls.push({ config, options });
        return {};
    })
);

// irma-jwt is required at module load; a no-op mock keeps the test self-contained.
jest.mock('@privacybydesign/irma-jwt', () => jest.fn());

const instantiateWithNodeEnv = (nodeEnv: string | undefined): { debugging: boolean } => {
    irmaBackendCalls.length = 0;
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = nodeEnv;

    let options: { debugging: boolean };
    jest.isolateModules(() => {
        const IrmaService = require('@services/IrmaService').default;
        new IrmaService();
        options = irmaBackendCalls[irmaBackendCalls.length - 1].options;
    });

    process.env.NODE_ENV = originalNodeEnv;
    return options!;
};

describe('IrmaService backend debugging flag', () => {
    it('disables debugging when NODE_ENV is production', () => {
        expect(instantiateWithNodeEnv('production').debugging).toBe(false);
    });

    it('enables debugging in development', () => {
        expect(instantiateWithNodeEnv('development').debugging).toBe(true);
    });

    it('enables debugging when NODE_ENV is unset', () => {
        expect(instantiateWithNodeEnv(undefined).debugging).toBe(true);
    });
});

describe('IrmaService session requests', () => {
    // The requests the service signs and the JWTs it starts sessions with.
    const signed: unknown[] = [];
    const startSession = jest.fn().mockResolvedValue({ token: 'token', sessionPtr: {} });

    const instantiate = () => {
        signed.length = 0;
        let service: any;
        jest.isolateModules(() => {
            const IrmaBackend = require('@privacybydesign/irma-backend');
            const IrmaJwt = require('@privacybydesign/irma-jwt');
            IrmaBackend.mockImplementation(() => ({ startSession }));
            IrmaJwt.mockImplementation(() => ({
                signSessionRequest: (request: unknown) => {
                    signed.push(request);
                    return 'jwt';
                }
            }));
            const IrmaService = require('@services/IrmaService').default;
            service = new IrmaService();
        });
        return service;
    };

    const votingCard = {
        credential: 'irma-demo.stemmen.stempas',
        attributes: {
            election: 'Koffie of thee?',
            voteURL: 'https://demo.example',
            start: '01-01-2026',
            end: '01-01-2026'
        }
    };

    it('starts an issuance session for the given credentials', async () => {
        const result = await instantiate().requestIssuanceSession([votingCard]);

        expect(result).toEqual({ token: 'token', sessionPtr: {} });
        expect(startSession).toHaveBeenCalledWith('jwt');
        expect(signed).toEqual([{ '@context': 'https://irma.app/ld/request/issuance/v2', credentials: [votingCard] }]);
    });

    it('asks the IRMA server to report the result when a callback URL is given', async () => {
        const service = instantiate();
        await service.requestIssuanceSession([votingCard], { callbackUrl: 'https://demo.example/hook' });
        await service.requestSignatureSession([[['a.b.c.d']]], 'message', { callbackUrl: 'https://demo.example/hook' });

        expect(signed).toEqual([
            {
                request: { '@context': 'https://irma.app/ld/request/issuance/v2', credentials: [votingCard] },
                callbackUrl: 'https://demo.example/hook'
            },
            {
                request: {
                    '@context': 'https://irma.app/ld/request/signature/v2',
                    message: 'message',
                    disclose: [[['a.b.c.d']]]
                },
                callbackUrl: 'https://demo.example/hook'
            }
        ]);
    });

    it('removes a finished session from the IRMA server, unless it is asked to keep it', async () => {
        const cancelSession = jest.fn().mockResolvedValue(undefined);
        const getSessionResult = jest.fn().mockResolvedValue({ status: 'DONE' });
        const service = instantiate();
        service.irmaBackend = { getSessionResult, cancelSession };

        await service.requestSessionResult('token', true);
        expect(cancelSession).not.toHaveBeenCalled();

        await service.requestSessionResult('token');
        expect(cancelSession).toHaveBeenCalledWith('token');
    });
});
