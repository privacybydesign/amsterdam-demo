import React, { useRef, useState } from 'react';
import {
    ActionGroup,
    Alert,
    Button,
    Column,
    ErrorMessage,
    FieldSet,
    Grid,
    Heading,
    Paragraph,
    Radio
} from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import StepTitle from '../StepTitle';
import IncomeTooHighAlert from './IncomeTooHighAlert';

const ERROR_ID = 'demo6-income-error';

type Choice = 'lower' | 'higher';

interface IProps {
    onSubmit: () => void;
    onBack: () => void;
}

// Option 2 of the registration: declaring the income yourself. The demo only
// shows the income test, the step where filling in differs most from Yivi.
const ManualStep: React.FC<IProps> = ({ onSubmit, onBack }) => {
    const { manual } = useContent().demo6;
    const [choice, setChoice] = useState<Choice | null>(null);
    const [invalid, setInvalid] = useState(false);
    const firstRadio = useRef<HTMLInputElement>(null);

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (choice === null) {
            setInvalid(true);
            firstRadio.current?.focus();
            return;
        }

        onSubmit();
    };

    const radioProps = (value: Choice) => ({
        'aria-required': true,
        checked: choice === value,
        invalid,
        name: 'income',
        onChange: () => {
            setChoice(value);
            setInvalid(false);
        },
        value
    });

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell className="ams-prose" span={{ narrow: 4, medium: 8, wide: 8 }}>
                <StepTitle>{manual.title}</StepTitle>

                <Alert heading={manual.demoNote.heading} headingLevel={2}>
                    <Paragraph>{manual.demoNote.body}</Paragraph>
                </Alert>

                <Heading level={2}>{manual.income.heading}</Heading>
                <Paragraph>{manual.income.body}</Paragraph>

                <form className="ams-gap-l" data-testid="manualForm" noValidate onSubmit={handleSubmit}>
                    <FieldSet
                        aria-describedby={invalid ? ERROR_ID : undefined}
                        aria-required
                        invalid={invalid}
                        legend={manual.income.legend}
                        role="radiogroup"
                    >
                        {invalid && (
                            <ErrorMessage className="ams-mb-s" data-testid="incomeRequiredError" id={ERROR_ID}>
                                {manual.income.required}
                            </ErrorMessage>
                        )}
                        <Column gap="x-small">
                            <Radio {...radioProps('lower')} data-testid="incomeLower" ref={firstRadio}>
                                {manual.income.lower}
                            </Radio>
                            <Radio {...radioProps('higher')} data-testid="incomeHigher">
                                {manual.income.higher}
                            </Radio>
                        </Column>
                    </FieldSet>

                    <div aria-live="polite">{choice === 'higher' && <IncomeTooHighAlert />}</div>

                    <div>
                        <ActionGroup>
                            <Button data-testid="submitManualButton" type="submit">
                                {manual.submit}
                            </Button>
                            <Button data-testid="backButton" onClick={onBack} type="button" variant="secondary">
                                {manual.back}
                            </Button>
                        </ActionGroup>
                    </div>
                </form>
            </Grid.Cell>
        </Grid>
    );
};

export default ManualStep;
