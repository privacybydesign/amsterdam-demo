import React from 'react';
import { Alert, Button, Grid, Paragraph } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { IncomeCheck } from '../incomeThreshold';
import InlineText from '../InlineText';
import StepTitle from '../StepTitle';
import { IRegistration } from '../types';
import IncomeTooHighAlert from './IncomeTooHighAlert';

interface IProps {
    registration: IRegistration;
    onRetry: () => void;
}

// Shown when the disclosed income threshold does not prove an income below the norm.
const IncomeCheckStep: React.FC<IProps> = ({ registration, onRetry }) => {
    const { incomeCheck } = useContent().demo6;
    const { incomeThreshold } = registration.attributes;
    const aboveNorm = registration.incomeCheck === IncomeCheck.ABOVE_NORM;

    const shared = (): string => {
        if (aboveNorm) {
            return incomeCheck.sharedAbove;
        }

        // Something other than yes or no: show it, so it is clear what was shared.
        return incomeThreshold ? insertInPlaceholders(incomeCheck.shared, incomeThreshold) : incomeCheck.sharedNothing;
    };

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell className="ams-prose" span={{ narrow: 4, medium: 8, wide: 8 }}>
                <StepTitle>{incomeCheck.title}</StepTitle>

                {aboveNorm ? (
                    <IncomeTooHighAlert />
                ) : (
                    <Alert
                        data-testid="incomeNotProvenAlert"
                        heading={incomeCheck.notProven.heading}
                        headingLevel={2}
                        severity="warning"
                    >
                        <Paragraph>{incomeCheck.notProven.body}</Paragraph>
                    </Alert>
                )}

                <Paragraph data-testid="sharedIncomeThreshold">{shared()}</Paragraph>
                <Paragraph>
                    <InlineText text={incomeCheck.demoHint} />
                </Paragraph>
                <div>
                    <Button data-testid="retryButton" onClick={onRetry} type="button">
                        {incomeCheck.button}
                    </Button>
                </div>
            </Grid.Cell>
        </Grid>
    );
};

export default IncomeCheckStep;
