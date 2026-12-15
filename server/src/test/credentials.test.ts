import { CredentialSet, CredentialSetFunction, IAttributeRequest, IDemoCredentials } from '@typedefs/index';
import { demoCredentials18, demoCredentials65 } from '@api/demo1';
import { demoCredentials as demo2Credentials } from '@api/demo2';
import { demoCredentials as demo3Credentials } from '@api/demo3';
import { demoCredentials as demo4Credentials } from '@api/demo4';
import { demoCredentials as demo5Credentials } from '@api/demo5';
import {
    registrationCredentials as demo6RegistrationCredentials,
    loginCredentials as demo6LoginCredentials,
    incomeCredentials as demo6IncomeCredentials,
    cawaCredentials as demo6CawaCredentials,
    cawaPlusCredentials as demo6CawaPlusCredentials
} from '@api/demo6';

/**
 * The IRMA disclose structure is a conjunction of disjunctions: the outer array
 * is a conjunction (every entry must be satisfied), each entry is a disjunction
 * (one of its options is chosen), and each option is a list of attribute ids.
 *
 * A "duplicate disclosure option" is the same option listed twice within one
 * disjunction — a copy-paste leftover that makes the chooser show the same
 * option multiple times. See issue #26 (demo1 18+ listed passport.over18 and
 * idcard.over18 twice).
 */
type Option = string[];
type Disjunction = Option[];

// demo5 (and the PRODUCTION blocks of demo1) build their credential set from a
// function; resolve those by asking for every available attribute.
const resolve = (set: CredentialSet | CredentialSetFunction): Disjunction[] => {
    const resolved = typeof set === 'function' ? set({ mobileNumber: true, email: true }) : set;
    return resolved as unknown as Disjunction[];
};

const findDuplicateOptions = (credentialSet: Disjunction[]): string[] => {
    const duplicates: string[] = [];
    for (const disjunction of credentialSet) {
        const seen = new Set<string>();
        for (const option of disjunction) {
            const key = JSON.stringify(option);
            if (seen.has(key)) {
                duplicates.push(key);
            } else {
                seen.add(key);
            }
        }
    }
    return duplicates;
};

const credentialSets: Array<[string, IDemoCredentials]> = [
    ['demo1 (18+)', demoCredentials18],
    ['demo1 (65+)', demoCredentials65],
    ['demo2', demo2Credentials],
    ['demo3', demo3Credentials],
    ['demo4', demo4Credentials],
    ['demo5', demo5Credentials],
    ['demo6 (registration)', demo6RegistrationCredentials],
    ['demo6 (login)', demo6LoginCredentials],
    ['demo6 (income test)', demo6IncomeCredentials],
    ['demo6 (CAWA test)', demo6CawaCredentials],
    ['demo6 (CAWA plus test)', demo6CawaPlusCredentials]
];

describe('demo credential sets contain no duplicate disclosure options', () => {
    describe.each(credentialSets)('%s', (_name, credentials) => {
        it('has no duplicate options in the DEMO set', () => {
            expect(findDuplicateOptions(resolve(credentials.DEMO))).toEqual([]);
        });

        it('has no duplicate options in the PRODUCTION set', () => {
            expect(findDuplicateOptions(resolve(credentials.PRODUCTION))).toEqual([]);
        });
    });

    // Explicit regression for issue #25: the demo5 DEMO mobilenumber request must
    // use the `sidn-pbdf` issuer (matching demo4's DEMO set and demo5's own
    // PRODUCTION set), not the non-existent `irma-demo.pbdf` issuer.
    it('requests demo5 DEMO mobilenumber under the sidn-pbdf issuer (regression for #25)', () => {
        const flatOptions = (set: IDemoCredentials['DEMO']) => resolve(set).flat(2) as unknown as string[];

        expect(flatOptions(demo5Credentials.DEMO)).toContain('irma-demo.sidn-pbdf.mobilenumber.mobilenumber');
        expect(flatOptions(demo5Credentials.DEMO)).not.toContain('irma-demo.pbdf.mobilenumber.mobilenumber');
        // Consistent with demo4's DEMO set.
        expect(flatOptions(demo4Credentials.DEMO)).toContain('irma-demo.sidn-pbdf.mobilenumber.mobilenumber');
    });

    // Explicit regression for issue #26: the 18+ DEMO disjunction must list each
    // over18 option exactly once.
    it('lists each demo1 18+ over18 option exactly once (regression for #26)', () => {
        const [disjunction] = resolve(demoCredentials18.DEMO);
        const occurrences = (id: string) =>
            disjunction.filter(option => JSON.stringify(option) === JSON.stringify([id])).length;

        expect(occurrences('pbdf.pilot-amsterdam.passport.over18')).toBe(1);
        expect(occurrences('pbdf.pilot-amsterdam.idcard.over18')).toBe(1);
    });

    // Data minimisation in demo6: proving that the income is below the norm must
    // not disclose the income itself, so only the threshold attribute is requested.
    it('requests the income threshold in demo6 and never the income itself', () => {
        const requested = (set: IDemoCredentials['DEMO']) =>
            (resolve(set).flat(2) as unknown as (string | IAttributeRequest)[]).map(attribute =>
                typeof attribute === 'string' ? { type: attribute } : attribute
            );

        for (const { DEMO, PRODUCTION } of [demo6RegistrationCredentials, demo6IncomeCredentials]) {
            for (const set of [DEMO, PRODUCTION]) {
                const ids = requested(set).map(attribute => attribute.type);
                expect(ids).toContain('irma-demo.amsterdam.incomeStatement.incomeThreshold');
                expect(ids).not.toContain('irma-demo.amsterdam.incomeStatement.income');
            }
        }
    });

    // Logging in must not take more than the user name of the account.
    it('requests only the e-mail address to log in to demo6', () => {
        expect(demo6LoginCredentials.DEMO).toEqual([[['irma-demo.sidn-pbdf.email.email']]]);
        expect(demo6LoginCredentials.PRODUCTION).toEqual([[['pbdf.sidn-pbdf.email.email']]]);
    });

    // The threshold is optional in the scheme. Without `notNull` the Yivi app offers an
    // income statement in which it is empty and then fails the session.
    it('only accepts an income statement in demo6 that has the income threshold filled in', () => {
        for (const { DEMO, PRODUCTION } of [demo6RegistrationCredentials, demo6IncomeCredentials]) {
            for (const set of [DEMO, PRODUCTION]) {
                expect(resolve(set).flat(2)).toContainEqual({
                    type: 'irma-demo.amsterdam.incomeStatement.incomeThreshold',
                    notNull: true
                });
            }
        }
    });
});
