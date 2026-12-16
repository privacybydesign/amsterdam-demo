import React from 'react';
import { DescriptionList, Icon } from '@amsterdam/design-system-react';
import { CheckMarkCircleFillIcon } from '@amsterdam/design-system-react-icons';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { CawaCheck } from '../cawaTest';
import { TestKind, TestOutcomes } from '../types';

export const TEST_KINDS: TestKind[] = ['cawa', 'cawaPlus'];

interface IStatusProps {
    term: string;
    proven: boolean;
    validUntil?: string;
}

const Status: React.FC<IStatusProps> = ({ term, proven, validUntil }) => {
    const { status } = useContent().demo6.offer;
    const provenText = validUntil ? insertInPlaceholders(status.provenUntil, validUntil) : status.proven;

    return (
        <>
            <DescriptionList.Term>{term}</DescriptionList.Term>
            <DescriptionList.Description>
                {proven && <Icon className="demo6-status-icon" svg={CheckMarkCircleFillIcon} />}{' '}
                {proven ? provenText : status.notProven}
            </DescriptionList.Description>
        </>
    );
};

interface IProps {
    /** The day up to and including which the income test is valid, as shown; absent without a passed test. */
    incomeValidUntil?: string;
    tests: TestOutcomes;
}

// What the user has proven so far: the income test and the two CAWA tests.
const TestStatus: React.FC<IProps> = ({ incomeValidUntil, tests }) => {
    const { status, tests: testNames } = useContent().demo6.offer;

    return (
        <DescriptionList data-testid="testStatus" termsWidth="wide">
            <Status proven={incomeValidUntil !== undefined} term={status.income} validUntil={incomeValidUntil} />
            {TEST_KINDS.map(kind => (
                <Status
                    key={kind}
                    proven={tests[kind]?.check === CawaCheck.POSITIVE}
                    term={testNames[kind]}
                    validUntil={tests[kind]?.date}
                />
            ))}
        </DescriptionList>
    );
};

export default TestStatus;
