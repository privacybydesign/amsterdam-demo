import React from 'react';
import { Alert, Paragraph, UnorderedList } from '@amsterdam/design-system-react';
import { useContent } from '@services/ContentProvider';
import { Notice } from '../types';

interface IProps {
    notice: Notice;
    /** What the user was doing when the Yivi session failed. */
    context: 'registration' | 'response';
}

// Tells the user that the last Yivi session did not result in shared details.
// Always renders its live region, so that screen readers announce a new notice.
const SessionNotice: React.FC<IProps> = ({ notice, context }) => {
    const { cancelled, error } = useContent().demo6;

    return (
        <div aria-live="polite">
            {notice === 'cancelled' && (
                <Alert
                    className="ams-mb-l"
                    data-testid="cancelledAlert"
                    heading={cancelled.heading}
                    headingLevel={2}
                    severity="warning"
                >
                    <Paragraph>{cancelled.body}</Paragraph>
                </Alert>
            )}
            {notice === 'error' && (
                <Alert
                    className="ams-mb-l"
                    data-testid="errorAlert"
                    heading={context === 'registration' ? error.registrationHeading : error.responseHeading}
                    headingLevel={2}
                    severity="error"
                >
                    <Paragraph>{context === 'registration' ? error.registrationIntro : error.responseIntro}</Paragraph>
                    <UnorderedList>
                        {error.causes.map(cause => (
                            <UnorderedList.Item key={cause}>{cause}</UnorderedList.Item>
                        ))}
                    </UnorderedList>
                    <Paragraph>{error.outro}</Paragraph>
                </Alert>
            )}
        </div>
    );
};

export default SessionNotice;
