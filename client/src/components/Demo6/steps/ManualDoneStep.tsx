import React from 'react';
import { Alert, Button, Grid, Heading, Paragraph, UnorderedList } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import StepTitle from '../StepTitle';

interface IProps {
    onTryYivi: () => void;
}

const ManualDoneStep: React.FC<IProps> = ({ onTryYivi }) => {
    const { manualDone } = useContent().demo6;

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell className="ams-prose" span={{ narrow: 4, medium: 8, wide: 8 }}>
                <StepTitle>{manualDone.title}</StepTitle>

                <Alert data-testid="manualReceivedAlert" heading={manualDone.alert.heading} headingLevel={2}>
                    <Paragraph>{manualDone.alert.body}</Paragraph>
                </Alert>

                <Heading level={2}>{manualDone.difference.heading}</Heading>
                <UnorderedList>
                    {manualDone.difference.items.map(item => (
                        <UnorderedList.Item key={item}>{item}</UnorderedList.Item>
                    ))}
                </UnorderedList>
                <Paragraph>{manualDone.notStored}</Paragraph>
                <div>
                    <Button data-testid="tryYiviButton" onClick={onTryYivi} type="button">
                        {manualDone.button}
                    </Button>
                </div>
            </Grid.Cell>
        </Grid>
    );
};

export default ManualDoneStep;
