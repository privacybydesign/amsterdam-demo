import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPoll, isNotFound } from './api';
import { IPoll } from './types';

export type PollState =
    | { status: 'loading' }
    | { status: 'notFound' }
    /** The poll could not be fetched and was never seen. */
    | { status: 'error' }
    | { status: 'ready'; poll: IPoll; admin: boolean };

interface IResult {
    state: PollState;
    /** Fetches the poll right away, for example after an action that changed it. */
    refresh: () => void;
    /** Shows a poll the caller already received, for example in the answer to a change. */
    show: (poll: IPoll, admin: boolean) => void;
}

// Keeps the state of a poll up to date by asking the server every `intervalMs`.
// It stops asking while the page is hidden (a phone in a pocket, another tab).
const usePoll = (pollId: string, intervalMs: number, adminToken?: string): IResult => {
    const [state, setState] = useState<PollState>({ status: 'loading' });
    // Bumped to fetch right away.
    const [tick, setTick] = useState(0);
    const seen = useRef(false);

    useEffect(() => {
        seen.current = false;
        setState({ status: 'loading' });
    }, [pollId]);

    useEffect(() => {
        let active = true;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const load = async () => {
            timer = undefined;
            if (document.hidden) {
                return;
            }
            let found = true;
            try {
                const { poll, admin } = await fetchPoll(pollId, adminToken);
                if (!active) {
                    return;
                }
                seen.current = true;
                setState({ status: 'ready', poll, admin });
            } catch (error) {
                if (!active) {
                    return;
                }
                if (isNotFound(error)) {
                    found = false;
                    setState({ status: 'notFound' });
                } else if (!seen.current) {
                    // A poll that was shown before stays on the page; the next attempt may succeed.
                    setState({ status: 'error' });
                }
            }
            if (active && found) {
                timer = setTimeout(load, intervalMs);
            }
        };

        const onVisibilityChange = () => {
            if (!document.hidden && timer === undefined) {
                load();
            } else if (document.hidden && timer !== undefined) {
                clearTimeout(timer);
                timer = undefined;
            }
        };

        load();
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            active = false;
            if (timer !== undefined) {
                clearTimeout(timer);
            }
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [pollId, intervalMs, adminToken, tick]);

    const refresh = useCallback(() => setTick(current => current + 1), []);
    const show = useCallback((poll: IPoll, admin: boolean) => {
        seen.current = true;
        setState({ status: 'ready', poll, admin });
    }, []);

    return { state, refresh, show };
};

export default usePoll;
