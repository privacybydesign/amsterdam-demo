import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Accordion, Alert, Button, Grid, Heading, Icon, Paragraph } from '@amsterdam/design-system-react';
import { CameraIcon } from '@amsterdam/design-system-react-icons';
import { useContent } from '@services/ContentProvider';
import { setPollRevealed, setPollStatus } from '../api';
import BallotBox from '../BallotBox';
import Explanation from '../Explanation';
import { pollPath } from '../paths';
import PollNotFound from '../PollNotFound';
import Results from '../Results';
import { readPollMemory } from '../storage';
import { IPoll } from '../types';
import usePoll from '../usePoll';

// The screen follows the votes as they come in.
export const SCREEN_INTERVAL_MS = 1000;

type Change = (adminToken: string) => Promise<{ poll: IPoll; admin: boolean }>;

/** A QR code for the given text as the source of an image, once it has been drawn. */
const useQrCode = (text: string): string | undefined => {
    const [source, setSource] = useState<string>();

    useEffect(() => {
        let active = true;
        QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' })
            .then((svg: string) => {
                if (active) {
                    setSource(`data:image/svg+xml,${encodeURIComponent(svg)}`);
                }
            })
            .catch(() => undefined);

        return () => {
            active = false;
        };
    }, [text]);

    return source;
};

interface IProps {
    pollId: string;
}

// The page for the screen of the presenter: how to join, and how many votes
// there are. The result stays hidden until the presenter reveals it.
const ScreenPage: React.FC<IProps> = ({ pollId }) => {
    const { screen } = useContent().demo7;
    const adminToken = useMemo(() => readPollMemory(pollId).adminToken, [pollId]);
    const { state, show } = usePoll(pollId, SCREEN_INTERVAL_MS, adminToken);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    const address = `${window.location.origin}${pollPath(pollId)}`;
    const qrCode = useQrCode(address);

    if (state.status === 'loading') {
        return null;
    }
    if (state.status !== 'ready') {
        return <PollNotFound unreachable={state.status === 'error'} />;
    }

    const { poll, admin } = state;
    const open = poll.status === 'open';
    const { revealed } = poll;

    const change = async (request: Change) => {
        if (!adminToken) {
            return;
        }
        setBusy(true);
        try {
            const changed = await request(adminToken);
            show(changed.poll, changed.admin);
            setFailed(false);
        } catch (e) {
            setFailed(true);
        }
        setBusy(false);
    };

    return (
        <Grid paddingBottom="2x-large" paddingTop="x-large">
            <Grid.Cell span="all">
                <Heading className="demo7-question" data-testid="question" level={1}>
                    {poll.question}
                </Heading>
            </Grid.Cell>

            {/* Next to each other from a medium width on: a zoomed-in browser or a small
                projector must still show the QR code and the votes together. */}
            <Grid.Cell span={{ narrow: 4, medium: 3, wide: 4 }}>
                {open ? (
                    <div className="demo7-join" data-testid="join">
                        {/* The code holds a web address. The label on it says which scanner
                            reads it: the Yivi app only knows the QR codes of Yivi itself. */}
                        <div className="demo7-join-code">
                            <div className="demo7-join-label">
                                <Icon color="inverse" size="heading-3" svg={CameraIcon} />
                                <div>
                                    <Heading color="inverse" data-testid="joinCamera" level={2} size="level-3">
                                        {screen.join.camera}
                                    </Heading>
                                    <Paragraph color="inverse" data-testid="joinNote">
                                        {screen.join.notYivi}
                                    </Paragraph>
                                </div>
                            </div>
                            {qrCode && <img alt={screen.join.qrAlt} className="demo7-join-qr" src={qrCode} />}
                        </div>
                        <Paragraph>
                            {screen.join.address}{' '}
                            <strong className="demo7-join-address" data-testid="joinAddress">
                                {address.replace(/^https?:\/\//, '')}
                            </strong>
                        </Paragraph>
                        <Paragraph size="small">{screen.join.after}</Paragraph>
                    </div>
                ) : (
                    <Alert data-testid="closedAlert" heading={screen.closed.heading} headingLevel={2}>
                        <Paragraph>{screen.closed.body}</Paragraph>
                    </Alert>
                )}
            </Grid.Cell>

            <Grid.Cell span={{ narrow: 4, medium: 5, wide: 8 }}>
                {revealed ? (
                    <>
                        <Heading className="ams-mb-m" level={2}>
                            {open ? screen.results.open : screen.results.closed}
                        </Heading>
                        <Results large poll={poll} />
                    </>
                ) : (
                    <div data-testid="counter">
                        <Heading level={2}>{screen.counter.heading}</Heading>
                        <p className="demo7-counter">
                            {/* A new number is a new element, so that it plays its animation. */}
                            <span className="demo7-counter-number" data-testid="voteCount" key={poll.votes}>
                                {poll.votes}
                            </span>
                        </p>
                        <Paragraph>{screen.counter.hidden}</Paragraph>
                    </div>
                )}

                <dl className="demo7-stats">
                    <div className="demo7-stat">
                        <dt>{screen.stats.cards}</dt>
                        <dd data-testid="cardCount">{poll.cards}</dd>
                    </div>
                    {revealed && (
                        <div className="demo7-stat">
                            <dt>{screen.stats.votes}</dt>
                            <dd data-testid="voteCount">{poll.votes}</dd>
                        </div>
                    )}
                </dl>

                {admin && (
                    <div className="demo7-controls">
                        <Button
                            data-testid="revealButton"
                            disabled={busy}
                            onClick={() => change(token => setPollRevealed(pollId, !revealed, token))}
                            type="button"
                            variant={revealed ? 'secondary' : 'primary'}
                        >
                            {revealed ? screen.controls.hide : screen.controls.reveal}
                        </Button>
                        <Button
                            data-testid="statusButton"
                            disabled={busy}
                            onClick={() => change(token => setPollStatus(pollId, open ? 'closed' : 'open', token))}
                            type="button"
                            variant="secondary"
                        >
                            {open ? screen.controls.close : screen.controls.reopen}
                        </Button>
                    </div>
                )}
                <div aria-live="polite">
                    {failed && (
                        <Alert
                            className="ams-mb-m"
                            data-testid="statusFailedAlert"
                            heading={screen.controls.failed.heading}
                            headingLevel={3}
                            severity="error"
                        >
                            <Paragraph>{screen.controls.failed.body}</Paragraph>
                        </Alert>
                    )}
                </div>
            </Grid.Cell>

            <Grid.Cell span={{ narrow: 4, medium: 5, wide: 8 }} start={{ narrow: 1, medium: 4, wide: 5 }}>
                <Accordion headingLevel={2}>
                    {/* The ballot box holds the result. */}
                    {revealed && (
                        <Accordion.Section label={screen.ballotBox}>
                            <BallotBox live poll={poll} />
                        </Accordion.Section>
                    )}
                    <Accordion.Section label={screen.explanation}>
                        <Explanation headingLevel={3} />
                    </Accordion.Section>
                </Accordion>
            </Grid.Cell>
        </Grid>
    );
};

export default ScreenPage;
