import { CawaCheck } from './cawaTest';
import { IncomeCheck } from './incomeThreshold';
import { DisclosedAttributes, DisclosureFailure } from './YiviDisclosureDialog';

/** The steps of the registration; the other pages of the demo have their own path (see paths.ts). */
export type Step = 'start' | 'confirmation' | 'incomeCheck' | 'manual' | 'manualDone';

/** The two tests an atelier can require; each has its own credential. */
export type TestKind = 'cawa' | 'cawaPlus';

export type SessionKind = 'registration' | 'login' | 'income' | TestKind;

/** What the user disclosed about their income, at registration or in the income test of an account. */
export interface IRegistration {
    attributes: DisclosedAttributes;
    incomeCheck: IncomeCheck;
}

/** The demo has no real accounts: being logged in only means that an e-mail address was disclosed. */
export interface IAccount {
    email: string;
}

export interface ITestOutcome {
    result?: string;
    date?: string;
    check: CawaCheck;
}

export type TestOutcomes = { [kind in TestKind]?: ITestOutcome };

export type Notice = DisclosureFailure | null;
