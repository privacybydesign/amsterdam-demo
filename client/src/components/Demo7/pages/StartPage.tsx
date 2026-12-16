import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Alert,
    Button,
    ErrorMessage,
    Field,
    FieldSet,
    Grid,
    Heading,
    Label,
    Paragraph,
    TextInput
} from '@amsterdam/design-system-react';
import { useContent, useCurrentLanguage } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { createPoll } from '../api';
import Explanation from '../Explanation';
import { screenPath } from '../paths';
import { updatePollMemory } from '../storage';

// The same limits as the server (see server/src/services/polls.ts).
export const QUESTION_LENGTH = 120;
export const OPTION_LENGTH = 60;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;

const QUESTION_ID = 'demo7-question';
const QUESTION_ERROR_ID = 'demo7-question-error';
const OPTIONS_ERROR_ID = 'demo7-options-error';
const optionId = (index: number): string => `demo7-option-${index}`;

// The page on which a presenter starts a poll.
const StartPage: React.FC = () => {
    const { start, demoAlert } = useContent().demo7;
    const language = useCurrentLanguage();
    const navigate = useNavigate();

    const [question, setQuestion] = useState<string>(start.form.exampleQuestion);
    const [options, setOptions] = useState<string[]>(start.form.exampleOptions);
    const [invalid, setInvalid] = useState({ question: false, options: false });
    const [submitting, setSubmitting] = useState(false);
    const [failed, setFailed] = useState(false);

    const setOption = (index: number, value: string) =>
        setOptions(current => current.map((option, at) => (at === index ? value : option)));

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();

        const cleanQuestion = question.trim();
        // Fields that were left empty are not answers.
        const cleanOptions = options.map(option => option.trim()).filter(option => option !== '');
        const problems = {
            question: cleanQuestion === '',
            options: cleanOptions.length < MIN_OPTIONS || new Set(cleanOptions).size !== cleanOptions.length
        };
        setInvalid(problems);
        if (problems.question || problems.options) {
            document.getElementById(problems.question ? QUESTION_ID : optionId(0))?.focus();
            return;
        }

        setSubmitting(true);
        setFailed(false);
        try {
            const { poll, adminToken } = await createPoll({ question: cleanQuestion, options: cleanOptions, language });
            // This browser may open and close the poll.
            updatePollMemory(poll.id, { adminToken });
            navigate(screenPath(poll.id));
        } catch (e) {
            setFailed(true);
            setSubmitting(false);
        }
    };

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell span="all">
                <Heading level={1}>{start.title}</Heading>
            </Grid.Cell>

            <Grid.Cell span={{ narrow: 4, medium: 8, wide: 7 }}>
                <Paragraph className="ams-mb-l" size="large">
                    {start.intro}
                </Paragraph>

                <Alert className="ams-mb-l" data-testid="demoAlert" heading={demoAlert.heading} headingLevel={2}>
                    <Paragraph>{demoAlert.body}</Paragraph>
                </Alert>

                <Heading className="ams-mb-m" level={2}>
                    {start.form.heading}
                </Heading>
                <form className="demo7-form" noValidate onSubmit={submit}>
                    <Field invalid={invalid.question}>
                        <Label htmlFor={QUESTION_ID}>{start.form.question}</Label>
                        {invalid.question && (
                            <ErrorMessage id={QUESTION_ERROR_ID} prefix={start.form.errorPrefix}>
                                {start.form.questionMissing}
                            </ErrorMessage>
                        )}
                        <TextInput
                            aria-describedby={invalid.question ? QUESTION_ERROR_ID : undefined}
                            data-testid="questionInput"
                            id={QUESTION_ID}
                            invalid={invalid.question}
                            maxLength={QUESTION_LENGTH}
                            onChange={event => setQuestion(event.target.value)}
                            value={question}
                        />
                    </Field>

                    <FieldSet
                        aria-describedby={invalid.options ? OPTIONS_ERROR_ID : undefined}
                        hint={start.form.optionsHint}
                        invalid={invalid.options}
                        legend={start.form.options}
                    >
                        {invalid.options && (
                            <ErrorMessage id={OPTIONS_ERROR_ID} prefix={start.form.errorPrefix}>
                                {start.form.optionsMissing}
                            </ErrorMessage>
                        )}
                        <div className="demo7-options">
                            {options.map((option, index) => (
                                <Field key={index}>
                                    <Label htmlFor={optionId(index)} inFieldSet>
                                        {insertInPlaceholders(start.form.option, String(index + 1))}
                                    </Label>
                                    <div className="demo7-option">
                                        <TextInput
                                            data-testid="optionInput"
                                            id={optionId(index)}
                                            maxLength={OPTION_LENGTH}
                                            onChange={event => setOption(index, event.target.value)}
                                            value={option}
                                        />
                                        {options.length > MIN_OPTIONS && (
                                            <Button
                                                data-testid="removeOptionButton"
                                                onClick={() =>
                                                    setOptions(current => current.filter((_, at) => at !== index))
                                                }
                                                type="button"
                                                variant="tertiary"
                                            >
                                                {insertInPlaceholders(start.form.removeOption, String(index + 1))}
                                            </Button>
                                        )}
                                    </div>
                                </Field>
                            ))}
                        </div>
                        {options.length < MAX_OPTIONS && (
                            <div className="demo7-add-option">
                                <Button
                                    data-testid="addOptionButton"
                                    onClick={() => setOptions(current => [...current, ''])}
                                    type="button"
                                    variant="secondary"
                                >
                                    {start.form.addOption}
                                </Button>
                            </div>
                        )}
                    </FieldSet>

                    <div aria-live="polite">
                        {failed && (
                            <Alert
                                data-testid="createFailedAlert"
                                heading={start.form.failed.heading}
                                headingLevel={3}
                                severity="error"
                            >
                                <Paragraph>{start.form.failed.body}</Paragraph>
                            </Alert>
                        )}
                    </div>

                    <div>
                        <Button data-testid="startPollButton" disabled={submitting} type="submit">
                            {start.form.submit}
                        </Button>
                    </div>
                </form>
            </Grid.Cell>

            <Grid.Cell as="aside" span={{ narrow: 4, medium: 8, wide: 5 }}>
                <Explanation headingLevel={2} />
            </Grid.Cell>
        </Grid>
    );
};

export default StartPage;
