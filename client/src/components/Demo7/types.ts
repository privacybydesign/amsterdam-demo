export interface IPollOption {
    label: string;
    /** The votes for this option; not known until the result is revealed. */
    votes?: number;
}

export interface IPoll {
    id: string;
    question: string;
    options: IPollOption[];
    language: 'nl' | 'en';
    status: 'open' | 'closed';
    /** Whether the presenter has revealed the result: the votes per option and the ballot box. */
    revealed: boolean;
    /** Number of voting cards handed out. */
    cards: number;
    /** Number of votes in the ballot box. */
    votes: number;
}

/** One vote in the ballot box: the anonymous voting number and the index of the chosen option. */
export interface IBallot {
    code: string;
    option: number;
}

export type SessionKind = 'card' | 'vote';

export type VoteOutcome = 'counted' | 'alreadyVoted' | 'closed' | 'invalid';

/** What the server says about a Yivi session of this demo. */
export interface ISessionOutcome {
    /** Status of the Yivi session; only DONE comes with an outcome. */
    status: string;
    outcome?: VoteOutcome;
    code?: string;
    option?: number;
}

/** The vote of this browser that is in the ballot box. */
export interface ICountedVote {
    code: string;
    option: number;
    /** Whether the last attempt was refused because the voting card had been used before. */
    repeated: boolean;
}

/** Why a Yivi session did not end in a result. */
export type SessionFailure = 'cancelled' | 'error';
