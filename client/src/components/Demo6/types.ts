import { CawaCheck } from './cawaTest';
import { IncomeCheck } from './incomeThreshold';
import { DisclosedAttributes, DisclosureFailure } from './YiviDisclosureDialog';

export type Step = 'start' | 'confirmation' | 'incomeCheck' | 'manual' | 'manualDone' | 'offer';

/** The two tests an atelier can require; each has its own credential. */
export type TestKind = 'cawa' | 'cawaPlus';

export type SessionKind = 'registration' | TestKind;

export interface IRegistration {
    attributes: DisclosedAttributes;
    incomeCheck: IncomeCheck;
}

export interface ITestOutcome {
    result?: string;
    date?: string;
    check: CawaCheck;
}

export type TestOutcomes = { [kind in TestKind]?: ITestOutcome };

/** How the user got to the offer: after the (skipped) payment or through the log in link. */
export type OfferEntry = 'payment' | 'login';

export type Notice = DisclosureFailure | null;
