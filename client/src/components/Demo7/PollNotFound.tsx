import React from 'react';
import { Grid, Heading, Paragraph, StandaloneLink } from '@amsterdam/design-system-react';
import { RouterLink } from '@components/Demo6/InlineText';
import { useContent } from '@services/ContentProvider';
import { DEMO7_PATH } from './paths';

interface IProps {
    /** The poll exists for all we know, but the server could not be reached. */
    unreachable?: boolean;
}

// Shown instead of a poll that the server does not know (any more).
const PollNotFound: React.FC<IProps> = ({ unreachable }) => {
    const { notFound, unreachable: unreachableContent } = useContent().demo7;
    const { heading, body } = unreachable ? unreachableContent : notFound;

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell className="ams-prose" span={{ narrow: 4, medium: 6, wide: 7 }}>
                <Heading data-testid={unreachable ? 'pollUnreachable' : 'pollNotFound'} level={1}>
                    {heading}
                </Heading>
                <Paragraph>{body}</Paragraph>
                {!unreachable && (
                    <StandaloneLink href={DEMO7_PATH} linkComponent={RouterLink}>
                        {notFound.link}
                    </StandaloneLink>
                )}
            </Grid.Cell>
        </Grid>
    );
};

export default PollNotFound;
