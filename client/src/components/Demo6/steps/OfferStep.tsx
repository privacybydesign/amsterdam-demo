import React, { useId } from 'react';
import { ActionGroup, Alert, Button, Grid, Heading, Paragraph, StandaloneLink } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { CawaCheck } from '../cawaTest';
import { RouterLink } from '../InlineText';
import { demo6Paths } from '../paths';
import StepTitle from '../StepTitle';
import { ITestOutcome, Notice, TestKind, TestOutcomes } from '../types';
import SessionNotice from './SessionNotice';
import TestStatus, { TEST_KINDS } from './TestStatus';

interface IStudioProps {
    kind: TestKind;
    outcome?: ITestOutcome;
    /** Responding takes a tested income. */
    canRespond: boolean;
    onRespond: (kind: TestKind) => void;
}

// An example atelier from the offer. Responding to it requires a positive test.
const Studio: React.FC<IStudioProps> = ({ kind, outcome, canRespond, onRespond }) => {
    const { studios, result, tests } = useContent().demo6.offer;
    const headingId = useId();
    const testName = tests[kind];

    return (
        <section aria-labelledby={headingId} className="ams-prose ams-mb-xl">
            <Heading id={headingId} level={3}>
                {studios[kind].heading}
            </Heading>
            <Paragraph>
                {studios[kind].requirement} {studios.portfolio}
            </Paragraph>

            <div aria-live="polite">
                {outcome?.check === CawaCheck.POSITIVE && (
                    <Alert
                        data-testid={`responseReceivedAlert-${kind}`}
                        heading={result.success.heading}
                        headingLevel={4}
                        severity="success"
                    >
                        <Paragraph>
                            {insertInPlaceholders(result.success.body, testName)}
                            {outcome.date && ` ${insertInPlaceholders(result.success.validUntil, outcome.date)}`}
                        </Paragraph>
                        <Paragraph>{result.success.notSent}</Paragraph>
                    </Alert>
                )}
                {outcome?.check === CawaCheck.NEGATIVE && (
                    <Alert
                        data-testid={`responseNotPossibleAlert-${kind}`}
                        heading={result.negative.heading}
                        headingLevel={4}
                        severity="warning"
                    >
                        <Paragraph>
                            {outcome.result
                                ? insertInPlaceholders(result.negative.body, [testName, outcome.result])
                                : insertInPlaceholders(result.negative.bodyNoResult, testName)}
                        </Paragraph>
                    </Alert>
                )}
                {outcome?.check === CawaCheck.EXPIRED && (
                    <Alert
                        data-testid={`testExpiredAlert-${kind}`}
                        heading={result.expired.heading}
                        headingLevel={4}
                        severity="warning"
                    >
                        <Paragraph>
                            {insertInPlaceholders(result.expired.body, [testName, outcome.date ?? ''])}
                        </Paragraph>
                    </Alert>
                )}
            </div>

            {/* Once the response is in there is nothing left to do for this atelier. */}
            {canRespond && outcome?.check !== CawaCheck.POSITIVE && (
                <div>
                    <Button
                        aria-describedby={headingId}
                        data-testid={`respondButton-${kind}`}
                        onClick={() => onRespond(kind)}
                        type="button"
                    >
                        {studios.button}
                    </Button>
                </div>
            )}
        </section>
    );
};

interface IProps {
    notice: Notice;
    tests: TestOutcomes;
    /** The day up to and including which the income test is valid, as shown; absent without a passed test. */
    incomeValidUntil?: string;
    /** The user came here from the registration, where the payment is skipped. */
    paymentSkipped: boolean;
    onRespond: (kind: TestKind) => void;
    onRestart: () => void;
}

const OfferStep: React.FC<IProps> = ({ notice, tests, incomeValidUntil, paymentSkipped, onRespond, onRestart }) => {
    const { offer } = useContent().demo6;
    const incomeProven = incomeValidUntil !== undefined;

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell span={{ narrow: 4, medium: 8, wide: 8 }}>
                <div className="ams-prose ams-mb-xl">
                    <StepTitle>{offer.title}</StepTitle>
                    {paymentSkipped && (
                        <Alert data-testid="offerDemoAlert" heading={offer.demoNote.heading} headingLevel={2}>
                            <Paragraph>{offer.demoNote.afterPayment}</Paragraph>
                        </Alert>
                    )}
                    {!incomeProven && (
                        <Alert
                            data-testid="incomeRequiredAlert"
                            heading={offer.incomeRequired.heading}
                            headingLevel={2}
                            severity="warning"
                        >
                            <Paragraph>{offer.incomeRequired.body}</Paragraph>
                            <StandaloneLink href={demo6Paths.portfolio} linkComponent={RouterLink}>
                                {offer.incomeRequired.link}
                            </StandaloneLink>
                        </Alert>
                    )}
                    <Paragraph>{offer.intro}</Paragraph>
                </div>

                <SessionNotice context="response" notice={notice} />

                <Heading className="ams-mb-m" level={2}>
                    {offer.studios.heading}
                </Heading>
                {TEST_KINDS.map(kind => (
                    <Studio
                        canRespond={incomeProven}
                        key={kind}
                        kind={kind}
                        onRespond={onRespond}
                        outcome={tests[kind]}
                    />
                ))}

                <ActionGroup>
                    <Button data-testid="restartButton" onClick={onRestart} type="button" variant="secondary">
                        {offer.restart}
                    </Button>
                    <StandaloneLink href="/" linkComponent={RouterLink}>
                        {offer.otherDemos}
                    </StandaloneLink>
                </ActionGroup>
            </Grid.Cell>

            <Grid.Cell as="aside" className="ams-prose" span={{ narrow: 4, medium: 8, wide: 4 }}>
                <Heading level={2}>{offer.status.heading}</Heading>
                <TestStatus incomeValidUntil={incomeValidUntil} tests={tests} />
            </Grid.Cell>
        </Grid>
    );
};

export default OfferStep;
