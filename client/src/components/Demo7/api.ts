import axios from 'axios';
import { IBallot, IPoll, ISessionOutcome, SessionKind } from './types';

const BASE = '/demos/demo7';

export const CSRF_HEADER = 'X-CSRF-Token';
export const ADMIN_HEADER = 'X-Poll-Admin';

export const sessionPath = (pollId: string, kind: SessionKind): string => `${BASE}/polls/${pollId}/${kind}`;

// The backend only accepts a POST with the CSRF token of this browser. The
// token is fetched once and shared by everything on the page.
let csrfTokenRequest: Promise<string> | undefined;

export const getCsrfToken = (): Promise<string> => {
    if (!csrfTokenRequest) {
        csrfTokenRequest = axios
            .get(`${BASE}/csrf-token`)
            .then(response => response.data.csrfToken as string)
            .catch(error => {
                // Try again on the next request.
                csrfTokenRequest = undefined;
                throw error;
            });
    }
    return csrfTokenRequest;
};

/** For tests: forget the CSRF token. */
export const resetCsrfToken = (): void => {
    csrfTokenRequest = undefined;
};

const post = async <T>(path: string, body: unknown = {}, headers: { [name: string]: string } = {}): Promise<T> => {
    const response = await axios.post(`${BASE}${path}`, body, {
        headers: { ...headers, [CSRF_HEADER]: await getCsrfToken() }
    });
    return response.data;
};

const adminHeaders = (adminToken?: string): { [name: string]: string } =>
    adminToken ? { [ADMIN_HEADER]: adminToken } : {};

export interface IPollInput {
    question: string;
    options: string[];
    language: string;
}

export const createPoll = (input: IPollInput): Promise<{ poll: IPoll; adminToken: string }> => post('/polls', input);

/** The poll, and whether the given token is the one of its creator. */
export const fetchPoll = async (pollId: string, adminToken?: string): Promise<{ poll: IPoll; admin: boolean }> => {
    const response = await axios.get(`${BASE}/polls/${pollId}`, { headers: adminHeaders(adminToken) });
    return response.data;
};

export const fetchBallots = async (pollId: string): Promise<IBallot[]> => {
    const response = await axios.get(`${BASE}/polls/${pollId}/ballots`);
    return response.data.ballots;
};

export const setPollStatus = (
    pollId: string,
    status: IPoll['status'],
    adminToken: string
): Promise<{ poll: IPoll; admin: boolean }> => post(`/polls/${pollId}/status`, { status }, adminHeaders(adminToken));

/** Reveals the result of the poll to everybody, or hides it again. */
export const setPollRevealed = (
    pollId: string,
    revealed: boolean,
    adminToken: string
): Promise<{ poll: IPoll; admin: boolean }> => post(`/polls/${pollId}/reveal`, { revealed }, adminHeaders(adminToken));

/** Asks the server how a Yivi session ended. It counts the voting card or the vote when it had not done so yet. */
export const fetchSessionOutcome = (pollId: string, kind: SessionKind, sessionId: string): Promise<ISessionOutcome> =>
    post(`/polls/${pollId}/${kind}/result?sid=${sessionId}`);

export const isNotFound = (error: unknown): boolean => axios.isAxiosError(error) && error.response?.status === 404;

/** The server does not (or no longer) know the session, or it belongs to another browser. */
export const isSessionGone = (error: unknown): boolean =>
    axios.isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 403);
