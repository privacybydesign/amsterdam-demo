import React from 'react';
import { Alert, Heading, Paragraph } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';

interface IProps {
    className?: string;
}

// Explains what applies when the income is higher than the norm.
const IncomeTooHighAlert: React.FC<IProps> = ({ className }) => {
    const { tooHigh } = useContent().demo6.incomeCheck;

    return (
        <Alert
            className={className}
            data-testid="incomeTooHighAlert"
            heading={tooHigh.heading}
            headingLevel={2}
            severity="warning"
        >
            <Heading level={3} size="level-4">
                {tooHigh.studiosHeading}
            </Heading>
            <Paragraph>{tooHigh.studiosBody}</Paragraph>
            <Heading level={3} size="level-4">
                {tooHigh.housingHeading}
            </Heading>
            <Paragraph>{tooHigh.housingBody}</Paragraph>
        </Alert>
    );
};

export default IncomeTooHighAlert;
