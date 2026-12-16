import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Accordion,
    Alert,
    Button,
    ErrorMessage,
    FieldSet,
    Grid,
    Heading,
    Paragraph,
    Radio
} from '@amsterdam/design-system-react';
import InlineText from '@components/Demo6/InlineText';
import { useContent } from '@services/ContentProvider';
import { insertInPlaceholders } from '@services/content-helpers';
import { fetchSessionOutcome, isSessionGone } from '../api';
import BallotBox from '../BallotBox';
import { LinkButton } from '../Demo7Layout';
import Explanation from '../Explanation';
import PollNotFound from '../PollNotFound';
import PollSessionDialog from '../PollSessionDialog';
import Results from '../Results';
import { IPollMemory, PENDING_SESSION_TTL_MS, readPollMemory, updatePollMemory } from '../storage';
import { ISessionOutcome, SessionFailure, SessionKind } from '../types';
import usePoll from '../usePoll';

// A phone only needs to know whether the poll is still open, and the result once that is revealed.
export const VOTER_INTERVAL_MS = 4000;

// How often a session that was started before the page (re)loaded is asked for:
// often at first, then less and less.
const RESUME_FIRST_DELAY_MS = 2000;
const RESUME_MAX_DELAY_MS = 10000;

const CHOICE_ERROR_ID = 'demo7-choice-error';

type Notice = SessionFailure | 'invalid' | 'closed' | null;

interface IProps {
    pollId: string;
}

// The page on which somebody in the audience votes: first the voting card, then the vote.
const VotePage: React.FC<IProps> = ({ pollId }) => {
    const { vote, dialog: dialogContent } = useContent().demo7;
    const { state, refresh } = usePoll(pollId, VOTER_INTERVAL_MS);

    const [memory, setMemory] = useState<IPollMemory>(() => readPollMemory(pollId));
    const remember = useCallback(
        (change: Partial<IPollMemory>) => setMemory(updatePollMemory(pollId, change)),
        [pollId]
    );

    const [dialog, setDialog] = useState<SessionKind | null>(null);
    const [choice, setChoice] = useState<number | null>(null);
    const [choiceMissing, setChoiceMissing] = useState(false);
    const [notice, setNotice] = useState<Notice>(null);

    // The current step. It receives focus when the step changes, so that keyboard
    // and screen reader users land on the new content.
    const stepSection = useRef<HTMLElement>(null);
    const step = memory.vote ? 'done' : memory.hasCard ? 'vote' : 'card';
    const previousStep = useRef(step);
    useEffect(() => {
        if (previousStep.current !== step) {
            previousStep.current = step;
            stepSection.current?.focus();
        }
    }, [step]);

    // Takes in what the server says about a finished session, whether the dialog
    // or a reloaded page asked for it.
    const handleOutcome = useCallback(
        (kind: SessionKind, outcome: ISessionOutcome) => {
            setDialog(null);
            if (kind === 'card') {
                remember({ hasCard: true, pending: undefined });
                return;
            }
            const { code, option } = outcome;
            if ((outcome.outcome === 'counted' || outcome.outcome === 'alreadyVoted') && code && option !== undefined) {
                remember({
                    hasCard: true,
                    pending: undefined,
                    vote: { code, option, repeated: outcome.outcome === 'alreadyVoted' }
                });
                refresh();
                return;
            }
            remember({ pending: undefined });
            setNotice(outcome.outcome === 'closed' ? 'closed' : 'invalid');
            refresh();
        },
        [remember, refresh]
    );

    // A phone may reload the page while its user is in the Yivi app. The session
    // that was started before is then picked up here.
    const { pending } = memory;
    useEffect(() => {
        if (!pending || dialog !== null) {
            return;
        }

        let active = true;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let delay = RESUME_FIRST_DELAY_MS;
        const forget = () => remember({ pending: undefined });

        const check = async () => {
            if (Date.now() - pending.startedAt > PENDING_SESSION_TTL_MS) {
                forget();
                return;
            }
            try {
                const outcome = await fetchSessionOutcome(pollId, pending.kind, pending.sessionId);
                if (!active) {
                    return;
                }
                if (outcome.status === 'DONE') {
                    handleOutcome(pending.kind, outcome);
                    return;
                }
                if (outcome.status === 'CANCELLED' || outcome.status === 'TIMEOUT') {
                    forget();
                    return;
                }
            } catch (error) {
                if (!active) {
                    return;
                }
                if (isSessionGone(error)) {
                    forget();
                    return;
                }
            }
            timer = setTimeout(check, delay);
            delay = Math.min(delay * 1.5, RESUME_MAX_DELAY_MS);
        };
        check();

        return () => {
            active = false;
            if (timer !== undefined) {
                clearTimeout(timer);
            }
        };
        // Only the session itself matters, not the identity of the stored object.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pending?.sessionId, dialog, pollId, handleOutcome, remember]);

    if (state.status === 'loading') {
        return null;
    }
    if (state.status !== 'ready') {
        return <PollNotFound unreachable={state.status === 'error'} />;
    }

    const { poll } = state;
    const open = poll.status === 'open';
    const counted = memory.vote;

    const startSession = (kind: SessionKind) => {
        setNotice(null);
        setDialog(kind);
    };

    const submitVote = (event: React.FormEvent) => {
        event.preventDefault();
        if (choice === null) {
            setChoiceMissing(true);
            return;
        }
        startSession('vote');
    };

    // The user closed the dialog: they gave up on this session.
    const closeDialog = () => {
        setDialog(null);
        remember({ pending: undefined });
    };

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell span={{ narrow: 4, medium: 6, wide: 7 }}>
                <Paragraph className="demo7-overline">{vote.overline}</Paragraph>
                <Heading className="ams-mb-l" data-testid="question" level={1}>
                    {poll.question}
                </Heading>

                <div aria-live="polite">
                    {notice === 'cancelled' && (
                        <Alert
                            className="ams-mb-l"
                            data-testid="cancelledAlert"
                            heading={vote.cancelled.heading}
                            headingLevel={2}
                            severity="warning"
                        >
                            <Paragraph>{step === 'vote' ? vote.cancelled.vote : vote.cancelled.card}</Paragraph>
                        </Alert>
                    )}
                    {notice === 'error' && (
                        <Alert
                            className="ams-mb-l"
                            data-testid="errorAlert"
                            heading={vote.error.heading}
                            headingLevel={2}
                            severity="error"
                        >
                            <Paragraph>{vote.error.body}</Paragraph>
                        </Alert>
                    )}
                    {notice === 'invalid' && (
                        <Alert
                            className="ams-mb-l"
                            data-testid="invalidAlert"
                            heading={vote.invalid.heading}
                            headingLevel={2}
                            severity="error"
                        >
                            <Paragraph>{vote.invalid.body}</Paragraph>
                        </Alert>
                    )}
                    {(!open || notice === 'closed') && !counted && (
                        <Alert
                            className="ams-mb-l"
                            data-testid="closedAlert"
                            heading={vote.closed.heading}
                            headingLevel={2}
                        >
                            <Paragraph>{vote.closed.body}</Paragraph>
                        </Alert>
                    )}
                </div>

                {open && step === 'card' && (
                    <section
                        className="demo7-step ams-prose ams-mb-xl"
                        data-testid="cardStep"
                        ref={stepSection}
                        tabIndex={-1}
                    >
                        <Heading level={2}>{vote.card.heading}</Heading>
                        <Paragraph>{vote.card.body}</Paragraph>
                        <div>
                            <Button data-testid="getCardButton" onClick={() => startSession('card')} type="button">
                                {vote.card.button}
                            </Button>
                        </div>
                        <Paragraph size="small">
                            <InlineText text={vote.card.noYivi} />
                        </Paragraph>
                        <Paragraph size="small">
                            {vote.card.haveCard}{' '}
                            <LinkButton
                                className="ams-link"
                                data-testid="haveCardButton"
                                onClick={() => remember({ hasCard: true })}
                            >
                                {vote.card.skip}
                            </LinkButton>
                        </Paragraph>
                    </section>
                )}

                {open && step === 'vote' && (
                    <section className="demo7-step ams-mb-xl" data-testid="voteStep" ref={stepSection} tabIndex={-1}>
                        <Heading className="ams-mb-m" level={2}>
                            {vote.choice.heading}
                        </Heading>
                        <form className="demo7-form" noValidate onSubmit={submitVote}>
                            <FieldSet
                                aria-describedby={choiceMissing ? CHOICE_ERROR_ID : undefined}
                                aria-required="true"
                                invalid={choiceMissing}
                                legend={vote.choice.legend}
                                role="radiogroup"
                            >
                                {choiceMissing && (
                                    <ErrorMessage id={CHOICE_ERROR_ID} prefix={vote.choice.errorPrefix}>
                                        {vote.choice.missing}
                                    </ErrorMessage>
                                )}
                                <div className="demo7-choices">
                                    {poll.options.map(({ label }, index) => (
                                        <Radio
                                            aria-required="true"
                                            checked={choice === index}
                                            data-testid="choice"
                                            invalid={choiceMissing}
                                            key={label}
                                            name="demo7-choice"
                                            onChange={() => {
                                                setChoice(index);
                                                setChoiceMissing(false);
                                            }}
                                            value={index}
                                        >
                                            {label}
                                        </Radio>
                                    ))}
                                </div>
                            </FieldSet>
                            <Paragraph>{vote.choice.body}</Paragraph>
                            <div>
                                <Button data-testid="voteButton" type="submit">
                                    {vote.choice.button}
                                </Button>
                            </div>
                            <Paragraph size="small">
                                {vote.choice.noCard}{' '}
                                <LinkButton
                                    className="ams-link"
                                    data-testid="noCardButton"
                                    onClick={() => {
                                        setNotice(null);
                                        remember({ hasCard: false });
                                    }}
                                >
                                    {vote.choice.getCard}
                                </LinkButton>
                            </Paragraph>
                        </form>
                    </section>
                )}

                {counted && (
                    <section className="demo7-step ams-mb-xl" data-testid="doneStep" ref={stepSection} tabIndex={-1}>
                        <Alert
                            className="ams-mb-l"
                            data-testid={counted.repeated ? 'alreadyVotedAlert' : 'countedAlert'}
                            heading={counted.repeated ? vote.done.repeatedHeading : vote.done.heading}
                            headingLevel={2}
                            severity={counted.repeated ? 'warning' : 'success'}
                        >
                            <Paragraph>
                                {insertInPlaceholders(
                                    counted.repeated ? vote.done.repeatedBody : vote.done.body,
                                    poll.options[counted.option]?.label ?? ''
                                )}
                            </Paragraph>
                        </Alert>
                        <div className="ams-prose">
                            <Heading level={3}>{vote.done.codeHeading}</Heading>
                            <Paragraph className="demo7-code demo7-code--own" data-testid="ownCode">
                                {counted.code}
                            </Paragraph>
                            <Paragraph>{vote.done.codeBody}</Paragraph>
                        </div>
                    </section>
                )}

                {(counted || !open) && poll.revealed && (
                    <section className="ams-mb-xl" data-testid="resultSection">
                        <Heading className="ams-mb-m" level={2}>
                            {open ? vote.results.open : vote.results.closed}
                        </Heading>
                        <Results ownOption={counted?.option} poll={poll} />
                    </section>
                )}
                {/* Until the presenter reveals the result, a voter only sees how many votes there are. */}
                {(counted || !open) && !poll.revealed && (
                    <section className="ams-prose ams-mb-xl" data-testid="hiddenResult">
                        <Heading level={2}>{vote.hidden.heading}</Heading>
                        <Paragraph>{vote.hidden.body}</Paragraph>
                        <Paragraph>
                            {insertInPlaceholders(
                                poll.votes === 1 ? vote.hidden.vote : vote.hidden.votes,
                                String(poll.votes)
                            )}
                        </Paragraph>
                    </section>
                )}

                <Accordion headingLevel={2}>
                    {(counted || !open) && poll.revealed && (
                        <Accordion.Section label={vote.ballotBox}>
                            <BallotBox ownCode={counted?.code} poll={poll} />
                        </Accordion.Section>
                    )}
                    <Accordion.Section label={vote.explanation}>
                        <Explanation headingLevel={3} />
                    </Accordion.Section>
                </Accordion>
            </Grid.Cell>

            <PollSessionDialog
                appStep={dialog === 'vote' ? dialogContent.vote.appStep : dialogContent.card.appStep}
                heading={dialog === 'vote' ? dialogContent.vote.heading : dialogContent.card.heading}
                intro={dialog === 'vote' ? dialogContent.vote.intro : dialogContent.card.intro}
                kind={dialog ?? 'card'}
                onClose={closeDialog}
                onFailure={failure => {
                    setDialog(null);
                    setNotice(failure);
                    // The poll may have been closed in the meantime.
                    refresh();
                    // A session the user cancelled will not get a result any more.
                    if (failure === 'cancelled') {
                        remember({ pending: undefined });
                    }
                }}
                onOutcome={outcome => {
                    if (dialog && outcome.status === 'DONE') {
                        handleOutcome(dialog, outcome);
                    } else {
                        setDialog(null);
                        setNotice('error');
                    }
                }}
                onStarted={sessionId => {
                    if (dialog) {
                        remember({ pending: { kind: dialog, sessionId, startedAt: Date.now() } });
                    }
                }}
                open={dialog !== null}
                option={choice ?? undefined}
                pollId={pollId}
            />
        </Grid>
    );
};

export default VotePage;
