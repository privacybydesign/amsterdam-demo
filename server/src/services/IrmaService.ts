import { Service } from 'typedi';
import { config } from '@config/index';
import { CredentialSet, IIssuanceCredential } from '@typedefs/index';
import Logger from '@loaders/logger';

// Load IRMA libraries
const IrmaBackend = require('@privacybydesign/irma-backend');
const IrmaJwt = require('@privacybydesign/irma-jwt');

export interface ISessionOptions {
    /** URL the IRMA server POSTs the session result to when the session ends. */
    callbackUrl?: string;
}

// IRMA Service
@Service()
export default class {
    private irmaBackend = new IrmaBackend(config.irma, {
        // Verbose request/response logging is useful in development but leaks
        // payloads to stdout in production, so gate it on the environment.
        debugging: process.env.NODE_ENV !== 'production'
    });

    private createDisclosureRequest = (content: any) => {
        return {
            '@context': 'https://irma.app/ld/request/disclosure/v2',
            disclose: [...content]
        };
    };

    private createSignatureRequest = (content: any, message: string) => {
        return {
            '@context': 'https://irma.app/ld/request/signature/v2',
            message: message,
            disclose: [...content]
        };
    };

    private createIssuanceRequest = (credentials: IIssuanceCredential[]) => {
        return {
            '@context': 'https://irma.app/ld/request/issuance/v2',
            credentials
        };
    };

    private createJWT = (authmethod: string, key: string, iss: string, irmaRequest: any) => {
        const irmaJwt = new IrmaJwt(authmethod, { secretKey: key, iss });
        const jwt = irmaJwt.signSessionRequest(irmaRequest);
        return jwt;
    };

    private requestSession = async (
        sessionRequest: unknown,
        options: ISessionOptions = {}
    ): Promise<{ sessionPtr: string; token: string }> => {
        const authmethod = 'publickey';
        // With a callback URL the request is wrapped: the IRMA server POSTs the
        // result of the session to that URL as soon as the session ends.
        const request = options.callbackUrl
            ? { request: sessionRequest, callbackUrl: options.callbackUrl }
            : sessionRequest;
        const jwt = this.createJWT(authmethod, process.env.PRIVATE_KEY as string, config.requestorname, request);

        Logger.info(`IrmaService.requestSession called with request ${JSON.stringify(request)}`);

        // Return sessionPtr (QR Code) and token
        const res = await this.irmaBackend.startSession(jwt);
        return res;
    };

    public requestDisclosureSession = async (
        credentialsToRequest: CredentialSet
    ): Promise<{ sessionPtr: string; token: string }> => {
        const request = this.createDisclosureRequest(credentialsToRequest);
        return await this.requestSession(request);
    };

    public requestSignatureSession = async (
        credentialsToRequest: CredentialSet,
        message: string,
        options?: ISessionOptions
    ): Promise<{ sessionPtr: string; token: string }> => {
        const request = this.createSignatureRequest(credentialsToRequest, message);
        return await this.requestSession(request, options);
    };

    // Attributes that are random blind in the credential type (see demo 7) must
    // be left out: the IRMA server and the Yivi app make up their value together.
    public requestIssuanceSession = async (
        credentials: IIssuanceCredential[],
        options?: ISessionOptions
    ): Promise<{ sessionPtr: string; token: string }> => {
        const request = this.createIssuanceRequest(credentials);
        return await this.requestSession(request, options);
    };

    // `keepSession` leaves a finished session on the IRMA server. Use it when the
    // result is read before the browser has seen that the session is done: the
    // browser follows the session on the IRMA server and fails when it is gone.
    public requestSessionResult = async (token: string, keepSession = false): Promise<any> => {
        try {
            Logger.info(`IrmaService.requestSessionResult called for session ${token}`);
            const result = await this.irmaBackend.getSessionResult(token);

            // Remove the IRMA and backend session if status is DONE
            if (result.status === 'DONE' && !keepSession) {
                await this.irmaBackend.cancelSession(token);
            }

            return result;
        } catch (e) {
            Logger.error('IrmaService.requestSessionResult failed for session %s: %o', token, e);
            throw e;
        }
    };
}
