import React, { useId } from 'react';
import {
    ActionGroup,
    Alert,
    Button,
    DescriptionList,
    Grid,
    Heading,
    Icon,
    Paragraph,
    StandaloneLink
} from '@amsterdam/design-system-react';
import { CheckMarkCircleFillIcon } from '@amsterdam/design-system-react-icons';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { CawaCheck } from '../cawaTest';
import { RouterLink } from '../InlineText';
import StepTitle from '../StepTitle';
import { ITestOutcome, Notice, OfferEntry, TestKind, TestOutcomes } from '../types';
import SessionNotice from './SessionNotice';

interface IStudioProps {
    kind: TestKind;
    outcome?: ITestOutcome;
    onRespond: (kind: TestKind) => void;
}

// An example atelier from the offer. Responding to it requires a positive test.
const Studio: React.FC<IStudioProps> = ({ kind, outcome, onRespond }) => {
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
            {outcome?.check !== CawaCheck.POSITIVE && (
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
    entry: OfferEntry;
    notice: Notice;
    tests: TestOutcomes;
    onRespond: (kind: TestKind) => void;
    onRestart: () => void;
}

const OfferStep: React.FC<IProps> = ({ entry, notice, tests, onRespond, onRestart }) => {
    const { offer } = useContent().demo6;
    const kinds: TestKind[] = ['cawa', 'cawaPlus'];

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell span={{ narrow: 4, medium: 8, wide: 8 }}>
                <div className="ams-prose ams-mb-xl">
                    <StepTitle>{offer.title}</StepTitle>
                    <Alert data-testid="offerDemoAlert" heading={offer.demoNote.heading} headingLevel={2}>
                        <Paragraph>
                            {entry === 'payment' ? offer.demoNote.afterPayment : offer.demoNote.afterLogin}
                        </Paragraph>
                    </Alert>
                    <Paragraph>{offer.intro}</Paragraph>
                </div>

                <SessionNotice context="response" notice={notice} />

                <Heading className="ams-mb-m" level={2}>
                    {offer.studios.heading}
                </Heading>
                {kinds.map(kind => (
                    <Studio key={kind} kind={kind} onRespond={onRespond} outcome={tests[kind]} />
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
                <DescriptionList data-testid="testStatus" termsWidth="wide">
                    <Status proven term={offer.status.income} />
                    {kinds.map(kind => (
                        <Status
                            key={kind}
                            proven={tests[kind]?.check === CawaCheck.POSITIVE}
                            term={offer.tests[kind]}
                            validUntil={tests[kind]?.date}
                        />
                    ))}
                </DescriptionList>
            </Grid.Cell>
        </Grid>
    );
};

export default OfferStep;
