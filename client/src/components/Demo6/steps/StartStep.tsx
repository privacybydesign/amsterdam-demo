import React from 'react';
import {
    Accordion,
    Alert,
    Button,
    Field,
    Grid,
    Heading,
    Label,
    Paragraph,
    Select,
    StandaloneLink,
    UnorderedList
} from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import InlineText, { LinkButton } from '../InlineText';
import StepTitle from '../StepTitle';
import { Notice } from '../types';
import SessionNotice from './SessionNotice';

const CREDENTIAL_SOURCE_ID = 'demo6-credential-source';

interface IProps {
    notice: Notice;
    /** Outside production the user can choose between demo and real credentials. */
    showCredentialSource: boolean;
    useDemoCredentials: boolean;
    onUseDemoCredentialsChange: (useDemoCredentials: boolean) => void;
    onStartYivi: () => void;
    onStartManual: () => void;
    onLogin: () => void;
}

const StartStep: React.FC<IProps> = ({
    notice,
    showCredentialSource,
    useDemoCredentials,
    onUseDemoCredentialsChange,
    onStartYivi,
    onStartManual,
    onLogin
}) => {
    const { demoAlert, start } = useContent().demo6;
    const whySections = [start.why.personal, start.why.contact, start.why.income];

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell span="all">
                <StepTitle>{start.title}</StepTitle>
            </Grid.Cell>

            <Grid.Cell span={{ narrow: 4, medium: 8, wide: 8 }}>
                <Alert className="ams-mb-l" data-testid="demoAlert" heading={demoAlert.heading} headingLevel={2}>
                    <Paragraph>{demoAlert.body}</Paragraph>
                    <UnorderedList>
                        {demoAlert.requirements.map(requirement => (
                            <UnorderedList.Item key={requirement}>
                                <InlineText text={requirement} />
                            </UnorderedList.Item>
                        ))}
                    </UnorderedList>
                    {showCredentialSource && (
                        <Field>
                            <Label htmlFor={CREDENTIAL_SOURCE_ID}>{demoAlert.credentialSource}</Label>
                            <Select
                                data-testid="credentialSource"
                                id={CREDENTIAL_SOURCE_ID}
                                onChange={event => onUseDemoCredentialsChange(event.target.value === 'demo')}
                                value={useDemoCredentials ? 'demo' : 'production'}
                            >
                                <Select.Option value="demo">{demoAlert.credentialSourceDemo}</Select.Option>
                                <Select.Option value="production">{demoAlert.credentialSourceProduction}</Select.Option>
                            </Select>
                        </Field>
                    )}
                </Alert>

                <SessionNotice context="registration" notice={notice} />

                <div className="ams-prose">
                    <Heading level={2}>{start.how.heading}</Heading>
                    <Paragraph>{start.how.body}</Paragraph>

                    <Heading level={2}>{start.costs.heading}</Heading>
                    <Paragraph>{start.costs.body}</Paragraph>

                    <Heading level={2}>{start.register.heading}</Heading>
                    <Paragraph>{start.register.body}</Paragraph>

                    <Accordion headingLevel={3}>
                        <Accordion.Section label={start.why.title}>
                            <div className="ams-prose">
                                {whySections.map(section => (
                                    <React.Fragment key={section.heading}>
                                        <Heading level={4}>{section.heading}</Heading>
                                        {section.body.map(paragraph => (
                                            <Paragraph key={paragraph}>{paragraph}</Paragraph>
                                        ))}
                                    </React.Fragment>
                                ))}
                            </div>
                        </Accordion.Section>
                    </Accordion>

                    <Heading level={3}>{start.optionYivi.heading}</Heading>
                    <Paragraph>{start.optionYivi.body}</Paragraph>
                    <Paragraph>
                        <strong>{start.optionYivi.minimisation}</strong>
                    </Paragraph>
                    <img alt="" className="demo6-yivi-logo" src="/assets/yivi_logo.svg" />
                    <div>
                        <Button data-testid="startYiviButton" onClick={onStartYivi} type="button">
                            {start.optionYivi.button}
                        </Button>
                    </div>
                    <Paragraph size="small">
                        <InlineText text={start.optionYivi.noYivi} />
                    </Paragraph>

                    <Heading level={3}>{start.optionManual.heading}</Heading>
                    <Paragraph>{start.optionManual.body}</Paragraph>
                    <div>
                        <Button
                            data-testid="startManualButton"
                            onClick={onStartManual}
                            type="button"
                            variant="secondary"
                        >
                            {start.optionManual.button}
                        </Button>
                    </div>
                </div>
            </Grid.Cell>

            <Grid.Cell as="aside" className="ams-prose" span={{ narrow: 4, medium: 8, wide: 4 }}>
                <Heading level={2}>{start.login.heading}</Heading>
                <Paragraph>{start.login.body}</Paragraph>
                {/* The demo has no accounts: logging in continues to the offer straight away. */}
                <StandaloneLink data-testid="loginButton" linkComponent={LinkButton} onClick={onLogin}>
                    {start.login.link}
                </StandaloneLink>
            </Grid.Cell>
        </Grid>
    );
};

export default StartStep;
