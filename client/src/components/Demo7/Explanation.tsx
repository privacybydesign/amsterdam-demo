import React from 'react';
import { Heading, OrderedList, Paragraph } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';

interface IProps {
    headingLevel: 2 | 3;
}

// How voting with an anonymous voting card works, and why it is anonymous.
const Explanation: React.FC<IProps> = ({ headingLevel }) => {
    const { how, why } = useContent().demo7.explanation;

    return (
        <div className="ams-prose">
            <Heading level={headingLevel}>{how.heading}</Heading>
            <OrderedList>
                {how.steps.map(step => (
                    <OrderedList.Item key={step.title}>
                        <strong>{step.title}</strong> {step.body}
                    </OrderedList.Item>
                ))}
            </OrderedList>
            <Heading level={headingLevel}>{why.heading}</Heading>
            {why.body.map(paragraph => (
                <Paragraph key={paragraph}>{paragraph}</Paragraph>
            ))}
        </div>
    );
};

export default Explanation;
