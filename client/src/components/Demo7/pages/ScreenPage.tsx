import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Accordion, Alert, Button, Grid, Heading, Paragraph } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import { setPollStatus } from '../api';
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

// The page for the screen of the presenter: how to join, and the votes as they come in.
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

    const changeStatus = async (status: IPoll['status']) => {
        if (!adminToken) {
            return;
        }
        setBusy(true);
        try {
            const changed = await setPollStatus(pollId, status, adminToken);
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
                        <Heading level={2}>{screen.join.heading}</Heading>
                        <Paragraph>{screen.join.body}</Paragraph>
                        {qrCode && <img alt={screen.join.qrAlt} className="demo7-join-qr" src={qrCode} />}
                        <Paragraph>
                            {screen.join.address}{' '}
                            <strong className="demo7-join-address" data-testid="joinAddress">
                                {address.replace(/^https?:\/\//, '')}
                            </strong>
                        </Paragraph>
                    </div>
                ) : (
                    <Alert data-testid="closedAlert" heading={screen.closed.heading} headingLevel={2}>
                        <Paragraph>{screen.closed.body}</Paragraph>
                    </Alert>
                )}
            </Grid.Cell>

            <Grid.Cell span={{ narrow: 4, medium: 5, wide: 8 }}>
                <Heading className="ams-mb-m" level={2}>
                    {open ? screen.results.open : screen.results.closed}
                </Heading>
                <Results large poll={poll} />

                <dl className="demo7-stats">
                    <div className="demo7-stat">
                        <dt>{screen.stats.cards}</dt>
                        <dd data-testid="cardCount">{poll.cards}</dd>
                    </div>
                    <div className="demo7-stat">
                        <dt>{screen.stats.votes}</dt>
                        <dd data-testid="voteCount">{poll.votes}</dd>
                    </div>
                </dl>

                {admin && (
                    <div className="demo7-controls">
                        <Button
                            data-testid="statusButton"
                            disabled={busy}
                            onClick={() => changeStatus(open ? 'closed' : 'open')}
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
                    <Accordion.Section label={screen.ballotBox}>
                        <BallotBox live poll={poll} />
                    </Accordion.Section>
                    <Accordion.Section label={screen.explanation}>
                        <Explanation headingLevel={3} />
                    </Accordion.Section>
                </Accordion>
            </Grid.Cell>
        </Grid>
    );
};

export default ScreenPage;
