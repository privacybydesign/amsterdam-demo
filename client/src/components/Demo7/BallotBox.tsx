import React, { useCallback, useEffect, useState } from 'react';
import { Button, Paragraph, Table } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import { fetchBallots } from './api';
import { IBallot, IPoll } from './types';

interface IProps {
    poll: IPoll;
    /** The voting number of this browser's vote, which gets a mark. */
    ownCode?: string;
    /** Fetch the ballot box again with every vote that comes in. Only for the one screen in the room. */
    live?: boolean;
}

// The public ballot box: every vote with the anonymous voting number it was
// signed with. A voter finds their own number in it; nobody can tell whose the
// other numbers are. It is fetched when it is shown and when the user asks.
const BallotBox: React.FC<IProps> = ({ poll, ownCode, live }) => {
    const { ballotBox } = useContent().demo7;
    const [ballots, setBallots] = useState<IBallot[]>();
    const [failed, setFailed] = useState(false);

    const load = useCallback(() => {
        fetchBallots(poll.id)
            .then(fetched => {
                setBallots(fetched);
                setFailed(false);
            })
            .catch(() => setFailed(true));
    }, [poll.id]);

    const votes = live ? poll.votes : undefined;
    useEffect(load, [load, votes]);

    return (
        <div className="demo7-ballot-box" data-testid="ballotBox">
            <Paragraph className="ams-mb-m">{ballotBox.body}</Paragraph>
            {failed && <Paragraph className="ams-mb-m">{ballotBox.failed}</Paragraph>}
            {ballots && ballots.length === 0 && <Paragraph className="ams-mb-m">{ballotBox.empty}</Paragraph>}
            {ballots && ballots.length > 0 && (
                <Table className="ams-mb-m">
                    <Table.Header>
                        <Table.Row>
                            <Table.HeaderCell>{ballotBox.code}</Table.HeaderCell>
                            <Table.HeaderCell>{ballotBox.choice}</Table.HeaderCell>
                        </Table.Row>
                    </Table.Header>
                    <Table.Body>
                        {ballots.map(({ code, option }) => (
                            <Table.Row data-testid="ballot" key={code}>
                                <Table.Cell>
                                    <span className="demo7-code">{code}</span>
                                    {code === ownCode && <strong> {ballotBox.own}</strong>}
                                </Table.Cell>
                                <Table.Cell>{poll.options[option]?.label}</Table.Cell>
                            </Table.Row>
                        ))}
                    </Table.Body>
                </Table>
            )}
            <Button data-testid="refreshBallotBox" onClick={load} type="button" variant="secondary">
                {ballotBox.refresh}
            </Button>
        </div>
    );
};

export default BallotBox;
