import React from 'react';
import { Alert, Button, DescriptionList, Grid, Heading, OrderedList, Paragraph } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import StepTitle from '../StepTitle';
import { IRegistration } from '../types';

interface IProps {
    registration: IRegistration;
    onPay: () => void;
}

const ConfirmationStep: React.FC<IProps> = ({ registration, onPay }) => {
    const { confirmation } = useContent().demo6;
    const { shared, payment } = confirmation;
    const { fullname, email, mobilenumber, year } = registration.attributes;

    // This step is only reached with an income below the threshold. The credential
    // says yes or no; which threshold that is about is known here, not disclosed.
    const income = year ? insertInPlaceholders(shared.incomeYear, [shared.incomeBelow, year]) : shared.incomeBelow;
    const sharedDetails: Array<[string, string | undefined]> = [
        [shared.name, fullname],
        [shared.email, email],
        [shared.phone, mobilenumber],
        [shared.income, income]
    ];

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell className="ams-prose" span={{ narrow: 4, medium: 8, wide: 8 }}>
                <StepTitle>{confirmation.title}</StepTitle>

                <Alert
                    data-testid="registrationReceivedAlert"
                    heading={confirmation.alert.heading}
                    headingLevel={2}
                    severity="success"
                >
                    <Paragraph>{confirmation.alert.body}</Paragraph>
                </Alert>

                <Heading level={2}>{shared.heading}</Heading>
                <DescriptionList data-testid="sharedDetails" termsWidth="medium">
                    {sharedDetails.map(
                        ([term, description]) =>
                            description && (
                                <React.Fragment key={term}>
                                    <DescriptionList.Term>{term}</DescriptionList.Term>
                                    <DescriptionList.Description>{description}</DescriptionList.Description>
                                </React.Fragment>
                            )
                    )}
                </DescriptionList>
                <Paragraph>{shared.notShared}</Paragraph>
                <Paragraph>{shared.notStored}</Paragraph>

                <Heading level={2}>{payment.heading}</Heading>
                <Paragraph>{payment.body}</Paragraph>
                <OrderedList>
                    {payment.steps.map(step => (
                        <OrderedList.Item key={step}>{step}</OrderedList.Item>
                    ))}
                </OrderedList>
                <Paragraph>{payment.warning}</Paragraph>
                <div>
                    <Button data-testid="payButton" onClick={onPay} type="button">
                        {payment.button}
                    </Button>
                </div>
                <Paragraph size="small">{payment.demoNote}</Paragraph>
            </Grid.Cell>
        </Grid>
    );
};

export default ConfirmationStep;
