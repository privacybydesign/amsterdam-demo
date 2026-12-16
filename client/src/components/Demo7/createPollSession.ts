import '@privacybydesign/yivi-css';
import { YiviCore } from '@privacybydesign/yivi-core';
import { YiviWeb } from '@privacybydesign/yivi-web';
import { YiviClient } from '@privacybydesign/yivi-client';
import { IrmaAbortOnCancel, IrmaStateChangeCallback, IStateChangeCallbackMapping } from '@services/createIrmaSession';
import { CSRF_HEADER, getCsrfToken, sessionPath } from './api';
import { SessionKind } from './types';

export interface IPollSessionOptions {
    pollId: string;
    /** `card` issues the voting card of the poll, `vote` signs a choice with it. */
    kind: SessionKind;
    /** The option to vote for; only for a vote. */
    option?: number;
    /** Id of the element in which yivi-web shows the QR code or the button that opens the app. */
    elementId: string;
    language: string;
    callBackMapping: IStateChangeCallbackMapping;
    /** Called with the id of the session once the server has started it. */
    onStarted: (sessionId: string) => void;
}

// A Yivi session of demo 7. Unlike the sessions of the other demos it is started
// with a POST, and its result is asked with a POST too: asking for the result
// is what makes the server count the voting card or the vote.
const createPollSession = async ({
    pollId,
    kind,
    option,
    elementId,
    language,
    callBackMapping,
    onStarted
}: IPollSessionOptions): Promise<InstanceType<typeof YiviCore>> => {
    const headers = { 'Content-Type': 'application/json', [CSRF_HEADER]: await getCsrfToken() };
    const url = sessionPath(pollId, kind);
    let sessionId = '';

    const yivi = new YiviCore({
        debugging: process.env.NODE_ENV !== 'production',
        element: `#${elementId}`,
        callBackMapping,
        language,
        minimal: true,
        session: {
            url,

            start: {
                url: (o: { url: string }) => o.url,
                method: 'POST',
                headers,
                body: JSON.stringify(kind === 'vote' ? { option } : {}),
                parseResponse: async (response: Response) => {
                    const body = await response.json();
                    sessionId = body.sessionId;
                    onStarted(sessionId);
                    return body.sessionPtr;
                }
            },

            mapping: {
                sessionPtr: (sessionPtr: unknown) => sessionPtr
            },

            result: {
                url: () => `${url}/result?sid=${sessionId}`,
                method: 'POST',
                headers,
                body: '{}'
            }
        }
    });

    yivi.use(YiviClient);
    yivi.use(YiviWeb);
    yivi.use(IrmaStateChangeCallback);
    yivi.use(IrmaAbortOnCancel);

    return yivi;
};

export default createPollSession;
