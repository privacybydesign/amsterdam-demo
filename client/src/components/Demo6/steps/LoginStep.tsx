import React, { useState } from 'react';
import { Alert, Button, Grid, Heading, Paragraph, StandaloneLink } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import { RouterLink } from '../InlineText';
import { demo6Paths } from '../paths';
import StepTitle from '../StepTitle';
import { Notice } from '../types';
import SessionNotice from './SessionNotice';

interface IProps {
    notice: Notice;
    onLoginYivi: () => void;
}

// Logging in to an existing account. Only the Yivi route works in the demo.
const LoginStep: React.FC<IProps> = ({ notice, onLoginYivi }) => {
    const { login } = useContent().demo6;
    const [emailChosen, setEmailChosen] = useState(false);

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell span={{ narrow: 4, medium: 8, wide: 7 }}>
                <div className="ams-mb-l">
                    <StepTitle size="level-2">{login.title}</StepTitle>
                </div>

                <SessionNotice context="login" notice={notice} />

                <div className="ams-prose">
                    <Heading level={2}>{login.heading}</Heading>
                    <Paragraph>{login.intro}</Paragraph>

                    <Heading level={3}>{login.yivi.heading}</Heading>
                    <Paragraph>{login.yivi.body}</Paragraph>
                    <div className="demo6-yivi-button-bar">
                        <img alt="" className="demo6-yivi-logo" src="/assets/yivi_logo.svg" />
                        <Button data-testid="loginYiviButton" onClick={onLoginYivi} type="button">
                            {login.yivi.button}
                        </Button>
                    </div>

                    <Heading level={3}>{login.email.heading}</Heading>
                    <Paragraph>{login.email.body}</Paragraph>
                    <div>
                        <Button
                            data-testid="loginEmailButton"
                            onClick={() => setEmailChosen(true)}
                            type="button"
                            variant="secondary"
                        >
                            {login.email.button}
                        </Button>
                    </div>
                    <div aria-live="polite">
                        {emailChosen && (
                            <Alert
                                data-testid="loginEmailAlert"
                                heading={login.email.notInDemo.heading}
                                headingLevel={4}
                            >
                                <Paragraph>{login.email.notInDemo.body}</Paragraph>
                            </Alert>
                        )}
                    </div>
                </div>
            </Grid.Cell>

            <Grid.Cell as="aside" className="ams-prose" span={{ narrow: 4, medium: 8, wide: 4 }}>
                <Heading level={2}>{login.register.heading}</Heading>
                <Paragraph>{login.register.body}</Paragraph>
                <StandaloneLink href={demo6Paths.registration} linkComponent={RouterLink}>
                    {login.register.link}
                </StandaloneLink>
            </Grid.Cell>
        </Grid>
    );
};

export default LoginStep;
