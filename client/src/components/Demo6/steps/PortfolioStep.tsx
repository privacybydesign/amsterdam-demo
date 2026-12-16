import React from 'react';
import {
    Alert,
    Breadcrumb,
    Button,
    DescriptionList,
    Grid,
    Heading,
    Icon,
    Paragraph,
    StandaloneLink
} from '@amsterdam/design-system-react';
import { PlusIcon } from '@amsterdam/design-system-react-icons';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { IncomeCheck } from '../incomeThreshold';
import { RouterLink } from '../InlineText';
import { demo6Paths } from '../paths';
import StepTitle from '../StepTitle';
import { IRegistration, Notice, TestOutcomes } from '../types';
import IncomeTooHighAlert from './IncomeTooHighAlert';
import SessionNotice from './SessionNotice';
import TestStatus from './TestStatus';

// The parts of a portfolio and how many items each one takes.
const SECTIONS = [
    ['featured', 1],
    ['ambitions', 1],
    ['productions', 5],
    ['cv', 1],
    ['recognitions', 1],
    ['attachment', 1]
] as const;

interface IProps {
    notice: Notice;
    /** The day up to and including which the income test is valid, as shown; absent without a passed test. */
    incomeValidUntil?: string;
    /** The last income test from this page, when it did not pass. */
    failedIncomeTest?: IRegistration;
    tests: TestOutcomes;
    onTestIncome: () => void;
}

// The portfolio of an account. Filling it is not part of the demo. The income test
// is: it is valid for a year, and an account without a valid one proves its income
// here with Yivi.
const PortfolioStep: React.FC<IProps> = ({ notice, incomeValidUntil, failedIncomeTest, tests, onTestIncome }) => {
    const { portfolio, incomeCheck } = useContent().demo6;
    const { todo, done } = portfolio.income;
    const incomeProven = incomeValidUntil !== undefined;

    return (
        <Grid gapVertical="large" paddingBottom="2x-large" paddingTop="large">
            <Grid.Cell span={{ narrow: 4, medium: 8, wide: 7 }}>
                <Breadcrumb accessibleName={portfolio.breadcrumb.label} className="ams-mb-s">
                    <Breadcrumb.Link href={demo6Paths.registration} linkComponent={RouterLink}>
                        {portfolio.breadcrumb.home}
                    </Breadcrumb.Link>
                    <Breadcrumb.Link href={demo6Paths.portfolio} linkComponent={RouterLink}>
                        {portfolio.title}
                    </Breadcrumb.Link>
                </Breadcrumb>
                <div className="ams-prose ams-mb-l">
                    <StepTitle>{portfolio.title}</StepTitle>
                    <Paragraph size="large">{portfolio.intro}</Paragraph>
                </div>

                <Alert className="ams-mb-l" heading={portfolio.create.heading} headingLevel={2}>
                    <Paragraph>{portfolio.create.body}</Paragraph>
                    <Paragraph>{portfolio.create.demoNote}</Paragraph>
                </Alert>

                <SessionNotice context="income" notice={notice} />

                <div aria-live="polite">
                    {incomeValidUntil !== undefined && (
                        <Alert
                            data-testid="incomeProvenAlert"
                            heading={done.heading}
                            headingLevel={2}
                            severity="success"
                        >
                            <Paragraph>{insertInPlaceholders(done.body, incomeValidUntil)}</Paragraph>
                            <StandaloneLink href={demo6Paths.offer} linkComponent={RouterLink}>
                                {done.link}
                            </StandaloneLink>
                        </Alert>
                    )}
                    {failedIncomeTest?.incomeCheck === IncomeCheck.ABOVE_NORM && (
                        <IncomeTooHighAlert className="ams-mb-m" />
                    )}
                    {failedIncomeTest?.incomeCheck === IncomeCheck.NOT_PROVEN && (
                        <Alert
                            className="ams-mb-m"
                            data-testid="incomeNotProvenAlert"
                            heading={incomeCheck.notProven.heading}
                            headingLevel={2}
                            severity="warning"
                        >
                            <Paragraph>{incomeCheck.notProven.body}</Paragraph>
                            {failedIncomeTest.attributes.incomeThreshold && (
                                <Paragraph>
                                    {insertInPlaceholders(
                                        incomeCheck.shared,
                                        failedIncomeTest.attributes.incomeThreshold
                                    )}
                                </Paragraph>
                            )}
                        </Alert>
                    )}
                </div>

                {!incomeProven && !failedIncomeTest && (
                    <Alert data-testid="incomeTodoAlert" heading={todo.heading} headingLevel={2} severity="warning">
                        <Paragraph>{todo.body}</Paragraph>
                        <Paragraph className="ams-mb-m">{todo.yivi}</Paragraph>
                        <div className="ams-mb-m">
                            <Button data-testid="incomeTestButton" onClick={onTestIncome} type="button">
                                {todo.button}
                            </Button>
                        </div>
                        <Paragraph size="small">{todo.demoNote}</Paragraph>
                    </Alert>
                )}
                {!incomeProven && failedIncomeTest && (
                    <div>
                        <Button data-testid="incomeTestButton" onClick={onTestIncome} type="button">
                            {todo.retry}
                        </Button>
                    </div>
                )}
            </Grid.Cell>

            <Grid.Cell
                as="aside"
                className="ams-prose"
                span={{ narrow: 4, medium: 8, wide: 4 }}
                start={{ narrow: 1, medium: 1, wide: 9 }}
            >
                <Heading level={2} size="level-3">
                    {portfolio.status.profile}
                </Heading>
                <DescriptionList termsWidth="wide">
                    <DescriptionList.Term>{portfolio.title}</DescriptionList.Term>
                    <DescriptionList.Description>{portfolio.status.empty}</DescriptionList.Description>
                </DescriptionList>
                <Heading level={2} size="level-3">
                    {portfolio.status.tests}
                </Heading>
                <TestStatus incomeValidUntil={incomeValidUntil} tests={tests} />
            </Grid.Cell>

            <Grid.Cell span="all">
                {SECTIONS.map(([section, count]) => (
                    <section className="ams-mb-l" key={section}>
                        <Heading className="ams-mb-m" level={2} size="level-4">
                            {portfolio.sections[section]}
                        </Heading>
                        {Array.from({ length: count }, (_, index) => (
                            // Not a control: the demo has no portfolio to fill.
                            <div className="demo6-portfolio-placeholder" key={index}>
                                <span className="demo6-portfolio-placeholder-label">
                                    <Icon svg={PlusIcon} />
                                    {portfolio.add}
                                    {count > 1 &&
                                        ` ${insertInPlaceholders(portfolio.addOf, [`${index + 1}`, `${count}`])}`}
                                </span>
                            </div>
                        ))}
                    </section>
                ))}
            </Grid.Cell>
        </Grid>
    );
};

export default PortfolioStep;
