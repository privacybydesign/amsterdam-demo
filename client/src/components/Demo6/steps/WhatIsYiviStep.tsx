import React from 'react';
import {
    Grid,
    Heading,
    Image,
    Paragraph,
    Spotlight,
    StandaloneLink,
    UnorderedList
} from '@amsterdam/design-system-react';
import { ChevronBackwardIcon } from '@amsterdam/design-system-react-icons';
import { useContent } from '@services/ContentProvider';
import InlineText, { RouterLink } from '../InlineText';
import { demo6Paths } from '../paths';
import StepTitle from '../StepTitle';

const TEXT_COLUMN = { span: { narrow: 4, medium: 8, wide: 8 }, start: { narrow: 1, medium: 1, wide: 3 } } as const;

// Explains what Yivi is, for people who have not used it before.
const WhatIsYiviStep: React.FC = () => {
    const { whatIsYivi } = useContent().demo6;
    const { what, differences, more } = whatIsYivi;

    return (
        <>
            <Grid paddingBottom="x-large" paddingTop="large">
                <Grid.Cell {...TEXT_COLUMN}>
                    <StandaloneLink
                        className="ams-mb-l"
                        href={demo6Paths.registration}
                        icon={ChevronBackwardIcon}
                        linkComponent={RouterLink}
                    >
                        {whatIsYivi.back}
                    </StandaloneLink>
                    <StepTitle>{whatIsYivi.title}</StepTitle>
                </Grid.Cell>
            </Grid>

            <div className="demo6-what-is-yivi-hero">
                <Grid>
                    <Grid.Cell span={{ narrow: 4, medium: 8, wide: 10 }} start={{ narrow: 1, medium: 1, wide: 2 }}>
                        <Image
                            alt={whatIsYivi.imageAlt}
                            aspectRatio="16:9"
                            sizes="(max-width: 600px) 290px, 940px"
                            src="/assets/home-940.jpg"
                            srcSet="/assets/home-290.jpg 290w, /assets/home-940.jpg 940w"
                        />
                    </Grid.Cell>
                </Grid>
                <Spotlight color="magenta">
                    <Grid paddingBottom="2x-large">
                        <Grid.Cell {...TEXT_COLUMN}>
                            <Paragraph color="inverse" size="large">
                                {whatIsYivi.intro}
                            </Paragraph>
                        </Grid.Cell>
                    </Grid>
                </Spotlight>
            </div>

            <Grid className="demo6-what-is-yivi-content" gapVertical="large" paddingVertical="2x-large">
                <Grid.Cell className="ams-prose" {...TEXT_COLUMN}>
                    <Heading level={2}>{what.heading}</Heading>
                    {what.body.map(paragraph => (
                        <Paragraph key={paragraph} size="large">
                            {paragraph}
                        </Paragraph>
                    ))}
                    <StandaloneLink href={what.videoUrl}>{what.video}</StandaloneLink>
                </Grid.Cell>

                <Grid.Cell className="ams-prose" {...TEXT_COLUMN}>
                    <Heading level={2}>{differences.heading}</Heading>
                    <Paragraph size="large">{differences.intro}</Paragraph>
                    <UnorderedList>
                        {differences.items.map(item => (
                            <UnorderedList.Item key={item}>{item}</UnorderedList.Item>
                        ))}
                    </UnorderedList>
                </Grid.Cell>

                <Grid.Cell className="ams-prose" {...TEXT_COLUMN}>
                    <Heading level={2}>{more.heading}</Heading>
                    <Paragraph size="large">
                        <InlineText text={more.body} />
                    </Paragraph>
                </Grid.Cell>
            </Grid>
        </>
    );
};

export default WhatIsYiviStep;
