import { safeLocalStorage } from 'safe-storage';
import { ICountedVote, SessionKind } from './types';

// What this browser knows about a poll. It is kept in local storage: a phone
// may reload the page while its user is in the Yivi app.

/** A Yivi session that was started and whose outcome is not known yet. */
export interface IPendingSession {
    kind: SessionKind;
    sessionId: string;
    startedAt: number;
}

export interface IPollMemory {
    /** Set for the browser that created the poll: it may open and close it. */
    adminToken?: string;
    /** The user got a voting card for this poll, or said they have one. */
    hasCard?: boolean;
    vote?: ICountedVote;
    pending?: IPendingSession;
}

// The server forgets a session after the maximum lifetime of an IRMA session.
export const PENDING_SESSION_TTL_MS = 15 * 60 * 1000;

const key = (pollId: string): string => `yivi-demo.poll.${pollId}`;

export const readPollMemory = (pollId: string): IPollMemory => {
    try {
        const stored = JSON.parse(safeLocalStorage.getItem(key(pollId)) ?? '{}');
        return typeof stored === 'object' && stored !== null ? stored : {};
    } catch (e) {
        return {};
    }
};

/** Changes what is remembered about a poll and returns the new memory. */
export const updatePollMemory = (pollId: string, change: Partial<IPollMemory>): IPollMemory => {
    const memory = { ...readPollMemory(pollId), ...change };
    safeLocalStorage.setItem(key(pollId), JSON.stringify(memory));
    return memory;
};
